import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {premiumVolume} from "../premium-data.mjs";import {publishedArticle} from "../premium.mjs";
test("phase 45 partial batch records one new independent candidate and all eight remaining briefs without false completion",()=>{
 const read=p=>JSON.parse(readFileSync(new URL("../tools/premium/"+p,import.meta.url),"utf8")),p=read("phase45-master-checks.json"),b=read("phase45-batch-report.json"),r=read("editorial-review.json");
 assert.equal(b.requestedSpecies,9);assert.deepEqual(b.acceptedCandidates,["bonin-pigeon"]);assert.equal(b.remainingSpecies.length,8);assert.equal(new Set(b.remainingSpecies).size,8);
 assert.ok(r.next.every(x=>b.remainingSpecies.includes(x.id)));
 assert.ok(premiumVolume.items.filter(x=>x.status!=="draft-created").every(x=>b.remainingSpecies.includes(x.id)));assert.ok(b.remainingSpecies.every(id=>r.next.some(x=>x.id===id)||r.drafts.some(x=>x.id===id)));
 assert.equal(b.registeredDraftCount,12);assert.equal(b.verifiedPrivateMasterCount,10);assert.equal(b.verifiedCrops,20);assert.equal(b.rejectedOutputCount,7);assert.equal(b.rejectedOutputs.length,7);
 assert.equal(b.releaseAllowed,false);assert.equal(b.publicationReview,"pending");assert.equal(publishedArticle(),null);
 const trial=r.revisionTrials.find(x=>x.id==="phase45-nonspecimen-outputs");assert.deepEqual(trial.variants,b.rejectedOutputs);
 const blocked=r.revisionTrials.flatMap(x=>x.variants).filter(x=>x.status==="revision-required").map(x=>x.sha256);assert.ok(new Set(blocked).size>=12); // historical snapshot remains valid as later trials are added
 for(const v of b.rejectedOutputs){assert.match(v.sha256,/^[a-f0-9]{64}$/);assert.equal(v.status,"revision-required");assert.ok(v.intendedSpecies.every(id=>b.remainingSpecies.includes(id)));assert.ok(!r.drafts.some(x=>x.sha256===v.sha256));}
 assert.equal(p.items.length,10);assert.equal(p.items.reduce((n,x)=>n+x.observationBoxes.length,0),20);
 const ids=[...p.items.map(x=>x.id),...p.missingPrivateMasters];assert.equal(new Set(ids).size,12);assert.ok(ids.every(id=>r.drafts.some(d=>d.id===id)));
 const ppi=(w,h,a,b)=>Math.floor(25.4/Math.min(a/w,b/h));
 for(const c of p.items){const d=r.drafts.find(x=>x.id===c.id);assert.equal(c.sha256,d.sha256);assert.equal(c.bytes,d.bytes);assert.deepEqual(c.nativePixels,d.nativePixels);assert.deepEqual(c.observationPpis,d.observationPpis);const [w,h]=c.nativePixels;assert.equal(c.atlasPpi,ppi(w,h,126,84));assert.equal(c.largePosterPpi,ppi(w,h,255,170));assert.equal(c.studyPosterPpi,ppi(w,h,126,84));assert.equal(c.cardPpi,ppi(w,h,78,52));
 for(const [i,[x,y,cw,ch]] of c.observationBoxes.entries()){assert.ok(x>=0&&y>=0&&cw>0&&ch>0&&x+cw<=w&&y+ch<=h);assert.equal(c.observationPpis[i],ppi(cw,ch,43,29));assert.ok(c.observationPpis[i]>=300);}
 assert.ok(!blocked.includes(c.sha256));assert.equal(c.scienceReview,"pending");assert.equal(c.rightsReview,"pending");}
 assert.equal(p.audit.blockedTrialCount,12);assert.equal(p.audit.verifiedMasters,10);assert.equal(p.audit.releaseAllowed,false);assert.equal(p.archive.crcPassed,true);
 assert.equal(p.independentProof,undefined);assert.equal(premiumVolume.items.find(x=>x.id==="bonin-pigeon").status,"draft-created");
});
