import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { Database } from 'bun:sqlite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BrochurePreview } from '../src/components/SalesBrochureEditor';
import { generateSalesBrochurePdf,planBrochurePage } from '../src/lib/salesBrochurePdf';
import { parseBrochureBody,validateBrochureContent,validateBrochureOrder,moveBrochurePage,resolveBrochureReferences,brochurePalette,ORIGINAL_PAGE_ORDER,WELCOME_PAGE_ID,MAX_BROCHURE_PAGES,NEW_BROCHURE_LAYOUTS,createBrochurePageContent,insertBrochurePage,missingBrochureReferences } from '../src/types/salesBrochure';
import type { BrochurePage, BrochureDocument, NewBrochurePageResult } from '../src/types/salesBrochure';
import { handleSalesBrochureApi } from '../worker/salesBrochure';
const db=new Database(':memory:');
const migration=readFileSync('migrations/0004_sales_brochure.sql','utf8');
db.exec(migration);db.exec(migration);
const structureMigration=readFileSync('migrations/0005_sales_brochure_structure.sql','utf8');
db.exec(structureMigration);db.exec(structureMigration);
const customMigration=readFileSync('migrations/0006_sales_brochure_custom_pages.sql','utf8');db.exec(customMigration);db.exec(customMigration);
const rows=db.query('SELECT *,0 AS has_photo FROM sales_brochure_pages ORDER BY page_no').all() as BrochurePage[];
assert.equal(rows.length,23);
for(const page of rows){
  validateBrochureContent(page,page.page_no);
  const ops=planBrochurePage(page);
  assert(ops.length>15);
  assert(ops.some(o=>o.kind==='text'&&o.value.includes('REVIEW DRAFT')));
  for(const o of ops){assert(o.x>=0&&o.y>=0&&o.x<=210&&o.y<=297);if(o.kind!=='text')assert(o.x+o.w<=210.001&&o.y+o.h<=297.001);}
}
assert.equal(parseBrochureBody(rows[18].body).filter(b=>b.kind==='table').length,3);
assert.equal(parseBrochureBody(rows[22].body).filter(b=>b.kind==='table').length,1);
assert.throws(()=>planBrochurePage({...rows[0],title:'x'.repeat(181)}));
assert.throws(()=>planBrochurePage({...rows[1],body:'a '.repeat(9000)}),/too long/);
assert.throws(()=>validateBrochureContent({...rows[13],body:'|A|B|\n|C|'},14),/Tables/);
const markup=renderToStaticMarkup(createElement(BrochurePreview,{page:rows[0]}));
assert(markup.includes('Brochure preview:'));assert(markup.includes('Image pending'));
const blob=await generateSalesBrochurePdf(rows);
const bytes=new Uint8Array(await blob.arrayBuffer());assert(bytes.length>20000);
const pdfText=new TextDecoder('latin1').decode(bytes);assert.match(pdfText,/\/Count 23\b/);
const out=process.env.PDF_VERIFY_OUTPUT_DIR||'render-artifacts';mkdirSync(out,{recursive:true});writeFileSync(out+'/sales-brochure-review.pdf',bytes);
// Verify the production page/photo topology, including the photo on the dense comparison table.
const jpeg=new Uint8Array(readFileSync('src/assets/images/proinspect_logo_1790417355186.jpg'));
assert(jpeg.length>1000 && jpeg[0]===255 && jpeg[1]===216);
const populated=rows.map(page=>({...page,has_photo:![19,23].includes(page.page_no),revision:![19,23].includes(page.page_no)?2:1}));
for(const page of populated){
  const ops=planBrochurePage(page);
  const photos=ops.filter(op=>op.kind==='photo');
  assert.equal(photos.length,page.has_photo?1:0,'Unexpected photograph layout on page '+page.page_no);
  for(const op of photos){assert(op.w>0&&op.h>0&&op.y+op.h<=278.001);}
  const preview=renderToStaticMarkup(createElement(BrochurePreview,{page}));
  if(page.has_photo){assert(preview.includes('/api/sales-brochure/pages/'+page.page_no+'/photo?revision=2'));assert(!preview.includes('Image pending'));}
  else{assert(!preview.includes('Image pending'));}
}
const loaded:number[]=[];
const populatedPdf=await generateSalesBrochurePdf(populated,async page=>{loaded.push(page.page_no);return jpeg;});
assert.deepEqual(loaded,populated.filter(p=>p.has_photo).map(p=>p.page_no));
const populatedBytes=new Uint8Array(await populatedPdf.arrayBuffer());
const populatedText=new TextDecoder('latin1').decode(populatedBytes);
assert.match(populatedText,/\/Count 23\b/);
assert.match(populatedText,/\/Subtype\s*\/Image\b/);
// Inspect the actual PDF content streams, rather than only the planned photo bounds.
// A painted rectangle followed by W cannot clip an oversized image over the copy.
let photoClipCount=0;
for(const match of populatedText.matchAll(/<<[^<>]*\/Filter\s*\/FlateDecode[^<>]*>>\s*stream\r?\n/g)){
  const start=(match.index??0)+match[0].length;
  const length=Number(match[0].match(/\/Length\s+(\d+)\b/)?.[1]);
  if(!Number.isFinite(length)||length<=0)continue;
  const stream=inflateSync(populatedBytes.subarray(start,start+length)).toString('latin1');
  assert.doesNotMatch(stream,/\bre\s+S\s+W\s+n\b/,'Clipping rectangle was painted before clipping');
  photoClipCount+=(stream.match(/\bre\s+W\s+n\b/g)||[]).length;
}
assert.equal(photoClipCount,loaded.length,'Every photo must have a live clipping path');
const floorPlan={...populated[12],category:'CO-LIVING FLOOR PLAN',title:'One property, two rental strategies',subtitle:'Illustrative comparison',lead:'',body:'**Traditional rental**\n$890/week.\n\n**Co-living**\n$2,100/week at full occupancy.',callout_heading:'ASSESS THE REAL RETURN',callout_text:'Illustrative income before costs.',layout:'landscape' as const};
const diagramOps=planBrochurePage(floorPlan,{theme:'editorial',adaptive:true});
const diagram=diagramOps.find(op=>op.kind==='photo');
assert(diagram?.kind==='photo'&&diagram.fit==='contain');
const explanation=diagramOps.find(op=>op.kind==='text'&&op.value==='Traditional rental');
assert(explanation&&explanation.y>diagram.y+diagram.h,'Floor-plan explanation must follow the complete image');
assert(renderToStaticMarkup(createElement(BrochurePreview,{page:floorPlan})).includes('xMidYMid meet'));
writeFileSync(out+'/sales-brochure-populated-photo-regression.pdf',populatedBytes);
await assert.rejects(()=>generateSalesBrochurePdf(populated,async()=>{throw new Error('Photo unavailable');}),/Photo unavailable/);
console.log('PASS: all 23 populated-photo layouts, authenticated preview URLs, 21 JPEG loads, complete A4 PDF and missing-image error.');

