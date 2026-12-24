// Phase110c: local review inventory and release-independent worksheet edition.
import {reconstructionPlans,printResolution,MAX_ART_BYTES} from "./reconstruction-plans.mjs";
import {parseReviewPacket,bindPrintCandidate,MAX_PACKET_BYTES,layoutResolution} from "./reconstruction-print-model.mjs";
import {researchCases,researchCase} from "./research-missions.mjs";
export const PACK_VERSION="116-1";
export const MAX_BATCH_FILES=24;
export const MAX_BATCH_BYTES=8*MAX_ART_BYTES+8*MAX_PACKET_BYTES;
export const packReleaseGates=Object.freeze([
 "8分類群それぞれの原画・校正JSONの一致",
 "元の生成解像度・加工履歴と印刷寸法の確認",
 "形態・分類・年代・出典の独立科学審査",
 "原画・使用素材・掲載資料の個別権利審査",
 "全原画付きA4 PDFのカラー・白黒目視と実寸試し刷り",
 "保護者・教員向け案内と利用条件の確認",
 "販売・公開の明示承認"
]);
const group=(rows,key)=>{const m=new Map();for(const r of rows){const k=key(r);m.set(k,[...(m.get(k)||[]),r]);}return m;};
const text=x=>typeof x==="string"&&x.trim().length>0;
export function validVerifiedImage(f){
 if(!f||!text(f.name)||!/^[0-9a-f]{64}$/.test(f.sha256)||!Number.isInteger(f.bytes)||f.bytes<=0||f.bytes>MAX_ART_BYTES||!["image/png","image/jpeg","image/webp"].includes(f.mime))throw Error("画像検証結果が不正です。");
 printResolution(f.width,f.height);return f;
}
// Called only with metadata produced by local image decoding/hash verification.
// A matching hash confirms bytes, not the subject identity or art quality.
export function batchPreflight(rawPackets=[],verifiedImages=[],inputErrors=[]){
 if(!Array.isArray(rawPackets)||!Array.isArray(verifiedImages)||!Array.isArray(inputErrors)||rawPackets.length+verifiedImages.length+inputErrors.length>MAX_BATCH_FILES)throw Error("入力ファイル数が上限を超えています。");
 const errors=inputErrors.map(s=>String(s).slice(0,400)),packets=[],images=[];
 rawPackets.forEach((p,i)=>{try{packets.push(parseReviewPacket(p));}catch(e){errors.push("校正JSON "+(i+1)+"： "+e.message);}});
 verifiedImages.forEach((f,i)=>{try{images.push(validVerifiedImage(f));}catch(e){errors.push("原画 "+(i+1)+"： "+e.message);}});
 const byId=group(packets,p=>p.entryId),byPacketHash=group(packets,p=>p.file.sha256),byImageHash=group(images,f=>f.sha256);
 const used=new Set();
 const rows=reconstructionPlans.map(plan=>{
  const ps=byId.get(plan.id)||[],base={entryId:plan.id,name:plan.name,scientific:plan.scientific,packetCount:ps.length,matched:false,sha256:null,ppi:null,width:null,height:null,dimensionTarget:false,compactPpi:null,compactPlacementTarget:false,checked:0,checkTotal:plan.targets.length,historyComplete:false,productionReady:false,scienceReview:"pending-independent",rightsReview:"pending-file-specific",publicationApproved:false,saleApproved:false};
  if(!ps.length)return {...base,issues:["校正JSON未登録"]};
  if(ps.length!==1)return {...base,issues:["同一分類群の校正JSONが重複"]};
  const p=ps[0],fs=byImageHash.get(p.file.sha256)||[],issues=[];
  if(byPacketHash.get(p.file.sha256).length!==1)issues.push("同一原画ハッシュが複数の校正記録に登録");
  if(fs.length!==1)issues.push(fs.length?"同一ハッシュの原画ファイルが重複":"一致する原画がない");
  if(issues.length)return {...base,sha256:p.file.sha256,issues};
  let c;try{c=bindPrintCandidate(plan.id,p,fs[0]);}catch(e){return {...base,sha256:p.file.sha256,issues:[e.message]};}
  used.add(c.file.sha256);
  const compact=layoutResolution(c.file,"compact");
  const checked=p.checklist.filter(t=>t.status==="checked-in-draft").length,historyComplete=[p.generation,p.sourceSize,p.upscale].every(text);
  if(!c.printResolution.meetsTarget)issues.push("300PPIまたは横比率の目安未達");
  if(c.file.width<2400||c.file.height<1600)issues.push("納品目標2400×1600px未達");
  if(checked!==plan.targets.length)issues.push("形態仮校正が未完了");
  if(!historyComplete)issues.push("生成・元解像度・加工履歴が未記入");
  return {...base,matched:true,sha256:c.file.sha256,ppi:c.printResolution.ppi,width:c.file.width,height:c.file.height,compactPpi:compact.ppi,compactPlacementTarget:compact.meetsTarget,dimensionTarget:c.printResolution.meetsTarget&&c.file.width>=2400&&c.file.height>=1600,checked,historyComplete,productionReady:issues.length===0,issues};
 });
 const unmatched=images.filter(f=>!used.has(f.sha256)).map(f=>({name:f.name,sha256:f.sha256}));
 const matched=rows.filter(r=>r.matched).length,productionReady=rows.filter(r=>r.productionReady).length;
 return {schema:1,packVersion:PACK_VERSION,rows,matched,productionReady,total:rows.length,compactPlacementCount:rows.filter(r=>r.compactPlacementTarget).length,errors,unmatched,technicalPreflightComplete:matched===rows.length&&productionReady===rows.length&&!errors.length&&!unmatched.length,publicationApproved:false,saleApproved:false,releaseGates:[...packReleaseGates]};
}
const lessons=Object.freeze([
 {id:"dodo-original-copy",goal:"原標本と複製で確かめられることを区別する。",misconception:"複製に原標本の組織が残ると考えること。",extension:"どんな情報なら複製を使って比較できるか、次に調べる資料を考える。",example:"形の比較には複製も役立つ。古いDNAを調べるには保存組織などの原資料が必要。"},
 {id:"smilodon-fossil-copy",goal:"化石の年代、資料の収集年、複製、画像の利用条件を区別する。",misconception:"収集年が生存年、CC0の台帳なら画像も自由、という考え。",extension:"原標本と模型で同じ測定をする前に何を確認するか考える。",example:"化石の年代と採集年は別。模型の元資料や尺度、画像ごとの利用条件も確かめる。"},
 {id:"collection-dates",goal:"収集日と生存・絶滅の時期を区別する。",misconception:"骨が集められた時期まで種が生きていたと断定すること。",extension:"骨がいつの時代の個体のものかを調べる追加資料を挙げる。",example:"骨の年代についての測定結果や、確かな生存記録など、収集日とは別の資料を調べたい。"},
 {id:"catalogue-labels",goal:"展示ページIDと標本番号を区別し、未確認の情報を残す。",misconception:"ウェブページの数字を正式な標本番号や死亡年と考えること。",extension:"博物館の展示情報と収蔵台帳の項目を比較する。",example:"番号の意味を台帳の項目名で確認する。分からない収蔵番号は未確認のままにする。"},
 {id:"fragments-related",goal:"資料の点数と個体数、断片から得られる情報の違いを説明する。",misconception:"番号の数が個体数であり、断片一つで全身や絶対年代を決められると考えること。",extension:"関連番号を結び付ける資料、骨の測定・年代を調べる資料を考える。",example:"複数番号でも同一個体の場合がある。牙の断片は内部の形を調べられるが、年代は追加資料が必要。"}
]);
export const packSchedule=Object.freeze({classMinutes:45,homeMinutes:15,classSteps:Object.freeze([{minutes:5,label:"問い・資料の種類を確認"},{minutes:10,label:"資料A/Bを読む"},{minutes:15,label:"根拠と説明を選び、理由を書く"},{minutes:10,label:"ペアで説明し、別の考えを確認"},{minutes:5,label:"次の問い・振り返り"}]),homeSteps:Object.freeze([{minutes:4,label:"資料A/Bを読む"},{minutes:7,label:"2問と理由を書く"},{minutes:4,label:"振り返り・次の問い"}])});
export function learningSheet(id){
 const c=researchCase(id),t=lessons.find(x=>x.id===id);if(!c||!t)return null;
 return {id:c.id,number:researchCases.findIndex(x=>x.id===id)+1,title:c.title,theme:c.theme,records:c.evidence.map((r,i)=>({...r,letter:i===0?"A":"B"})),questions:c.questions.map((q,i)=>({...q,number:i+1,evidenceLetter:c.records.indexOf(q.recordId)===0?"A":"B"})),notePrompt:c.notePrompt,teacher:t,schedule:packSchedule};
}
export function learningSheets(){return researchCases.map(c=>learningSheet(c.id));}
