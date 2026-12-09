import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {premiumVolume} from "../premium-data.mjs";import {species} from "../data.mjs";import {publishedArticle} from "../premium.mjs";
test("phase 44 records nine accessible master candidates, eighteen native crops, and the measured independent botanical proof",()=>{
 const read=p=>JSON.parse(readFileSync(new URL("../tools/premium/"+p,import.meta.url),"utf8")),p=read("phase44-master-checks.json"),r=read("editorial-review.json");
 assert.equal(p.mode,"draft-not-for-sale");assert.equal(p.publicationReview,"pending");assert.equal(p.items.length,9);assert.deepEqual(p.missingPrivateMasters,["okinawa-rail","coastal-violet"]);
 const ids=[...p.items.map(x=>x.id),...p.missingPrivateMasters];assert.equal(new Set(ids).size,11);assert.ok(ids.every(id=>r.drafts.some(d=>d.id===id)));assert.equal(p.items.reduce((n,x)=>n+x.observationBoxes.length,0),18);
 const ppi=(w,h,a,b)=>Math.floor(25.4/Math.min(a/w,b/h));
 for(const c of p.items){const d=r.drafts.find(x=>x.id===c.id);assert.equal(c.sha256,d.sha256);assert.equal(c.bytes,d.bytes);assert.deepEqual(c.nativePixels,d.nativePixels);assert.deepEqual(c.observationPpis,d.observationPpis);
  const [w,h]=c.nativePixels;assert.equal(c.atlasPpi,ppi(w,h,126,84));assert.equal(c.studyPosterPpi,ppi(w,h,126,84));assert.equal(c.largePosterPpi,ppi(w,h,255,170));assert.equal(c.cardPpi,ppi(w,h,78,52));assert.equal(c.observationBoxes.length,c.observationPpis.length);
  for(const [i,[x,y,cw,ch]] of c.observationBoxes.entries()){assert.ok([x,y,cw,ch].every(Number.isInteger));assert.ok(x>=0&&y>=0&&cw>0&&ch>0&&x+cw<=w&&y+ch<=h);assert.equal(c.observationPpis[i],ppi(cw,ch,43,29));assert.ok(c.observationPpis[i]>=300);}
  assert.equal(c.scienceReview,"pending");assert.equal(c.rightsReview,"pending");
 }
 const a=p.archive,b=p.independentProof,c=p.items.find(x=>x.id===b.id);
 assert.match(a.sha256,/^[a-f0-9]{64}$/);assert.equal(a.verifiedMasters,9);assert.equal(a.verifiedCrops,18);assert.equal(a.crcPassed,true);
 assert.equal(b.id,"kitadake-flower");assert.equal(b.pages,1);assert.equal(b.images.length,3);assert.deepEqual(b.images[0].pixels,c.nativePixels);assert.deepEqual(b.images.slice(1).map(x=>x.pixels),c.observationBoxes.map(x=>x.slice(2)));assert.ok(b.images.every(x=>x.actualPpi>=300));assert.match(b.sha256,/^[a-f0-9]{64}$/);assert.equal(b.renderInspected,true);
 for(const key of ["scienceReview","rightsReview","physicalPrint","publication"])assert.equal(b[key],"pending");
 assert.equal(p.audit.registeredDrafts,11);assert.equal(p.audit.verifiedMasters,9);assert.equal(p.audit.verifiedCrops,18);assert.equal(p.audit.blockedTrialCount,5);assert.equal(p.audit.releaseAllowed,false);
 const e=species.find(x=>x.id===b.id);assert.equal(e.scientific,"Callianthemum hondoense");assert.equal(e.rank,"VU");assert.equal(e.year,2025);assert.equal(premiumVolume.items.find(x=>x.id===b.id).status,"draft-created");assert.equal(publishedArticle(),null);
});
