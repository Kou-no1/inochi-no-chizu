import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {worksheetFor,worksheetActions,normalizeWorksheetId} from "../worksheet-model.mjs";
import {worksheetLinks} from "../worksheet-links.mjs";
import {comparisonSheetCodes,comparisonSheetForCode,comparisonInquiryPlan,observationTargets,observationSummary,appendObservationSummary,PHOTO_COMPARISON_MAX_MEMO} from "../photo-comparison-model.mjs";
test("four IC02 paper codes resolve real registered photo pairs while old IDs remain unchanged",()=>{
 assert.equal(worksheetLinks.length,45);assert.deepEqual(comparisonSheetCodes,["IC02-P01","IC02-P02","IC02-P03","IC02-P04"]);
 for(const code of comparisonSheetCodes){
  const r=worksheetFor(code),p=comparisonSheetForCode(code);assert.equal(r.kind,"photo-inquiry");
  assert.deepEqual(r.speciesIds,p.photos.map(x=>x.id));assert.ok(worksheetActions(r).some(a=>a.route==="compare/observe/"+code));
  assert.equal(p.targets.length,3);assert.equal(p.stages.length,3);assert.equal(p.printReview,"candidate-only");
  assert.ok(p.photos.every(x=>x.conservativePpi>=300&&x.author&&x.licenseUrl&&x.source&&x.changes&&x.zoom.sha256));
  assert.deepEqual(p.frame,{width:78,height:44});
 }
 assert.equal(normalizeWorksheetId(" ｉｃ０２－ｐ０１ "),"IC02-P01");
 assert.equal(worksheetFor("IC02-P99"),null);assert.equal(comparisonSheetForCode("IC02-P99"),null);
});
test("check results belong to species and pair, not the left/right display order",()=>{
 const p=comparisonSheetForCode("IC02-P01"),[a,b]=p.photos,targets=observationTargets(p),checks={[a.id]:{[targets[0].id]:"visible"},[b.id]:{[targets[0].id]:"unclear"}};
 const text=observationSummary(p,checks);
 assert.ok(text.includes(a.name)&&text.includes(b.name)&&text.includes("見えた")&&text.includes("写真では分からない"));
 const swapped=comparisonInquiryPlan(b.id,a.id);
 assert.equal(observationSummary(swapped,checks),text);assert.equal(observationSummary(p,{}),"");
 assert.equal(observationSummary(p,{[a.id]:{"target-1":"invented"}}),"");
 const old="すでに観察したこと";const added=appendObservationSummary(old,text);
 assert.equal(added.memo,old+"\n\n"+text);assert.equal(added.added,true);
 assert.deepEqual(appendObservationSummary(added.memo,text),{memo:added.memo,added:false});
 assert.throws(()=>appendObservationSummary("x".repeat(PHOTO_COMPARISON_MAX_MEMO),text),/上限/);
});
test("worksheet preview is read-only and no candidate purchase is exposed",()=>{
 const w=readFileSync(new URL("../worksheet.mjs",import.meta.url),"utf8");
 assert.match(w,/maxlength="60"/);assert.match(w,/textContent=input.value/);assert.match(w,/印刷試作/);assert.match(w,/data-comparison-print disabled/);assert.ok(!w.includes("localStorage"));
 const p=readFileSync(new URL("../premium-data.mjs",import.meta.url),"utf8");assert.match(p,/"publicationApproved": false/);assert.match(p,/"releaseArticle": null/);
});
