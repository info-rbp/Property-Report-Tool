import React,{useEffect,useMemo,useRef,useState} from 'react';
import { BROCHURE_DESIGN_GUIDE, BROCHURE_FIELD_LIMITS, BROCHURE_LAYOUTS, WELCOME_PAGE_ID, MAX_BROCHURE_PAGES, MAX_BROCHURE_PAGE_ID, NEW_BROCHURE_LAYOUTS, insertBrochurePage, missingBrochureReferences, brochurePalette, brochurePhotoUrl, contentOf, validateBrochureOrder, moveBrochurePage } from '../types/salesBrochure';
import type { BrochurePage, BrochureTextKey, BrochureLayout, BrochureDocument, BrochureSettings, BrochureRenderOptions, BrochureTheme, ArchivedBrochurePage, NewBrochureLayout } from '../types/salesBrochure';
import { salesBrochureApi,prepareBrochurePhoto } from '../lib/salesBrochureApi';
import { generateSalesBrochurePdf,planBrochurePage,WIDTH,HEIGHT } from '../lib/salesBrochurePdf';
import { downloadPdfBlob } from '../lib/reportPdf';

const labels:Record<BrochureTextKey,string>={category:'Section label',title:'Page heading',subtitle:'Supporting heading',lead:'Introduction',body:'Page content',callout_heading:'Callout heading',callout_text:'Callout text'};
const letterLabels:Partial<Record<BrochureTextKey,string>>={subtitle:'Prepared for / recipient',lead:'Salutation',body:'Letter content',callout_heading:'Closing',callout_text:'Sender name, role and contact'};
const fieldRows:Record<BrochureTextKey,number>={category:1,title:2,subtitle:3,lead:4,body:15,callout_heading:1,callout_text:4};
const button='rounded-md px-3 py-2 text-sm font-semibold border border-slate-300 bg-white text-slate-800 disabled:opacity-50';
function assertDocument(doc:BrochureDocument):BrochureDocument{
  const order=validateBrochureOrder(doc.order);
  if(doc.pages.length!==order.length||doc.pages.some((p,i)=>p.page_no!==order[i]))throw new Error('The saved brochure is incomplete. Contact the administrator before editing.');
  return doc;
}
const DEFAULT_RENDER_OPTIONS:BrochureRenderOptions={};
export function BrochurePreview({page,options=DEFAULT_RENDER_OPTIONS}:{page:BrochurePage;options?:BrochureRenderOptions}){
  const C=brochurePalette(options.theme);
  const plan=useMemo(()=>{try{return {ops:planBrochurePage(page,options),error:''};}catch(e){return {ops:[],error:e instanceof Error?e.message:'Unable to lay out page.'};}},[page,options]);
  if(plan.error)return <div role="alert" className="rounded border border-red-300 bg-red-50 p-5 text-sm text-red-900">{plan.error}</div>;
  return <svg viewBox={'0 0 '+WIDTH+' '+HEIGHT} role="img" aria-label={'Brochure preview: '+page.title} className="w-full h-auto bg-white shadow-lg" style={{fontFamily:'Arial, Helvetica, sans-serif'}}>
    {plan.ops.map((op,i)=>op.kind==='rect'?<rect key={i} x={op.x} y={op.y} width={op.w} height={op.h} fill={op.color}/>:op.kind==='text'?<text key={i} x={op.x} y={op.y} fill={op.color} fontSize={op.size*25.4/72} fontWeight={op.bold?700:400}>{op.value}</text>:<g key={i}><rect x={op.x} y={op.y} width={op.w} height={op.h} fill={op.fill}/>{page.has_photo?<image href={brochurePhotoUrl(page)} x={op.x} y={op.y} width={op.w} height={op.h} preserveAspectRatio={op.fit==='contain'?'xMidYMid meet':'xMidYMid slice'}/>:<text x={op.x+op.w/2} y={op.y+op.h/2} textAnchor="middle" fill={page.layout==='cover'?C.white:C.body} fontSize={3}>Image pending</text>}</g>)}
  </svg>;
}
export default function SalesBrochureEditor(){
  const [pages,setPages]=useState<BrochurePage[]>([]);
  const [settings,setSettings]=useState<BrochureSettings|null>(null);
  const [archived,setArchived]=useState<ArchivedBrochurePage[]>([]);
  const [newLayout,setNewLayout]=useState<NewBrochureLayout>('landscape');
  const [restoreId,setRestoreId]=useState<number|''>('');
  const dragId=useRef<number|null>(null);
  const [draft,setDraft]=useState<BrochurePage|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [previewAll,setPreviewAll]=useState(false);
  const fileRef=useRef<HTMLInputElement>(null);
  const saved=pages.find(p=>p.page_no===draft?.page_no);
  const position=pages.findIndex(p=>p.page_no===draft?.page_no);
  const renderOptions=useMemo<BrochureRenderOptions>(()=>settings?{order:settings.order,theme:settings.theme,adaptive:settings.adaptive}:DEFAULT_RENDER_OPTIONS,[settings]);
  const palette=brochurePalette(settings?.theme);
  const applyDocument=(raw:BrochureDocument,preferredId?:number)=>{const doc=assertDocument(raw);const {pages:ordered,archivedPages,...next}=doc;setSettings(next);setPages(ordered);setArchived(archivedPages);setRestoreId('');setDraft(ordered.find(p=>p.page_no===preferredId)||ordered[0]);};
  const dirty=Boolean(draft&&saved&&JSON.stringify(contentOf(draft))!==JSON.stringify(contentOf(saved)));
  const missingRefs=draft&&settings?missingBrochureReferences(draft,settings.order):[];
  const atPageLimit=pages.length>=MAX_BROCHURE_PAGES;
  const atStorageLimit=pages.length+archived.length>=MAX_BROCHURE_PAGE_ID;
  useEffect(()=>{
    let alive=true;
    salesBrochureApi.document().then(assertDocument).then(doc=>{if(alive)applyDocument(doc);}).catch(e=>{if(alive)setError(String(e.message||e));}).finally(()=>{if(alive)setBusy(false);});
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
  const reload=()=>{if(dirty&&!window.confirm('Discard unsaved changes and reload saved pages?'))return;void run(async()=>{applyDocument(await salesBrochureApi.document(),draft?.page_no);setNotice('Reloaded saved brochure.');});};
  const save=()=>draft&&void run(async()=>{planBrochurePage(draft,renderOptions);accept(await salesBrochureApi.save(draft));setNotice('Page saved to production.');});
  const upload=(file:File)=>draft&&void run(async()=>{const blob=await prepareBrochurePhoto(file);accept(await salesBrochureApi.photo(draft,blob));setNotice('Page photograph saved.');});
  const remove=()=>draft&&window.confirm('Remove the current page photograph?')&&void run(async()=>{accept(await salesBrochureApi.removePhoto(draft));setNotice('Photograph removed.');});
  const exportPdf=()=>void run(async()=>{const doc=assertDocument(await salesBrochureApi.document());const pdf=await generateSalesBrochurePdf(doc.pages,undefined,{order:doc.order,theme:doc.theme,adaptive:doc.adaptive});downloadPdfBlob(pdf,'ProInspect_Sales_Brochure_REVIEW_DRAFT.pdf');setNotice('Downloaded the current saved '+doc.pages.length+'-page review draft.');});
  const saveSettings=(changes:Partial<Pick<BrochureSettings,'order'|'theme'|'adaptive'>>,selected?:number,message='Brochure order and design settings saved to production.')=>{
    if(!settings||busy||dirty)return;
    void run(async()=>{
      const doc=await salesBrochureApi.saveSettings({...settings,...changes});
      applyDocument(doc,selected??draft?.page_no);
      setNotice(message);
    });
  };
  const move=(id:number,to:number)=>{
    if(!settings||dirty||busy)return;
    try{const next=moveBrochurePage(settings.order,id,to);if(next.join(',')!==settings.order.join(','))saveSettings({order:next},id);}
    catch(e){setError(e instanceof Error?e.message:'Unable to reorder page.');}
  };
  const addPage=()=>{
    if(!settings||!draft||busy||dirty||atPageLimit||atStorageLimit)return;
    void run(async()=>{
      const result=await salesBrochureApi.createPage(settings.revision,draft.page_no,newLayout);
      applyDocument(result.document,result.pageId);
      setPreviewAll(false);
      setNotice('New page added and saved. Edit its title and content, then save the page.');
    });
  };
  const removePage=(id:number)=>{
    if(!settings||busy||dirty||id===1)return;
    const page=pages.find(p=>p.page_no===id);if(!page)return;
    if(!window.confirm('Remove "'+page.title+'" from this draft and PDF? Its saved content and photograph will remain available under Removed pages.'))return;
    const index=settings.order.indexOf(id);
    const next=settings.order.filter(p=>p!==id);
    saveSettings({order:next},draft?.page_no===id?(next[Math.min(index,next.length-1)]||1):draft?.page_no,'Page removed from the draft. Restore it from Removed pages whenever needed.');
  };
  const restorePage=()=>{
    if(!settings||!draft||!restoreId||busy||dirty||atPageLimit)return;
    try{
      saveSettings({order:insertBrochurePage(settings.order,restoreId,draft.page_no)},restoreId,'Removed page restored to the draft with its saved content and photograph.');
      setPreviewAll(false);
    }catch(e){setError(e instanceof Error?e.message:'Unable to restore page.');}
  };
  const toggleWelcome=()=>{
    if(!settings)return;
    if(settings.order.includes(WELCOME_PAGE_ID)){removePage(WELCOME_PAGE_ID);}
    else if(!atPageLimit){saveSettings({order:[1,WELCOME_PAGE_ID,...settings.order.slice(1)]},WELCOME_PAGE_ID,'Welcome letter added to the draft.');setPreviewAll(false);}
  };
  const update=(key:BrochureTextKey,value:string)=>setDraft(p=>p?{...p,[key]:value}:p);
  return <main className="min-h-screen bg-slate-100 text-slate-900 pb-20">
    <header className="text-white px-5 py-4 flex flex-wrap gap-4 justify-between items-center border-b-4" style={{backgroundColor:palette.navy,borderColor:palette.lightCyan}}>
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
      {settings&&<section className="bg-white rounded-lg border border-slate-200 p-4 space-y-3" aria-label="Draft design and page structure">
        <div className="flex flex-wrap items-start gap-3 justify-between">
          <div><h2 className="font-bold text-slate-900">Draft structure &amp; design</h2><p className="text-xs text-slate-600 mt-1">Add, remove, restore or rearrange interior pages. The cover remains first; page numbers and original page references update automatically.</p></div>
          <button className={button} disabled={busy||dirty||(atPageLimit&&!settings.order.includes(WELCOME_PAGE_ID))} onClick={toggleWelcome}>{settings.order.includes(WELCOME_PAGE_ID)?'Remove welcome letter':'Add welcome letter'}</button>
        </div>
        <div className="flex flex-wrap gap-4 items-end">
          <label className="block text-sm font-semibold">Document theme<select className="block border rounded p-2 mt-1 font-normal" value={settings.theme} disabled={busy||dirty} onChange={e=>saveSettings({theme:e.target.value as BrochureTheme})}><option value="navy">Navy &amp; cyan brochure</option><option value="editorial">ProInspect editorial · deep green &amp; gold</option></select></label>
          <label className="flex gap-2 items-center text-sm py-2"><input type="checkbox" checked={settings.adaptive} disabled={busy||dirty} onChange={e=>saveSettings({adaptive:e.target.checked})}/>Adaptive spacing &amp; image sizing</label>
          {position>0&&draft&&<label className="block text-sm font-semibold">Move selected page to<select className="block border rounded p-2 mt-1 font-normal" disabled={busy||dirty} value={position} onChange={e=>move(draft.page_no,Number(e.target.value))}>{pages.slice(1).map((p,i)=><option key={p.page_no} value={i+1}>Position {i+2}</option>)}</select></label>}
        </div>
        <div className="border-t border-slate-200 pt-3 space-y-3">
          <div className="flex flex-wrap gap-3 items-end">
            <label className="block text-sm font-semibold">New page template<select className="block w-full border border-slate-300 rounded p-2 mt-1 font-normal" disabled={busy||dirty||atPageLimit||atStorageLimit} value={newLayout} onChange={e=>setNewLayout(e.target.value as NewBrochureLayout)}>{NEW_BROCHURE_LAYOUTS.map(t=><option key={t.layout} value={t.layout}>{t.label}</option>)}</select></label>
            <button className="rounded-md text-white font-semibold px-4 py-2 text-sm disabled:opacity-50" style={{backgroundColor:palette.navy}} disabled={busy||dirty||!draft||atPageLimit||atStorageLimit} onClick={addPage}>+ Add page after selected</button>
            {draft&&draft.page_no!==1&&<button className="rounded-md px-3 py-2 text-sm font-semibold border border-red-300 text-red-800 bg-white disabled:opacity-50" disabled={busy||dirty} onClick={()=>removePage(draft.page_no)}>Remove selected page</button>}
          </div>
          <p className="text-xs text-slate-600">{pages.length} of {MAX_BROCHURE_PAGES} draft pages. New pages are inserted after page {position+1}. Removed pages are excluded from the PDF, but retained for restoration. {atStorageLimit?'The saved-page limit has been reached; restore and edit a removed page instead.':''}</p>
          <details className="border-t border-slate-200 pt-3">
            <summary className="cursor-pointer text-sm font-semibold">Removed pages ({archived.length})</summary>
            {archived.length>0?<div className="flex flex-wrap items-end gap-3 mt-3">
              <label className="block text-sm font-semibold">Choose a saved page<select className="block max-w-full border border-slate-300 rounded p-2 mt-1 font-normal" value={restoreId} disabled={busy||dirty||atPageLimit} onChange={e=>setRestoreId(e.target.value?Number(e.target.value):'')}><option value="">Select a removed page</option>{archived.map(p=><option key={p.page_no} value={p.page_no}>{p.title} (ID {p.page_no}{p.has_photo?' · photo':''})</option>)}</select></label>
              <button className={button} disabled={busy||dirty||!restoreId||atPageLimit} onClick={restorePage}>Restore after selected page</button>
            </div>:<p className="text-sm text-slate-600 mt-2">No removed pages.</p>}
          </details>
        </div>
        <p className="text-xs text-slate-600">Changes to order and theme save immediately. Save any text edits first. The adaptive renderer adjusts layouts and photo frames to use available page space without removing copy. Use [[page:19]] to reference original page ID 19.</p>
        <details className="border-t border-slate-200 pt-3"><summary className="cursor-pointer text-sm font-semibold">Brochure design guidelines</summary><p className="text-xs text-slate-600 mt-2">{BROCHURE_DESIGN_GUIDE.source}</p><ul className="list-disc pl-5 mt-2 text-sm space-y-1">{BROCHURE_DESIGN_GUIDE.rules.map(rule=><li key={rule}>{rule}</li>)}</ul><div className="flex flex-wrap gap-2 mt-3">{[palette.navy,palette.cyan,palette.lightCyan,palette.stone,palette.pale,palette.ink].map(color=><span key={color} className="flex items-center gap-1 text-xs"><span className="inline-block w-5 h-5 border border-slate-300 rounded" style={{backgroundColor:color}}/>{color}</span>)}</div></details>
      </section>}
      {error&&<div role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-900">{error}</div>}
      {notice&&<div role="status" className="rounded border border-teal-300 bg-teal-50 p-3 text-sm text-teal-900">{notice}</div>}
      {draft&&<div className="grid lg:grid-cols-[240px_minmax(0,1fr)] gap-4 items-start">
        <nav aria-label="Brochure pages" className="bg-white rounded-lg border border-slate-200 p-3 lg:sticky lg:top-4 lg:max-h-[80vh] overflow-auto">
          <h2 className="font-bold text-[#102D53] mb-2">{pages.length} pages</h2>
          {pages.map((p,i)=><div key={p.page_no} className="border-b border-slate-100 py-1" draggable={i>0&&!busy&&!dirty} onDragStart={e=>{if(i===0||busy||dirty){e.preventDefault();return;}dragId.current=p.page_no;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(p.page_no));}} onDragEnd={()=>{dragId.current=null;}} onDragOver={e=>{if(i>0&&dragId.current!==null&&!busy&&!dirty){e.preventDefault();e.dataTransfer.dropEffect='move';}}} onDrop={e=>{e.preventDefault();const id=dragId.current;dragId.current=null;if(i>0&&id!==null)move(id,i);}}>
            <button disabled={busy} onClick={()=>choose(p.page_no)} aria-current={draft.page_no===p.page_no?'page':undefined} className={'w-full text-left px-3 py-2 rounded text-sm flex gap-2 '+(draft.page_no===p.page_no?'bg-[#102D53] text-white':'hover:bg-slate-100')}><span className="shrink-0 tabular-nums font-semibold">{String(i+1).padStart(2,'0')}</span><span>{p.title}{p.page_no===WELCOME_PAGE_ID&&<span className="block text-xs opacity-80">Welcome letter</span>}</span></button>
            {i===0?<p className="text-xs text-slate-500 px-3 pb-1">Cover · fixed position</p>:<div className="flex items-center gap-1 px-3 py-1"><span className="text-xs text-slate-500 flex-1">ID {p.page_no} · drag to move</span><button className="border rounded px-2 py-1 disabled:opacity-40" aria-label={'Move '+p.title+' up'} title="Move up" disabled={busy||dirty||i===1} onClick={()=>move(p.page_no,i-1)}>↑</button><button className="border rounded px-2 py-1 disabled:opacity-40" aria-label={'Move '+p.title+' down'} title="Move down" disabled={busy||dirty||i===pages.length-1} onClick={()=>move(p.page_no,i+1)}>↓</button><button className="border border-red-200 text-red-700 rounded px-2 py-1 disabled:opacity-40" aria-label={'Remove '+p.title} title="Remove page" disabled={busy||dirty} onClick={()=>removePage(p.page_no)}>×</button></div>}
          </div>)}
        </nav>
        {previewAll?<div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{pages.map((p,i)=><div key={p.page_no}><BrochurePreview page={p} options={renderOptions}/><button className={button+' mt-2'} onClick={()=>{choose(p.page_no);setPreviewAll(false);}}>Edit page {i+1}</button></div>)}</div>:
        <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 items-start">
          <section className="bg-white rounded-lg border border-slate-200 p-4 space-y-4">
            <div className="flex justify-between gap-2 items-start"><div><h2 className="text-lg text-[#102D53] font-bold">Page {position+1} of {pages.length}</h2><p className="text-xs text-slate-600">Page ID {draft.page_no} · Revision {draft.revision} · saved {new Date(draft.updated_at).toLocaleString('en-AU')}</p></div><button disabled={busy||!dirty} onClick={save} className="rounded-md bg-[#102D53] text-white font-semibold px-4 py-2 text-sm disabled:opacity-50">Save page</button></div>
            <fieldset disabled={busy} className="space-y-4">
              <label className="block text-sm font-semibold">Layout<select className="block w-full border rounded p-2 mt-1 font-normal" value={draft.layout} onChange={e=>setDraft(p=>p?{...p,layout:e.target.value as BrochureLayout}:p)}>{BROCHURE_LAYOUTS.filter(l=>draft.page_no===1?l==='cover':draft.page_no===WELCOME_PAGE_ID?l==='letter':l!=='cover'&&(draft.page_no>WELCOME_PAGE_ID||l!=='letter')).map(l=><option key={l} value={l}>{l}</option>)}</select></label>
              {(Object.keys(labels) as BrochureTextKey[]).map(key=><label key={key} className="block text-sm font-semibold">{draft.layout==='letter'?(letterLabels[key]||labels[key]):labels[key]}<textarea rows={fieldRows[key]} maxLength={BROCHURE_FIELD_LIMITS[key]} value={draft[key]} onChange={e=>update(key,e.target.value)} className="block w-full border border-slate-300 rounded p-2 mt-1 font-normal text-sm resize-y"/>{key==='body'&&<span className="block text-xs text-slate-600 mt-1 font-normal">Use **Heading** on its own line, then text. Separate paragraphs or items with blank lines. Tables: |Column 1|Column 2| on each row; keep column counts consistent. Dynamic reference: [[page:19]] uses the stable page ID.</span>}</label>)}
            </fieldset>
            {missingRefs.length>0&&<div role="status" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">References to page IDs {missingRefs.join(', ')} point outside the current draft. Restore those pages or edit the references. The preview and PDF mark them as not included.</div>}
            <div className="border-t pt-4 space-y-2">
              <h3 className="font-bold text-[#102D53]">Page photograph</h3>
              <p className="text-xs text-slate-600">Save text edits first. Upload a replacement JPEG, PNG or WebP (up to 24 MB); it is resized and stored privately.</p>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||dirty} className="block w-full text-sm" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)upload(f);}} aria-label="Upload page photograph"/>
              {draft.has_photo&&<button className={button} disabled={busy||dirty} onClick={remove}>Remove photograph</button>}
            </div>
            <div className="flex gap-2"><button className={button} disabled={busy||position<=0} onClick={()=>choose(pages[position-1].page_no)}>Previous</button><button className={button} disabled={busy||position>=pages.length-1} onClick={()=>choose(pages[position+1].page_no)}>Next</button></div>
          </section>
          <section className="xl:sticky xl:top-4 min-w-0"><div className="flex items-center justify-between mb-2"><h2 className="font-semibold text-[#102D53]">Document preview</h2><span className="text-xs text-slate-600">A4 · shared PDF layout</span></div><BrochurePreview page={draft} options={renderOptions}/></section>
        </div>}
      </div>}
    </div>
  </main>;
}
