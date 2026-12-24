// Phase122: atomic, local-only batch intake for print proofs.
import {parseReviewPacket,bindPrintCandidate} from "./reconstruction-print-model.mjs";
import {batchPreflight,MAX_BATCH_BYTES} from "./learning-pack-model.mjs";
import {reconstructionPlan} from "./reconstruction-plans.mjs";
export const MAX_PRINT_BATCH_FILES=16;
export {MAX_BATCH_BYTES};
const req=(v,m)=>{if(!v)throw Error(m);};
export function assertUniquePrintCandidates(candidates){
 req(candidates instanceof Map,"印刷候補の形式が不正です。");
 const hashes=new Set();
 for(const [id,c] of candidates){
  req(reconstructionPlan(id)&&c?.packet?.entryId===id,"分類群と原画候補が一致しません。");
  const canonical=bindPrintCandidate(id,c.packet,c.file);
  req(c.publicationApproved===false&&c.saleApproved===false&&c.scienceReview==="pending-independent"&&c.rightsReview==="pending-file-specific","独立審査前の候補だけを扱います。");
  req(!hashes.has(canonical.file.sha256),"同じ原画を別の分類群に登録できません。");
  hashes.add(canonical.file.sha256);
 }
 return true;
}
// Each verifiedImage must be metadata obtained from inspectArtFile.
// This checks exact local bytes, not scientific accuracy or rights.
export function planPrintBatch(rawPackets,verifiedImages,current=new Map()){
 assertUniquePrintCandidates(current);
 req(Array.isArray(rawPackets)&&Array.isArray(verifiedImages)&&rawPackets.length>0&&rawPackets.length===verifiedImages.length&&rawPackets.length+verifiedImages.length<=MAX_PRINT_BATCH_FILES,"原画と校正JSONを同数、最大8組選んでください。");
 const preflight=batchPreflight(rawPackets,verifiedImages);
 req(!preflight.errors.length&&!preflight.unmatched.length&&preflight.matched===rawPackets.length,"照合できない組・重複・不正なファイルが含まれています。全件反映を中止しました。");
 const incoming=new Map(),additions=[];
 for(const raw of rawPackets){
  const packet=parseReviewPacket(raw);
  const file=verifiedImages.find(f=>f.sha256===packet.file.sha256);
  const candidate=bindPrintCandidate(packet.entryId,packet,file);
  incoming.set(packet.entryId,candidate);
 }
 const combined=new Map(current);
 let unchanged=0;
 for(const [id,candidate] of incoming){
  if(current.has(id)){
   const existing=bindPrintCandidate(id,current.get(id).packet,current.get(id).file);
   req(JSON.stringify(existing.packet)===JSON.stringify(candidate.packet),"既存候補と異なる原画または校正記録があります。差し替えは個別に確認してください。");
   unchanged++;
  }else{combined.set(id,candidate);additions.push({id,candidate});}
 }
 assertUniquePrintCandidates(combined);
 return {additions,unchanged,matched:incoming.size,totalAfter:combined.size,publicationApproved:false,saleApproved:false};
}
