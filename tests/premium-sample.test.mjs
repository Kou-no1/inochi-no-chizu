import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sampleCases,sampleFor,sampleFeedback,sampleWorksheet} from "../premium-sample.mjs";
import {species} from "../data.mjs";
import {hasPhoto,resolvedMedia} from "../media.mjs";
import {publishedArticle} from "../premium.mjs";
test("three free cases use catalog entries and existing local licensed reference images",()=>{
 assert.equal(sampleCases.length,3);assert.equal(new Set(sampleCases.map(c=>c.id)).size,3);
 for(const c of sampleCases){const e=species.find(x=>x.id===c.id);assert.ok(e);assert.ok(hasPhoto(e));assert.ok(resolvedMedia(e).local);assert.equal(c.options.length,3);assert.equal(new Set(c.options).size,3);assert.ok(c.observe&&c.reflection&&c.question);for(let i=0;i<3;i++){const f=sampleFeedback(c,i);assert.equal(f.correct,i===c.answer);assert.equal(f.answer,c.options[c.answer]);assert.ok(f.evidence);}for(const v of [-1,3,1.5,"1",null])assert.equal(sampleFeedback(c,v),null);}
 assert.equal(sampleFor("unknown"),sampleCases[0]);assert.equal(publishedArticle(),null);
});
test("printable sample is distinct from paid files and has source and safety notice",()=>{
 for(const c of sampleCases){const e=species.find(x=>x.id===c.id),h=sampleWorksheet(c);assert.ok(h.includes("無料体験教材"));assert.ok(h.includes(e.name));assert.ok(h.includes(e.source));if(e.assessmentSource)assert.ok(h.includes(e.assessmentSource));assert.ok(h.includes("捕獲・採取・移動しません"));assert.ok(h.includes("詳しい生息地点"));assert.ok(h.includes("sample-sketch"));assert.ok(!h.includes("<img"));assert.ok(!h.includes("master/"));}
});
test("free sample is reachable and in the service worker shell, and print class is cleaned up",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 assert.match(read("app.mjs"),/renderPremiumSample\(main,seed\)/);
 const cleanup=read("app.mjs").match(/document\.body\.classList\.remove\(([^)]+)\)/)?.[1]||"";
 for(const cls of ["print-study","print-premium-sample","print-educator"])assert.ok(cleanup.includes('"'+cls+'"'),"missing print cleanup: "+cls);
 assert.match(read("sw.js"),/"\.\/premium-sample\.mjs"/);
 assert.match(read("premium.mjs"),/data-page="premium\/sample"/);
 assert.match(read("style.css"),/body\.print-premium-sample #main>:not\(\.sample-sheet\)/);
});
