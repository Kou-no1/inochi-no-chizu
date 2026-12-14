import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
const root=process.env.EXTINCT_PREVIEW_URL||"http://127.0.0.1:8000/tools/extinct-preview/";
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[],external=[];
 page.on("pageerror",e=>errors.push(String(e)));
 page.on("request",r=>{if(!r.url().startsWith(root.split("/tools/")[0]+"/")&&!r.url().startsWith("blob:"))external.push(r.url());});
 await page.goto(root,{waitUntil:"domcontentloaded"});
 await page.locator('[data-mode="scan"]').click();
 assert.match(await page.locator(".scan-reference").innerText(),/USNM V8570/);
 assert.match(await page.locator(".scan-intro").innerText(),/採用していません/);
 assert.equal(await page.locator(".scan-reference a").first().getAttribute("href"),"https://3d.si.edu/object/3d/19a0e367-a669-499b-b8c6-6809e5c4a249");
 const before=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
 await page.goto(root+"scan-review.html",{waitUntil:"domcontentloaded"});
 assert.equal(await page.locator("#scan-status").innerText(),"ファイル未選択");
 const questions=page.locator("section[aria-labelledby='scan-inquiry-title'] details");
 assert.equal(await questions.count(),3);
 for(const q of await questions.all()){
  const summary=q.locator("summary");await summary.focus();await page.keyboard.press("Enter");
  assert.equal(await q.evaluate(el=>el.open),true);
  assert.equal(await q.locator("p").isVisible(),true);
  await page.keyboard.press("Enter");assert.equal(await q.evaluate(el=>el.open),false);
 }
 assert.equal(await page.locator("#scan-stage canvas").count(),0);

 assert.equal(await page.locator("#scan-stage canvas").count(),0);
 await page.locator("#scan-input").setInputFiles({name:"fake.glb",mimeType:"model/gltf-binary",buffer:Buffer.from("not a model")});
 await page.locator("#scan-status").filter({hasText:"表示できません"}).waitFor({state:"visible"});
 assert.equal(await page.locator("#scan-stage canvas").count(),0);
 assert.equal(await page.locator('[data-scan-control="left"]').isDisabled(),true);
 if(process.env.SCAN_REAL_GLB){
  await page.locator("#scan-input").setInputFiles(process.env.SCAN_REAL_GLB);
  await page.locator("#scan-status").filter({hasText:/形状確認用に表示中|表示できません/}).waitFor({state:"visible",timeout:60000});
  const result=await page.locator("#scan-status").innerText();
  assert.match(result,/形状確認用に表示中/,result);
  assert.match(await page.locator("#scan-proof").innerText(),/4b0c2cb8ca242ee0ff30500f7741d6fef516070c1351850b472b589965c83aec/);
  assert.equal(await page.locator("#scan-stage canvas").count(),1);
  for(const action of ["left","right","up","down","in","out","reset"])await page.locator('[data-scan-control="'+action+'"]').click();
  await page.locator("#scan-clear").click();assert.equal(await page.locator("#scan-stage canvas").count(),0);
  console.log("PASS: independently pinned museum bytes loaded through the real review input, shape controls and cleanup; not scientific approval.");
 }else{
  // Exercise the renderer directly with a synthetic tetrahedron; the
  // application file input never accepts this fixture as a museum specimen.
  const proof=await page.evaluate(async()=>{
   const {testGlb}=await import("./scan-test-fixture.mjs"),{mountScanViewport}=await import("./scan-viewport.mjs");
   const host=document.createElement("div");host.className="scan-stage-inner";document.getElementById("scan-stage").replaceChildren(host);
   const v=await mountScanViewport(host,testGlb());
   try{
    const initial=v.view(),stats=v.stats();
    v.move("left");const rotated=v.view();v.move("in");const zoom=v.view();v.move("reset");const reset=v.view();
    return {initial,rotated,zoom,reset,stats,canvas:host.querySelector("canvas")?.width||0};
   }finally{v.dispose();}
  });
  assert.ok(proof.stats.triangles>=4&&proof.stats.calls>0&&proof.canvas>0);
  assert.notDeepEqual(proof.initial,proof.rotated);
  assert.ok(Math.hypot(...proof.zoom)<Math.hypot(...proof.rotated));
  assert.ok(proof.reset.every((x,i)=>Math.abs(x-proof.initial[i])<1e-7));
  assert.equal(await page.locator("#scan-stage canvas").count(),0);
  console.log("PASS: synthetic tetrahedron renderer only; not a specimen file.");
 }
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"3D review overflow "+width);
  for(const b of await page.locator(".scan-controls button").all()){const box=await b.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
 }
 assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),before);
 for(const [id,value] of [["observation",""],["inference","資料を確認した"],["question","実寸の根拠は何か"]]){
  const field=page.locator("#scan-note-"+id);await field.fill(value);assert.equal(await field.inputValue(),value);assert.equal(await field.getAttribute("maxlength"),"300");
 }
 assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),before);
 await page.getByRole("link",{name:"紙の観察ワークを開く"}).click();
 await page.locator("h1").filter({hasText:"標本観察ワーク"}).waitFor();
 assert.equal(await page.locator(".lines").count(),3);
 await page.evaluate(()=>{window.print=()=>{document.body.dataset.printReady="yes";};});
 await page.locator("#print").click();assert.equal(await page.locator("body").getAttribute("data-print-ready"),"yes");
 await page.emulateMedia({media:"print"});assert.equal(await page.locator("nav").isVisible(),false);
 await mkdir("phase131-scan-print-proofs",{recursive:true});
 const pdf=await page.pdf({path:"phase131-scan-print-proofs/scan-worksheet.pdf",preferCSSPageSize:true,printBackground:true});
 assert.equal((pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,1);
 await page.emulateMedia({media:null});
 await page.getByRole("link",{name:"教師用ガイド"}).click();
 await page.locator("h1").filter({hasText:"標本観察・教師用ガイド"}).waitFor();
 assert.match(await page.locator("main").innerText(),/45分の授業展開/);
 assert.match(await page.locator("main").innerText(),/家庭学習15分/);
 await page.emulateMedia({media:"print"});
 assert.equal(await page.locator("nav").isVisible(),false);
 const teacherPdf=await page.pdf({path:"phase131-scan-print-proofs/scan-teacher-guide.pdf",preferCSSPageSize:true,printBackground:true});
 assert.equal((teacherPdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,1);
 assert.deepEqual(external,[],"no automatic third-party requests");assert.deepEqual(errors,[]);
 console.log("PASS: wrong file rejected, responsive review controls, no atlas writes or automatic external loading.");
}finally{await browser.close();}
