import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {reconstructionPlans,makeArtReviewPacket} from "../tools/extinct-preview/reconstruction-plans.mjs";
import {batchPreflight,learningSheets,packSchedule,MAX_BATCH_FILES} from "../tools/extinct-preview/learning-pack-model.mjs";
const make=(i,{width=2400,height=1600,hash=(i+1).toString(16).repeat(64)}={})=>{
 const p=reconstructionPlans[i],file={name:"original-"+i+".png",mime:"image/png",bytes:120000,width,height,sha256:hash};
 const packet=makeArtReviewPacket(p.id,{file,checks:Object.fromEntries(p.targets.map(t=>[t.id,"checked-in-draft"])),generation:"technical fixture",sourceSize:"2400×1600",upscale:"none"});
 return {file,packet,raw:JSON.stringify(packet)};
};
test("empty and partial batches enumerate eight canonical slots and never approve",()=>{
 const empty=batchPreflight();assert.equal(empty.rows.length,8);assert.equal(empty.matched,0);assert.ok(empty.rows.every(r=>r.issues.includes("校正JSON未登録")));
 const a=make(6,{width:1536,height:1024}),r=batchPreflight([a.raw],[a.file]);
 assert.equal(r.matched,1);assert.equal(r.productionReady,0);assert.equal(r.rows[6].ppi,237);assert.equal(r.rows[6].compactPpi,325);assert.equal(r.rows[6].compactPlacementTarget,true);assert.equal(r.compactPlacementCount,1);assert.equal(r.rows[6].dimensionTarget,false);assert.equal(r.publicationApproved,false);assert.equal(r.saleApproved,false);
});
test("eight unique matching files can meet technical targets but cannot authorize release",()=>{
 const a=reconstructionPlans.map((_,i)=>make(i)),r=batchPreflight(a.map(x=>x.raw),a.map(x=>({...x.file,name:"renamed-"+x.file.name})).reverse());
 assert.equal(r.matched,8);assert.equal(r.productionReady,8);assert.equal(r.technicalPreflightComplete,true);
 assert.equal(r.publicationApproved,false);assert.equal(r.saleApproved,false);assert.ok(r.rows.every(x=>!x.publicationApproved&&!x.saleApproved&&x.scienceReview==="pending-independent"&&x.rightsReview==="pending-file-specific"));
});
test("duplicate rows, reused hashes, extra images and malformed records cannot pass",()=>{
 const a=make(0),b=make(1,{hash:a.file.sha256}),c=make(2);
 assert.equal(batchPreflight([a.raw,a.raw],[a.file]).matched,0);
 assert.equal(batchPreflight([a.raw,b.raw],[a.file]).matched,0);
 assert.equal(batchPreflight([a.raw],[a.file,a.file]).matched,0);
 assert.equal(batchPreflight([a.raw],[a.file,c.file]).unmatched.length,1);
 assert.equal(batchPreflight([a.raw,"not JSON"],[a.file]).errors.length,1);
 assert.equal(batchPreflight([a.raw],[{...a.file,width:1536}]).matched,0);
 assert.equal(batchPreflight([a.raw],[{...a.file,sha256:"bad"}]).errors.length,1);
 assert.throws(()=>batchPreflight(Array(MAX_BATCH_FILES+1).fill(a.raw),[]));
});
test("preflight does not trust supplied print values or missing production history",()=>{
 const a=make(0,{width:2000,height:1333});const p=structuredClone(a.packet);p.printResolution={ppi:999,meetsTarget:true};p.generation="";p.checklist[0].status="needs-revision";
 const r=batchPreflight([JSON.stringify(p)],[a.file]);assert.equal(r.matched,1);assert.equal(r.productionReady,0);
 assert.equal(r.rows[0].ppi,309);assert.equal(r.rows[0].checked,3);assert.equal(r.rows[0].historyComplete,false);
 assert.ok(r.rows[0].issues.includes("納品目標2400×1600px未達"));
});
test("five paired printable cases preserve evidence letters, exact answers and sources",()=>{
 const sheets=learningSheets();assert.equal(sheets.length,5);
 for(const s of sheets){assert.equal(s.records.length,2);assert.equal(s.questions.length,2);assert.deepEqual(s.records.map(r=>r.letter),["A","B"]);assert.ok(s.teacher.goal&&s.teacher.example&&s.teacher.misconception&&s.teacher.extension);for(const q of s.questions){assert.equal(s.records.find(r=>r.letter===q.evidenceLetter).id,q.recordId);assert.ok(q.choices[q.correct]&&q.explanation);}for(const r of s.records)assert.match(r.url,/^https:/);}
 assert.equal(packSchedule.classSteps.reduce((n,s)=>n+s.minutes,0),45);assert.equal(packSchedule.homeSteps.reduce((n,s)=>n+s.minutes,0),15);
});
test("production room remains out of public runtime and has no persistent or remote writes",()=>{
 const ui=readFileSync(new URL("../tools/extinct-preview/learning-pack.mjs",import.meta.url),"utf8"),sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));assert.ok(!sw.includes("learning-pack"));assert.match(ui,/inspectArtFile/);assert.match(ui,/window.print/);
});

test("compact placement alone cannot pass production gates",()=>{
 const a=reconstructionPlans.map((_,i)=>make(i,{width:1536,height:1024})),r=batchPreflight(a.map(x=>x.raw),a.map(x=>x.file));
 assert.equal(r.matched,8);assert.equal(r.compactPlacementCount,8);assert.equal(r.productionReady,0);assert.equal(r.technicalPreflightComplete,false);assert.equal(r.publicationApproved,false);assert.equal(r.saleApproved,false);
 const small=make(0,{width:1000,height:1000}),b=batchPreflight([small.raw],[small.file]);assert.equal(b.compactPlacementCount,0);assert.equal(b.rows[0].compactPlacementTarget,false);
});
