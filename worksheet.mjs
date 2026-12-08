import {species} from "./data.mjs";
import {worksheetFor,worksheetActions} from "./worksheet-model.mjs";
import {hasPhoto,renderPhoto,renderCredit,wirePhotos,zoomButton} from "./media.mjs";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const btn=(route,label,cls="secondary")=>'<button type="button" class="'+cls+'" data-page="'+esc(route)+'">'+esc(label)+'</button>';
const entry=id=>species.find(e=>e.id===id);
const labels={observe:"観察と資料調べ",inquire:"考えを深める",compare:"2種を比べる"};
function action(a){
 const e=entry(a.id);
 if(!e)return "";
 if(a.kind==="detail")return btn(a.route,e.name+"の図鑑を開く","primary");
 if(a.kind==="journal")return btn(a.route,e.name+"の気づきを探究手帳に書く");
 const other=entry(a.second);
 return '<div class="worksheet-compare"><p>比較研究室を開き、2つめの生き物に「'+esc(other?.name||"比較する生き物")+'」を選ぼう。</p>'+btn(a.route,"比較研究室へ")+'</div>';
}
export function renderWorksheet(main,code){
 const row=worksheetFor(code),entries=row?row.speciesIds.map(entry).filter(Boolean):[],actions=row?worksheetActions(row):[];
 main.innerHTML='<section class="journal-head"><span class="museum-overline">PAPER &amp; DIGITAL / LEARNING BRIDGE</span><h1>紙の教材とつなぐ</h1><p>ワークシート下部の教材IDで、関連する無料の図鑑や探究手帳を開こう。</p><div class="inline-actions">'+btn("map","ホームへ")+btn("study","学習室へ")+'</div></section><section class="panel worksheet-input"><h2>教材IDを入れる</h2><form id="worksheet-code-form"><label for="worksheet-code">教材ID（例：IC01-01-A）</label><input type="text" id="worksheet-code" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+esc(row?.id||"")+'"><button class="primary" type="submit">この教材の学習を開く →</button><p class="worksheet-status" role="status">'+(code&&!row?"対応する教材IDが見つかりません。紙の教材の表記を確認してください。":"")+'</p></form><p class="muted">IDは教材の種類を示す共通コードです。個人を識別する番号ではありません。入力内容は保存・送信しません。</p></section>'+
 (row?'<section class="panel worksheet-linked"><span class="museum-overline">'+esc(row.id)+'</span><h2>'+esc(labels[row.kind])+'</h2><p class="worksheet-topic">'+entries.map(e=>esc(e.name)).join("・")+'</p><ol class="worksheet-flow"><li><h3>アプリで確認する</h3><p>体の特徴や暮らす環境を資料から調べよう。</p><div class="worksheet-specimens">'+entries.map(e=>'<article class="worksheet-specimen">'+(hasPhoto(e)?renderPhoto(e)+renderCredit(e)+zoomButton(e):'<p class="muted">写真は準備中。図鑑の資料で確かめよう。</p>')+'<h4>'+esc(e.name)+'</h4><p>'+esc(e.easy)+'</p></article>').join("")+'</div><div class="worksheet-actions">'+actions.filter(a=>a.kind!=="journal").map(action).join("")+'</div></li><li><h3>紙のワークに取り組む</h3><p>'+(row.kind==="compare"?"2種の共通点・違いを見つけ、紙の問いに沿って考えを整理しよう。":row.kind==="inquire"?"資料で確かめた事実と自分の考えを分け、紙の問いについて考えよう。":"色や形、すみか、気づいたことを紙にスケッチ・記録しよう。")+'</p></li><li><h3>気づきと次の問いを残す</h3><p>学んだことを探究手帳にまとめて、また見返せるようにしよう。</p><div class="worksheet-actions">'+actions.filter(a=>a.kind==="journal").map(action).join("")+'</div></li></ol></section>':'<section class="panel worksheet-help"><h2>教材IDがなくても学べます</h2><p>無料の図鑑、学習室、探究手帳から自由に始められます。</p><div class="inline-actions">'+btn("atlas","大図鑑で調べる","primary")+btn("study/sheet","無料のワークシートを作る")+btn("journal","探究手帳を開く")+'</div></section>')+'<p class="notice">野生の生き物は採取・捕獲・移動しない。希少種の詳しい生息場所を探したり共有したりしない。紙教材とアプリは独立して利用できます。</p>';
 const form=main.querySelector("#worksheet-code-form"),input=main.querySelector("#worksheet-code"),status=main.querySelector(".worksheet-status");
 form.addEventListener("submit",ev=>{
  ev.preventDefault();
  const r=worksheetFor(input.value);
  if(!r){status.textContent="対応する教材IDが見つかりません。IC01-01-Aのような表記を確認してください。";return;}
  const route="#worksheet/"+r.id;
  if(location.hash===route)renderWorksheet(main,r.id);else location.hash=route;
 });
 wirePhotos(main);
}
