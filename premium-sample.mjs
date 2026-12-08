import {species} from "./data.mjs";
import {hasPhoto,renderPhoto,renderCredit,wirePhotos,zoomButton} from "./media.mjs";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const link=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
export const sampleCases=Object.freeze([
  {id:"okinawa-rail",theme:"森で暮らす鳥",observe:"くちばし、脚、体の模様を写真と資料で比べよう。",question:"この鳥の暮らしを守るために大切なことは？",options:["鳥を捕まえて別の森に移す","森林環境を保全し、交通事故を防ぐ","森をなくして道路を広げる"],answer:1,reflection:"森が分断されたり、道路が増えたりしたら、どんな影響がありそう？"},
  {id:"iriomote-cat",theme:"森と水辺のつながり",observe:"顔や体の特徴を資料で確かめよう。写真の種類にも注目しよう。",question:"この生き物が利用する環境について、資料から分かることは？",options:["海の中だけで暮らす","人の家の中だけで暮らす","森林や湿地、川の周辺などを利用する"],answer:2,reflection:"交通事故を減らすために、人はどんなことができるだろう？"},
  {id:"miyako-bitterling",theme:"魚と貝の関係",observe:"魚の体の形を観察し、どんな環境で暮らすか資料を読もう。",question:"ミヤコタナゴと淡水二枚貝には、どんな関係がある？",options:["貝の中に魚が卵を産む","貝が魚の中に卵を産む","魚と貝の暮らしは関係ない"],answer:0,reflection:"魚だけを増やしても十分ではないのは、なぜだろう？"}
]);
export const sampleFor=id=>sampleCases.find(c=>c.id===id)||sampleCases[0];
export function sampleFeedback(c,choice){
  if(!Number.isInteger(choice)||choice<0||choice>=c.options.length)return null;
  const e=species.find(s=>s.id===c.id);
  return {correct:choice===c.answer,answer:c.options[c.answer],evidence:c.id==="okinawa-rail"?e.protection:e.description};
}
const entry=c=>species.find(e=>e.id===c.id);
function sources(e){return '<p class="sample-sources">資料：'+link(e.source,"種別解説")+(e.assessmentSource&&e.assessmentSource!==e.source?' ・ '+link(e.assessmentSource,"評価資料"):"")+'（評価 '+esc(e.year)+'年）</p>';}
function lines(n){return '<div class="sample-lines" aria-hidden="true">'+Array.from({length:n},()=>"<div></div>").join("")+"</div>";}
export function sampleWorksheet(c){
  const e=entry(c);
  const src='<p class="sample-sheet-source">種別資料：'+link(e.source,e.source)+'</p>'+(e.assessmentSource&&e.assessmentSource!==e.source?'<p class="sample-sheet-source">評価資料：'+link(e.assessmentSource,e.assessmentSource)+'</p>':"");
  return '<article class="sample-sheet" aria-label="A4無料体験ワークシート"><header><p class="sample-label">まなびたね｜いのちの地図　無料体験教材</p><h2>いのちを観察しよう</h2><p class="sample-sheet-name">日付：＿＿月＿＿日　　名前：＿＿＿＿＿＿＿＿</p></header><h3>'+esc(e.name)+'｜'+esc(c.theme)+'</h3><p class="sample-sheet-fact">'+esc(e.easy)+'<br>'+esc(e.description)+'</p><section><h3>1　観察しよう</h3><p>'+esc(c.observe)+'</p><div class="sample-sketch">形・色・模様など、資料で分かったことをスケッチ</div>'+lines(2)+'</section><section><h3>2　根拠を集めよう</h3><p>資料に書かれていたこと・資料名を書こう。</p>'+lines(3)+'</section><section><h3>3　考えを深めよう</h3><p>'+esc(c.reflection)+'</p>'+lines(3)+'</section>'+src+'<footer>野生の生き物は捕獲・採取・移動しません。詳しい生息地点は探さず、写真だけで種を同定しません。</footer></article>';
}
export function renderPremiumSample(main,seed,{learner=false}={}){
  const c=sampleFor(seed),e=entry(c),prefix=learner?"observe/":"premium/sample/";
  document.body.classList.add("print-premium-sample");
  main.innerHTML='<section class="sample-intro"><div><span class="premium-overline">FREE DISCOVERY / 無料体験</span><h1>いのちの観察室</h1><p>写真から気づきを見つけ、資料を読んで、命を守る方法を考えよう。</p><p class="muted">'+(learner?"出典付きの写真と資料で、1つの発見を確かめよう。":"既存の参考写真と無料資料を使う体験版です。有料博物画や販売予定教材の完成見本ではありません。")+'</p></div><button type="button" class="secondary" data-page="'+(learner?"map":"premium")+'">'+(learner?"← ホームへ":"← PREMIUM制作企画へ")+'</button></section><section class="panel sample-picker"><h2>1　生き物を選ぼう</h2><div class="sample-choices">'+sampleCases.map(x=>{const a=entry(x);return '<article class="sample-choice-card"><button type="button" class="sample-choice" data-page="'+prefix+esc(x.id)+'" aria-pressed="'+(x.id===c.id)+'">'+renderPhoto(a,{eager:true})+'<span><strong>'+esc(a.name)+'</strong><small>'+esc(x.theme)+'</small></span></button>'+renderCredit(a)+'</article>';}).join("")+'</div></section><section class="sample-observe panel"><div class="sample-picture"><span class="premium-overline">OBSERVATION</span><h2>2　写真を観察しよう</h2><figure>'+renderPhoto(e,{eager:true})+'<figcaption>'+renderCredit(e)+'</figcaption></figure>'+zoomButton(e)+'<p class="muted">既存の参考写真。実物と撮影対象・資料の違いに注意しよう。</p></div><div class="sample-read"><h3>'+esc(e.name)+'</h3><p class="scientific">'+esc(e.scientific)+'</p><p class="sample-focus">'+esc(c.observe)+'</p><h3>資料で分かること</h3><p>'+esc(e.easy)+'</p><p>'+esc(e.description)+'</p><h3>守るための取り組み</h3><p>'+esc(e.protection)+'</p>'+sources(e)+'<button class="secondary" data-open="'+esc(e.id)+'">無料図鑑でさらに調べる</button></div></section><section class="panel sample-quiz"><span class="premium-overline">THINK & CHECK</span><h2>3　資料を使って考えよう</h2><p>'+esc(c.question)+'</p><div class="sample-answers">'+c.options.map((x,i)=>'<button type="button" class="sample-answer" data-sample-answer="'+i+'">'+esc(x)+'</button>').join("")+'</div><div class="sample-feedback" role="status" aria-live="polite"></div><button type="button" class="secondary" data-sample-retry hidden>もう一度考える</button></section>'+(learner?'<section class="panel sample-completion" hidden><h2>発見を確かめられたね！</h2><p>次は気づいたことをノートに書いたり、別の生き物とくらべたりしよう。</p><div class="inline-actions"><button type="button" class="primary" data-open="'+esc(e.id)+'">発見図鑑・研究ノートへ</button><button type="button" class="secondary" data-page="compare/pair/'+esc(e.id)+'">別の生き物とくらべる</button></div></section>':'')+'<section class="panel sample-print"><div><h2>4　A4ワークシートにまとめよう</h2><p>'+esc(c.reflection)+'</p><p class="muted">無料で印刷できます。印刷画面でA4縦・倍率100%を選び、ヘッダー・フッターをオフにしてください。PDF保存にも対応するブラウザーがあります。</p></div><button type="button" class="premium-primary" data-sample-print>印刷する・PDFに保存</button></section>'+sampleWorksheet(c)+'<section class="panel sample-end"><h2>もっと学びたいときは</h2><p>'+(learner?"大図鑑や学習室で、興味を持ったことをもっと調べよう。":"無料の大図鑑や学習室は、いつでも使えます。PREMIUMは制作準備中です。")+'</p><div class="inline-actions"><button class="primary" data-page="atlas">無料の大図鑑</button><button class="secondary" data-page="study">いのちの学習室</button>'+(learner?'<button class="secondary" data-page="map">ホームへ戻る</button>':'<button class="secondary" data-page="premium">PREMIUM制作企画</button>')+'</div></section>';
  const buttons=[...main.querySelectorAll("[data-sample-answer]")],feedback=main.querySelector(".sample-feedback"),retry=main.querySelector("[data-sample-retry]");
  buttons.forEach(b=>b.addEventListener("click",()=>{
    const choice=Number(b.dataset.sampleAnswer),result=sampleFeedback(c,choice);
    if(!result||b.disabled)return;
    buttons.forEach((a,i)=>{a.disabled=true;if(i===c.answer){a.classList.add("is-correct");a.textContent+="（正解）";}else if(i===choice)a.classList.add("is-wrong");});
    feedback.textContent=(result.correct?"正解！ ":"資料をもう一度読んでみよう。 ")+"根拠："+result.evidence;
    retry.hidden=false;
    const completed=main.querySelector(".sample-completion");if(completed)completed.hidden=!result.correct;
  }));
  retry.addEventListener("click",()=>{buttons.forEach((b,i)=>{b.disabled=false;b.classList.remove("is-correct","is-wrong");b.textContent=c.options[i];});feedback.textContent="";retry.hidden=true;const completed=main.querySelector(".sample-completion");if(completed)completed.hidden=true;buttons[0].focus();});
  main.querySelector("[data-sample-print]").addEventListener("click",()=>window.print());
  wirePhotos(main);
}
