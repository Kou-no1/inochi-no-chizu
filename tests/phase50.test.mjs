import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {premiumVolume} from "../premium-data.mjs";import {publishedArticle} from "../premium.mjs";
const read=p=>JSON.parse(readFileSync(new URL("../tools/premium/"+p,import.meta.url),"utf8"));
test("phase 50 preserves accepted masters and excludes three revision-only outputs",()=>{
 const p=read("phase50-review-report.json"),r=read("editorial-review.json"),q=read("phase50-science-review-queue.json"),old=read("phase49-master-checks.json");
 assert.equal(p.releaseAllowed,false);assert.equal(p.registeredDrafts,14);assert.equal(p.verifiedMasters,12);assert.equal(p.verifiedCrops,24);assert.equal(p.remainingSpecies,6);assert.equal(p.sourceArchiveSHA256,old.archive.sha256);
 const blocked=r.revisionTrials.flatMap(t=>t.variants).filter(x=>x.status==="revision-required").map(x=>x.sha256);
 assert.equal(p.rejectedOutputs.length,3);assert.ok(new Set(blocked).size>=21);
 for(const x of p.rejectedOutputs){assert.match(x.sha256,/^[a-f0-9]{64}$/);assert.ok(blocked.includes(x.sha256));assert.ok(!r.drafts.some(d=>d.sha256===x.sha256));assert.ok(x.file.startsWith("review-only/"));}
 assert.ok(old.items.every(x=>r.drafts.some(d=>d.id===x.id&&d.sha256===x.sha256)));assert.equal(q.items.find(x=>x.id==="bonin-melastome").editorialStatus,"revision-required");assert.ok(["revision-required","draft-created"].includes(premiumVolume.items.find(x=>x.id==="bonin-melastome").status));
 assert.equal(q.items.length,20);assert.equal(q.items.reduce((n,x)=>n+x.checkpoints.length,0),91);assert.equal(q.items.filter(x=>x.assetStatus==="verified-private-candidate").length,12);assert.equal(q.items.filter(x=>x.assetStatus==="awaiting-independent-art").length,6);assert.ok(q.items.find(x=>x.id==="bonin-melastome").checkpoints.some(c=>c.label.includes("雄しべ8本")));
 assert.ok(q.items.every(x=>Object.values(x.reviews).every(y=>y==="pending")));assert.equal(p.viewerArchive.members,39);assert.equal(p.viewerArchive.syntax,"passed");assert.match(p.viewerArchive.browser,/not verified/);assert.equal(p.revisionArchive.crcPassed,true);assert.equal(publishedArticle(),null);
});