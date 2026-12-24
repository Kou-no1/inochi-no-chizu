import {verifyPhotoComparison} from "./photo-comparison-smoke.mjs";
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const root=process.env.ATLAS_URL||"http://127.0.0.1:8000/";
const browser=await chromium.launch({headless:true});
try{
const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:"allow"});
const page=await context.newPage(),errors=[];page.on("pageerror",e=>{errors.push(String(e));console.error("PAGE ERROR:",String(e));});
await page.goto(root,{waitUntil:"domcontentloaded"});await page.locator(".museum-hero").waitFor();
const navBefore=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
assert.equal(await page.locator("#nav button").count(),9);
assert.equal(await page.locator('#nav [aria-current="page"]').getAttribute("data-page"),"map");
for(const width of [320,390,768,1024,1440]){
 await page.setViewportSize({width,height:844});
 assert.ok(await page.locator("#nav").evaluate(el=>el.scrollWidth<=el.clientWidth+2),"navigation overflow "+width);
 assert.ok(await page.locator("#nav button").evaluateAll(bs=>bs.every(b=>{const r=b.getBoundingClientRect();return r.width>=48&&r.height>=48&&r.left>=0&&r.right<=innerWidth+1;})),"navigation touch target "+width);
 if(width<=1024)assert.equal(await page.locator(".top").evaluate(el=>getComputedStyle(el).position),"static");
 if(width===390){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:"navigation-mobile.png",animations:"disabled"});}
}
await page.setViewportSize({width:390,height:844});
await page.locator('#nav [data-page="study"]').focus();await page.keyboard.press("Enter");await page.locator(".eco-lesson").first().waitFor();
await page.locator(".eco-net-start").click();await page.locator(".eco-net-case").first().waitFor();
assert.equal(await page.locator('#nav [aria-current="page"]').getAttribute("data-page"),"study");
assert.match(await page.locator("#nav-location").innerText(),/つながり実験室/);
await page.goto(root+"#journal/miyako-bitterling",{waitUntil:"domcontentloaded"});await page.locator("#journal-form").waitFor();
assert.equal(await page.locator('#nav [aria-current="page"]').getAttribute("data-page"),"notes");
assert.match(await page.locator("#nav-location").innerText(),/探究手帳/);
await page.locator('#nav [data-page="map"]').click();await page.locator(".museum-hero").waitFor();
assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),navBefore);
await page.setViewportSize({width:1280,height:900});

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
const beforeDetail=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
await page.locator("[data-jump-detail-learning]").focus();await page.keyboard.press("Enter");
assert.equal(await page.evaluate(()=>document.activeElement.id),"detail-learning");
assert.equal(await page.locator(".detail-learning-step").count(),3);
assert.match(await page.locator(".detail-learning-quiz h3").innerText(),/卵/);
await page.locator(".detail-learning-hint summary").click();assert.equal(await page.locator(".detail-learning-hint").getAttribute("open"),"");
await page.locator("[data-detail-answer='1']").click();assert.match(await page.locator(".detail-learning-feedback").innerText(),/もう一度/);
await page.locator("[data-detail-answer='0']").focus();await page.keyboard.press("Enter");
assert.match(await page.locator(".detail-learning-feedback").innerText(),/正解！/);
assert.equal(await page.locator("[data-detail-answer='0']").getAttribute("aria-pressed"),"true");
assert.equal(await page.locator("[data-detail-answer='1']").getAttribute("aria-disabled"),"true");
for(const width of [320,375,390,768,1024,1440]){
 await page.setViewportSize({width,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"detail overflow at "+width);
 assert.ok(await page.locator(".detail-learning button").evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=48&&b.getBoundingClientRect().width>=48)),"detail touch target at "+width);
 if(width===390){await page.locator(".detail-learning").scrollIntoViewIfNeeded();await page.screenshot({path:"detail-learning-mobile.png",animations:"disabled"});}
}
await page.setViewportSize({width:1280,height:900});
assert.equal(await page.locator(".detail-learning [data-page='premium']").count(),0);
await page.locator(".detail-learning [data-page='journal/miyako-bitterling']").click();await page.locator("#journal-form").waitFor();
await page.goBack();await page.locator(".detail-learning-quiz").waitFor();
assert.equal(await page.locator(".detail-learning-feedback").innerText(),"");
assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),beforeDetail);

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
const beforeNetwork=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
await page.locator(".eco-net-start").click();await page.locator(".eco-net-case").first().waitFor();assert.equal(await page.locator(".eco-net-case").count(),7);
await page.locator('.eco-net-case[data-page="study/network/tidal-cat"]').click();await page.locator(".eco-net-lab").waitFor();
assert.equal(await page.locator("[data-net-resource]").count(),3);
await page.locator('[data-net-resource="frogs"]').focus();await page.keyboard.press("Enter");assert.match(await page.locator(".eco-net-result").innerText(),/カエルを餌にできる機会/);
assert.equal(await page.locator('[data-net-resource="frogs"]').getAttribute("aria-pressed"),"true");
await page.locator("[data-net-reset]").click();assert.equal(await page.locator('.eco-net-resource[aria-pressed="true"]').count(),0);
await page.locator('[data-net-relation="habitat"]').click();assert.match(await page.locator(".eco-net-feedback").innerText(),/もう一度/);
await page.locator('[data-net-relation="food"]').click();assert.match(await page.locator(".eco-net-feedback").innerText(),/正解/);
for(const width of [320,390,768,1440]){
 await page.setViewportSize({width,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"network overflow at "+width);
 assert.ok(await page.locator(".eco-net-lab button").evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=48&&b.getBoundingClientRect().width>=48)),"network touch target");
 if(width===390){await page.locator(".eco-net-flow").scrollIntoViewIfNeeded();await page.screenshot({path:"ecosystem-network-mobile.png",animations:"disabled"});}
}
await page.setViewportSize({width:390,height:844});
await page.locator('.eco-net-lab [data-page="study/network"]').click();await page.locator('.eco-net-case[data-page="study/network/mussel-fish"]').click();await page.locator(".eco-net-lab").waitFor();
await page.locator('[data-net-resource="mussels"]').click();assert.match(await page.locator(".eco-net-result").innerText(),/卵が育つ場所/);
await page.locator('[data-net-relation="food"]').click();assert.match(await page.locator(".eco-net-feedback").innerText(),/もう一度/);
await page.locator('[data-net-relation="breeding"]').click();assert.match(await page.locator(".eco-net-feedback").innerText(),/正解/);
assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),beforeNetwork);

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
const beforeResearch=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
await page.locator('.expedition-header [data-page="explore/research"]').click();await page.locator(".research-case").first().waitFor();assert.equal(await page.locator(".research-case").count(),5);
await page.locator('.research-case[data-page="explore/research/mussel-fish"]').click();await page.locator(".research-lab").waitFor();
assert.equal(await page.locator("[data-research-review]").isDisabled(),true);
await page.locator('[data-research-action="fish"]').focus();await page.keyboard.press("Enter");
await page.locator('[data-research-action="poster"]').click();assert.equal(await page.locator('[data-research-action="mussels"]').isDisabled(),true);
await page.locator("[data-research-review]").click();assert.match(await page.locator(".research-result").first().innerText(),/もう一つの観点/);
await page.locator('[data-research-action="poster"]').click();assert.equal(await page.locator("[data-research-evidence]").count(),0);
await page.locator('[data-research-action="mussels"]').click();await page.locator("[data-research-review]").click();assert.match(await page.locator(".research-result").first().innerText(),/二つの大切な観点/);
await page.locator('[data-research-evidence="appearance"]').click();assert.match(await page.locator(".research-result").last().innerText(),/資料を見直そう/);
await page.locator('[data-research-evidence="evidence"]').click();await page.locator(".research-finish").waitFor();assert.equal(await page.locator('.research-finish [data-page="journal/miyako-bitterling"]').count(),1);
for(const width of [320,390,768,1440]){
 await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"research overflow at "+width);
 assert.ok(await page.locator(".research-lab button").evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=48&&b.getBoundingClientRect().width>=48)),"research touch targets");
 if(width===390){await page.locator(".research-step").nth(1).scrollIntoViewIfNeeded();await page.screenshot({path:"conservation-lab-mobile.png",animations:"disabled"});}
}
await page.setViewportSize({width:390,height:844});
await page.locator("[data-research-reset]").click();assert.equal(await page.locator("[data-research-review]").isDisabled(),true);assert.equal(await page.locator("[data-research-evidence]").count(),0);
assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),beforeResearch);
await page.locator('.expedition-header [data-page="explore/mission"]').click();await page.locator('[data-exp-challenge-answer="0"]').click();assert.match(await page.locator(".exp-reveal").innerText(),/正解/);
await page.locator('.expedition-header [data-page="explore/silhouette"]').click();await page.locator(".exp-silhouette svg").waitFor();await page.locator('[data-exp-challenge-answer="0"]').click();assert.match(await page.locator(".exp-reveal").innerText(),/正解/);
const exp=await page.evaluate(()=>JSON.parse(localStorage.getItem("inochi-expedition-v1")));assert.deepEqual(exp.missions,["rail-forest"]);assert.deepEqual(exp.silhouettes,["mammal"]);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"expedition mobile page horizontal overflow");
await page.locator('.expedition-header [data-page="explore/cards"]').click();await page.locator(".museum-collect-card").first().waitFor();assert.equal(await page.locator(".museum-collect-card").count(),123);
await page.locator('[data-collect-filter="status"][data-value="owned"]').click();assert.equal(await page.locator(".museum-collect-card").count(),1);assert.match(await page.locator(".museum-collect-card").innerText(),/ミヤコタナゴ/);
const beforeCollection=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
assert.equal(await page.locator(".collection-shelf").count(),7);
await page.locator('[data-collect-filter="habitat"][data-value="海・海岸"]').click();assert.equal(await page.locator(".museum-collect-card").count(),0);
await page.locator('[data-collect-filter="habitat"][data-value="河川・湖沼"]').focus();await page.keyboard.press("Enter");assert.equal(await page.locator(".museum-collect-card").count(),1);
assert.equal(await page.locator('.collection-result-header [data-page="explore/habitat/freshwater"]').count(),1);
await page.locator(".collect-show").click();await page.locator(".collection-display").waitFor();assert.match(await page.locator(".collection-display-copy h2").innerText(),/ミヤコタナゴ/);
assert.equal(await page.locator('.collection-display-actions [data-page="journal/miyako-bitterling"]').count(),1);
for(const width of [320,390,768,1440]){
 await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"collection detail overflow "+width);
 assert.ok(await page.locator(".collection-display button,.collection-display-head button").evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=48&&b.getBoundingClientRect().width>=48)),"collection target size");
 if(width===390){await page.locator(".collection-display").scrollIntoViewIfNeeded();await page.screenshot({path:"collection-display-mobile.png",animations:"disabled"});}
}
await page.setViewportSize({width:390,height:844});
await page.locator('.collection-display-head [data-page="explore/cards"]').click();await page.locator(".museum-collect-card").first().waitFor();assert.equal(await page.locator('[data-collect-filter="habitat"][data-value="河川・湖沼"]').getAttribute("aria-pressed"),"true");
await page.goto(root+"#explore/card/okinawa-rail",{waitUntil:"domcontentloaded"});await page.locator(".collection-locked").waitFor();assert.equal(await page.locator(".collection-display-photo").count(),0);
await page.goto(root+"#explore/card/invalid",{waitUntil:"domcontentloaded"});await page.locator(".collection-locked").waitFor();
assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),beforeCollection);

