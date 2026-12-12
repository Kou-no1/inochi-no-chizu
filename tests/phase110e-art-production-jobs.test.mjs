import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readdir,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {artCandidateInventory,validateInventory,artProductionJobs,artHandoffManifest} from "../tools/extinct-preview/art-production-jobs.mjs";
import {reconstructionPlans} from "../tools/extinct-preview/reconstruction-plans.mjs";
test("three distinct local candidates and five missing jobs are never release approvals",()=>{
 const m=artHandoffManifest();assert.equal(m.candidateCount,3);assert.equal(m.missingCount,5);assert.equal(m.dimensionTargetCount,0);assert.equal(m.jobs.length,8);
 assert.equal(m.publicationApproved,false);assert.equal(m.saleApproved,false);
 assert.deepEqual(m.jobs.map(j=>j.entryId),reconstructionPlans.map(p=>p.id));
 for(const j of m.jobs){assert.equal(j.assetPath,null);assert.equal(j.publicationApproved,false);assert.equal(j.saleApproved,false);assert.equal(j.scienceReview,"pending-independent");assert.ok(j.sourceRefs.length);assert.equal(j.checklist.length,4);assert.ok(j.prompt.startsWith("NEW INDEPENDENT IMAGE JOB — "+j.name+" / "+j.scientific));assert.ok(j.prompt.includes(j.outputName));if(j.candidate){assert.equal(j.candidate.printResolution.ppi,237);assert.equal(j.stage,"revision-and-independent-review");}else assert.equal(j.stage,"new-original");}
});
test("a duplicate identity or reused artwork fingerprint is rejected",()=>{
 assert.equal(validateInventory(),true);
 assert.throws(()=>validateInventory([...artCandidateInventory,artCandidateInventory[0]]));
 const rows=structuredClone(artCandidateInventory);rows[1].sha256=rows[0].sha256;assert.throws(()=>validateInventory(rows));
 const bad=structuredClone(artCandidateInventory);bad[0].sha256="wrong";assert.throws(()=>artProductionJobs(bad));
});
test("export writes separate job files and refuses to overwrite",async()=>{
 const out=await mkdtemp(join(tmpdir(),"inochi-art-jobs-"));
 try{
  execFileSync(process.execPath,["tools/extinct-preview/export-art-jobs.mjs","--out",out],{encoding:"utf8"});
  const files=await readdir(out);assert.equal(files.length,9);
  const m=JSON.parse(await readFile(join(out,"manifest.json"),"utf8"));
  for(const j of m.jobs){const t=await readFile(join(out,j.jobId+".txt"),"utf8");assert.ok(t.startsWith("NEW INDEPENDENT IMAGE JOB — "+j.name+" / "+j.scientific));assert.ok(t.includes("公開・販売不可"));assert.ok(t.includes(j.outputName));}
  assert.throws(()=>execFileSync(process.execPath,["tools/extinct-preview/export-art-jobs.mjs","--out",out],{stdio:"pipe"}));
 }finally{await rm(out,{recursive:true,force:true});}
});
