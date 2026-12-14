import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "../data.mjs";
import {dangerEntries} from "../danger-data.mjs";
import {anatomySources,anatomyKinds,anatomyLessons,anatomyLesson,anatomyAnswer,validateAnatomy} from "../tools/extinct-preview/anatomy-lab.mjs";
test("four comparisons have twelve source-linked cards and independent living taxa",()=>{
 assert.equal(validateAnatomy(),true);assert.equal(anatomyLessons.length,4);assert.equal(anatomyLessons.flatMap(l=>l.parts).length,12);
 const ids=new Set([...species,...dangerEntries].map(x=>x.id));assert.ok(anatomyLessons.every(l=>!ids.has(l.living.id)));
 for(const l of anatomyLessons){const p=anatomyLesson(l.id);assert.equal(p.parts.length,3);assert.ok(p.parts.every(r=>r.references.length&&r.limit&&r.references.every(s=>s.url.startsWith("https:"))));}
});
test("mammoth lineage, fossil evidence and uncertain coat details remain distinct",()=>{
 const p=anatomyLesson("elephant");assert.match(p.parts.find(x=>x.id==="molars").right,/直接生じた種ではない/);
 assert.equal(p.sizeId,"elephant-height");assert.match(p.parts.find(x=>x.id==="coat").limit,/毛色/);
 const cat=anatomyLesson("saber-cat");assert.equal(cat.sizeId,"cat-mass");assert.equal(cat.parts.find(x=>x.id==="coat").kind,"limits");
 assert.match(cat.parts.find(x=>x.id==="limbs").limit,/直接見たわけではない/);
});
test("thylacine comparison retains both research perspectives instead of asserting identical ecology",()=>{
 const p=anatomyLesson("marsupial"),r=p.parts.find(x=>x.id==="ecology");
 assert.equal(r.kind,"competing-results");assert.deepEqual(r.references.map(x=>x.id),["newton2021","rovinsky2021"]);
 assert.match(r.limit,/分析法/);assert.equal(p.sizeId,null);assert.equal(p.living.scientific,"Canis lupus");
});
test("dodo lineage is not based on unsupported measurements or direct ancestry",()=>{
 const p=anatomyLesson("dodo");assert.equal(p.living.scientific,"Caloenas nicobarica");assert.equal(p.sizeId,null);
 assert.match(p.parts.find(x=>x.id==="head").right,/採用していない/);
 assert.match(p.parts.find(x=>x.id==="dna").limit,/直接の祖先・子孫/);
});
test("validate structure, source ids, unique parts, handoffs and absence of unapproved assets",()=>{
 for(const mutate of [a=>a[0].parts[0].sources=["unknown"],a=>a[0].parts[0].kind="observation",a=>a[0].parts[0].limit="",a=>a[0].parts[0].image="fake.webp",a=>a[0].parts[1].id=a[0].parts[0].id,a=>a[0].sizeId="cat-mass",a=>a[0].question.correct=3,a=>a[0].extinctId="unknown",a=>a[1].id=a[0].id]){
  const copy=structuredClone(anatomyLessons);mutate(copy);assert.throws(()=>validateAnatomy(copy));
 }
});
test("all evidence questions support retry and cite a source",()=>{
 for(const l of anatomyLessons){for(let i=0;i<3;i++){const a=anatomyAnswer(l.id,i);assert.equal(a.correct,i===l.question.correct);assert.ok(a.references.length&&a.explanation);}assert.equal(anatomyAnswer(l.id,3),null);}
 assert.equal(anatomyLesson("unknown"),null);assert.equal(anatomyAnswer("unknown",0),null);
});
test("anatomy lesson is isolated and no unreviewed images or persistent storage are used",()=>{
 const ui=readFileSync(new URL("../tools/extinct-preview/exhibit.mjs",import.meta.url),"utf8"),sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.match(ui,/標本画像や復元画は未採用/);assert.match(ui,/data-anatomy-part/);
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));assert.ok(!sw.includes("anatomy-lab"));
});
