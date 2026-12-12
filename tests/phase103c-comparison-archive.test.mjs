import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {backupKeys,snapshotBackup,inspectBackup,BACKUP_LIMIT} from "../journal-model.mjs";
import {transferKeys as extendedBackupKeys,snapshotTransfer as snapshotBackupWithComparison,inspectTransfer,extractComparisonBackup,inspectComparisonArchive,planTransfer,parseTransfer} from "../backup-transfer-model.mjs";
// Report adapter for the original archive regression assertions; one production parser.
function inspectExtendedBackup(text){
 const r=inspectTransfer(text);
 const rows=r.rows.filter(row=>row.status!=="not-in-format");
 return {...r,rows,stored:rows.filter(row=>row.status!=="absent").length,warnings:rows.filter(row=>row.status==="invalid").length};
}
import {PHOTO_COMPARISON_KEY,emptyPhotoComparison,updatePhotoMemo,serializePhotoComparison,parsePhotoComparison,mergePhotoComparison} from "../photo-comparison-model.mjs";

const date="2026-12-12T05:00:00.000Z";
const clone=x=>JSON.parse(JSON.stringify(x));
const memo='観察したこと <img src=x onerror="alert(1)"> & 旧資料';
const active=()=>updatePhotoMemo(emptyPhotoComparison(),memo);
function storage(entries=[]){
 const data=new Map(entries),reads=[],writes=[];
 return {data,reads,writes,getItem(key){reads.push(key);return data.get(key)??null;},setItem(key,value){writes.push(key);data.set(key,value);}};
}
function historical(){
 const v=clone(active()),ref=v.pairs[0].photos[0];
 const hash=ref.zoom.sha256==="f".repeat(64)?"0".repeat(64):"f".repeat(64);
 ref.zoom.sha256=hash;
 v.dataset.find(x=>x.id===ref.id).sha256=hash;
 v.pairs[0].key=JSON.stringify(v.pairs[0].photos.map(x=>[x.id,x.zoom.sha256]));
 return v;
}
test("legacy seven-key export and reader remain compatible; v2 adds exactly one key",()=>{
 const raw="  "+serializePhotoComparison(active())+"  ",legacy=' { "discovered": ["miyako-bitterling"], "notes": {}, "level": "standard", "contrast": false } ',s=storage([["inochi-no-chizu-v1",legacy],[PHOTO_COMPARISON_KEY,raw],["unrelated","must not export"]]);
 const v1=snapshotBackup(s,date),r1=inspectExtendedBackup(v1);
 assert.equal(r1.schemaVersion,1);assert.equal(r1.rows.length,7);assert.equal(r1.comparison.status,"not-included");assert.equal(inspectBackup(v1).stored,1);assert.throws(()=>extractComparisonBackup(v1));
 s.reads.length=0;
 const v2=snapshotBackupWithComparison(s,date),r2=inspectExtendedBackup(v2);
 assert.equal(r2.schemaVersion,2);assert.equal(r2.rows.length,8);assert.equal(r2.stored,2);assert.equal(r2.warnings,0);
 assert.equal(r2.comparison.status,"current");assert.equal(r2.comparison.notes[0].memo,memo);
 assert.equal(extractComparisonBackup(v2),raw);
 assert.equal(JSON.parse(v2).records[0].raw,legacy);
 assert.deepEqual(s.reads,extendedBackupKeys.map(x=>x[0]));assert.equal(backupKeys.length,7);
 assert.ok(!v2.includes("must not export"));assert.deepEqual(s.writes,[]);
});
test("changed photo hashes retain the exact old memo but cannot be imported into the current comparison",()=>{
 const old=historical(),raw="  "+JSON.stringify(old)+"  ";
 assert.throws(()=>parsePhotoComparison(raw));assert.throws(()=>mergePhotoComparison(active(),old));
 const inspection=inspectComparisonArchive(raw);assert.equal(inspection.status,"historical");assert.equal(inspection.notes[0].memo,memo);assert.deepEqual(inspection.notes[0].names,old.pairs[0].photos.map(x=>x.name));
 const s=storage([[PHOTO_COMPARISON_KEY,raw]]),v2=snapshotBackupWithComparison(s,date),report=inspectExtendedBackup(v2);
 assert.equal(report.warnings,1);assert.equal(report.comparison.status,"historical");assert.equal(extractComparisonBackup(v2),raw);assert.equal(s.data.get(PHOTO_COMPARISON_KEY),raw);assert.deepEqual(s.writes,[]);
});
test("historical inspection does not verify changed credit and does not reinterpret note as current",()=>{
 const old=clone(active());old.pairs[0].photos[0].author="旧資料の作者";
 assert.throws(()=>parsePhotoComparison(JSON.stringify(old)));
 const r=inspectComparisonArchive(JSON.stringify(old));assert.equal(r.status,"historical");assert.equal(r.notes[0].memo,memo);
});
test("malformed, duplicate, future or unsafe historical content is recoverable only as untouched raw bytes",()=>{
 const mutations=[
  x=>x.schemaVersion=2,
  x=>x.pairs.push(clone(x.pairs[0])),
  x=>x.pairs[0].photos[0].source="javascript:alert(1)",
  x=>x.pairs[0].photos[0].zoom.sha256="not-a-hash",
  x=>x.pairs[0].key="fake",
  x=>x.pairs[0].memo="x".repeat(2001),
  x=>x.dataset.reverse()
 ];
 const raws=["{broken",...mutations.map(edit=>{const v=historical();edit(v);return JSON.stringify(v);})];
 for(const raw of raws){
  const s=storage([[PHOTO_COMPARISON_KEY,raw]]),v2=snapshotBackupWithComparison(s,date),report=inspectExtendedBackup(v2);
  assert.equal(report.comparison.status,"unreadable");assert.deepEqual(report.comparison.notes,[]);assert.equal(report.warnings,1);assert.equal(extractComparisonBackup(v2),raw);assert.deepEqual(s.writes,[]);
 }
});
test("unknown envelopes, duplicate keys, nonstring raw and oversized input rejected before recovery",()=>{
 const s=storage(),valid=snapshotBackupWithComparison(s,date),report=inspectExtendedBackup(valid);
 assert.equal(report.comparison.status,"empty");assert.equal(report.stored,0);assert.equal(extractComparisonBackup(valid),null);
 const changes=[x=>x.schemaVersion=3,x=>x.records.pop(),x=>x.records[0].key="unrelated",x=>x.records[1].key=x.records[0].key,x=>x.records[0].raw={},x=>x.records[0].extra=true,x=>x.extra=true];
 for(const edit of changes){
  const v=JSON.parse(valid);edit(v);const raw=JSON.stringify(v);assert.throws(()=>inspectExtendedBackup(raw));assert.throws(()=>extractComparisonBackup(raw));
 }
 assert.throws(()=>inspectExtendedBackup("x".repeat(BACKUP_LIMIT+1)));
 assert.throws(()=>snapshotBackupWithComparison(storage([[PHOTO_COMPARISON_KEY,"x".repeat(BACKUP_LIMIT)]]),date));
 assert.deepEqual(s.writes,[]);
});
test("backup UI renders user memo as text and contains no restore or write path",()=>{
 const ui=readFileSync(new URL("../journal.mjs",import.meta.url),"utf8").split("export function renderBackup")[1];
 assert.match(ui,/data-transfer-download/);assert.match(ui,/data-backup-download/);assert.match(ui,/memo\.textContent=note\.memo/);assert.match(ui,/title\.textContent=note\.names/);assert.match(ui,/extractComparisonBackup\(raw\)/);assert.ok(!ui.includes("setItem("));assert.ok(!ui.includes("localStorage.clear"));assert.match(ui,/復元機能は未提供/);
});

test("historical archive is never auto-migrated into empty or occupied destination",()=>{
 const oldRaw=JSON.stringify(historical()),incoming=snapshotBackupWithComparison(storage([[PHOTO_COMPARISON_KEY,oldRaw]]),date);
 for(const existing of [null,serializePhotoComparison(active())]){
  const dest=storage(existing===null?[]:[[PHOTO_COMPARISON_KEY,existing]]);
  const plan=planTransfer(snapshotBackupWithComparison(dest,date),incoming,date);
  assert.equal(plan.rows.find(x=>x.key===PHOTO_COMPARISON_KEY).action,"source-review");
  assert.equal(parseTransfer(plan.candidateText).records.find(x=>x.key===PHOTO_COMPARISON_KEY).raw,existing);
  assert.equal(extractComparisonBackup(plan.sourceText),oldRaw);assert.equal(plan.restored,false);assert.deepEqual(dest.writes,[]);
 }
});
