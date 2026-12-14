// Review-only original verification. Checks exact inventory bytes, PNG
// structure and canonical review metadata. No approval, upload or decoding.
import {readFileSync,lstatSync,readdirSync,realpathSync} from "node:fs";
import {resolve,join} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {artCandidateInventory,validateInventory} from "./art-production-jobs.mjs";
import {parseReviewPacket,bindPrintCandidate,MAX_PACKET_BYTES} from "./reconstruction-print-model.mjs";
import {inspectRasterHeader} from "./reconstruction-raster.mjs";
import {MAX_ART_BYTES} from "./reconstruction-plans.mjs";
const digest=b=>createHash("sha256").update(b).digest("hex");
const req=(v,m)=>{if(!v)throw Error(m);};
function regularRead(path,limit){
 const s=lstatSync(path);req(s.isFile()&&!s.isSymbolicLink(),"Not a regular file: "+path);req(s.size>0&&s.size<=limit,"File size outside limit: "+path);return readFileSync(path);
}
export function verifyOriginalPairs(input,inventory=artCandidateInventory){
 validateInventory(inventory);
 const root=resolve(input),st=lstatSync(root);
 req(st.isDirectory()&&!st.isSymbolicLink()&&realpathSync(root)===root,"Choose an extracted regular directory");
 const expected=new Set(inventory.flatMap(r=>[r.fileName,r.fileName.replace(/-original\.png$/,"-art-review.json")]));
 // Do not trust extra images even in a subdirectory. Other package files
 // (PDFs and handoff text) are not scientifically or legally verified here.
 function walk(dir,prefix=""){
  for(const name of readdirSync(dir)){
   const rel=prefix+name,path=join(dir,name),s=lstatSync(path);
   req(!s.isSymbolicLink(),"Symbolic link rejected: "+rel);
   if(s.isDirectory()){walk(path,rel+"/");continue;}
   req(s.isFile(),"Unexpected special file: "+rel);
   if(/\.(?:png|jpe?g|webp|gif|avif|svg|bmp|tiff?)$/i.test(name)||/-art-review\.json$/i.test(name))req(expected.has(rel),"Unexpected original or review record: "+rel);
  }
 }
 walk(root);
 const rows=inventory.map(r=>{
  const bytes=regularRead(join(root,r.fileName),MAX_ART_BYTES);
  req(bytes.length===r.bytes&&digest(bytes)===r.sha256,"Original fingerprint mismatch: "+r.fileName);
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),h=inspectRasterHeader(buffer);
  req(h.mime==="image/png"&&h.width===r.width&&h.height===r.height,"Original header mismatch: "+r.fileName);
  const jsonName=r.fileName.replace(/-original\.png$/,"-art-review.json");
  const raw=regularRead(join(root,jsonName),MAX_PACKET_BYTES);
  const packet=parseReviewPacket(raw.toString("utf8"));
  const file={name:r.fileName,mime:h.mime,width:h.width,height:h.height,bytes:bytes.length,sha256:digest(bytes)};
  req(packet.file.name===r.fileName,"Review filename mismatch");
  const bound=bindPrintCandidate(r.entryId,packet,file);
  assert.equal(bound.publicationApproved,false);assert.equal(bound.saleApproved,false);
  return {entryId:r.entryId,original:r.fileName,review:jsonName,sha256:file.sha256,reviewSha256:digest(raw),width:file.width,height:file.height,ppi:bound.printResolution.ppi,scienceReview:"pending-independent",rightsReview:"pending-file-specific"};
 });
 return {schema:1,mode:"review-original-fingerprint-and-header-check",verifiedOriginals:rows.length,rows,publicationApproved:false,saleApproved:false,limits:["not image decoding or visual subject identification","not PDF inspection","not independent scientific or rights approval"]};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4||process.argv[2]!=="--from")throw Error("Usage: node tools/extinct-preview/verify-review-originals.mjs --from /path/to/extracted-review-pack");
 console.log(JSON.stringify(verifyOriginalPairs(process.argv[3]),null,2));
}
