import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {makeArtReviewPacket,reconstructionPlans} from "./reconstruction-plans.mjs";
const root=process.env.EXTINCT_PREVIEW_URL||"http://127.0.0.1:8000/tools/extinct-preview/";
const browser=await chromium.launch({headless:true});
const out="phase110c-learning-pack-proofs";
try{
 const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[],external=[];
 page.on("pageerror",e=>errors.push(String(e)));page.on("request",r=>{if(!r.url().startsWith(root.split("/tools/")[0]+"/")&&!r.url().startsWith("blob:")&&!r.url().startsWith("data:"))external.push(r.url());});
 await page.goto(root+"learning-pack.html",{waitUntil:"domcontentloaded"});
 await page.locator("[data-pack-lesson]").first().waitFor();
 const before=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
 assert.equal(await page.locator("[data-pack-lesson]").count(),5);
 const data=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const x=c.getContext("2d");x.fillStyle="#ded8c3";x.fillRect(0,0,c.width,c.height);x.fillStyle="#36584d";x.fillRect(400,300,700,400);return c.toDataURL("image/png");});
 const png=Buffer.from(data.split(",")[1],"base64"),id="extinct-woolly-mammoth",f={name:"synthetic-technical-chart.png",mime:"image/png",bytes:png.length,width:1536,height:1024,sha256:createHash("sha256").update(png).digest("hex")};
 const packet=makeArtReviewPacket(id,{file:f,generation:"synthetic technical fixture",sourceSize:"1536×1024",upscale:"none"});
 const pf={name:"review.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(packet))},af={name:"different-file-name.png",mimeType:"image/png",buffer:png};
 await page.locator("#pack-files").setInputFiles([pf,af]);
 await page.locator("#pack-scan").click();
 await page.locator("#pack-status").filter({hasText:"検査完了"}).waitFor();
 assert.match(await page.locator(".pack-summary").innerText(),/照合 1 \/ 8/);assert.match(await page.locator(".pack-summary").innerText(),/技術目安を満たす 0 \/ 8/);
 assert.equal(await page.locator(".pack-row").count(),8);
 assert.match(await page.locator(".pack-row").filter({hasText:"ケナガマンモス"}).innerText(),/237 PPI/);
 assert.match(await page.locator(".pack-row").filter({hasText:"ケナガマンモス"}).innerText(),/325 PPI/);
 assert.match(await page.locator("#pack-result").innerText(),/小型図版の配置目安 1 \/ 8/);
 const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#pack-export").click()]);
 const report=JSON.parse(await readFile(await download.path(),"utf8"));assert.equal(report.matched,1);assert.equal(report.technicalPreflightComplete,false);assert.equal(report.compactPlacementCount,1);assert.equal(report.productionReady,0);assert.equal(report.saleApproved,false);assert.equal(report.publicationApproved,false);
 await page.locator("#pack-files").setInputFiles([pf,af,{...af,name:"duplicate.png"}]);await page.locator("#pack-scan").click();await page.locator("#pack-status").filter({hasText:"検査完了"}).waitFor();assert.match(await page.locator(".pack-summary").innerText(),/照合 0 \/ 8/);assert.match(await page.locator("#pack-result").innerText(),/重複/);
 await page.locator("#pack-reset").click();assert.equal(await page.locator("#pack-export").isDisabled(),true);assert.equal(await page.locator(".pack-row").count(),0);
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow at "+width);for(const b of await page.locator("[data-pack-lesson],[data-pack-mode]").all()){const box=await b.boundingBox();assert.ok(box.width>=48&&box.height>=48);}}
 await mkdir(out,{recursive:true});
 await page.evaluate(()=>{window.print=()=>{document.documentElement.dataset.packPrint="ready";};});
 async function proof(name,count){
  await page.evaluate(()=>delete document.documentElement.dataset.packPrint);
  await page.locator("#pack-print").click();await page.locator('html[data-pack-print="ready"]').waitFor();
  const pdf=await page.pdf({path:out+"/"+name,preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
  assert.equal((pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,count,name+" actual PDF pages");
  return {name,count,sha256:createHash("sha256").update(pdf).digest("hex")};
 }
 const manifest=[];
 for(const [i,b] of (await page.locator("[data-pack-lesson]").all()).entries()){
  const caseId=await b.getAttribute("data-pack-lesson");
  await page.locator('[data-pack-lesson="'+caseId+'"]').click();
  await page.locator('[data-pack-mode="student"]').click();
  assert.equal(await page.locator(".student-sheet").count(),1);assert.equal(await page.locator(".sheet-question").count(),2);assert.equal(await page.locator(".sheet-lines i").count(),7);
  assert.equal(await page.locator(".student-sheet .teacher-answer").count(),0);
  manifest.push(await proof("case-"+(i+1)+"-student.pdf",1));
  await page.locator('[data-pack-mode="teacher"]').click();
  assert.equal(await page.locator(".teacher-sheet .teacher-answer").count(),2);
  manifest.push(await proof("case-"+(i+1)+"-teacher.pdf",1));
 }
 await page.locator('[data-pack-mode="all"]').click();
 assert.equal(await page.locator(".learning-sheet").count(),10);assert.equal(await page.locator(".student-sheet").count(),5);assert.equal(await page.locator(".teacher-sheet").count(),5);
 manifest.push(await proof("all-ten-learning-sheets.pdf",10));
 await writeFile(out+"/manifest.json",JSON.stringify({status:"draft-learning-pack",publicationApproved:false,saleApproved:false,worksheetCount:5,teacherCount:5,proofs:manifest},null,2));
 assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),before);
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);console.log("PASS: local batch hash match, duplicates blocked, explicit JSON export, 10 individual A4 sheets and combined 10-page PDF, four widths, no remote/persistent writes.");
}finally{await browser.close();}
