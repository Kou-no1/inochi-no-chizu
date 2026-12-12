import {premiumVolume} from "./premium-data.mjs";
import {species} from "./data.mjs";
import {renderPhoto,renderCredit,wirePhotos} from "./media.mjs";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function publishedArticle(v=premiumVolume){
 if(v.publicationApproved!==true||v.status!=="released"||typeof v.releaseArticle!=="string")return null;
 try{const u=new URL(v.releaseArticle);return u.protocol==="https:"&&u.hostname==="note.com"&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&/^\/manabitane_jp\/n\/n[a-z0-9]+$/.test(u.pathname)?u.href:null;}catch{return null;}
}
export function premiumEntrance(){
 return '<section class="premium-entrance"><div><span class="premium-overline">MANABITANE NATURAL HISTORY / PREMIUM</span><h2>保護者・先生へ｜家庭・授業で使う教材</h2><p>印刷して楽しむ自然史図鑑・ポスター・発見カード・探究教材の制作企画。</p><p class="muted">有料教材の準備中。今の無料図鑑は引き続き使えます。</p></div><button class="premium-primary" data-page="premium">教材の内容・無料見本を見る →</button><button type="button" class="secondary" data-page="educator">家庭・授業での使い方</button></section>';
}
function mock(e,kind){
 const copy=kind==="atlas"?"A4 図鑑":kind==="poster"?"A3 ポスター":"発見カード";
 return '<article class="premium-product"><figure class="premium-mock '+kind+'"><div class="premium-sheet"><span>いのちの地図 / PREMIUM</span>'+renderPhoto(e)+'<strong>'+esc(e.name)+'</strong><small>'+esc(e.scientific)+'</small></div></figure><h3>'+copy+'</h3><p>'+({atlas:"1種類ずつ、生き物の特徴と環境を調べる。",poster:"教室や家庭で大きく観察できる印刷物。",cards:"集めて比べる、切り取り式の学習カード。"})[kind]+'</p><p class="muted">既存写真によるレイアウトイメージ。販売物ではありません。</p>'+renderCredit(e)+'</article>';
}
export function renderPremium(main){
 const url=publishedArticle(),v=premiumVolume,featured=species.find(e=>e.id==="okinawa-rail"),a=species.find(e=>e.id==="hanashinobu"),b=species.find(e=>e.id==="amami-rabbit");
 const action=url?'<a class="premium-primary" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">noteの販売ページへ（外部サイト）</a>':'<p class="premium-state" role="status">制作中・販売開始前</p>';
 main.innerHTML='<section class="premium-hero"><div><span class="premium-overline">MANABITANE / NATURAL HISTORY COLLECTION</span><h1>いのちの地図<br><span class="premium-word">PREMIUM</span></h1><h2>'+esc(v.name)+'</h2><p>博物画と学習解説で、日本のかけがえのない命を知る。図鑑、ポスター、カード、探究教材を一つのシリーズへ。</p>'+action+'<button class="premium-primary premium-sample-cta" data-page="premium/sample">無料で観察体験をする →</button><p class="muted">原画・形態・印刷品質・利用条件の確認が済んだものだけを販売します。現在は商品の準備段階です。</p></div><figure>'+renderPhoto(featured)+renderCredit(featured)+'<figcaption>既存の参考写真を使った展示イメージ</figcaption></figure></section><section><div class="section-title"><div><span class="premium-overline">PRINT COLLECTION</span><h2>3つの印刷形式</h2></div></div><div class="premium-grid">'+mock(featured,"atlas")+mock(a,"poster")+mock(b,"cards")+'</div></section><section class="panel premium-learning"><span class="premium-overline">LEARNING COLLECTION / 制作企画</span><h2>読むだけで終わらない図鑑へ</h2><div class="premium-learning-grid"><article><small>01 / OBSERVATION</small><h3>精密観察ビューア</h3><p>原画を1〜4倍に拡大し、特徴を調べる制作確認用ビューアを試作。販売版・原画は未承認です。</p></article><article><small>02 / INQUIRY</small><h3>探究学習ワークブック</h3><p>児童・生徒用46ページと教師・保護者用26ページのA4教材を試作。20種の観察と教科横断の学習を計画しています。</p></article></div><button type="button" class="premium-primary" data-page="premium/sample">無料の観察・印刷体験へ</button><p class="muted">無料体験は既存の参考写真と無料資料を利用した別教材です。販売予定の原画・PDFは公開していません。</p><button type="button" class="secondary" data-page="educator">家庭15分・授業45分の無料進行メモを見る</button></section><section class="panel premium-plan"><h2>Vol.01 制作予定の生き物</h2><p>20項目の選定案です。販売物の完成数・収録確定数ではありません。収録内容は監修により変更することがあります。</p><div class="premium-species">'+v.items.map((x,i)=>'<div><span>'+String(i+1).padStart(2,"0")+'</span><strong>'+esc(x.name)+'</strong><small>'+esc(x.group)+'</small></div>').join("")+'</div></section><section class="panel premium-free"><h2>無料図鑑と一緒に使おう</h2><p>無料の地図、図鑑、探検ゲーム、学習室はそのまま利用できます。有料教材は印刷用の追加企画です。</p><button class="primary" data-page="atlas">無料の大図鑑を開く</button><p class="muted">販売のお知らせは準備が整ってから掲載します。子どもだけで購入手続きは行わず、保護者とご確認ください。</p></section>';
 wirePhotos(main);
}
