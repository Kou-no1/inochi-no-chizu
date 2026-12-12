import {PHOTO_COMPARISON_KEY,PHOTO_COMPARISON_FORMAT,PHOTO_COMPARISON_MAX_BYTES,PHOTO_COMPARISON_MAX_MEMO,PHOTO_COMPARISON_MAX_PAIRS,parsePhotoComparison} from "./photo-comparison-model.mjs";
import {species} from "./data.mjs";
export const JOURNAL_KEY="inochi-inquiry-journal-v1";
export const MAX_RECORDS=200;
export const MAX_FIELD=1000;
export const BACKUP_LIMIT=8*1024*1024;
export const backupKeys=Object.freeze([
 ["inochi-no-chizu-v1","発見図鑑・従来の研究ノート・表示設定"],
 ["inochi-gallery-v1","写真ギャラリーの記録"],
 ["inochi-expedition-v1","探検・保全ミッションの記録"],
 ["inochi-danger-v1","危険生物の安全ミッション"],
 ["inochi-home-guide-v1","学年の選択"],
 ["inochi-course-v1","学習コースの確認記録"],
 [JOURNAL_KEY,"探究手帳"]
].map(Object.freeze));
const idPattern=/^[a-z0-9][a-z0-9-]{0,100}$/;
const dateOK=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x));
const str=(x,n)=>typeof x==="string"&&x.length<=n;
const cleanFields=x=>Object.fromEntries(["fact","thought","question"].map(k=>[k,typeof x?.[k]==="string"?x[k].trim():""]));
const fieldsOK=x=>["fact","thought","question"].every(k=>str(x?.[k],MAX_FIELD))&&["fact","thought","question"].some(k=>x[k].trim().length>0);
const httpsText=x=>{try{const u=new URL(x);return str(x,2000)&&u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
export const emptyJournal=()=>({schemaVersion:1,records:[]});
export function validateJournal(raw){
 if(!raw||raw.schemaVersion!==1||!Array.isArray(raw.records)||raw.records.length>MAX_RECORDS)throw Error("unsupported journal schema or size");
 const seen=new Set();
 for(const r of raw.records){
  if(!r||typeof r.id!=="string"||!idPattern.test(r.id)||seen.has(r.id)||typeof r.speciesId!=="string"||!idPattern.test(r.speciesId)||!str(r.speciesName,160)||!r.speciesName.trim()||!dateOK(r.createdAt)||!httpsText(r.catalogSource)||!fieldsOK(r))throw Error("invalid journal record");
  seen.add(r.id);
 }
 return raw;
}
export function readJournal(storage){
 try{const raw=storage.getItem(JOURNAL_KEY);return {ok:true,value:raw==null?emptyJournal():validateJournal(JSON.parse(raw))};}
 catch{return {ok:false,value:null,error:"探究手帳を読み込めません。元の保存データは変更していません。バックアップで確認してください。"};}
}
export function makeJournalRecord(speciesId,input,{id,createdAt}){
 const e=species.find(s=>s.id===speciesId),fields=cleanFields(input);
 if(!e||!fieldsOK(fields)||!idPattern.test(id||"")||!dateOK(createdAt))throw Error("invalid record");
 return {id,speciesId:e.id,speciesName:e.name,createdAt,catalogSource:e.source,...fields};
}
export function appendJournal(storage,record){
 const prior=readJournal(storage);
 if(!prior.ok)return prior;
 if(prior.value.records.length>=MAX_RECORDS)return {ok:false,error:"記録の上限です。先にバックアップして、不要な探究手帳の記録を整理してください。"};
 try{
  const next={...prior.value,records:[...prior.value.records,record]};
  validateJournal(next);storage.setItem(JOURNAL_KEY,JSON.stringify(next));return {ok:true,value:next};
 }catch{return {ok:false,error:"保存できませんでした。入力は残しています。空き容量やブラウザーの設定を確認してください。"};}
}
export function removeJournalRecord(storage,id){
 const prior=readJournal(storage);if(!prior.ok)return prior;
 if(!prior.value.records.some(r=>r.id===id))return {ok:false,error:"対象の記録が見つかりません。"};
 try{const next={...prior.value,records:prior.value.records.filter(r=>r.id!==id)};validateJournal(next);storage.setItem(JOURNAL_KEY,JSON.stringify(next));return {ok:true,value:next};}
 catch{return {ok:false,error:"削除できませんでした。保存データを再確認してください。"};}
}
export function journalText(records){
 return ["いのちの地図｜探究手帳","自分で記入した観察・考察の記録（内容の正確性は未判定）",...records.map(r=>[r.speciesName,r.createdAt,"参照した図鑑の資料："+r.catalogSource,"資料から分かったこと："+r.fact,"自分の考え："+r.thought,"次に調べたいこと："+r.question].join("\n"))].join("\n\n");
}
export function snapshotBackup(storage,createdAt){
 if(!dateOK(createdAt))throw Error("invalid backup date");
 const records=backupKeys.map(([key])=>{
  const raw=storage.getItem(key);
  if(raw!==null&&raw!==undefined&&typeof raw!=="string")throw Error("invalid storage value");
  return {key,raw:raw??null};
 });
 const backup={format:"inochi-learning-backup",schemaVersion:1,createdAt,records};
 const text=JSON.stringify(backup,null,2);
 if(new TextEncoder().encode(text).length>BACKUP_LIMIT)throw Error("backup exceeds limit");
 return text;
}
export function inspectBackup(text){
 if(typeof text!=="string"||new TextEncoder().encode(text).length>BACKUP_LIMIT)throw Error("backup too large");
 const b=JSON.parse(text);
 if(b?.format!=="inochi-learning-backup"||b.schemaVersion!==1||!dateOK(b.createdAt)||!Array.isArray(b.records)||b.records.length!==backupKeys.length)throw Error("unsupported backup format");
 const keys=new Set(backupKeys.map(([key])=>key)),seen=new Set(),rows=[];
 for(const r of b.records){
  if(!r||!keys.has(r.key)||seen.has(r.key)||(r.raw!==null&&typeof r.raw!=="string"))throw Error("invalid backup record");
  seen.add(r.key);
  let state="未保存";
  if(r.raw!==null){
   try{const v=JSON.parse(r.raw);state=v&&typeof v==="object"&&!Array.isArray(v)?"JSON形式を確認":"形式要確認";if(r.key===JOURNAL_KEY){validateJournal(v);}if(["inochi-home-guide-v1","inochi-course-v1"].includes(r.key)&&v?.schemaVersion!==1)state="版の確認が必要";}
   catch{state="形式要確認";}
  }
  rows.push({key:r.key,label:backupKeys.find(([k])=>k===r.key)[1],state,bytes:r.raw===null?0:new TextEncoder().encode(r.raw).length});
 }
 return {createdAt:b.createdAt,rows,stored:rows.filter(r=>r.state!=="未保存").length,warnings:rows.filter(r=>["形式要確認","版の確認が必要"].includes(r.state)).length};
}

/** Phase103a: read-only archive; an old photograph is never silently rebound to a new one. */
export const extendedBackupKeys=Object.freeze([...backupKeys,Object.freeze([PHOTO_COMPARISON_KEY,"写真比較研究室のメモ"])]);
const ownKeys=(value,keys)=>value!==null&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const archiveHash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const archiveId=x=>typeof x==="string"&&idPattern.test(x);
const nonempty=(x,n=2000)=>str(x,n)&&x.trim().length>0;
const utf8Length=x=>new TextEncoder().encode(x).length;
const requireArchive=(condition)=>{if(!condition)throw Error("invalid comparison archive");};
function archivedVariant(v,id,kind){
 return ownKeys(v,["path","sha256","width","height","bytes"])&&v.path==="./assets/photos/"+id+"-"+kind+".webp"&&archiveHash(v.sha256)&&[v.width,v.height,v.bytes].every(n=>Number.isSafeInteger(n)&&n>0);
}
function archivedReference(p,dataset){
 return ownKeys(p,["id","name","subject","kind","author","license","licenseUrl","source","changes","card","zoom"])&&archiveId(p.id)&&[p.name,p.subject,p.kind,p.author,p.license,p.changes].every(x=>nonempty(x))&&httpsText(p.source)&&httpsText(p.licenseUrl)&&archivedVariant(p.card,p.id,"card")&&archivedVariant(p.zoom,p.id,"zoom")&&dataset.get(p.id)===p.zoom.sha256;
}
// This validates the internal structure only. Imported names, metadata and notes
// are untrusted historical claims, never verified current catalog information.
function historicalComparison(raw){
 requireArchive(typeof raw==="string"&&utf8Length(raw)<=PHOTO_COMPARISON_MAX_BYTES);
 const v=JSON.parse(raw);
 requireArchive(ownKeys(v,["format","schemaVersion","dataset","selection","pairs"])&&v.format===PHOTO_COMPARISON_FORMAT&&v.schemaVersion===1&&Array.isArray(v.dataset)&&v.dataset.length>0&&v.dataset.length<=10000);
 const dataset=new Map();let previous="";
 for(const e of v.dataset){
  requireArchive(ownKeys(e,["id","sha256"])&&archiveId(e.id)&&e.id>previous&&archiveHash(e.sha256));
  previous=e.id;dataset.set(e.id,e.sha256);
 }
 const s=v.selection;
 requireArchive(ownKeys(s,["leftId","rightId","leftZoom","rightZoom","linked"])&&dataset.has(s.leftId)&&dataset.has(s.rightId)&&s.leftId!==s.rightId&&[1,2,4].includes(s.leftZoom)&&[1,2,4].includes(s.rightZoom)&&typeof s.linked==="boolean"&&(!s.linked||s.leftZoom===s.rightZoom));
 requireArchive(Array.isArray(v.pairs)&&v.pairs.length<=PHOTO_COMPARISON_MAX_PAIRS);
 const seen=new Set();
 for(const p of v.pairs){
  requireArchive(ownKeys(p,["key","photos","memo"])&&Array.isArray(p.photos)&&p.photos.length===2&&p.photos.every(ref=>archivedReference(ref,dataset))&&p.photos[0].id<p.photos[1].id);
  const key=JSON.stringify(p.photos.map(ref=>[ref.id,ref.zoom.sha256]));
  requireArchive(p.key===key&&!seen.has(key)&&typeof p.memo==="string"&&p.memo.length>0&&p.memo.length<=PHOTO_COMPARISON_MAX_MEMO);
  seen.add(key);
 }
 return v;
}
const previewNotes=pairs=>pairs.map(p=>({names:p.photos.map(ref=>ref.name),memo:p.memo}));
export function inspectComparisonArchive(raw){
 if(raw===null)return {status:"empty",notes:[]};
 try{
  const v=parsePhotoComparison(raw);
  return {status:"current",notes:previewNotes(v.pairs)};
 }catch{
  try{return {status:"historical",notes:previewNotes(historicalComparison(raw).pairs)};}
  catch{return {status:"unreadable",notes:[]};}
 }
}
function extendedEnvelope(text){
 if(typeof text!=="string"||utf8Length(text)>BACKUP_LIMIT)throw Error("backup too large");
 const b=JSON.parse(text);
 if(!ownKeys(b,["format","schemaVersion","createdAt","records"])||b.format!=="inochi-learning-backup"||b.schemaVersion!==2||!dateOK(b.createdAt)||!Array.isArray(b.records)||b.records.length!==extendedBackupKeys.length)throw Error("unsupported extended backup format");
 const known=new Set(extendedBackupKeys.map(([key])=>key)),seen=new Set();
 for(const r of b.records){
  if(!ownKeys(r,["key","raw"])||!known.has(r.key)||seen.has(r.key)||(r.raw!==null&&typeof r.raw!=="string"))throw Error("invalid extended backup record");
  seen.add(r.key);
 }
 return b;
}
export function snapshotBackupWithComparison(storage,createdAt){
 const b=JSON.parse(snapshotBackup(storage,createdAt));
 const raw=storage.getItem(PHOTO_COMPARISON_KEY);
 if(raw!==null&&raw!==undefined&&typeof raw!=="string")throw Error("invalid storage value");
 b.schemaVersion=2;b.records.push({key:PHOTO_COMPARISON_KEY,raw:raw??null});
 const result=JSON.stringify(b,null,2);
 if(utf8Length(result)>BACKUP_LIMIT)throw Error("backup exceeds limit");
 return result;
}
export function inspectExtendedBackup(text){
 if(typeof text!=="string"||utf8Length(text)>BACKUP_LIMIT)throw Error("backup too large");
 const header=JSON.parse(text);
 if(header?.schemaVersion===1)return {...inspectBackup(text),schemaVersion:1,comparison:{status:"not-included",notes:[]}};
 const b=extendedEnvelope(text),record=b.records.find(r=>r.key===PHOTO_COMPARISON_KEY);
 const legacy=inspectBackup(JSON.stringify({...b,schemaVersion:1,records:b.records.filter(r=>r.key!==PHOTO_COMPARISON_KEY)}));
 const comparison=inspectComparisonArchive(record.raw);
 const states={empty:"未保存",current:"現行写真と照合済み",historical:"旧写真・資料の記録（照合未完了）",unreadable:"形式要確認"};
 return {schemaVersion:2,createdAt:legacy.createdAt,rows:[...legacy.rows,{key:PHOTO_COMPARISON_KEY,label:"写真比較研究室のメモ",state:states[comparison.status],bytes:record.raw===null?0:utf8Length(record.raw)}],stored:legacy.stored+(record.raw===null?0:1),warnings:legacy.warnings+(["historical","unreadable"].includes(comparison.status)?1:0),comparison};
}
// Exact raw extraction only. Never calls a storage setter or repairs input.
export function extractComparisonBackup(text){
 const b=extendedEnvelope(text);
 return b.records.find(r=>r.key===PHOTO_COMPARISON_KEY).raw;
}
