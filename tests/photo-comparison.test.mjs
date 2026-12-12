import test from "node:test";
import assert from "node:assert/strict";
import {PHOTO_COMPARISON_KEY,PHOTO_COMPARISON_MAX_MEMO,publicComparisonPhotos,photoComparisonDataset,photoComparisonThemes,photoComparisonReference,photoPairIdentity,emptyPhotoComparison,validatePhotoComparison,photoPairMemo,updatePhotoSelection,updatePhotoMemo,serializePhotoComparison,parsePhotoComparison,mergePhotoComparison,readPhotoComparison,writePhotoComparison,writePhotoComparisonLocked} from "../photo-comparison-model.mjs";
import {escapePhotoComparisonText} from "../photo-comparison.mjs";

const clone=value=>JSON.parse(JSON.stringify(value));
const choose=(state,leftId,rightId)=>updatePhotoSelection(state,{leftId,rightId,leftZoom:1,rightZoom:1,linked:false});
function memoryStorage(initial={}){
 const values=new Map(Object.entries(initial)),reads=[],writes=[];
 return {values,reads,writes,getItem(key){reads.push(key);return values.has(key)?values.get(key):null;},setItem(key,value){writes.push([key,value]);values.set(key,value);}};
}

test("photo-pair identity follows two exact image hashes across swapping",()=>{
 const a=photoPairIdentity("amami-rabbit","japanese-ptarmigan"),b=photoPairIdentity("japanese-ptarmigan","amami-rabbit");
 assert.deepEqual(a,b);
 assert.deepEqual(JSON.parse(a.key),a.photos.map(p=>[p.id,p.zoom.sha256]));
 assert.throws(()=>photoPairIdentity("amami-rabbit","amami-rabbit"),/異なる/);
 assert.throws(()=>photoPairIdentity("unknown-photo","amami-rabbit"),/登録/);
 assert.ok(a.photos.every(p=>p.source.startsWith("https://")&&p.author&&p.license&&p.zoom.path.endsWith("-zoom.webp")));
});

test("notes remain with an unordered pair without leaking to another observation",()=>{
 const empty=emptyPhotoComparison(),first=updatePhotoMemo(empty,"毛と羽の記録");
 const swapped=choose(first,"japanese-ptarmigan","amami-rabbit");
 assert.equal(photoPairMemo(swapped),"毛と羽の記録");
 const next=choose(swapped,"giant-salamander","sharp-diving-beetle");
 assert.equal(photoPairMemo(next),"");
 const both=updatePhotoMemo(next,"水辺の体の記録");
 assert.equal(photoPairMemo(both,"amami-rabbit","japanese-ptarmigan"),"毛と羽の記録");
 assert.equal(photoPairMemo(both),"水辺の体の記録");
 assert.equal(first.pairs.length,1);assert.equal(empty.pairs.length,0);
 const removed=updatePhotoMemo(both,"");assert.equal(removed.pairs.length,1);assert.equal(both.pairs.length,2);
});

test("selection rejects inconsistent linked scales while retaining notes",()=>{
 const state=updatePhotoMemo(emptyPhotoComparison(),"既存の観察"),before=serializePhotoComparison(state);
 assert.throws(()=>updatePhotoSelection(state,{...state.selection,linked:true,leftZoom:4,rightZoom:1}),/連動/);
 assert.throws(()=>updatePhotoSelection(state,{...state.selection,leftZoom:3}),/倍率/);
 assert.throws(()=>updatePhotoSelection(state,{...state.selection,rightId:state.selection.leftId}),/異なる/);
 assert.equal(serializePhotoComparison(state),before);
 const valid=updatePhotoSelection(state,{...state.selection,linked:true,leftZoom:4,rightZoom:4});
 assert.equal(photoPairMemo(valid),"既存の観察");
});

test("export preserves photo credits and markup as plain text without image bytes",()=>{
 const note='<img src=x onerror="alert(1)"> & </textarea><script>文字</script>',state=updatePhotoMemo(emptyPhotoComparison(),note);
 const raw=serializePhotoComparison(state),restored=parsePhotoComparison(raw);
 assert.equal(photoPairMemo(restored),note);assert.ok(!raw.includes("data:image/"));
 assert.deepEqual(restored.pairs[0].photos,state.pairs[0].photos);
 assert.equal(escapePhotoComparisonText('<img title="x">\'&'),"&lt;img title=&quot;x&quot;&gt;&#39;&amp;");
 for(const p of restored.pairs[0].photos)assert.deepEqual(p,photoComparisonReference(p.id));
 assert.throws(()=>updatePhotoMemo(state,"x".repeat(PHOTO_COMPARISON_MAX_MEMO+1)),/文字/);
});

