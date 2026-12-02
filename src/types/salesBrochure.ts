export const BROCHURE_PAGE_COUNT = 23;
export const WELCOME_PAGE_ID = 24;
export const MAX_BROCHURE_PAGES = 100;
export const MAX_CUSTOM_BROCHURE_PAGES = 250;
export const MAX_BROCHURE_PAGE_ID = WELCOME_PAGE_ID + MAX_CUSTOM_BROCHURE_PAGES;
export const ORIGINAL_PAGE_ORDER = Array.from({length:BROCHURE_PAGE_COUNT},(_,i)=>i+1);
export const BROCHURE_LAYOUTS = ['cover','landscape','split','steps','cards','table','letter'] as const;
export type BrochureLayout = typeof BROCHURE_LAYOUTS[number];
export const BROCHURE_FIELD_LIMITS = {
  category: 100, title: 180, subtitle: 600, lead: 3500, body: 20000,
  callout_heading: 200, callout_text: 1800,
} as const;
export type BrochureTextKey = keyof typeof BROCHURE_FIELD_LIMITS;
export type BrochureContent = Record<BrochureTextKey,string> & {layout: BrochureLayout};
export type BrochurePage = BrochureContent & {page_no: number; revision: number; has_photo: boolean; updated_at: string; updated_by: string};
export type BrochureBlock = {kind:'item'; heading:string; text:string} | {kind:'paragraph'; text:string} | {kind:'table'; rows:string[][]};
export const BROCHURE_COLORS = {navy:'#102D53', cyan:'#167884', lightCyan:'#72D2D9', body:'#425961', pale:'#E8EFF2', line:'#DCE5E8', white:'#FFFFFF', coverPanel:'#193A5E', ink:'#102D53', stone:'#F5F7F8'};
export const EDITORIAL_BROCHURE_COLORS = {navy:'#102E35', cyan:'#147B79', lightCyan:'#E6BD84', body:'#4A6067', pale:'#E9EFEC', line:'#DCE5DF', white:'#FFFFFF', coverPanel:'#193B41', ink:'#142F38', stone:'#F5F3EE'};
export const BROCHURE_DESIGN_GUIDE = {
  source:'ProInspect Public Website Design Guide v1.1 (29 November 2026), adapted to A4 print.',
  rules:[
    'Use a single clear page heading, restrained editorial hierarchy and readable body copy.',
    'Use the navy/cyan source brochure palette by default; the authorised deep-green, teal, gold, stone and sage editorial palette is available as an alternative.',
    'Use a full-page dark cover, compact repeating header and footer, thin dividers, consistent cards and meaningful property photography.',
    'Use adaptive spacing, photo crops and split features to reduce unnecessary blank space while retaining all content.',
    'Keep the document as a review draft. Service scope, pricing, allowances and legal terms require approval before client issue.',
    'Use the existing ProInspect text wordmark. PDF typography uses Helvetica-compatible print metrics until approved Inter font assets are supplied.'
  ],
} as const;
export type BrochureTheme = 'navy'|'editorial';
export type BrochureSettings = {order:number[];theme:BrochureTheme;adaptive:boolean;revision:number};
export type ArchivedBrochurePage = Pick<BrochurePage,'page_no'|'title'|'layout'|'has_photo'|'revision'>;
export type BrochureDocument = BrochureSettings & {pages:BrochurePage[];archivedPages:ArchivedBrochurePage[]};
export type NewBrochureLayout = Exclude<BrochureLayout,'cover'>;
export type NewBrochurePageResult = {document:BrochureDocument;pageId:number};
export type BrochureRenderOptions = {order?:number[];theme?:BrochureTheme;adaptive?:boolean};
export function brochurePalette(theme:BrochureTheme='navy'){return theme==='editorial'?EDITORIAL_BROCHURE_COLORS:BROCHURE_COLORS;}
export function validateBrochureOrder(input:unknown):number[]{
  if(!Array.isArray(input)||input.length<1||input.length>MAX_BROCHURE_PAGES||input[0]!==1||input.some(x=>typeof x!=='number'||!Number.isInteger(x)||x<1||x>MAX_BROCHURE_PAGE_ID)||new Set(input).size!==input.length)throw new Error('Keep the cover first, use each page at most once, and include no more than '+MAX_BROCHURE_PAGES+' pages.');
  return [...input] as number[];
}
export const NEW_BROCHURE_LAYOUTS:ReadonlyArray<{layout:NewBrochureLayout;label:string}>=[
  {layout:'landscape',label:'Blank content / image and text'},
  {layout:'split',label:'Split image and text'},
  {layout:'cards',label:'Service cards'},
  {layout:'steps',label:'Process / numbered steps'},
  {layout:'table',label:'Comparison table'},
  {layout:'letter',label:'Client letter'},
];
export function createBrochurePageContent(layout:unknown):BrochureContent{
  if(!NEW_BROCHURE_LAYOUTS.some(item=>item.layout===layout))throw new Error('Choose a valid interior page template.');
  const base:BrochureContent={category:'ADDITIONAL INFORMATION',title:'New page',subtitle:'',lead:'',body:'',callout_heading:'',callout_text:'',layout:layout as NewBrochureLayout};
  if(layout==='letter')return {...base,category:'CLIENT CORRESPONDENCE',title:'Client letter',subtitle:'Prepared for [Client or organisation]',lead:'Dear [Client name],',body:'[Enter letter content]',callout_heading:'Kind regards,',callout_text:'[Sender name]\nProInspect Property Services'};
  if(layout==='table')return {...base,title:'New comparison table',body:'|Item|Details|\n|[Item]|[Details]|'};
  if(layout==='cards')return {...base,title:'New services page',body:'**[Service heading]**\n[Service description]'};
  if(layout==='steps')return {...base,title:'New process page',body:'**01  [Step heading]**\n[Step description]'};
  return base;
}
export function insertBrochurePage(order:number[],id:number,afterId:number):number[]{
  validateBrochureOrder(order);
  const after=order.indexOf(afterId);
  if(after<0||order.includes(id)||id===1)throw new Error('Choose an existing position and a page not already included.');
  const next=[...order];next.splice(after+1,0,id);return validateBrochureOrder(next);
}
export function validateBrochureSettings(input:unknown):BrochureSettings{
  if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Invalid brochure settings.');
  const raw=input as Record<string,unknown>;
  const order=validateBrochureOrder(raw.order);
  if(raw.theme!=='navy'&&raw.theme!=='editorial')throw new Error('Choose a supported document theme.');
  if(typeof raw.adaptive!=='boolean')throw new Error('Adaptive layout must be enabled or disabled.');
  if(typeof raw.revision!=='number'||!Number.isSafeInteger(raw.revision)||raw.revision<1||raw.revision>=Number.MAX_SAFE_INTEGER)throw new Error('A valid document revision is required.');
  return {order,theme:raw.theme,adaptive:raw.adaptive,revision:raw.revision};
}
export function pagePosition(pageId:number,order:number[]):number{
  const position=order.indexOf(pageId)+1;if(!position)throw new Error('Referenced page is not included in the draft.');return position;
}
export function moveBrochurePage(order:number[],id:number,to:number):number[]{
  validateBrochureOrder(order);
  const from=order.indexOf(id);
  if(id===1||from<1||!Number.isInteger(to)||to<1||to>=order.length)throw new Error('The cover is fixed in the first position.');
  const next=[...order];next.splice(from,1);next.splice(to,0,id);return validateBrochureOrder(next);
}
// These exact phrases were present in the original imported draft. Resolve them by stable source ID without modifying saved copy.
export function resolveBrochureReferences(page:BrochurePage,order:number[]):BrochurePage{
  const number=(id:number)=>String(pagePosition(id,order));
  const active=(id:number)=>order.includes(id);
  const legacy=(s:string)=>{
    if(page.page_no===5){
      const rates=active(19)?'See selected one-off rates on page '+number(19):'';
      const recurring=[16,23].filter(active).map(number);
      const compare=recurring.length?'compare recurring inspection support on '+(recurring.length===1?'page ':'pages ')+recurring.join(' and '):'';
      const replacement=rates&&compare?rates+' or '+compare+'.':rates?rates+'.':compare?'Please '+compare+'.':'Request an individually agreed scope and quotation.';
      s=s.replace('See selected one-off rates on page 19 or compare recurring inspection support on pages 16 and 23.',replacement);
    }
    if(page.page_no===12)s=s.replace('Selected guide prices are on page 19.',active(19)?'Selected guide prices are on page '+number(19)+'.':'Request a tailored quotation.');
    if(page.page_no===15)s=s.replace(/See page (16|17|18|19)\./g,(_,n)=>active(Number(n))?'See page '+number(Number(n))+'.':'');
    // Explicit reference tokens remain stored; an excluded destination is visibly marked rather than assigned a false page number.
    return s.replace(/\bpage\s+\[\[page:(\d+)\]\]/gi,(_,id)=>active(Number(id))?'page '+number(Number(id)):'a section not included in this draft').replace(/\[\[page:(\d+)\]\]/g,(_,id)=>active(Number(id))?number(Number(id)):'[section not included]');
  };
  const next={...page};for(const key of Object.keys(BROCHURE_FIELD_LIMITS) as BrochureTextKey[])next[key]=legacy(next[key]);return next;
}
export function missingBrochureReferences(page:BrochurePage,order:number[]):number[]{
  const ids=new Set<number>();
  for(const key of Object.keys(BROCHURE_FIELD_LIMITS) as BrochureTextKey[]){
    for(const match of page[key].matchAll(/\[\[page:(\d+)\]\]/g)){const id=Number(match[1]);if(!order.includes(id))ids.add(id);}
  }
  return [...ids];
}

