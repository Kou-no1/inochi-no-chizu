import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "../data.mjs";
import {localMedia} from "../local-media.mjs";
import {validatePhotoReview,makeReviewPacket} from "../tools/photo-adoption-review.mjs";
const read=p=>JSON.parse(readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const plan=read("tools/photo-adoption-phase102.json"),evidence=read("tools/photo-evidence-phase91.json");
test("three distinct candidate identities, exact hashes and unchanged public inventory",()=>{
 const result=validatePhotoReview(plan,evidence,species,localMedia);
 assert.deepEqual(result,{publicPhotos:77,reviewCandidates:3,eligible:0,releaseAllowed:false});
});
test("review packets contain no approval or image data, preserve exact candidate identities",()=>{
 const packet=makeReviewPacket(plan,evidence,species,localMedia);
 assert.equal(packet.items.length,3);assert.equal(packet.releaseAllowed,false);
 for(const item of packet.items){
  assert.equal(item.checks.publicationApproval,"pending");
  assert.equal(item.checks.educationalUse,"pending");
  assert.ok(item.visible.length===3&&item.notVisible.length===3&&item.prompt);
 }
 assert.ok(!JSON.stringify(packet).includes("data:image/"));
});
test("reject stale hashes, attempted approval, public collision and missing evidence",()=>{
 for(const mutate of [
  p=>p.items[0].zoomSha256="0".repeat(64),
  p=>p.items[0].checks.independentIdentification="approved",
  p=>p.items[0].releaseAllowed=true,
  p=>p.items[0].checks.educationalUse="approved",
  p=>p.items[0].checks.publicationApproval="approved",
  p=>p.items[0].notVisible=[],
  p=>p.items[1].id=p.items[0].id,
  p=>p.sourceArchiveSha256="0".repeat(64),
  p=>p.items[0].source="https://example.com/"
 ]){
  const changed=structuredClone(plan);mutate(changed);
  assert.throws(()=>validatePhotoReview(changed,evidence,species,localMedia));
 }
 assert.throws(()=>validatePhotoReview(plan,evidence,species,{...localMedia,[plan.items[0].id]:{}}));
 const missing=structuredClone(evidence);missing.items.pop();
 assert.throws(()=>validatePhotoReview(plan,missing,species,localMedia));
});