await page.locator('nav [data-page="explore"]').click();await page.locator('[data-page="explore/habitat/freshwater"]').first().click();await page.locator("[data-exp-answer]").first().waitFor();assert.match(await page.locator(".expedition-header h1").innerText(),/河川・湖沼/);
await page.locator(".habitat-field").waitFor();
assert.equal(await page.locator(".habitat-choice").count(),3);
assert.match(await page.locator(".habitat-field").innerText(),/AI生成の環境イメージ/);
const target=await page.evaluate(async()=>{
 const {species}=await import("./data.mjs"),{makeRun,expeditionScope}=await import("./expedition-model.mjs");
 const saved=JSON.parse(localStorage.getItem("inochi-no-chizu-v1")||"{}");
 return makeRun(species,expeditionScope("habitat","freshwater"),saved.discovered||[])[0];
});
const beforeHabitat=await page.evaluate(()=>localStorage.getItem("inochi-no-chizu-v1"));
await page.locator(".habitat-choice-credit summary").first().click();
assert.equal(await page.locator(".habitat-choice-credit").first().getAttribute("open"),"");
await page.locator('.habitat-choice[data-exp-answer]:not([data-exp-answer="'+target+'"])').first().click();
await page.locator("[data-exp-retry]").waitFor();
assert.equal(await page.evaluate(()=>localStorage.getItem("inochi-no-chizu-v1")),beforeHabitat);
await page.locator("[data-exp-retry]").click();
for(const width of [320,390,768,1440]){
 await page.setViewportSize({width,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"habitat overflow at "+width);
 assert.ok(await page.locator(".habitat-choice").evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=48&&b.getBoundingClientRect().width>=48)),"habitat touch targets");
 if(width===390){await page.locator(".habitat-field").scrollIntoViewIfNeeded();await page.screenshot({path:"habitat-expedition-mobile.png",animations:"disabled"});}
}
await page.setViewportSize({width:390,height:844});
await page.locator('[data-exp-answer="'+target+'"]').focus();await page.keyboard.press("Enter");
assert.match(await page.locator(".exp-reveal").innerText(),/発見図鑑に登録/);
assert.ok(await page.evaluate(id=>JSON.parse(localStorage.getItem("inochi-no-chizu-v1")).discovered.includes(id),target));
assert.equal(await page.locator('.exp-quiz [data-page="journal/'+target+'"]').count(),1);

