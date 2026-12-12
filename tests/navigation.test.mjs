import test from "node:test";
import assert from "node:assert/strict";
import {navItems,navSection,navLocation,renderNavigation} from "../navigation.mjs";
test("navigation includes all nine sections and one active destination",()=>{
 assert.equal(navItems.length,9);
 assert.equal(new Set(navItems.map(x=>x[0])).size,9);
 for(const [id] of navItems){
  const html=renderNavigation(id);
  assert.equal((html.match(/data-page=/g)||[]).length,9);
  assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
  assert.equal(navSection(id),id);
 }
 for(const [route,expected] of [["explore/research/rail-forest","explore"],["study/network/mussel-fish","study"],["journal/miyako-bitterling","notes"],["backup","notes"],["observe/okinawa-rail","gallery"],["course/5","study"],["worksheet/IC01-C02","study"],["educator","study"],["unknown","map"],["__proto__","map"],["constructor","map"]])assert.equal(navSection(route),expected);
 assert.equal(navSection("detail/okinawa-rail","explore/cards"),"explore");
 assert.equal(navSection("detail/okinawa-rail"),"atlas");
});
test("navigation labels reflect subroutes and reject unknown labels",()=>{
 assert.match(navLocation("explore/card/miyako-bitterling"),/発見カード展示室/);
 assert.match(navLocation("explore/research/mussel-fish"),/保護研究員ラボ/);
 assert.match(navLocation("study/network/mussel-fish"),/つながり実験室/);
 assert.equal(navLocation("observe"),"写真観察");
 assert.match(navLocation("compare/observe"),/写真を並べて観察/);
 assert.equal(navLocation("constructor"),"ホーム・地図");
});
