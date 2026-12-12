// Phase110b: A4 proof layout, not a published illustrated catalogue.
import {extinctEntries,recordDateLabel} from "./extinct-data.mjs";
import {reconstructionPlans,reconstructionPlan,makeArtReviewPacket,ART_PRODUCTION_VERSION,ART_FRAME_MM} from "./reconstruction-plans.mjs";
export const MAX_PACKET_BYTES=256*1024;
export const PRINT_PROOF_VERSION="110b-1";
const require=(v,msg)=>{if(!v)throw Error(msg);};
export function parseReviewPacket(raw){
 require(typeof raw==="string"&&new TextEncoder().encode(raw).length<=MAX_PACKET_BYTES,"校正JSONの容量が大きすぎます。");
 let p;try{p=JSON.parse(raw);}catch{throw Error("校正JSONを読み込めません。");}
 const plan=reconstructionPlan(p?.entryId);
 require(plan&&p.schema===1&&p.productionVersion===ART_PRODUCTION_VERSION&&p.mediaKind==="generated-reconstruction-candidate","対応する校正記録ではありません。");
 require(p.name===plan.name&&p.scientific===plan.scientific&&p.uncertainty===plan.unknown&&p.scienceReview==="pending-independent"&&p.rightsReview==="pending-file-specific"&&p.publicationApproved===false&&p.saleApproved===false&&p.assetPath===null,"未承認の制作記録だけを使用できます。");
 require(Array.isArray(p.checklist)&&p.checklist.length===plan.targets.length&&p.checklist.every((t,i)=>t.id===plan.targets[i].id&&t.label===plan.targets[i].label&&t.guide===plan.targets[i].guide),"形態確認項目が現在の制作指示と一致しません。");
 require(Array.isArray(p.sourceRefs)&&p.sourceRefs.length===plan.sourceRefs.length&&p.sourceRefs.every((s,i)=>s.id===plan.sourceRefs[i].id&&s.url===plan.sourceRefs[i].url),"参照資料が現在の制作指示と一致しません。");
 const fresh=makeArtReviewPacket(plan.id,{file:p.file,checks:Object.fromEntries(p.checklist.map(t=>[t.id,t.status])),notes:p.notes,generation:p.generation,sourceSize:p.sourceSize,upscale:p.upscale});
 // Never trust imported PPI or flags. Reconstruct the packet from canonical
 // plan and validate recorded fields; the image is verified separately.
 return fresh;
}
export function bindPrintCandidate(id,packet,verifiedFile){
 require(packet?.entryId===id&&reconstructionPlan(id),"選択した分類群と校正記録が一致しません。");
 const p=parseReviewPacket(JSON.stringify(packet));
 require(verifiedFile&&["sha256","bytes","width","height","mime"].every(k=>p.file[k]===verifiedFile[k]),"原画のハッシュ・容量・寸法・形式が校正記録と一致しません。");
 return {packet:p,file:{...p.file},printResolution:p.printResolution,scienceReview:"pending-independent",rightsReview:"pending-file-specific",publicationApproved:false,saleApproved:false};
}
export const printQuestions=Object.freeze({
 "extinct-dodo":"標本で確かめられる部分と、復元した部分を分けて考えよう。",
 "extinct-great-auk":"飛べない鳥の翼と足には、どんな特徴がありそうかな。資料で確かめよう。",
 "extinct-passenger-pigeon":"雌の標本と生体の復元で、見え方にどんな違いが生じるかな。",
 "extinct-thylacine":"オオカミと似ている特徴、系統が違うことを資料で確かめよう。",
 "extinct-japanese-wolf":"実物骨格と剥製は、それぞれどんな特徴を調べる資料かな。",
 "extinct-steller-sea-cow":"骨格から分かることと、体表など推定になることを区別しよう。",
 "extinct-woolly-mammoth":"牙・耳・体毛と寒冷な環境の関係を資料から考えよう。",
 "extinct-smilodon-fatalis":"犬歯の化石から調べられることと、毛の模様の推定を分けよう。"
});
export function printPlate(id,candidate=null){
 const plan=reconstructionPlan(id),entry=extinctEntries.find(x=>x.id===id);if(!plan||!entry)return null;
 if(candidate)require(candidate.packet?.entryId===id&&candidate.publicationApproved===false&&candidate.saleApproved===false&&candidate.scienceReview==="pending-independent"&&candidate.rightsReview==="pending-file-specific","未承認の校正候補のみ扱います。");
 const artStatus=candidate?(candidate.printResolution.meetsTarget?"寸法・比率の目安を満たす／独立審査前":"寸法または比率目安未達／独立審査前"):"原画未制作・未登録";
 return {id,number:reconstructionPlans.findIndex(x=>x.id===id)+1,name:plan.name,scientific:plan.scientific,rank:entry.rank,region:entry.region,summary:entry.summary,records:entry.records.slice(0,2).map(r=>({label:r.label,date:recordDateLabel(r)})),uncertainty:plan.unknown,targets:plan.targets.map(t=>t.label),question:printQuestions[id],sources:plan.sourceRefs,frame:ART_FRAME_MM,artStatus,candidate,publicationApproved:false,saleApproved:false};
}
export function printPlates(ids=reconstructionPlans.map(p=>p.id),candidates=new Map()){
 require(Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(id=>reconstructionPlan(id)),"印刷対象を確認してください。");
 return reconstructionPlans.filter(p=>ids.includes(p.id)).map(p=>printPlate(p.id,candidates.get(p.id)||null));
}
