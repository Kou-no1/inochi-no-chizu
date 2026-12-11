import {species} from "./data.mjs";
import {renderPhoto,renderCredit,wirePhotos} from "./media.mjs";
import {stageArt} from "./stage-art.mjs";
import {researchCases,researchCase,toggleAction,evaluatePlan,checkEvidence} from "./conservation-lab-model.mjs";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const btn=(route,label,cls="secondary")=>'<button type="button" class="'+cls+'" data-page="'+esc(route)+'">'+esc(label)+'</button>';
const entry=c=>species.find(s=>s.id===c.entryId);
const safe='<p class="notice">アプリ内で考える学習です。野生生物を捕獲・採取・放流・移動したり、道路や巣に近づいたりしません。実際の保全は専門家・管理者の判断に従います。</p>';
function art(c){
 const a=stageArt[c.habitat];
 return '<div class="research-scene"><img src="'+esc(a.path)+'" width="'+a.width+'" height="'+a.height+'" alt="" decoding="async"><span>AI生成の環境イメージ</span></div>';
}
export function renderConservationLab(main,seed,heading){
 const c=researchCase(seed),top=heading("保護研究員ラボ","自然を守る方法を組み合わせ、どう確かめるか考えよう。");
 if(!c){
  main.innerHTML=top+'<p class="notice">5つの保護事例から選ぼう。学習用の場面であり、実際の保全の成果や個体数は計算しません。</p><div class="research-gallery">'+researchCases.map(r=>{const e=entry(r);return '<article class="panel research-card"><button class="research-case" type="button" data-page="explore/research/'+esc(r.id)+'">'+art(r)+'<div class="research-case-copy">'+renderPhoto(e)+'<span><small>'+esc(e.name)+'</small><strong>'+esc(r.title)+'</strong><span>研究を始める →</span></span></div></button>'+renderCredit(e)+'</article>';}).join("")+'</div>'+safe;wirePhotos(main);return;
 }
 const e=entry(c);let ids=[],reviewed=false,evidence="";
 function draw(){
  const plan=reviewed?evaluatePlan(c,ids):null,check=checkEvidence(c,evidence);
  const evidenceHTML=plan?'<section class="research-step"><h3>03　成果はどう調べる？</h3><p>資料で確かめる方法を一つ選ぼう。</p><div class="research-options">'+c.checks.map(x=>'<button type="button" class="research-option" data-research-evidence="'+esc(x.id)+'" aria-pressed="'+(evidence===x.id)+'">'+esc(x.label)+'</button>').join("")+'</div><div class="research-result" role="status">'+(check?'<strong>'+(check.correct?"根拠を確かめる方法の一例！":"資料を見直そう")+'</strong><p>'+esc(check.reason)+'</p>':'<p>選択すると、考え方の例が表示されます。</p>')+'</div>'+(check?.correct?'<div class="research-finish"><h3>研究の振り返り</h3><p>'+esc(c.explanation)+'</p><p>選んだ対策・理由・確かめ方を自分の言葉でまとめよう。</p>'+btn("journal/"+e.id,"探究手帳に書く →","primary")+btn("study/network/"+c.network,"生き物のつながりを調べる")+btn("explore/research","ほかの研究へ")+'</div>':'')+'</section>':'';
  main.innerHTML=top+'<section class="panel research-lab"><div class="inline-actions">'+btn("explore/research","← 研究テーマ")+btn("explore/mission","従来の保護ミッション")+'</div><div class="research-hero">'+art(c)+'<figure>'+renderPhoto(e,{eager:true})+'<figcaption>'+esc(e.name)+'（参考写真）</figcaption>'+renderCredit(e)+'</figure></div><h2>'+esc(c.title)+'</h2><section class="research-step"><h3>01　何が課題？</h3><p>'+esc(c.challenge)+'</p><p>'+esc(c.prompt)+'</p><a href="'+esc(c.source)+'" target="_blank" rel="noopener noreferrer">資料：環境省の種別解説</a></section><section class="research-step"><h3>02　対策を組み合わせよう</h3><p>考えたい対策を2つ選ぼう。（'+ids.length+' / 2）</p><div class="research-options">'+c.actions.map(x=>'<button type="button" class="research-option" data-research-action="'+esc(x.id)+'" aria-pressed="'+ids.includes(x.id)+'" '+(!ids.includes(x.id)&&ids.length===2?'disabled':'')+'><strong>'+esc(x.label)+'</strong><small>'+(ids.includes(x.id)?"✓ 選択中":"選ぶ")+'</small></button>').join("")+'</div><button type="button" class="primary" data-research-review '+(ids.length!==2?"disabled":"")+'>選んだ対策を確かめる</button><div class="research-result" role="status">'+(plan?'<strong>'+(plan.complementary?"二つの大切な観点に注目できたね！":"もう一つの観点も考えよう")+'</strong>'+plan.actions.map(x=>'<p><b>'+esc(x.label)+'：</b>'+esc(x.reason)+'</p>').join("")+(plan.missing.length?'<p>まだ考えていない観点：'+esc(plan.missing.map(x=>x.label).join("・"))+'</p>':'')+'<p class="muted">'+esc(plan.caveat)+'</p>':'<p>2つ選んでから、理由を確認しよう。</p>')+'</div></section>'+evidenceHTML+'<button type="button" class="secondary" data-research-reset>最初から考え直す</button><p class="muted">選択・回答はこの画面内だけ。発見数や保存済み記録は変わりません。</p></section>'+safe;
  wirePhotos(main);
  const focus=(key,id)=>main.querySelector('['+key+'="'+id+'"]')?.focus({preventScroll:true});
  main.querySelectorAll("[data-research-action]").forEach(b=>b.onclick=()=>{ids=toggleAction(c,ids,b.dataset.researchAction);reviewed=false;evidence="";draw();focus("data-research-action",b.dataset.researchAction);});
  main.querySelector("[data-research-review]").onclick=()=>{if(ids.length!==2)return;reviewed=true;evidence="";draw();main.querySelector("[data-research-review]")?.focus({preventScroll:true});};
  main.querySelectorAll("[data-research-evidence]").forEach(b=>b.onclick=()=>{evidence=b.dataset.researchEvidence;draw();focus("data-research-evidence",evidence);});
  main.querySelector("[data-research-reset]").onclick=()=>{ids=[];reviewed=false;evidence="";draw();main.querySelector("[data-research-action]")?.focus({preventScroll:true});};
 }
 draw();
}
