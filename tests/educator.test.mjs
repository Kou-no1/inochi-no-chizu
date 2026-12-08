import test from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {educatorLessons} from "../educator-data.mjs";
import {lessonFor,makePlan,formatFor} from "../educator-model.mjs";
import {worksheetFor} from "../worksheet-model.mjs";
import {species} from "../data.mjs";
test("five adult guidance themes map exactly to cross-curricular paper codes and existing entries",()=>{
 assert.equal(educatorLessons.length,5);assert.equal(new Set(educatorLessons.map(l=>l.id)).size,5);
 for(const l of educatorLessons){assert.deepEqual(worksheetFor(l.code).speciesIds,l.ids);assert.equal(worksheetFor(l.code).crossId,l.id);assert.ok(l.ids.every(id=>species.some(s=>s.id===id)));assert.ok(l.goal&&l.target&&l.subjects&&l.homePrompt&&l.material);assert.match(l.activity,/^(explore|study|compare)\//);
 for(const [mode,n,steps] of [["home",15,3],["school",45,5]]){const p=makePlan(l.id,mode);assert.equal(p.minutes,n);assert.equal(p.format.stages.length,steps);}}
 assert.equal(lessonFor("unknown"),null);assert.equal(makePlan("unknown","home"),null);assert.equal(formatFor("__proto__").name,"授業で約45分");
});
test("adult guidance is separately linked, offline, read-only and retains print isolation",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8"),ui=read("educator.mjs");
 assert.ok(!ui.includes("localStorage")&&!ui.includes("setItem(")&&!ui.includes("fetch("));
 assert.match(read("premium.mjs"),/data-page="educator"/);assert.match(read("app.mjs"),/renderEducator\(main,id,seed\)/);assert.match(read("sw.js"),/"\.\/educator-data\.mjs","\.\/educator-model\.mjs","\.\/educator\.mjs"/);assert.match(ui,/print-educator/);assert.match(read("style.css"),/body\.print-educator #main>:not\(\.educator-sheet\)/);
});