await page.locator('nav [data-page="explore"]').click();await page.locator('[data-page="explore/habitat/sea"]').first().click();await page.locator(".sea-stage-banner").waitFor();assert.match(await page.locator(".sea-stage-banner").innerText(),/発見率には加算しません/);await page.locator('[data-page="explore/coast"]').click();await page.locator("[data-exp-answer]").first().waitFor();assert.match(await page.locator(".expedition-header h1").innerText(),/海・海岸/);
assert.equal(await page.locator(".habitat-choice").count(),2);assert.match(await page.locator(".habitat-field").innerText(),/海・海岸/);
await page.locator('nav [data-page="map"]').click();await page.locator(".museum-hero").waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"museum mobile page horizontal overflow");
await page.waitForFunction(()=>[...document.querySelectorAll(".museum-mosaic img")].every(img=>img.complete&&img.naturalWidth>0));await page.locator(".museum-stages .museum-stage").last().scrollIntoViewIfNeeded();await page.waitForFunction(()=>[...document.querySelectorAll(".museum-stages .museum-ai-landscape")].every(img=>img.complete&&img.naturalWidth===512));await page.screenshot({path:"museum-mobile.png",animations:"disabled"});
await page.locator('nav [data-page="gallery"]').click();await page.locator("#gallery-results .gallery-card").first().waitFor();
await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:60000});
await context.setOffline(true);await page.reload({waitUntil:"domcontentloaded"});await page.locator("#gallery-results .gallery-card").first().waitFor();
await page.goto(root+"#explore/card/miyako-bitterling",{waitUntil:"domcontentloaded"});await page.locator(".collection-display").waitFor();await page.waitForFunction(()=>document.querySelector(".collection-display-photo img")?.naturalWidth>0);await page.goto(root+"#gallery",{waitUntil:"domcontentloaded"});await page.locator("#gallery-results .gallery-card").first().waitFor();

