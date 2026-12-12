import assert from "node:assert/strict";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {comparisonSheetCodes,comparisonSheetForCode} from "../photo-comparison-model.mjs";
import {teacherGuideHtml} from "./premium/phase105-teacher-guide.mjs";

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

 // Phase103a: use the actual comparison saved by the browser, not a mock storage.
 const allBefore=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
 await page.goto(root+"#backup",{waitUntil:"domcontentloaded"});
 await page.locator("[data-transfer-download]").waitFor();
 const [fullDownload]=await Promise.all([page.waitForEvent("download"),page.locator("[data-transfer-download]").click()]);
 const fullRaw=await readFile(await fullDownload.path(),"utf8"),full=JSON.parse(fullRaw);
 assert.equal(full.schemaVersion,2);assert.equal(full.records.length,8);
 assert.equal(full.records.find(r=>r.key===key).raw,allBefore[key]);
 await page.locator("#backup-file").setInputFiles({name:"full.json",mimeType:"application/json",buffer:Buffer.from(fullRaw)});
 await page.locator(".backup-preview details summary").click();
 assert.match(await page.locator(".backup-preview details").innerText(),/端末に残す新しいメモ/);
 const old=structuredClone(doc),p=old.pairs[0],ref=p.photos[0],hash=ref.zoom.sha256==="f".repeat(64)?"0".repeat(64):"f".repeat(64);
 ref.zoom.sha256=hash;old.dataset.find(x=>x.id===ref.id).sha256=hash;p.key=JSON.stringify(p.photos.map(x=>[x.id,x.zoom.sha256]));
 const oldRaw="  "+JSON.stringify(old)+"  ",archive=structuredClone(full);archive.records.find(r=>r.key===key).raw=oldRaw;
 await page.locator("#backup-file").setInputFiles({name:"old.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(archive))});
 await page.waitForFunction(()=>document.querySelector(".backup-preview")?.textContent.includes("現在の写真台帳とは一致しません"));
 await page.locator(".backup-preview details summary").click();
 assert.ok((await page.locator(".backup-preview .journal-record").innerText()).includes(memo));
 assert.equal(await page.locator(".backup-preview script").count(),0);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"backup preview overflow "+width);
  if(width===390)await page.screenshot({path:"comparison-backup-mobile.png",animations:"disabled"});
 }
 const [recovered]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"元の比較メモJSONを取り出す"}).click()]);
 assert.equal(await readFile(await recovered.path(),"utf8"),oldRaw);
 assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),allBefore);
 await page.goto(root+"#compare/observe",{waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),current);
 console.log("PASS: full eight-key backup, old image-hash preview, exact JSON recovery, no storage writes, four viewport widths.");
 // Phase104a: test actual guided interaction using the existing comparison note.
 const guidedBefore=await page.evaluate(k=>localStorage.getItem(k),key);
 for(const [theme,code] of [["fur-feather","IC02-P01"],["eyes-face","IC02-P02"],["water-body","IC02-P03"],["leg-shape","IC02-P04"]]){
  await page.locator('[data-photo-theme="'+theme+'"]').click();await ready();
  assert.ok((await page.locator("#photo-compare-inquiry-code").innerText()).includes(code));
  assert.equal(await page.locator('[data-inquiry-step="observe"]').getAttribute("aria-pressed"),"true");
  await page.locator("#photo-compare-inquiry-next").click();
  assert.equal(await page.locator('[data-inquiry-step="reason"]').getAttribute("aria-pressed"),"true");
  await page.locator("#photo-compare-swap").click();
  assert.equal(await page.locator('[data-inquiry-step="reason"]').getAttribute("aria-pressed"),"true");
  await page.locator("#photo-compare-inquiry-next").click();
  assert.equal(await page.locator("#photo-compare-inquiry-sources a").count(),4);
  assert.equal(await page.locator('[data-inquiry-step="evidence"]').getAttribute("aria-pressed"),"true");
 }
 await page.locator('[data-photo-theme="fur-feather"]').click();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),current);
 await page.locator('[data-inquiry-step="reason"]').click();
 await page.locator("#photo-compare-inquiry-write").click();await saved();
 const headed=await page.locator("#photo-compare-memo").inputValue();
 assert.equal(headed,current+"\n\n【考えたこと（予想）】\n");
 assert.equal(await page.locator("#photo-compare-memo").evaluate(e=>e===document.activeElement),true);
 await page.locator("#photo-compare-inquiry-write").click();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),headed);
 await page.locator("#photo-compare-choose-left").click();
 await page.locator("#photo-compare-search").fill("ヤンバルクイナ");
 await page.locator('[data-photo-pick="okinawa-rail"]').click();
 assert.equal(await page.locator("#photo-compare-inquiry-code").innerText(),"自由観察");
 assert.equal(await page.locator('[data-inquiry-step="observe"]').getAttribute("aria-pressed"),"true");
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),"");
 await page.locator('[data-photo-theme="fur-feather"]').click();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),headed);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"guided inquiry overflow "+width);
  for(const b of await page.locator("[data-inquiry-step]").all()){const box=await b.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
  if(width===390){await page.locator(".photo-inquiry").scrollIntoViewIfNeeded();await page.screenshot({path:"photo-inquiry-mobile.png",animations:"disabled"});}
 }
 await page.locator("#photo-compare-memo").fill(current);await saved();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),current);
 assert.ok(guidedBefore);
 console.log("PASS: guided four themes, three stages, swap and free pair, memo headings, four viewport widths.");


 // Phase104b/c and 105: real image / paper code / print sample acceptance.
 const originalStorage=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
 const aCheck=page.locator('[data-observe-photo="amami-rabbit"][data-observe-target="target-1"][data-observe-choice="visible"]');
 await aCheck.click();assert.equal(await aCheck.getAttribute("aria-pressed"),"true");
 await page.locator("#photo-compare-swap").click();assert.equal(await aCheck.getAttribute("aria-pressed"),"true");
 await page.locator("#photo-compare-observation-save").click();await saved();
 assert.match(await page.locator("#photo-compare-memo").inputValue(),/【写真での観察チェック】/);
 assert.ok((await page.locator("#photo-compare-memo").inputValue()).startsWith(current));
 await page.locator("#photo-compare-swap").click();await page.locator("#photo-compare-memo").fill(current);await saved();
 assert.equal(await page.locator("#photo-compare-inquiry-sheet").getAttribute("href"),"#worksheet/IC02-P01");
 const stable=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
 assert.deepEqual(JSON.parse(stable[key]).pairs,JSON.parse(originalStorage[key]).pairs);
 await mkdir("phase105-print-preview",{recursive:true});const manifest=[];
 async function recordPdf(filename,buffer,code,kind){
  await writeFile("phase105-print-preview/"+filename,buffer);
  const pages=(buffer.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
  console.log("PRINT_PROOF",JSON.stringify({filename,pages,bytes:buffer.length}));
  assert.ok(buffer.length>1000);assert.equal(pages,1,filename+" must print on one A4 page");
  manifest.push({file:filename,code,kind,pages:1,bytes:buffer.length,sha256:createHash("sha256").update(buffer).digest("hex")});
 }
 for(const code of comparisonSheetCodes){
  const plan=comparisonSheetForCode(code);
  await page.goto(root+"#worksheet",{waitUntil:"domcontentloaded"});
  await page.locator("#worksheet-code").fill(code.toLowerCase());
  await page.locator("#worksheet-code-form button").click();
  await page.locator(".comparison-sheet").waitFor();
  await page.waitForFunction(()=>!document.querySelector("[data-comparison-print]")?.disabled);
  assert.equal(await page.locator(".comparison-sheet-image").count(),2);assert.equal(await page.locator(".comparison-sheet-stages section").count(),3);
  assert.ok(plan.printEligible);
  await page.setViewportSize({width:390,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"worksheet mobile overflow "+code);
  await page.locator("[data-sheet-answer='0']").fill("写真で見えたことを記録した。");
  assert.equal(await page.locator("[data-sheet-writing='0']").innerText(),"写真で見えたことを記録した。");
  await page.setViewportSize({width:1280,height:900});await page.emulateMedia({media:"print"});
  assert.equal(await page.locator(".comparison-sheet-tools").isVisible(),false);
  assert.equal(await page.locator(".comparison-sheet").isVisible(),true);
  await recordPdf(code+"-filled-proof.pdf",await page.pdf({format:"A4",preferCSSPageSize:true,printBackground:true}),code,"filled-proof");
  await page.emulateMedia({media:"screen"});await page.locator("[data-sheet-answer='0']").fill("");
  await page.emulateMedia({media:"print"});
  await recordPdf(code+"-worksheet.pdf",await page.pdf({format:"A4",preferCSSPageSize:true,printBackground:true}),code,"free-worksheet");
  await page.emulateMedia({media:"screen"});
  const guidePage=await context.newPage();
  try{
   await guidePage.setContent(teacherGuideHtml(code));await guidePage.evaluate(()=>document.fonts.ready);
   await recordPdf(code+"-teacher-guide.pdf",await guidePage.pdf({format:"A4",preferCSSPageSize:true,printBackground:true}),code,"private-teacher-sample");
   await writeFile("phase105-print-preview/"+code+"-teacher-guide.html",teacherGuideHtml(code));
  }finally{await guidePage.close();}
  await page.locator('.comparison-sheet-tools [data-page="compare/observe/'+code+'"]').click();
  await page.locator("#photo-comparison").waitFor();await ready();
  assert.ok((await page.locator("#photo-compare-inquiry-code").innerText()).includes(code));
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),stable,"paper lookup and print must not alter saved learning records");
 }
 await writeFile("phase105-print-preview/manifest.json",JSON.stringify({publicationApproved:false,productSalesEnabled:false,status:"private-print-proof",files:manifest},null,2));
 await page.goto(root+"#compare/observe",{waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),current);
 console.log("PASS: paper IDs, species-bound observation checks, four free sheets, four teacher samples, four filled proofs, unchanged storage.");
 await context.setOffline(true);await page.reload({waitUntil:"domcontentloaded"});await page.locator("#photo-comparison").waitFor();await ready();
 assert.equal(await page.locator("#photo-compare-memo").inputValue(),current);
 assert.deepEqual(await page.evaluate(k=>Object.fromEntries(Object.keys(localStorage).filter(x=>x!==k).sort().map(x=>[x,localStorage.getItem(x)])),key),existing,"other learning records unchanged");
 console.log("PASS: real-photo comparison, four themes, zoom/link/swap,77-photo picker,notes/export/import,old records unchanged,five widths,offline reload.");
}
