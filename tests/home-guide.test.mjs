import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {grades,homeActions,HOME_GUIDE_KEY,readHomeGrade,writeHomeGrade,gradeRecommendation,renderHomeGuide} from "../home-guide.mjs";
import {species} from "../data.mjs";
import {hasPhoto,resolvedMedia} from "../media.mjs";
import {stageArt} from "../stage-art.mjs";
import {sampleFor} from "../premium-sample.mjs";
test("six purpose cards have distinct actual routes and existing licensed photos or labelled generated habitats",()=>{
 assert.equal(homeActions.length,6);assert.equal(homeActions.filter(a=>a.primary).length,1);assert.equal(new Set(homeActions.map(a=>a.route)).size,6);
 for(const a of homeActions){assert.ok(a.title&&a.desc);assert.ok(!a.route.includes("premium"));if(a.stage)assert.equal(stageArt[a.stage].kind,"ai-landscape");else for(const sid of a.photoIds){const e=species.find(x=>x.id===sid);assert.ok(hasPhoto(e));assert.ok(resolvedMedia(e).local);}}
 const h=renderHomeGuide();assert.equal((h.match(/data-home-action=/g)||[]).length,6);assert.ok(!h.includes('data-page="premium'));
 assert.ok(h.includes("AI生成の環境イメージ"));assert.ok(h.includes("Wikimedia Commons"));
});
test("optional grade selection includes elementary grades individually and preserves existing learning data",()=>{
 assert.deepEqual(grades.filter(g=>/^[1-6]$/.test(g.id)).map(g=>g.id),["1","2","3","4","5","6"]);assert.equal(grades.length,9);
 const m=new Map([["inochi-no-chizu-v1",'{"discovered":["okinawa-rail"]}']]),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 assert.equal(readHomeGrade(storage),"");assert.equal(writeHomeGrade(storage,"5"),true);assert.equal(readHomeGrade(storage),"5");assert.match(gradeRecommendation("5").route,/observe\/miyako-bitterling/);assert.equal(sampleFor("miyako-bitterling").id,"miyako-bitterling");assert.ok(renderHomeGuide("5").includes("魚と貝の関係"));
 assert.equal(writeHomeGrade(storage,""),true);assert.equal(readHomeGrade(storage),"");assert.equal(writeHomeGrade(storage,"99"),false);assert.equal(readHomeGrade(storage),"");
 assert.equal(m.get("inochi-no-chizu-v1"),'{"discovered":["okinawa-rail"]}');assert.equal(writeHomeGrade({setItem:()=>{throw Error("blocked");}},"1"),false);m.set(HOME_GUIDE_KEY,"not json");assert.equal(readHomeGrade(storage),"");m.set(HOME_GUIDE_KEY,'{"schemaVersion":2,"grade":"5"}');assert.equal(readHomeGrade(storage),"");assert.equal(gradeRecommendation("unknown"),null);
});
test("learner route and existing adult sample route are separate, cached and preserve print behavior",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const app=read("app.mjs"),sample=read("premium-sample.mjs");
 assert.ok(app.includes('currentPage==="observe")renderPremiumSample(main,id,{learner:true})'));assert.ok(app.includes('renderPremiumSample(main,seed)'));assert.ok(read("sw.js").includes('"./home-guide.mjs"'));
 assert.ok(sample.includes('prefix=learner?"observe/":"premium/sample/"'));assert.ok(sample.includes("sample-completion"));assert.ok(read("style.css").includes(".home-grade-buttons button"));assert.ok(app.indexOf("+premiumEntrance();")>app.indexOf("function renderMap()"));
});
