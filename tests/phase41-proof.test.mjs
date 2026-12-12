import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {premiumVolume} from "../premium-data.mjs";import {publishedArticle} from "../premium.mjs";
test("phase 41 local proof snapshot distinguishes actual PDF placements from editorial readiness",()=>{
 const read=p=>JSON.parse(readFileSync(new URL("../tools/premium/"+p,import.meta.url),"utf8")),r=read("phase41-proof-review.json"),ed=read("editorial-review.json");
 assert.equal(r.mode,"draft-not-for-sale");assert.equal(r.releaseAllowed,false);assert.equal(r.proof.pages,7);assert.equal(r.items.length,7);
 assert.equal(r.proof.imagePlacements,21);assert.equal(r.proof.minimumActualPpi,Math.min(...r.items.flatMap(x=>x.actualPdfPpis)));assert.ok(r.proof.minimumActualPpi>=300);
 assert.match(r.proof.sha256,/^[a-f0-9]{64}$/);assert.match(r.sourceZipSHA256,/^[a-f0-9]{64}$/);assert.equal(r.registeredDraftCount,9);assert.equal(r.verifiedPrivateMasterCount,7);
 assert.equal(new Set([...r.items.map(x=>x.id),...r.missingPrivateMasters]).size,9);
 for(const p of r.items){const d=ed.drafts.find(x=>x.id===p.id);assert.equal(p.sha256,d.sha256);assert.equal(p.bytes,d.bytes);assert.deepEqual(p.nativePixels,d.nativePixels);assert.equal(p.actualPdfPpis.length,3);assert.ok(p.actualPdfPpis.every(x=>x>=300));assert.deepEqual(p.pdfImagePixels[0],d.nativePixels);assert.equal(p.observationsMatchOriginalPixels,true);assert.equal(p.scienceReview,"pending");assert.equal(p.rightsReview,"pending");}
 for(const key of ["science","rights","physicalPrint","publication"])assert.equal(r.review[key],"pending");
 assert.equal(r.nextArtBrief.id,"miyako-grass-lizard");const historicalIds=new Set([...r.items.map(x=>x.id),...r.missingPrivateMasters]);assert.ok(!historicalIds.has(r.nextArtBrief.id));assert.ok(premiumVolume.items.some(x=>x.id===r.nextArtBrief.id));assert.equal(publishedArticle(),null);
});
