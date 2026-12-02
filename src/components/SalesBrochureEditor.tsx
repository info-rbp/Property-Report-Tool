import React,{useEffect,useMemo,useRef,useState} from 'react';
import { BROCHURE_COLORS as C, BROCHURE_FIELD_LIMITS, BROCHURE_LAYOUTS, BROCHURE_PAGE_COUNT, brochurePhotoUrl, contentOf } from '../types/salesBrochure';
import type { BrochurePage, BrochureTextKey, BrochureLayout } from '../types/salesBrochure';
import { salesBrochureApi,prepareBrochurePhoto } from '../lib/salesBrochureApi';
import { generateSalesBrochurePdf,planBrochurePage,WIDTH,HEIGHT } from '../lib/salesBrochurePdf';
import { downloadPdfBlob } from '../lib/reportPdf';

const labels:Record<BrochureTextKey,string>={category:'Section label',title:'Page heading',subtitle:'Supporting heading',lead:'Introduction',body:'Page content',callout_heading:'Callout heading',callout_text:'Callout text'};
const fieldRows:Record<BrochureTextKey,number>={category:1,title:2,subtitle:3,lead:4,body:15,callout_heading:1,callout_text:4};
const button='rounded-md px-3 py-2 text-sm font-semibold border border-slate-300 bg-white text-slate-800 disabled:opacity-50';
function assertComplete(pages:BrochurePage[]):BrochurePage[]{
  if(pages.length!==BROCHURE_PAGE_COUNT||pages.some((p,i)=>p.page_no!==i+1))throw new Error('The saved brochure is incomplete. Contact the administrator before editing.');
  return pages;
}
export function BrochurePreview({page}:{page:BrochurePage}){
  const plan=useMemo(()=>{try{return {ops:planBrochurePage(page),error:''};}catch(e){return {ops:[],error:e instanceof Error?e.message:'Unable to lay out page.'};}},[page]);
  if(plan.error)return <div role="alert" className="rounded border border-red-300 bg-red-50 p-5 text-sm text-red-900">{plan.error}</div>;
  return <svg viewBox={'0 0 '+WIDTH+' '+HEIGHT} role="img" aria-label={'Brochure preview: '+page.title} className="w-full h-auto bg-white shadow-lg" style={{fontFamily:'Arial, Helvetica, sans-serif'}}>
    {plan.ops.map((op,i)=>op.kind==='rect'?<rect key={i} x={op.x} y={op.y} width={op.w} height={op.h} fill={op.color}/>:op.kind==='text'?<text key={i} x={op.x} y={op.y} fill={op.color} fontSize={op.size*25.4/72} fontWeight={op.bold?700:400}>{op.value}</text>:<g key={i}><rect x={op.x} y={op.y} width={op.w} height={op.h} fill={C.pale}/>{page.has_photo?<image href={brochurePhotoUrl(page)} x={op.x} y={op.y} width={op.w} height={op.h} preserveAspectRatio="xMidYMid meet"/>:<text x={op.x+op.w/2} y={op.y+op.h/2} textAnchor="middle" fill={C.body} fontSize={3}>Image pending</text>}</g>)}
  </svg>;
}
export default function SalesBrochureEditor(){
  const [pages,setPages]=useState<BrochurePage[]>([]);
  const [draft,setDraft]=useState<BrochurePage|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [previewAll,setPreviewAll]=useState(false);
  const fileRef=useRef<HTMLInputElement>(null);
  const saved=pages.find(p=>p.page_no===draft?.page_no);
  const dirty=Boolean(draft&&saved&&JSON.stringify(contentOf(draft))!==JSON.stringify(contentOf(saved)));
  useEffect(()=>{
    let alive=true;
    salesBrochureApi.list().then(assertComplete).then(rows=>{if(alive){setPages(rows);setDraft(rows[0]);}}).catch(e=>{if(alive)setError(String(e.message||e));}).finally(()=>{if(alive)setBusy(false);});
    return ()=>{alive=false;};
  },[]);
  useEffect(()=>{
    if(!dirty)return;
    const before=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};
    window.addEventListener('beforeunload',before);
    return ()=>window.removeEventListener('beforeunload',before);
  },[dirty]);
  const accept=(row:BrochurePage)=>{setPages(old=>old.map(p=>p.page_no===row.page_no?row:p));setDraft(row);};
  const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Unable to complete request.');}finally{setBusy(false);}};
  const choose=(n:number)=>{if(busy||n===draft?.page_no)return;if(dirty&&!window.confirm('Discard unsaved changes to this page?'))return;setDraft(pages.find(p=>p.page_no===n)||null);setNotice('');setError('');setPreviewAll(false);};
  const reload=()=>{if(dirty&&!window.confirm('Discard unsaved changes and reload saved pages?'))return;void run(async()=>{const rows=assertComplete(await salesBrochureApi.list());setPages(rows);setDraft(rows.find(p=>p.page_no===draft?.page_no)||rows[0]);setNotice('Reloaded saved brochure.');});};
  const save=()=>draft&&void run(async()=>{planBrochurePage(draft);accept(await salesBrochureApi.save(draft));setNotice('Page saved to production.');});
  const upload=(file:File)=>draft&&void run(async()=>{const blob=await prepareBrochurePhoto(file);accept(await salesBrochureApi.photo(draft,blob));setNotice('Page photograph saved.');});
  const remove=()=>draft&&window.confirm('Remove the current page photograph?')&&void run(async()=>{accept(await salesBrochureApi.removePhoto(draft));setNotice('Photograph removed.');});
  const exportPdf=()=>void run(async()=>{const rows=assertComplete(await salesBrochureApi.list());const pdf=await generateSalesBrochurePdf(rows);downloadPdfBlob(pdf,'ProInspect_Sales_Brochure_REVIEW_DRAFT.pdf');setNotice('Downloaded the current saved 23-page review draft.');});
  const update=(key:BrochureTextKey,value:string)=>setDraft(p=>p?{...p,[key]:value}:p);
  return <main className="min-h-screen bg-slate-100 text-slate-900 pb-20">
    <header className="bg-[#102D53] text-white px-5 py-4 flex flex-wrap gap-4 justify-between items-center border-b-4 border-[#72D2D9]">
      <div><a href="/" className="text-sm underline text-[#b9e8ec]">Back to Report Creation Tool</a><h1 className="font-bold text-xl mt-1">ProInspect Sales &amp; Corporate Documents</h1><p className="text-sm text-[#b9e8ec]">Residential &amp; Co-Living Sales Brochure</p></div>
      <span className="rounded bg-white/10 px-3 py-2 text-sm font-semibold">REVIEW DRAFT</span>
    </header>
    <div className="max-w-[1600px] mx-auto p-4 lg:p-6 space-y-4">
      <div className="border border-amber-300 bg-amber-50 rounded-md px-4 py-3 text-sm text-amber-950">Internal review only. Guide rates, allowances, service commitments and legal wording require approval before client issue. No booking, billing or acceptance is activated.</div>
      <div className="flex flex-wrap gap-2 items-center">
        <button className={button} disabled={busy} onClick={reload}>Reload saved pages</button>
        <button className={button} disabled={busy||dirty||!draft} onClick={()=>setPreviewAll(v=>!v)}>{previewAll?'Edit selected page':'Preview all pages'}</button>
        <button className="rounded-md bg-[#102D53] text-white font-semibold px-4 py-2 text-sm disabled:opacity-50" disabled={busy||dirty||!draft} onClick={exportPdf}>Download review PDF</button>
        {busy&&<span role="status" className="text-sm text-slate-600">Working…</span>}
        {dirty&&<span className="text-sm font-semibold text-amber-800">Unsaved changes</span>}
      </div>
      {error&&<div role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-900">{error}</div>}
      {notice&&<div role="status" className="rounded border border-teal-300 bg-teal-50 p-3 text-sm text-teal-900">{notice}</div>}
      {draft&&<div className="grid lg:grid-cols-[240px_minmax(0,1fr)] gap-4 items-start">
        <nav aria-label="Brochure pages" className="bg-white rounded-lg border border-slate-200 p-3 lg:sticky lg:top-4 lg:max-h-[80vh] overflow-auto">
          <h2 className="font-bold text-[#102D53] mb-2">23 pages</h2>
          {pages.map(p=><button key={p.page_no} disabled={busy} onClick={()=>choose(p.page_no)} aria-current={draft.page_no===p.page_no?'page':undefined} className={'w-full text-left px-3 py-2 rounded text-sm flex gap-2 '+(draft.page_no===p.page_no?'bg-[#102D53] text-white':'hover:bg-slate-100')}><span className="shrink-0 tabular-nums font-semibold">{String(p.page_no).padStart(2,'0')}</span><span>{p.title}</span></button>)}
        </nav>
        {previewAll?<div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{pages.map(p=><div key={p.page_no}><BrochurePreview page={p}/><button className={button+' mt-2'} onClick={()=>{choose(p.page_no);setPreviewAll(false);}}>Edit page {p.page_no}</button></div>)}</div>:
        <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 items-start">
          <section className="bg-white rounded-lg border border-slate-200 p-4 space-y-4">
            <div className="flex justify-between gap-2 items-start"><div><h2 className="text-lg text-[#102D53] font-bold">Page {draft.page_no} of 23</h2><p className="text-xs text-slate-600">Revision {draft.revision} · saved {new Date(draft.updated_at).toLocaleString('en-AU')}</p></div><button disabled={busy||!dirty} onClick={save} className="rounded-md bg-[#102D53] text-white font-semibold px-4 py-2 text-sm disabled:opacity-50">Save page</button></div>
            <fieldset disabled={busy} className="space-y-4">
              <label className="block text-sm font-semibold">Layout<select className="block w-full border rounded p-2 mt-1 font-normal" value={draft.layout} onChange={e=>setDraft(p=>p?{...p,layout:e.target.value as BrochureLayout}:p)}>{BROCHURE_LAYOUTS.filter(l=>draft.page_no===1?l==='cover':l!=='cover').map(l=><option key={l} value={l}>{l}</option>)}</select></label>
              {(Object.keys(labels) as BrochureTextKey[]).map(key=><label key={key} className="block text-sm font-semibold">{labels[key]}<textarea rows={fieldRows[key]} maxLength={BROCHURE_FIELD_LIMITS[key]} value={draft[key]} onChange={e=>update(key,e.target.value)} className="block w-full border border-slate-300 rounded p-2 mt-1 font-normal text-sm resize-y"/>{key==='body'&&<span className="block text-xs text-slate-600 mt-1 font-normal">Use **Heading** on its own line, then text. Separate items with blank lines. Tables: |Column 1|Column 2| on each row; keep column counts consistent.</span>}</label>)}
            </fieldset>
            <div className="border-t pt-4 space-y-2">
              <h3 className="font-bold text-[#102D53]">Page photograph</h3>
              <p className="text-xs text-slate-600">Save text edits first. Upload a replacement JPEG, PNG or WebP (up to 24 MB); it is resized and stored privately.</p>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||dirty} className="block w-full text-sm" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)upload(f);}} aria-label="Upload page photograph"/>
              {draft.has_photo&&<button className={button} disabled={busy||dirty} onClick={remove}>Remove photograph</button>}
            </div>
            <div className="flex gap-2"><button className={button} disabled={busy||draft.page_no===1} onClick={()=>choose(draft.page_no-1)}>Previous</button><button className={button} disabled={busy||draft.page_no===23} onClick={()=>choose(draft.page_no+1)}>Next</button></div>
          </section>
          <section className="xl:sticky xl:top-4 min-w-0"><div className="flex items-center justify-between mb-2"><h2 className="font-semibold text-[#102D53]">Document preview</h2><span className="text-xs text-slate-600">A4 · shared PDF layout</span></div><BrochurePreview page={draft}/></section>
        </div>}
      </div>}
    </div>
  </main>;
}
