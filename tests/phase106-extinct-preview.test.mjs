import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {extinctEntries,validateExtinctDraft,recordTimeline,evidenceAnswer} from "../tools/extinct-preview/extinct-data.mjs";
import {species} from "../data.mjs";
import {dangerEntries} from "../danger-data.mjs";
const copy=()=>structuredClone(extinctEntries);
test("S56 draft is isolated from live catalogue and has four traceable species",()=>{
 assert.equal(validateExtinctDraft(),true);assert.equal(extinctEntries.length,4);
 const live=new Set([...species,...dangerEntries].map(e=>e.id));
 assert.ok(extinctEntries.every(e=>!live.has(e.id)&&e.assessment===null&&e.review==="source-checked-draft"));
 assert.ok(extinctEntries.every(e=>e.sources.every(s=>s.url.startsWith("https://"))));
});
test("timeline describes typed records rather than extinction dates",()=>{
 const rows=recordTimeline();assert.equal(rows.length,9);assert.ok(rows.every((r,i)=>i===0||r.year>=rows[i-1].year));
 assert.equal(recordTimeline(["extinct-thylacine"]).length,3);assert.deepEqual(recordTimeline([]),[]);
 assert.ok(rows.some(r=>r.year===1936&&r.kind==="last-known-captive-death"));
 assert.ok(rows.some(r=>r.year===1986&&r.kind==="official-listing-reported"));
 assert.ok(rows.some(r=>r.year===1852&&r.kind==="reported-sighting"));
 assert.ok(extinctEntries[0].uncertainty.includes("1681"));
});
test("all evidence quizzes have a traceable answer and valid retry",()=>{
 for(const x of extinctEntries){
  for(let i=0;i<3;i++){const a=evidenceAnswer(x.id,i);assert.equal(a.correct,i===x.question.correct);assert.ok(a.explanation&&a.source.url);}
  assert.equal(evidenceAnswer(x.id,3),null);
 }
 assert.equal(evidenceAnswer("unknown",0),null);
});
test("reject duplicate ids, fake official assessments, missing sources and untyped records",()=>{
 for(const mutate of [
  a=>a.push(a[0]),a=>a[0].assessment={category:"EX",year:2026},a=>a[0].period="fossil",
  a=>a[0].records[0].kind="extinction-year",a=>a[0].records[0].source="missing",
  a=>a[0].sources[0].url="javascript:alert(1)",a=>a[0].question.correct=5,a=>a[0].uncertainty=""
 ]){const a=copy();mutate(a);assert.throws(()=>validateExtinctDraft(a));}
});
test("preview never writes atlas storage and is not in public shell",()=>{
 const ui=readFileSync(new URL("../tools/extinct-preview/exhibit.mjs",import.meta.url),"utf8");
 const shell=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));assert.ok(!shell.includes("extinct-preview"));
});
