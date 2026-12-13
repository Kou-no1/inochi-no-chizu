import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {resolve,extname} from "node:path";
import {chromium,webkit} from "playwright";
import {backupKeys,makeJournalRecord} from "../journal-model.mjs";
import {PHOTO_COMPARISON_KEY} from "../photo-comparison-model.mjs";

const [engine,baselinePath,candidatePath,output,mode]=process.argv.slice(2);
assert.ok(mode===undefined||(mode==="upgrade-only"&&engine==="chromium"),"invalid stability test mode");
assert.ok(["chromium","webkit"].includes(engine)&&baselinePath&&candidatePath&&output,"Usage: node tools/phase101-stability.mjs chromium|webkit BASELINE_DIR CANDIDATE_DIR OUTPUT_DIR");
const out=resolve(output);await mkdir(out,{recursive:true});
const load=async dir=>{
 const manifest=JSON.parse(await readFile(resolve(dir,"candidate-manifest.json"),"utf8"));
 return {dir:resolve(dir,"site"),manifest,paths:new Set(manifest.files.map(f=>f.path))};
};
const baseline=await load(baselinePath),candidate=await load(candidatePath);
assert.ok(["0.20.0","0.21.0"].includes(baseline.manifest.version),"unsupported baseline");
const baselineVersion=baseline.manifest.version,baselineShell=baselineVersion==="0.21.0"?"v21":"v20",upgradeName="actual-"+baselineShell+"-to-v23";
assert.equal(candidate.manifest.version,"0.23.0");
assert.equal(candidate.manifest.catalog.photos,77);
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".svg":"image/svg+xml",".webmanifest":"application/manifest+json"};
let serving=candidate,requests=[],originUnavailable=false,blockedRequests=0;
const server=createServer(async(req,res)=>{
 try{
  if(originUnavailable){blockedRequests++;req.socket.destroy();return;}
 const url=new URL(req.url,"http://127.0.0.1"),path=url.pathname==="/"?"index.html":decodeURIComponent(url.pathname.slice(1));
  const build=serving;
  if(req.method!=="GET"||!build.paths.has(path)){res.writeHead(404).end();return;}
  const bytes=await readFile(resolve(build.dir,path));
  requests.push({path,bytes:bytes.length,version:build.manifest.version,qualified:url.searchParams.has("__inochi_shell")});
  res.writeHead(200,{"Content-Type":mime[extname(path)]||"application/octet-stream","Cache-Control":"no-store","Content-Length":bytes.length}).end(bytes);
 }catch{res.writeHead(500).end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const root="http://127.0.0.1:"+server.address().port+"/";
const keys=backupKeys.map(([k])=>k);
const report={schema:1,mode:"isolated-local-test",engine,baseline:baseline.manifest.version,candidate:candidate.manifest.version,deviceEmulationOnly:true,productionChanged:false,results:[]};
const browser=await (engine==="webkit"?webkit:chromium).launch({headless:true});
const snapshot=page=>page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),keys);
const ready=page=>page.waitForFunction(()=>["left","right"].every(s=>{const im=document.getElementById("photo-compare-"+s+"-image");return im?.complete&&im.naturalWidth>0;}),null,{timeout:30000});
const compare=async page=>{await page.goto(root+"#compare/observe",{waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready(page);};
const controlled=page=>page.waitForFunction(()=>Boolean(navigator.serviceWorker?.controller),null,{timeout:60000});
const saved=page=>page.waitForFunction(()=>document.querySelector("#photo-compare-status")?.textContent.includes("この端末に保存しました。"),null,{timeout:20000});
const memo=page=>page.locator("#photo-compare-memo");
const stage=side=>"#photo-compare-"+side+"-stage";
const image=side=>"#photo-compare-"+side+"-image";
const reportError=e=>String(e?.stack||e);
async function exportNotes(page){
 const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#photo-compare-export").click()]);
 const file=await download.path();assert.ok(file,"download did not complete");
 const raw=await readFile(file,"utf8"),doc=JSON.parse(raw);
 assert.equal(doc.format,"inochi-photo-comparison");assert.equal(doc.dataset.length,77);assert.ok(!raw.includes("data:image/"));
 return {raw,doc};
}
async function importNotes(page,raw){
 await page.locator("#photo-compare-import-file").setInputFiles({name:"phase101-notes.json",mimeType:"application/json",buffer:Buffer.from(raw)});
 await page.waitForFunction(()=>document.querySelector("#photo-compare-status")?.textContent.includes("メモを読み込みました"),null,{timeout:20000});
}
function monitor(page){
 const errors=[];page.on("pageerror",e=>errors.push(String(e)));return errors;
}
async function mobile(profile,{noLocks=false}={}){
 const ctx=await browser.newContext({...profile.options,acceptDownloads:true});
 if(noLocks)await ctx.addInitScript(()=>Object.defineProperty(navigator,"locks",{value:undefined,configurable:true}));
 try{
  serving=candidate;
  let page=await ctx.newPage();const errors=monitor(page);
  await page.goto(root,{waitUntil:"domcontentloaded"});await page.locator(".museum-hero").waitFor();await controlled(page);
  const before=await snapshot(page),start=requests.length;
  await compare(page);
  const initialTransfer=requests.slice(start).reduce((sum,r)=>sum+r.bytes,0);
  assert.ok(initialTransfer<=2_000_000,"comparison additional HTTP response bytes exceed 2 MB: "+initialTransfer);
  const a=await page.locator(image("left")).boundingBox();
  await page.locator('#photo-compare-left-zoom [data-photo-zoom="4"]').tap();
  const b=await page.locator(image("left")).boundingBox();
  assert.ok(b.width>a.width*3.5,"4x image width");
  assert.ok(await page.locator(stage("left")).evaluate(el=>el.scrollWidth>el.clientWidth),"zoom should scroll horizontally");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"whole page must not overflow");
  for(const id of ["choose-left","choose-right","swap","link","export"]){
   const box=await page.locator("#photo-compare-"+id).boundingBox();assert.ok(box.width>=48&&box.height>=48,id+" touch area");
  }
  await page.locator("#photo-compare-choose-right").tap();await page.locator("#photo-compare-picker[open]").waitFor();
  await page.locator("#photo-compare-search").fill("ライチョウ");
  assert.equal(await page.locator("#photo-compare-picker [data-photo-pick]").count(),1);
  await page.locator("#photo-compare-picker-close").tap();
  assert.equal(await page.locator("#photo-compare-picker").evaluate(el=>el.open),false);
  const note="Phase101・"+profile.name+(noLocks?"・保存非対応":"")+" の観察メモ";
  await memo(page).fill(note);await page.locator("#photo-compare-swap").tap();
  assert.equal(await memo(page).inputValue(),note);
  const supportsLocks=await page.evaluate(()=>typeof navigator.locks?.request==="function");
  if(supportsLocks)await saved(page);
  else{assert.match(await page.locator("#photo-compare-storage").innerText(),/JSON/);assert.equal(await page.evaluate(k=>localStorage.getItem(k),PHOTO_COMPARISON_KEY),null);}
  const {raw,doc}=await exportNotes(page);assert.ok(doc.pairs.some(p=>p.memo===note));
  await page.screenshot({path:resolve(out,profile.name+(noLocks?"-no-locks":"")+".png"),animations:"disabled"});
  const offlineMethod=engine==="webkit"?"origin-unavailable-fresh-navigation":"context-offline-reload";
  if(engine==="webkit"){
   // The previous Linux WebKit run threw an internal error on context-offline
   // reload. Test real cache navigation independently of that emulation API.
   await page.reload({waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready(page);
   if(supportsLocks)assert.equal(await memo(page).inputValue(),note);
   originUnavailable=true;
   const blockedBefore=blockedRequests;
   assert.equal(await page.evaluate(async()=>{try{await fetch("./phase101-network-probe",{cache:"no-store"});return true;}catch{return false;}}),false,"origin probe must fail");
   assert.ok(blockedRequests>blockedBefore,"probe must reach the blocked origin");
   const responseStart=requests.length;
   await page.close();page=await ctx.newPage();page.on("pageerror",e=>errors.push(String(e)));
   await compare(page);await controlled(page);
   assert.equal(requests.length,responseStart,"no successful origin response during cached revisit");
  }else{
   await ctx.setOffline(true);await page.reload({waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready(page);
  }
  if(supportsLocks)assert.equal(await memo(page).inputValue(),note);
  else{assert.equal(await memo(page).inputValue(),"");await importNotes(page,raw);assert.equal(await memo(page).inputValue(),note);assert.equal(await page.evaluate(k=>localStorage.getItem(k),PHOTO_COMPARISON_KEY),null);}
  assert.deepEqual(await snapshot(page),before,"existing seven keys changed");
  assert.equal(errors.length,0,errors.join("\n"));
  return {name:profile.name+(noLocks?"-no-locks":""),status:"pass",supportsLocks,initialComparisonResponseBytes:initialTransfer,viewport:profile.options.viewport,touch:true,offline:true,offlineMethod,nativeWebKitOfflineReload:engine==="webkit"?"not-retested; prior internal error":null,notes:"JSON export verified; "+(supportsLocks?"reload persistence":"no local write, JSON recovery verified")};
 }finally{originUnavailable=false;await ctx.close();}
}
async function upgrade(){
 serving=baseline;
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,acceptDownloads:true});
 try{
  let page=await ctx.newPage();const errors=monitor(page);
  await page.goto(root,{waitUntil:"domcontentloaded"});await page.locator(".museum-hero").waitFor();await controlled(page);
  const record=makeJournalRecord("miyako-bitterling",{fact:"水辺を調べた",thought:"環境を守りたい",question:"貝について知りたい"},{id:"phase101-test",createdAt:"2026-12-12T00:00:00.000Z"});
  const fixtures=[
   {discovered:["miyako-bitterling"],notes:{"miyako-bitterling":"旧版の記録"},level:"standard",contrast:false},
   {favorites:["miyako-bitterling"],completed:[]},{missions:["rail-forest"],silhouettes:[]},{passed:[]},
   {schemaVersion:1,grade:""},{schemaVersion:1,completed:{}},{schemaVersion:1,records:[record]}
  ];
  await page.evaluate(({keys,fixtures})=>keys.forEach((k,i)=>localStorage.setItem(k,JSON.stringify(fixtures[i]))),{keys,fixtures});
  await page.reload({waitUntil:"domcontentloaded"});await page.locator(".museum-hero").waitFor();await controlled(page);
  const before=await snapshot(page);
  assert.ok(keys.every(k=>typeof before[k]==="string"),"all seven records seeded");
  const priorMemo="公開版から引き継ぐ写真観察メモ";
  if(baselineVersion==="0.21.0"){
   await compare(page);await memo(page).fill(priorMemo);await saved(page);
  }
  const priorPhotoRaw=await page.evaluate(k=>localStorage.getItem(k),PHOTO_COMPARISON_KEY);
  if(baselineVersion==="0.21.0"){assert.ok(priorPhotoRaw?.includes(priorMemo),"published comparison record must be saved before upgrade");}
  else assert.equal(priorPhotoRaw,null);
  const zoomPath="./assets/photos/amami-rabbit-zoom.webp",missingPath="./assets/photos/japanese-ptarmigan-zoom.webp";
  const old=await page.evaluate(async({zoomPath,missingPath,baselineShell})=>{
   const r=await fetch(zoomPath);if(!r.ok)throw Error("old zoom failed");
   await r.arrayBuffer();
   const all=await caches.keys(),shell=all.find(k=>new RegExp("^inochi-no-chizu-shell-"+baselineShell+"-[a-f0-9]{12}$").test(k)),zoom=all.find(k=>/^inochi-no-chizu-shell-v19-[a-f0-9]{12}-zoom$/.test(k));
   if(!shell||!zoom)throw Error("old caches missing");
   const z=await caches.open(zoom),saved=await z.match(new URL(zoomPath,location.href).href);
   if(!saved)throw Error("old zoom not cached");
   await z.delete(new URL(missingPath,location.href).href);
   await (await caches.open("phase101-unrelated-cache")).put(new URL("./test-only",location.href).href,new Response("unrelated"));
   window.phase101PageToken="same-page";
   window.phase101Controller=navigator.serviceWorker.controller;
   window.phase101ControllerChanged=false;
   navigator.serviceWorker.addEventListener("controllerchange",()=>{window.phase101ControllerChanged=navigator.serviceWorker.controller!==window.phase101Controller;});
   return {shell,zoom,bytes:(await saved.arrayBuffer()).byteLength,timeOrigin:performance.timeOrigin};
  },{zoomPath,missingPath,baselineShell});
  serving=candidate;
  await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
  // Await the boolean in Node on each attempt. Do not use a truthy Promise
  // or an unresolved JSHandle as proof of asynchronous lifecycle completion.
  const deadline=Date.now()+90000;
  let lastStatus=null,activated=false,attempts=0;
  while(Date.now()<deadline){
   lastStatus=await page.evaluate(async old=>{
    const reg=await navigator.serviceWorker.getRegistration(),controller=navigator.serviceWorker.controller;
    const base={changed:window.phase101ControllerChanged===true,controllerState:controller?.state??null,installing:reg?.installing?.state??null,waiting:reg?.waiting?.state??null,activeMatches:!!controller&&reg?.active===controller};
    if(!base.changed||base.controllerState!=="activated"||!reg||reg.installing||reg.waiting||!base.activeMatches)return {...base,ready:false};
    const status=await new Promise(resolve=>{
     const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(null);},1500);
     channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data);};
     try{controller.postMessage({type:"SHELL_VERSION"},[channel.port2]);}catch{clearTimeout(timer);channel.port1.close();resolve(null);}
    });
    const names=await caches.keys(),sameController=navigator.serviceWorker.controller===controller;
    const ready=Boolean(status?.type==="shell-version"&&/^inochi-no-chizu-shell-v23-[a-f0-9]{12}$/.test(status.cache)&&status.complete===true&&sameController&&names.includes(status.cache)&&!names.includes(old.shell));
    return {...base,status,names,sameController,ready};
   },old);
   attempts++;
   if(lastStatus?.ready===true){activated=true;break;}
   await new Promise(r=>setTimeout(r,250));
  }
  console.log("UPDATE_HANDSHAKE",JSON.stringify({attempts,activated,lastStatus}));
  assert.equal(activated,true,"worker never completed activation: "+JSON.stringify(lastStatus));
  assert.equal(lastStatus.status.complete,true,"controller must confirm a complete canonical shell");
  const after=await page.evaluate(async({old,zoomPath})=>{
   const names=await caches.keys(),z=await caches.open(old.zoom),r=await z.match(new URL(zoomPath,location.href).href);
   return {names,bytes:r?(await r.arrayBuffer()).byteLength:0,samePage:window.phase101PageToken==="same-page"&&performance.timeOrigin===old.timeOrigin};
  },{old,zoomPath});
  assert.ok(after.samePage,"worker update must not reload active page");
  assert.equal(after.bytes,old.bytes);assert.ok(after.names.includes(old.zoom));assert.ok(after.names.includes("phase101-unrelated-cache"));
  assert.deepEqual(await snapshot(page),before,"old records changed during worker update");
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),PHOTO_COMPARISON_KEY),priorPhotoRaw,"existing photo comparison raw record changed during update");
  // Cache names alone do not prove that the page is controlled by the new worker.
  const expected=candidate.manifest.files.find(f=>f.path==="compare.mjs").sha256;
  const cached=await page.evaluate(async()=>{
   const name=(await caches.keys()).find(k=>/^inochi-no-chizu-shell-v23-[a-f0-9]{12}$/.test(k));
   const response=await (await caches.open(name)).match(new URL("./compare.mjs",location.href).href);
   if(!response){console.warn("Missing canonical module",name);return null;}
   return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await response.arrayBuffer())),x=>x.toString(16).padStart(2,"0")).join("");
  });
  const inventory=await page.evaluate(async()=>{
   const names=await caches.keys(),out={};for(const name of names.filter(n=>n.startsWith("inochi-no-chizu-shell-"))){out[name]=(await (await caches.open(name)).keys()).map(r=>r.url);}
   return {out,controller:navigator.serviceWorker.controller?.scriptURL,scope:(await navigator.serviceWorker.ready).scope};
  });
  console.log("CACHE_DIAGNOSTIC",JSON.stringify({expected,cached,baseline:baseline.manifest.files.find(f=>f.path==="compare.mjs").sha256,requests:requests.filter(r=>r.path==="compare.mjs"),inventory}));
  assert.equal(cached,expected,"new canonical cache must contain v23 comparison module");
  assert.ok(requests.some(r=>r.path==="compare.mjs"&&r.version==="0.23.0"&&r.qualified),"new comparison module must be fetched from origin");
  const actual=await page.evaluate(async()=>{
   const r=await fetch("./compare.mjs",{cache:"no-store"});if(!r.ok)throw Error("comparison module unavailable");
   return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await r.arrayBuffer())),x=>x.toString(16).padStart(2,"0")).join("");
  });
  assert.equal(actual,expected,"active worker must serve v23 comparison module");
  // Check every canonical precache entry against the built candidate, not
  // just the comparison module. Zoom assets are intentionally demand-cached.
  const shellFiles=candidate.manifest.files.filter(f=>f.path!=="sw.js"&&f.path!==".nojekyll"&&!f.path.endsWith("-zoom.webp"));
  const indexFile=shellFiles.find(f=>f.path==="index.html");
  const expectedShell=[...shellFiles,{...indexFile,path:"./"}];
  const checked=await page.evaluate(async({cacheName,files})=>{
   const cache=await caches.open(cacheName),out=[];
   for(let i=0;i<files.length;i+=8){
    out.push(...await Promise.all(files.slice(i,i+8).map(async f=>{
     const response=await cache.match(new URL(f.path,location.href).href);
     if(!response?.ok)return {path:f.path,ok:false,reason:"missing"};
     const bytes=await response.arrayBuffer();
     const sha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
     return {path:f.path,ok:sha256===f.sha256&&bytes.byteLength===f.bytes,sha256,bytes:bytes.byteLength};
    })));
   }
   return out;
  },{cacheName:lastStatus.status.cache,files:expectedShell});
  const mismatches=checked.filter(r=>!r.ok);
  assert.deepEqual(mismatches,[],"canonical shell differs from the candidate manifest");
  assert.equal(checked.length,expectedShell.length);
  console.log("CANONICAL_SHELL_PROOF",JSON.stringify({baseline:baselineVersion,verifiedFiles:checked.length,mismatches}));

  // Simulate a genuinely unreachable origin independently of Chromium's
  // page-level offline emulation, which may not block worker-side requests.
  const zoomProof=await page.evaluate(async({zoom,zoomPath,missingPath})=>{
   const z=await caches.open(zoom),left=await z.match(new URL(zoomPath,location.href).href),right=await z.match(new URL(missingPath,location.href).href);
   return {saved:!!left,missing:!right};
  },{zoom:old.zoom,zoomPath,missingPath});
  console.log("OFFLINE_PRECONDITION",JSON.stringify(zoomProof));
  assert.deepEqual(zoomProof,{saved:true,missing:true},"zoom cache must contain the saved image but not the intentionally missing image");
  originUnavailable=true;
  const blockedBefore=blockedRequests;
  assert.equal(await page.evaluate(async()=>{try{await fetch("./phase101-network-probe",{cache:"no-store"});return true;}catch{return false;}}),false,"origin probe must fail");
  assert.ok(blockedRequests>blockedBefore,"probe must reach the unreachable origin");
  const responseStart=requests.length;
  // A new document, same browser profile and origin, avoids retaining the old
  // document's v20 ES module graph when following a same-document hash route.
  await page.close();page=await ctx.newPage();page.on("pageerror",e=>errors.push(String(e)));
  await compare(page);await controlled(page);
  const observed=await page.evaluate(()=>["left","right"].map(side=>{const img=document.getElementById("photo-compare-"+side+"-image");return {id:img?.dataset.photoId,variant:img?.dataset.photoVariant,src:img?.currentSrc,width:img?.naturalWidth};}));
  console.log("OFFLINE_IMAGE_PROOF",JSON.stringify({observed,blockedRequests:blockedRequests-blockedBefore,successfulResponses:requests.length-responseStart}));
  assert.equal(requests.length,responseStart,"no successful origin response during offline revisit");
  assert.deepEqual(observed.map(x=>x.id),["amami-rabbit","japanese-ptarmigan"]);
  assert.equal(observed[0].variant,"zoom");
  assert.equal(observed[1].variant,"card");
  assert.ok(observed[0].width>0&&observed[1].width>0);
  assert.ok(observed[1].src.endsWith("/japanese-ptarmigan-card.webp"));
  assert.match(await page.locator("#photo-compare-right-resolution").innerText(),/一覧用画像/);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),PHOTO_COMPARISON_KEY),priorPhotoRaw,"existing photo comparison raw record changed on offline navigation");
  if(baselineVersion==="0.21.0")assert.equal(await memo(page).inputValue(),priorMemo,"published comparison memo must survive offline update");
  await memo(page).fill("更新後もオフラインで残す記録");await saved(page);
  await page.reload({waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready(page);
  assert.equal(await memo(page).inputValue(),"更新後もオフラインで残す記録");
  assert.deepEqual(await snapshot(page),before,"seven original records after offline comparison");
  assert.equal(requests.length,responseStart,"no successful origin response during offline reload");
  originUnavailable=false;await page.reload({waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready(page);
  assert.equal(await page.locator(image("right")).getAttribute("data-photo-variant"),"zoom");
  assert.equal(await memo(page).inputValue(),"更新後もオフラインで残す記録");
  assert.deepEqual(await snapshot(page),before);
  assert.equal(errors.length,0,errors.join("\n"));
  await page.screenshot({path:resolve(out,"upgrade-online.png"),animations:"disabled"});
  return {name:upgradeName,status:"pass",originalKeysPreserved:7,previousPhotoComparisonPreserved:baselineVersion==="0.21.0",savedZoomPreserved:true,unrelatedCachePreserved:true,forcedReload:false,activeModuleDigestVerified:true,canonicalCacheDigestVerified:true,canonicalShellFilesVerified:checked.length,offlineNavigation:"new-document-same-origin-origin-unreachable",successfulOfflineOriginResponses:0,missingZoomFallback:true,reconnectedZoom:true,offlineMemoPreserved:true};
 }finally{originUnavailable=false;await ctx.close();serving=candidate;}
}
const phone={name:"android-phone-emulated",options:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}};
const profiles=engine==="webkit"?[
 {name:"iphone-emulated",options:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}},
 {name:"ipad-emulated",options:{viewport:{width:810,height:1080},isMobile:true,hasTouch:true,deviceScaleFactor:2}}
]:[phone];
let failed=false;
async function run(name,fn){
 try{const row=await fn();report.results.push(row);console.log("PASS",JSON.stringify(row));}
 catch(e){failed=true;report.results.push({name,status:"fail",error:reportError(e)});console.error("FAIL",name,reportError(e));}
}
try{
 if(engine==="chromium")await run(upgradeName,upgrade);
 if(mode!=="upgrade-only"){
  for(const profile of profiles)await run(profile.name,()=>mobile(profile));
  if(engine==="chromium")await run("android-phone-emulated-no-locks",()=>mobile(phone,{noLocks:true}));
 }
}finally{
 await browser.close();await new Promise(r=>server.close(r));
 await writeFile(resolve(out,"stability-"+engine+".json"),JSON.stringify(report,null,2)+"\n");
}
if(failed)process.exitCode=1;
