import jsPDF from 'jspdf';
import { ORIGINAL_PAGE_ORDER, WELCOME_PAGE_ID, brochurePalette, brochurePhotoUrl, parseBrochureBody, validateBrochureContent, validateBrochureOrder, pagePosition, resolveBrochureReferences } from '../types/salesBrochure';
import type { BrochurePage, BrochureBlock, BrochureRenderOptions, BrochureLayout } from '../types/salesBrochure';

type Rect = {kind:'rect';x:number;y:number;w:number;h:number;color:string};
type Text = {kind:'text';x:number;y:number;value:string;size:number;bold:boolean;color:string};
type Photo = {kind:'photo';x:number;y:number;w:number;h:number;fill:string;fit:'cover'|'contain'};
export type BrochureOp = Rect|Text|Photo;
export const WIDTH=210, HEIGHT=297;
const M=14, END=278, CONTENT=182;
const clean=(s:string)=>s.replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u2026/g,'...').replace(/\u2022/g,'-').replace(/\u00a0/g,' ').replace(/\t/g,' ');
const font=(pdf:jsPDF,size:number,bold:boolean)=>{pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);};
function lines(pdf:jsPDF,value:string,w:number,size:number,bold:boolean):string[]{
  font(pdf,size,bold);
  return clean(value).split(/\r?\n/).flatMap(s=>s.trim()?pdf.splitTextToSize(s,w) as string[]:['']);
}
function compose(pdf:jsPDF,page:BrochurePage,scale:number,options:BrochureRenderOptions,order:number[]):BrochureOp[]|null {
  const C=brochurePalette(options.theme),isCover=page.layout==='cover',adaptive=options.adaptive!==false;
  const ops:BrochureOp[]=[];
  const rect=(x:number,y:number,w:number,h:number,color:string)=>ops.push({kind:'rect',x,y,w,h,color});
  const photo=(x:number,y:number,w:number,h:number,fit:'cover'|'contain'='cover')=>ops.push({kind:'photo',x,y,w,h,fill:isCover?C.coverPanel:C.pale,fit});
  const text=(s:string,x:number,y:number,w:number,pt:number,bold=false,color=C.body)=>{
    if(!s.trim())return y;
    const size=pt*scale, step=size*0.435;
    for(const line of lines(pdf,s,w,size,bold)){if(line)ops.push({kind:'text',x,y:y+size*0.31,value:line,size,bold,color});y+=step;}
    return y;
  };
  const measure=(s:string,w:number,pt:number,bold=false)=>s.trim()?lines(pdf,s,w,pt*scale,bold).length*pt*scale*0.435:0;
  const footer=()=>{
    rect(0,282,WIDTH,15,C.navy);rect(0,280.7,WIDTH,1.3,C.lightCyan);
    const size=7;
    ops.push({kind:'text',x:M,y:289,value:'PROINSPECT / PERTH, WA',size,bold:true,color:C.white},
      {kind:'text',x:81,y:289,value:'info@proinspect.systems',size,bold:false,color:C.white},
      {kind:'text',x:177,y:289,value:String(pagePosition(page.page_no,order)).padStart(2,'0')+' / '+order.length,size,bold:true,color:C.white},
      {kind:'text',x:M,y:294,value:'REVIEW DRAFT - NOT FOR CLIENT ISSUE',size:6,bold:true,color:C.lightCyan});
  };
  const item=(b:Extract<BrochureBlock,{kind:'item'}>,x:number,y:number,w:number,bullet:boolean)=>{
    if(bullet){rect(x,y+2,2.2,2.2,C.cyan);x+=5;w-=5;}
    y=text(b.heading,x,y,w,11,true,isCover?C.white:C.ink);
    y=text(b.text,x,y+0.5,w,10.3,false,isCover?C.white:C.body);
    return y+3;
  };
  const callout=(x:number,y:number,w:number)=>{
    if(!page.callout_heading.trim()&&!page.callout_text.trim())return y;
    const h=measure(page.callout_heading,w-10,10.5,true)+measure(page.callout_text,w-10,10)+7;
    rect(x,y,w,h,isCover?C.coverPanel:C.pale);rect(x,y,1.2,h,isCover?C.lightCyan:C.cyan);
    let z=text(page.callout_heading,x+5,y+3,w-10,10.5,true,isCover?C.lightCyan:C.ink);
    text(page.callout_text,x+5,z,w-10,10,false,isCover?C.white:C.body);
    return y+h+4;
  };
  const table=(rows:string[][],x:number,y:number,w:number)=>{
    const n=rows[0].length;
    const priceTable=n===2&&/price|fee|cost|amount/i.test(rows[0][1]);
    const ratios=n===2?(priceTable?[0.74,0.26]:[0.40,0.60]):n===3?[0.44,0.28,0.28]:n===5?[0.29,0.1775,0.1775,0.1775,0.1775]:Array(n).fill(1/n);
    const widths=ratios.map(r=>w*r);
    for(let r=0;r<rows.length;r++){
      const header=r===0, pt=n>=5?8.1:n===2?9.4:9.2;
      const height=Math.max(...rows[r].map((cell,i)=>measure(cell,widths[i]-4,pt,header||i===0)),pt*scale*0.435)+3.4;
      rect(x,y,w,height,header?C.navy:isCover?C.coverPanel:r%2===0?C.white:C.pale);
      let cx=x;
      for(let i=0;i<n;i++){
        text(rows[r][i],cx+2,y+1.5,widths[i]-4,pt,header||i===0,header||isCover?C.white:C.ink);
        cx+=widths[i];
      }
      y+=height;
    }
    return y+3;
  };
  const blocks=parseBrochureBody(page.body);
  const list=(x:number,y:number,w:number,items:BrochureBlock[])=>{
    for(const b of items){
      if(b.kind==='table')y=table(b.rows,x,y,w);
      else if(b.kind==='item')y=item(b,x,y,w,true);
      else y=text(b.text,x,y,w,10.3,false,isCover?C.white:C.body)+3;
    }
    return y;
  };
  const cards=(x:number,y:number,w:number,items:BrochureBlock[])=>{
    const cw=(w-5)/2;
    for(let i=0;i<items.length;){
      const a=items[i],b=items[i+1];
      if(a.kind!=='item'){y=list(x,y,w,[a]);i++;continue;}
      const pair=b?.kind==='item'?[a,b]:[a];
      const h=Math.max(...pair.map(v=>measure(v.heading,cw-10,11,true)+measure(v.text,cw-10,10.3)+10));
      pair.forEach((v,j)=>{const cx=x+j*(cw+5);rect(cx,y,cw,h,isCover?C.coverPanel:C.pale);rect(cx,y,12,1.3,isCover?C.lightCyan:C.cyan);item(v,cx+5,y+4,cw-10,false);});
      y+=h+4;i+=pair.length;
    }
    return y;
  };
  rect(0,0,WIDTH,HEIGHT,isCover?C.navy:C.white);
  if(page.layout==='cover'){
    text('ProInspect',M,12,175,22,true,C.white);
    text(options.theme==='editorial'?'PROPERTY SERVICES':'INSPECT. REPORT. PROTECT.',M,23,175,8,true,C.lightCyan);
    let y=text(page.category,M,38,96,9,true,C.lightCyan)+5;
    y=text(page.title,M,y,96,27,true,C.white)+5;
    rect(M,y,17,1.2,C.lightCyan);y+=5;
    y=text(page.subtitle,M,y,96,12.5,false,C.white)+3;
    y=text(page.lead,M,y,96,10.5,false,C.white);
    if(y>155)return null;
    photo(115,35,81,119);
    rect(M,162,CONTENT,0.6,C.lightCyan);
    y=cards(M,168,CONTENT,blocks);
    y=callout(M,y,CONTENT);
    if(y>END)return null;
    footer();return ops;
  }
  rect(0,0,WIDTH,22,C.navy);rect(0,22,WIDTH,1.4,C.lightCyan);
  text('ProInspect',M,5,150,17,true,C.white);
  text(options.theme==='editorial'?'PROPERTY SERVICES':'INSPECT. REPORT. PROTECT.',M,14,150,7,true,C.lightCyan);
  let y=text(page.category,M,29,CONTENT,9,true,C.cyan)+2;
  y=text(page.title,M,y,CONTENT,page.layout==='letter'?26:27,true,C.ink)+2;
  rect(M,y,17,1.1,C.cyan);y+=4;
  y=text(page.subtitle,M,y,CONTENT,13,true,C.body)+3;
  if(page.layout==='letter'){
    y+=5;
    y=text(page.lead,M,y,CONTENT,12,true,C.ink)+5;
    for(const block of blocks){
      if(block.kind==='paragraph')y=text(block.text,M,y,CONTENT,11.8,false,C.body)+4;
      else y=list(M,y,CONTENT,[block])+2;
    }
    y+=5;
    y=text(page.callout_heading,M,y,CONTENT,11.8,true,C.ink)+2;
    y=text(page.callout_text,M,y,CONTENT,11.3,false,C.body)+3;
    if(y>END)return null;
    if(page.has_photo){const remaining=END-y;if(remaining<24)return null;photo(M,y+2,CONTENT,Math.min(remaining-2,74));}
    footer();return ops;
  }
  y=text(page.lead,M,y,CONTENT,11)+3;
  if(y>END)return null;
  // Floor-plan diagrams are evidence, not decorative photography: display the complete image above its explanation.
  if(page.layout==='landscape'&&page.has_photo&&/\bFLOOR PLAN\b/i.test(page.category)){
    const h=125;
    if(y+h+5>END)return null;
    photo(M,y+2,CONTENT,h,'contain');
    y=list(M,y+h+5,CONTENT,blocks);
    y=callout(M,y,CONTENT);
    if(y>END)return null;
  }else if(page.layout==='split'&&(page.has_photo||page.page_no<WELCOME_PAGE_ID)){
    const start=y, left=114;
    y=list(M,y,left,blocks);
    y=callout(M,y,left);
    if(y>END||END-start<30)return null;
    photo(M+left+5,start,CONTENT-left-5,adaptive?END-start:Math.min(143,END-start));
  }else{
    y=page.layout==='cards'||(page.layout==='steps'&&adaptive)?cards(M,y,CONTENT,blocks):list(M,y,CONTENT,blocks);
    y=callout(M,y,CONTENT);
    const needsPhoto=page.has_photo||(page.page_no<WELCOME_PAGE_ID&&page.layout!=='table');
    if(needsPhoto){
      const remaining=END-y;
      if(remaining<24)return null;
      const h=adaptive?remaining-2:Math.min(page.layout==='table'?42:66,remaining);
      photo(M,adaptive?y+2:END-h,CONTENT,h);
    }else if(y>END)return null;
  }
  footer();return ops;
}
export function planBrochurePage(page:BrochurePage,options:BrochureRenderOptions={}):BrochureOp[]{
  validateBrochureContent(page,page.page_no);
  const order=validateBrochureOrder(options.order||(page.page_no>=WELCOME_PAGE_ID?[1,page.page_no,...ORIGINAL_PAGE_ORDER.slice(1)]:ORIGINAL_PAGE_ORDER));
  page=resolveBrochureReferences(page,order);
  // Keep the source's page numbers and cross-references intact. Do not truncate content.
  // Reject unsupported characters rather than silently replacing them.
  for(const value of [page.category,page.title,page.subtitle,page.lead,page.body,page.callout_heading,page.callout_text]){
    if(/[^\x09\x0a\x0d\x20-\xff]/.test(clean(value)))throw new Error('Page '+page.page_no+' contains characters not supported by the current PDF font.');
  }
  const pdf=new jsPDF({unit:'mm',format:'a4'});
  const adaptive=options.adaptive!==false;
  const scales=adaptive&&page.layout!=='cover'&&page.layout!=='letter'?[1.12,1.06,1,.96,.92,.88,.84,.80,.76]:[1,.96,.92,.88,.84,.80,.76];
  const candidates:BrochureLayout[]=[page.layout];
  if(adaptive&&!['cover','letter','table'].includes(page.layout)){
    // Preserve explicit tables and letters. Try alternative arrangements before reducing type.
    if(parseBrochureBody(page.body).every(b=>b.kind==='item'))candidates.push('cards');
    candidates.push('landscape','split');
  }
  for(const scale of scales){
    for(const layout of new Set(candidates)){
      const plan=compose(pdf,{...page,layout},scale,options,order);if(plan)return plan;
    }
  }
  throw new Error('Page '+page.page_no+' is too long for its layout. Shorten the text or select a different layout before exporting.');
}
export async function generateSalesBrochurePdf(pages:BrochurePage[],loadPhoto: (page:BrochurePage)=>Promise<Uint8Array> = async page=>{
  const response=await fetch(brochurePhotoUrl(page),{credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw new Error('Page '+page.page_no+' image changed or is unavailable. Reload the saved brochure.');
  return new Uint8Array(await response.arrayBuffer());
},options:BrochureRenderOptions={}):Promise<Blob>{
  const order=validateBrochureOrder(pages.map(p=>p.page_no));
  const renderOptions={...options,order};
  const C=brochurePalette(options.theme);
  const plans=pages.map(page=>planBrochurePage(page,renderOptions));
  const pdf=new jsPDF({unit:'mm',format:'a4',orientation:'portrait',compress:true,putOnlyUsedFonts:true});
  pdf.setProperties({title:'ProInspect Residential & Co-Living Property Services - Review Draft',author:'ProInspect',subject:'Client services and subscription guide'});
  for(let i=0;i<pages.length;i++){
    if(i)pdf.addPage('a4','portrait');
    const page=pages[i],plan=plans[i];
    let image:Uint8Array|undefined;
    if(page.has_photo){image=await loadPhoto(page);}
    for(const op of plan){
      if(op.kind==='rect'){pdf.setFillColor(op.color);pdf.rect(op.x,op.y,op.w,op.h,'F');}
      else if(op.kind==='text'){font(pdf,op.size,op.bold);pdf.setTextColor(op.color);pdf.text(op.value,op.x,op.y);}
      else{
        pdf.setFillColor(op.fill);pdf.rect(op.x,op.y,op.w,op.h,'F');
        if(image){
          const props=pdf.getImageProperties(image);
          const scale=(op.fit==='contain'?Math.min:Math.max)(op.w/props.width,op.h/props.height),w=props.width*scale,h=props.height*scale;
          // jsPDF's default rect style strokes and consumes the path (S), leaving nothing for W to clip.
          // Defer painting with a null style so the clipping rectangle remains the current path.
          pdf.saveGraphicsState();pdf.rect(op.x,op.y,op.w,op.h,null);pdf.clip();pdf.discardPath();
          pdf.addImage(image,'JPEG',op.x+(op.w-w)/2,op.y+(op.h-h)/2,w,h,undefined,'FAST');pdf.restoreGraphicsState();
        }else{
          font(pdf,9,false);pdf.setTextColor(page.layout==='cover'?C.white:C.body);pdf.text('Image pending',op.x+op.w/2,op.y+op.h/2,{align:'center'});
        }
      }
    }
  }
  if(pdf.getNumberOfPages()!==order.length)throw new Error('Unexpected brochure page count.');
  return pdf.output('blob');
}
