import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {makeArtReviewPacket} from "../tools/extinct-preview/reconstruction-plans.mjs";
import {createReviewForm,validateReviewForm} from "../tools/extinct-preview/independent-review-handoff.mjs";
const digest=s=>createHash("sha256").update(s).digest("hex");
function fixture(){
 const id="extinct-dodo",file={name:"dodo-original.png",mime:"image/png",width:1536,height:1024,bytes:100,sha256:"a".repeat(64)};
 const p=makeArtReviewPacket(id,{file,checks:{head:"needs-revision"},notes:"synthetic test fixture",generation:"test",sourceSize:"1536×1024",upscale:"none"});
 const raw=JSON.stringify(p),proof={entryId:id,original:file.name,sha256:file.sha256,review:"dodo-art-review.json",reviewSha256:digest(raw),width:file.width,height:file.height};
 return {raw,proof,form:createReviewForm(raw,proof)};
}
test("blank review form binds exact image and draft packet, retains prior revision needs",()=>{
 const {raw,proof,form}=fixture();
 assert.equal(form.binding.originalSha256,proof.sha256);assert.equal(form.binding.reviewSha256,digest(raw));
 assert.equal(form.binding.largePpi,237);assert.equal(form.binding.compactPpi,325);
 assert.equal(form.context.priorChecks[0].status,"needs-revision");
 assert.equal(form.science.checks.length,4);assert.equal(form.rights.checks.length,4);
 const s=validateReviewForm(form,form);assert.equal(s.science.pending,4);assert.equal(s.rights.pending,4);
 assert.equal(s.allChecksRecorded,false);assert.equal(s.noIssuesRecorded,false);
 assert.equal(s.reviewerIdentityVerified,false);assert.equal(s.publicationApproved,false);assert.equal(s.saleApproved,false);
 assert.throws(()=>createReviewForm(raw+" ",proof),/packet hash/);
 assert.throws(()=>createReviewForm(raw,{...proof,sha256:"b".repeat(64)}),/original proof/);
});
test("decisions require notes, evidence and reviewer/date, and cannot confer release",()=>{
 const {form}=fixture(),r=structuredClone(form);
 r.science.checks[0].status="consistent-with-cited-evidence";assert.throws(()=>validateReviewForm(r,form),/note and evidence/);
 r.science.checks[0].note="test only";r.science.checks[0].evidence=[{detail:"synthetic document reference",url:""}];
 assert.throws(()=>validateReviewForm(r,form),/reviewer reference/);
 r.science.reviewerReference="fixture";r.science.reviewDate="2026-02-30";assert.throws(()=>validateReviewForm(r,form),/valid date/);
 for(const [track,positive] of [[r.science,"consistent-with-cited-evidence"],[r.rights,"documented"]]){
  track.reviewerReference="synthetic test";track.reviewDate="2026-12-13";
  for(const c of track.checks){c.status=positive;c.note="fixture only";c.evidence=[{detail:"synthetic evidence",url:"https://example.org/test"}];}
 }
 const done=validateReviewForm(r,form);assert.equal(done.allChecksRecorded,true);assert.equal(done.noIssuesRecorded,true);
 for(const k of ["reviewerIdentityVerified","scientificTruthVerified","rightsPermissionVerified","publicationApproved","saleApproved"])assert.equal(done[k],false);
 r.science.checks[0].status="revision-required";const rev=validateReviewForm(r,form);
 assert.equal(rev.allChecksRecorded,true);assert.equal(rev.noIssuesRecorded,false);assert.equal(rev.science.issues,1);
});
test("changed image, evidence context, duplicate check, forbidden URL and approval are rejected",()=>{
 const {form}=fixture();
 for(const mutate of [f=>f.binding.originalSha256="b".repeat(64),f=>f.binding.reviewSha256="c".repeat(64),f=>f.context.sourceRefs[0].url="https://example.org",f=>f.science.checks[0].id=f.science.checks[1].id,f=>f.rights.checks[0].status="approved",f=>f.science.checks[0].evidence=[{detail:"test",url:"javascript:alert(1)"}],f=>f.publicationApproved=true,f=>f.saleApproved=true,f=>f.extra="unexpected"]){
  const r=structuredClone(form);mutate(r);assert.throws(()=>validateReviewForm(r,form));
 }
});