const photoObjects=new Map<string,Uint8Array>();
type FixtureValue=string|number|null;
function fixtureStatement(sql:string,params:FixtureValue[]=[]){
  return {first:async()=>db.query(sql).get(...params),all:async()=>({results:db.query(sql).all(...params)}),bind(...args:FixtureValue[]){return fixtureStatement(sql,args);},execute(){const result=db.query(sql).run(...params);return {success:true,meta:{changes:result.changes}};}};
}
const env={DB:{prepare(sql:string){return fixtureStatement(sql);},async batch(statements:ReturnType<typeof fixtureStatement>[]){return db.transaction(()=>statements.map(statement=>statement.execute()))();}},REPORT_STORAGE:{
  async put(key:string,bytes:Uint8Array){photoObjects.set(key,new Uint8Array(bytes));},
  async get(key:string){const bytes=photoObjects.get(key);return bytes?{body:bytes,size:bytes.length}:null;},
  async delete(key:string){photoObjects.delete(key);}
}} as unknown as Parameters<typeof handleSalesBrochureApi>[1];
const identity={email:'fixture@example.invalid',role:'staff' as const,authMethod:'password' as const};
const base='https://report.creation.proinspect.systems/api/sales-brochure/pages';
const list=await handleSalesBrochureApi(new Request(base),env,identity);assert.equal(list?.status,200);const saved=await list!.json() as BrochurePage[];assert.equal(saved.length,23);assert(!('photo_key' in saved[0]));
const draft={...saved[1],title:'Edited test title'};
const save=()=>handleSalesBrochureApi(new Request(base+'/2',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)}),env,identity);
const changed=await save();assert.equal(changed?.status,200);assert.equal((await changed!.json() as BrochurePage).revision,2);
assert.equal((await save())?.status,409);
assert.equal((await handleSalesBrochureApi(new Request(base+'/25'),env,identity))?.status,404);
await assert.rejects(()=>handleSalesBrochureApi(new Request('https://signing.proinspect.systems/api/sales-brochure/pages'),env,identity),/restricted/);
// Exercise the same page-photo mutation and retrieval handler used by the deployed Worker.
const photoPath=base+'/2/photo';
const uploaded=await handleSalesBrochureApi(new Request(photoPath+'?revision=2',{method:'PUT',headers:{'Content-Type':'image/jpeg'},body:jpeg}),env,identity);
assert.equal(uploaded?.status,200);
const photoPage=await uploaded!.json() as BrochurePage;
assert.equal(photoPage.revision,3);assert.equal(photoPage.has_photo,true);
assert.equal(photoObjects.size,1);
const retrieved=await handleSalesBrochureApi(new Request(photoPath+'?revision=3'),env,identity);
assert.equal(retrieved?.status,200);assert.equal(retrieved!.headers.get('Content-Type'),'image/jpeg');
assert.equal(retrieved!.headers.get('Cache-Control'),'private, no-store');
assert.deepEqual(new Uint8Array(await retrieved!.arrayBuffer()),jpeg);
assert.equal((await handleSalesBrochureApi(new Request(photoPath+'?revision=2'),env,identity))?.status,409);
assert.equal((await handleSalesBrochureApi(new Request(photoPath+'?revision=2',{method:'DELETE'}),env,identity))?.status,409);
const removed=await handleSalesBrochureApi(new Request(photoPath+'?revision=3',{method:'DELETE'}),env,identity);
assert.equal(removed?.status,200);assert.equal((await removed!.json() as BrochurePage).has_photo,false);
assert.equal((await handleSalesBrochureApi(new Request(photoPath+'?revision=4'),env,identity))?.status,404);
assert.equal(photoObjects.size,1,'Immutable previous photo retained for recovery');
console.log('PASS: authenticated photo upload, readback, private caching, stale revision protection, removal and retention.');
console.log('Sales brochure: 23-page seed, all layouts, PDF export, preview, validation, revision conflicts and host boundary verified.');

