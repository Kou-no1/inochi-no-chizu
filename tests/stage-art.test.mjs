import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
import {stageArt} from "../stage-art.mjs";import {stageSpecs} from "../museum-model.mjs";import {catalogStatus} from "../tools/catalog-status.mjs";
test("all six actual GPT Images stage WebPs match the checked source bytes and are precached",()=>{
 const index=JSON.parse(readFileSync(new URL("../assets/stage-art-index.json",import.meta.url),"utf8")),sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.deepEqual(stageArt,index);assert.deepEqual(Object.keys(stageArt),stageSpecs.map(s=>s.id));
 const hashes=new Set();let size=0;
 for(const [id,m] of Object.entries(stageArt)){assert.equal(m.path,"./assets/stages/"+id+".webp");assert.equal(m.kind,"ai-landscape");assert.equal(m.generator,"GPT Images");assert.match(m.label,/実際の生息地ではない/);const b=readFileSync(new URL("../"+m.path.slice(2),import.meta.url));assert.equal(b.length,m.bytes);assert.equal(createHash("sha256").update(b).digest("hex"),m.sha256);assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");assert.ok(!hashes.has(m.sha256));hashes.add(m.sha256);assert.equal(m.width,512);assert.equal(m.height,512);assert.ok(sw.includes(JSON.stringify(m.path)));size+=m.bytes;
 let off=12;while(off+8<=b.length){const type=b.toString("ascii",off,off+4),len=b.readUInt32LE(off+4);assert.ok(!["EXIF","XMP ","ICCP"].includes(type));assert.ok(off+8+len<=b.length);off+=8+len+(len%2);}}
 assert.ok(size<1024*1024);assert.ok(sw.includes('"./stage-art.mjs"'));
});
test("generated landscapes are not specimen images and do not inflate catalog coverage",()=>{const js=readFileSync(new URL("../museum.mjs",import.meta.url),"utf8");assert.ok(js.includes("stage-ai-label"));assert.ok(js.includes("GPT Imagesで制作した架空の環境イメージ"));assert.ok(!js.includes('function scene(s){\n const [dark'));const r=catalogStatus();assert.equal(r.total,200);assert.equal(r.photos+r.missing,200);assert.ok(r.photos>=69&&r.photos<=77);assert.ok(r.rows.every(e=>!e.id.startsWith("stage-")));});
