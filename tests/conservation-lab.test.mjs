import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
import {researchCases,researchCase,researchCaseForNetwork,toggleAction,evaluatePlan,checkEvidence} from "../conservation-lab-model.mjs";
import {conservationMissions} from "../expedition-data.mjs";import {species} from "../data.mjs";import {networkCase} from "../ecosystem-network-model.mjs";import {stageArt} from "../stage-art.mjs";
test("five research cases derive from existing conservation missions and sources",()=>{
 assert.equal(researchCases.length,5);assert.equal(new Set(researchCases.map(c=>c.id)).size,5);
 for(const c of researchCases){
  const m=conservationMissions.find(q=>q.id===c.id);assert.equal(c.entryId,m.entryId);assert.equal(c.prompt,m.prompt);assert.equal(c.source,species.find(e=>e.id===c.entryId).source);
  assert.equal(networkCase(c.network).entryId,c.entryId);assert.equal(researchCaseForNetwork(c.network),c);assert.ok(stageArt[c.habitat]);
  assert.equal(c.actions.length,3);assert.equal(new Set(c.actions.map(x=>x.id)).size,3);assert.equal(c.actions.filter(x=>x.relevant).length,2);
  assert.equal(c.checks.length,2);assert.equal(c.checks.filter(x=>x.relevant).length,1);
 }
 assert.equal(researchCase("unknown"),null);
});
test("select two actions, reconsider, and distinguish potential from a real outcome",()=>{
 for(const c of researchCases){
  const [a,b]=c.actions.filter(x=>x.relevant),other=c.actions.find(x=>!x.relevant);
  let ids=toggleAction(c,[],a.id);assert.deepEqual(ids,[a.id]);assert.equal(evaluatePlan(c,ids),null);
  ids=toggleAction(c,ids,other.id);assert.equal(evaluatePlan(c,ids).complementary,false);assert.deepEqual(evaluatePlan(c,ids).missing,[b]);
  assert.deepEqual(toggleAction(c,ids,b.id),ids);ids=toggleAction(c,ids,other.id);ids=toggleAction(c,ids,b.id);
  const good=evaluatePlan(c,ids);assert.equal(good.complementary,true);assert.equal(good.missing.length,0);assert.match(good.caveat,/予測するものではありません/);
  assert.equal(evaluatePlan(c,[a.id,a.id]),null);assert.equal(evaluatePlan(c,[a.id,"fake"]),null);assert.deepEqual(toggleAction(c,ids,"fake"),ids);
  for(const e of c.checks)assert.equal(checkEvidence(c,e.id).correct,e.relevant);
 }
});
test("research routes are offline and do not write learner records",()=>{
 const read=n=>readFileSync(new URL("../"+n,import.meta.url),"utf8");
 for(const f of ["conservation-lab-model.mjs","conservation-lab.mjs"])assert.ok(read("sw.js").includes('"./'+f+'"'));
 assert.ok(read("expedition.mjs").includes('page==="research"'));assert.ok(read("ecosystem-network.mjs").includes("researchCaseForNetwork"));
 const ui=read("conservation-lab.mjs");for(const s of ["localStorage","registerDiscovery","data-discover","premium"])assert.ok(!ui.includes(s));
});
