import test from "node:test";
import assert from "node:assert/strict";
import {reconstructionPlans,makeArtReviewPacket} from "../tools/extinct-preview/reconstruction-plans.mjs";
import {bindPrintCandidate,printPlates} from "../tools/extinct-preview/reconstruction-print-model.mjs";
import {planPrintBatch,assertUniquePrintCandidates,MAX_PRINT_BATCH_FILES} from "../tools/extinct-preview/print-batch-intake.mjs";
function fixture(i,{hash=(i+1).toString(16).repeat(64),notes=""}={}){
 const id=reconstructionPlans[i].id,file={name:"fixture-"+i+".png",mime:"image/png",bytes:100+i,width:1536,height:1024,sha256:hash};
 const packet=makeArtReviewPacket(id,{file,notes,generation:"synthetic fixture",sourceSize:"1536x1024",upscale:"none"});
 return {id,file,packet,raw:JSON.stringify(packet),bound:bindPrintCandidate(id,packet,file)};
}
test("six unique pairs import in arbitrary order, with two evidence-only slots",()=>{
 const items=[0,1,3,5,6,7].map(i=>fixture(i)),old=new Map();
 const p=planPrintBatch(items.map(x=>x.raw).reverse(),items.map(x=>({...x.file,name:"renamed-"+x.file.name})),old);
 assert.equal(p.matched,6);assert.equal(p.additions.length,6);assert.equal(p.totalAfter,6);assert.equal(old.size,0);
 const combined=new Map(p.additions.map(x=>[x.id,x.candidate])),plates=printPlates(undefined,combined,"compact","evidence");
 assert.equal(plates.length,8);assert.equal(plates.filter(x=>x.candidate).length,6);
 assert.equal(plates.filter(x=>x.evidenceCard).length,2);assert.ok(plates.filter(x=>x.candidate).every(x=>x.resolution.ppi===325));
 assert.equal(p.publicationApproved,false);assert.equal(p.saleApproved,false);
});
test("any invalid pair or duplicate rejects the entire batch",()=>{
 const x=fixture(0),y=fixture(1),z=fixture(1,{hash:x.file.sha256});
 for(const [packets,files] of [
  [[x.raw,y.raw],[x.file]],[[x.raw,y.raw],[x.file,{...y.file,bytes:999}]],
  [[x.raw,x.raw],[x.file,y.file]],[[x.raw,y.raw],[x.file,x.file]],
  [[x.raw,z.raw],[x.file,z.file]],[[x.raw,"not JSON"],[x.file,y.file]],
  [[x.raw,y.raw],[x.file,{...y.file,sha256:"f".repeat(64)}]],
  [[JSON.stringify({...x.packet,saleApproved:true})],[x.file]],
  [[],[]]
 ])assert.throws(()=>planPrintBatch(packets,files));
 assert.equal(MAX_PRINT_BATCH_FILES,16);assert.throws(()=>planPrintBatch(Array(9).fill(x.raw),Array(9).fill(x.file)));
});
test("an exact existing record is unchanged; a modified record or cross-taxon reuse is rejected",()=>{
 const x=fixture(0),y=fixture(1),old=new Map([[x.id,x.bound]]);
 const original=JSON.stringify(x.bound);
 const p=planPrintBatch([x.raw,y.raw],[x.file,y.file],old);
 assert.equal(p.unchanged,1);assert.equal(p.additions.length,1);assert.equal(p.totalAfter,2);assert.equal(old.size,1);
 assert.equal(JSON.stringify(old.get(x.id)),original);
 const modified=fixture(0,{notes:"different draft"}),replaced=fixture(0,{hash:"e".repeat(64)}),reused=fixture(1,{hash:x.file.sha256});
 assert.throws(()=>planPrintBatch([modified.raw],[modified.file],old),/差し替え/);
 assert.throws(()=>planPrintBatch([replaced.raw],[replaced.file],old),/差し替え/);
 assert.throws(()=>planPrintBatch([reused.raw],[reused.file],old),/同じ原画/);
 assert.throws(()=>assertUniquePrintCandidates(new Map([[x.id,x.bound],[reused.id,reused.bound]])),/同じ原画/);
 assert.equal(old.size,1);assert.equal(JSON.stringify(old.get(x.id)),original);
});