export function parseBrochureBody(body:string): BrochureBlock[] {
  const blocks: BrochureBlock[] = [];
  for (const raw of body.replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/)) {
    const chunk=raw.trim(); if(!chunk)continue;
    const lines=chunk.split('\n');
    if(lines.every(line=>line.trim().startsWith('|')&&line.trim().endsWith('|'))) {
      const rows=lines.map(line=>line.trim().slice(1,-1).split('|').map(cell=>cell.trim())).filter(row=>!row.every(cell=>/^:?-{2,}:?$/.test(cell)));
      if(rows.length)blocks.push({kind:'table',rows}); continue;
    }
    const heading=lines[0].match(/^\*\*(.+)\*\*$/);
    if(heading)blocks.push({kind:'item',heading:heading[1],text:lines.slice(1).join('\n')});
    else blocks.push({kind:'paragraph',text:chunk});
  }
  return blocks;
}
export function contentOf(page: BrochureContent): BrochureContent {
  return {category:page.category,title:page.title,subtitle:page.subtitle,lead:page.lead,body:page.body,callout_heading:page.callout_heading,callout_text:page.callout_text,layout:page.layout};
}
export function validateBrochureContent(input: unknown, pageNo:number): BrochureContent {
  if(!input || typeof input!=='object' || Array.isArray(input))throw new Error('Expected page content.');
  const raw=input as Record<string,unknown>;
  for(const [key,limit] of Object.entries(BROCHURE_FIELD_LIMITS)){
    const v=raw[key]; if(typeof v!=='string'||v.length>limit||/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(v))throw new Error(key+' must be text of at most '+limit+' characters.');
  }
  if(!(raw.title as string).trim())throw new Error('A page title is required.');
  if(typeof raw.layout!=='string'||!(BROCHURE_LAYOUTS as readonly string[]).includes(raw.layout))throw new Error('Select a valid layout.');
  if((pageNo===1)!==(raw.layout==='cover'))throw new Error('Page 1 must be the cover; other pages cannot use the cover layout.');
  if(pageNo===WELCOME_PAGE_ID&&raw.layout!=='letter')throw new Error('The welcome-letter template uses the letter layout.');
  if(pageNo<WELCOME_PAGE_ID&&raw.layout==='letter')throw new Error('Add a new client-letter page instead of changing an original service page.');
  for(const block of parseBrochureBody(raw.body as string)){
    if(block.kind==='table'){
      const columns=block.rows[0].length;
      if(columns<2||columns>5||block.rows.length>60||block.rows.some(row=>row.length!==columns||row.some(c=>c.length>1500)))throw new Error('Tables must have consistent rows, 2–5 columns, at most 60 rows, and cells of at most 1500 characters.');
    }
  }
  return contentOf(raw as BrochureContent);
}
export function brochurePhotoUrl(page: BrochurePage): string {
  return '/api/sales-brochure/pages/'+page.page_no+'/photo?revision='+page.revision;
}
