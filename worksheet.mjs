import {species} from "./data.mjs";
import {worksheetFor,worksheetActions} from "./worksheet-model.mjs";
import {comparisonSheetCodes,comparisonSheetForCode} from "./photo-comparison-model.mjs";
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

function photoWorksheet(plan){
 return '<section class="panel comparison-sheet-tools"><h2>写真観察ワーク｜'+esc(plan.title)+'</h2><p>写真をよく見て、気づき・予想・資料から分かったことを整理しよう。記入は任意（各60文字まで、印刷時の改行は空白）、端末には保存しません。長いメモは比較研究室のJSONで保存してください。</p><div class="inline-actions">'+btn("compare/observe/"+plan.code,"2枚の写真を拡大して観察する","primary")+'<button class="secondary" type="button" data-comparison-print disabled>写真付きA4を印刷・PDF保存</button></div><p data-comparison-print-status role="status">印刷用写真を確認中です。</p><div class="sheet-inputs">'+plan.stages.map((stage,i)=>'<label for="sheet-answer-'+i+'">'+esc(stage.memoLabel)+'<textarea id="sheet-answer-'+i+'" maxlength="60" rows="2" data-sheet-answer="'+i+'"></textarea></label>').join("")+'</div></section><article class="comparison-sheet" data-print-eligible="'+plan.printEligible+'" aria-label="A4比較観察ワークシート"><header class="comparison-sheet-header"><span>まなびたね｜いのちの地図　比較観察ワーク</span><h2>'+esc(plan.title)+'</h2><p>教材ID：'+esc(plan.code)+'　日付：＿＿＿＿＿＿　名前：＿＿＿＿＿＿＿＿</p></header><div class="comparison-sheet-photos">'+plan.photos.map((p,i)=>'<figure><h3>'+["A","B"][i]+'　'+esc(p.name)+'</h3><div class="comparison-sheet-photo-frame"><img class="comparison-sheet-image" width="'+p.zoom.width+'" height="'+p.zoom.height+'" src="'+esc(p.zoom.path)+'" alt="'+esc(p.subject)+'"></div><figcaption>'+esc(p.kind)+'／'+esc(p.subject)+'<br>'+esc(p.author)+'／'+esc(p.license)+'／'+esc(p.changes)+'</figcaption></figure>').join("")+'</div><p class="sheet-caution">写真は共通縮尺ではありません。見えない部分は「写真では分からない」と書こう。展示・標本の写真を自然環境そのものとして扱わないでね。</p><section class="comparison-sheet-check"><h3>観察チェック</h3><table><thead><tr><th>見るところ</th><th>Aの写真</th><th>Bの写真</th></tr></thead><tbody>'+plan.targets.map(t=>'<tr><th>'+esc(t.label)+'</th><td>□ 見えた　□ 不明</td><td>□ 見えた　□ 不明</td></tr>').join("")+'</tbody></table></section><div class="comparison-sheet-stages">'+plan.stages.map((stage,i)=>'<section><h3>'+ (i+1)+'　'+esc(stage.label)+'</h3><p>'+esc(stage.prompt)+'</p><div class="sheet-writing" data-sheet-writing="'+i+'"></div></section>').join("")+'</div><footer class="comparison-sheet-credit"><strong>写真の出典・利用条件</strong>'+plan.photos.map((p,i)=>'<p>'+["A","B"][i]+'：'+esc(p.author)+'／'+esc(p.license)+'／'+esc(p.changes)+'<br>出典：<a href="'+esc(p.source)+'">'+esc(p.source)+'</a><br>許諾：<a href="'+esc(p.licenseUrl)+'">'+esc(p.licenseUrl)+'</a></p>').join("")+'<strong>資料</strong>'+plan.sources.map((p,i)=>p.catalogSource?'<p>'+["A","B"][i]+'：<a href="'+esc(p.catalogSource)+'">'+esc(p.catalogSource)+'</a></p>':"").join("")+'<p>アプリ内「紙の教材とつなぐ」で '+esc(plan.code)+' を入力。写真だけで安全性・食用可否を判断しない。</p><p class="sheet-review">印刷試作・利用条件と内容の独立確認待ち（販売不可）</p></footer></article>';
}
function wireComparisonSheet(main){
 const sheet=main.querySelector(".comparison-sheet"),button=main.querySelector("[data-comparison-print]"),status=main.querySelector("[data-comparison-print-status]");
 if(!sheet)return;
 const imgs=[...sheet.querySelectorAll("img")],refresh=()=>{
  const ready=sheet.dataset.printEligible==="true"&&imgs.every(img=>img.complete&&img.naturalWidth===Number(img.getAttribute("width"))&&img.naturalHeight===Number(img.getAttribute("height")));
  button.disabled=!ready;status.textContent=ready?"写真を確認しました。A4・拡大縮小なしを選び、プレビューで確認してください。":"印刷用写真が揃っていません。オンラインで開き直してください。";
 };
 for(const img of imgs){img.addEventListener("load",refresh);img.addEventListener("error",refresh);}
 refresh();
 for(const input of main.querySelectorAll("[data-sheet-answer]"))input.addEventListener("input",()=>{sheet.querySelector('[data-sheet-writing="'+input.dataset.sheetAnswer+'"]').textContent=input.value.replace(/[\r\n]+/g," ");});
 button.addEventListener("click",()=>{if(!button.disabled)window.print();});
}

