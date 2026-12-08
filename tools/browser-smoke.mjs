import {chromium} from "playwright";
import assert from "node:assert/strict";
const root=process.env.ATLAS_URL||"http://127.0.0.1:8000/";
const browser=await chromium.launch({headless:true});
try{
const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:"allow"});
const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(String(e)));
await page.goto(root,{waitUntil:"domcontentloaded"});await page.locator(".museum-hero").waitFor();
assert.equal(await page.locator(".museum-mosaic figure").count(),3);assert.equal(await page.locator(".museum-stages .museum-stage").count(),6);assert.equal(await page.locator(".museum-room").count(),6);
assert.equal(await page.locator(".museum-stages .museum-ai-landscape").count(),6);
await page.locator(".museum-stages .museum-stage").last().scrollIntoViewIfNeeded();await page.waitForFunction(()=>[...document.querySelectorAll(".museum-stages .museum-ai-landscape")].every(img=>img.complete&&img.naturalWidth===512&&img.naturalHeight===512));assert.equal(await page.locator(".museum-stages .stage-ai-label").count(),6);await page.locator(".museum-hero").scrollIntoViewIfNeeded();
await page.waitForFunction(()=>[...document.querySelectorAll(".museum-mosaic img")].every(img=>img.complete&&img.naturalWidth>0));
await page.screenshot({path:"museum-desktop.png",animations:"disabled"});
await page.locator(".home-learning-hero").scrollIntoViewIfNeeded();
await page.screenshot({path:"home-purpose-desktop.png",animations:"disabled"});
assert.equal(await page.locator("[data-home-action]").count(),6);
assert.equal(await page.locator("[data-home-grade]").count(),10);
assert.equal(await page.locator("[data-home-grade='']").getAttribute("aria-pressed"),"true");
await page.locator("[data-home-grade='5']").click();assert.match(await page.locator(".home-recommend").innerText(),/魚と貝/);
await page.reload({waitUntil:"domcontentloaded"});assert.equal(await page.locator("[data-home-grade='5']").getAttribute("aria-pressed"),"true");
await page.locator(".home-recommend-start").click();await page.locator(".sample-observe").waitFor();
assert.match(await page.locator(".sample-read h3").first().innerText(),/ミヤコタナゴ/);
assert.equal(await page.locator("main [data-page='premium']").count(),0);
await page.locator("[data-sample-answer='1']").click();assert.equal(await page.locator(".sample-completion").isVisible(),false);
await page.locator("[data-sample-retry]").click();await page.locator("[data-sample-answer='0']").click();assert.equal(await page.locator(".sample-completion").isVisible(),true);
await page.locator(".sample-completion [data-open]").click();await page.locator(".detail-info").waitFor();assert.match(await page.locator(".detail-info h1").innerText(),/ミヤコタナゴ/);
await page.locator(".back").click();await page.locator(".sample-observe").waitFor();await page.locator(".sample-intro [data-page='map']").click();await page.locator(".home-learning-hero").waitFor();
await page.locator(".home-course-start").click();await page.locator(".course-lesson").waitFor();
assert.match(await page.locator(".course-head h1").innerText(),/魚と貝/);
assert.match(await page.locator(".course-progress").innerText(),/0 \/ 3/);
await page.locator("[data-course-answer='1']").click();assert.match(await page.locator(".course-feedback").innerText(),/資料を見直そう/);assert.match(await page.locator(".course-progress").innerText(),/0 \/ 3/);
await page.locator("[data-course-answer='0']").click();assert.match(await page.locator(".course-feedback").innerText(),/正解/);assert.match(await page.locator(".course-progress").innerText(),/1 \/ 3/);
await page.locator(".course-deeper").click();await page.locator(".sample-observe").waitFor();await page.locator(".course-return button").click();await page.locator(".course-lesson").waitFor();
assert.match(await page.locator(".course-progress").innerText(),/1 \/ 3/);
await page.locator(".course-next [data-page='course/5/water-network']").click();await page.locator(".course-question").waitFor();await page.locator("[data-course-answer='1']").click();assert.match(await page.locator(".course-progress").innerText(),/2 \/ 3/);
await page.locator(".course-next [data-page='course/5/protect-network']").click();await page.locator(".course-question").waitFor();await page.locator("[data-course-answer='2']").click();assert.match(await page.locator(".course-progress").innerText(),/3 \/ 3/);assert.equal(await page.locator(".course-finish").isVisible(),true);
await page.reload({waitUntil:"domcontentloaded"});await page.locator(".course-lesson").waitFor();assert.match(await page.locator(".course-progress").innerText(),/3 \/ 3/);assert.equal(await page.locator("main [data-page='premium']").count(),0);
assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("inochi-course-v1")).completed["5"]),["fish-eggs","water-network","protect-network"]);
await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:"course-desktop.png",animations:"disabled"});
for(const width of [320,375,390,768,1024,1440]){
  await page.setViewportSize({width,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"course overflow at "+width);
  assert.ok(await page.locator(".course-step,.course-answer").evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().width>=48&&b.getBoundingClientRect().height>=48)),"course target at "+width);
  if(width===390){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:"course-mobile.png",animations:"disabled"});}
}
await page.setViewportSize({width:1280,height:900});
await page.locator(".course-head [data-page='course']").click();await page.locator(".course-catalog").waitFor();assert.equal(await page.locator(".course-catalog-button").count(),9);
for(const grade of ["pre","1","2","3","4","5","6","middle","older"]){
  await page.locator(".course-catalog-button[data-page='course/"+grade+"']").click();await page.locator(".course-lesson").waitFor();assert.equal(await page.locator(".course-step").count(),3);assert.equal(await page.locator(".course-answer").count(),3);await page.locator(".course-head [data-page='course']").click();await page.locator(".course-catalog").waitFor();
}
await page.locator(".course-catalog-button[data-page='course/5']").click();await page.locator(".course-lesson").waitFor();await page.locator(".course-reset summary").click();page.once("dialog",d=>d.accept());await page.locator("[data-course-reset]").click();assert.match(await page.locator(".course-progress").innerText(),/0 \/ 3/);
await page.locator(".course-head [data-page='map']").click();await page.locator(".home-learning-hero").waitFor();
await page.locator("[data-home-grade='']").click();assert.equal(await page.locator(".home-recommend").count(),0);
for(const width of [320,375,390,768,1024,1440]){
  await page.setViewportSize({width,height:844});
  assert.ok(await page.locator(".home-learning-hero").evaluate(el=>el.scrollWidth<=el.clientWidth+2),"home hero overflow at "+width);
  assert.ok(await page.locator("[data-home-action]").evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().width>=48&&b.getBoundingClientRect().height>=48)),"home target size at "+width);
  assert.ok(await page.locator("[data-home-grade]").evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=48&&b.getBoundingClientRect().width>=48)),"grade target size at "+width);
  if(width===390){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:"home-purpose-mobile.png",animations:"disabled"});}
}
await page.setViewportSize({width:1280,height:900});
await page.locator("[data-home-action='observe']").focus();await page.keyboard.press("Enter");await page.locator(".sample-observe").waitFor();await page.locator(".sample-intro [data-page='map']").click();await page.locator(".museum-hero").waitFor();

