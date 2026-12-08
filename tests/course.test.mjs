import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {courses,courseFor,COURSE_KEY,emptyCourseState,normalizeCourseState,readCourseState,writeCourseState,courseProgress,checkCourseAnswer,recordCourseAnswer,resetCourse} from "../course-model.mjs";
import {grades,renderHomeGuide} from "../home-guide.mjs";
import {species} from "../data.mjs";
import {ecosystemLessons} from "../ecosystem-data.mjs";
test("nine optional grade courses have 27 distinct sourced learning checkpoints and valid existing activity routes",()=>{
 assert.deepEqual(new Set(Object.keys(courses)),new Set(grades.map(x=>x.id)));let n=0;
 for(const [grade,c] of Object.entries(courses)){
  assert.ok(c.title&&c.goal);assert.equal(c.steps.length,3);assert.equal(new Set(c.steps.map(s=>s.id)).size,3);
  for(const s of c.steps){n++;assert.ok(s.title&&s.task&&s.question&&s.explanation&&s.action);assert.equal(s.choices.length,3);assert.equal(new Set(s.choices).size,3);assert.ok(Number.isInteger(s.correct)&&s.correct>=0&&s.correct<3);assert.ok(species.some(e=>e.id===s.entryId&&e.source.startsWith("https://")));for(const id of s.related)assert.ok(species.some(e=>e.id===id));
   assert.ok(/^(observe|gallery|detail|explore|compare|study|protect)(\/|$)/.test(s.route));
   if(s.route.startsWith("study/sheet/lesson-"))assert.ok(ecosystemLessons.some(e=>e.id===s.route.split("lesson-")[1]));
   assert.equal(checkCourseAnswer(grade,s.id,s.correct).correct,true);
   assert.equal(checkCourseAnswer(grade,s.id,(s.correct+1)%3).correct,false);
  }
 }
 assert.equal(n,27);assert.equal(courseFor("__proto__"),null);assert.equal(checkCourseAnswer("5","fish-eggs",3),null);assert.equal(checkCourseAnswer("5","fish-eggs","0"),null);
});
test("correct answers only, free step order, deduplication, independent grades, reset scope",()=>{
 let s=emptyCourseState();assert.equal(courseProgress(s,"5").done,0);assert.equal(courseProgress(s,"5").next,"fish-eggs");assert.equal(recordCourseAnswer(s,"5","fish-eggs",1),null);assert.equal(courseProgress(s,"5").done,0);
 s=recordCourseAnswer(s,"5","protect-network",2);assert.equal(courseProgress(s,"5").done,1);assert.equal(courseProgress(s,"5").next,"fish-eggs");
 s=recordCourseAnswer(s,"5","protect-network",2);assert.equal(courseProgress(s,"5").done,1);
 s=recordCourseAnswer(s,"5","fish-eggs",0);s=recordCourseAnswer(s,"5","water-network",1);assert.equal(courseProgress(s,"5").complete,true);
 s=recordCourseAnswer(s,"pre","red-beak",0);const next=resetCourse(s,"5");assert.equal(courseProgress(next,"5").done,0);assert.equal(courseProgress(next,"pre").done,1);assert.equal(courseProgress(s,"5").done,3);
});
test("course storage is separate, normalizes invalid entries and does not overwrite unknown schema",()=>{
 const m=new Map([["inochi-no-chizu-v1","existing"],["inochi-home-guide-v1","grade"]]),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 const s=recordCourseAnswer(emptyCourseState(),"5","fish-eggs",0);assert.ok(writeCourseState(storage,s));assert.deepEqual(readCourseState(storage),s);assert.equal(m.get("inochi-no-chizu-v1"),"existing");assert.equal(m.get("inochi-home-guide-v1"),"grade");
 assert.deepEqual(normalizeCourseState({schemaVersion:1,completed:{"5":["fish-eggs","fish-eggs","bad"],"bad":["x"]}}).completed,{"5":["fish-eggs"]});
 m.set(COURSE_KEY,'{"schemaVersion":2,"completed":{}}');assert.equal(writeCourseState(storage,s),false);assert.equal(JSON.parse(m.get(COURSE_KEY)).schemaVersion,2);
 m.set(COURSE_KEY,"broken");assert.equal(writeCourseState(storage,s),false);assert.deepEqual(readCourseState(storage),emptyCourseState());assert.equal(writeCourseState({getItem:()=>null,setItem:()=>{throw Error("quota");}},s),false);
});
test("course entrance preserves grade recommendations and offline integration",()=>{
 assert.match(renderHomeGuide("5"),/data-page="course\/5"/);assert.match(renderHomeGuide(""),/data-page="course"/);
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 assert.match(read("app.mjs"),/renderCourse\(main,id,seed,storage\)/);assert.match(read("sw.js"),/"\.\/course-model\.mjs","\.\/learning-course\.mjs"/);assert.match(read("learning-course.mjs"),/data-course-return/);assert.ok(!read("learning-course.mjs").includes('data-page="premium"'));
});
