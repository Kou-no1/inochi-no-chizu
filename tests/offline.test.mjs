import test from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";import vm from "node:vm";
import {species} from "../data.mjs";import {dangerEntries} from "../danger-data.mjs";import {photoPlan,mb} from "../offline.mjs";
const all=[...species,...dangerEntries],source=readFileSync(new URL("../sw.js",import.meta.url),"utf8"),paths=JSON.parse(source.match(/const PHOTO_SHELL=(\[[^\n]*?\]);/)[1]);
test("offline plan partitions by exhibit, uses actual variant byte counts and no duplicates",()=>{const a=photoPlan(all),e=photoPlan(all,"endemic"),d=photoPlan(all,"danger");assert.equal(a.count,e.count+d.count);assert.equal(a.cardBytes,e.cardBytes+d.cardBytes);assert.equal(a.zoomBytes,e.zoomBytes+d.zoomBytes);assert.equal(a.cards.length,a.count);assert.equal(a.zooms.length,a.count);assert.equal(new Set(a.zooms).size,a.count);assert.equal(photoPlan([...all,...all]).count,a.count);assert.equal(photoPlan(all,"bad").count,0);assert.ok(a.cardBytes<12*1024*1024);assert.ok(a.zoomBytes<64*1024*1024);assert.equal(mb(1000000),"1.0 MB");});
test("service worker precaches only card images; zoom fetches, explicit save, invalid path rejection, and clear",async()=>{
 const scope="https://example.test/atlas/",normalize=x=>new URL(typeof x==="string"?x:x.url,scope).href,stores=new Map(),handlers={};let fetches=0,network=true,installRequests=[];
 const response=()=>({ok:true,type:"basic",headers:{get:()=>"image/webp"},clone:response});
 const cacheAPI={async open(n){if(!stores.has(n))stores.set(n,new Map());const m=stores.get(n);return {async addAll(ps){for(const p of ps)m.set(normalize(p),response());},async match(p){return m.get(normalize(p));},async put(p,r){m.set(normalize(p),r);}};},async keys(){return [...stores.keys()];},async delete(n){return stores.delete(n);}};
 const self={registration:{scope},addEventListener(k,f){handlers[k]=f;},skipWaiting:async()=>{},clients:{claim:async()=>{}}};
 vm.runInNewContext(source,{self,caches:cacheAPI,URL,Response:{error:()=>({ok:false})},fetch:async(url,options)=>{if(new URL(url).searchParams.has("__inochi_shell")){installRequests.push({url,options});assert.equal(options.cache,"reload");assert.equal(options.credentials,"same-origin");assert.equal(options.redirect,"error");}else fetches++;if(!network)throw Error("offline");return response();}});
 const lifecycle=async k=>{let task;handlers[k]({waitUntil(p){task=p;}});await task;};
 await lifecycle("install");assert.ok(installRequests.length>0);assert.ok(installRequests.every(r=>new URL(r.url).searchParams.get("__inochi_shell")===source.match(/const CACHE="([^"]+)";/)[1]));await lifecycle("activate");
 const message=async(type,ps)=>{let task;const out=[];handlers.message({data:{type,paths:ps},ports:[{postMessage:m=>out.push(m)}],waitUntil(p){task=p;}});await task;return JSON.parse(JSON.stringify(out));};
 const version=(await message("SHELL_VERSION"))[0];assert.deepEqual(version,{type:"shell-version",cache:source.match(/const CACHE="([^"]+)";/)[1],complete:true});
 const before=(await message("PHOTO_STATUS"))[0];assert.equal(before.cards.length,paths.length/2);assert.equal(before.zooms.length,0);
 const zoom=paths.find(p=>p.endsWith("-zoom.webp")),card=paths.find(p=>p.endsWith("-card.webp"));
 const get=async p=>{let task;handlers.fetch({request:{url:normalize(p),method:"GET"},respondWith(p){task=p;}});return task?await task:null;};
 assert.ok((await get(zoom)).ok);assert.equal(fetches,1);network=false;assert.ok((await get(zoom)).ok);assert.ok((await get(card)).ok);assert.equal(fetches,1);
 const more=paths.filter(p=>p.endsWith("-zoom.webp")&&p!==zoom).slice(0,2);
 let r=await message("PHOTO_SAVE",more);assert.equal(r.at(-1).failed.length,more.length);network=true;r=await message("PHOTO_SAVE",more);assert.equal(r.at(-1).failed.length,0);assert.equal(r.at(-1).zooms.length,1+more.length);
 assert.equal((await message("PHOTO_SAVE",["https://evil.example/img.webp"]))[0].type,"error");
 r=await message("PHOTO_CLEAR");assert.equal(r[0].zooms.length,0);assert.equal(r[0].cards.length,paths.length/2);
 assert.equal(await get("https://evil.example/img.webp"),null);
});

test("v19/v20/v21/v22 to v23 shell upgrade preserves the matching saved zoom cache and isolates runtime files",async()=>{
 const scope="https://example.test/atlas/",abs=p=>new URL(typeof p==="string"?p:p.url,scope).href;
 const current=source.match(/const CACHE="([^"]+)";/)[1];
 assert.match(current,/^inochi-no-chizu-shell-v23-[a-f0-9]{12}$/);
 const revision=current.split("-").at(-1),legacy="inochi-no-chizu-shell-v19-"+revision,legacyZoom=legacy+"-zoom",obsoleteZoom="inochi-no-chizu-shell-v19-000000000000-zoom";
 const zoom=paths.find(p=>p.endsWith("-zoom.webp")),card=paths.find(p=>p.endsWith("-card.webp"));
 const response=tag=>({tag,ok:true,type:"basic",headers:{get:()=>"image/webp"},clone:()=>response(tag)});
 const stores=new Map([[legacy,new Map([[abs("./app.mjs"),response("old-shell")]])],["inochi-no-chizu-shell-v20-"+revision,new Map()],["inochi-no-chizu-shell-v21-"+revision,new Map()],["inochi-no-chizu-shell-v22-"+revision,new Map()],[legacyZoom,new Map([[abs(zoom),response("saved-zoom")]])],[obsoleteZoom,new Map([[abs(zoom),response("stale-photo")]])],["unrelated-cache",new Map()]]);
 const handlers={};let fetches=0,claimed=false;
 const caches={async open(n){if(!stores.has(n))stores.set(n,new Map());const m=stores.get(n);return {async addAll(ps){for(const p of ps)m.set(abs(p),response("new-shell"));},async match(p){return m.get(abs(p));},async put(p,r){m.set(abs(p),r);}};},async keys(){return [...stores.keys()];},async delete(n){return stores.delete(n);}};
 const self={registration:{scope},addEventListener(k,f){handlers[k]=f;},skipWaiting:async()=>{},clients:{claim:async()=>{claimed=true;}}};
 vm.runInNewContext(source,{self,caches,URL,Response:{error:()=>({ok:false})},fetch:async(url,options)=>{if(new URL(url).searchParams.has("__inochi_shell")){assert.equal(options.cache,"reload");return response("new-shell");}fetches++;return response("network");}});
 const lifecycle=async k=>{let task;handlers[k]({waitUntil(p){task=p;}});await task;};
 await lifecycle("install");assert.equal(stores.get(legacy).get(abs("./app.mjs")).tag,"old-shell");
 await lifecycle("activate");assert.ok(claimed);assert.equal(stores.has(legacy),false);assert.equal(stores.has("inochi-no-chizu-shell-v20-"+revision),false);assert.equal(stores.has("inochi-no-chizu-shell-v21-"+revision),false);assert.equal(stores.has("inochi-no-chizu-shell-v22-"+revision),false);assert.equal(stores.has(obsoleteZoom),false);assert.ok(stores.has(legacyZoom));assert.ok(stores.has("unrelated-cache"));
 const get=async(p,mode="cors")=>{let task;handlers.fetch({request:{url:abs(p),method:"GET",mode},respondWith(p){task=p;}});return task?await task:null;};
 assert.equal((await get("./app.mjs")).tag,"new-shell");
 assert.equal((await get("./navigation.mjs")).tag,"new-shell");
 assert.equal((await get(card)).tag,"new-shell");
 assert.equal((await get(zoom)).tag,"saved-zoom");
 assert.equal((await get("./?launch=1","navigate")).tag,"new-shell");
 assert.equal(await get("./docs/phase-79.md"),null);
 assert.equal(await get("./tools/premium/phase79-real-art-proof-report.json","navigate"),null);
 assert.equal(fetches,0);
 let task,result;handlers.message({data:{type:"PHOTO_CLEAR"},ports:[{postMessage:m=>result=m}],waitUntil(p){task=p;}});await task;
 assert.equal(result.zooms.length,0);assert.equal(result.cards.length,paths.length/2);
});

test("failed version-qualified install never calls skipWaiting or deletes the previous shell",async()=>{
 const scope="https://example.test/atlas/",revision=source.match(/const CACHE="([^"]+)";/)[1].split("-").at(-1),prior="inochi-no-chizu-shell-v21-"+revision;
 const stores=new Map([[prior,new Map([["sentinel","old"]])]]),handlers={};let skipped=false;
 const caches={async open(n){if(!stores.has(n))stores.set(n,new Map());return {async put(p,r){stores.get(n).set(p,r);}};},async keys(){return [...stores.keys()];},async delete(n){return stores.delete(n);}};
 const self={registration:{scope},addEventListener(k,f){handlers[k]=f;},skipWaiting:async()=>{skipped=true;},clients:{claim:async()=>{}}};
 vm.runInNewContext(source,{self,caches,URL,Response:{error:()=>({ok:false})},fetch:async url=>({ok:!new URL(url).pathname.endsWith("app.mjs"),type:"basic"})});
 let task;handlers.install({waitUntil(p){task=p;}});
 await assert.rejects(task,/shell fetch failed/);
 assert.equal(skipped,false);assert.equal(stores.get(prior).get("sentinel"),"old");
});

