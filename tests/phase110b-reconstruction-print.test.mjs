import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {reconstructionPlans,makeArtReviewPacket} from "../tools/extinct-preview/reconstruction-plans.mjs";
import {parseReviewPacket,bindPrintCandidate,printPlate,printPlates,MAX_PACKET_BYTES} from "../tools/extinct-preview/reconstruction-print-model.mjs";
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
