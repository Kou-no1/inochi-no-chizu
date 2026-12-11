import test from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "../data.mjs";
import {ecosystemLessons} from "../ecosystem-data.mjs";
import {networkCases,networkCase,networkCasesForHabitat,networkCaseForSpecies,networkScenario,relationChoices,checkRelation} from "../ecosystem-network-model.mjs";
test("network cases use the exact seven sourced lessons, separate relation types, do not invent quantities",()=>{
 assert.equal(networkCases.length,7);assert.equal(new Set(networkCases.map(c=>c.id)).size,7);
 for(const c of networkCases){
  const l=ecosystemLessons.find(x=>x.id===c.id);
  assert.equal(c.source,l.source);assert.equal(c.type,l.type);assert.equal(c.entryId,l.entryId);
  assert.ok(species.some(e=>e.id===c.entryId&&e.source===c.source));
  assert.ok(c.resources.length>=1);assert.equal(new Set(c.resources.map(r=>r.id)).size,c.resources.length);
  for(const r of c.resources){
   const s=networkScenario(c,r.id);assert.equal(s.selected,r.id);assert.ok(s.effect);assert.match(s.caveat,/予測できません/);
   assert.equal(s.otherLinks.length,c.resources.length-1);assert.ok(!s.otherLinks.includes(r.id));
   assert.equal(networkScenario(c,"not-found"),null);
  }
  for(const r of relationChoices)assert.equal(checkRelation(c,r.id).correct,r.id===c.type);
 }
 assert.equal(networkCase("mussel-fish").type,"breeding");assert.equal(networkCase("tree-woodpecker").type,"habitat");
 assert.equal(networkCase("tidal-cat").resources.length,3);
 assert.equal(networkCaseForSpecies("japanese-ptarmigan").id,"mountain-bird");
 assert.ok(networkCasesForHabitat("森林").some(c=>c.id==="tidal-cat"));
 assert.ok(networkCasesForHabitat("河川・湖沼").some(c=>c.id==="mussel-fish"));
 assert.equal(networkCase("unknown"),null);assert.equal(checkRelation(null,"food"),null);
});
test("network route and assets are offline, not storage or sale features",()=>{
 const sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8"),study=readFileSync(new URL("../study.mjs",import.meta.url),"utf8"),ui=readFileSync(new URL("../ecosystem-network.mjs",import.meta.url),"utf8");
 for(const file of ["ecosystem-network-model.mjs","ecosystem-network.mjs"])assert.ok(sw.includes('"./'+file+'"'));
 assert.ok(study.includes("renderEcosystemNetwork(main,seed,heading)"));assert.ok(study.includes("study/network"));
 assert.ok(!ui.includes("localStorage"));assert.ok(!ui.includes("data-discover"));assert.ok(!ui.includes("premium"));
});
