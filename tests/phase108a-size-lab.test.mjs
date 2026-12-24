import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "../data.mjs";
import {dangerEntries} from "../danger-data.mjs";
import {sizeSources,sizeTaxa,sizeMeasurements,sizeLessons,sizeLesson,sizeAnswer,validateSizeData} from "../tools/extinct-preview/size-lab.mjs";
test("all six comparison taxa and eleven measurements have traceable sources and stay out of live atlas",()=>{
 assert.equal(validateSizeData(),true);assert.equal(sizeTaxa.length,6);assert.equal(sizeMeasurements.length,11);assert.equal(Object.keys(sizeSources).length,6);assert.equal(sizeLessons.length,4);
 const live=new Set([...species,...dangerEntries].map(x=>x.id));assert.ok(sizeTaxa.every(t=>!live.has(t.id)));
 for(const row of sizeMeasurements){assert.ok(sizeSources[row.sourceId].url.startsWith("https:"));assert.ok(row.original&&row.scope);}
});
test("shoulder and mass have separate axes; ranges use both endpoints",()=>{
 const h=sizeLesson("elephant-height");assert.equal(h.metricInfo.unit,"cm");assert.deepEqual(h.ticks.map(x=>x.value),[0,100,200,300,400]);
 assert.equal(h.rows[0].label,"300〜350 cm");assert.equal(h.rows[0].start,75);assert.equal(h.rows[0].end,87.5);
 assert.equal(h.rows[1].label,"180〜380 cm");
 const m=sizeLesson("elephant-mass");assert.equal(m.metricInfo.unit,"kg");assert.equal(m.rows[0].label,"4,000〜6,000 kg");assert.equal(m.rows[0].end,100);
 for(const l of sizeLessons){const p=sizeLesson(l.id);assert.ok(p.rows.every(r=>r.metric===l.metric&&r.start>=0&&r.start<=r.end&&r.end<=100));}
});
test("individual records and estimated means remain points, not species ranges",()=>{
 const cats=sizeLesson("cat-mass");assert.equal(cats.rows[0].kind,"estimated-range");assert.deepEqual(cats.rows.slice(1).map(x=>x.value),[135,155]);assert.ok(cats.rows.slice(1).every(x=>x.start===x.end&&!x.range&&x.kind==="individual"));
 const dogs=sizeLesson("thylacine-mass");assert.deepEqual(dogs.rows.slice(0,3).map(r=>r.value),[16.7,13.7,19.7]);assert.ok(dogs.rows.slice(0,3).every(x=>x.kind==="estimated-mean"&&!x.range));assert.deepEqual([dogs.rows[3].low,dogs.rows[3].high],[12,24]);
});
test("reject invalid units, scales, data types and missing provenance",()=>{
 for(const mutate of [a=>a[0].sourceId="unknown",a=>a[0].high=299,a=>a[0].metric="height",a=>a[0].value=300,a=>a[0].kind="reported-range",a=>a[1].kind="estimated-range",a=>a[0].low=NaN,a=>a[0].taxonId="unknown",a=>a.pop()]){
  const copy=structuredClone(sizeMeasurements);mutate(copy);assert.throws(()=>validateSizeData(copy));
 }
 for(const mutate of [a=>a[0].ids[1]="elephant-mass",a=>a[0].axisMax=100,a=>a[0].ids[1]=a[0].ids[0],a=>a[0].correct=3]){
  const copy=structuredClone(sizeLessons);mutate(copy);assert.throws(()=>validateSizeData(sizeMeasurements,copy));
 }
});
test("four evidence questions support retry and invalid selections are rejected",()=>{
 for(const l of sizeLessons){for(let i=0;i<3;i++){const ans=sizeAnswer(l.id,i);assert.equal(ans.correct,i===l.correct);assert.ok(ans.explanation);}assert.equal(sizeAnswer(l.id,3),null);}
 assert.equal(sizeLesson("unknown"),null);assert.equal(sizeAnswer("unknown",0),null);
});
test("size lab does not persist data or add unapproved art to public shell",()=>{
 const ui=readFileSync(new URL("../tools/extinct-preview/exhibit.mjs",import.meta.url),"utf8"),sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.match(ui,/実寸の動物画像ではなく数値の図/);assert.match(ui,/data-size-lesson/);
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));assert.ok(!sw.includes("size-lab"));
});