await page.goto(root+"#explore/research/rail-forest",{waitUntil:"domcontentloaded"});await page.locator(".research-lab").waitFor();await page.waitForFunction(()=>document.querySelector(".research-scene img")?.naturalWidth===512);await page.locator('[data-research-action="forest"]').click();await page.locator('[data-research-action="road"]').click();await page.locator("[data-research-review]").click();assert.match(await page.locator(".research-result").first().innerText(),/二つの大切な観点/);await page.goto(root+"#gallery",{waitUntil:"domcontentloaded"});await page.locator("#gallery-results .gallery-card").first().waitFor();

await page.goto(root+"#study/network/island-bat",{waitUntil:"domcontentloaded"});await page.locator(".eco-net-lab").waitFor();await page.locator('[data-net-resource="fruit"]').click();assert.match(await page.locator(".eco-net-result").innerText(),/果実を食べる機会/);await page.goto(root+"#gallery",{waitUntil:"domcontentloaded"});await page.locator("#gallery-results .gallery-card").first().waitFor();

await page.goto(root+"#explore/habitat/forest",{waitUntil:"domcontentloaded"});await page.locator(".habitat-choice").first().waitFor();await page.waitForFunction(()=>document.querySelector(".habitat-field-picture img")?.naturalWidth===512);assert.ok(await page.locator(".habitat-choice").count()>=2);await page.goto(root+"#gallery",{waitUntil:"domcontentloaded"});await page.locator("#gallery-results .gallery-card").first().waitFor();