test("an older unused-photo subset survives catalog additions and can select the added photo",()=>{
 const state=updatePhotoMemo(emptyPhotoComparison(),"以前の写真セットで書いたメモ"),old=clone(state);
 const used=new Set([old.selection.leftId,old.selection.rightId]),added=old.dataset.find(p=>!used.has(p.id));
 old.dataset=old.dataset.filter(p=>p.id!==added.id);
 const raw=JSON.stringify(old),restored=parsePhotoComparison(raw);
 assert.equal(photoPairMemo(restored),"以前の写真セットで書いたメモ");
 assert.deepEqual(restored.dataset,photoComparisonDataset);
 assert.equal(old.dataset.length,photoComparisonDataset.length-1,"reading must not mutate the historic snapshot");
 const next=choose(restored,added.id,restored.selection.rightId),withNote=updatePhotoMemo(next,"追加写真でのメモ");
 assert.equal(parsePhotoComparison(serializePhotoComparison(withNote)).pairs.length,2);
 const missingUsed=clone(old);missingUsed.dataset=missingUsed.dataset.filter(p=>p.id!==missingUsed.selection.leftId);
 assert.throws(()=>validatePhotoComparison(missingUsed),/含まれていません/);
});

test("changed hashes, credits, unknown formats and duplicate inventory are rejected",()=>{
 const state=updatePhotoMemo(emptyPhotoComparison(),"正しいメモ");
 const edits=[
  x=>{x.format="other-app";},
  x=>{x.schemaVersion=2;},
  x=>{x.dataset[0].sha256="0".repeat(64);},
  x=>{x.dataset.push(clone(x.dataset[0]));},
  x=>{x.dataset.reverse();},
  x=>{x.pairs[0].photos[0].zoom.sha256="0".repeat(64);},
  x=>{x.pairs[0].photos[0].author="別の作者";},
  x=>{x.pairs[0].photos[0].licenseUrl="https://example.org/wrong-license";},
  x=>{x.pairs.push(clone(x.pairs[0]));},
  x=>{x.pairs[0].photos.reverse();}
 ];
 for(const edit of edits){const candidate=clone(state);edit(candidate);assert.throws(()=>parsePhotoComparison(JSON.stringify(candidate)));}
 const absentHash=clone(state);absentHash.dataset[absentHash.dataset.length-1]={id:"zz-unknown-photo",sha256:undefined};assert.throws(()=>validatePhotoComparison(absentHash));
 assert.throws(()=>parsePhotoComparison("{broken"),/JSON/);
 assert.throws(()=>parsePhotoComparison(" ".repeat(4*1024*1024+1)),/4MB/);
});

test("imports preserve conflicts and current selection, and invalid later records apply nothing",()=>{
 let current=updatePhotoMemo(emptyPhotoComparison(),"端末で追記したメモ");
 let incoming=updatePhotoMemo(emptyPhotoComparison(),"古いファイルのメモ");
 incoming=updatePhotoMemo(choose(incoming,"giant-salamander","sharp-diving-beetle"),"新しい組み合わせ");
 const before=clone(current),merged=mergePhotoComparison(current,incoming);
 assert.equal(merged.added,1);assert.equal(merged.conflicts,1);assert.equal(merged.unchanged,0);
 assert.deepEqual(merged.state.selection,current.selection);
 assert.equal(photoPairMemo(merged.state),"端末で追記したメモ");
 assert.equal(photoPairMemo(merged.state,"giant-salamander","sharp-diving-beetle"),"新しい組み合わせ");
 const repeat=mergePhotoComparison(merged.state,merged.state);assert.equal(repeat.added,0);assert.equal(repeat.unchanged,2);
 const bad=clone(incoming);bad.pairs[bad.pairs.length-1].photos[0].zoom.sha256="f".repeat(64);
 assert.throws(()=>mergePhotoComparison(current,bad));assert.deepEqual(current,before);
});

test("dedicated storage reads and writes leave all existing learning namespaces untouched",()=>{
 const prior={"inochi-no-chizu-v1":"original-one","inochi-gallery-v1":"original-two","inochi-expedition-v1":"original-three","inochi-danger-v1":"original-four","inochi-home-guide-v1":"original-five","inochi-course-v1":"original-six","inochi-inquiry-journal-v1":"original-seven"};
 const storage=memoryStorage(prior),loaded=readPhotoComparison(storage);
 assert.equal(loaded.ok,true);assert.equal(loaded.raw,null);assert.equal(storage.writes.length,0);
 const state=updatePhotoMemo(loaded.state,"比較だけのメモ"),saved=writePhotoComparison(storage,state,loaded.raw);
 assert.equal(saved.ok,true);assert.equal(photoPairMemo(readPhotoComparison(storage).state),"比較だけのメモ");
 assert.ok(storage.reads.every(key=>key===PHOTO_COMPARISON_KEY));assert.ok(storage.writes.every(([key])=>key===PHOTO_COMPARISON_KEY));
 for(const [key,value] of Object.entries(prior))assert.equal(storage.values.get(key),value);
});

