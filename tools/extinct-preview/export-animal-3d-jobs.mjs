// Export model-specific production instructions only; no models are created.
import {mkdir,writeFile,realpath} from "node:fs/promises";
import {resolve,relative,isAbsolute,dirname,basename,join} from "node:path";
import {fileURLToPath} from "node:url";
import {animalModelJobs,existingScanReference,MODEL_BUDGET,modelJobMarkdown} from "./animal-3d-production-jobs.mjs";
const args=process.argv.slice(2);
if(args.length!==2||args[0]!=="--out")throw Error("Usage: node tools/extinct-preview/export-animal-3d-jobs.mjs --out /new-directory");
const path=resolve(args[1]),parent=await realpath(dirname(path)),target=join(parent,basename(path)),repo=await realpath(fileURLToPath(new URL("../../",import.meta.url))),rel=relative(repo,target);
if(!rel||!(rel===".."||rel.startsWith("../")||rel.startsWith("..\\")||isAbsolute(rel)))throw Error("Choose a new output folder outside the repository");
await mkdir(target);
for(const j of animalModelJobs)await writeFile(join(target,j.modelId+".txt"),j.prompt+"\n\n不確実性："+j.uncertainty+"\n",{flag:"wx"});
await writeFile(join(target,"all-model-briefs.md"),modelJobMarkdown(),{flag:"wx"});
await writeFile(join(target,"manifest.json"),JSON.stringify({schema:1,version:"123-1",assetCount:0,jobCount:animalModelJobs.length,budget:MODEL_BUDGET,jobs:animalModelJobs,existingScanReference,publicationApproved:false,saleApproved:false},null,2)+"\n",{flag:"wx"});
console.log("12 independent model jobs, no adopted assets.");
