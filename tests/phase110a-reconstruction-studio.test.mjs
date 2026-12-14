import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {extinctEntries} from "../tools/extinct-preview/extinct-data.mjs";
import {reconstructionPlans,reconstructionPlan,validateReconstructionPlans,productionBriefMarkdown,printResolution,makeArtReviewPacket,MAX_ART_BYTES} from "../tools/extinct-preview/reconstruction-plans.mjs";
import {inspectRasterHeader} from "../tools/extinct-preview/reconstruction-raster.mjs";
const file={name:"candidate.png",mime:"image/png",width:2400,height:1600,bytes:120000,sha256:"a".repeat(64)};
test("all eight plans use existing identities and source-linked morphology criteria",()=>{
 assert.equal(validateReconstructionPlans(),true);assert.equal(reconstructionPlans.length,8);
 assert.deepEqual(reconstructionPlans.map(p=>p.entryId).sort(),extinctEntries.map(e=>e.id).sort());
 assert.equal(reconstructionPlans.flatMap(p=>p.targets).length,32);
 for(const p of reconstructionPlans){assert.ok(p.prompt.includes(p.scientific)&&p.sourceRefs.every(s=>s.url.startsWith("https:")));assert.equal(p.art.assetPath,null);assert.equal(p.art.publicationApproved,false);}
 const md=productionBriefMarkdown();assert.ok(md.includes("ケナガマンモス")&&md.includes("ファタリス")&&md.includes("独立科学/権利審査前"));
 assert.match(reconstructionPlan("extinct-smilodon-fatalis").unknown,/毛色/);
});
test("resolution is based on the contained print size, not the advertised generator size",()=>{
 const r=printResolution(2400,1600);assert.equal(r.meetsTarget,true);assert.ok(r.ppi>=370);assert.equal(r.printWidthMm,164);
 assert.equal(printResolution(1536,1024).meetsTarget,false);
 assert.equal(printResolution(4096,512).meetsTarget,false);
 assert.equal(printResolution(1600,2400).meetsTarget,false);
 assert.throws(()=>printResolution(100000,100000));assert.throws(()=>printResolution(0,10));
});
test("even all checked candidate records can never grant publication or sale",()=>{
 const p=reconstructionPlans[0],checks=Object.fromEntries(p.targets.map(t=>[t.id,"checked-in-draft"]));
 const packet=makeArtReviewPacket(p.id,{file,checks,notes:"研究メモ",generation:"GPT Images",sourceSize:"1536×1024",upscale:"2倍拡大"});
 assert.equal(packet.checklist.length,4);assert.ok(packet.checklist.every(c=>c.status==="checked-in-draft"));
 assert.equal(packet.scienceReview,"pending-independent");assert.equal(packet.rightsReview,"pending-file-specific");
 assert.equal(packet.publicationApproved,false);assert.equal(packet.saleApproved,false);assert.equal(packet.assetPath,null);assert.equal(packet.file.sha256,file.sha256);
 assert.equal(packet.sourceSize,"1536×1024");
 assert.throws(()=>makeArtReviewPacket(p.id,{file,checks:{fake:"checked-in-draft"}}));
 assert.throws(()=>makeArtReviewPacket(p.id,{file:{...file,sha256:"fake"}}));
 assert.throws(()=>makeArtReviewPacket(p.id,{file:{...file,bytes:MAX_ART_BYTES+1}}));
 const edited=structuredClone(reconstructionPlans);edited[0].art.publicationApproved=true;assert.throws(()=>validateReconstructionPlans(edited));
});
function pngHeader(w,h,animated=false){
 const out=new Uint8Array(8+25+(animated?20:0)+12),v=new DataView(out.buffer);
 out.set([137,80,78,71,13,10,26,10],0);v.setUint32(8,13);out.set(new TextEncoder().encode("IHDR"),12);v.setUint32(16,w);v.setUint32(20,h);out[24]=8;out[25]=2;
 let pos=33;if(animated){v.setUint32(pos,8);out.set(new TextEncoder().encode("acTL"),pos+4);pos+=20;}
 out.set(new TextEncoder().encode("IEND"),pos+4);return out.buffer;
}
test("header inspection rejects oversized and animated PNG and invalid signatures before decode",()=>{
 const p=inspectRasterHeader(pngHeader(2400,1600));assert.equal(p.width,2400);assert.equal(p.height,1600);assert.equal(p.mime,"image/png");
 assert.throws(()=>inspectRasterHeader(pngHeader(100000,100000)));
 assert.throws(()=>inspectRasterHeader(pngHeader(2400,1600,true)));
 assert.throws(()=>inspectRasterHeader(new ArrayBuffer(32)));
});
test("the review studio does not enter the public shell or persistent storage",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const ui=read("tools/extinct-preview/reconstruction-studio.mjs"),sw=read("sw.js");
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));
 assert.ok(!sw.includes("reconstruction-studio")&&!sw.includes("reconstruction-plans"));
 assert.match(read("tools/extinct-preview/reconstruction-studio.html"),/connect-src 'none'/);
});