await page.goto(root+"#detail/okinawa-rail",{waitUntil:"domcontentloaded"});await page.locator(".detail-learning-quiz").waitFor();await page.locator("[data-detail-answer='0']").click();assert.match(await page.locator(".detail-learning-feedback").innerText(),/正解/);await page.goto(root+"#gallery",{waitUntil:"domcontentloaded"});await page.locator("#gallery-results .gallery-card").first().waitFor();
await page.waitForFunction(()=>{const img=document.querySelector(".gallery-card img");return img?.complete&&img.naturalWidth>0;});
await page.locator('nav [data-page="map"]').click();await page.locator(".museum-stages .museum-stage").last().scrollIntoViewIfNeeded();await page.waitForFunction(()=>[...document.querySelectorAll(".museum-stages .museum-ai-landscape")].every(img=>img.complete&&img.naturalWidth===512));
await page.locator(".premium-entrance [data-page='premium']").click();await page.locator(".premium-hero [data-page='premium/sample']").click();await page.locator(".sample-observe").waitFor();await page.waitForFunction(()=>document.querySelector(".sample-picture img")?.naturalWidth>0);assert.equal(await page.locator(".sample-choice").count(),3);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"offline sample mobile overflow");await page.locator('nav [data-page="map"]').click();await page.locator("[data-home-action='observe']").click();await page.locator(".sample-observe").waitFor();await page.waitForFunction(()=>document.querySelector(".sample-picture img")?.naturalWidth>0);assert.equal(await page.locator("main [data-page='premium']").count(),0);await page.locator(".sample-intro [data-page='map']").click();await page.locator(".home-course-start").click();await page.locator(".course-catalog").waitFor();await page.locator(".course-catalog-button[data-page='course/5']").click();await page.locator(".course-lesson").waitFor();await page.locator("[data-course-answer='0']").click();assert.match(await page.locator(".course-progress").innerText(),/1 \/ 3/);
await page.locator(".course-next [data-page='journal/miyako-bitterling']").click();await page.locator("#journal-form").waitFor();
const previous=await page.evaluate(()=>Object.fromEntries(["inochi-no-chizu-v1","inochi-gallery-v1","inochi-expedition-v1","inochi-danger-v1","inochi-home-guide-v1","inochi-course-v1"].map(k=>[k,localStorage.getItem(k)])));
await page.locator("#journal-fact").fill("貝の中に卵を産む");
await page.locator("#journal-thought").fill("<script>試験専用</script>");
await page.locator("#journal-question").fill("どんな水辺が必要？");
await page.locator("#journal-form button[type=submit]").click();assert.match(await page.locator(".journal-save-status").innerText(),/保存しました/);assert.equal(await page.locator(".journal-record").count(),1);assert.match(await page.locator(".journal-record").innerText(),/<script>試験専用<\/script>/);
await page.reload({waitUntil:"domcontentloaded"});await page.locator(".journal-record").waitFor();assert.match(await page.locator(".journal-record").innerText(),/どんな水辺/);
await page.setViewportSize({width:320,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"journal overflow");await page.setViewportSize({width:390,height:844});await page.screenshot({path:"journal-mobile.png",animations:"disabled"});
await page.locator(".journal-history [data-page='backup']").click();await page.locator("[data-backup-download]").waitFor();
const [download]=await Promise.all([page.waitForEvent("download"),page.locator("[data-backup-download]").click()]);
const raw=await readFile(await download.path(),"utf8"),backup=JSON.parse(raw);assert.equal(backup.format,"inochi-learning-backup");assert.equal(backup.records.length,7);
for(const [key,value] of Object.entries(previous))assert.equal(backup.records.find(r=>r.key===key).raw,value);
assert.ok(backup.records.find(r=>r.key==="inochi-inquiry-journal-v1").raw.includes("貝の中に卵を産む"));
const beforePreview=await page.evaluate(()=>localStorage.getItem("inochi-inquiry-journal-v1"));
await page.locator("#backup-file").setInputFiles({name:"backup.json",mimeType:"application/json",buffer:Buffer.from(raw)});
await page.waitForFunction(()=>document.querySelector(".backup-preview").textContent.includes("この端末の記録は変更していません"));
const beforeTransfer=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
const [v2Download]=await Promise.all([page.waitForEvent("download"),page.locator("[data-transfer-download]").click()]);
const v2Raw=await readFile(await v2Download.path(),"utf8"),v2=JSON.parse(v2Raw);
assert.equal(v2.schemaVersion,2);assert.equal(v2.records.length,8);assert.ok(v2.records.some(r=>r.key==="inochi-photo-comparison-v1"));
await page.locator("#transfer-file").setInputFiles({name:"legacy.json",mimeType:"application/json",buffer:Buffer.from(raw)});
await page.waitForFunction(()=>document.querySelector("[data-transfer-preview]").textContent.includes("この端末の記録は変更していません"));
const [candidateDownload]=await Promise.all([page.waitForEvent("download"),page.locator("[data-transfer-candidate]").click()]);
const transferCandidate=JSON.parse(await readFile(await candidateDownload.path(),"utf8"));
assert.deepEqual(transferCandidate.records,v2.records);
assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),beforeTransfer);
await page.locator("#backup-file").setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from('{"schemaVersion":999}')});
await page.waitForFunction(()=>document.querySelector(".backup-preview").textContent.includes("対応するバックアップ形式ではない"));
assert.equal(await page.evaluate(()=>localStorage.getItem("inochi-inquiry-journal-v1")),beforePreview);
assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(previous)),previous);

