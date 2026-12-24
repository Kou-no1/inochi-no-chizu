import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {makeArtReviewPacket} from "../tools/extinct-preview/reconstruction-plans.mjs";
import {revisionRequestTemplate,prepareRevision} from "../tools/extinct-preview/art-revision-intake.mjs";
const sha=x=>createHash("sha256").update(x).digest("hex");
// Minimal structural fixture for header validation only; not a real artwork.
function png(w=1536,h=1024){const b=Buffer.alloc(45);Buffer.from([137,80,78,71,13,10,26,10]).copy(b);b.writeUInt32BE(13,8);b.write("IHDR",12);b.writeUInt32BE(w,16);b.writeUInt32BE(h,20);b[24]=8;b[25]=2;b.write("IEND",37);return b;}
function fixture(){
 const old=png(),entryId="extinct-dodo",file={name:"dodo-original.png",mime:"image/png",width:1536,height:1024,bytes:old.length,sha256:sha(old)};
 const packet=makeArtReviewPacket(entryId,{file,checks:{head:"checked-in-draft",body:"needs-revision"},notes:"previous evidence",generation:"fixture",sourceSize:"1536x1024",upscale:"none"});
 const raw=JSON.stringify(packet),proof={entryId,original:file.name,sha256:file.sha256,review:"dodo-art-review.json",reviewSha256:sha(raw),width:file.width,height:file.height};
 const candidate=png(2400,1600),request={...revisionRequestTemplate(raw,proof),candidateSha256:sha(candidate),revisionSummary:"fixture revision",generation:"test",sourceSize:"2400x1600",upscale:"none"};
 return {raw,proof,request,candidate,old,packet};
}
test("revision preserves prior findings and resets every new review check",()=>{
 const {raw,proof,request,candidate,packet}=fixture(),out=prepareRevision(raw,proof,request,candidate,[]);
 assert.equal(out.packet.file.sha256,sha(candidate));
 assert.equal(out.packet.file.width,2400);assert.equal(out.packet.file.height,1600);
 assert.equal(out.revision.previousOriginalSha256,proof.sha256);
 assert.equal(out.revision.previousReviewSha256,sha(raw));assert.equal(out.revision.candidateReviewSha256,sha(out.packetRaw));
 assert.deepEqual(out.revision.previousChecks,packet.checklist);assert.equal(out.revision.previousNotes,"previous evidence");
 assert.ok(out.packet.checklist.every(c=>c.status==="unchecked"));assert.ok(out.form.science.checks.every(c=>c.status==="pending"));assert.ok(out.form.rights.checks.every(c=>c.status==="pending"));
 assert.equal(out.form.science.reviewerReference,"");assert.equal(out.form.binding.originalSha256,sha(candidate));
 for(const k of ["publicationApproved","saleApproved","decodedImageVerified","subjectIdentityVerified"])assert.equal(out.revision[k],false);
 assert.equal(out.revision.requiresNewScienceReview,true);assert.equal(out.revision.requiresNewRightsReview,true);
 assert.equal(JSON.parse(raw).checklist[0].status,"checked-in-draft");
});
test("wrong original or record, recycled candidate, missing metadata and release flags fail closed",()=>{
 const {raw,proof,request,candidate,old}=fixture();
 for(const patch of [{entryId:"extinct-great-auk"},{previousOriginalSha256:"b".repeat(64)},{previousReviewSha256:"c".repeat(64)},{candidateSha256:"d".repeat(64)},{revisionSummary:""},{generation:""},{sourceSize:""},{upscale:""},{publicationApproved:true},{saleApproved:true},{unknown:"field"}])assert.throws(()=>prepareRevision(raw,proof,{...request,...patch},candidate,[]));
 assert.throws(()=>prepareRevision(raw,proof,{...request,candidateSha256:sha(old)},old,[]),/same or reused/);
 assert.throws(()=>prepareRevision(raw,proof,request,candidate,[sha(candidate)]),/same or reused/);
 assert.throws(()=>revisionRequestTemplate(raw+" ",proof),/packet hash/);
 const bad=Buffer.from("not a PNG");assert.throws(()=>prepareRevision(raw,proof,{...request,candidateSha256:sha(bad)},bad,[]));
});