export function renderWorksheet(main,code){
 const row=worksheetFor(code),guided=row?.kind==="photo-inquiry"?comparisonSheetForCode(row.id):null,entries=row?row.speciesIds.map(entry).filter(Boolean):[],actions=row?worksheetActions(row):[];
 main.innerHTML='<section class="journal-head"><span class="museum-overline">PAPER &amp; DIGITAL / LEARNING BRIDGE</span><h1>紙の教材とつなぐ</h1><p>ワークシート下部の教材IDで、関連する無料の図鑑や探究手帳を開こう。</p><div class="inline-actions">'+btn("map","ホームへ")+btn("study","学習室へ")+'</div></section><section class="panel worksheet-input"><h2>教材IDを入れる</h2><form id="worksheet-code-form"><label for="worksheet-code">教材ID（例：IC01-01-A／IC02-P01）</label><input type="text" id="worksheet-code" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+esc(row?.id||"")+'"><button class="primary" type="submit">この教材の学習を開く →</button><p class="worksheet-status" role="status">'+(code&&!row?"対応する教材IDが見つかりません。紙の教材の表記を確認してください。":"")+'</p></form><p class="muted">IDは教材の種類を示す共通コードです。個人を識別する番号ではありません。入力内容は保存・送信しません。</p></section>'+
 (guided?photoWorksheet(guided):row?'<section class="panel worksheet-linked"><span class="museum-overline">'+esc(row.id)+'</span><h2>'+esc(labels[row.kind])+'</h2><p class="worksheet-topic">'+entries.map(e=>esc(e.name)).join("・")+'</p><ol class="worksheet-flow"><li><h3>アプリで確認する</h3><p>体の特徴や暮らす環境を資料から調べよう。</p><div class="worksheet-specimens">'+entries.map(e=>'<article class="worksheet-specimen">'+(hasPhoto(e)?renderPhoto(e)+renderCredit(e)+zoomButton(e):'<p class="muted">写真は準備中。図鑑の資料で確かめよう。</p>')+'<h4>'+esc(e.name)+'</h4><p>'+esc(e.easy)+'</p></article>').join("")+'</div><div class="worksheet-actions">'+actions.filter(a=>a.kind!=="journal").map(action).join("")+'</div></li><li><h3>紙のワークに取り組む</h3><p>'+(row.kind==="compare"?"2種の共通点・違いを見つけ、紙の問いに沿って考えを整理しよう。":row.kind==="inquire"?"資料で確かめた事実と自分の考えを分け、紙の問いについて考えよう。":"色や形、すみか、気づいたことを紙にスケッチ・記録しよう。")+'</p></li><li><h3>気づきと次の問いを残す</h3><p>学んだことを探究手帳にまとめて、また見返せるようにしよう。</p><div class="worksheet-actions">'+actions.filter(a=>a.kind==="journal").map(action).join("")+'</div></li></ol></section>':'<section class="panel worksheet-help"><h2>教材IDがなくても学べます</h2><p>無料の図鑑、学習室、探究手帳から自由に始められます。</p><div class="inline-actions">'+btn("atlas","大図鑑で調べる","primary")+btn("study/sheet","無料のワークシートを作る")+btn("journal","探究手帳を開く")+'</div></section>')+'<p class="notice">野生の生き物は採取・捕獲・移動しない。希少種の詳しい生息場所を探したり共有したりしない。紙教材とアプリは独立して利用できます。</p>';
 main.querySelector(".worksheet-input").insertAdjacentHTML("afterend",'<section class="panel comparison-sheet-index"><h2>写真観察ワークを選ぶ</h2><div class="inline-actions">'+comparisonSheetCodes.map(id=>btn("worksheet/"+id,comparisonSheetForCode(id).title+"（"+id+"）")).join("")+'</div></section>');
 wireComparisonSheet(main);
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