await page.locator(".journal-head [data-page='notes']").click();await page.locator(".journal-entry-actions [data-page='worksheet']").click();await page.locator("#worksheet-code-form").waitFor();
const bridgeBefore=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
await page.locator("#worksheet-code").fill("IC01-99-A");await page.locator("#worksheet-code-form button").click();assert.match(await page.locator(".worksheet-status").innerText(),/見つかりません/);
await page.locator("#worksheet-code").fill("ｉｃ０１－０１－ａ");await page.locator("#worksheet-code-form button").click();await page.locator(".worksheet-linked").waitFor();assert.match(await page.locator(".worksheet-topic").innerText(),/ヤンバルクイナ/);
await page.locator("#worksheet-code").fill("IC01-C02");await page.locator("#worksheet-code-form button").click();await page.waitForFunction(()=>location.hash==="#worksheet/IC01-C02"&&document.querySelector(".worksheet-topic")?.textContent.includes("ミヤコタナゴ"));
assert.equal(await page.locator(".worksheet-specimen").count(),2);assert.equal(await page.locator(".worksheet-linked [data-page='journal/miyako-bitterling']").count(),1);
assert.match(await page.locator(".worksheet-compare").innerText(),/ミヤコタナゴ/);
await page.reload({waitUntil:"domcontentloaded"});await page.locator(".worksheet-linked").waitFor();
await page.setViewportSize({width:320,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"worksheet overflow");
await page.setViewportSize({width:390,height:844});await page.screenshot({path:"worksheet-mobile.png",animations:"disabled"});
assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),bridgeBefore);

await page.locator(".journal-head [data-page='map']").click();await page.locator(".premium-entrance [data-page='educator']").click();await page.locator(".educator-options").waitFor();
assert.equal(await page.locator(".educator-lesson-list button").count(),5);assert.equal(await page.locator(".educator-timeline li").count(),5);
await page.locator(".educator-mode [data-page='educator/water/home']").click();await page.waitForFunction(()=>document.querySelector(".educator-sheet header").textContent.includes("家庭で約15分"));assert.equal(await page.locator(".educator-timeline li").count(),3);
await page.locator(".educator-lesson-list [data-page='educator/forest/home']").click();await page.waitForFunction(()=>document.querySelector(".educator-sheet header").textContent.includes("森と道路"));
assert.match(await page.locator(".educator-sheet").innerText(),/IC01-C01/);
await page.setViewportSize({width:320,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),"educator overflow");
await page.setViewportSize({width:390,height:844});await page.screenshot({path:"educator-mobile.png",animations:"disabled"});
await page.emulateMedia({media:"print"});assert.equal(await page.locator(".educator-options").isVisible(),false);assert.equal(await page.locator(".educator-sheet").isVisible(),true);
await page.setViewportSize({width:1280,height:900});const educatorPdf=await page.pdf({format:"A4",printBackground:true});assert.equal((educatorPdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,1,"educator print must fit one page");
await page.emulateMedia({media:"screen"});await page.locator(".educator-actions [data-page='worksheet/IC01-C01']").click();await page.locator(".worksheet-linked").waitFor();
assert.equal(await page.locator("body").evaluate(e=>e.classList.contains("print-educator")),false);
assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))),bridgeBefore);
await verifyPhotoComparison(page,context,root);
assert.equal(errors.length,0,errors.join("\n"));await context.close();
console.log("PASS: museum desktop/mobile layout, all six GPT Images WebP landscapes online/offline, habitat stages, discovery cards, gallery, study, expedition, persistent records, offline thumbnail.");
}finally{await browser.close();}