const documentUrl=base.replace(/\/pages$/,'/document');
const readDoc=async()=>{const r=await handleSalesBrochureApi(new Request(documentUrl),env,identity);assert.equal(r?.status,200);return await r!.json() as BrochureDocument;};
const writeDoc=(doc:unknown)=>handleSalesBrochureApi(new Request(documentUrl,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(doc)}),env,identity);
const initial=await readDoc();
assert.deepEqual(initial.order,ORIGINAL_PAGE_ORDER);assert.equal(initial.theme,'navy');assert.equal(initial.adaptive,true);
assert.equal(initial.pages.length,23);
assert.equal(initial.pages[1].title,'Edited test title','Existing edits preserved');
assert.throws(()=>moveBrochurePage(initial.order,1,2),/cover/i);
assert.throws(()=>validateBrochureOrder([1,1,...ORIGINAL_PAGE_ORDER.slice(2)]));
assert.throws(()=>validateBrochureOrder(ORIGINAL_PAGE_ORDER.slice(1)));
const order=moveBrochurePage([1,WELCOME_PAGE_ID,...ORIGINAL_PAGE_ORDER.slice(1)],19,2);
assert.equal(order[0],1);assert.equal(order[1],24);assert.equal(order[2],19);
assert.equal((await writeDoc({...initial,order:[...order,24]}))?.status,400);
const reordered=await writeDoc({...initial,order,theme:'editorial',adaptive:true});
assert.equal(reordered?.status,200);
const doc=await reordered!.json() as BrochureDocument;
assert.equal(doc.revision,initial.revision+1);assert.deepEqual(doc.pages.map(p=>p.page_no),order);
assert.equal(doc.theme,'editorial');assert.equal(doc.pages[1].layout,'letter');
assert.equal((await writeDoc({...initial,order}))?.status,409);
const letter=doc.pages[1];
const letterSaved=await handleSalesBrochureApi(new Request(base+'/24',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...letter,lead:'Dear prospective client,',body:'Thank you for considering ProInspect.\n\nWe welcome the opportunity to discuss your requirements.'})}),env,identity);
assert.equal(letterSaved?.status,200);
const letterEdited=await letterSaved!.json() as BrochurePage;
assert.equal(letterEdited.revision,letter.revision+1);
assert.equal(letterEdited.lead,'Dear prospective client,');
const removedLetter=await writeDoc({...doc,order:doc.order.filter(id=>id!==24)});
assert.equal(removedLetter?.status,200);
const without=await removedLetter!.json() as BrochureDocument;
assert.equal(without.pages.length,23);
const addedAgain=await writeDoc({...without,order:[1,24,...without.order.slice(1)]});
assert.equal(addedAgain?.status,200);
const finalDoc=await addedAgain!.json() as BrochureDocument;
assert.equal(finalDoc.pages[1].lead,letterEdited.lead,'Welcome content survives removal and re-insertion');
assert.equal(finalDoc.pages[1].revision,letterEdited.revision);
const legacyList=await handleSalesBrochureApi(new Request(base),env,identity);
assert.deepEqual((await legacyList!.json() as BrochurePage[]).map(p=>p.page_no),ORIGINAL_PAGE_ORDER);
const original5=rows[4];
assert.match(resolveBrochureReferences(original5,order).callout_text,/on page 3 or compare recurring/);
const ref=resolveBrochureReferences({...rows[2],body:'See page [[page:19]].'},order);
assert.equal(ref.body,'See page 3.');
assert.equal(resolveBrochureReferences({...rows[2],body:'See page [[page:99]].'},order).body,'See a section not included in this draft.');
const orderedPages=finalDoc.pages.map(p=>({...p,has_photo:![19,23,24].includes(p.page_no)}));
for(const theme of ['navy','editorial'] as const){
  const options={order:finalDoc.order,theme,adaptive:true};
  const colors=brochurePalette(theme);
  for(let i=0;i<orderedPages.length;i++){
    const p=orderedPages[i],ops=planBrochurePage(p,options);
    assert(ops.some(o=>o.kind==='text'&&o.value===String(i+1).padStart(2,'0')+' / 24'),'Footer follows order');
    assert(ops.some(o=>o.kind==='text'&&o.value.includes('REVIEW DRAFT')));
    for(const o of ops){assert(o.x>=0&&o.y>=0&&o.x<=210&&o.y<=297);if(o.kind!=='text')assert(o.x+o.w<=210.001&&o.y+o.h<=297.001);}
    if(i===0){assert.deepEqual(ops[0],{kind:'rect',x:0,y:0,w:210,h:297,color:colors.navy});assert(!ops.some(o=>o.kind==='rect'&&o.color===colors.white),'No white cover panels');}
    if(p.page_no===24)assert.equal(ops.filter(o=>o.kind==='photo').length,0,'Letter has no empty photo slot');
    if(p.has_photo)assert.equal(ops.filter(o=>o.kind==='photo').length,1);
  }
  const photoLoads:number[]=[];
  const pdf=await generateSalesBrochurePdf(orderedPages,async p=>{photoLoads.push(p.page_no);return jpeg;},options);
  assert.deepEqual(photoLoads,orderedPages.filter(p=>p.has_photo).map(p=>p.page_no));
  const data=new Uint8Array(await pdf.arrayBuffer());
  assert.match(new TextDecoder('latin1').decode(data),/\/Count 24\b/);
  writeFileSync(out+'/sales-brochure-reordered-'+theme+'.pdf',data);
}
const sample={...populated[1],lead:'',body:'**Welcome**\nPractical property support.',subtitle:'Property support'};
const sparseClassic=planBrochurePage(sample,{adaptive:false}).find(o=>o.kind==='photo');
const sparseAdaptive=planBrochurePage(sample,{adaptive:true}).find(o=>o.kind==='photo');
assert(sparseClassic&&sparseAdaptive&&sparseAdaptive.h>sparseClassic.h,'Adaptive layout fills unused image space');
const longCover={...populated[0],category:'WELCOME TO PROINSPECT',title:'Bringing innovative solutions to residential property',subtitle:'Practical inspections, reports, viewings and coordinated maintenance support for clients across Perth.',callout_heading:'Contact ProInspect',callout_text:'Discuss your property requirements and request an individually agreed scope and quote for ongoing support.'};
assert(planBrochurePage(longCover).length>15);
console.log('PASS: persistent ordering, reorder conflicts, editable optional letter, stable photo IDs, dynamic references and page numbers, full-bleed cover, adaptive whitespace, both themes, and 24-page PDF.');

