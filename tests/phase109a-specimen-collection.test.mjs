import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {extinctEntries} from "../tools/extinct-preview/extinct-data.mjs";
import {collectionKinds,collectionRecords,collectionMissions,validateCollection,collectionFor,collectionRecord,collectionAnswer} from "../tools/extinct-preview/specimen-collection.mjs";
test("ten independently labelled collection references cover all eight taxa",()=>{
 assert.equal(validateCollection(),true);assert.equal(collectionRecords.length,10);assert.equal(Object.keys(collectionKinds).length,5);
 assert.equal(new Set(collectionRecords.map(r=>r.taxonId)).size,extinctEntries.length);
 assert.ok(collectionFor().every(r=>r.institutionName&&r.taxon.name&&r.url.startsWith("https:")));
});
test("taxon and material filters intersect, without equating rows to individuals",()=>{
 assert.equal(collectionFor("cast").length,2);assert.equal(collectionFor("all","extinct-dodo").length,2);
 assert.deepEqual(collectionFor("fossil","extinct-smilodon-fatalis").map(r=>r.id),["smilodon-fossil"]);
 assert.equal(collectionFor("cast","extinct-japanese-wolf").length,0);
 assert.equal(collectionFor("unknown").length,0);assert.equal(collectionFor("all","unknown").length,0);
});
test("specimen numbers are distinct from exhibit page IDs and related identifiers",()=>{
 const r=collectionRecord("wolf-kahaku");assert.equal(r.identifier,"1759498");assert.equal(r.identifierKind,"exhibit-page-id");assert.match(r.identifierLabel,/収蔵番号ではない/);
 assert.equal(collectionRecord("dodo-original").identifier,null);
 const m=collectionRecord("martha-preparations");assert.equal(m.identifier,"USNM 223979");assert.match(m.relatedIdentifier,/236650/);
});
test("date semantics, replicas and image rights remain distinct",()=>{
 assert.equal(collectionRecord("auk-humerus").time.kind,"collection-date");
 assert.equal(collectionRecord("sea-cow-vertebra").time.kind,"collection-year");
 assert.match(collectionRecord("sea-cow-vertebra").limit,/生存/);
 assert.equal(collectionRecord("mammoth-tusk").time,null);
 assert.equal(collectionRecord("smilodon-cast").kind,"cast");assert.match(collectionRecord("smilodon-cast").rights,/再利用制限/);
 assert.equal(collectionRecord("smilodon-fossil").kind,"fossil");
 assert.ok(collectionRecords.every(r=>r.asset.path===null&&r.asset.sha256===null&&!r.asset.publish&&!r.asset.sell));
});
test("validator rejects malformed provenance, fabricated identifiers, dates and unapproved assets",()=>{
 for(const mutate of [a=>a.push(a[0]),a=>a[0].taxonId="unknown",a=>a[0].identifier="fake",a=>a[4].identifierKind="catalogue-number",a=>a[0].time={kind:"extinction-date",label:"1900"},a=>a[0].url="javascript:alert(1)",a=>a[0].asset.publish=true,a=>a[0].asset.path="image.webp",a=>a[0].asset.sha256="a".repeat(64),a=>a[0].kind="unknown",a=>a.splice(6,1)]){
  const copy=structuredClone(collectionRecords);mutate(copy);assert.throws(()=>validateCollection(copy));
 }
});
test("four evidence questions link back to actual records and support correction",()=>{
 assert.equal(collectionMissions.length,4);
 for(const m of collectionMissions){for(let i=0;i<3;i++){const a=collectionAnswer(m.id,i);assert.equal(a.correct,i===m.correct);assert.equal(a.record.id,m.recordId);assert.ok(a.record.url);}assert.equal(collectionAnswer(m.id,3),null);}
 assert.equal(collectionAnswer("unknown",0),null);assert.equal(collectionRecord("unknown"),null);
});
test("collection does not write learning records or enter the public runtime",()=>{
 const ui=readFileSync(new URL("../tools/extinct-preview/exhibit.mjs",import.meta.url),"utf8"),sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.match(ui,/画像未採用/);assert.match(ui,/個体数ではありません/);assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));assert.ok(!sw.includes("specimen-collection"));
});