test("install refuses an incomplete canonical shell even when every network fetch succeeds",async()=>{
 const scope="https://example.test/atlas/",current=source.match(/const CACHE="([^"]+)";/)[1],prior="inochi-no-chizu-shell-v20-"+current.split("-").at(-1);
 const normalize=x=>new URL(typeof x==="string"?x:x.url,scope).href,stores=new Map([[prior,new Map([["sentinel","old"]])]]),handlers={};
 let skipped=false;
 const caches={async open(n){if(!stores.has(n))stores.set(n,new Map());const m=stores.get(n);return {async put(p,r){if(!normalize(p).endsWith("/compare.mjs"))m.set(normalize(p),r);},async match(p){return m.get(normalize(p));}};},async keys(){return [...stores.keys()];},async delete(n){return stores.delete(n);}};
 const self={registration:{scope},addEventListener(k,f){handlers[k]=f;},skipWaiting:async()=>{skipped=true;},clients:{claim:async()=>{}}};
 vm.runInNewContext(source,{self,caches,URL,Response:{error:()=>({ok:false})},fetch:async()=>({ok:true,type:"basic"})});
 let task;handlers.install({waitUntil(p){task=p;}});
 await assert.rejects(task,/canonical shell incomplete/);
 assert.equal(skipped,false);assert.equal(stores.get(prior).get("sentinel"),"old");
 let reply;handlers.message({data:{type:"SHELL_VERSION"},ports:[{postMessage(m){reply=m;}}],waitUntil(p){task=p;}});await task;
 assert.equal(reply.cache,current);assert.equal(reply.complete,false);
});
