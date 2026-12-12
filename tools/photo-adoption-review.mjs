// Read-only review packet generator. No image registration, no approval path.
const require=(ok,message)=>{if(!ok)throw new Error(message)};
const digest=/^[a-f0-9]{64}$/;
const checkKeys=["independentIdentification","rightsFinal","locationFinal","educationalUse","publicationApproval"];
const listOk=v=>Array.isArray(v)&&v.length>=1&&v.every(x=>typeof x==="string"&&x.trim().length>0);
export function validatePhotoReview(plan,evidence,catalog,publicMedia){
 require(plan?.schema===1&&plan.phase===102&&plan.mode==="editorial-review-only"&&plan.releaseAllowed===false,"invalid review plan");
 require(evidence?.mode==="editorial-review-only"&&evidence.releaseAllowed===false&&digest.test(plan.sourceArchiveSha256)&&plan.sourceArchiveSha256===evidence.archiveSHA256,"evidence digest mismatch");
 require(Array.isArray(plan.items)&&Array.isArray(evidence.items)&&plan.items.length===3&&evidence.items.length===3&&plan.reviewedItems===3,"candidate inventory mismatch");
 require(Object.keys(publicMedia).length===plan.currentPublicPhotos&&plan.currentPublicPhotos===77,"public inventory changed; rebase review");
 const seen=new Set();
 for(const row of plan.items){
  const original=evidence.items.find(x=>x.id===row.id),entry=catalog.find(x=>x.id===row.id);
  require(original&&entry&&!seen.has(row.id)&&!Object.hasOwn(publicMedia,row.id),"unknown, duplicate or already published candidate");
  seen.add(row.id);
  require(row.releaseAllowed===false&&original.releaseAllowed===false&&row.scientific===original.scientific&&entry.scientific===row.scientific,"identity or release mismatch");
  require(row.context===original.context&&row.source===original.source&&row.author===original.author&&row.license===original.license,"metadata mismatch");
  require(digest.test(row.cardSha256)&&digest.test(row.zoomSha256)&&row.cardSha256===original.variants.card.sha256&&row.zoomSha256===original.variants.zoom.sha256,"stale photo digest");
  require(Object.keys(row.checks||{}).sort().join("|")===checkKeys.slice().sort().join("|")&&checkKeys.every(k=>row.checks[k]==="pending"),"approval not allowed in review packet");
  require(["independentIdentification","rightsFinal","locationFinal","publicationApproval"].every(k=>original[k]==="pending"),"source review changed");
  require(listOk(row.visible)&&listOk(row.notVisible)&&typeof row.prompt==="string"&&row.prompt.trim(),"missing educational boundaries");
 }
 return {publicPhotos:Object.keys(publicMedia).length,reviewCandidates:seen.size,eligible:0,releaseAllowed:false};
}
export function makeReviewPacket(plan,evidence,catalog,publicMedia){
 validatePhotoReview(plan,evidence,catalog,publicMedia);
 return {format:"inochi-photo-adoption-review",schema:1,mode:"editorial-review-only",releaseAllowed:false,sourceArchiveSha256:plan.sourceArchiveSha256,items:plan.items.map(x=>({...structuredClone(x),reviewerNotes:""}))};
}
