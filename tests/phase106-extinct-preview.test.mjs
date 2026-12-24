import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {extinctEntries,validateExtinctDraft,recordTimeline,palaeoTimeline,recordDateLabel,evidenceAnswer} from "../tools/extinct-preview/extinct-data.mjs";
import {mediaBriefs,validateMediaBriefs,mediaReviewFor} from "../tools/extinct-preview/media-briefs.mjs";
import {species} from "../data.mjs";
import {dangerEntries} from "../danger-data.mjs";
const copy=()=>structuredClone(extinctEntries);
test("S56 draft is isolated from live catalogue and has eight traceable taxa",()=>{
 assert.equal(validateExtinctDraft(),true);assert.equal(extinctEntries.length,8);
 const live=new Set([...species,...dangerEntries].map(e=>e.id));
 assert.ok(extinctEntries.every(e=>!live.has(e.id)&&e.assessment===null&&e.review==="source-checked-draft"));
 assert.ok(extinctEntries.every(e=>e.sources.every(s=>s.url.startsWith("https://"))));
});
test("timeline describes typed records rather than extinction dates",()=>{
 const rows=recordTimeline();assert.equal(rows.length,12);assert.ok(rows.every((r,i)=>i===0||r.year>=rows[i-1].year));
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

test("the historical and palaeontological timelines cannot mix date bases",()=>{
 const rows=recordTimeline(),ancient=palaeoTimeline();
 assert.equal(rows.length,12);assert.equal(ancient.length,6);
 assert.ok(rows.every(r=>Number.isInteger(r.year)&&!Object.hasOwn(r,"yearsAgo")));
 assert.ok(ancient.every((r,i)=>r.approximate===true&&!Object.hasOwn(r,"year")&&(i===0||r.yearsAgo<=ancient[i-1].yearsAgo)));
 assert.equal(recordDateLabel(ancient[0]),"約52,000年前");
 assert.equal(palaeoTimeline(["extinct-japanese-wolf"]).length,0);
 assert.equal(recordTimeline(["extinct-woolly-mammoth"]).length,0);
 assert.equal(extinctEntries.find(e=>e.id==="extinct-japanese-wolf").rank,"subspecies");
 assert.throws(()=>recordDateLabel({year:1900,yearsAgo:1000,approximate:true}));
 const invalid=copy();invalid.find(e=>e.period==="palaeontological").records[0].year=1000;
 assert.throws(()=>validateExtinctDraft(invalid));
});
test("media planning remains separate from verified and publishable assets",()=>{
 assert.equal(validateMediaBriefs(),true);assert.equal(mediaBriefs.length,8);
 for(const x of extinctEntries){const b=mediaReviewFor(x.id);assert.ok(b.source.url&&b.reconstructionSource.url);assert.match(b.status,/画像未採用/);}
 assert.equal(mediaReviewFor("unknown"),null);
 for(const mutate of [a=>a[0].evidenceImage.publish=true,a=>a[0].reconstruction.sha256="a".repeat(64),a=>a[0].evidenceImage.assetPath="fake.webp",a=>a[0].sourceId="missing",a=>a[0].reconstruction.sell=true]){
  const a=structuredClone(mediaBriefs);mutate(a);assert.throws(()=>validateMediaBriefs(a));
 }
});
