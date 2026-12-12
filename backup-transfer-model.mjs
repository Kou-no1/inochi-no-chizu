// V2 backup and read-only migration planning. No storage writes.
import {backupKeys,BACKUP_LIMIT,JOURNAL_KEY,validateJournal} from "./journal-model.mjs";
import {PHOTO_COMPARISON_KEY,parsePhotoComparison} from "./photo-comparison-model.mjs";
import {species} from "./data.mjs";
import {dangerEntries,safetyMissions} from "./danger-data.mjs";
import {observationQuestions} from "./observation-data.mjs";
import {conservationMissions,silhouetteQuestions} from "./expedition-data.mjs";
import {grades} from "./home-guide.mjs";
import {courses} from "./course-model.mjs";
import {hasPhoto} from "./media.mjs";
export const transferKeys=Object.freeze([...backupKeys,[PHOTO_COMPARISON_KEY,"写真比較のメモ・表示設定"]].map(r=>Object.freeze([...r])));
export const TRANSFER_LIMIT=BACKUP_LIMIT;
const keys=transferKeys.map(r=>r[0]),legacy=backupKeys.map(r=>r[0]),known=new Set(keys);
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const exact=(x,fields)=>obj(x)&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k));
const check=(v,msg)=>{if(!v)throw Error(msg)};
const bytes=x=>new TextEncoder().encode(x).length;
const timeOK=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const idSet=rows=>new Set(rows.map(x=>x.id));
const speciesIds=idSet(species),photoIds=idSet([...species,...dangerEntries].filter(hasPhoto));
const qIds=idSet(observationQuestions),mIds=idSet(conservationMissions),sIds=idSet(silhouetteQuestions),dIds=idSet(safetyMissions);
const ids=(x,allowed)=>Array.isArray(x)&&new Set(x).size===x.length&&x.every(v=>typeof v==="string"&&allowed.has(v));
export function recordStatus(key,raw){
 if(!known.has(key))throw Error("unknown record key");
 if(raw===null)return "absent";
 if(typeof raw!=="string")return "invalid";
 try{
  const v=JSON.parse(raw);let ok=false;
  switch(key){
   case "inochi-no-chizu-v1":ok=exact(v,["discovered","notes","level","contrast"])&&ids(v.discovered,speciesIds)&&obj(v.notes)&&Object.entries(v.notes).every(([k,x])=>speciesIds.has(k)&&typeof x==="string")&&["easy","standard"].includes(v.level)&&typeof v.contrast==="boolean";break;
   case "inochi-gallery-v1":ok=exact(v,["favorites","completed"])&&ids(v.favorites,photoIds)&&ids(v.completed,qIds);break;
   case "inochi-expedition-v1":ok=exact(v,["missions","silhouettes"])&&ids(v.missions,mIds)&&ids(v.silhouettes,sIds);break;
   case "inochi-danger-v1":ok=exact(v,["passed"])&&ids(v.passed,dIds);break;
   case "inochi-home-guide-v1":ok=exact(v,["schemaVersion","grade"])&&v.schemaVersion===1&&(v.grade===""||grades.some(g=>g.id===v.grade));break;
   case "inochi-course-v1":ok=exact(v,["schemaVersion","completed"])&&v.schemaVersion===1&&obj(v.completed)&&Object.entries(v.completed).every(([g,a])=>Object.hasOwn(courses,g)&&ids(a,idSet(courses[g].steps)));break;
   case JOURNAL_KEY:validateJournal(v);ok=exact(v,["schemaVersion","records"])&&v.records.every(r=>exact(r,["id","speciesId","speciesName","createdAt","catalogSource","fact","thought","question"]));break;
   case PHOTO_COMPARISON_KEY:parsePhotoComparison(raw);ok=true;break;
  }
  return ok?"valid":"invalid";
 }catch{return "invalid";}
}
function encode(doc){const text=JSON.stringify(doc,null,2);check(bytes(text)<=TRANSFER_LIMIT,"バックアップが8MBを超えています。");return text;}
export function snapshotTransfer(storage,createdAt){
 check(timeOK(createdAt)&&storage&&typeof storage.getItem==="function","日時または保存領域を確認してください。");
 const records=keys.map(key=>{const raw=storage.getItem(key);check(raw===null||typeof raw==="string","保存形式が不正です。");return {key,raw};});
 return encode({format:"inochi-learning-backup",schemaVersion:2,createdAt,records});
}
export function parseTransfer(text){
 check(typeof text==="string"&&bytes(text)<=TRANSFER_LIMIT,"バックアップ容量を確認してください。");
 const doc=JSON.parse(text);
 check(exact(doc,["format","schemaVersion","createdAt","records"])&&doc.format==="inochi-learning-backup"&&[1,2].includes(doc.schemaVersion)&&timeOK(doc.createdAt)&&Array.isArray(doc.records),"対応するバックアップ形式ではありません。");
 const expected=doc.schemaVersion===1?legacy:keys,seen=new Set();
 check(doc.records.length===expected.length,"バックアップの項目数が一致しません。");
 for(const r of doc.records){check(exact(r,["key","raw"])&&expected.includes(r.key)&&!seen.has(r.key)&&(r.raw===null||typeof r.raw==="string"),"バックアップ項目が不正または重複しています。");seen.add(r.key);}
 return doc;
}
export function inspectTransfer(text){
 const doc=parseTransfer(text),m=new Map(doc.records.map(r=>[r.key,r.raw]));
 return {schemaVersion:doc.schemaVersion,createdAt:doc.createdAt,rows:transferKeys.map(([key,label])=>({key,label,status:m.has(key)?recordStatus(key,m.get(key)):"not-in-format",bytes:typeof m.get(key)==="string"?bytes(m.get(key)):0}))};
}
// Empty valid slots only. Existing bytes always win; no deletions or per-record
// merging. Both original inputs remain separately available for conflicts.
export function planTransfer(currentText,incomingText,createdAt){
 const current=parseTransfer(currentText),incoming=parseTransfer(incomingText);
 check(current.schemaVersion===2&&timeOK(createdAt),"移行先の確認データが不正です。");
 const a=new Map(current.records.map(r=>[r.key,r.raw])),b=new Map(incoming.records.map(r=>[r.key,r.raw])),rows=[],records=[];
 for(const [key,label] of transferKeys){
  const dest=a.get(key),has=b.has(key),src=has?b.get(key):null;
  const destinationStatus=recordStatus(key,dest),sourceStatus=has?recordStatus(key,src):"not-in-format";
  let action="keep-destination",raw=dest;
  if(!has)action="source-not-in-format";
  else if(src===null)action="source-empty";
  else if(sourceStatus!=="valid")action="source-review";
  else if(dest===null){action="add-to-candidate";raw=src;}
  else if(dest===src)action="identical";
  else if(destinationStatus!=="valid")action="destination-review";
  else action="conflict-keep-destination";
  rows.push({key,label,action,destinationStatus,sourceStatus,destinationBytes:dest===null?0:bytes(dest),sourceBytes:src===null?0:bytes(src)});
  records.push({key,raw});
 }
 return {sourceVersion:incoming.schemaVersion,rows,additions:rows.filter(r=>r.action==="add-to-candidate").length,conflicts:rows.filter(r=>r.action==="conflict-keep-destination").length,review:rows.filter(r=>r.action==="source-review"||r.action==="destination-review").length,candidateText:encode({format:"inochi-learning-backup",schemaVersion:2,createdAt,records}),sourceText:incomingText,destinationText:currentText,restored:false};
}
export function destinationMatches(storage,preview){
 const original=parseTransfer(preview.destinationText);
 return original.schemaVersion===2&&original.records.every(r=>storage.getItem(r.key)===r.raw);
}
