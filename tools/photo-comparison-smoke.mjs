import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

// Run against the real, filtered distribution and its registered WebP photos.
export async function verifyPhotoComparison(page,context,root){
 const key="inochi-photo-comparison-v1";
 await context.setOffline(false);
 const existing=await page.evaluate(k=>Object.fromEntries(Object.keys(localStorage).filter(x=>x!==k).sort().map(x=>[x,localStorage.getItem(x)])),key);
 await page.goto(root+"#compare/observe",{waitUntil:"domcontentloaded"});
 await page.locator("#photo-comparison").waitFor();
 const ready=()=>page.waitForFunction(()=>["left","right"].every(s=>{const im=document.getElementById("photo-compare-"+s+"-image");return im?.complete&&im.naturalWidth>0;}));
 const selected=side=>page.locator("#photo-compare-"+side+"-image").getAttribute("data-photo-id");
 const saved=()=>page.waitForFunction(()=>document.querySelector("#photo-compare-status")?.textContent.includes("この端末に保存しました。"));
 await ready();
 assert.equal(await selected("left"),"amami-rabbit");
 assert.equal(await selected("right"),"japanese-ptarmigan");
 const initialWidth=(await page.locator("#photo-compare-left-image").boundingBox()).width;
 await page.locator('#photo-compare-left-zoom [data-photo-zoom="2"]').click();
 assert.ok((await page.locator("#photo-compare-left-image").boundingBox()).width>initialWidth*1.8,"left image really enlarges");
 assert.equal(await page.locator('#photo-compare-right-zoom [data-photo-zoom="1"]').getAttribute("aria-pressed"),"true");
 const memo="ウサギとライチョウの表面を観察。<script>文字のまま</script>";
 await page.locator("#photo-compare-memo").fill(memo);
 await page.locator("#photo-compare-swap").click();
 assert.equal(await selected("left"),"japanese-ptarmigan");
 assert.equal(await selected("right"),"amami-rabbit");
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),memo);
 await page.locator("#photo-compare-link").click();
 await page.locator('#photo-compare-left-zoom [data-photo-zoom="4"]').click();
 assert.equal(await page.locator('#photo-compare-right-zoom [data-photo-zoom="4"]').getAttribute("aria-pressed"),"true");
 for(const theme of ["eyes-face","water-body","leg-shape","fur-feather"]){
  await page.locator('[data-photo-theme="'+theme+'"]').click();await ready();
  if(theme!=="fur-feather")assert.equal(await page.locator("#photo-compare-memo").inputValue(),"");
 }
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),memo);
 await page.locator("#photo-compare-choose-left").focus();await page.keyboard.press("Enter");
 await page.locator("#photo-compare-picker[open]").waitFor();
 assert.equal(await page.locator("#photo-compare-picker [data-photo-pick]").count(),77);
 await page.locator("#photo-compare-search").fill("シャープ");
 await page.locator('[data-photo-pick="sharp-diving-beetle"]').click();
 assert.equal(await selected("left"),"sharp-diving-beetle");
 assert.equal(await selected("right"),"japanese-ptarmigan");
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),"");
 await page.locator("#photo-compare-choose-right").click();await page.keyboard.press("Escape");
 assert.equal(await page.locator("#photo-compare-choose-right").evaluate(el=>el===document.activeElement),true);
 await page.locator('[data-photo-theme="fur-feather"]').click();
 await saved();
 await page.reload({waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),memo);
 const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#photo-compare-export").click()]);
 const raw=await readFile(await download.path(),"utf8"),doc=JSON.parse(raw);
 assert.equal(doc.format,"inochi-photo-comparison");assert.equal(doc.dataset.length,77);
 assert.ok(doc.pairs.some(p=>p.memo===memo));assert.equal(raw.includes("data:image/"),false);
 const current="端末に残す新しいメモ";
 await page.locator("#photo-compare-memo").fill(current);
 await saved();
 await page.locator("#photo-compare-import-file").setInputFiles({name:"notes.json",mimeType:"application/json",buffer:Buffer.from(raw)});
 await page.waitForFunction(()=>document.querySelector("#photo-compare-status").textContent.includes("読み込みました"));
 await saved();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),current);
 const beforeBad=await page.evaluate(k=>localStorage.getItem(k),key);
 const invalid=structuredClone(doc);invalid.dataset[0].sha256="0".repeat(64);
 await page.locator("#photo-compare-import-file").setInputFiles({name:"bad.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(invalid))});
 await page.waitForFunction(()=>document.querySelector("#photo-compare-status").textContent.includes("読み込めませんでした"));
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),beforeBad);
 for(const width of [320,390,768,1024,1440]){
  await page.setViewportSize({width,height:1000});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"photo comparison overflow "+width);
  for(const id of ["choose-left","choose-right","swap","link","export"]){
   assert.ok((await page.locator("#photo-compare-"+id).boundingBox()).height>=48,"photo comparison control "+id);
  }
  if(width===390||width===1440){await page.locator("#photo-comparison").scrollIntoViewIfNeeded();await page.screenshot({path:width===390?"photo-comparison-mobile.png":"photo-comparison-desktop.png",animations:"disabled"});}
 }
 await context.setOffline(true);await page.reload({waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),current);
 assert.deepEqual(await page.evaluate(k=>Object.fromEntries(Object.keys(localStorage).filter(x=>x!==k).sort().map(x=>[x,localStorage.getItem(x)])),key),existing,"other learning records unchanged");
 console.log("PASS: real-photo comparison, four themes, zoom/link/swap,77-photo picker,notes/export/import,old records unchanged,five widths,offline reload.");
}
