import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {worldRegions,worldRegionCounts} from "../tools/extinct-preview/world-explorer.mjs";
import {worldMapAnchors,worldMapSize,worldMapMarkers,worldLandMeta,worldLandPaths,validateWorldMap,projectAnchor,mapNumber} from "../tools/extinct-preview/world-map-model.mjs";
test("map uses pinned public-domain Natural Earth land outlines",()=>{
 assert.equal(worldLandMeta.license,"Public Domain");assert.equal(worldLandMeta.sourceCommit,"ca96624a56bd078437bca8184e78163e5039ad19");
 assert.equal(worldLandMeta.sourceBlob,"04811d72fff2701ec67587e30ad8942675b511e3");
 assert.equal(worldLandMeta.featureCount,127);assert.equal(worldLandPaths.length,127);
 assert.deepEqual(worldMapSize,{width:720,height:360});
 for(const path of worldLandPaths){
  assert.match(path,/^(?:M-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?(?:L-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?)+Z)+$/);
  for(const [,x,y] of path.matchAll(/[ML](-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)){assert.ok(+x>=0&&+x<=720&&+y>=0&&+y<=360);}
 }
 assert.deepEqual(projectAnchor(0,0),{x:360,y:180});assert.deepEqual(projectAnchor(-180,90),{x:0,y:0});
 assert.throws(()=>projectAnchor(181,0));assert.throws(()=>projectAnchor(0,NaN));
});
test("navigation marker geometry is separate from occurrence evidence",()=>{
 assert.equal(validateWorldMap(),true);assert.equal(worldMapAnchors.length,8);
 assert.deepEqual(worldMapAnchors.map(a=>a.id),worldRegions.map(r=>r.id));
 assert.ok(worldMapAnchors.every(a=>a.purpose==="region-navigation-only"&&mapNumber(a.id)===a.number));
 assert.equal(mapNumber("unknown"),null);
 for(const mutate of [a=>a.pop(),a=>a[0].id=a[1].id,a=>a[0].number=a[1].number,a=>a[0].purpose="species-location",a=>a[0].speciesId="fake",a=>a[0].lon=180,a=>{a[0].lon=a[1].lon;a[0].lat=a[1].lat;}]){
  const copy=structuredClone(worldMapAnchors);mutate(copy);assert.throws(()=>validateWorldMap(copy));
 }
});
test("markers share region card counts for all era filters, including zero",()=>{
 for(const era of ["all","historical","palaeontological"]){
  const counts=worldRegionCounts(era),markers=worldMapMarkers(era);
  assert.equal(markers.length,8);
  for(const m of markers){assert.equal(m.count,counts.find(r=>r.id===m.id).count);assert.ok(m.xPercent>0&&m.xPercent<100&&m.yPercent>0&&m.yPercent<100);}
 }
 assert.equal(worldMapMarkers("historical").find(m=>m.id==="north-america").count,1);
 assert.equal(worldMapMarkers("palaeontological").find(m=>m.id==="north-america").count,2);
 assert.equal(worldMapMarkers("palaeontological").find(m=>m.id==="japan").count,0);
});
test("map remains an isolated locally rendered reference with credits",()=>{
 const ui=readFileSync(new URL("../tools/extinct-preview/exhibit.mjs",import.meta.url),"utf8"),sw=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
 assert.match(ui,/Made with Natural Earth/);assert.match(ui,/生き物の位置・生息範囲ではありません/);assert.match(ui,/data-world-map/);
 assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(ui));
 assert.ok(!sw.includes("world-land")&&!sw.includes("world-map-model"));
});
