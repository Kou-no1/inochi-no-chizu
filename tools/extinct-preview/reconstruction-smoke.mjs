import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
const root=process.env.EXTINCT_PREVIEW_URL||"http://127.0.0.1:8000/tools/extinct-preview/";
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[],external=[];
 page.on("pageerror",e=>errors.push(String(e)));
 page.on("request",r=>{if(!r.url().startsWith(root.split("/tools/")[0]+"/")&&!r.url().startsWith("blob:")&&!r.url().startsWith("data:"))external.push(r.url());});
 await page.goto(root+"reconstruction-studio.html",{waitUntil:"domcontentloaded"});
 await page.locator("[data-studio-taxon]").first().waitFor();
 assert.equal(await page.locator("[data-studio-taxon]").count(),8);
 assert.equal(await page.locator("[data-studio-export]").isDisabled(),true);
 const before=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
 const [brief]=await Promise.all([page.waitForEvent("download"),page.locator("#studio-briefs").click()]);
 const md=await readFile(await brief.path(),"utf8");assert.ok(md.includes("ケナガマンモス")&&md.includes("ファタリス")&&md.includes("独立科学/権利審査前"));
 // A geometric color test chart, not a generated reconstruction or specimen.
 async function fixture(type,w,h){
  const data=await page.evaluate(({type,w,h})=>{const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");ctx.fillStyle="#ede8d5";ctx.fillRect(0,0,w,h);ctx.fillStyle="#385267";ctx.fillRect(w/4,h/4,w/2,h/2);return c.toDataURL(type,.9);},{type,w,h});
  assert.ok(data.startsWith("data:"+type+";base64,"));return Buffer.from(data.split(",")[1],"base64");
 }
 const png=await fixture("image/png",2400,1600);
 await page.locator("#studio-generation").fill("技術検証用の合成色見本（復元画ではない）");
 await page.locator("#studio-file").setInputFiles({name:"synthetic-test-chart.png",mimeType:"image/png",buffer:png});
 await page.locator(".studio-status").filter({hasText:"寸法・画像デコード・SHA-256確認済み"}).waitFor();
 assert.match(await page.locator(".studio-hash").innerText(),new RegExp(createHash("sha256").update(png).digest("hex")));
 assert.match(await page.locator(".studio-preview + p").innerText(),/実物写真ではありません/);
 assert.equal(await page.locator("#studio-generation").inputValue(),"技術検証用の合成色見本（復元画ではない）");
 for(const b of await page.locator('[data-studio-value="checked-in-draft"]').all())await b.click();
 assert.match(await page.locator(".studio-count").innerText(),/4 \/ 4/);
 await page.locator("#studio-notes").fill("形態確認ではなくUIのテスト。<script>は文字列。</script>");
 const [report]=await Promise.all([page.waitForEvent("download"),page.locator("[data-studio-export]").click()]);
 const packet=JSON.parse(await readFile(await report.path(),"utf8"));
 assert.equal(packet.entryId,"extinct-dodo");assert.equal(packet.file.width,2400);assert.equal(packet.file.height,1600);
 assert.equal(packet.file.sha256,createHash("sha256").update(png).digest("hex"));
 assert.equal(packet.printResolution.meetsTarget,true);assert.equal(packet.publicationApproved,false);assert.equal(packet.saleApproved,false);assert.equal(packet.assetPath,null);assert.equal(packet.scienceReview,"pending-independent");
 assert.ok(packet.notes.includes("<script>"));
 await page.locator("#studio-file").setInputFiles({name:"bad.png",mimeType:"image/png",buffer:Buffer.from("not an image")});
 await page.locator(".studio-status").filter({hasText:"前の候補を保持"}).waitFor();
 assert.match(await page.locator(".studio-count").innerText(),/4 \/ 4/);
 await page.locator('[data-studio-taxon="extinct-great-auk"]').click();assert.equal(await page.locator("[data-studio-export]").isDisabled(),true);
 for(const [mime,ext] of [["image/jpeg","jpg"],["image/webp","webp"]]){
  const b=await fixture(mime,1536,1024);
  await page.locator("#studio-file").setInputFiles({name:"synthetic-test-chart."+ext,mimeType:mime,buffer:b});
  await page.locator(".studio-status").filter({hasText:"寸法・画像デコード・SHA-256確認済み"}).waitFor();
  assert.match(await page.locator("#studio .specimen-meta").innerText(),/寸法または比率目安を満たさない/);
 }
 await page.locator('[data-studio-taxon="extinct-dodo"]').click();
 assert.match(await page.locator(".studio-count").innerText(),/4 \/ 4/);
 assert.ok((await page.locator("#studio-notes").inputValue()).includes("<script>"));
 await page.locator("[data-studio-clear]").click();assert.equal(await page.locator("[data-studio-export]").isDisabled(),true);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"studio overflow "+width);
  for(const b of await page.locator("[data-studio-taxon],[data-studio-check]").all()){const box=await b.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
 }
 await mkdir("phase106-preview-screenshots",{recursive:true});await page.screenshot({path:"phase106-preview-screenshots/reconstruction-studio.png",fullPage:true});
 assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),before);
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log("PASS: 8 briefs, three static raster types, real decoded dimensions and hash, pending-only JSON, replacement guard, per-taxon drafts, 4 widths, no persistent or remote writes. Synthetic image only.");
}finally{await browser.close();}
