import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,readdirSync,existsSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {resolve,relative} from "node:path";
import {createHash} from "node:crypto";
import {candidateInventory,buildCandidate} from "../tools/build-public-candidate.mjs";
test("candidate is a closed runtime inventory without private drafts or sales",()=>{
 const r=candidateInventory();
 assert.equal(r.publicationApproved,false);assert.equal(r.productSalesEnabled,false);
 assert.deepEqual(r.catalog,{total:200,endemic:123,danger:77,photos:77,environmentArt:6});
 assert.equal(r.files.filter(x=>x.path.startsWith("assets/photos/")).length,154);
 assert.equal(r.files.filter(x=>x.path.startsWith("assets/stages/")).length,6);
 assert.ok(r.files.some(x=>x.path==="navigation.mjs"));
 assert.ok(r.files.some(x=>x.path==="photo-comparison.mjs"));
 assert.ok(r.files.some(x=>x.path==="photo-comparison-model.mjs"));
 assert.equal(r.files.filter(x=>x.path==="sw.js").length,1);
 assert.equal(r.files.filter(x=>x.path===".nojekyll").length,1);
 assert.ok(r.files.every(x=>!/^(docs|tools|tests|\.github)\//.test(x.path)&&!/\.(pdf|zip|png|md|py)$/.test(x.path)));
});
test("preview build copies only verified files, writes manifest outside served site, and refuses overwrites",()=>{
 const tmp=mkdtempSync(resolve(tmpdir(),"inochi-candidate-"));
 try{
  const out=resolve(tmp,"preview"),r=buildCandidate(out),site=resolve(out,"site");
  const paths=readdirSync(site,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>relative(site,resolve(x.parentPath,x.name))).sort();
  assert.deepEqual(paths,r.files.map(x=>x.path).sort());
  for(const f of r.files)assert.equal(createHash("sha256").update(readFileSync(resolve(site,f.path))).digest("hex"),f.sha256);
  assert.equal(existsSync(resolve(site,"candidate-manifest.json")),false);
  assert.equal(existsSync(resolve(site,"tools")),false);
  assert.equal(existsSync(resolve(site,"sw.js")),true);
  assert.throws(()=>buildCandidate(out),/new directory/);
  assert.throws(()=>buildCandidate(resolve(process.cwd(),"unsafe-preview")),/new directory/);
 }finally{rmSync(tmp,{recursive:true,force:true});}
});
