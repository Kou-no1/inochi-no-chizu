import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JOURNAL_KEY,MAX_RECORDS,MAX_FIELD,backupKeys,emptyJournal,readJournal,makeJournalRecord,appendJournal,removeJournalRecord,journalText,snapshotBackup,inspectBackup} from "../journal-model.mjs";
const date="2026-12-09T00:00:00.000Z";
const record=(id="note-one")=>makeJournalRecord("miyako-bitterling",{fact:" 貝の中に卵を産む ",thought:"水辺も大切",question:"<script>文字だけ</script>"},{id,createdAt:date});
function storage(entries=[]){const map=new Map(entries),writes=[];return {map,writes,getItem:k=>map.get(k)??null,setItem:(k,v)=>{writes.push(k);map.set(k,v);}};}
test("structured inquiry records append only to their own key and explicit deletion is scoped",()=>{
 const s=storage([["inochi-no-chizu-v1","legacy untouched"],["inochi-course-v1","course untouched"]]);
 assert.deepEqual(readJournal(s).value,emptyJournal());
 const r=record();assert.equal(r.fact,"貝の中に卵を産む");assert.equal(r.speciesName,"ミヤコタナゴ");assert.match(r.catalogSource,/^https:/);
 assert.equal(appendJournal(s,r).ok,true);assert.equal(appendJournal(s,record("note-two")).ok,true);assert.equal(appendJournal(s,r).ok,false);assert.equal(readJournal(s).value.records.length,2);
 assert.equal(removeJournalRecord(s,"note-one").ok,true);assert.deepEqual(readJournal(s).value.records.map(r=>r.id),["note-two"]);assert.ok(s.writes.every(k=>k===JOURNAL_KEY));
 assert.equal(s.map.get("inochi-no-chizu-v1"),"legacy untouched");assert.equal(s.map.get("inochi-course-v1"),"course untouched");
 assert.match(journalText([r]),/資料から分かったこと/);
});
test("invalid and future journals are never overwritten; empty and oversized records rejected",()=>{
 for(const raw of ["broken",JSON.stringify({schemaVersion:2,records:[]}),JSON.stringify({schemaVersion:1,records:[{}]})]){
  const s=storage([[JOURNAL_KEY,raw]]);assert.equal(readJournal(s).ok,false);assert.equal(appendJournal(s,record()).ok,false);assert.equal(removeJournalRecord(s,"note-one").ok,false);assert.equal(s.map.get(JOURNAL_KEY),raw);assert.deepEqual(s.writes,[]);
 }
 const s=storage([[JOURNAL_KEY,JSON.stringify({schemaVersion:1,records:Array.from({length:MAX_RECORDS},(_,i)=>record("note-"+i))})]]);
 assert.equal(appendJournal(s,record()).ok,false);assert.deepEqual(s.writes,[]);
 for(const input of [{},{fact:" "},{fact:"a".repeat(MAX_FIELD+1)}])assert.throws(()=>makeJournalRecord("miyako-bitterling",input,{id:"note-x",createdAt:date}));
 assert.throws(()=>makeJournalRecord("invalid",{fact:"a"},{id:"note-x",createdAt:date}));
 assert.equal(appendJournal({getItem:()=>null,setItem:()=>{throw Error("quota");}},record()).ok,false);
});
test("backup snapshot preserves exact raw values, reads only seven known keys, excludes unrelated data",()=>{
 const raw=' { "discovered": ["miyako-bitterling"], "notes": {"x":"日本語"} } ';
 const s=storage([["inochi-no-chizu-v1",raw],["inochi-course-v1",'{"schemaVersion":2,"future":true}'],["inochi-gallery-v1","corrupted"],["unrelated","must not export"]]);
 const text=snapshotBackup(s,date),b=JSON.parse(text),report=inspectBackup(text);
 assert.equal(backupKeys.length,7);assert.equal(b.records.length,7);assert.equal(b.records.find(r=>r.key==="inochi-no-chizu-v1").raw,raw);assert.equal(b.records.find(r=>r.key==="inochi-gallery-v1").raw,"corrupted");
 assert.equal(report.stored,3);assert.equal(report.warnings,2);assert.ok(!text.includes("must not export"));assert.deepEqual(s.writes,[]);
 assert.throws(()=>snapshotBackup({getItem:()=>{throw Error("blocked");}},date));
 for(const mutate of [b=>b.schemaVersion=2,b=>b.records[0].key="unrelated",b=>b.records[0].raw={},b=>b.records[1].key=b.records[0].key,b=>b.records.pop()]){
  const bad=JSON.parse(text);mutate(bad);assert.throws(()=>inspectBackup(JSON.stringify(bad)));
 }
 assert.throws(()=>inspectBackup("x".repeat(8*1024*1024+1)));
});
test("routes and shell integration; backup has no restore write path",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 assert.match(read("app.mjs"),/renderJournal\(main,id,storage\)/);assert.match(read("app.mjs"),/renderBackup\(main,storage\)/);assert.match(read("sw.js"),/"\.\/journal-model\.mjs","\.\/journal\.mjs"/);
 const backup=read("journal.mjs").split("export function renderBackup")[1];assert.ok(!backup.includes("setItem("));assert.ok(backup.includes("復元機能は未提供"));
});
