import {species} from "./data.mjs";
import {dangerEntries} from "./danger-data.mjs";
import {localMedia} from "./local-media.mjs";

export const PHOTO_COMPARISON_KEY="inochi-photo-comparison-v1";
export const PHOTO_COMPARISON_FORMAT="inochi-photo-comparison";
export const PHOTO_COMPARISON_MAX_MEMO=2000;
export const PHOTO_COMPARISON_MAX_PAIRS=200;
export const PHOTO_COMPARISON_MAX_BYTES=4*1024*1024;
const hashPattern=/^[a-f0-9]{64}$/;
const copy=value=>JSON.parse(JSON.stringify(value));
const require=(value,message)=>{if(!value)throw Error(message);};
const compareId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
const text=value=>typeof value==="string"&&value.trim().length>0;
const https=value=>{try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
const objectKeys=(value,keys)=>value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).sort().join("|")===keys.slice().sort().join("|");
function equalValue(a,b){
 if(a===null||b===null||typeof a!=="object"||typeof b!=="object")return a===b;
 if(Array.isArray(a)!==Array.isArray(b))return false;
 const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();
 return ak.length===bk.length&&ak.every((k,i)=>k===bk[i]&&equalValue(a[k],b[k]));
}
function variant(value,id,kind){
 require(value&&value.path===`./assets/photos/${id}-${kind}.webp`&&hashPattern.test(value.sha256)&&[value.width,value.height,value.bytes].every(x=>Number.isInteger(x)&&x>0),"写真の登録情報を確認できません。");
 return {path:value.path,sha256:value.sha256,width:value.width,height:value.height,bytes:value.bytes};
}
const entries=[...species,...dangerEntries];
export const publicComparisonPhotos=Object.freeze(entries.filter(e=>localMedia[e.id]?.status==="licensed-reference"&&localMedia[e.id].local===true).map(e=>{
 const m=localMedia[e.id];
 require([m.author,m.license,m.changes,m.kind].every(text)&&https(m.source)&&https(m.licenseUrl),"写真の出典情報を確認できません。");
 return Object.freeze({id:e.id,name:e.name,scientific:e.scientific||"",group:e.kind?({animal:"危険動物",plant:"危険植物",fungus:"毒キノコ"})[e.kind]:e.group,subject:m.subject||e.name,kind:m.kind,author:m.author,license:m.license,licenseUrl:m.licenseUrl,source:m.source,changes:m.changes,card:Object.freeze(variant(m.variants?.card,e.id,"card")),zoom:Object.freeze(variant(m.variants?.zoom,e.id,"zoom"))});
}).sort(compareId));
const photosById=new Map(publicComparisonPhotos.map(p=>[p.id,p]));
export const photoComparisonDataset=Object.freeze(publicComparisonPhotos.map(p=>Object.freeze({id:p.id,sha256:p.zoom.sha256})));
export const photoComparisonThemes=Object.freeze([
 {id:"fur-feather",title:"毛と羽",leftId:"amami-rabbit",rightId:"japanese-ptarmigan",question:"写真で見える毛や羽の向き、重なり方を比べよう。",limit:"写真に写っていない部分は、見たつもりにせず「分からない」と記録しよう。"},
 {id:"eyes-face",title:"眼と顔",leftId:"amami-rabbit",rightId:"giant-salamander",question:"眼の位置や顔の輪郭を、見える範囲で比べよう。",limit:"撮影方向や倍率は異なります。眼の実際の大きさや視力を比べる写真ではありません。"},
 {id:"water-body",title:"水辺の体",leftId:"giant-salamander",rightId:"sharp-diving-beetle",question:"体の輪郭や表面を見比べ、見つけた形を言葉にしよう。",limit:"写真の見た目だけで、皮膚や体表の硬さ、触り心地、動きを決めないでください。"},
 {id:"leg-shape",title:"脚の形",leftId:"japanese-ptarmigan",rightId:"sharp-diving-beetle",question:"写真のどこに脚が見えるかな。見える部分と隠れた部分を分けて観察しよう。",limit:"隠れた脚や関節の数・形は判断できません。異なる生き物の脚を同じ構造として扱わないでください。"}
].map(Object.freeze));

