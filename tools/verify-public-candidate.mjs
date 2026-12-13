// Independent, read-only verification of an already built/extracted public preview.
import {readFileSync,lstatSync,readdirSync,realpathSync} from "node:fs";
import {resolve,join} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {candidateInventory} from "./build-public-candidate.mjs";
const digest=b=>createHash("sha256").update(b).digest("hex");
const require=(v,m)=>{if(!v)throw Error(m);};
function directory(path){
 const s=lstatSync(path);require(s.isDirectory()&&!s.isSymbolicLink(),"Not a regular directory: "+path);
}
function regular(path){
 const s=lstatSync(path);require(s.isFile()&&!s.isSymbolicLink(),"Not a regular file: "+path);return s;
}
export function verifyPublicCandidate(input){
 const root=resolve(input);directory(root);
 require(realpathSync(root)===root,"Candidate must not traverse symbolic links");
 assert.deepEqual(readdirSync(root).sort(),["candidate-manifest.json","site"],"Unexpected files at candidate root");
 const manifestPath=join(root,"candidate-manifest.json");regular(manifestPath);
 const manifestBytes=readFileSync(manifestPath),manifest=JSON.parse(manifestBytes.toString("utf8"));
 // Derive the expected manifest from checked-out, canonical source. An edited
 // package cannot pass merely by rewriting its own list of hashes.
 const expected=candidateInventory();
 assert.deepEqual(manifest,expected,"Candidate manifest differs from canonical source inventory");
 const site=join(root,"site");directory(site);
 const entries=new Map(expected.files.map(row=>[row.path,row])),seen=new Set();
 function walk(dir,prefix=""){
  directory(dir);
  for(const name of readdirSync(dir)){
   const rel=prefix+name,path=join(dir,name),stat=lstatSync(path);
   require(!stat.isSymbolicLink(),"Symbolic link rejected: "+rel);
   if(stat.isDirectory()){
    require([...entries.keys()].some(k=>k.startsWith(rel+"/")),"Unexpected directory: "+rel);
    walk(path,rel+"/");
   }else{
    regular(path);const row=entries.get(rel);
    require(row&&!seen.has(rel),"Unexpected or duplicate file: "+rel);
    require(stat.size===row.bytes,"Size mismatch: "+rel);
    require(digest(readFileSync(path))===row.sha256,"SHA-256 mismatch: "+rel);
    seen.add(rel);
   }
  }
 }
 walk(site);
 require(seen.size===entries.size,"Missing expected files: "+[...entries.keys()].filter(k=>!seen.has(k)).join(", "));
 return {schema:1,verification:"canonical-source-and-package-byte-match",version:expected.version,verifiedFiles:seen.size,totalBytes:expected.totalBytes,catalog:expected.catalog,manifestSha256:digest(manifestBytes),publicationApproved:false,productSalesEnabled:false,manualGates:["physical devices and actual published URL","independent scientific and rights review for new media","explicit deployment authorization and rollback check"]};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4||process.argv[2]!=="--from")throw Error("Usage: node tools/verify-public-candidate.mjs --from /path/to/extracted-preview");
 console.log(JSON.stringify(verifyPublicCandidate(process.argv[3]),null,2));
}
