// Phase118: file-specific review forms, not authenticated approvals.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync,readdirSync,realpathSync,lstatSync} from "node:fs";
import {resolve,join,relative,isAbsolute,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
import {verifyOriginalPairs} from "./verify-review-originals.mjs";
import {parseReviewPacket,layoutResolution,MAX_PACKET_BYTES} from "./reconstruction-print-model.mjs";
const hash=b=>createHash("sha256").update(b).digest("hex");
const req=(v,m)=>{if(!v)throw Error(m);};
const scienceStates=["pending","consistent-with-cited-evidence","revision-required","insufficient-evidence"];
const rightsStates=["pending","documented","restricted","insufficient-evidence"];
const rightsCriteria=Object.freeze([
 {id:"provenance",label:"原画の制作・加工履歴",guide:"生成条件、使用モデル、元の解像度、加工履歴を実ファイルと照合する。"},
 {id:"references",label:"参照・使用素材の個別権利",guide:"参照のみと実際に転載・加工した素材を区別し、個別の利用条件を確認する。"},
 {id:"distribution",label:"想定配布範囲の利用条件",guide:"Web公開・有料PDF・家庭・教室利用の条件をそれぞれ確認する。"},
 {id:"credit",label:"出典・クレジット・生成表示",guide:"実物写真と誤認させない表示、必要な帰属表示・権利表示を確認する。"}
]);
const blank=(id,label,guide)=>({id,label,guide,status:"pending",evidence:[],note:""});
const bounded=(x,n)=>typeof x==="string"&&x.length<=n;
function validDate(d){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;
 const t=new Date(d+"T00:00:00Z");return Number.isFinite(t.valueOf())&&t.toISOString().slice(0,10)===d;
}
function validEvidence(r){
 if(!r||Object.keys(r).sort().join(",")!=="detail,url"||!bounded(r.detail,1000)||!r.detail.trim()||!bounded(r.url,2000))return false;
 // A source locator may be a private document reference instead of a public
 // URL. This validator never fetches it or certifies the claim.
 if(r.url==="")return true;
 try{const u=new URL(r.url);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}
}
export function createReviewForm(raw,proof){
 req(typeof raw==="string"&&proof&&hash(Buffer.from(raw,"utf8"))===proof.reviewSha256,"review packet hash mismatch");
 const p=parseReviewPacket(raw);
 req(p.entryId===proof.entryId&&p.file.name===proof.original&&p.file.sha256===proof.sha256&&p.file.width===proof.width&&p.file.height===proof.height,"original proof mismatch");
 const compact=layoutResolution(p.file,"compact");
 return {schema:1,version:"118-1",mode:"independent-review-record-only",binding:{entryId:p.entryId,name:p.name,scientific:p.scientific,original:p.file.name,originalSha256:p.file.sha256,reviewPacket:proof.review,reviewSha256:proof.reviewSha256,width:p.file.width,height:p.file.height,largePpi:p.printResolution.ppi,compactPpi:compact.ppi},context:{sourceRefs:p.sourceRefs,uncertainty:p.uncertainty,priorChecks:p.checklist,priorNotes:p.notes,generation:p.generation,sourceSize:p.sourceSize,upscale:p.upscale},science:{reviewerReference:"",reviewDate:"",checks:p.checklist.map(t=>blank(t.id,t.label,t.guide))},rights:{reviewerReference:"",reviewDate:"",checks:rightsCriteria.map(t=>blank(t.id,t.label,t.guide))},publicationApproved:false,saleApproved:false};
}
function evaluateTrack(track,baseline,allowed,completed){
 req(track&&Object.keys(track).sort().join(",")==="checks,reviewDate,reviewerReference"&&bounded(track.reviewerReference,200)&&bounded(track.reviewDate,10)&&Array.isArray(track.checks)&&track.checks.length===baseline.checks.length,"invalid review track");
 let pending=0,issues=0,positive=0;
 track.checks.forEach((c,i)=>{
  const t=baseline.checks[i];
  req(c&&Object.keys(c).sort().join(",")==="evidence,guide,id,label,note,status"&&c.id===t.id&&c.label===t.label&&c.guide===t.guide&&allowed.includes(c.status)&&bounded(c.note,1600)&&Array.isArray(c.evidence)&&c.evidence.length<=8&&c.evidence.every(validEvidence),"invalid or changed review check");
  if(c.status==="pending"){pending++;return;}
  req(c.note.trim()&&c.evidence.length>0,"decisions require a note and evidence locator");
  if(c.status===completed)positive++;else issues++;
 });
 if(pending!==track.checks.length)req(track.reviewerReference.trim()&&validDate(track.reviewDate),"reviewer reference and valid date required for recorded decisions");
 else if(track.reviewDate)req(validDate(track.reviewDate),"invalid review date");
 return {pending,issues,positive,total:track.checks.length,allChecksRecorded:pending===0,noIssuesRecorded:pending===0&&issues===0};
}
export function validateReviewForm(form,baseline){
 req(form&&Object.keys(form).sort().join(",")===Object.keys(baseline).sort().join(",")&&form.schema===1&&form.version==="118-1"&&form.mode==="independent-review-record-only"&&form.publicationApproved===false&&form.saleApproved===false,"invalid review envelope or approval flag");
 assert.deepEqual(form.binding,baseline.binding,"image or packet binding changed");
 assert.deepEqual(form.context,baseline.context,"reference or production context changed");
 const science=evaluateTrack(form.science,baseline.science,scienceStates,"consistent-with-cited-evidence");
 const rights=evaluateTrack(form.rights,baseline.rights,rightsStates,"documented");
 return {entryId:form.binding.entryId,originalSha256:form.binding.originalSha256,science,rights,allChecksRecorded:science.allChecksRecorded&&rights.allChecksRecorded,noIssuesRecorded:science.noIssuesRecorded&&rights.noIssuesRecorded,reviewerIdentityVerified:false,scientificTruthVerified:false,rightsPermissionVerified:false,publicationApproved:false,saleApproved:false};
}
function readRegular(path,limit=MAX_PACKET_BYTES){
 const s=lstatSync(path);req(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=limit,"invalid review file: "+path);return readFileSync(path,"utf8");
}
function baseForms(input){
 const proof=verifyOriginalPairs(input);
 return proof.rows.map(r=>createReviewForm(readRegular(join(resolve(input),r.review)),r));
}
function outputFolder(out){
 const path=resolve(out),parent=realpathSync(dirname(path)),repo=realpathSync(fileURLToPath(new URL("../../",import.meta.url))),target=join(parent,path.split(/[\\/]/).at(-1)),rel=relative(repo,target);
 req(rel&&(rel===".."||rel.startsWith("../")||rel.startsWith("..\\")||isAbsolute(rel)),"choose output outside the repository");
 mkdirSync(target);return target;
}
export function exportIndependentReviewForms(input,out){
 const forms=baseForms(input),folder=outputFolder(out);
 for(const form of forms)writeFileSync(join(folder,form.binding.entryId+".json"),JSON.stringify(form,null,2)+"\n",{flag:"wx"});
 const summary={schema:1,mode:"blank-independent-review-forms",candidateCount:forms.length,forms:forms.map(f=>({entryId:f.binding.entryId,file:f.binding.entryId+".json",sha256:f.binding.originalSha256})),publicationApproved:false,saleApproved:false};
 writeFileSync(join(folder,"manifest.json"),JSON.stringify(summary,null,2)+"\n",{flag:"wx"});return summary;
}
export function verifyIndependentReviewForms(input,returned){
 const forms=baseForms(input),folder=resolve(returned),st=lstatSync(folder);
 req(st.isDirectory()&&!st.isSymbolicLink()&&realpathSync(folder)===folder,"invalid returned review folder");
 const allowed=new Set(forms.map(f=>f.binding.entryId+".json"));
 for(const file of readdirSync(folder))req(allowed.has(file)||file==="manifest.json","unexpected review file");
 const rows=forms.map(f=>validateReviewForm(JSON.parse(readRegular(join(folder,f.binding.entryId+".json"))),f));
 return {schema:1,mode:"review-record-structure-check",rows,allChecksRecorded:rows.every(r=>r.allChecksRecorded),noIssuesRecorded:rows.every(r=>r.noIssuesRecorded),reviewerIdentityVerified:false,publicationApproved:false,saleApproved:false,limits:["does not authenticate a reviewer","does not verify evidence truth or legal permission","does not grant release"]};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [from,input,mode,target]=process.argv.slice(2);
 req(process.argv.length===6&&from==="--from"&&["--out","--reviews"].includes(mode)&&input&&target,"Usage: node tools/extinct-preview/independent-review-handoff.mjs --from /extracted-pack --out /new-directory OR --reviews /returned-forms");
 console.log(JSON.stringify(mode==="--out"?exportIndependentReviewForms(input,target):verifyIndependentReviewForms(input,target),null,2));
}
