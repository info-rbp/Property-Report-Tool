export const BROCHURE_PAGE_COUNT = 23;
export const BROCHURE_LAYOUTS = ['cover','landscape','split','steps','cards','table'] as const;
export type BrochureLayout = typeof BROCHURE_LAYOUTS[number];
export const BROCHURE_FIELD_LIMITS = {
  category: 100, title: 180, subtitle: 600, lead: 3500, body: 20000,
  callout_heading: 200, callout_text: 1800,
} as const;
export type BrochureTextKey = keyof typeof BROCHURE_FIELD_LIMITS;
export type BrochureContent = Record<BrochureTextKey,string> & {layout: BrochureLayout};
export type BrochurePage = BrochureContent & {page_no: number; revision: number; has_photo: boolean; updated_at: string; updated_by: string};
export type BrochureBlock = {kind:'item'; heading:string; text:string} | {kind:'paragraph'; text:string} | {kind:'table'; rows:string[][]};
export const BROCHURE_COLORS = {navy:'#102D53', cyan:'#1699A9', lightCyan:'#72D2D9', body:'#425961', pale:'#E8EFF2', line:'#DCE5E8', white:'#FFFFFF'};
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
