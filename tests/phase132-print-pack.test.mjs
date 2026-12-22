import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("specimen worksheet uses explicit border rows",()=>{
 const html=read("tools/extinct-preview/scan-worksheet.html");
 const css=read("tools/extinct-preview/scan-worksheet.css");
 assert.equal((html.match(/<div class="lines" aria-hidden="true">/g)||[]).length,3);
 assert.equal((html.match(/<span><\/span>/g)||[]).length,12);
 assert.match(css,/\.worksheet \.lines>span\{border-bottom:1px solid #899399\}/);
 assert.doesNotMatch(css,/repeating-linear-gradient/);
});

test("shoulder worksheet keeps its three explicit borders",()=>{
 const css=read("tools/extinct-preview/scale-worksheet.css");
 assert.match(css,/\.worksheet \.lines\.short\{display:block;background:none;border-bottom:1px solid #899399/);
 assert.match(css,/\.worksheet \.lines\.short::before/);
 assert.match(css,/\.worksheet \.lines\.short::after/);
});

test("four-page review workflow fixes order and retention",()=>{
 const workflow=read(".github/workflows/phase132-four-page-print-review.yml");
 const order=[
  "01-scan-worksheet.pdf",
  "02-scan-teacher-guide.pdf",
  "03-scale-worksheet.pdf",
  "04-scale-teacher-guide.pdf"
 ];
 let offset=-1;
 for(const name of order){
  const next=workflow.indexOf(name);
  assert.ok(next>offset,name+" must keep the review order");
  offset=next;
 }
 assert.match(workflow,/Pages:\[\[:space:\]\]\*4/);
 assert.match(workflow,/pdftoppm -png/);
 assert.match(workflow,/pdftoppm -gray -png/);
 assert.match(workflow,/retention-days: 30/);
});
