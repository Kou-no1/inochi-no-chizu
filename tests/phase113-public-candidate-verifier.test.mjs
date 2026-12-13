import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,readFileSync,unlinkSync,symlinkSync,mkdirSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {buildCandidate} from "../tools/build-public-candidate.mjs";
import {verifyPublicCandidate} from "../tools/verify-public-candidate.mjs";
test("extracted preview must match canonical source inventory and every actual byte",()=>{
 const dir=mkdtempSync(join(tmpdir(),"inochi-preview-proof-")),out=join(dir,"candidate");
 try{
  const m=buildCandidate(out),proof=verifyPublicCandidate(out);
  assert.equal(proof.verifiedFiles,m.files.length);assert.equal(proof.totalBytes,m.totalBytes);
  assert.equal(proof.publicationApproved,false);assert.equal(proof.productSalesEnabled,false);
  const f=join(out,"site","style.css"),original=readFileSync(f);
  const changed=Buffer.from(original);changed[0]^=1;writeFileSync(f,changed);
  assert.throws(()=>verifyPublicCandidate(out),/SHA-256 mismatch/);writeFileSync(f,original);
  const extra=join(out,"site","review-only.pdf");writeFileSync(extra,"not public");
  assert.throws(()=>verifyPublicCandidate(out),/Unexpected or duplicate file/);unlinkSync(extra);
  mkdirSync(join(out,"site","tools"));assert.throws(()=>verifyPublicCandidate(out),/Unexpected directory/);rmSync(join(out,"site","tools"),{recursive:true});
  unlinkSync(f);symlinkSync(join(out,"site","app.mjs"),f);assert.throws(()=>verifyPublicCandidate(out),/Symbolic link/);unlinkSync(f);writeFileSync(f,original);
  const manifest=join(out,"candidate-manifest.json"),raw=readFileSync(manifest),edited=JSON.parse(raw);edited.publicationApproved=true;writeFileSync(manifest,JSON.stringify(edited));
  assert.throws(()=>verifyPublicCandidate(out),/canonical source inventory/);writeFileSync(manifest,raw);
  assert.equal(verifyPublicCandidate(out).verifiedFiles,m.files.length);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