await page.locator(".premium-entrance [data-page=\"premium\"]").click();await page.locator(".premium-hero").waitFor();assert.match(await page.locator(".premium-state").innerText(),/販売開始前/);assert.equal(await page.locator(".premium-product").count(),3);assert.equal(await page.locator(".premium-species>div").count(),20);assert.equal(await page.locator(".premium-hero a.premium-primary").count(),0);await page.locator(".premium-hero [data-page='premium/sample']").click();await page.locator(".sample-observe").waitFor();assert.equal(await page.locator(".sample-choice").count(),3);await page.waitForFunction(()=>document.querySelector(".sample-picture img")?.naturalWidth>0);await page.locator("[data-sample-answer='0']").click();assert.match(await page.locator(".sample-feedback").innerText(),/根拠/);await page.locator("[data-sample-retry]").click();await page.locator("[data-sample-answer='1']").click();assert.match(await page.locator(".sample-feedback").innerText(),/正解/);await page.locator(".sample-choice[data-page='premium/sample/miyako-bitterling']").click();assert.match(await page.locator(".sample-read h3").first().innerText(),/ミヤコタナゴ/);await page.locator("[data-sample-answer='0']").click();assert.match(await page.locator(".sample-feedback").innerText(),/正解/);await page.emulateMedia({media:"print"});assert.equal(await page.locator(".sample-quiz").isVisible(),false);assert.equal(await page.locator(".sample-sheet").isVisible(),true);const samplePdf=await page.pdf({format:"A4",preferCSSPageSize:true,printBackground:true});assert.ok(samplePdf.length>1000);assert.equal((samplePdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,1,"free sample must print on one page");await page.emulateMedia({media:"screen"});await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"sample mobile overflow");await page.locator(".sample-intro [data-page='premium']").click();assert.equal(await page.locator("body").evaluate(e=>e.classList.contains("print-premium-sample")),false);await page.setViewportSize({width:1280,height:900});await page.locator(".premium-free [data-page=\"atlas\"]").click();await page.locator('nav [data-page="map"]').click();await page.locator(".museum-hero [data-jump-map]").click();assert.ok(await page.locator("#museum-map").isVisible());
await page.locator('nav [data-page="gallery"]').click();
await page.locator("#gallery-results .gallery-card").first().waitFor();
assert.ok(await page.locator(".gallery-card").count()>=52);
await page.locator('[data-ggroup="endemic"]').click();await page.locator("#gallery-search").fill("やんばるくいな");
assert.equal(await page.locator(".gallery-card").count(),1);
await page.locator('[data-gfav="okinawa-rail"]').click();assert.equal(await page.locator('[data-gfav="okinawa-rail"]').getAttribute("aria-pressed"),"true");
await page.locator('[data-page="gallery/show/okinawa-rail"]').click();await page.locator(".gallery-stage").waitFor();
await page.waitForFunction(()=>{const img=document.querySelector(".gallery-stage img");return img?.complete&&img.naturalWidth>0;});
await page.locator(".gallery-stage [data-media-zoom]").click();await page.locator("#media-viewer[open]").waitFor();
await page.locator("#media-viewer [data-scale='2']").click();assert.equal(await page.locator("#media-viewer [data-scale='2']").getAttribute("aria-pressed"),"true");await page.keyboard.press("Escape");
await page.locator('.gallery-back [data-page="gallery/quiz"]').click();await page.locator(".gallery-quiz").waitFor();
await page.locator("[data-ghint]").click();assert.equal(await page.locator("[data-ghint]").getAttribute("aria-expanded"),"true");
await page.locator("[data-ganswer='1']").click();await page.locator("[data-gretry]").click();await page.locator("[data-ganswer='0']").click();assert.match(await page.locator(".gallery-feedback").innerText(),/正解/);
await page.locator("[data-gnext]").click();await page.locator("[data-ganswer]").first().waitFor();
const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("inochi-gallery-v1")));
assert.deepEqual(saved.favorites,["okinawa-rail"]);assert.deepEqual(saved.completed,["rail-beak"]);
await page.setViewportSize({width:390,height:844});await page.goto(root+"#gallery",{waitUntil:"domcontentloaded"});await page.locator(".gallery-card").first().waitFor();await page.locator("[data-gfavorites]").click();assert.equal(await page.locator(".gallery-card").count(),1);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"mobile page horizontal overflow");
await page.locator('nav [data-page="study"]').click();await page.locator(".eco-lesson").first().waitFor();assert.equal(await page.locator(".eco-lesson").count(),7);
await page.locator('[data-page="study/body"]').click();await page.locator(".body-diagram").waitFor();await page.locator('[data-body-diagram="fish"]').click();await page.locator('[data-body-part="gill"]').click();assert.match(await page.locator(".body-lab .eco-challenge").innerText(),/酸素/);
await page.locator('[data-page="study/sheet"]').click();await page.locator("#worksheet-preview").waitFor();
await page.locator("#study-search").fill("みやこたなご");await page.locator('[data-study-id="miyako-bitterling"]').click();assert.match(await page.locator("#worksheet-preview").innerText(),/ミヤコタナゴ/);
await page.locator('[data-template="compare"]').click();assert.equal(await page.locator(".sheet-comparison>section").count(),2);
await page.locator('[data-template="ecosystem"]').click();await page.locator('[data-study-lesson="mussel-fish"]').click();assert.match(await page.locator("#worksheet-preview").innerText(),/二枚貝/);
await page.emulateMedia({media:"print"});assert.equal(await page.locator(".study-settings").isVisible(),false);assert.equal(await page.locator("#worksheet-preview").isVisible(),true);await page.emulateMedia({media:"screen"});
await page.locator('nav [data-page="explore"]').click();await page.locator('[data-page="explore/region/kanto"]').waitFor();for(const area of ["hokkaido","tohoku","shikoku"]){assert.equal(await page.locator('[data-page="explore/region/'+area+'"]').count(),1);}
await page.locator('[data-page="explore/region/kanto"]').click();await page.locator("[data-exp-answer]").first().waitFor();
await page.locator('[data-exp-answer]:not([data-exp-answer="miyako-bitterling"])').first().click();await page.locator("[data-exp-retry]").click();
await page.locator('[data-exp-answer="miyako-bitterling"]').click();assert.match(await page.locator(".exp-reveal").innerText(),/発見図鑑に登録/);await page.locator(".fresh-card .collect-new").waitFor();
assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem("inochi-no-chizu-v1")).discovered.includes("miyako-bitterling")));
await page.locator("[data-exp-next]").click();await page.locator("[data-exp-answer]").first().waitFor();await page.locator('.expedition-header [data-page="explore/collection"]').click();await page.locator(".exp-badges").waitFor();assert.ok((await page.locator(".exp-badge.earned").count())>=1);
await page.locator('.expedition-header [data-page="explore/mission"]').click();await page.locator('[data-exp-challenge-answer="0"]').click();assert.match(await page.locator(".exp-reveal").innerText(),/正解/);
await page.locator('.expedition-header [data-page="explore/silhouette"]').click();await page.locator(".exp-silhouette svg").waitFor();await page.locator('[data-exp-challenge-answer="0"]').click();assert.match(await page.locator(".exp-reveal").innerText(),/正解/);
const exp=await page.evaluate(()=>JSON.parse(localStorage.getItem("inochi-expedition-v1")));assert.deepEqual(exp.missions,["rail-forest"]);assert.deepEqual(exp.silhouettes,["mammal"]);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"expedition mobile page horizontal overflow");
await page.locator('.expedition-header [data-page="explore/cards"]').click();await page.locator(".museum-collect-card").first().waitFor();assert.equal(await page.locator(".museum-collect-card").count(),123);
await page.locator('[data-collect-filter="status"][data-value="owned"]').click();assert.equal(await page.locator(".museum-collect-card").count(),1);assert.match(await page.locator(".museum-collect-card").innerText(),/ミヤコタナゴ/);
await page.locator('nav [data-page="explore"]').click();await page.locator('[data-page="explore/habitat/freshwater"]').first().click();await page.locator("[data-exp-answer]").first().waitFor();assert.match(await page.locator(".expedition-header h1").innerText(),/河川・湖沼/);
await page.locator('nav [data-page="explore"]').click();await page.locator('[data-page="explore/habitat/sea"]').first().click();await page.locator(".sea-stage-banner").waitFor();assert.match(await page.locator(".sea-stage-banner").innerText(),/発見率には加算しません/);await page.locator('[data-page="explore/coast"]').click();await page.locator("[data-exp-answer]").first().waitFor();assert.match(await page.locator(".expedition-header h1").innerText(),/海・海岸/);
await page.locator('nav [data-page="map"]').click();await page.locator(".museum-hero").waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"museum mobile page horizontal overflow");
await page.waitForFunction(()=>[...document.querySelectorAll(".museum-mosaic img")].every(img=>img.complete&&img.naturalWidth>0));await page.locator(".museum-stages .museum-stage").last().scrollIntoViewIfNeeded();await page.waitForFunction(()=>[...document.querySelectorAll(".museum-stages .museum-ai-landscape")].every(img=>img.complete&&img.naturalWidth===512));await page.screenshot({path:"museum-mobile.png",animations:"disabled"});
await page.locator('nav [data-page="gallery"]').click();await page.locator("#gallery-results .gallery-card").first().waitFor();
await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:60000});
await context.setOffline(true);await page.reload({waitUntil:"domcontentloaded"});await page.locator("#gallery-results .gallery-card").first().waitFor();
await page.waitForFunction(()=>{const img=document.querySelector(".gallery-card img");return img?.complete&&img.naturalWidth>0;});
await page.locator('nav [data-page="map"]').click();await page.locator(".museum-stages .museum-stage").last().scrollIntoViewIfNeeded();await page.waitForFunction(()=>[...document.querySelectorAll(".museum-stages .museum-ai-landscape")].every(img=>img.complete&&img.naturalWidth===512));
await page.locator(".premium-entrance [data-page='premium']").click();await page.locator(".premium-hero [data-page='premium/sample']").click();await page.locator(".sample-observe").waitFor();await page.waitForFunction(()=>document.querySelector(".sample-picture img")?.naturalWidth>0);assert.equal(await page.locator(".sample-choice").count(),3);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"offline sample mobile overflow");await page.locator('nav [data-page="map"]').click();await page.locator("[data-home-action='observe']").click();await page.locator(".sample-observe").waitFor();await page.waitForFunction(()=>document.querySelector(".sample-picture img")?.naturalWidth>0);assert.equal(await page.locator("main [data-page='premium']").count(),0);await page.locator(".sample-intro [data-page='map']").click();await page.locator(".home-course-start").click();await page.locator(".course-catalog").waitFor();await page.locator(".course-catalog-button[data-page='course/5']").click();await page.locator(".course-lesson").waitFor();await page.locator("[data-course-answer='0']").click();assert.match(await page.locator(".course-progress").innerText(),/1 \/ 3/);assert.equal(errors.length,0,errors.join("\n"));await context.close();
console.log("PASS: museum desktop/mobile layout, all six GPT Images WebP landscapes online/offline, habitat stages, discovery cards, gallery, study, expedition, persistent records, offline thumbnail.");
}finally{await browser.close();}
