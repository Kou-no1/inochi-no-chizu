import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "../data.mjs";
import {dangerEntries} from "../danger-data.mjs";
import {localMedia} from "../local-media.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const report=JSON.parse(read("tools/visual-coverage-phase90.json"));
test("review snapshot covers every unregistered entry exactly once",()=>{
 const all=[...species,...dangerEntries],missing=all.filter(e=>!localMedia[e.id]);
 assert.equal(report.releaseAllowed,false);
 assert.equal(report.rows.length,missing.length);
 assert.equal(new Set(report.rows.map(r=>r.id)).size,missing.length);
 assert.deepEqual(new Set(report.rows.map(r=>r.id)),new Set(missing.map(e=>e.id)));
 assert.equal(report.photoCoverage.registered,Object.keys(localMedia).length);
 assert.equal(report.photoCoverage.missing,missing.length);
 assert.equal(report.photoCoverage.endemic.missing,species.filter(e=>!localMedia[e.id]).length);
 assert.equal(report.photoCoverage.danger.missing,dangerEntries.filter(e=>!localMedia[e.id]).length);
 for(const row of report.rows){
  assert.equal(row.releaseAllowed,false);
  assert.ok(row.next&&row.source);
  if(row.exhibit==="danger")assert.equal(row.illustrationState,"real-photo-only");
 }
 assert.equal(report.rows.filter(r=>r.state==="bytes-recovered-review-pending").length,3);
 assert.equal(report.newScreening.length,7);
 assert.ok(report.newScreening.every(r=>!localMedia[r.id]&&report.rows.some(x=>x.id===r.id)));
 assert.ok(report.newScreening.filter(r=>r.state==="location-hold").every(r=>!r.source&&!r.file));
 assert.equal(read("tools/visual-coverage-phase90.csv").trim().split("\n").length,missing.length+1);
});