const createUrl=documentUrl+'/pages';
const add=(revision:number,afterId:number,layout:unknown)=>handleSalesBrochureApi(new Request(createUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,afterId,layout})}),env,identity);
const before=await readDoc();
assert.equal(before.archivedPages.length,0);
assert.equal((await add(before.revision,1,'cover'))?.status,400);
assert.equal((await add(before.revision,99,'landscape'))?.status,400);
assert.equal((await writeDoc({...before,order:[1,99]}))?.status,400);
assert.equal((await writeDoc({...before,order:[2,1]}))?.status,400);
assert.equal((await readDoc()).revision,before.revision);
assert.throws(()=>validateBrochureOrder(Array.from({length:MAX_BROCHURE_PAGES+1},(_,i)=>i+1)));
assert.throws(()=>insertBrochurePage([1,2],2,1));
for(const template of NEW_BROCHURE_LAYOUTS){
  const samplePage:BrochurePage={...createBrochurePageContent(template.layout),page_no:25,has_photo:false,revision:1,updated_at:'2026-12-02',updated_by:'fixture'};
  assert.equal(planBrochurePage(samplePage,{order:[1,25]}).filter(o=>o.kind==='photo').length,0,'No blank image slot on new '+template.layout+' page');
}
const concurrent=await Promise.all([add(before.revision,1,'letter'),add(before.revision,1,'letter')]);
assert.deepEqual(concurrent.map(r=>r?.status).sort(),[201,409]);
const winner=concurrent.find(r=>r?.status===201)!;
const result=await winner.json() as NewBrochurePageResult;
const id=result.pageId;
assert.equal(id,25);assert.equal(result.document.order[1],id);assert.equal(result.document.pages.length,25);
assert.equal(result.document.pages[1].layout,'letter');
assert.equal((db.query('SELECT COUNT(*) AS count FROM sales_brochure_custom_pages').get() as {count:number}).count,1,'No orphan page on concurrent creation');
const fresh=result.document.pages[1];
const editedResponse=await handleSalesBrochureApi(new Request(base+'/'+id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fresh,title:'Custom client letter',lead:'Dear client,',body:'Thank you for your enquiry.'})}),env,identity);
assert.equal(editedResponse?.status,200);
const customEdited=await editedResponse!.json() as BrochurePage;
assert.equal(customEdited.revision,2);
const uploadedCustom=await handleSalesBrochureApi(new Request(base+'/'+id+'/photo?revision=2',{method:'PUT',headers:{'Content-Type':'image/jpeg'},body:jpeg}),env,identity);
assert.equal(uploadedCustom?.status,200);assert.equal((await uploadedCustom!.json() as BrochurePage).revision,3);
const expanded=await readDoc();
const removedPagesResponse=await writeDoc({...expanded,order:expanded.order.filter(p=>![id,19,16,23].includes(p))});
assert.equal(removedPagesResponse?.status,200);
const reduced=await removedPagesResponse!.json() as BrochureDocument;
assert.equal(reduced.pages.length,21);assert.equal(reduced.archivedPages.length,4);
assert(!reduced.pages.some(p=>p.page_no===id));
assert(reduced.archivedPages.some(p=>p.page_no===id&&p.title==='Custom client letter'&&p.has_photo&&p.revision===3));
assert.equal((await writeDoc({...expanded,order:expanded.order.filter(p=>p!==2)}))?.status,409);
const reduced5=reduced.pages.find(p=>p.page_no===5)!;
assert.equal(resolveBrochureReferences(reduced5,reduced.order).callout_text,'Request an individually agreed scope and quotation.');
const explicit={...reduced5,body:'See page [[page:19]].'};
assert.deepEqual(missingBrochureReferences(explicit,reduced.order),[19]);
assert.equal(resolveBrochureReferences(explicit,reduced.order).body,'See a section not included in this draft.');
const reducedPdf=await generateSalesBrochurePdf(reduced.pages,async()=>jpeg,{theme:reduced.theme,adaptive:reduced.adaptive});
assert.match(new TextDecoder('latin1').decode(new Uint8Array(await reducedPdf.arrayBuffer())),/\/Count 21\b/);
const restoredResponse=await writeDoc({...reduced,order:insertBrochurePage(reduced.order,id,1)});
assert.equal(restoredResponse?.status,200);
const restored=await restoredResponse!.json() as BrochureDocument;
const restoredPage=restored.pages[1];assert.equal(restoredPage.page_no,id);assert.equal(restoredPage.title,'Custom client letter');assert.equal(restoredPage.body,'Thank you for your enquiry.');assert.equal(restoredPage.revision,3);assert.equal(restoredPage.has_photo,true);
const restoredImage=await handleSalesBrochureApi(new Request(base+'/'+id+'/photo?revision=3'),env,identity);
assert.equal(restoredImage?.status,200);assert.deepEqual(new Uint8Array(await restoredImage!.arrayBuffer()),jpeg);
const restoreOriginal=await writeDoc({...restored,order:insertBrochurePage(restored.order,19,1)});
assert.equal(restoreOriginal?.status,200);
const restoredOriginal=await restoreOriginal!.json() as BrochureDocument;
assert.equal(restoredOriginal.pages[1].page_no,19);
assert.equal(restoredOriginal.pages[1].title,rows[18].title);
const another=await add(restoredOriginal.revision,19,'table');assert.equal(another?.status,201);
const second=await another!.json() as NewBrochurePageResult;assert.equal(second.pageId,26);assert.equal(second.document.pages[2].layout,'table');
const customOrder=moveBrochurePage(second.document.order,second.pageId,second.document.order.length-1);
const customMovedResponse=await writeDoc({...second.document,order:customOrder});assert.equal(customMovedResponse?.status,200);
const customMoved=await customMovedResponse!.json() as BrochureDocument;
assert.equal(customMoved.pages.at(-1)?.page_no,26);
const variablePdf=await generateSalesBrochurePdf(customMoved.pages,async()=>jpeg,{theme:customMoved.theme,adaptive:customMoved.adaptive});
const variableBytes=new Uint8Array(await variablePdf.arrayBuffer());
assert.match(new TextDecoder('latin1').decode(variableBytes),new RegExp('/Count '+customMoved.pages.length+'\\b'));
writeFileSync(out+'/sales-brochure-custom-pages.pdf',variableBytes);
const coverOnlyResponse=await writeDoc({...customMoved,order:[1]});assert.equal(coverOnlyResponse?.status,200);
const coverOnly=await coverOnlyResponse!.json() as BrochureDocument;assert.equal(coverOnly.pages.length,1);assert.equal(coverOnly.archivedPages.length,25);
const singlePdf=await generateSalesBrochurePdf(coverOnly.pages,async()=>jpeg,{theme:coverOnly.theme,adaptive:coverOnly.adaptive});
assert.match(new TextDecoder('latin1').decode(new Uint8Array(await singlePdf.arrayBuffer())),/\/Count 1\b/);
assert.equal((await writeDoc({...coverOnly,order:[]}))?.status,400);
await assert.rejects(()=>handleSalesBrochureApi(new Request(createUrl,{method:'POST',body:JSON.stringify({revision:coverOnly.revision,afterId:1,layout:'landscape'})}),env,{...identity,role:'viewer'} as unknown as typeof identity),/restricted/);
console.log('PASS: create from six templates, atomic concurrent creation, remove and restore custom and original pages, retained photos and content, variable page counts, cover protection and excluded references.');
