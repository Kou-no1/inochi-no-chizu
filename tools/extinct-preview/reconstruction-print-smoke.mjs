import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {makeArtReviewPacket} from "./reconstruction-plans.mjs";
const root=process.env.EXTINCT_PREVIEW_URL||"http://127.0.0.1:8000/tools/extinct-preview/";
const browser=await chromium.launch({headless:true});
const out="phase110b-print-proofs";
try{
 const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[],external=[];
 page.on("pageerror",e=>errors.push(String(e)));
 page.on("request",r=>{if(!r.url().startsWith(root.split("/tools/")[0]+"/")&&!r.url().startsWith("blob:")&&!r.url().startsWith("data:"))external.push(r.url());});
 await page.goto(root+"reconstruction-print.html",{waitUntil:"domcontentloaded"});
 await page.locator("[data-print-taxon]").first().waitFor();
 assert.equal(await page.locator("[data-print-taxon]").count(),8);
 const before=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
 assert.match(await page.locator(".plate-placeholder").innerText(),/未制作/);
 // Synthetic color chart tests placement only. Never label it as a real artwork.
 const data=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle="#e7dfcc";ctx.fillRect(0,0,1536,1024);ctx.fillStyle="#315c52";ctx.fillRect(384,256,768,512);ctx.fillStyle="white";ctx.font="64px sans-serif";ctx.fillText("TECHNICAL TEST ONLY",416,530);return c.toDataURL("image/png");});
 const png=Buffer.from(data.split(",")[1],"base64");
 const id="extinct-woolly-mammoth",f={name:"synthetic-chart.png",mime:"image/png",bytes:png.length,width:1536,height:1024,sha256:createHash("sha256").update(png).digest("hex")};
 const p=makeArtReviewPacket(id,{file:f,generation:"SYNTHETIC TECHNICAL FIXTURE",sourceSize:"1536×1024",upscale:"none"});
 await page.locator('[data-print-taxon="'+id+'"]').click();
 async function pair(packet,buffer=png){
  await page.locator("#proof-packet").setInputFiles({name:"review.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(packet))});
  await page.locator("#proof-art").setInputFiles({name:"synthetic-chart.png",mimeType:"image/png",buffer});
  await page.locator("#proof-bind").click();
 }
 await pair(p);
 await page.locator("#print-status").filter({hasText:"照合に成功"}).waitFor();
 assert.match(await page.locator(".plate-art-status").innerText(),/未達/);
 assert.match(await page.locator(".plate-caption").innerText(),/237 PPI/);
 const wrong=structuredClone(p);wrong.file.sha256="b".repeat(64);
 await pair(wrong);await page.locator("#print-status").filter({hasText:"前の候補は保持"}).waitFor();
 assert.equal(await page.locator(".plate-frame img").count(),1);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"proof overflow "+width);
  for(const b of await page.locator("[data-print-taxon]").all()){const box=await b.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
 }
 await mkdir(out,{recursive:true});
 // The print buttons use window.print; substitute only the native dialog
 // during browser automation and use Chromium's actual PDF print pipeline.
 await page.evaluate(()=>{window.print=()=>{document.documentElement.dataset.proofPrint="ready";};});
 async function proof(button,name,count){
  await page.evaluate(()=>delete document.documentElement.dataset.proofPrint);
  await page.locator(button).click();await page.locator('html[data-proof-print="ready"]').waitFor();
  assert.equal(await page.locator(".print-plate").count(),count);
  // Explicit screen emulation otherwise overrides page.pdf's default print media.
  // Verify the print-only DOM state before creating the actual PDF.
  let pdf;
  await page.emulateMedia({media:"print"});
  try{
   assert.equal(await page.locator(".print-controls").isVisible(),false,"editor must be excluded from print");
   assert.equal(await page.locator("body > header").isVisible(),false,"site header must be excluded from print");
   assert.equal(await page.locator("body > footer").isVisible(),false,"site footer must be excluded from print");
   assert.equal(await page.locator(".print-plate").first().isVisible(),true);
   pdf=await page.pdf({path:out+"/"+name,preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
  }finally{await page.emulateMedia({media:null});}
  const n=(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
  assert.equal(n,count,name+" actual PDF pages");
 }
 await proof("#print-current","synthetic-plate.pdf",1);
 await proof("#print-all","eight-plate-layout-proof.pdf",8);
 assert.equal(await page.locator(".plate-placeholder").count(),7);
 await page.locator('[data-print-layout="compact"]').click();
 assert.equal(await page.locator(".compact-plate").count(),8);
 assert.equal(await page.locator(".plate-note-lines i").count(),24);
 assert.match(await page.locator(".plate-art").filter({has:page.locator(".plate-frame img")}).innerText(),/325 PPI/);
 assert.match(await page.locator(".plate-art").filter({has:page.locator(".plate-frame img")}).innerText(),/大判または原画納品目標は未達/);
 await page.emulateMedia({media:"print"});
 const frame=await page.locator(".compact-plate .plate-frame").first().boundingBox();
 assert.ok(Math.abs(frame.width-120*96/25.4)<1&&Math.abs(frame.height-80*96/25.4)<1,"compact physical frame");
 await page.emulateMedia({media:null});
 await proof("#print-current","compact-synthetic-plate.pdf",1);
 await proof("#print-all","compact-eight-plate-layout-proof.pdf",8);
 await page.locator('[data-missing-mode="evidence"]').click();
 assert.equal(await page.locator(".evidence-only-plate").count(),7);
 assert.equal(await page.locator(".plate-placeholder").count(),0);
 assert.equal(await page.locator(".evidence-only-plate img").count(),0);
 assert.equal(await page.locator(".plate-frame img").count(),1);
 assert.match(await page.locator('[data-plate="extinct-passenger-pigeon"]').innerText(),/マーサ/);
 assert.match(await page.locator('[data-plate="extinct-japanese-wolf"]').innerText(),/タイリクオオカミ全体/);
 await proof("#print-all","mixed-eight-plate-proof.pdf",8);
 await page.locator('[data-print-taxon="extinct-passenger-pigeon"]').click();
 assert.equal(await page.locator(".evidence-only-plate").count(),1);
 await proof("#print-current","pigeon-evidence-only.pdf",1);
 await page.locator('[data-print-taxon="extinct-japanese-wolf"]').click();
 await proof("#print-current","wolf-evidence-only.pdf",1);
 await page.locator('[data-missing-mode="placeholder"]').click();
 await page.locator('[data-print-taxon="'+id+'"]').click();
 await page.locator('[data-print-layout="large"]').click();
 assert.equal(await page.locator(".compact-plate").count(),0);
 assert.match(await page.locator(".plate-art").filter({has:page.locator(".plate-frame img")}).innerText(),/237 PPI/);
 await writeFile(out+"/manifest.json",JSON.stringify({status:"technical-layout-proof-only",image:"synthetic color chart; no approved art",pages:[1,8,1,8,8,1,1,8],layouts:["large","compact","mixed-evidence"],publicationApproved:false,saleApproved:false},null,2));
 await page.locator('[data-print-taxon="extinct-dodo"]').click();assert.equal(await page.locator(".plate-frame img").count(),0);
 await page.locator('[data-print-taxon="'+id+'"]').click();assert.equal(await page.locator(".plate-frame img").count(),1);
 await page.locator("#print-clear").click();assert.equal(await page.locator(".plate-placeholder").count(),1);
 // With the sole synthetic image removed, exercise every evidence page,
 // including the longest mammoth record history. No placeholder or artwork.
 await page.locator('[data-missing-mode="evidence"]').click();
 await proof("#print-all","all-eight-evidence-proof.pdf",8);
 assert.equal(await page.locator(".evidence-only-plate").count(),8);
 assert.equal(await page.locator(".evidence-only-plate img").count(),0);
 assert.equal(await page.locator(".plate-note-lines i").count(),24);
 assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),before);
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log("PASS: packet/image binding, wrong hash guard, eight layouts, real Chromium A4 PDFs (1/8 pages), responsive controls, no writes.");
}finally{await browser.close();}
