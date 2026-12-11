import {species} from "./data.mjs";
import {researchCaseForNetwork} from "./conservation-lab-model.mjs";
import {renderPhoto,renderCredit,wirePhotos,zoomButton} from "./media.mjs";
import {networkCases,networkCase,networkScenario,relationChoices,checkRelation} from "./ecosystem-network-model.mjs";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const button=(route,label,cls="secondary")=>'<button type="button" class="'+cls+'" data-page="'+esc(route)+'">'+esc(label)+'</button>';
const entry=c=>species.find(s=>s.id===c.entryId);
export function renderEcosystemNetwork(main,seed,heading){
 const c=networkCase(seed);
 const title=heading("つながり実験室","生き物と環境の関係を見比べ、変化が起きたらどうなるか考えよう。","network");
 if(!c){
  main.innerHTML=title+'<p class="notice">食べる関係・繁殖・すみかの違いを学ぶ7つのモデルです。実際の食物網のすべてを表すものではありません。</p><div class="eco-net-gallery">'+networkCases.map(row=>{const e=entry(row);return '<article class="panel eco-net-tile"><button type="button" class="eco-net-case" data-page="study/network/'+esc(row.id)+'">'+renderPhoto(e)+'<span><small>'+esc(row.habitat)+'</small><strong>'+esc(row.title)+'</strong><span>実験する →</span></span></button>'+renderCredit(e)+'</article>';}).join("")+'</div>';
  wirePhotos(main);return;
 }
 const e=entry(c),rel=relationChoices.find(x=>x.id===c.type),research=researchCaseForNetwork(c.id);
 let selected="",answer="";
 function draw(){
  const scenario=networkScenario(c,selected),feedback=checkRelation(c,answer);
  main.innerHTML=title+'<section class="panel eco-net-lab"><div class="inline-actions">'+button("study/network","← ほかのモデル")+button("study/sheet/lesson-"+c.id,"学習シート")+'</div><h2>'+esc(c.title)+'</h2><p>01　関係を見よう　<span class="eco-net-type">'+esc(rel.label)+'</span></p><div class="eco-net-flow"><div class="eco-net-inputs">'+c.resources.map(r=>'<article class="eco-net-edge '+(selected===r.id?"eco-net-reduced":"")+'"><button type="button" class="eco-net-resource" data-net-resource="'+esc(r.id)+'" aria-pressed="'+(selected===r.id)+'"><strong>'+esc(r.label)+'</strong><small>'+(selected===r.id?"少なくなると仮定中":"少なくなったら？")+'</small></button><div class="eco-net-arrow"><span>'+esc(rel.arrow)+'</span><span aria-hidden="true">↓</span></div></article>').join("")+'</div><figure class="eco-net-consumer">'+renderPhoto(e,{eager:true})+'<figcaption><strong>'+esc(c.nodes[c.nodes.length-1])+'</strong><small>写真：'+esc(e.name)+'（参考写真）</small></figcaption>'+renderCredit(e)+zoomButton(e)+'</figure></div><div class="eco-net-control"><h3>02　変化を考えよう</h3><p>上のカードを一つ選んで、少なくなると仮定しよう。</p><div class="eco-net-result" role="status" aria-live="polite">'+(scenario?'<strong>'+esc(scenario.label)+'が少なくなったら</strong><p>'+esc(scenario.effect)+'</p><p>ほかの関係は、この操作では変えていません。影響がないと決まったわけではありません。</p>':'<p>カードを選ぶと、この関係で考えられる変化が表示されます。</p>')+'</div><button type="button" class="secondary" data-net-reset>元のモデルに戻す</button><p class="muted">'+esc(scenario?.caveat||"実際の数を増減させる計算ではなく、関係を一つずつ考える模型です。")+'</p></div><section class="eco-net-quiz"><h3>03　これはどんな関係？</h3><div class="eco-net-answers" role="group" aria-label="関係の種類">'+relationChoices.map(r=>'<button type="button" class="choice" data-net-relation="'+r.id+'" aria-pressed="'+(answer===r.id)+'" '+(feedback?.correct?"aria-disabled=\"true\"":"")+'>'+esc(r.label)+(feedback?.correct&&answer===r.id?"（正解）":"")+'</button>').join("")+'</div><p class="eco-net-feedback" role="status" aria-live="polite">'+esc(feedback?.text||"")+'</p></section><div class="eco-net-evidence"><p>'+esc(c.explain)+'</p><a href="'+esc(c.source)+'" target="_blank" rel="noopener noreferrer">資料：環境省の種別解説</a><p>'+esc(c.challenge)+'</p><div class="inline-actions"><button type="button" class="secondary" data-open="'+esc(e.id)+'">詳しい図鑑へ</button>'+button("journal/"+e.id,"探究手帳に書く →","primary")+(research?button("explore/research/"+research.id,"保護研究員ラボへ"):"")+'</div></div></section>';
  wirePhotos(main);
  main.querySelectorAll("[data-net-resource]").forEach(b=>b.onclick=()=>{selected=b.dataset.netResource;draw();main.querySelector('[data-net-resource="'+selected+'"]')?.focus({preventScroll:true});});
  main.querySelector("[data-net-reset]").onclick=()=>{selected="";draw();main.querySelector("[data-net-reset]")?.focus({preventScroll:true});};
  main.querySelectorAll("[data-net-relation]").forEach(b=>b.onclick=()=>{if(checkRelation(c,answer)?.correct)return;answer=b.dataset.netRelation;draw();main.querySelector('[data-net-relation="'+answer+'"]')?.focus({preventScroll:true});});
 }
 draw();
}
