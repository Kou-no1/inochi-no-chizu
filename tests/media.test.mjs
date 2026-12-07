import test from "node:test";
import assert from "node:assert/strict";
import {species} from "../data.mjs";
import {dangerEntries} from "../danger-data.mjs";
import {hasPhoto,renderPhoto,renderCredit,zoomButton} from "../media.mjs";
const all=[...species,...dangerEntries],photos=all.filter(hasPhoto);
test("shared photo ledger: 22 references, unique ids and files, source, license, and sizes",()=>{assert.equal(species.length,36);assert.equal(dangerEntries.length,64);assert.equal(photos.length,22);assert.equal(new Set(all.map(e=>e.id)).size,all.length);assert.equal(new Set(photos.map(e=>e.media.file)).size,photos.length);for(const {media:m} of photos){assert.ok(m.subject&&m.width>0&&m.height>0);assert.match(m.source,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);assert.match(m.licenseUrl,/^https:\/\/creativecommons\.org\//);assert.match(m.zoomUrl,/^https:\/\/upload\.wikimedia\.org\//);assert.equal(m.verification,"source-page");}});
test("missing images never masquerade as a specimen and have no zoom",()=>{const e=all.find(e=>!hasPhoto(e));assert.match(renderPhoto(e),/準備中/);assert.doesNotMatch(renderPhoto(e),/<img/);assert.equal(zoomButton(e),"");});
test("licensed photos show explicit author, source, license and zoom",()=>{for(const e of photos){assert.match(renderPhoto(e),/<img/);assert.match(renderPhoto(e),/referrerpolicy/);assert.match(renderCredit(e),/creativecommons\.org/);assert.match(renderCredit(e),/commons\.wikimedia\.org/);assert.match(zoomButton(e),/data-media-zoom/);}});
