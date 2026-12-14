import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,rmSync,mkdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {makeArtReviewPacket} from "../tools/extinct-preview/reconstruction-plans.mjs";
import {verifyOriginalPairs} from "../tools/extinct-preview/verify-review-originals.mjs";
// Header-only synthetic fixture, not a decoded image or a real artwork.
function fixture(){
 const b=Buffer.alloc(45);b.set([137,80,78,71,13,10,26,10]);b.writeUInt32BE(13,8);b.write("IHDR",12);b.writeUInt32BE(1536,16);b.writeUInt32BE(1024,20);b[24]=8;b[25]=2;b.write("IEND",37);return b;
}
test("verify review-only pair, reject extra images, tampered bytes and approval",()=>{
 const root=mkdtempSync(join(tmpdir(),"inochi-review-originals-")),b=fixture(),file={name:"dodo-original.png",mime:"image/png",width:1536,height:1024,bytes:b.length,sha256:createHash("sha256").update(b).digest("hex")};
 const inv=[{entryId:"extinct-dodo",fileName:file.name,width:file.width,height:file.height,bytes:file.bytes,sha256:file.sha256,generation:"synthetic header fixture",reviewNote:"technical test only"}];
 const packet=makeArtReviewPacket(inv[0].entryId,{file}),img=join(root,file.name),json=join(root,"dodo-art-review.json");
 try{
  writeFileSync(img,b);writeFileSync(json,JSON.stringify(packet));
  const p=verifyOriginalPairs(root,inv);assert.equal(p.verifiedOriginals,1);assert.equal(p.rows[0].ppi,237);assert.equal(p.publicationApproved,false);assert.equal(p.saleApproved,false);
  mkdirSync(join(root,"extra"));writeFileSync(join(root,"extra","another.png"),b);assert.throws(()=>verifyOriginalPairs(root,inv),/Unexpected original/);rmSync(join(root,"extra"),{recursive:true});
  const changed=Buffer.from(b);changed[24]^=1;writeFileSync(img,changed);assert.throws(()=>verifyOriginalPairs(root,inv),/fingerprint mismatch/);writeFileSync(img,b);
  writeFileSync(json,JSON.stringify({...packet,saleApproved:true}));assert.throws(()=>verifyOriginalPairs(root,inv));writeFileSync(json,JSON.stringify(packet));
  assert.equal(verifyOriginalPairs(root,inv).verifiedOriginals,1);
 }finally{rmSync(root,{recursive:true,force:true});}
});
