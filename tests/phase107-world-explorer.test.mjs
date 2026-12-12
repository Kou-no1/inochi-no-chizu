import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {extinctEntries} from "../tools/extinct-preview/extinct-data.mjs";
import {worldRegions,regionEvidence,worldEvidenceFor,worldRegionCounts,worldRecordSummary,worldMissions,worldMissionAnswer,validateWorldEvidence} from "../tools/extinct-preview/world-explorer.mjs";
test("world index covers eight taxa in eight broad regions without fabricated geometry",()=>{
 assert.equal(validateWorldEvidence(),true);assert.equal(worldRegions.length,8);assert.equal(regionEvidence.length,10);
 assert.equal(new Set(worldEvidenceFor().map(r=>r.entryId)).size,extinctEntries.length);
 for(const r of worldEvidenceFor()){assert.ok(r.source.url.startsWith("https:"));assert.ok(r.limit);}
 for(const mutate of [a=>a.push(a[0]),a=>a[0].regionId="unknown",a=>a[0].sourceId="unknown",a=>a[0].lat=0,a=>a[0].kind="past-range",a=>a.splice(0,1)]){
  const rows=structuredClone(regionEvidence);mutate(rows);assert.throws(()=>validateWorldEvidence(rows));
 }
});
test("era and region filters intersect, and counts do not duplicate a taxon within a region",()=>{
 assert.equal(worldEvidenceFor("all","historical").length,6);
 assert.equal(worldEvidenceFor("all","palaeontological").length,4);
 assert.deepEqual(worldEvidenceFor("north-america","historical").map(r=>r.entryId),["extinct-passenger-pigeon"]);
 assert.equal(worldEvidenceFor("north-america","palaeontological").length,2);
 assert.equal(worldEvidenceFor("japan","palaeontological").length,0);
 assert.equal(worldEvidenceFor("unknown").length,0);
 assert.equal(worldEvidenceFor("all","unknown").length,0);
 assert.equal(worldRegionCounts().find(r=>r.id==="north-america").count,3);
});
test("collection evidence and approximate age stay distinct from distribution and calendar dates",()=>{
 const [r]=worldEvidenceFor("north-pacific");assert.equal(r.kind,"specimen-collection");assert.match(r.limit,/1882年/);
 const ages=worldRecordSummary("extinct-woolly-mammoth");assert.equal(ages.length,4);assert.ok(ages.every(x=>x.date.startsWith("約")&&x.date.endsWith("年前")));
 assert.ok(worldRecordSummary("extinct-japanese-wolf").every(x=>!x.date.endsWith("年前")));
 assert.deepEqual(worldRecordSummary("unknown"),[]);
});
test("all four world missions link to evidence and allow correction",()=>{
 assert.equal(worldMissions.length,4);
 for(const m of worldMissions){
  assert.ok(worldEvidenceFor(m.regionId).some(r=>r.entryId===m.entryId));
  for(let i=0;i<3;i++){const a=worldMissionAnswer(m.id,i);assert.equal(a.correct,i===m.correct);assert.ok(a.source.url&&a.explanation);}
  assert.equal(worldMissionAnswer(m.id,3),null);
 }
 assert.equal(worldMissionAnswer("unknown",0),null);
});
test("world explorer is excluded from public shell and never uses persistent storage",()=>{
 const ui=readFileSync(new URL("../tools/extinct-preview/exhibit.mjs",import.meta.url),"utf8");
 const shell=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));
 assert.ok(!shell.includes("extinct-preview")&&!shell.includes("world-explorer"));
});
