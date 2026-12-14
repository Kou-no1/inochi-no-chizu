import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
const base="http://127.0.0.1:8000",url=base+"/tools/extinct-preview/scale-3d.html";
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const out="phase123-3d-proofs";
try{
 const page=await browser.newPage({viewport:{width:390,height:900}}),requests=[],errors=[];
 page.on("request",r=>requests.push(r.url()));page.on("pageerror",e=>errors.push(String(e)));
 await page.goto(url,{waitUntil:"domcontentloaded"});
 await page.locator("[data-predict]").first().waitFor();
 assert.equal(await page.locator("#scale-observe-panel").isVisible(),false);
 assert.equal(requests.filter(u=>u.includes("/three-deps/")).length,0,"3D libraries must be lazy");
 const before=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
 await page.locator('[data-predict="0"]').click();
 await page.locator("#scale-height").fill("320");
 assert.equal(await page.locator("#scale-observe").isEnabled(),true);
 assert.match(await page.locator("#scale-results").innerText(),/300〜350cm/);
 assert.match(await page.locator("#scale-results").innerText(),/180〜380cm/);
 await page.locator("#scale-enable").click();await page.locator("#scale-status").filter({hasText:"3D測定模型を表示中"}).waitFor();
 assert.equal(await page.locator("#scale-stage canvas").count(),1);
 assert.equal(await page.locator("#scale-fallback").isVisible(),false);
 await page.locator('[data-scale-camera="front"]').click();await page.locator('[data-scale-camera="left"]').click();await page.locator('[data-scale-camera="in"]').click();
 await page.locator("#scale-stage canvas").focus();await page.keyboard.press("ArrowRight");await page.keyboard.press("Home");
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width);
  for(const button of await page.locator("[data-scale-camera]").all()){const b=await button.boundingBox();assert.ok(b.width>=48&&b.height>=48);}
 }
 await mkdir(out,{recursive:true});await page.locator("#scale-stage").screenshot({path:out+"/scale-3d.png"});
 // Direct renderer geometry proof uses the same source and live Three.js meshes.
 const proof=await page.evaluate(async()=>{
  const {mountScaleViewport}=await import("./scale-3d-viewport.mjs");
  const host=document.createElement("div");host.style.cssText="width:500px;height:400px;position:absolute;left:0;top:0";document.body.append(host);
  const view=mountScaleViewport(host,{heightCm:320});
  try{
   const start=view.stats();view.move("left");const moved=view.stats();view.move("in");const zoom=view.stats();view.setHeight(200);const changed=view.stats();view.move("front");const front=view.stats();
   return {start,moved,zoom,changed,front};
  }finally{view.dispose();host.remove();}
 });
 assert.ok(proof.start.calls>0&&proof.start.triangles>0&&proof.start.triangles<10000);
 assert.equal(proof.start.rulerY,3.2);assert.deepEqual(proof.start.bands,[{center:3.25,height:.5},{center:2.8,height:2}]);
 assert.notDeepEqual(proof.start.camera,proof.moved.camera);assert.ok(proof.zoom.zoom>proof.moved.zoom);
 assert.equal(proof.changed.rulerY,2);assert.ok(Math.abs(proof.front.camera[1]-2)<1e-6);
 await page.locator("#scale-observe").click();await page.locator('[data-answer="2"]').click();
 assert.match(await page.locator("#scale-feedback").innerText(),/合っています/);
 assert.equal(await page.locator("#scale-height").isDisabled(),true);
 await page.locator("#scale-reflect").fill("範囲が重なる。");
 // Context loss must fall back without losing the mission.
 await page.locator("#scale-stage canvas").evaluate(c=>c.dispatchEvent(new Event("webglcontextlost",{cancelable:true})));
 await page.locator("#scale-status").filter({hasText:"2Dで同じ学習"}).waitFor();
 assert.equal(await page.locator("#scale-stage canvas").count(),0);assert.equal(await page.locator("#scale-fallback").isVisible(),true);
 assert.equal(await page.locator("#scale-reflect").inputValue(),"範囲が重なる。");
 assert.match(await page.locator("#scale-feedback").innerText(),/合っています/);
 await page.locator("#scale-fallback").screenshot({path:out+"/scale-2d.png"});
 await page.locator('[data-mission="lower"]').click();await page.locator('[data-predict="1"]').click();await page.locator("#scale-height").fill("200");await page.locator("#scale-observe").click();await page.locator('[data-answer="1"]').click();
 assert.match(await page.locator("#scale-feedback").innerText(),/合っています/);
 assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))),before);
 assert.deepEqual(requests.filter(u=>!u.startsWith(base+"/")&&!u.startsWith("blob:")),[]);
 assert.deepEqual(errors,[]);
 // Missing local library on a separate context: same 2D task still completes.
 const fallback=await browser.newPage({viewport:{width:320,height:800}});
 await fallback.route("**/three-deps/**",route=>route.abort());await fallback.goto(url);
 await fallback.locator('[data-predict="2"]').click();await fallback.locator("#scale-enable").click();
 await fallback.locator("#scale-status").filter({hasText:"3Dを利用できない"}).waitFor();
 assert.equal(await fallback.locator("#scale-fallback").isVisible(),true);
 await fallback.locator("#scale-height").fill("320");await fallback.locator("#scale-observe").click();await fallback.locator('[data-answer="2"]').click();assert.match(await fallback.locator("#scale-feedback").innerText(),/合っています/);
 await page.getByRole("link",{name:"肩の高さ比較ワークを印刷"}).click();
 await page.locator(".range-band").first().waitFor();
 assert.equal(await page.locator(".range-band").count(),2);
 assert.match(await page.locator("#sources").innerText(),/300〜350cm/);
 await page.emulateMedia({media:"print"});
 assert.equal(await page.locator("nav").isVisible(),false);
 const pdf=await page.pdf({path:out+"/scale-worksheet.pdf",preferCSSPageSize:true,printBackground:true});
 assert.equal((pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,1);
 await page.emulateMedia({media:null});
 await page.getByRole("link",{name:"教師用解説"}).click();
 await page.locator("#answers p").first().waitFor();
 assert.equal(await page.locator("#answers p").count(),3);
 assert.match(await page.locator("#answers").innerText(),/320cm：両方/);
 await page.emulateMedia({media:"print"});
 const teacher=await page.pdf({path:out+"/scale-teacher-guide.pdf",preferCSSPageSize:true,printBackground:true});
 assert.equal((teacher.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,1);
 console.log("PASS: lazy 3D loading, real meter-calibrated scene geometry, camera, 3D/2D equivalence, context loss, missing dependencies, 4 widths and unchanged storage.");
}finally{await browser.close();}
