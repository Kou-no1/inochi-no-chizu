import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("specimen inquiry preserves review limitations and offers text-only learning",()=>{
 const html=readFileSync(new URL("../tools/extinct-preview/scan-review.html",import.meta.url),"utf8");
 assert.equal((html.match(/<details>/g)||[]).length,3);
 for(const s of ["表示サイズは正規化","複数の学名","観察したとは記録しません","独立科学審査は未完了"])assert.ok(html.includes(s));
});
