import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SCALE_EXHIBIT,SCALE_MISSIONS,scaleGeometry,scaleObservation,initialScaleState,scaleStep,scaleFeedback,validHeight} from "../tools/extinct-preview/scale-3d-model.mjs";
import {sizeLesson} from "../tools/extinct-preview/size-lab.mjs";
import {animalModelJobs,MODEL_BUDGET,existingScanReference,validate3DJobs,modelJobMarkdown} from "../tools/extinct-preview/animal-3d-production-jobs.mjs";
test("source-linked shoulder geometry uses one metre per unit and never mass as volume",()=>{
 const original=sizeLesson("elephant-height");
 assert.equal(SCALE_EXHIBIT.unit,"m");assert.equal(SCALE_EXHIBIT.measurement,"shoulder-height");
 assert.deepEqual(SCALE_EXHIBIT.rows.map(r=>[r.lowCm,r.highCm]),original.rows.map(r=>[r.low,r.high]));
 const g=scaleGeometry(320);assert.equal(g.rulerY,3.2);assert.equal(g.axisHeight,4);assert.equal(g.referenceHeight,1.5);
 assert.deepEqual(g.bands.map(b=>[b.bottom,b.top,b.center,b.height]),[[3,3.5,3.25,.5],[1.8,3.8,2.8,2]]);
 assert.deepEqual(scaleObservation(320).overlapCm,[300,350]);
 for(const [cm,c] of [[0,3],[180,1],[200,1],[300,2],[350,2],[370,1],[380,1],[400,3]])assert.equal(scaleObservation(cm).choice,c);
 for(const x of [-10,410,3.5,NaN,"320"])assert.equal(validHeight(x),false);
 assert.throws(()=>scaleGeometry(401));
});
test("predictions do not grade or unlock answers; observation must use exact target",()=>{
 for(const m of SCALE_MISSIONS){
  let s=initialScaleState(m.id);assert.equal(scaleStep(s,{type:"answer",choice:2}),s);assert.equal(scaleStep(s,{type:"height",cm:m.heightCm}),s);
  s=scaleStep(s,{type:"predict",choice:0});assert.equal(s.prediction,0);assert.equal(scaleFeedback(s),null);
  assert.equal(scaleStep(s,{type:"observe"}),s);
  s=scaleStep(s,{type:"height",cm:m.heightCm});s=scaleStep(s,{type:"observe"});assert.equal(s.observed,true);
  assert.equal(scaleStep(s,{type:"height",cm:400}),s);
  s=scaleStep(s,{type:"answer",choice:scaleObservation(m.heightCm).choice});assert.equal(scaleFeedback(s).correct,true);
  s=scaleStep(s,{type:"answer",choice:3});assert.equal(scaleFeedback(s).correct,false);
  s=scaleStep(s,{type:"reflect",value:"資料の範囲を調べた"});assert.equal(s.reflection,"資料の範囲を調べた");
  assert.equal(scaleStep(s,{type:"select",id:"overlap"}).prediction,null);
 }
});
test("twelve production jobs have sources and budgets, not adopted models",()=>{
 assert.equal(validate3DJobs(),true);assert.equal(animalModelJobs.length,12);
 assert.equal(animalModelJobs.filter(j=>j.kind==="generated-or-authored-life-reconstruction").length,8);
 assert.equal(animalModelJobs.filter(j=>j.measurement).length,2);
 assert.equal(MODEL_BUDGET.mobile.triangles,30000);assert.equal(MODEL_BUDGET.mobile.maxBytes,4*1024*1024);
 for(const j of animalModelJobs){assert.ok(j.prompt.includes(j.scientific)&&j.prompt.includes("GLB 2.0"));assert.equal(j.asset.deliveryPath,null);assert.equal(j.asset.publicationApproved,false);assert.equal(j.asset.saleApproved,false);}
 assert.equal(existingScanReference.scaleVerified,false);assert.equal(existingScanReference.status,"reference-only");
 const changed=structuredClone(animalModelJobs);changed[0].asset.publicationApproved=true;assert.throws(()=>validate3DJobs(changed));
 assert.match(modelJobMarkdown(),/ニホンオオカミ/);
});
test("new dependency is pinned, lazy loaded and excluded from public runtime",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8"),root="tools/extinct-preview/";
 const lock=JSON.parse(read(root+"three-deps/package-lock.json"));assert.equal(lock.packages["node_modules/three"].version,"0.180.0");assert.match(lock.packages["node_modules/three"].integrity,/^sha512-/);
 const ui=read(root+"scale-3d.mjs");assert.match(ui,/await import\("\.\/scale-3d-viewport\.mjs"\)/);assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));
 assert.ok(!read("sw.js").includes("scale-3d"));
});
