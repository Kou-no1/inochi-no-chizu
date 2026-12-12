import test from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "../data.mjs";
import {localMedia} from "../local-media.mjs";
const read=p=>JSON.parse(readFileSync(new URL("../"+p,import.meta.url),"utf8"));
test("actual reviewed photos remain distinct from the public catalog",()=>{
 const r=read("tools/photo-evidence-phase91.json"),plan=read("tools/photo-candidates-phase87.json");
 assert.equal(r.releaseAllowed,false);assert.equal(r.reviewedItems,3);assert.equal(r.verifiedWebPFiles,6);
 assert.match(r.archiveSHA256,/^[0-9a-f]{64}$/);
 for(const row of r.items){
  const c=plan.photos.find(x=>x.id===row.id),e=species.find(x=>x.id===row.id);
  assert.ok(c&&e);assert.equal(row.scientific,e.scientific);assert.equal(row.author,c.author);assert.ok(c.licenses.includes(row.license));
  assert.ok(!localMedia[row.id]);assert.equal(row.releaseAllowed,false);
  for(const k of ["independentIdentification","rightsFinal","locationFinal","publicationApproval"])assert.equal(row[k],"pending");
  for(const [kind,v] of Object.entries(row.variants)){assert.equal(v.path,"./assets/photos/"+row.id+"-"+kind+".webp");assert.match(v.sha256,/^[0-9a-f]{64}$/);assert.ok(v.width>0&&v.height>0&&v.bytes>0);}
 }
 assert.equal(Object.keys(localMedia).length,77);
});
