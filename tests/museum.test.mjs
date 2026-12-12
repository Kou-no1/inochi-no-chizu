import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
import {species} from "../data.mjs";import {dangerEntries} from "../danger-data.mjs";import {hasPhoto} from "../media.mjs";
import {stageSpecs,stageRows,heroSpecimens,collectionRows,collectionShelves,collectionCardRecord,marineEntries,catalogReadiness} from "../museum-model.mjs";
import {scopeEntries,expeditionScope,makeRun,progressBy,habitatFeatureOptions} from "../expedition-model.mjs";
test("six habitat stages use exact existing habitat data; sea exhibit stays separate",()=>{assert.equal(stageSpecs.length,6);const rows=stageRows(species,dangerEntries,["okinawa-rail"]);assert.equal(rows.find(x=>x.id==="forest").progress.found,1);for(const r of rows){assert.equal(r.progress.total,species.filter(e=>e.habitats.includes(r.label)).length);assert.ok((r.special?dangerEntries:species).some(e=>e.id===r.entryId&&hasPhoto(e)));}const sea=rows.find(x=>x.id==="sea");assert.equal(sea.special,true);assert.equal(sea.progress.total,2);assert.equal(sea.progress.complete,false);assert.equal(sea.exhibitCount,marineEntries(dangerEntries).length);assert.ok(sea.exhibitCount>0);assert.ok(marineEntries(dangerEntries).every(e=>e.kind==="animal"&&e.places.includes("海・磯")));assert.equal(progressBy(species,[],"habitat").length,6);});
test("habitat quests select only entries in the stage and prefer undiscovered",()=>{const scope=expeditionScope("habitat","freshwater"),pool=scopeEntries(species,scope);assert.ok(pool.length>5);const run=makeRun(species,scope,[pool[0].id]);assert.equal(run.length,5);assert.ok(run.every(id=>pool.some(e=>e.id===id)));assert.ok(!run.includes(pool[0].id));assert.equal(expeditionScope("habitat","invalid"),null);});
test("collection derives from original discovery ids and does not invent unlocked records",()=>{const all=collectionRows(species,["miyako-bitterling","miyako-bitterling","unknown"]);assert.equal(all.length,species.length);assert.equal(all.filter(r=>r.owned).length,1);assert.equal(collectionRows(species,["miyako-bitterling"],{status:"owned"})[0].entry.id,"miyako-bitterling");assert.equal(collectionRows(species,[],{status:"owned"}).length,0);assert.equal(collectionRows(species,[],{status:"missing",group:"鳥類"}).length,species.filter(e=>e.group==="鳥類").length);assert.equal(collectionRows(species,[],{query:"みやこたなご"})[0].entry.id,"miyako-bitterling");assert.equal(new Set(all.map(r=>r.number)).size,all.length);});
test("hero uses existing photos and readiness counts derive from catalog rather than fixed totals",()=>{const p=heroSpecimens(species);assert.equal(p.length,3);assert.ok(p.every(hasPhoto));const r=catalogReadiness(species,dangerEntries);assert.equal(r.total,200);assert.equal(r.remaining,0);assert.equal(r.photos+r.missing,r.total);assert.equal(r.local,r.photos);assert.ok(r.photos>=63&&r.photos<=77);const future=catalogReadiness(species.slice(0,1),[]);assert.equal(future.total,1);assert.equal(future.remaining,199);});
test("museum routes and offline modules are wired and animation respects reduced motion",()=>{const app=readFileSync(new URL("../app.mjs",import.meta.url),"utf8"),sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8"),css=readFileSync(new URL("../style.css",import.meta.url),"utf8");assert.ok(app.includes("museumHero(saved.discovered,homeGrade)"));assert.ok(app.includes("habitatStageCards(saved.discovered)"));assert.ok(sw.includes('"./museum.mjs"')&&sw.includes('"./museum-model.mjs"'));assert.ok(css.includes("prefers-reduced-motion:reduce"));});

test("visual habitat choices are distinct, scoped, and never invent extra coast options",()=>{
 for(const s of stageSpecs){
  const scope=expeditionScope("habitat",s.id),pool=scopeEntries(species,scope);
  for(const e of pool){
   const choices=habitatFeatureOptions(species,scope,e,species.indexOf(e));
   assert.equal(choices.length,Math.min(3,pool.length));
   assert.equal(new Set(choices.map(x=>x.id)).size,choices.length);
   assert.equal(choices.filter(x=>x.id===e.id).length,1);
   assert.ok(choices.every(x=>pool.some(y=>y.id===x.id)&&x.habitats.includes(scope.name)));
  }
 }
 const coast=expeditionScope("habitat","sea"),pool=scopeEntries(species,coast);
 assert.equal(habitatFeatureOptions(species,coast,pool[0]).length,2);
 assert.deepEqual(habitatFeatureOptions(species,coast,{id:"unknown"}),[]);
 assert.deepEqual(habitatFeatureOptions(species,expeditionScope("all"),species[0]),[]);
});

test("collection shelves count only original discovery records and overlap without inflating totals",()=>{
 const found=["miyako-bitterling","miyako-bitterling","unknown"];
 const shelves=collectionShelves(species,found);
 assert.equal(shelves.length,6);
 for(const s of shelves){
  const expected=species.filter(e=>e.habitats.includes(s.name));
  assert.equal(s.total,expected.length);
  assert.equal(s.found,expected.filter(e=>e.id==="miyako-bitterling").length);
  const rows=collectionRows(species,found,{habitat:s.name});
  assert.deepEqual(rows.map(x=>x.entry.id),expected.map(x=>x.id));
  assert.equal(collectionRows(species,found,{habitat:s.name,status:"owned"}).length,s.found);
 }
 assert.equal(collectionRows(species,found,{status:"owned"}).length,1);
 assert.equal(collectionRows(species,found,{habitat:"unknown"}).length,0);
 const r=collectionCardRecord(species,found,"miyako-bitterling");
 assert.equal(r.owned,true);assert.equal(r.number,species.findIndex(e=>e.id===r.entry.id)+1);
 assert.equal(collectionCardRecord(species,[],"miyako-bitterling").owned,false);
 assert.equal(collectionCardRecord(species,found,"unknown"),null);
});

import {renderDiscoveryCards} from "../museum.mjs";
test("collection shelf renders its result header without missing imports",()=>{
 const results={innerHTML:""},search={oninput:null};
 const main={innerHTML:"",querySelector(selector){return selector==="#collect-results"?results:selector==="#collect-search"?search:null;},querySelectorAll(){return [];}};
 renderDiscoveryCards(main,{getDiscovered:()=>["miyako-bitterling"]});
 assert.match(main.innerHTML,/すみか別の展示棚/);
 assert.match(results.innerHTML,/すべての展示棚/);
 assert.match(results.innerHTML,/ミヤコタナゴ/);
 assert.equal((results.innerHTML.match(/class="museum-collect-card /g)||[]).length,123);
});
