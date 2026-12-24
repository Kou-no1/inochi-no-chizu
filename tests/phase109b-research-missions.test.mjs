import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {collectionRecords} from "../tools/extinct-preview/specimen-collection.mjs";
import {researchCases,researchCase,validateResearchCases,emptyResearchState,revealResearchRecord,setResearchAnswer,setResearchNote,researchFeedback,researchProgress,researchReport,RESEARCH_NOTE_LIMIT} from "../tools/extinct-preview/research-missions.mjs";
function open(c){return c.records.reduce((s,id)=>revealResearchRecord(c.id,s,id),emptyResearchState());}
function complete(c){return c.questions.reduce((s,q)=>setResearchAnswer(c.id,s,q.id,{evidenceId:q.recordId,choice:q.correct}),open(c));}
test("five cases use each of ten registered records once, with two evidence questions each",()=>{
 assert.equal(validateResearchCases(),true);assert.equal(researchCases.length,5);
 assert.equal(researchCases.flatMap(c=>c.questions).length,10);
 assert.deepEqual(researchCases.flatMap(c=>c.records).sort(),collectionRecords.map(r=>r.id).sort());
 for(const c of researchCases){assert.deepEqual(researchCase(c.id).evidence.map(r=>r.id),c.records);}
 assert.equal(researchCase("unknown"),null);
});
test("revealing is non-destructive and both cards are required before answering",()=>{
 const c=researchCases[0],initial=emptyResearchState(),first=revealResearchRecord(c.id,initial,c.records[0]);
 assert.deepEqual(initial.revealed,[]);assert.deepEqual(first.revealed,[c.records[0]]);
 assert.equal(revealResearchRecord(c.id,first,c.records[0]),first);
 assert.throws(()=>setResearchAnswer(c.id,first,c.questions[0].id,{choice:0}));
 assert.throws(()=>revealResearchRecord(c.id,first,"foreign"));
 assert.equal(researchReport(c.id,first),null);
});
test("both a matching source and explanation are required; correction reopens completion",()=>{
 for(const c of researchCases){
  const q=c.questions[0],other=c.records.find(r=>r!==q.recordId);
  let s=open(c);
  s=setResearchAnswer(c.id,s,q.id,{evidenceId:other,choice:q.correct});
  assert.deepEqual([researchFeedback(c.id,s,q.id).evidenceCorrect,researchFeedback(c.id,s,q.id).choiceCorrect],[false,true]);
  assert.equal(researchProgress(c.id,s).ready,false);
  s=setResearchAnswer(c.id,s,q.id,{evidenceId:q.recordId});
  assert.equal(researchProgress(c.id,s).correct,1);
  s=setResearchAnswer(c.id,s,c.questions[1].id,{evidenceId:c.questions[1].recordId,choice:c.questions[1].correct});
  assert.equal(researchProgress(c.id,s).ready,true);
  s=setResearchAnswer(c.id,s,q.id,{choice:(q.correct+1)%3});
  assert.equal(researchProgress(c.id,s).ready,false);assert.equal(researchReport(c.id,s),null);
 }
});
test("reports retain cited sources, identifiers, limitations and ungraded notes",()=>{
 for(const c of researchCases){
  const s=setResearchNote(c.id,complete(c),"自分の考え： <研究>\n次の問い");
  const report=researchReport(c.id,s);assert.ok(report.includes("自分の考え： <研究>\n次の問い"));
  assert.match(report,/自動採点なし/);assert.match(report,/実物の採取・発掘・標本同定を行った報告ではありません/);
  for(const r of researchCase(c.id).evidence){assert.ok(report.includes(r.url)&&report.includes(r.limit));}
  assert.equal(researchProgress(c.id,s).ready,true);
 }
});
test("invalid questions, source IDs, choices and oversized notes are rejected",()=>{
 const c=researchCases[0],s=open(c),q=c.questions[0];
 for(const patch of [{evidenceId:"unknown"},{choice:3},{choice:"1"},{extra:1}])assert.throws(()=>setResearchAnswer(c.id,s,q.id,patch));
 assert.throws(()=>setResearchAnswer(c.id,s,"unknown",{choice:1}));
 assert.throws(()=>setResearchNote(c.id,s,"x".repeat(RESEARCH_NOTE_LIMIT+1)));
 assert.equal(setResearchNote(c.id,s,"x".repeat(RESEARCH_NOTE_LIMIT)).note.length,RESEARCH_NOTE_LIMIT);
 for(const mutate of [a=>a.push(a[0]),a=>a[0].records[0]="unknown",a=>a[0].questions[0].recordId="unknown",a=>a[0].questions[0].correct=4,a=>a.pop()]){
  const copy=structuredClone(researchCases);mutate(copy);assert.throws(()=>validateResearchCases(copy));
 }
});
test("research report is explicit local export and preview remains outside public runtime",()=>{
 const ui=readFileSync(new URL("../tools/extinct-preview/exhibit.mjs",import.meta.url),"utf8"),sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.match(ui,/data-research-download/);assert.match(ui,/text\/plain;charset=utf-8/);assert.match(ui,/自動保存/);
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));assert.ok(!sw.includes("research-missions"));
});
