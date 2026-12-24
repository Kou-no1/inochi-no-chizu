import test from "node:test";
import assert from "node:assert/strict";
import {photoComparisonThemes,publicComparisonPhotos,comparisonInquiryPlan,appendInquiryHeading,PHOTO_COMPARISON_MAX_MEMO,emptyPhotoComparison,updatePhotoMemo,photoPairMemo,serializePhotoComparison,parsePhotoComparison} from "../photo-comparison-model.mjs";
test("four curated themes have stable distinct material codes and three evidence-based stages",()=>{
 const codes=new Set();
 for(const theme of photoComparisonThemes){
  const p=comparisonInquiryPlan(theme.leftId,theme.rightId),swapped=comparisonInquiryPlan(theme.rightId,theme.leftId);
  assert.equal(p.id,theme.id);assert.match(p.code,/^IC02-P0[1-4]$/);codes.add(p.code);
  assert.deepEqual(p.stages.map(s=>s.id),["observe","reason","evidence"]);
  assert.equal(p.pairKey,swapped.pairKey);assert.deepEqual(p.stages,swapped.stages);
  assert.deepEqual(swapped.photos.map(x=>x.id),[theme.rightId,theme.leftId]);
  assert.ok(p.stages.every(s=>s.prompt&&s.hint));
  for(const src of p.sources){assert.match(src.photoSource,/^https:/);assert.match(src.catalogSource,/^https:/);}
 }
 assert.equal(codes.size,4);
});
test("free comparisons have generic questions and never claim a curated worksheet code",()=>{
 const pair=publicComparisonPhotos.filter(p=>!photoComparisonThemes.some(t=>[t.leftId,t.rightId].includes(p.id))).slice(0,2);
 assert.equal(pair.length,2);
 const p=comparisonInquiryPlan(...pair.map(p=>p.id));assert.equal(p.id,"free");assert.equal(p.code,null);assert.equal(p.stages.length,3);
 assert.match(p.stages[1].hint,/危険性、食用可否/);
 assert.throws(()=>comparisonInquiryPlan(pair[0].id,pair[0].id));
});
test("append preserves original memo, reuses the heading, and never truncates at capacity",()=>{
 const old="すでに書いたメモ\n  <script>文字</script>";
 const a=appendInquiryHeading(old,"observe");assert.ok(a.memo.startsWith(old+"\n\n"));assert.equal(a.added,true);
 assert.equal(a.caret,a.memo.length);
 const b=appendInquiryHeading(a.memo,"observe");assert.equal(b.added,false);assert.equal(b.memo,a.memo);
 const c=appendInquiryHeading(b.memo+"羽の形を見た","reason");assert.ok(c.memo.includes("羽の形を見た"));assert.match(c.memo,/【考えたこと（予想）】/);
 const full="x".repeat(PHOTO_COMPARISON_MAX_MEMO);assert.throws(()=>appendInquiryHeading(full,"evidence"),/上限/);assert.throws(()=>appendInquiryHeading(old,"unknown"));
 const state=updatePhotoMemo(emptyPhotoComparison(),c.memo);assert.equal(photoPairMemo(parsePhotoComparison(serializePhotoComparison(state))),c.memo);
});
test("uncertainty stays explicit in photographed exhibit examples",()=>{
 const p=comparisonInquiryPlan("giant-salamander","sharp-diving-beetle");
 assert.match(p.stages[2].hint,/交雑の有無も未確認/);assert.match(p.stages[0].hint,/判断できません/);
 const q=comparisonInquiryPlan("amami-rabbit","japanese-ptarmigan");assert.match(q.stages[0].hint,/夏羽/);assert.match(q.stages[0].hint,/剥製標本/);
});
