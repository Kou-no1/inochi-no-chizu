// Phase119: revision intake, never replaces an original or grants approval.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync,lstatSync,realpathSync} from "node:fs";
import {resolve,join,dirname,relative,isAbsolute,basename} from "node:path";
import {fileURLToPath} from "node:url";
import {artCandidateInventory} from "./art-production-jobs.mjs";
import {verifyOriginalPairs} from "./verify-review-originals.mjs";
import {parseReviewPacket,MAX_PACKET_BYTES} from "./reconstruction-print-model.mjs";
import {makeArtReviewPacket,MAX_ART_BYTES} from "./reconstruction-plans.mjs";
import {inspectRasterHeader} from "./reconstruction-raster.mjs";
import {createReviewForm} from "./independent-review-handoff.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex");
const require=(x,m)=>{if(!x)throw Error(m);};
const text=(x,n=1200)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const digest=x=>typeof x==="string"&&/^[0-9a-f]{64}$/.test(x);
const exact=(x,keys)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).sort().join(",")===[...keys].sort().join(",");
function readRegular(path,max){
 const s=lstatSync(path);require(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max,"invalid input file");
 return readFileSync(path);
}
export function revisionRequestTemplate(raw,proof){
 require(typeof raw==="string"&&proof&&sha(Buffer.from(raw,"utf8"))===proof.reviewSha256,"previous packet hash mismatch");
 const p=parseReviewPacket(raw);
 require(p.entryId===proof.entryId&&p.file.name===proof.original&&p.file.sha256===proof.sha256&&p.file.width===proof.width&&p.file.height===proof.height,"previous original proof mismatch");
 return {schema:1,version:"119-1",entryId:p.entryId,previousOriginalSha256:p.file.sha256,previousReviewSha256:proof.reviewSha256,candidateSha256:"",revisionSummary:"",generation:"",sourceSize:"",upscale:"",publicationApproved:false,saleApproved:false};
}
export function prepareRevision(raw,proof,request,bytes,knownHashes=artCandidateInventory.map(x=>x.sha256)){
 const baseline=revisionRequestTemplate(raw,proof),p=parseReviewPacket(raw);
 require(exact(request,Object.keys(baseline))&&request.schema===1&&request.version==="119-1"&&request.entryId===baseline.entryId&&request.previousOriginalSha256===baseline.previousOriginalSha256&&request.previousReviewSha256===baseline.previousReviewSha256&&request.publicationApproved===false&&request.saleApproved===false,"revision request does not match original or pending state");
 require(digest(request.candidateSha256)&&[request.revisionSummary,request.generation,request.sourceSize,request.upscale].every(x=>text(x)),"candidate hash and revision/production notes required");
 require(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=MAX_ART_BYTES,"invalid replacement bytes");
 const hash=sha(bytes);require(hash===request.candidateSha256,"replacement hash mismatch");
 require(hash!==p.file.sha256&&!knownHashes.includes(hash),"same or reused original cannot be a revision");
 const h=inspectRasterHeader(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 require(h.mime==="image/png","revision requires static PNG");
 const file={name:p.file.name,mime:h.mime,bytes:bytes.length,width:h.width,height:h.height,sha256:hash};
 // Never inherit old check statuses, reviewer identity or decisions.
 // Old findings are retained separately in the immutable prior packet.
 const packet=makeArtReviewPacket(p.entryId,{file,notes:request.revisionSummary,generation:request.generation,sourceSize:request.sourceSize,upscale:request.upscale});
 const packetRaw=JSON.stringify(packet,null,2)+"\n",reviewName=file.name.replace(/-original\.png$/,"-art-review.json");
 const form=createReviewForm(packetRaw,{entryId:p.entryId,original:file.name,sha256:hash,review:reviewName,reviewSha256:sha(packetRaw),width:file.width,height:file.height});
 return {packet,packetRaw,form,revision:{schema:1,version:"119-1",mode:"proposed-revision-only",entryId:p.entryId,previousOriginalSha256:p.file.sha256,previousReviewSha256:proof.reviewSha256,candidateOriginalSha256:hash,candidateReviewSha256:sha(packetRaw),previousChecks:p.checklist,previousNotes:p.notes,revisionSummary:request.revisionSummary,requiresNewScienceReview:true,requiresNewRightsReview:true,decodedImageVerified:false,subjectIdentityVerified:false,publicationApproved:false,saleApproved:false}};
}
function newDirectoryOutsideRepo(out,source){
 const path=resolve(out),parent=realpathSync(dirname(path)),repo=realpathSync(fileURLToPath(new URL("../../",import.meta.url))),target=join(parent,basename(path)),rel=relative(repo,target);
 require(rel&&(rel===".."||rel.startsWith("../")||rel.startsWith("..\\")||isAbsolute(rel)),"choose a new output folder outside the repository");
 const sourceRelative=relative(realpathSync(source),target);
 require(sourceRelative&&(sourceRelative===".."||sourceRelative.startsWith("../")||sourceRelative.startsWith("..\\")||isAbsolute(sourceRelative)),"choose output outside the original review pack");
 mkdirSync(target);return target;
}
export function exportRevisionRequests(input,out){
 const root=resolve(input),proof=verifyOriginalPairs(root);
 const templates=proof.rows.map(r=>revisionRequestTemplate(readRegular(join(root,r.review),MAX_PACKET_BYTES).toString("utf8"),r));
 const dir=newDirectoryOutsideRepo(out,root);
 for(const t of templates)writeFileSync(join(dir,t.entryId+".json"),JSON.stringify(t,null,2)+"\n",{flag:"wx"});
 return {schema:1,mode:"blank-revision-requests",count:templates.length,publicationApproved:false,saleApproved:false};
}
export function stageRevision(input,requestPath,candidatePath,out){
 const root=resolve(input),proof=verifyOriginalPairs(root);
 const request=JSON.parse(readRegular(requestPath,MAX_PACKET_BYTES).toString("utf8"));
 const row=proof.rows.find(r=>r.entryId===request.entryId);require(row,"only existing candidate slots can be revised here");
 const raw=readRegular(join(root,row.review),MAX_PACKET_BYTES).toString("utf8"),old=readRegular(join(root,row.original),MAX_ART_BYTES),bytes=readRegular(candidatePath,MAX_ART_BYTES);
 require(sha(old)===row.sha256,"previous original changed");
 const result=prepareRevision(raw,row,request,bytes,proof.rows.map(r=>r.sha256));
 const target=newDirectoryOutsideRepo(out,root),previous=join(target,"previous"),candidate=join(target,"candidate");
 mkdirSync(previous);mkdirSync(candidate);
 writeFileSync(join(previous,row.original),old,{flag:"wx"});writeFileSync(join(previous,row.review),raw,{flag:"wx"});
 writeFileSync(join(candidate,row.original),bytes,{flag:"wx"});writeFileSync(join(candidate,row.review),result.packetRaw,{flag:"wx"});
 writeFileSync(join(candidate,"independent-review.json"),JSON.stringify(result.form,null,2)+"\n",{flag:"wx"});
 writeFileSync(join(target,"revision.json"),JSON.stringify(result.revision,null,2)+"\n",{flag:"wx"});
 return result.revision;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const a=process.argv.slice(2);
 if(a.length===4&&a[0]==="--from"&&a[2]==="--templates")console.log(JSON.stringify(exportRevisionRequests(a[1],a[3]),null,2));
 else if(a.length===8&&a[0]==="--from"&&a[2]==="--request"&&a[4]==="--candidate"&&a[6]==="--out")console.log(JSON.stringify(stageRevision(a[1],a[3],a[5],a[7]),null,2));
 else throw Error("Usage: --from /extracted-pack --templates /new-dir OR --from /extracted-pack --request /filled.json --candidate /new.png --out /new-dir");
}
