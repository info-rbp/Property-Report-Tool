import { brochurePhotoUrl, contentOf } from '../types/salesBrochure';
import type { BrochurePage, BrochureDocument, BrochureSettings, NewBrochureLayout, NewBrochurePageResult } from '../types/salesBrochure';
const base='/api/sales-brochure/pages';
async function request<T>(path:string,init?:RequestInit):Promise<T>{
  const response=await fetch(path,{...init,credentials:'same-origin',cache:'no-store'});
  if(!response.ok){let message='Request failed ('+response.status+')';try{const data=await response.json() as {error?:string};message=data.error||message;}catch{}throw new Error(message);}
  return response.json() as Promise<T>;
}
export const salesBrochureApi={
  document:()=>request<BrochureDocument>('/api/sales-brochure/document'),
  saveSettings:(settings:BrochureSettings)=>request<BrochureDocument>('/api/sales-brochure/document',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(settings)}),
  createPage:(revision:number,afterId:number,layout:NewBrochureLayout)=>request<NewBrochurePageResult>('/api/sales-brochure/document/pages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,afterId,layout})}),
  list:()=>request<BrochurePage[]>(base),
  save:(page:BrochurePage)=>request<BrochurePage>(base+'/'+page.page_no,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...contentOf(page),revision:page.revision})}),
  photo:(page:BrochurePage,blob:Blob)=>request<BrochurePage>(brochurePhotoUrl(page),{method:'PUT',headers:{'Content-Type':'image/jpeg'},body:blob}),
  removePhoto:(page:BrochurePage)=>request<BrochurePage>(brochurePhotoUrl(page),{method:'DELETE'}),
};
export async function prepareBrochurePhoto(file:File):Promise<Blob>{
  if(file.size>24*1024*1024)throw new Error('Image exceeds 24 MB.');
  let bitmap:ImageBitmap;
  try{bitmap=await createImageBitmap(file);}catch{throw new Error('Unable to decode this image. Choose a JPEG, PNG or WebP.');}
  try{
    const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Unable to prepare image.');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',0.86));
    if(!blob||blob.size>3*1024*1024)throw new Error('Prepared image exceeds 3 MB.');
    return blob;
  }finally{bitmap.close();}
}
