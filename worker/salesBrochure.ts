import { AuthError, isReportEditorHost } from './auth';
import type { AuthIdentity } from './auth';
import { WELCOME_PAGE_ID, MAX_BROCHURE_PAGES, MAX_BROCHURE_PAGE_ID, createBrochurePageContent, insertBrochurePage, validateBrochureContent, validateBrochureSettings, validateBrochureOrder } from '../src/types/salesBrochure';
import type { BrochurePage, BrochureContent, BrochureDocument, BrochureTheme } from '../src/types/salesBrochure';

interface BrochureEnv { DB:D1Database; REPORT_STORAGE:R2Bucket }
type PageRow = BrochureContent & {page_no:number;photo_key:string|null;revision:number;updated_at:string;updated_by:string};
const MAX_JSON=120000;
const MAX_PHOTO=3*1024*1024;
const columns='page_no, category, title, subtitle, lead, body, callout_heading, callout_text, layout, photo_key, revision, updated_at, updated_by';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'};
function json(value:unknown,status=200){return Response.json(value,{status,headers});}
function asPage(row:PageRow):BrochurePage{const {photo_key,...content}=row;return {...content,has_photo:Boolean(photo_key)};}
function revisionOf(input:unknown):number{if(typeof input!=='number'||!Number.isSafeInteger(input)||input<1||input>=Number.MAX_SAFE_INTEGER)throw new AuthError(400,'A valid saved page revision is required.');return input;}
async function limitedBody(request:Request,max:number):Promise<Uint8Array>{
  if(Number(request.headers.get('Content-Length')||0)>max)throw new AuthError(413,'Upload exceeds the permitted size.');
  if(!request.body)throw new AuthError(400,'A request body is required.');
  const reader=request.body.getReader(); const chunks:Uint8Array[]=[];let total=0;
  try {while(true){const {value,done}=await reader.read();if(done)break;if(value){total+=value.byteLength;if(total>max){await reader.cancel();throw new AuthError(413,'Upload exceeds the permitted size.');}chunks.push(value);}}}
  finally {reader.releaseLock();}
  const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
function pageTable(pageNo:number){return pageNo>WELCOME_PAGE_ID?'sales_brochure_custom_pages':pageNo===WELCOME_PAGE_ID?'sales_brochure_extra_pages':'sales_brochure_pages';}
async function readPage(env:BrochureEnv,pageNo:number){return env.DB.prepare('SELECT '+columns+' FROM '+pageTable(pageNo)+' WHERE page_no=?').bind(pageNo).first<PageRow>();}
type StructureRow={page_order:string;theme:BrochureTheme;adaptive:number;revision:number};
async function readDocument(env:BrochureEnv):Promise<BrochureDocument>{
  const structure=await env.DB.prepare('SELECT page_order,theme,adaptive,revision FROM sales_brochure_document WHERE id=1').first<StructureRow>();
  if(!structure)throw new AuthError(503,'Brochure structure has not been initialised.');
  const order=validateBrochureOrder(JSON.parse(structure.page_order));
  const result=await env.DB.prepare('SELECT '+columns+' FROM sales_brochure_pages UNION ALL SELECT '+columns+' FROM sales_brochure_extra_pages UNION ALL SELECT '+columns+' FROM sales_brochure_custom_pages ORDER BY page_no').all<PageRow>();
  const byId=new Map(result.results.map(row=>[row.page_no,row]));
  const included=new Set(order);
  const pages=order.map(id=>{const row=byId.get(id);if(!row)throw new AuthError(503,'A saved brochure page is missing.');return asPage(row);});
  const archivedPages=result.results.filter(row=>!included.has(row.page_no)).map(row=>({page_no:row.page_no,title:row.title,layout:row.layout,has_photo:Boolean(row.photo_key),revision:row.revision}));
  return {order,theme:structure.theme,adaptive:Boolean(structure.adaptive),revision:structure.revision,pages,archivedPages};
}

function structureConflict(){return json({error:'The brochure order or design settings changed. Reload saved pages before trying again.'},409);}
async function createPage(request:Request,env:BrochureEnv,identity:AuthIdentity):Promise<Response>{
  if(request.method!=='POST')return json({error:'Method not allowed.'},405);
  const bytes=await limitedBody(request,MAX_JSON);
  let raw:unknown;try{raw=JSON.parse(new TextDecoder().decode(bytes));}catch{return json({error:'Invalid JSON.'},400);}
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return json({error:'Invalid page creation request.'},400);
  const input=raw as Record<string,unknown>;
  const expected=revisionOf(input.revision);
  const current=await readDocument(env);
  if(current.revision!==expected)return structureConflict();
  if(current.order.length>=MAX_BROCHURE_PAGES)return json({error:'This draft has reached the '+MAX_BROCHURE_PAGES+'-page limit. Remove a page before adding another.'},400);
  if(typeof input.afterId!=='number'||!current.order.includes(input.afterId))return json({error:'Choose an existing page after which to insert.'},400);
  const id=Math.max(WELCOME_PAGE_ID,...current.order,...current.archivedPages.map(p=>p.page_no))+1;
  if(id>MAX_BROCHURE_PAGE_ID)return json({error:'The custom-page storage limit has been reached. Restore or edit a previously saved page.'},400);
  let content:BrochureContent;
  try{content=validateBrochureContent(createBrochurePageContent(input.layout),id);}catch(error){return json({error:error instanceof Error?error.message:'Invalid page template.'},400);}
  const order=insertBrochurePage(current.order,id,input.afterId);
  const now=new Date().toISOString();
  // Both writes commit as one D1 transaction and share the same document revision guard.
  // A stale browser inserts nothing and cannot leave an orphan page.
  const results=await env.DB.batch([
    env.DB.prepare('INSERT INTO sales_brochure_custom_pages ('+columns+') SELECT ?,?,?,?,?,?,?,?,?,NULL,1,?,? WHERE EXISTS (SELECT 1 FROM sales_brochure_document WHERE id=1 AND revision=?)')
      .bind(id,content.category,content.title,content.subtitle,content.lead,content.body,content.callout_heading,content.callout_text,content.layout,now,identity.email,expected),
    env.DB.prepare('UPDATE sales_brochure_document SET page_order=?,revision=revision+1,updated_at=?,updated_by=? WHERE id=1 AND revision=? AND EXISTS (SELECT 1 FROM sales_brochure_custom_pages WHERE page_no=?)')
      .bind(JSON.stringify(order),now,identity.email,expected,id)
  ]);
  if(results.every(result=>result.meta.changes===0))return structureConflict();
  if(results.length!==2||results.some(result=>!result.success||result.meta.changes!==1))throw new Error('Brochure page creation failed its consistency check.');
  return json({document:await readDocument(env),pageId:id},201);
}
function conflict(){return json({error:'This page has changed since you opened it. Copy any unsaved text, then reload the page and reconcile your edits.'},409);}
export async function handleSalesBrochureApi(request:Request,env:BrochureEnv,identity:AuthIdentity):Promise<Response|null>{
  const url=new URL(request.url);
  if(!url.pathname.startsWith('/api/sales-brochure/'))return null;
  if(!isReportEditorHost(request)||!['admin','staff'].includes(identity.role))throw new AuthError(403,'Brochure access is restricted to authorised ProInspect staff.');
  if(url.pathname==='/api/sales-brochure/document/pages')return createPage(request,env,identity);
  if(url.pathname==='/api/sales-brochure/document'){
    if(request.method==='GET')return json(await readDocument(env));
    if(request.method!=='PUT')return json({error:'Method not allowed.'},405);
    let data:unknown;
    const bytes=await limitedBody(request,MAX_JSON);
    try{data=JSON.parse(new TextDecoder().decode(bytes));}catch{return json({error:'Invalid JSON.'},400);}
    let settings;try{settings=validateBrochureSettings(data);}catch(error){return json({error:error instanceof Error?error.message:'Invalid document settings.'},400);}
    const current=await readDocument(env);
    if(current.revision!==settings.revision)return structureConflict();
    const known=new Set([...current.order,...current.archivedPages.map(p=>p.page_no)]);
    if(settings.order.some(id=>!known.has(id)))return json({error:'One or more selected pages do not exist.'},400);
    const updated=await env.DB.prepare('UPDATE sales_brochure_document SET page_order=?,theme=?,adaptive=?,revision=revision+1,updated_at=?,updated_by=? WHERE id=1 AND revision=? RETURNING revision')
      .bind(JSON.stringify(settings.order),settings.theme,settings.adaptive?1:0,new Date().toISOString(),identity.email,settings.revision).first<{revision:number}>();
    if(!updated)return structureConflict();
    return json(await readDocument(env));
  }
  if(url.pathname==='/api/sales-brochure/pages'&&request.method==='GET'){
    const rows=await env.DB.prepare('SELECT '+columns+' FROM sales_brochure_pages ORDER BY page_no').all<PageRow>();
    return json(rows.results.map(asPage));
  }
  const match=url.pathname.match(/^\/api\/sales-brochure\/pages\/(\d{1,3})(\/photo)?$/);
  if(!match)return json({error:'Brochure route not found.'},404);
  const pageNo=Number(match[1]); if(pageNo<1||pageNo>MAX_BROCHURE_PAGE_ID)return json({error:'Page not found.'},404);
  const row=await readPage(env,pageNo);if(!row)return json({error:'Page not found.'},404);
  if(match[2]){
    if(request.method==='GET'){
      const revision=url.searchParams.get('revision');
      if(revision!==null&&Number(revision)!==row.revision)return conflict();
      if(!row.photo_key)return json({error:'No image saved for this page.'},404);
      const object=await env.REPORT_STORAGE.get(row.photo_key);if(!object)return json({error:'Image is missing from storage.'},404);
      return new Response(object.body,{headers:{...headers,'Content-Type':'image/jpeg','Content-Length':String(object.size)}});
    }
    if(request.method==='PUT'||request.method==='DELETE'){
      const expected=revisionOf(Number(url.searchParams.get('revision')||0));
      if(expected!==row.revision)return conflict();
      let key:string|null=null;
      if(request.method==='PUT'){
        if(request.headers.get('Content-Type')?.split(';')[0]!=='image/jpeg')return json({error:'Upload a JPEG image.'},415);
        const bytes=await limitedBody(request,MAX_PHOTO);
        if(bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)return json({error:'Image is not a complete JPEG.'},400);
        key='sales-brochure/pages/'+pageNo+'/'+crypto.randomUUID()+'.jpg';
        await env.REPORT_STORAGE.put(key,bytes,{httpMetadata:{contentType:'image/jpeg',cacheControl:'private, no-store'}});
      }
      let updated:PageRow|null;
      try{
        updated=await env.DB.prepare('UPDATE '+pageTable(pageNo)+' SET photo_key=?,revision=revision+1,updated_at=?,updated_by=? WHERE page_no=? AND revision=? RETURNING '+columns)
          .bind(key,new Date().toISOString(),identity.email,pageNo,expected).first<PageRow>();
      }catch(error){
        if(key)await env.REPORT_STORAGE.delete(key).catch(()=>undefined);
        throw error;
      }
      if(!updated){if(key)await env.REPORT_STORAGE.delete(key).catch(()=>undefined);return conflict();}
      // Retain previous immutable photo versions for recovery. Only the currently referenced image is served.
      return json(asPage(updated));
    }
    return json({error:'Method not allowed.'},405);
  }
  if(request.method!=='PUT')return json({error:'Method not allowed.'},405);
  let payload:unknown;
  const bytes=await limitedBody(request,MAX_JSON);
  try {payload=JSON.parse(new TextDecoder().decode(bytes));}catch{return json({error:'Invalid JSON.'},400);}
  if(!payload||typeof payload!=='object'||Array.isArray(payload))return json({error:'Invalid page update.'},400);
  const body=payload as Record<string,unknown>;const expected=revisionOf(body.revision);
  if(expected!==row.revision)return conflict();
  let content:BrochureContent;
  try{content=validateBrochureContent(body,pageNo);}catch(error){return json({error:error instanceof Error?error.message:'Invalid page content.'},400);}
  const updated=await env.DB.prepare('UPDATE '+pageTable(pageNo)+' SET category=?,title=?,subtitle=?,lead=?,body=?,callout_heading=?,callout_text=?,layout=?,revision=revision+1,updated_at=?,updated_by=? WHERE page_no=? AND revision=? RETURNING '+columns)
    .bind(content.category,content.title,content.subtitle,content.lead,content.body,content.callout_heading,content.callout_text,content.layout,new Date().toISOString(),identity.email,pageNo,expected).first<PageRow>();
  return updated?json(asPage(updated)):conflict();
}
