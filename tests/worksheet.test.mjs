import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {worksheetLinks} from "../worksheet-links.mjs";
import {worksheetFor,worksheetActions,normalizeWorksheetId} from "../worksheet-model.mjs";
import {species} from "../data.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("45 immutable worksheet IDs align with existing 20-species plan and five cross-curricular pairs",()=>{
 const t=JSON.parse(read("tools/premium/inquiry-topics.json")),seen=new Set();
 assert.equal(worksheetLinks.length,45);
 for(const r of worksheetLinks){
  assert.equal(seen.has(r.id),false);seen.add(r.id);assert.equal(worksheetFor(r.id),r);
  assert.ok(r.speciesIds.every(id=>species.some(e=>e.id===id)));
  if(r.kind==="compare"){assert.deepEqual(r.speciesIds,t.cross.find(c=>c.id===r.crossId).ids);assert.ok(r.id.startsWith("IC01-C"));}
  else{assert.equal(r.speciesIds.length,1);assert.ok(t.topics.some(c=>c.id===r.speciesIds[0]));assert.ok(r.id.endsWith(r.kind==="observe"?"-A":"-B"));}
  const actions=worksheetActions(r);assert.equal(actions.filter(a=>a.kind==="detail").length,r.speciesIds.length);assert.equal(actions.filter(a=>a.kind==="journal").length,r.speciesIds.length);
  assert.ok(actions.every(a=>/^(detail|journal|compare\/pair)\/[a-z0-9-]+$/.test(a.route)));
 }
 for(const t0 of t.topics){const rows=worksheetLinks.filter(r=>r.kind!=="compare"&&r.speciesIds[0]===t0.id);assert.equal(rows.length,2);assert.equal(rows[0].id.slice(0,-1),rows[1].id.slice(0,-1));}
 assert.equal(worksheetLinks.filter(r=>r.kind==="compare").length,5);
});
test("ID accepts case and full width but rejects arbitrary routes and unknown identifiers",()=>{
 assert.equal(normalizeWorksheetId(" ｉｃ０１－０１－ａ "),"IC01-01-A");assert.equal(worksheetFor("ic01-01-a").speciesIds[0],"okinawa-rail");
 assert.equal(worksheetFor("IC01-C02").speciesIds[1],"miyako-bitterling");
 for(const x of ["https://example.com","detail/okinawa-rail","IC01-99-A","IC01-C99","__proto__",null,"x".repeat(100)])assert.equal(worksheetFor(x),null);
 assert.deepEqual(worksheetActions({id:"IC01-01-A"}),[]);
});
test("worksheet bridge is offline and read-only, with no paid route or stored tracking",()=>{
 assert.match(read("app.mjs"),/renderWorksheet\(main,id\)/);assert.match(read("study.mjs"),/data-page="worksheet"/);
 assert.match(read("sw.js"),/"\.\/worksheet-links\.mjs","\.\/worksheet-model\.mjs","\.\/worksheet\.mjs"/);
 const ui=read("worksheet.mjs");assert.ok(!ui.includes("localStorage"));assert.ok(!ui.includes("fetch("));assert.ok(!ui.includes("data-page=\"premium\""));assert.ok(ui.includes("入力内容は保存・送信しません"));
});
