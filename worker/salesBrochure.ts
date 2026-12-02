import { AuthError, isReportEditorHost } from './auth';
import type { AuthIdentity } from './auth';
import { BROCHURE_PAGE_COUNT, validateBrochureContent } from '../src/types/salesBrochure';
import type { BrochurePage, BrochureContent } from '../src/types/salesBrochure';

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
async function readPage(env:BrochureEnv,pageNo:number){return env.DB.prepare('SELECT '+columns+' FROM sales_brochure_pages WHERE page_no=?').bind(pageNo).first<PageRow>();}
function conflict(){return json({error:'This page has changed since you opened it. Copy any unsaved text, then reload the page and reconcile your edits.'},409);}
export async function handleSalesBrochureApi(request:Request,env:BrochureEnv,identity:AuthIdentity):Promise<Response|null>{
  const url=new URL(request.url);
  if(!url.pathname.startsWith('/api/sales-brochure/'))return null;
  if(!isReportEditorHost(request)||!['admin','staff'].includes(identity.role))throw new AuthError(403,'Brochure access is restricted to authorised ProInspect staff.');
  if(url.pathname==='/api/sales-brochure/pages'&&request.method==='GET'){
    const rows=await env.DB.prepare('SELECT '+columns+' FROM sales_brochure_pages ORDER BY page_no').all<PageRow>();
    return json(rows.results.map(asPage));
  }
  const match=url.pathname.match(/^\/api\/sales-brochure\/pages\/(\d{1,2})(\/photo)?$/);
  if(!match)return json({error:'Brochure route not found.'},404);
  const pageNo=Number(match[1]); if(pageNo<1||pageNo>BROCHURE_PAGE_COUNT)return json({error:'Page not found.'},404);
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
        updated=await env.DB.prepare('UPDATE sales_brochure_pages SET photo_key=?,revision=revision+1,updated_at=?,updated_by=? WHERE page_no=? AND revision=? RETURNING '+columns)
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
  const updated=await env.DB.prepare('UPDATE sales_brochure_pages SET category=?,title=?,subtitle=?,lead=?,body=?,callout_heading=?,callout_text=?,layout=?,revision=revision+1,updated_at=?,updated_by=? WHERE page_no=? AND revision=? RETURNING '+columns)
    .bind(content.category,content.title,content.subtitle,content.lead,content.body,content.callout_heading,content.callout_text,content.layout,new Date().toISOString(),identity.email,pageNo,expected).first<PageRow>();
  return updated?json(asPage(updated)):conflict();
}