test("corrupt and unavailable storage preserve exact original data for recovery",()=>{
 const original='{broken: "元の記録"',storage=memoryStorage({[PHOTO_COMPARISON_KEY]:original}),loaded=readPhotoComparison(storage);
 assert.equal(loaded.ok,false);assert.equal(loaded.writable,false);assert.equal(loaded.raw,original);
 const result=writePhotoComparison(storage,updatePhotoMemo(emptyPhotoComparison(),"新しい画面メモ"),original);
 assert.equal(result.ok,false);assert.equal(result.reason,"corrupt");assert.equal(storage.values.get(PHOTO_COMPARISON_KEY),original);assert.equal(storage.writes.length,0);
 assert.equal(readPhotoComparison(null).writable,false);
 const changed=clone(emptyPhotoComparison());changed.dataset[0].sha256="a".repeat(64);
 const outdated=memoryStorage({[PHOTO_COMPARISON_KEY]:JSON.stringify(changed)}),old=readPhotoComparison(outdated);
 assert.equal(old.ok,false);assert.equal(old.raw,JSON.stringify(changed));assert.equal(outdated.writes.length,0);
});

test("quota failures do not clear stored notes or mutate the proposed in-memory notes",()=>{
 const old=serializePhotoComparison(updatePhotoMemo(emptyPhotoComparison(),"保存済み")),storage=memoryStorage({[PHOTO_COMPARISON_KEY]:old});
 storage.setItem=()=>{throw Error("QuotaExceededError");};
 const next=updatePhotoMemo(parsePhotoComparison(old),"画面に残す新しい入力"),result=writePhotoComparison(storage,next,old);
 assert.equal(result.ok,false);assert.equal(result.reason,"unavailable");assert.equal(storage.values.get(PHOTO_COMPARISON_KEY),old);assert.equal(photoPairMemo(next),"画面に残す新しい入力");
});

test("two queued tab writers hold the exclusive lease and reject the stale second snapshot",async()=>{
 const storage=memoryStorage({"inochi-no-chizu-v1":"preserve"});
 let release,tail=new Promise(resolve=>{release=resolve;}),inside=false;
 const ordinaryGet=storage.getItem.bind(storage),ordinarySet=storage.setItem.bind(storage);
 storage.getItem=key=>{assert.equal(inside,true,"storage comparison must be inside the lease");return ordinaryGet(key);};
 storage.setItem=(key,value)=>{assert.equal(inside,true,"storage write must be inside the lease");ordinarySet(key,value);};
 const locks={request(name,fn){assert.equal(name,PHOTO_COMPARISON_KEY);const job=tail.then(async()=>{assert.equal(inside,false);inside=true;try{return await fn();}finally{inside=false;}});tail=job.then(()=>undefined);return job;}};
 const first=writePhotoComparisonLocked(storage,updatePhotoMemo(emptyPhotoComparison(),"先のタブ"),null,locks);
 const second=writePhotoComparisonLocked(storage,updatePhotoMemo(emptyPhotoComparison(),"後のタブ"),null,locks);
 await Promise.resolve();assert.equal(storage.writes.length,0,"waiting for a lock must not write early");
 release();const [a,b]=await Promise.all([first,second]);
 assert.equal(a.ok,true);assert.equal(b.ok,false);assert.equal(b.reason,"changed");
 assert.equal(storage.writes.length,1);assert.equal(photoPairMemo(parsePhotoComparison(storage.values.get(PHOTO_COMPARISON_KEY))),"先のタブ");assert.equal(storage.values.get("inochi-no-chizu-v1"),"preserve");
});

test("missing or rejected Web Locks never falls back to an uncoordinated write",async()=>{
 const storage=memoryStorage(),state=updatePhotoMemo(emptyPhotoComparison(),"書き出して保持するメモ");
 const unavailable=await writePhotoComparisonLocked(storage,state,null,null);
 const denied=await writePhotoComparisonLocked(storage,state,null,{request(){throw Error("lock unavailable");}});
 assert.equal(unavailable.reason,"locking-unavailable");assert.equal(denied.reason,"locking-unavailable");assert.equal(storage.writes.length,0);
 assert.equal(photoPairMemo(state),"書き出して保持するメモ");
});

test("each curated theme resolves to credited existing photographs with distinct subjects",()=>{
 for(const theme of photoComparisonThemes){const pair=photoPairIdentity(theme.leftId,theme.rightId);for(const photo of pair.photos){assert.ok(publicComparisonPhotos.some(p=>p.id===photo.id));assert.ok(photo.card.bytes>0&&photo.zoom.bytes>0);assert.match(photo.zoom.sha256,/^[a-f0-9]{64}$/);}}
});
