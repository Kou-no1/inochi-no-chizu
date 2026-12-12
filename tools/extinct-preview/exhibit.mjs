import {extinctEntries,recordTimeline,palaeoTimeline,recordDateLabel,evidenceAnswer} from "./extinct-data.mjs";
import {mediaReviewFor} from "./media-briefs.mjs";
const root=document.querySelector("#content"),modes=[...document.querySelectorAll("[data-mode]")];
const state={mode:"gallery",id:extinctEntries[0].id,selected:new Set(extinctEntries.map(x=>x.id)),answers:new Map()};
const escape=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const e=escape,entry=id=>extinctEntries.find(x=>x.id===id);
const sourceLink=(row,id)=>{const s=row.sources.find(x=>x.id===id);return s?'<a href="'+e(s.url)+'" target="_blank" rel="noopener noreferrer">'+e(s.institution)+'</a>':"";};
const evidenceLabels={specimen:"標本","historical-art":"当時の絵・記述","historical-photo":"記録写真",fossil:"化石","preserved-tissue":"保存された組織",reconstruction:"復元模型・推定"};
const periodLabel=x=>x.period==="historical"?"歴史時代の記録":"化石・古い組織から調べる記録";
function chooser(){return '<div class="cards" role="group" aria-label="調べる生き物">'+extinctEntries.map(x=>'<button type="button" data-entry="'+e(x.id)+'" aria-pressed="'+(x.id===state.id)+'"><strong>'+e(x.name)+'</strong><span class="scientific">'+e(x.scientific)+'</span><small>'+e(x.region)+'</small></button>').join("")+'</div>';}
function reviewPanel(x){
 const m=mediaReviewFor(x.id);
 return '<section class="panel media-review"><h3>画像と資料を区別しよう</h3><p class="evidence-tag">'+e(m.status)+'</p><p>参考資料：'+e(m.subject)+'</p><a href="'+e(m.source.url)+'" target="_blank" rel="noopener noreferrer">'+e(m.source.institution)+' の資料を確認する</a><p>復元画は実物の写真ではありません。制作前に確かめること：</p><p class="muted">'+e(m.uncertainty)+'</p></section>';
}
function gallery(){
 const x=entry(state.id);
 return '<h2>'+extinctEntries.length+'つの生き物を調べる</h2>'+chooser()+'<article class="panel"><p class="eyebrow">資料で調べる / '+e(periodLabel(x))+'</p><h2>'+e(x.name)+'</h2><p class="scientific">'+e(x.scientific)+' ／ '+(x.rank==="subspecies"?"亜種として掲載（分類説あり）":"種")+'</p><p>'+e(x.summary)+'</p><p class="muted">'+e(x.region)+'。博物館資料で絶滅と説明される分類群。評価機関の原典は独立確認待ち。</p><h3>残された証拠</h3><div class="evidence">'+x.evidence.map(r=>'<div class="record"><span class="evidence-tag">'+e(evidenceLabels[r.kind])+'</span><p>'+e(r.text)+'</p>'+sourceLink(x,r.source)+'</div>').join("")+'</div><h3>記録と年代</h3>'+x.records.map(r=>'<div class="record"><span class="year">'+e(recordDateLabel(r))+'</span><p>'+e(r.label)+'</p>'+sourceLink(x,r.source)+'</div>').join("")+'<h3>絶滅に関係したこと</h3>'+x.factors.map(r=>'<div class="record"><span class="evidence-tag">'+e(r.certainty)+'</span><p>'+e(r.text)+'</p>'+sourceLink(x,r.source)+'</div>').join("")+'<p class="notice">'+e(x.uncertainty)+'</p>'+reviewPanel(x)+'<button type="button" data-open-quiz>この生き物の証拠クイズへ</button><details><summary>資料をすべて見る</summary><ul class="sources">'+x.sources.map(s=>'<li><a href="'+e(s.url)+'" target="_blank" rel="noopener noreferrer">'+e(s.institution)+'：'+e(s.title)+'</a></li>').join("")+'</ul></details></article>';
}
function timeline(){
 const historical=recordTimeline([...state.selected]),palaeo=palaeoTimeline([...state.selected]);
 const section=(title,desc,rows)=>'<section class="panel"><h3>'+e(title)+'</h3><p class="muted">'+e(desc)+'</p><div class="timeline">'+(rows.length?rows.map(r=>'<div class="record"><span class="year">'+e(recordDateLabel(r))+'</span><strong>'+e(r.name)+'</strong><p>'+e(r.label)+'</p>'+sourceLink(entry(r.entryId),r.source)+'<button type="button" data-record-entry="'+e(r.entryId)+'">この生き物を調べる</button></div>').join(""):'<p>この区分の生き物を選ぼう。</p>')+'</div></section>';
 return '<section class="panel"><h2>残された記録の年表</h2><p>記録の種類と年代の表し方を区別して考えよう。絶滅年のランキングではありません。</p><div class="timeline-filter" role="group" aria-label="年表に表示する生き物">'+extinctEntries.map(x=>'<button type="button" data-filter="'+e(x.id)+'" aria-pressed="'+state.selected.has(x.id)+'">'+e(x.name)+'</button>').join("")+'</div></section>'+section("歴史時代の記録","暦年の記録。目撃・捕獲・標本収集・評価は別の出来事。",historical)+section("化石・古い組織の年代","資料の概略の「年前」。暦年に変換せず、地域集団の記録と試料の年代を分ける。",palaeo);
}
function quiz(){const x=entry(state.id),answer=state.answers.get(x.id),feedback=answer===undefined?null:evidenceAnswer(x.id,answer);return '<h2>証拠のミッション</h2>'+chooser()+'<section class="panel question"><h3>'+e(x.name)+'の記録を考えよう</h3><p>'+e(x.question.prompt)+'</p><div class="choices" role="group" aria-label="答えを選ぶ">'+x.question.choices.map((c,i)=>'<button type="button" data-answer="'+i+'" aria-pressed="'+(i===answer)+'">'+e(c)+'</button>').join("")+'</div><div class="feedback" role="status" aria-live="polite">'+(feedback?'<strong>'+(feedback.correct?"資料の読み方が合っています。":"もう一度考えてみよう。")+'</strong><p>'+e(feedback.explanation)+'</p>'+sourceLink(x,x.question.source):"選んだ理由も考えてみよう。")+'</div><button type="button" data-open-entry>記録に戻って確かめる</button><p class="muted">このクイズは資料の読み方を確認するものです。学習記録への加算はありません。</p></section>';}
function render(focus=false){modes.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===state.mode)));root.innerHTML=state.mode==="gallery"?gallery():state.mode==="timeline"?timeline():quiz();if(focus)root.focus({preventScroll:true});}
modes.forEach(b=>b.addEventListener("click",()=>{state.mode=b.dataset.mode;render(true);}));
root.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b||!root.contains(b))return;const {entry:id,filter,recordEntry,answer}=b.dataset;
 if(id&&entry(id)){state.id=id;render();root.querySelector('[data-entry="'+id+'"]')?.focus({preventScroll:true});return;}
 if(filter&&entry(filter)){if(state.selected.has(filter))state.selected.delete(filter);else state.selected.add(filter);render();root.querySelector('[data-filter="'+filter+'"]')?.focus({preventScroll:true});return;}
 if(recordEntry&&entry(recordEntry)){state.id=recordEntry;state.mode="gallery";render(true);return;}
 if(answer!==undefined){const n=Number(answer);if(evidenceAnswer(state.id,n)){state.answers.set(state.id,n);render();root.querySelector('[data-answer="'+n+'"]')?.focus({preventScroll:true});}return;}
 if(b.hasAttribute("data-open-quiz")){state.mode="quiz";render(true);}
 if(b.hasAttribute("data-open-entry")){state.mode="gallery";render(true);}
});
render();
