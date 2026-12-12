import {readFileSync,writeFileSync,existsSync,lstatSync,realpathSync,mkdirSync,copyFileSync,rmSync} from "node:fs";
import {resolve,relative,dirname,sep,isAbsolute} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {species} from "../data.mjs";
import {dangerEntries} from "../danger-data.mjs";
import {localMedia} from "../local-media.mjs";
import {stageArt} from "../stage-art.mjs";
import {premiumVolume} from "../premium-data.mjs";
import {publishedArticle} from "../premium.mjs";

const root=realpathSync(fileURLToPath(new URL("../",import.meta.url)));
const inside=(base,p)=>{const rel=relative(base,p);return rel===""||(!isAbsolute(rel)&&rel!==".."&&!rel.startsWith(".."+sep));};
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const allowed=p=>/^(?:[a-z0-9][a-z0-9-]*\.mjs|index\.html|style\.css|sw\.js|manifest\.webmanifest|icon\.svg|\.nojekyll|assets\/photos\/[a-z0-9-]+-(?:card|zoom)\.webp|assets\/stages\/[a-z0-9-]+\.webp)$/.test(p);
function localPath(p){
 if(typeof p!=="string"||!p.startsWith("./")||!allowed(p.slice(2)))throw Error("unexpected runtime path");
 return p.slice(2);
}
function load(p){return readFileSync(resolve(root,p),"utf8");}
export function candidateInventory(){
 const sw=load("sw.js"),shell=sw.match(/const SHELL=(\[[^\n]*?),\.\.\.CARD_PATHS\];/),photos=sw.match(/const PHOTO_SHELL=(\[[^\n]*?\]);/);
 if(!shell||!photos)throw Error("runtime inventory not found");
 const photoPaths=JSON.parse(photos[1]),shellPaths=JSON.parse(shell[1]+"]").filter(x=>x!=="./");
 const paths=[...shellPaths,...photoPaths].map(localPath);
 if(new Set(paths).size!==paths.length)throw Error("duplicate runtime file");
 // The service worker is a deployment entry point, not its own precache resource.
 for(const path of ["sw.js",".nojekyll"])if(!paths.includes(path))paths.push(path);
 const files=new Set(paths);
 const all=[...species,...dangerEntries];
 if(new Set(all.map(e=>e.id)).size!==all.length)throw Error("duplicate catalog id");
 const indexBytes=readFileSync(resolve(root,"assets/photo-index.json"));
 const index=JSON.parse(indexBytes),stages=JSON.parse(load("assets/stage-art-index.json"));
 if(JSON.stringify(index)!==JSON.stringify(localMedia)||JSON.stringify(stages)!==JSON.stringify(stageArt))throw Error("runtime media ledger mismatch");
 const photoDigest=sha(indexBytes).slice(0,12);
 if(!sw.includes('const CACHE="inochi-no-chizu-shell-v21-'+photoDigest+'";'))throw Error("shell version and photo digest mismatch");
 const expected=new Map();
 for(const [id,m] of Object.entries(index)){
  if(!all.some(e=>e.id===id)||m.status!=="licensed-reference"||m.local!==true||!m.author||!m.source||!m.licenseUrl)throw Error("unregistered photo");
  for(const [kind,v] of Object.entries(m.variants)){
   const path=localPath(v.path);
   if(!["card","zoom"].includes(kind)||path!=="assets/photos/"+id+"-"+kind+".webp"||expected.has(path))throw Error("invalid photo variant");
   expected.set(path,v);
  }
 }
 const actualPhotos=new Set(photoPaths.map(localPath));
 if(actualPhotos.size!==expected.size||[...expected.keys()].some(x=>!actualPhotos.has(x)))throw Error("photo inventory mismatch");
 for(const v of Object.values(stages)){const path=localPath(v.path);if(!files.has(path)||expected.has(path))throw Error("stage inventory mismatch");expected.set(path,v);}
 if(premiumVolume.publicationApproved!==false||premiumVolume.releaseArticle!==null||publishedArticle()!==null)throw Error("sales must remain disabled for this candidate");
 for(const required of ["index.html","style.css","app.mjs","navigation.mjs","sw.js","manifest.webmanifest","icon.svg"])if(!files.has(required))throw Error("missing app entry: "+required);
 const report=[];
 for(const path of [...files].sort()){
  if(!allowed(path))throw Error("private path rejected");
  const absolute=resolve(root,path),stat=lstatSync(absolute);
  if(!stat.isFile()||!inside(root,realpathSync(absolute)))throw Error("invalid runtime file");
  const bytes=readFileSync(absolute),digest=sha(bytes),v=expected.get(path);
  if(v&&(digest!==v.sha256||bytes.length!==v.bytes||bytes.toString("ascii",0,4)!=="RIFF"||bytes.toString("ascii",8,12)!=="WEBP"))throw Error("media bytes mismatch: "+path);
  if(path.endsWith(".mjs")){
   const text=bytes.toString("utf8");
   for(const m of text.matchAll(/(?:from\s*|import\s*\(\s*|import\s+)["'](\.\/[^"']+)["']/g)){
    if(!files.has(localPath(m[1])))throw Error("module dependency missing: "+m[1]);
   }
  }
  report.push({path,bytes:bytes.length,sha256:digest});
 }
 return {schema:1,mode:"preview-only",publicationApproved:false,productSalesEnabled:false,version:"0.21.0",catalog:{total:all.length,endemic:species.length,danger:dangerEntries.length,photos:Object.keys(index).length,environmentArt:Object.keys(stages).length},files:report,totalBytes:report.reduce((n,r)=>n+r.bytes,0)};
}
export function buildCandidate(output){
 const out=resolve(output),parent=realpathSync(dirname(out));
 if(inside(root,out)||inside(root,resolve(parent,out.split(sep).at(-1)))||existsSync(out))throw Error("new directory outside repository required");
 const report=candidateInventory();
 mkdirSync(out);
 try{
  const site=resolve(out,"site");mkdirSync(site);
  for(const row of report.files){const dest=resolve(site,row.path);mkdirSync(dirname(dest),{recursive:true});copyFileSync(resolve(root,row.path),dest);if(sha(readFileSync(dest))!==row.sha256)throw Error("copy hash mismatch");}
  writeFileSync(resolve(out,"candidate-manifest.json"),JSON.stringify(report,null,2)+"\n",{flag:"wx"});
 }catch(e){rmSync(out,{recursive:true,force:true});throw e;}
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4||process.argv[2]!=="--out")throw Error("Usage: node tools/build-public-candidate.mjs --out /new/preview");
 const r=buildCandidate(process.argv[3]);console.log(JSON.stringify({mode:r.mode,publicationApproved:false,files:r.files.length,totalBytes:r.totalBytes,catalog:r.catalog}));
}
