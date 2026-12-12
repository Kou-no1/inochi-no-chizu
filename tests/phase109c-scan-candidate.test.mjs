import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {scanCandidate,inspectGlb,verifyScanBytes,MAX_SCAN_BYTES} from "../tools/extinct-preview/scan-candidate.mjs";
import {testGlb} from "../tools/extinct-preview/scan-test-fixture.mjs";
test("candidate metadata is separate from scientific approval and local file adoption",()=>{
 assert.equal(scanCandidate.identifier,"USNM V8570");assert.equal(scanCandidate.catalogueNames.length,5);
 assert.match(scanCandidate.expectedSha256,/^[0-9a-f]{64}$/);assert.equal(scanCandidate.expectedBytes,6045060);
 assert.equal(scanCandidate.assetPath,null);assert.equal(scanCandidate.verifiedSha256,null);assert.equal(scanCandidate.publish,false);assert.equal(scanCandidate.sell,false);
 assert.equal(scanCandidate.scientificReview,"pending-independent");assert.equal(scanCandidate.scaleReview,"pending");
});
test("valid synthetic geometry passes format inspection but not museum candidate verification",async()=>{
 const b=testGlb(),r=inspectGlb(b);assert.equal(r.meshes,1);assert.equal(r.vertices,4);assert.equal(r.binLength,72);
 await assert.rejects(verifyScanBytes(b),/容量/);
 const sha=createHash("sha256").update(new Uint8Array(b)).digest("hex");
 assert.equal((await verifyScanBytes(b,{expectedBytes:b.byteLength,expectedSha256:sha})).sha256,sha);
 await assert.rejects(verifyScanBytes(b,{expectedBytes:b.byteLength,expectedSha256:"0".repeat(64)}),/SHA-256/);
});
test("reject external buffers, images, unsupported primitives, bounds and required extensions",()=>{
 for(const change of [j=>j.buffers[0].uri="https://example.invalid/evil.bin",j=>j.images=[{uri:"data:image/png;base64,AA=="}],j=>j.meshes[0].primitives[0].mode=1,j=>j.accessors[0].count=350001,j=>j.extensionsRequired=["UNKNOWN"],j=>j.buffers[0].byteLength=500,j=>j.animations=[{}]])assert.throws(()=>inspectGlb(testGlb(change)));
 const b=testGlb();new DataView(b).setUint32(8,10,true);assert.throws(()=>inspectGlb(b));
 assert.throws(()=>inspectGlb(new ArrayBuffer(MAX_SCAN_BYTES+1)));
});
test("viewer is review-only, pins local dependencies, hashes before display and never writes atlas storage",()=>{
 const r=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const html=r("tools/extinct-preview/scan-review.html"),ui=r("tools/extinct-preview/scan-review.mjs"),sw=r("sw.js");
 assert.match(html,/Content-Security-Policy/);assert.match(html,/node_modules\/three/);
 assert.ok(ui.indexOf("await verifyScanBytes(bytes)")<ui.indexOf("await import"));
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));assert.ok(!sw.includes("scan-review")&&!sw.includes("scan-candidate"));
});
