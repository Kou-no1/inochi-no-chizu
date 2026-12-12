import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir,readFile} from "node:fs/promises";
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

 await page.locator('[data-mode="world"]').click();assert.equal(await page.locator("[data-world-region]").count(),9);assert.equal(await page.locator(".world-evidence").count(),10);

 assert.equal(await page.locator("[data-world-map]").count(),8);assert.equal(await page.locator(".world-map-outlines path").count(),127);
 assert.match(await page.locator(".world-map-credit").innerText(),/Natural Earth/);
 await page.setViewportSize({width:320,height:900});
 const mapOverflow=await page.locator(".world-map-scroll").evaluate(el=>el.scrollWidth>el.clientWidth);
 assert.equal(mapOverflow,true);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await page.locator('[data-world-map="japan"]').click();
 assert.equal(await page.locator('[data-world-region="japan"]').getAttribute("aria-pressed"),"true");
 assert.equal(await page.locator('[data-world-map="japan"]').getAttribute("aria-pressed"),"true");
 assert.match(await page.locator(".world-evidence h3").innerText(),/ニホンオオカミ/);
 assert.ok(await page.locator(".world-map-scroll").evaluate(el=>el.scrollLeft)>0);
 await page.locator('[data-world-era="palaeontological"]').click();
 assert.equal(await page.locator('[data-world-map="japan"]').getAttribute("data-count"),"0");
 assert.equal(await page.locator(".world-evidence").count(),0);
 await page.locator('[data-world-era="all"]').click();
 await page.locator('[data-world-map="north-america"]').focus();await page.keyboard.press("Enter");
 assert.equal(await page.locator('[data-world-region="north-america"]').getAttribute("aria-pressed"),"true");
 assert.equal(await page.locator(".world-evidence").count(),3);
 assert.equal(await page.locator('[data-world-map="north-america"]').evaluate(el=>el===document.activeElement),true);
 await page.locator('[data-world-region="north-america"]').click();assert.equal(await page.locator(".world-evidence").count(),3);
 await page.locator('[data-world-era="historical"]').click();assert.equal(await page.locator(".world-evidence").count(),1);
 assert.match(await page.locator(".world-evidence h3").innerText(),/リョコウバト/);
 await page.locator('[data-world-era="palaeontological"]').click();assert.equal(await page.locator(".world-evidence").count(),2);
 await page.locator('[data-world-region="japan"]').click();assert.equal(await page.locator(".world-evidence").count(),0);
 assert.match(await page.locator(".world-results").innerText(),/実際に生息しなかったことを意味しません/);
 await page.locator('[data-world-mission="bone-place"]').click();await page.locator('[data-world-answer="0"]').click();
 assert.match(await page.locator(".world-mission .feedback").innerText(),/もう一度/);
 await page.locator('[data-world-answer="2"]').click();assert.match(await page.locator(".world-mission .feedback").innerText(),/合っています/);
 await page.locator("[data-world-investigate]").click();assert.equal(await page.locator('[data-world-region="north-pacific"]').getAttribute("aria-pressed"),"true");
 assert.match(await page.locator(".world-evidence .evidence-tag").innerText(),/標本収集/);
 await page.locator(".world-evidence details summary").click();assert.match(await page.locator(".world-evidence details").innerText(),/1882年/);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"world overflow "+width);
  for(const button of await page.locator("[data-world-region]").all()){const box=await button.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
  const boxes=await page.locator("[data-world-map]").evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};}));
  for(const [i,r] of boxes.entries()){assert.ok(r.width>=48&&r.height>=48);for(const q of boxes.slice(i+1))assert.ok(r.x+r.width<=q.x||q.x+q.width<=r.x||r.y+r.height<=q.y||q.y+q.height<=r.y,"overlapping map buttons");}
  assert.equal(await page.locator('[data-world-map="north-pacific"]').getAttribute("aria-pressed"),"true");
  if(width===390||width===1440)await page.locator(".world-map").screenshot({path:"phase106-preview-screenshots/world-map-"+width+".png",animations:"disabled"});

  if(width===390||width===1440)await page.screenshot({path:"phase106-preview-screenshots/world-"+width+".png",fullPage:true});
 }
 await page.locator(".world-evidence [data-record-entry]").click();assert.match(await page.locator("#content article h2").innerText(),/ステラーカイギュウ/);
 console.log("PASS: region and era intersection, empty evidence, mission retry, collection distinction, gallery handoff and four widths.");

 await page.locator('[data-mode="size"]').click();assert.equal(await page.locator("[data-size-lesson]").count(),4);
 assert.match(await page.locator(".size-unit").innerText(),/cm/);
 assert.equal(await page.locator(".size-range").count(),2);
 assert.equal(await page.locator(".size-point").count(),0);
 await page.locator('[data-size-answer="0"]').click();assert.match(await page.locator(".size-mission .feedback").innerText(),/もう一度/);
 await page.locator('[data-size-answer="1"]').click();assert.match(await page.locator(".size-mission .feedback").innerText(),/合っています/);
 await page.locator('[data-size-lesson="elephant-mass"]').click();assert.match(await page.locator(".size-unit").innerText(),/kg/);
 assert.match(await page.locator(".size-number").first().innerText(),/4,000〜6,000/);
 await page.locator('[data-size-lesson="cat-mass"]').click();assert.equal(await page.locator(".size-range").count(),1);assert.equal(await page.locator(".size-point.individual").count(),2);
 await page.locator('[data-size-lesson="thylacine-mass"]').click();assert.equal(await page.locator(".size-point.estimated-mean").count(),3);assert.equal(await page.locator(".size-range").count(),1);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"size lab overflow "+width);
  for(const button of await page.locator("[data-size-lesson]").all()){const box=await button.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
  if(width===390||width===1440)await page.screenshot({path:"phase106-preview-screenshots/size-lab-"+width+".png",fullPage:true});
 }
 await page.locator('[data-size-lesson="elephant-height"]').focus();await page.keyboard.press("Enter");
 assert.equal(await page.locator('[data-size-lesson="elephant-height"]').getAttribute("aria-pressed"),"true");
 assert.equal(await page.locator('[data-size-lesson="elephant-height"]').evaluate(el=>el===document.activeElement),true);
 assert.match(await page.locator(".size-mission .feedback").innerText(),/合っています/);
 await page.locator("[data-size-extinct]").click();assert.match(await page.locator("#content article h2").innerText(),/マンモス/);
 console.log("PASS: four numeric comparisons, units and evidence types, keyboard, retry, four widths, gallery handoff.");

 await page.locator('[data-mode="anatomy"]').click();
 assert.equal(await page.locator("[data-anatomy-lesson]").count(),4);assert.equal(await page.locator(".anatomy-part").count(),3);
 assert.match(await page.locator(".anatomy-progress").innerText(),/0 \/ 3/);
 await page.locator('[data-anatomy-part="tusks"]').click();
 assert.match(await page.locator(".anatomy-progress").innerText(),/1 \/ 3/);
 assert.equal(await page.locator('[data-anatomy-part="tusks"]').getAttribute("aria-pressed"),"true");
 await page.locator('[data-anatomy-answer="0"]').click();assert.match(await page.locator(".anatomy-mission .feedback").innerText(),/もう一度/);
 await page.locator('[data-anatomy-answer="1"]').click();assert.match(await page.locator(".anatomy-mission .feedback").innerText(),/合っています/);
 await page.locator('[data-anatomy-lesson="saber-cat"]').click();
 assert.match(await page.locator(".anatomy-progress").innerText(),/0 \/ 3/);
 assert.match(await page.locator(".anatomy-part").last().innerText(),/毛色や模様/);
 await page.locator("[data-anatomy-size]").click();
 assert.match(await page.locator(".size-chart h2").innerText(),/スミロドンとトラ/);
 await page.locator('[data-mode="anatomy"]').click();
 await page.locator('[data-anatomy-lesson="marsupial"]').click();
 assert.match(await page.locator(".anatomy-part").nth(1).innerText(),/研究結果の違い/);
 assert.equal(await page.locator(".anatomy-part").nth(1).locator(".sources a").count(),2);
 assert.equal(await page.locator("[data-anatomy-size]").count(),0);
 await page.locator('[data-anatomy-lesson="dodo"]').click();
 assert.match(await page.locator(".anatomy-part").nth(1).innerText(),/ミノバト/);
 assert.match(await page.locator(".anatomy-part").first().innerText(),/採用していない/);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"anatomy overflow "+width);
  for(const button of await page.locator("[data-anatomy-lesson],[data-anatomy-part]").all()){const box=await button.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
  if(width===390||width===1440)await page.screenshot({path:"phase106-preview-screenshots/anatomy-"+width+".png",fullPage:true});
 }
 await page.locator('[data-anatomy-lesson="elephant"]').focus();await page.keyboard.press("Enter");
 assert.equal(await page.locator('[data-anatomy-lesson="elephant"]').evaluate(el=>el===document.activeElement),true);
 assert.match(await page.locator(".anatomy-progress").innerText(),/1 \/ 3/);
 assert.match(await page.locator(".anatomy-mission .feedback").innerText(),/合っています/);
 await page.locator('[data-anatomy-part="tusks"]').click();assert.match(await page.locator(".anatomy-progress").innerText(),/0 \/ 3/);
 await page.locator("[data-anatomy-extinct]").click();assert.match(await page.locator("#content article h2").innerText(),/マンモス/);
 console.log("PASS: four anatomy comparisons, twelve evidence cards, different research results, reversible reading checks, quiz retry, size/gallery handoff and four widths.");

 await page.locator('[data-mode="specimen"]').click();
 assert.equal(await page.locator(".specimen-card").count(),10);
 assert.match(await page.locator(".specimen-progress").innerText(),/0 \/ 10/);
 await page.locator('[data-specimen-kind="cast"]').click();assert.equal(await page.locator(".specimen-card").count(),2);
 await page.locator('[data-specimen-taxon="extinct-smilodon-fatalis"]').click();assert.equal(await page.locator(".specimen-card").count(),1);
 assert.match(await page.locator(".specimen-card").innerText(),/EO400603/);
 assert.match(await page.locator(".specimen-card").innerText(),/再利用制限/);
 await page.locator('[data-specimen-view="smilodon-cast"]').click();assert.match(await page.locator(".specimen-progress").innerText(),/1 \/ 10/);
 await page.locator('[data-specimen-kind="fossil"]').click();assert.match(await page.locator(".specimen-card").innerText(),/V20750/);
 assert.equal(await page.locator('[data-specimen-view="smilodon-fossil"]').getAttribute("aria-pressed"),"false");
 await page.locator('[data-specimen-taxon="extinct-japanese-wolf"]').click();assert.equal(await page.locator(".specimen-card").count(),0);
 assert.match(await page.locator(".specimen-results").innerText(),/資料が存在しないという意味ではありません/);
 await page.locator('[data-specimen-mission="record-number"]').click();
 await page.locator('[data-specimen-answer="2"]').click();assert.match(await page.locator(".specimen-mission .feedback").innerText(),/もう一度/);
 await page.locator('[data-specimen-answer="0"]').click();assert.match(await page.locator(".specimen-mission .feedback").innerText(),/合っています/);
 await page.locator("[data-specimen-investigate]").click();assert.match(await page.locator(".specimen-card").innerText(),/展示ページID（収蔵番号ではない）/);
 assert.match(await page.locator(".specimen-card").innerText(),/1759498/);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"specimen overflow "+width);
  for(const button of await page.locator("[data-specimen-kind],[data-specimen-taxon],[data-specimen-view]").all()){const box=await button.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
  if(width===390||width===1440)await page.screenshot({path:"phase106-preview-screenshots/specimen-"+width+".png",fullPage:true});
 }
 await page.locator('[data-specimen-kind="cast"]').focus();await page.keyboard.press("Enter");
 assert.equal(await page.locator('[data-specimen-kind="cast"]').evaluate(el=>el===document.activeElement),true);
 await page.locator('[data-specimen-taxon="extinct-smilodon-fatalis"]').click();
 assert.equal(await page.locator('[data-specimen-view="smilodon-cast"]').getAttribute("aria-pressed"),"true");
 await page.locator('[data-specimen-view="smilodon-cast"]').click();assert.match(await page.locator(".specimen-progress").innerText(),/0 \/ 10/);
 await page.locator("[data-specimen-extinct]").click();assert.match(await page.locator("#content article h2").innerText(),/スミロドン/);
 console.log("PASS: ten collection records, category/taxon filters, catalogue identifiers, replica and rights labels, reversible study checks, mission handoff, four widths.");

 await page.locator('[data-mode="research"]').click();
 assert.equal(await page.locator("[data-research-case]").count(),5);
 assert.match(await page.locator(".research-progress").innerText(),/資料 0 \/ 2/);
 assert.equal(await page.locator(".research-question").count(),0);
 assert.equal(await page.locator("[data-research-download]").isDisabled(),true);
 await page.locator('[data-research-reveal="dodo-original"]').click();
 assert.match(await page.locator(".research-progress").innerText(),/資料 1 \/ 2/);
 assert.equal(await page.locator(".research-question").count(),0);
 await page.locator('[data-research-reveal="dodo-casts"]').click();
 assert.equal(await page.locator(".research-question").count(),2);
 await page.locator('[data-research-question="dna"][data-research-evidence="dodo-casts"]').click();
 await page.locator('[data-research-question="dna"][data-research-choice="1"]').click();
 assert.match(await page.locator(".research-question").first().locator(".feedback").innerText(),/もう一度/);
 await page.locator('[data-research-question="dna"][data-research-evidence="dodo-original"]').click();
 assert.match(await page.locator(".research-progress").innerText(),/根拠と説明 1 \/ 2/);
 await page.locator('[data-research-question="copy"][data-research-evidence="dodo-casts"]').click();
 await page.locator('[data-research-question="copy"][data-research-choice="0"]').click();
 assert.match(await page.locator(".research-progress").innerText(),/研究報告 作成可能/);
 assert.equal(await page.locator("[data-research-download]").isEnabled(),true);
 await page.locator("#research-note").fill("原標本と複製の違い <研究>\n次の問い");
 await page.locator(".research-report summary").click();
 assert.match(await page.locator(".research-report pre").innerText(),/<研究>/);
 assert.equal(await page.locator(".research-report pre script").count(),0);
 const [download]=await Promise.all([page.waitForEvent("download"),page.locator("[data-research-download]").click()]);
 assert.equal(download.suggestedFilename(),"inochi-research-dodo-original-copy.txt");
 const report=await readFile(await download.path(),"utf8");
 assert.ok(report.includes("原標本と複製の違い <研究>")&&report.includes("https://www.oumnh.ox.ac.uk/flight-dodo")&&report.includes("実物の採取・発掘・標本同定を行った報告ではありません"));
 await page.locator('[data-research-case="smilodon-fossil-copy"]').click();
 assert.equal(await page.locator("#research-note").inputValue(),"");assert.match(await page.locator(".research-progress").innerText(),/資料 0 \/ 2/);
 await page.locator('[data-research-case="dodo-original-copy"]').click();
 assert.equal(await page.locator("#research-note").inputValue(),"原標本と複製の違い <研究>\n次の問い");
 assert.equal(await page.locator("[data-research-download]").isEnabled(),true);
 await page.locator('[data-research-question="copy"][data-research-choice="2"]').click();
 assert.equal(await page.locator("[data-research-download]").isDisabled(),true);
 await page.locator('[data-research-question="copy"][data-research-choice="0"]').click();
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"research overflow "+width);
  for(const button of await page.locator("[data-research-case],[data-research-reveal],[data-research-evidence]").all()){const box=await button.boundingBox();assert.ok(box.width>=48&&box.height>=48);}
  if(width===390||width===1440)await page.screenshot({path:"phase106-preview-screenshots/research-"+width+".png",fullPage:true});
 }
 await page.locator('[data-research-case="collection-dates"]').focus();await page.keyboard.press("Enter");
 assert.equal(await page.locator('[data-research-case="collection-dates"]').evaluate(el=>el===document.activeElement),true);
 await page.locator("[data-research-collection]").click();assert.match(await page.locator(".specimen-intro h2").innerText(),/化石・標本研究室/);
 console.log("PASS: staged catalogue research, evidence and explanation, reversible completion, per-case notes, downloaded report, keyboard and four widths.");
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])),before);
 assert.deepEqual(errors,[]);console.log("PASS: eight taxa, separated historical/palaeontological timeline, media gates, evidence quiz, four widths, no atlas writes.");
}finally{await browser.close();}
