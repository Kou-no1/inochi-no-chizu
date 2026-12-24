import test from "node:test";
import assert from "node:assert/strict";
import {cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";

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


test("artifact manifests work after extraction into a different directory", (t) => {
 const workflow = read(".github/workflows/phase132-four-page-print-review.yml");
 const manifestCommands = workflow.match(/^          \(\n(?:(?!^          \)).*\n)*^          \)/m)?.[0];
 assert.ok(manifestCommands?.includes("SHA256SUMS.txt"), "manifest commands must run in the artifact directory");

 const temp = mkdtempSync(join(tmpdir(), "phase132-print-pack-"));
 t.after(() => rmSync(temp, {recursive: true, force: true}));

 const out = "original artifact";
 const source = join(temp, out);
 mkdirSync(source);
 writeFileSync(join(source, "01-scan-worksheet.pdf"), "scan");
 writeFileSync(join(source, "inochi-four-page-print-review.pdf"), "four pages");

 execFileSync("bash", ["-ec", "out=\"$1\"\n" + manifestCommands, "phase132", out], {cwd: temp});
 const extracted = join(temp, "downloaded artifact");
 cpSync(source, extracted, {recursive: true});
 rmSync(source, {recursive: true});

 const verified = execFileSync("sha256sum", ["--check", "--strict", "SHA256SUMS.txt"], {
  cwd: extracted,
  encoding: "utf8"
 });
 assert.equal(verified, "01-scan-worksheet.pdf: OK\ninochi-four-page-print-review.pdf: OK\n");
 assert.deepEqual(
  readFileSync(join(extracted, "file-sizes.txt"), "utf8").trim().split("\n").map((line) => line.trim().split(/\s+/)),
  [["4", "01-scan-worksheet.pdf"], ["10", "inochi-four-page-print-review.pdf"], ["14", "total"]]
 );
});
