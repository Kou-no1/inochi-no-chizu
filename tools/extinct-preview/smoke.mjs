import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
const root=process.env.EXTINCT_PREVIEW_URL||"http://127.0.0.1:8000/tools/extinct-preview/";
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[];
 page.on("pageerror",e=>errors.push(String(e)));
 await page.goto(root,{waitUntil:"domcontentloaded"});
 await page.locator('[data-entry="extinct-dodo"]').waitFor();
 const before=await page.evaluate(()=>Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]));
 assert.equal(await page.locator("[data-entry]").count(),8);
 await mkdir("phase106-preview-screenshots",{recursive:true});
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"gallery overflow "+width);
  for(const b of await page.locator("[data-entry]").all()){const box=await b.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
  if(width===390||width===1440)await page.screenshot({path:"phase106-preview-screenshots/gallery-"+width+".png",fullPage:true});
 }
 await page.locator('[data-mode="timeline"]').click();assert.equal(await page.locator(".timeline .record").count(),18);
 await page.locator('[data-filter="extinct-thylacine"]').click();assert.equal(await page.locator(".timeline .record").count(),15);
 await page.locator('[data-filter="extinct-thylacine"]').click();assert.equal(await page.locator(".timeline .record").count(),18);
 assert.match(await page.locator(".timeline .year").last().innerText(),/約4,000年前/);
 await page.locator('[data-filter="extinct-woolly-mammoth"]').click();assert.equal(await page.locator(".timeline .record").count(),14);
 await page.locator('[data-filter="extinct-woolly-mammoth"]').click();assert.equal(await page.locator(".timeline .record").count(),18);
 await page.locator('[data-record-entry="extinct-japanese-wolf"]').first().click();
 assert.match(await page.locator("#content article .scientific").first().innerText(),/亜種/);
 assert.match(await page.locator(".media-review").innerText(),/画像未採用/);
 await page.locator('[data-mode="timeline"]').click();
 await page.locator('[data-record-entry="extinct-thylacine"]').first().click();assert.match(await page.locator("#content article h2").innerText(),/フクロオオカミ/);
 await page.locator("[data-open-quiz]").click();await page.locator('[data-answer="0"]').click();assert.match(await page.locator(".feedback").innerText(),/もう一度/);
 await page.locator('[data-answer="1"]').click();assert.match(await page.locator(".feedback").innerText(),/合っています/);
 await page.setViewportSize({width:390,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await page.screenshot({path:"phase106-preview-screenshots/evidence-quiz.png",fullPage:true});
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])),before);
 assert.deepEqual(errors,[]);console.log("PASS: eight taxa, separated historical/palaeontological timeline, media gates, evidence quiz, four widths, no atlas writes.");
}finally{await browser.close();}