export function comparisonPhoto(id){return photosById.get(id)||null;}
export function photoComparisonReference(id){
 const p=comparisonPhoto(id);require(p,"登録されていない写真です。");
 return {id:p.id,name:p.name,subject:p.subject,kind:p.kind,author:p.author,license:p.license,licenseUrl:p.licenseUrl,source:p.source,changes:p.changes,card:copy(p.card),zoom:copy(p.zoom)};
}
export function photoPairIdentity(leftId,rightId){
 require(leftId!==rightId,"異なる2つの生き物を選んでください。");
 const photos=[photoComparisonReference(leftId),photoComparisonReference(rightId)].sort(compareId);
 return {key:JSON.stringify(photos.map(p=>[p.id,p.zoom.sha256])),photos};
}
export function emptyPhotoComparison(){
 const t=photoComparisonThemes[0];
 return {format:PHOTO_COMPARISON_FORMAT,schemaVersion:1,dataset:copy(photoComparisonDataset),selection:{leftId:t.leftId,rightId:t.rightId,leftZoom:1,rightZoom:1,linked:false},pairs:[]};
}
function validateSelection(selection){
 require(objectKeys(selection,["leftId","rightId","leftZoom","rightZoom","linked"]),"画像の選択情報が不正です。");
 photoPairIdentity(selection.leftId,selection.rightId);
 require([1,2,4].includes(selection.leftZoom)&&[1,2,4].includes(selection.rightZoom)&&typeof selection.linked==="boolean","表示倍率が不正です。");
 require(!selection.linked||selection.leftZoom===selection.rightZoom,"連動する表示倍率が一致しません。");
}
export function validatePhotoComparison(snapshot){
 require(objectKeys(snapshot,["format","schemaVersion","dataset","selection","pairs"])&&snapshot.format===PHOTO_COMPARISON_FORMAT&&snapshot.schemaVersion===1,"この比較研究室のメモJSONではありません。");
 require(Array.isArray(snapshot.dataset)&&snapshot.dataset.length>0&&snapshot.dataset.length<=photoComparisonDataset.length,"写真セットの版が一致しません。");
 const datasetIds=new Set();let priorId="";
 for(const entry of snapshot.dataset){
  require(objectKeys(entry,["id","sha256"])&&typeof entry.id==="string"&&entry.id>priorId&&!datasetIds.has(entry.id)&&hashPattern.test(entry.sha256)&&photosById.has(entry.id)&&comparisonPhoto(entry.id).zoom.sha256===entry.sha256,"写真セットの識別情報またはハッシュが一致しません。");
  datasetIds.add(entry.id);priorId=entry.id;
 }
 validateSelection(snapshot.selection);
 require(datasetIds.has(snapshot.selection.leftId)&&datasetIds.has(snapshot.selection.rightId),"選択中の写真がメモの写真セットに含まれていません。");
 require(Array.isArray(snapshot.pairs)&&snapshot.pairs.length<=PHOTO_COMPARISON_MAX_PAIRS,"メモの件数が上限を超えています。");
 const seen=new Set();
 for(const pair of snapshot.pairs){
  require(objectKeys(pair,["key","photos","memo"])&&Array.isArray(pair.photos)&&pair.photos.length===2,"メモの組み合わせ情報が不正です。");
  const expected=photoPairIdentity(pair.photos[0]?.id,pair.photos[1]?.id);
  require(expected.photos.every(p=>datasetIds.has(p.id)),"メモの写真が写真セットに含まれていません。");
  require(pair.key===expected.key&&!seen.has(pair.key)&&equalValue(pair.photos,expected.photos),"写真の識別情報・出典・画像ハッシュが一致しないか、組み合わせが重複しています。");
  require(typeof pair.memo==="string"&&pair.memo.length>0&&pair.memo.length<=PHOTO_COMPARISON_MAX_MEMO,"メモの長さが不正です。");
  seen.add(pair.key);
 }
 // An older unchanged subset remains usable after unrelated photographs are added.
 // The original stored bytes are untouched by reads; only a later explicit edit saves this normalization.
 return {...copy(snapshot),dataset:copy(photoComparisonDataset)};
}
export function photoPairMemo(snapshot,leftId=snapshot.selection.leftId,rightId=snapshot.selection.rightId){
 const {key}=photoPairIdentity(leftId,rightId);
 return snapshot.pairs.find(p=>p.key===key)?.memo||"";
}
export function updatePhotoSelection(snapshot,selection){
 const next=validatePhotoComparison(snapshot);validateSelection(selection);next.selection=copy(selection);return next;
}
export function updatePhotoMemo(snapshot,memo){
 require(typeof memo==="string"&&memo.length<=PHOTO_COMPARISON_MAX_MEMO,`メモは${PHOTO_COMPARISON_MAX_MEMO}文字までです。`);
 const next=validatePhotoComparison(snapshot),identity=photoPairIdentity(next.selection.leftId,next.selection.rightId),index=next.pairs.findIndex(p=>p.key===identity.key);
 if(!memo){if(index>=0)next.pairs.splice(index,1);return next;}
 if(index<0){require(next.pairs.length<PHOTO_COMPARISON_MAX_PAIRS,`メモは${PHOTO_COMPARISON_MAX_PAIRS}組までです。保存済みのメモをJSONで書き出して整理してください。`);next.pairs.push({...identity,memo});}
 else next.pairs[index]={...identity,memo};
 next.pairs.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);return next;
}
export function serializePhotoComparison(snapshot){
 const value=validatePhotoComparison(snapshot),encoded=JSON.stringify(value,null,2);
 require(new TextEncoder().encode(encoded).length<=PHOTO_COMPARISON_MAX_BYTES,"メモJSONが4MBを超えています。");return encoded;
}
export function parsePhotoComparison(text){
 require(typeof text==="string"&&new TextEncoder().encode(text).length<=PHOTO_COMPARISON_MAX_BYTES,"4MB以下のメモJSONを選んでください。");
 let parsed;try{parsed=JSON.parse(text);}catch{throw Error("JSONの形式を確認してください。");}
 return validatePhotoComparison(parsed);
}
export function mergePhotoComparison(current,incoming){
 const next=validatePhotoComparison(current),incomingValue=validatePhotoComparison(incoming),byKey=new Map(next.pairs.map(p=>[p.key,p]));
 let added=0,conflicts=0,unchanged=0;
 for(const pair of incomingValue.pairs){
  if(byKey.has(pair.key)){if(byKey.get(pair.key).memo===pair.memo)unchanged++;else conflicts++;}
  else{byKey.set(pair.key,pair);added++;}
 }
 require(byKey.size<=PHOTO_COMPARISON_MAX_PAIRS,`読み込み後のメモが${PHOTO_COMPARISON_MAX_PAIRS}組を超えるため、変更しませんでした。`);
 next.pairs=[...byKey.values()].sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
 return {state:next,added,conflicts,unchanged};
}
export function readPhotoComparison(storage){
 let raw=null;
 try{
  require(storage&&typeof storage.getItem==="function"&&typeof storage.setItem==="function","storage unavailable");
  raw=storage.getItem(PHOTO_COMPARISON_KEY);
  const state=raw===null?emptyPhotoComparison():parsePhotoComparison(raw);
  return {ok:true,writable:true,state,raw};
 }catch{return {ok:false,writable:false,state:emptyPhotoComparison(),raw,error:"この端末のメモを読み込めません。元データは変更していません。この画面のメモはJSONで保存してください。"};}
}
export function writePhotoComparison(storage,snapshot,expectedRaw){
 let encoded;
 try{encoded=serializePhotoComparison(snapshot);}catch(error){return {ok:false,reason:"invalid",error:error.message};}
 try{
  const actual=storage.getItem(PHOTO_COMPARISON_KEY);
  if(actual!==expectedRaw)return {ok:false,reason:"changed",error:"別の画面でメモが更新されています。元データを守るため保存を止めました。この画面のメモはJSONで保存してください。"};
  if(actual!==null){try{parsePhotoComparison(actual);}catch{return {ok:false,reason:"corrupt",error:"保存済みメモの形式を確認できないため、上書きしていません。この画面のメモはJSONで保存してください。"};}}
  storage.setItem(PHOTO_COMPARISON_KEY,encoded);return {ok:true,raw:encoded};
 }catch{return {ok:false,reason:"unavailable",error:"端末に保存できませんでした。画面のメモは残しています。終了前にJSONで保存してください。"};}
}
export async function writePhotoComparisonLocked(storage,snapshot,expectedRaw,locks){
 if(!locks||typeof locks.request!=="function")return {ok:false,reason:"locking-unavailable",error:"このブラウザーでは安全な端末保存を利用できません。画面のメモはJSONで保存してください。"};
 try{return await locks.request(PHOTO_COMPARISON_KEY,()=>writePhotoComparison(storage,snapshot,expectedRaw));}
 catch{return {ok:false,reason:"locking-unavailable",error:"端末保存の順番を確保できませんでした。画面のメモはJSONで保存してください。"};}
}
