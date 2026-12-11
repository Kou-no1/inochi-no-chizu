import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "../data.mjs";
import {hasPhoto} from "../media.mjs";
import {detailQuestion,detailPrompt,detailAnswer,renderDetailLearning} from "../detail-learning.mjs";
const entry=id=>species.find(s=>s.id===id);
test("guided detail uses existing species questions and keeps photo and text modes separate",()=>{
 assert.equal(detailQuestion(entry("okinawa-rail")).id,"rail-beak");
 assert.equal(detailQuestion(entry("okinawa-rail"),false).id,"rail-protection");
 assert.equal(detailQuestion(entry("miyako-bitterling")).id,"fish-eggs");
 assert.equal(detailQuestion({id:"cone-snail",kind:"animal"},true),null);
 for(const s of species){
  const q=detailQuestion(s);assert.ok(detailPrompt(s));
  if(q){assert.equal(q.entryId,s.id);assert.ok(["観察","暮らし"].includes(q.type));if(q.type==="観察")assert.ok(hasPhoto(s));}
  const html=renderDetailLearning(s);
  assert.ok(html.includes("journal/"+s.id));assert.ok(html.includes("compare/pair/"+s.id));assert.ok(html.includes("study/sheet/"+s.id));
  assert.ok(!html.includes('data-page="premium"'));assert.ok(!html.includes("data-discover"));
 }
 const missing=species.find(s=>!hasPhoto(s));
 assert.ok(missing);assert.match(detailPrompt(missing),/写真は準備中/);
 assert.match(renderDetailLearning(missing),/説明を読む/);
});
test("answer feedback validates choices, does not grant discoveries",()=>{
 const q=detailQuestion(entry("miyako-bitterling"));
 assert.equal(detailAnswer(q,-1),null);assert.equal(detailAnswer(q,3),null);assert.equal(detailAnswer(q,"0"),null);
 assert.equal(detailAnswer(q,1).correct,false);assert.match(detailAnswer(q,1).text,/もう一度/);
 assert.equal(detailAnswer(q,0).correct,true);assert.ok(detailAnswer(q,0).text.includes(q.explanation));
});
test("detail guide escapes data and has an offline shell entry",()=>{
 const html=renderDetailLearning({id:"unknown",group:"<script>",source:"javascript:alert(1)"});
 assert.ok(!html.includes("<script>"));assert.ok(!html.includes("javascript:"));
 const sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 const app=readFileSync(new URL("../app.mjs",import.meta.url),"utf8");
 assert.ok(sw.includes('"./detail-learning.mjs"'));assert.ok(app.includes("renderDetailLearning(s)"));assert.ok(app.includes("wireDetailLearning(main,s)"));
});
