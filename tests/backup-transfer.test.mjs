import test from "node:test";
import assert from "node:assert/strict";
import {snapshotBackup,JOURNAL_KEY,makeJournalRecord} from "../journal-model.mjs";
import {PHOTO_COMPARISON_KEY,emptyPhotoComparison,updatePhotoMemo,serializePhotoComparison} from "../photo-comparison-model.mjs";
import {transferKeys,snapshotTransfer,parseTransfer,inspectTransfer,planTransfer,destinationMatches,recordStatus,TRANSFER_LIMIT} from "../backup-transfer-model.mjs";
const date="2026-12-12T00:00:00.000Z",k=transferKeys.map(x=>x[0]);
function store(entries=[]){const map=new Map(entries),reads=[];return {map,reads,getItem(x){reads.push(x);return map.has(x)?map.get(x):null;},setItem(){throw Error("unexpected write");},removeItem(){throw Error("unexpected remove");}};}
const legacyRaw=' { "discovered": ["miyako-bitterling"], "notes": {"miyako-bitterling":"観察"}, "level":"standard", "contrast":false } ';
const photoRaw=serializePhotoComparison(updatePhotoMemo(emptyPhotoComparison(),"2枚の写真を比較した"));
const valid=[legacyRaw,JSON.stringify({favorites:["miyako-bitterling"],completed:[]}),JSON.stringify({missions:[],silhouettes:[]}),JSON.stringify({passed:[]}),JSON.stringify({schemaVersion:1,grade:"6"}),JSON.stringify({schemaVersion:1,completed:{}}),JSON.stringify({schemaVersion:1,records:[makeJournalRecord("miyako-bitterling",{fact:"観察",thought:"",question:""},{id:"note-1",createdAt:date})]}),photoRaw];
test("v2 retains eight exact strings and never reads unrelated storage",()=>{
 const s=store([...k.map((x,i)=>[x,valid[i]]),["unrelated","private"]]),text=snapshotTransfer(s,date),b=parseTransfer(text);
 assert.equal(b.schemaVersion,2);assert.equal(b.records.length,8);assert.deepEqual(b.records.map(r=>r.raw),valid);assert.deepEqual(s.reads,k);assert.equal(text.includes("private"),false);
 assert.ok(inspectTransfer(text).rows.every(r=>r.status==="valid"));
 s.map.set(k[5],'{"schemaVersion":99,"future":true}');const future=snapshotTransfer(s,date);
 assert.equal(parseTransfer(future).records[5].raw,s.map.get(k[5]));assert.equal(inspectTransfer(future).rows[5].status,"invalid");
});
test("v1 input fills seven empty candidate slots while retaining comparison notes",()=>{
 const source=store(k.slice(0,7).map((x,i)=>[x,valid[i]])),target=store([[PHOTO_COMPARISON_KEY,photoRaw]]);
 const old=snapshotBackup(source,date),before=snapshotTransfer(target,date),p=planTransfer(before,old,date);
 assert.equal(parseTransfer(old).schemaVersion,1);assert.equal(p.additions,7);assert.equal(p.restored,false);assert.equal(p.rows[7].action,"source-not-in-format");
 assert.deepEqual(parseTransfer(p.candidateText).records.map(r=>r.raw),valid);assert.equal(target.map.size,1);assert.ok(destinationMatches(target,p));assert.equal(p.sourceText,old);assert.equal(p.destinationText,before);
});
test("all eight records can populate an empty candidate file without restoring anything",()=>{
 const a=store(k.map((x,i)=>[x,valid[i]])),b=store(),p=planTransfer(snapshotTransfer(b,date),snapshotTransfer(a,date),date);
 assert.equal(p.additions,8);assert.equal(b.map.size,0);assert.deepEqual(parseTransfer(p.candidateText).records.map(r=>r.raw),valid);
});
test("conflicting, invalid and absent incoming records never replace existing bytes",()=>{
 const dest=store([[k[0],legacyRaw],[k[1],valid[1]],[k[2],"broken"],[k[4],valid[4]],[PHOTO_COMPARISON_KEY,photoRaw]]);
 const other=serializePhotoComparison(updatePhotoMemo(emptyPhotoComparison(),"別のメモ"));
 const source=store([[k[0],legacyRaw.replace("観察","別の観察")],[k[1],valid[1]],[k[2],valid[2]],[k[3],'{"passed":["unknown"]}'],[PHOTO_COMPARISON_KEY,other]]);
 const before=snapshotTransfer(dest,date),incoming=snapshotTransfer(source,date),p=planTransfer(before,incoming,date);
 assert.equal(p.conflicts,2);assert.equal(p.review,2);assert.equal(p.additions,0);assert.equal(p.rows[1].action,"identical");assert.equal(p.rows[4].action,"source-empty");
 assert.deepEqual(parseTransfer(p.candidateText).records,parseTransfer(before).records);assert.equal(p.sourceText,incoming);assert.ok(destinationMatches(dest,p));dest.map.set(k[5],valid[5]);assert.equal(destinationMatches(dest,p),false);
});
test("invalid envelopes, keys, future versions, duplicates and sizes are rejected",()=>{
 const raw=snapshotTransfer(store(),date);
 for(const mutate of [b=>b.records[1].key=b.records[0].key,b=>b.records[1].key="__proto__",b=>b.records.pop(),b=>b.schemaVersion=99,b=>b.createdAt="2026-02-31T00:00:00.000Z",b=>b.records[0].raw={},b=>b.records[0].extra=1,b=>b.extra=1]){
  const doc=JSON.parse(raw);mutate(doc);assert.throws(()=>parseTransfer(JSON.stringify(doc)));
 }
 assert.throws(()=>parseTransfer("broken"));assert.throws(()=>parseTransfer("x".repeat(TRANSFER_LIMIT+1)));assert.throws(()=>snapshotTransfer({getItem:()=>undefined},date));
});
test("strict validation detects unknown ids and photo hashes rather than silently discarding them",()=>{
 assert.equal(recordStatus(k[0],JSON.stringify({discovered:["unknown"],notes:{},level:"standard",contrast:false})),"invalid");
 assert.equal(recordStatus(k[0],legacyRaw.replace('"notes"','"__proto__"')),"invalid");
 assert.equal(recordStatus(k[1],JSON.stringify({favorites:["miyako-bitterling","miyako-bitterling"],completed:[]})),"invalid");
 assert.equal(recordStatus(k[5],JSON.stringify({schemaVersion:1,completed:{unknown:["x"]}})),"invalid");
 assert.equal(recordStatus(k[6],JSON.stringify({schemaVersion:2,records:[]})),"invalid");
 const bad=JSON.parse(photoRaw);bad.dataset[0].sha256="0".repeat(64);assert.equal(recordStatus(PHOTO_COMPARISON_KEY,JSON.stringify(bad)),"invalid");assert.equal(recordStatus(JOURNAL_KEY,null),"absent");
});
