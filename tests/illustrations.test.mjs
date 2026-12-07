import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "../data.mjs";
import {dangerEntries} from "../danger-data.mjs";
import {localMedia} from "../local-media.mjs";
import {resolvedMedia,hasPhoto,hasLocalPhoto,renderPhoto,renderCredit,zoomButton} from "../media.mjs";
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
test("AI work queue uses only existing endemic catalog ids and no unsafe published illustrations",()=>{const q=json("../tools/illustration-queue.json").items;assert.equal(new Set(q.map(x=>x.id)).size,q.length);assert.ok(q.length>0);for(const x of q){assert.ok(species.some(s=>s.id===x.id&&s.scientific===x.scientific));assert.ok(!dangerEntries.some(s=>s.id===x.id));assert.equal(x.release,"blocked");assert.equal(x.mediaType,"ai-illustration");assert.ok(x.checks.length>=5);assert.match(x.source,/^https:\/\/(?:www\.env\.go\.jp|ikilog\.biodic\.go\.jp)\//);}const p=q.find(e=>e.id==="bonin-tiger-beetle");assert.ok(p.prompt&&p.facts.length>=4&&p.photoSearch);});
test("illustration records never override an available real photograph",()=>{const q=json("../tools/illustration-queue.json").items;for(const e of species){if(localMedia[e.id])assert.equal(resolvedMedia(e),localMedia[e.id]);if(q.some(x=>x.id===e.id)&&!hasPhoto(e)){assert.equal(hasLocalPhoto(e),false);assert.doesNotMatch(renderPhoto(e),/<img/);assert.equal(zoomButton(e),"");}}});

test("rejected draft cannot enter the public atlas and keeps a reproducible review record",()=>{const q=json("../tools/illustration-queue.json").items.find(x=>x.id==="bonin-tiger-beetle");assert.equal(q.stage,"revision-required");assert.equal(q.release,"blocked");assert.equal(q.draftReview.status,"rejected-as-species-plate");assert.match(q.draftReview.sha256,/^[a-f0-9]{64}$/);assert.ok(q.draftReview.references.length>=2);assert.equal(hasPhoto(species.find(x=>x.id===q.id)),false);});
