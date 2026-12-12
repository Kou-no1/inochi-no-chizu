// Usage: node tools/extinct-preview/export-art-jobs.mjs --out <new-directory>
// Source-only handoff. This tool never generates, downloads or adopts artwork.
import {mkdir,writeFile,readdir} from "node:fs/promises";
import {resolve,relative,isAbsolute} from "node:path";
import {artHandoffManifest} from "./art-production-jobs.mjs";
const args=process.argv.slice(2);
if(args.length!==2||args[0]!=="--out"||!args[1])throw Error("Usage: node tools/extinct-preview/export-art-jobs.mjs --out <new-directory>");
const out=resolve(args[1]),repo=resolve(new URL("../../",import.meta.url).pathname);
const r=relative(repo,out);
// Keep production handoff away from the public source and asset directories.
if(!r||(!r.startsWith("..")&&!isAbsolute(r)))throw Error("Choose a new output directory outside the repository.");
try{await mkdir(out);}catch(e){if(e.code!=="EEXIST")throw e;if((await readdir(out)).length)throw Error("Refusing to overwrite non-empty output directory.");}
const manifest=artHandoffManifest();
for(const j of manifest.jobs){
 const lines=[j.prompt,"","参照資料",...j.sourceRefs.map(s=>s.institution+" / "+s.title+" / "+s.url),"","形態校正",...j.checklist.map(t=>"[ ] "+t.label+"："+t.guide),"","不確実性："+j.uncertainty,"","科学・権利独立審査前／公開・販売不可"];
 await writeFile(resolve(out,j.jobId+".txt"),lines.join("\n"),{flag:"wx"});
}
await writeFile(resolve(out,"manifest.json"),JSON.stringify(manifest,null,2),{flag:"wx"});
console.log(JSON.stringify({candidateCount:manifest.candidateCount,missingCount:manifest.missingCount,dimensionTargetCount:manifest.dimensionTargetCount,out,publicationApproved:false,saleApproved:false}));
