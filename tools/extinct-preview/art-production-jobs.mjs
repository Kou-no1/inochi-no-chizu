// Phase110e: review-only art production handoff, never public assets.
import {reconstructionPlans,printResolution} from "./reconstruction-plans.mjs";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export const artCandidateInventory=freeze([
 {entryId:"extinct-dodo",fileName:"dodo-original.png",width:1536,height:1024,bytes:2165550,sha256:"ccba7ca60515495c7dd2fbf877d9ed46c530141c096f43dbe141ee2d95e9e5f9",generation:"GPT Images / 2026-12-12",reviewNote:"体格・くちばし・翼・足指の追加照合が必要。"},
 {entryId:"extinct-great-auk",fileName:"great-auk-original.png",width:1536,height:1024,bytes:2188464,sha256:"de2efc8f8de1fedc11590b4bff045ac58d7465f8aab4a6ce9f6895844ce91add",generation:"GPT Images / 2026-12-12",reviewNote:"繁殖期羽衣の白斑、溝のあるくちばし、翼の比率、足・尾と姿勢の標本照合が必要。"},
 {entryId:"extinct-thylacine",fileName:"thylacine-original.png",width:1536,height:1024,bytes:2392924,sha256:"a9265f9b2fe63e70829197ed4f0938743000f1198f450ce9b60e81ca64a3cc65",generation:"GPT Images / 2026-12-13",reviewNote:"耳の丸み、頭部・胴・四肢の比率、尾の付け根と縞の分布を歴史写真・標本と追加照合する必要。"},
 {entryId:"extinct-smilodon-fatalis",fileName:"smilodon-original.png",width:1536,height:1024,bytes:2782001,sha256:"821c56181e4f3a859354cec5d223098549515dab7d714ee7cff82385d91fec87",generation:"GPT Images / 2026-12-13",reviewNote:"上犬歯・頭骨・前肢の比率、足指・爪の露出、関節と接地を同定済み化石・骨格資料と追加照合する必要。毛色・模様は推定。"},
 {entryId:"extinct-steller-sea-cow",fileName:"steller-sea-cow-original.png",width:1536,height:1024,bytes:2249066,sha256:"ed758703f8e22b3dd5e9744a97b0eb9c57316f9ff16c7c5779b1ec2bbdc0037b",generation:"GPT Images / 2026-12-13",reviewNote:"前肢が現生海牛類に似た幅広いひれ状であり要修正。歴史記録の短い鉤状の前肢、頭部、尾びれ、皮膚の推定表現を独立照合する。参照: https://animaldiversity.org/accounts/Hydrodamalis_gigas/ 。"},
 {entryId:"extinct-woolly-mammoth",fileName:"mammoth-original.png",width:1536,height:1024,bytes:2683908,sha256:"ab26a806eb3c27243de29cdfd4e5f21c477bcdbc88b4bfea2610570f313be93f",generation:"GPT Images / 2026-12-12",reviewNote:"耳・尾・四肢の追加形態確認が必要。"}
]);
// Fingerprints describe actual locally delivered candidate files; not adopted
// image assets. No bytes or paths are bundled in the public app.
export function validateInventory(rows=artCandidateInventory){
 if(!Array.isArray(rows))throw Error("invalid inventory");
 const ids=new Set(),hashes=new Set();
 for(const r of rows){
  if(!reconstructionPlans.some(p=>p.id===r.entryId)||ids.has(r.entryId)||hashes.has(r.sha256)||!/^[a-f0-9]{64}$/.test(r.sha256)||!/^[-a-z]+-original\.png$/.test(r.fileName)||!Number.isInteger(r.bytes)||r.bytes<=0||r.bytes>20*1024*1024||!r.generation||!r.reviewNote)throw Error("invalid or reused artwork fingerprint");
  printResolution(r.width,r.height);ids.add(r.entryId);hashes.add(r.sha256);
 }
 return true;
}
validateInventory();
export function artProductionJobs(rows=artCandidateInventory){
 validateInventory(rows);
 return reconstructionPlans.map((p,i)=>{
  const candidate=rows.find(r=>r.entryId===p.id)||null;
  const stage=candidate?"revision-and-independent-review":"new-original";
  const stem=String(i+1).padStart(2,"0")+"-"+p.id;
  const instruction=[
   "NEW INDEPENDENT IMAGE JOB — "+p.name+" / "+p.scientific,
   "このジョブだけを新規画像生成の指示として実行する。前の分類群、ポスター、ページ全体、コラージュを再生成しない。",
   "出力は対象分類群の単一個体・全身の原画1ファイルのみ。文字・図鑑レイアウト・他の動物・ロゴは出力しない。",
   p.prompt,
   candidate?"既存候補の独立レビュー事項："+candidate.reviewNote+"。同じ画像を解像度変更しただけで新規の精細さや科学審査合格としない。":"実原画がまだない。分類群の外形を照合してから制作する。",
   "納品名："+stem+"-original.png（ネイティブ解像度を記録、生成後の拡大・加工履歴を分けて記載）。"
  ].join("\n\n");
  return {jobId:stem,entryId:p.id,name:p.name,scientific:p.scientific,stage,candidate:candidate?{...candidate,printResolution:printResolution(candidate.width,candidate.height)}:null,outputName:stem+"-original.png",prompt:instruction,sourceRefs:p.sourceRefs,checklist:p.targets.map(t=>({...t,status:"unchecked"})),uncertainty:p.unknown,assetPath:null,scienceReview:"pending-independent",rightsReview:"pending-file-specific",publicationApproved:false,saleApproved:false};
 });
}
export function artHandoffManifest(rows=artCandidateInventory){
 const jobs=artProductionJobs(rows);
 return {schema:1,version:"117-1",candidateCount:jobs.filter(j=>j.candidate).length,missingCount:jobs.filter(j=>!j.candidate).length,dimensionTargetCount:jobs.filter(j=>j.candidate&&j.candidate.printResolution.meetsTarget&&j.candidate.width>=2400&&j.candidate.height>=1600).length,publicationApproved:false,saleApproved:false,jobs};
}
