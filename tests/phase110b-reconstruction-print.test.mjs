import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {reconstructionPlans,makeArtReviewPacket} from "../tools/extinct-preview/reconstruction-plans.mjs";
import {parseReviewPacket,bindPrintCandidate,printPlate,printPlates,MAX_PACKET_BYTES,layoutResolution,evidenceStudyCard} from "../tools/extinct-preview/reconstruction-print-model.mjs";
const id="extinct-woolly-mammoth",file={name:"candidate.png",mime:"image/png",width:1536,height:1024,bytes:2683908,sha256:"a".repeat(64)};
const packet=()=>makeArtReviewPacket(id,{file,generation:"試作",sourceSize:"1536×1024",upscale:"なし"});
test("all eight canonical pages retain explicit missing art, sources and uncertainty",()=>{
 const plates=printPlates();assert.equal(plates.length,8);assert.deepEqual(plates.map(p=>p.id),reconstructionPlans.map(p=>p.id));
 assert.ok(plates.every(p=>!p.candidate&&!p.publicationApproved&&!p.saleApproved&&p.sources.length&&p.uncertainty&&p.question));
 assert.match(printPlate(id).artStatus,/原画未制作/);assert.throws(()=>printPlates([]));assert.throws(()=>printPlates([id,id]));
});
test("import reconstructs canonical sources, checks and resolution instead of trusting supplied numbers",()=>{
 const p=packet();p.printResolution={ppi:9999,meetsTarget:true};
 const imported=parseReviewPacket(JSON.stringify(p));assert.equal(imported.printResolution.meetsTarget,false);assert.equal(imported.printResolution.ppi,237);
 assert.equal(imported.publicationApproved,false);assert.deepEqual(imported.checklist,packet().checklist);
});
test("wrong identity, source, checklist or review status and oversize JSON are rejected",()=>{
 for(const mutate of [p=>p.entryId="extinct-dodo",p=>p.sourceRefs[0].url="https://example.invalid",p=>p.checklist.pop(),p=>p.scienceReview="approved",p=>p.saleApproved=true,p=>p.assetPath="fake.png",p=>p.file.sha256="fake"]){const p=structuredClone(packet());mutate(p);assert.throws(()=>parseReviewPacket(JSON.stringify(p)));}
 assert.throws(()=>parseReviewPacket("x".repeat(MAX_PACKET_BYTES+1)));
});
test("verified image bytes, hash, dimensions and type must match the same review record",()=>{
 const p=packet(),c=bindPrintCandidate(id,p,file);
 assert.equal(c.printResolution.ppi,237);assert.equal(c.publicationApproved,false);assert.equal(c.saleApproved,false);
 assert.match(printPlate(id,c).artStatus,/未達/);
 for(const patch of [{sha256:"b".repeat(64)},{bytes:1},{width:2400},{height:1600},{mime:"image/jpeg"}])assert.throws(()=>bindPrintCandidate(id,p,{...file,...patch}));
 assert.throws(()=>bindPrintCandidate("extinct-dodo",p,file));
 assert.equal(printPlates([id],new Map([[id,c]])).length,1);
});
test("the proof assembly is not in the public runtime and never saves or uploads automatically",()=>{
 const ui=readFileSync(new URL("../tools/extinct-preview/reconstruction-print.mjs",import.meta.url),"utf8"),sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));assert.ok(!sw.includes("reconstruction-print"));
 assert.match(ui,/公開・販売不可/);assert.match(ui,/img.decode/);assert.match(ui,/window.print/);
});

test("compact layout increases effective PPI by physical placement, never approving delivery or review",()=>{
 const c=bindPrintCandidate(id,packet(),file);
 const large=layoutResolution(file,"large"),small=layoutResolution(file,"compact");
 assert.equal(large.ppi,237);assert.equal(small.ppi,325);
 assert.equal(small.printWidthMm,120);assert.equal(small.printHeightMm,80);
 assert.equal(small.meetsTarget,true);assert.equal(small.largeFrameTarget,false);assert.equal(small.deliveryTarget,false);
 assert.equal(c.packet.printResolution.ppi,237);
 const p=printPlate(id,c,"compact");assert.equal(p.resolution.ppi,325);assert.match(p.artStatus,/大判または原画納品目標は未達/);assert.equal(p.publicationApproved,false);assert.equal(p.saleApproved,false);
 assert.ok(printPlates(undefined,new Map([[id,c]]),"compact").every(x=>x.layout==="compact"&&x.frame.width===120));
 assert.equal(layoutResolution({width:1000,height:1000},"compact").meetsTarget,false);
 assert.throws(()=>layoutResolution(file,"unknown"));assert.throws(()=>printPlate(id,c,"unknown"));
});

test("missing originals can have evidence-only pages without fabricated illustrations or approvals",()=>{
 const p=evidenceStudyCard("extinct-passenger-pigeon"),w=evidenceStudyCard("extinct-japanese-wolf");
 assert.ok(p.evidence.some(r=>r.text.includes("マーサ")));assert.ok(p.records.some(r=>r.date==="1914年"));
 assert.ok(w.records.some(r=>r.date==="1905年"));assert.match(w.limit,/タイリクオオカミ全体/);
 for(const c of [p,w]){assert.equal(c.imageIncluded,false);assert.equal(c.publicationApproved,false);assert.equal(c.saleApproved,false);assert.ok(c.sources.length);for(const r of [...c.records,...c.evidence])assert.ok(c.sources.some(s=>s.id===r.source.id&&s.url===r.source.url));}
 const candidate=bindPrintCandidate(id,packet(),file),rows=printPlates(undefined,new Map([[id,candidate]]),"compact","evidence");
 assert.equal(rows.length,8);assert.equal(rows.filter(x=>x.evidenceCard).length,7);
 assert.equal(rows.find(x=>x.id===id).evidenceCard,null);assert.equal(rows.find(x=>x.id===id).resolution.ppi,325);
 assert.ok(rows.every(x=>!x.publicationApproved&&!x.saleApproved));
 assert.equal(printPlate("extinct-passenger-pigeon").evidenceCard,null);
 assert.throws(()=>printPlate(id,null,"large","unknown"));
});
