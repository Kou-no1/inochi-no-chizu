import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {premiumVolume} from "../premium-data.mjs";
import {publishedArticle} from "../premium.mjs";
const read=p=>JSON.parse(readFileSync(new URL("../tools/premium/"+p,import.meta.url),"utf8"));
test("phase 46 records ten actual proof pages, thirty native image placements and two excluded outputs",()=>{
 const p=read("phase46-proof-review.json"),r=read("editorial-review.json"),prior=read("phase45-master-checks.json");
 assert.equal(p.mode,"draft-not-for-sale");assert.equal(p.releaseAllowed,false);
 assert.equal(p.registeredDrafts,12);assert.equal(p.verifiedMasters,10);assert.equal(p.verifiedCrops,20);
 assert.equal(p.proof.pages,10);assert.equal(p.proof.imagePlacements,30);assert.equal(p.proof.allImagePixelsMatchOriginal,true);
 assert.equal(p.proof.minimumActualPpi,Math.min(...p.items.flatMap(x=>x.actualPdfPpis)));assert.ok(p.proof.minimumActualPpi>=300);
 assert.match(p.proof.sha256,/^[a-f0-9]{64}$/);assert.deepEqual(p.archive,prior.archive);
 for(const c of p.items){const d=r.drafts.find(x=>x.id===c.id),s=prior.items.find(x=>x.id===c.id);assert.equal(c.sha256,d.sha256);assert.deepEqual(c.nativePixels,d.nativePixels);assert.deepEqual(c.pdfImagePixels,[s.nativePixels,...s.observationBoxes.map(b=>b.slice(2))]);assert.equal(c.actualPdfPpis.length,3);assert.ok(c.actualPdfPpis.every(x=>x>=300));assert.equal(c.pdfPixelsMatchOriginal,true);assert.equal(c.observationsMatchOriginalPixels,true);assert.equal(c.scienceReview,"pending");assert.equal(c.rightsReview,"pending");}
 const blocked=r.revisionTrials.flatMap(x=>x.variants).filter(x=>x.status==="revision-required");assert.ok(new Set(blocked.map(x=>x.sha256)).size>=14);
 assert.equal(p.rejectedOutputs.length,2);for(const e of p.rejectedOutputs){assert.ok(blocked.some(x=>x.sha256===e.sha256));assert.ok(!r.drafts.some(x=>x.sha256===e.sha256));}
 assert.equal(p.remainingSpecies.length,8);assert.deepEqual(p.missingPrivateMasters,["coastal-violet","okinawa-rail"]);
 for(const k of ["science","rights","physicalPrint","publication"])assert.equal(p.review[k],"pending");assert.equal(publishedArticle(),null);
});
test("phase 46 separates twenty editorial items and actual master availability; reviews are not approved",()=>{
 const c=read("phase46-science-review-queue.json"),p=read("phase46-proof-review.json");
 assert.equal(c.releaseAllowed,false);assert.equal(c.items.length,20);assert.equal(new Set(c.items.map(x=>x.id)).size,20);
 assert.equal(c.items.filter(x=>x.assetStatus==="verified-private-candidate").length,10);
 assert.equal(c.items.filter(x=>x.assetStatus==="registered-master-not-recovered").length,2);
 assert.equal(c.items.filter(x=>x.assetStatus==="awaiting-independent-art").length,8);
 for(const x of c.items){assert.ok(premiumVolume.items.some(y=>y.id===x.id));assert.ok(x.source.length);assert.ok(x.checkpoints.length>=4);assert.ok(x.checkpoints.every(y=>y.status==="pending"));assert.ok(Object.values(x.reviews).every(y=>y==="pending"));}
 assert.match(c.items.find(x=>x.id==="hanashinobu").assessmentNote,/Polemonium caeruleum subsp\. kiushianum/);assert.equal(publishedArticle(),null);
});
