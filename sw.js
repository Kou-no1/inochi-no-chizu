const CACHE="inochi-no-chizu-shell-v23-18b5476f0041";
const PHOTO_SHELL=["./assets/photos/okinawa-rail-card.webp","./assets/photos/okinawa-rail-zoom.webp","./assets/photos/amami-rabbit-card.webp","./assets/photos/amami-rabbit-zoom.webp","./assets/photos/bonin-flying-fox-card.webp","./assets/photos/bonin-flying-fox-zoom.webp","./assets/photos/miyako-bitterling-card.webp","./assets/photos/miyako-bitterling-zoom.webp","./assets/photos/iriomote-cat-card.webp","./assets/photos/iriomote-cat-zoom.webp","./assets/photos/japanese-ptarmigan-card.webp","./assets/photos/japanese-ptarmigan-zoom.webp","./assets/photos/bear-card.webp","./assets/photos/bear-zoom.webp","./assets/photos/mamushi-card.webp","./assets/photos/mamushi-zoom.webp","./assets/photos/yamakagashi-card.webp","./assets/photos/yamakagashi-zoom.webp","./assets/photos/hornet-card.webp","./assets/photos/hornet-zoom.webp","./assets/photos/stonefish-card.webp","./assets/photos/stonefish-zoom.webp","./assets/photos/narcissus-card.webp","./assets/photos/narcissus-zoom.webp","./assets/photos/colchicum-card.webp","./assets/photos/colchicum-zoom.webp","./assets/photos/water-hemlock-card.webp","./assets/photos/water-hemlock-zoom.webp","./assets/photos/hydrangea-card.webp","./assets/photos/hydrangea-zoom.webp","./assets/photos/fly-agaric-card.webp","./assets/photos/fly-agaric-zoom.webp","./assets/photos/lily-of-valley-card.webp","./assets/photos/lily-of-valley-zoom.webp","./assets/photos/gloriosa-card.webp","./assets/photos/gloriosa-zoom.webp","./assets/photos/portuguese-man-o-war-card.webp","./assets/photos/portuguese-man-o-war-zoom.webp","./assets/photos/redback-spider-card.webp","./assets/photos/redback-spider-zoom.webp","./assets/photos/wild-boar-card.webp","./assets/photos/wild-boar-zoom.webp","./assets/photos/japanese-macaque-card.webp","./assets/photos/japanese-macaque-zoom.webp","./assets/photos/itasenpara-card.webp","./assets/photos/itasenpara-zoom.webp","./assets/photos/hanashinobu-card.webp","./assets/photos/hanashinobu-zoom.webp","./assets/photos/foxglove-card.webp","./assets/photos/foxglove-zoom.webp","./assets/photos/oleander-card.webp","./assets/photos/oleander-zoom.webp","./assets/photos/lionfish-card.webp","./assets/photos/lionfish-zoom.webp","./assets/photos/datura-card.webp","./assets/photos/datura-zoom.webp","./assets/photos/veratrum-card.webp","./assets/photos/veratrum-zoom.webp","./assets/photos/tick-card.webp","./assets/photos/tick-zoom.webp","./assets/photos/blue-octopus-card.webp","./assets/photos/blue-octopus-zoom.webp","./assets/photos/abe-salamander-card.webp","./assets/photos/abe-salamander-zoom.webp","./assets/photos/okinawa-woodpecker-card.webp","./assets/photos/okinawa-woodpecker-zoom.webp","./assets/photos/bonin-melastome-card.webp","./assets/photos/bonin-melastome-zoom.webp","./assets/photos/bonin-azalea-card.webp","./assets/photos/bonin-azalea-zoom.webp","./assets/photos/yasha-beetle-card.webp","./assets/photos/yasha-beetle-zoom.webp","./assets/photos/bonin-pigeon-card.webp","./assets/photos/bonin-pigeon-zoom.webp","./assets/photos/amami-ishikawa-frog-card.webp","./assets/photos/amami-ishikawa-frog-zoom.webp","./assets/photos/okinawa-ishikawa-frog-card.webp","./assets/photos/okinawa-ishikawa-frog-zoom.webp","./assets/photos/fire-coral-fungus-card.webp","./assets/photos/fire-coral-fungus-zoom.webp","./assets/photos/moonlight-mushroom-card.webp","./assets/photos/moonlight-mushroom-zoom.webp","./assets/photos/nigakuritake-card.webp","./assets/photos/nigakuritake-zoom.webp","./assets/photos/striped-catfish-card.webp","./assets/photos/striped-catfish-zoom.webp","./assets/photos/long-spined-urchin-card.webp","./assets/photos/long-spined-urchin-zoom.webp","./assets/photos/cone-snail-card.webp","./assets/photos/cone-snail-zoom.webp","./assets/photos/carolina-jasmine-card.webp","./assets/photos/carolina-jasmine-zoom.webp","./assets/photos/aconite-card.webp","./assets/photos/aconite-zoom.webp","./assets/photos/kuwazuimo-card.webp","./assets/photos/kuwazuimo-zoom.webp","./assets/photos/snowflake-card.webp","./assets/photos/snowflake-zoom.webp","./assets/photos/pokeweed-card.webp","./assets/photos/pokeweed-zoom.webp","./assets/photos/brown-widow-card.webp","./assets/photos/brown-widow-zoom.webp","./assets/photos/brugmansia-card.webp","./assets/photos/brugmansia-zoom.webp","./assets/photos/ayu-modoki-card.webp","./assets/photos/ayu-modoki-zoom.webp","./assets/photos/hashiridokoro-card.webp","./assets/photos/hashiridokoro-zoom.webp","./assets/photos/tamasudare-card.webp","./assets/photos/tamasudare-zoom.webp","./assets/photos/arisaema-card.webp","./assets/photos/arisaema-zoom.webp","./assets/photos/sugihiratake-card.webp","./assets/photos/sugihiratake-zoom.webp","./assets/photos/tengutake-card.webp","./assets/photos/tengutake-zoom.webp","./assets/photos/poison-hemlock-card.webp","./assets/photos/poison-hemlock-zoom.webp","./assets/photos/dokutsurutake-card.webp","./assets/photos/dokutsurutake-zoom.webp","./assets/photos/crown-of-thorns-card.webp","./assets/photos/crown-of-thorns-zoom.webp","./assets/photos/haiiroshimeji-card.webp","./assets/photos/haiiroshimeji-zoom.webp","./assets/photos/himeajirogasa-card.webp","./assets/photos/himeajirogasa-zoom.webp","./assets/photos/box-jelly-card.webp","./assets/photos/box-jelly-zoom.webp","./assets/photos/sea-snake-card.webp","./assets/photos/sea-snake-zoom.webp","./assets/photos/giant-salamander-card.webp","./assets/photos/giant-salamander-zoom.webp","./assets/photos/puffer-family-card.webp","./assets/photos/puffer-family-zoom.webp","./assets/photos/spotted-knifejaw-card.webp","./assets/photos/spotted-knifejaw-zoom.webp","./assets/photos/japanese-pond-turtle-card.webp","./assets/photos/japanese-pond-turtle-zoom.webp","./assets/photos/ryukyu-leaf-turtle-card.webp","./assets/photos/ryukyu-leaf-turtle-zoom.webp","./assets/photos/yaeyama-box-turtle-card.webp","./assets/photos/yaeyama-box-turtle-zoom.webp","./assets/photos/yaeyama-pond-turtle-card.webp","./assets/photos/yaeyama-pond-turtle-zoom.webp","./assets/photos/northern-medaka-card.webp","./assets/photos/northern-medaka-zoom.webp","./assets/photos/nagoya-pond-frog-card.webp","./assets/photos/nagoya-pond-frog-zoom.webp","./assets/photos/sharp-diving-beetle-card.webp","./assets/photos/sharp-diving-beetle-zoom.webp","./assets/photos/habu-card.webp","./assets/photos/habu-zoom.webp","./assets/photos/hime-habu-card.webp","./assets/photos/hime-habu-zoom.webp"];
const CARD_PATHS=PHOTO_SHELL.filter(p=>p.endsWith("-card.webp"));
const ZOOM_PATHS=PHOTO_SHELL.filter(p=>p.endsWith("-zoom.webp"));
// Zoom cache identity tracks the photo-index digest, not the shell release.
// Keep the v19 name for backwards compatibility with saved photographs.
const ZOOM_CACHE="inochi-no-chizu-shell-v19-"+CACHE.split("-").at(-1)+"-zoom";
const SHELL=["./","./index.html","./style.css","./app.mjs","./navigation.mjs","./detail-learning.mjs","./data.mjs","./model.mjs","./map.mjs","./prefecture-data.mjs","./prefecture-model.mjs","./prefecture-ui.mjs","./danger.mjs","./danger-data.mjs","./danger-model.mjs","./media.mjs","./local-media.mjs","./compare.mjs","./compare-model.mjs","./photo-comparison.mjs","./photo-comparison-model.mjs","./measurements.mjs","./manifest.webmanifest","./icon.svg","./offline.mjs","./gallery.mjs","./gallery-model.mjs","./observation-data.mjs","./study.mjs","./study-model.mjs","./ecosystem-data.mjs","./ecosystem-network-model.mjs","./ecosystem-network.mjs","./body-diagrams.mjs","./expedition.mjs","./expedition-model.mjs","./expedition-data.mjs","./conservation-lab-model.mjs","./conservation-lab.mjs","./museum.mjs","./museum-model.mjs","./home-guide.mjs","./course-model.mjs","./learning-course.mjs","./journal-model.mjs","./journal.mjs","./backup-transfer-model.mjs","./worksheet-links.mjs","./worksheet-model.mjs","./worksheet.mjs","./educator-data.mjs","./educator-model.mjs","./educator.mjs","./stage-art.mjs","./premium.mjs","./premium-data.mjs","./premium-sample.mjs","./assets/stages/forest.webp","./assets/stages/wetland.webp","./assets/stages/freshwater.webp","./assets/stages/alpine.webp","./assets/stages/meadow.webp","./assets/stages/sea.webp",...CARD_PATHS];
const absolute=p=>new URL(p,self.registration.scope).href;
const zoomSet=new Set(ZOOM_PATHS.map(absolute));
const cardSet=new Set(CARD_PATHS.map(absolute));
const shellSet=new Set(SHELL.map(absolute));
let saving=false;
// A new shell is fetched from version-qualified URLs, not from the old
// worker's canonical cache keys or a browser HTTP cache entry.
// Canonical cache keys remain unchanged for offline routing.
async function verifyShell(cache){
 for(let i=0;i<SHELL.length;i+=8){
  const batch=SHELL.slice(i,i+8);
  const results=await Promise.all(batch.map(path=>cache.match(absolute(path))));
  if(results.some(r=>!r?.ok))return false;
 }
 return true;
}
async function installShell(){
 const cache=await caches.open(CACHE);
 // Fetch in bounded batches; install does not activate until all responses
 // were stored. A failed install leaves the previous worker in service.
 for(let i=0;i<SHELL.length;i+=8){
  await Promise.all(SHELL.slice(i,i+8).map(async path=>{
   const canonical=absolute(path),fresh=new URL(canonical);
   fresh.searchParams.set("__inochi_shell",CACHE);
   const response=await fetch(fresh.href,{cache:"reload",credentials:"same-origin",redirect:"error"});
   if(!response.ok||response.type==="opaque")throw Error("shell fetch failed: "+path);
   await cache.put(canonical,response);
  }));
 }
 if(!await verifyShell(cache))throw Error("canonical shell incomplete");
 await self.skipWaiting();
}
self.addEventListener("install",e=>e.waitUntil(installShell()));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("inochi-no-chizu-shell-")&&k!==CACHE&&k!==ZOOM_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function zoomResponse(url){
 const cache=await caches.open(ZOOM_CACHE);
 const cached=await cache.match(url);if(cached)return cached;
 const response=await fetch(url);
 if(response.ok&&response.headers.get("content-type")?.toLowerCase().includes("image/webp")){
   try{await cache.put(url,response.clone());}catch{}
 }
 return response;
}
async function photoStatus(){
 const shell=await caches.open(CACHE),zoom=await caches.open(ZOOM_CACHE);
 const cards=(await Promise.all(CARD_PATHS.map(async p=>await shell.match(absolute(p))?p:null))).filter(Boolean);
 const zooms=(await Promise.all(ZOOM_PATHS.map(async p=>await zoom.match(absolute(p))?p:null))).filter(Boolean);
 return {cards,zooms,busy:saving};
}
self.addEventListener("message",e=>{
 const msg=e.data||{},port=e.ports?.[0];if(!port)return;
 // Read-only lifecycle handshake: the controller itself identifies its shell.
 if(msg.type==="SHELL_VERSION"){
  e.waitUntil((async()=>{
   const complete=await verifyShell(await caches.open(CACHE));
   port.postMessage({type:"shell-version",cache:CACHE,complete});
  })().catch(()=>port.postMessage({type:"shell-version",cache:CACHE,complete:false})));
  return;
 }
 if(!["PHOTO_STATUS","PHOTO_SAVE","PHOTO_CLEAR"].includes(msg.type))return;
 e.waitUntil((async()=>{
  const send=x=>port.postMessage(x);
  if(msg.type==="PHOTO_STATUS"){send({type:"done",...await photoStatus()});return;}
  if(saving){send({type:"error",error:"別の画像保存が実行中です。"});return;}
  if(msg.type==="PHOTO_CLEAR"){await caches.delete(ZOOM_CACHE);send({type:"done",...await photoStatus()});return;}
  if(!Array.isArray(msg.paths)||msg.paths.length>ZOOM_PATHS.length){send({type:"error",error:"保存対象が不正です。"});return;}
  const paths=[...new Set(msg.paths)];
  if(!paths.every(p=>typeof p==="string"&&ZOOM_PATHS.includes(p))){send({type:"error",error:"登録されていない画像です。"});return;}
  saving=true;let completed=0;const failed=[];
  try{
    for(const p of paths){try{const url=absolute(p),response=await zoomResponse(url);if(!response.ok||!(await (await caches.open(ZOOM_CACHE)).match(url)))throw Error("not cached");}catch{failed.push(p);}completed++;send({type:"progress",completed,total:paths.length,failed:failed.length});}
  }finally{saving=false;}
  send({type:"done",...await photoStatus(),failed});
 })().catch(()=>port.postMessage({type:"error",error:"端末保存を確認できませんでした。"})));
});
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=="GET"||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(zoomSet.has(u.href)){e.respondWith(zoomResponse(u.href).catch(()=>Response.error()));return;}
 if(cardSet.has(u.href)){e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(u.href);if(hit)return hit;const r=await fetch(e.request);if(r.ok)try{await c.put(u.href,r.clone());}catch{}return r;}).catch(()=>Response.error()));return;}
 // Serve the installed version as a coherent shell; updates install a new shell first.
 if(shellSet.has(u.href)){e.respondWith(caches.open(CACHE).then(async c=>(await c.match(u.href))||fetch(e.request)).catch(()=>Response.error()));return;}
 // Only the actual app entry points may use the offline index fallback.
 if(e.request.mode==="navigate"&&(u.pathname===scope.pathname||u.pathname===new URL("./index.html",scope).pathname)){
   e.respondWith(caches.open(CACHE).then(async c=>(await c.match(absolute("./index.html")))||fetch(e.request)).catch(()=>Response.error()));
 }
 // Do not cache unrelated source files, reports or candidate artifacts.
});
