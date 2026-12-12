import {extinctEntries,recordTimeline,palaeoTimeline,recordDateLabel,evidenceAnswer} from "./extinct-data.mjs";
import {mediaReviewFor} from "./media-briefs.mjs";
import {worldRegions,eraFilters,evidenceKindLabels,worldEvidenceFor,worldRegionCounts,worldRecordSummary,worldMissions,worldMissionAnswer} from "./world-explorer.mjs";
import {worldLandMeta,worldLandPaths,worldMapMarkers,mapNumber} from "./world-map-model.mjs";
import {sizeLessons,sizeLesson,sizeAnswer} from "./size-lab.mjs";
import {anatomyLessons,anatomyLesson,anatomyAnswer} from "./anatomy-lab.mjs";
const root=document.querySelector("#content"),modes=[...document.querySelectorAll("[data-mode]")];
const state={mode:"gallery",id:extinctEntries[0].id,selected:new Set(extinctEntries.map(x=>x.id)),answers:new Map(),worldRegion:"all",worldEra:"all",worldMission:worldMissions[0].id,worldAnswers:new Map(),sizeId:sizeLessons[0].id,sizeAnswers:new Map(),anatomyId:anatomyLessons[0].id,anatomyViewed:new Map(),anatomyAnswers:new Map()};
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

function worldMap(){
 const markers=worldMapMarkers(state.worldEra);
 const grid=[-120,-60,0,60,120].map(lon=>'<line x1="'+(lon+180)*2+'" y1="0" x2="'+(lon+180)*2+'" y2="360"/>').join("")+[-60,-30,0,30,60].map(lat=>'<line x1="0" y1="'+(90-lat)*2+'" x2="720" y2="'+(90-lat)*2+'"/>').join("");
 return '<figure class="world-map"><figcaption><h3>世界地図から資料を選ぼう</h3><p>現在の陸地を参考にした地図です。番号は地域の資料入口で、生き物の位置・生息範囲ではありません。</p></figcaption><p id="world-map-help" class="muted">番号を押すと下の地域カード・資料一覧と連動します。小さい画面では地図を横に動かせます。地域カードからも同じ操作ができます。</p><div class="world-map-scroll" tabindex="0" role="region" aria-label="横に動かせる世界地図" aria-describedby="world-map-help"><div class="world-map-stage" role="group" aria-label="8つの地域の資料入口"><svg class="world-map-land" viewBox="0 0 720 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><g class="world-map-graticule">'+grid+'</g><g class="world-map-outlines">'+worldLandPaths.map(d=>'<path fill-rule="evenodd" d="'+e(d)+'"/>').join("")+'</g></svg>'+markers.map(m=>'<button type="button" class="world-map-marker" data-world-map="'+e(m.id)+'" data-count="'+m.count+'" aria-label="'+e(m.number+" "+m.label+"、資料 "+m.count+"分類群")+'" aria-pressed="'+(m.id===state.worldRegion)+'" style="left:'+m.xPercent+'%;top:'+m.yPercent+'%"><span class="map-index">'+m.number+'</span><small>'+m.count+'</small></button>').join("")+'</div></div><div class="world-map-legend"><span><b>番号</b> 地域カードと対応</span><span><b>小さい数字</b> 選んだ時代の登録分類群数</span><span><b>0</b> 登録資料なし（生息しなかった証明ではない）</span></div><p class="world-map-credit">Made with Natural Earth — <a href="'+e(worldLandMeta.source)+'" target="_blank" rel="noopener noreferrer">陸地データ 1:110m</a> ／ <a href="'+e(worldLandMeta.licenseUrl)+'" target="_blank" rel="noopener noreferrer">Public Domain</a>。現在の海岸線・簡略投影。過去の海面・地形・国境は再現していません。</p></figure>';
}
function worldExplorer(){
 const region=worldRegions.find(r=>r.id===state.worldRegion),rows=worldEvidenceFor(state.worldRegion,state.worldEra),counts=worldRegionCounts(state.worldEra);
 const distinct=new Set(rows.map(r=>r.entryId)).size;
 const btn=(attr,id,label,selected,subtitle="")=>'<button type="button" '+attr+'="'+e(id)+'" aria-pressed="'+selected+'"><strong>'+e(label)+'</strong>'+(subtitle?'<small>'+e(subtitle)+'</small>':"")+'</button>';
 const link=s=>'<a href="'+e(s.url)+'" target="_blank" rel="noopener noreferrer">'+e(s.institution)+'：'+e(s.title)+'</a>';
 const mission=worldMissions.find(m=>m.id===state.worldMission),choice=state.worldAnswers.get(mission.id),feedback=worldMissionAnswer(mission.id,choice);
 const results=rows.map(r=>'<article class="panel world-evidence"><span class="evidence-tag">'+e(evidenceKindLabels[r.kind])+'</span><h3>'+e(r.entry.name)+'</h3><p class="scientific">'+e(r.entry.scientific)+'</p><p><strong>'+e(r.label)+'</strong></p><p class="muted">'+e(r.limit)+'</p><p class="world-source">'+link(r.source)+'</p><details><summary>この分類群の年代記録を見る</summary><p class="muted">以下は分類群全体の記録一覧です。すべてがこの地域の記録という意味ではありません。</p>'+worldRecordSummary(r.entryId).map(x=>'<div class="record"><span class="year">'+e(x.date)+'</span><p>'+e(x.label)+'</p>'+link(x.source)+'</div>').join("")+'</details><button type="button" data-record-entry="'+e(r.entryId)+'">展示室で詳しく調べる</button></article>').join("");
 return '<section class="panel world-intro"><span class="eyebrow">PAST WORLD / EVIDENCE EXPLORER</span><h2>時代と地域を探検しよう</h2><p>資料に残された地域と時代を組み合わせ、どんな生き物の証拠があるか調べよう。</p><p class="notice">地域別の資料索引です。正確な分布地図・生存場所・同時代の分布を示すものではありません。標本収集場所や化石記録と、生きていた地域を区別します。</p><h3>1　どの時代の資料？</h3><div class="world-era" role="group" aria-label="資料の時代">'+eraFilters.map(x=>btn("data-world-era",x.id,x.label,x.id===state.worldEra)).join("")+'</div><h3>2　どの地域を調べる？</h3>'+worldMap()+'<div class="world-regions" role="group" aria-label="広域の資料索引">'+btn("data-world-region","all","全地域",state.worldRegion==="all","すべての資料")+
 counts.map(x=>btn("data-world-region",x.id,mapNumber(x.id)+"　"+x.label,x.id===state.worldRegion,x.count+"分類群 · "+x.subtitle)).join("")+'</div><p class="muted">同じ分類群が複数地域に現れるため、地域ごとの数を足しても図鑑の総数にはなりません。</p></section><section class="world-results"><h2>3　資料から見つけよう</h2><p role="status" aria-live="polite" class="world-count">'+e(region?.label||"全地域")+' ／ '+distinct+'分類群・'+rows.length+'件の地域資料</p><div class="world-evidence-grid">'+(results||'<p class="panel">この条件の登録資料はまだありません。実際に生息しなかったことを意味しません。</p>')+'</div></section><section class="panel world-mission"><span class="eyebrow">RESEARCH MISSION</span><h2>4　証拠を読み解くミッション</h2><p>地域と年代、標本と生存記録を取り違えないように考えよう。</p><div class="world-era" role="group" aria-label="探検ミッション">'+worldMissions.map((m,i)=>btn("data-world-mission",m.id,"MISSION "+(i+1),m.id===mission.id,entry(m.entryId).name)).join("")+'</div><h3>'+e(mission.prompt)+'</h3><div class="choices" role="group" aria-label="ミッションの答え">'+mission.choices.map((x,i)=>btn("data-world-answer",String(i),x,i===choice)).join("")+'</div><div class="feedback" role="status">'+(feedback?'<strong>'+(feedback.correct?"証拠の読み方が合っています。":"もう一度考えてみよう。")+'</strong><p>'+e(feedback.explanation)+'</p>'+link(feedback.source):"自分の考えを選んでみよう。")+'</div><button type="button" data-world-investigate>関連する地域資料を調べる</button><p class="muted">この探検の回答はページ内だけで保持し、既存の発見数・学習記録には加算しません。</p><div class="world-conservation"><h3>5　今のいのちを守るために</h3><p>昔の記録だけで現在の生き物の状況を決めず、現在の資料で確かめよう。生き物を捕獲・採取せず、すみかを守るための方法を考えよう。</p><a class="button" href="../../index.html#protect">現生種の保全展示へ</a></div></section>';
}

function sizeLab(){
 const lesson=sizeLesson(state.sizeId),choice=state.sizeAnswers.get(lesson.id),feedback=sizeAnswer(lesson.id,choice);
 const buttons=sizeLessons.map(l=>'<button type="button" data-size-lesson="'+e(l.id)+'" aria-pressed="'+(l.id===lesson.id)+'">'+e(l.title)+'</button>').join("");
 const axis='<div class="size-axis" aria-hidden="true">'+lesson.ticks.map((t,i)=>'<span style="left:'+(i*25)+'%">'+e(t.label)+'</span>').join("")+'</div>';
 const rows=lesson.rows.map(r=>{
  const marker=r.range?'<span class="size-range '+e(r.kind)+'" style="left:'+r.start+'%;width:'+(r.end-r.start)+'%"></span>':'<span class="size-point '+e(r.kind)+'" style="left:'+r.start+'%"></span>';
  const grid='<div class="size-grid" aria-hidden="true">'+lesson.ticks.map((t,i)=>'<i style="left:'+(i*25)+'%"></i>').join("")+'</div>';
  return '<article class="size-row"><div class="size-label"><div><strong>'+e(r.taxon.name)+'</strong><p class="scientific">'+e(r.taxon.scientific)+'</p></div><span class="evidence-tag">'+(r.taxon.status==="extinct-exhibit"?"絶滅展示":"現生比較")+'</span></div><div class="size-number"><strong>'+e(r.label)+'</strong><span>'+e(r.kindLabel)+'</span></div><div class="size-track" role="img" aria-label="'+e(r.taxon.name+"："+r.label+"、"+r.kindLabel)+'">'+grid+marker+'</div><p class="size-original">'+e(r.original)+'</p><p class="muted">'+e(r.scope)+'</p><a class="size-source" href="'+e(r.source.url)+'" target="_blank" rel="noopener noreferrer">'+e(r.source.institution)+'：'+e(r.source.title)+'</a></article>';
 }).join("");
 return '<section class="panel size-intro"><span class="eyebrow">SIZE &amp; EVIDENCE LAB</span><h2>大きさを資料で比べよう</h2><p>絶滅動物の推定値と、現生動物の資料を同じ測定項目・同じ目盛りで見比べよう。</p><p class="notice">資料の記載範囲・研究の推定平均・個体記録は異なる種類の数値です。実寸の動物画像ではなく数値の図です。</p><div class="size-lessons" role="group" aria-label="比較テーマ">'+buttons+'</div></section><section class="panel size-chart"><h2>'+e(lesson.title)+'</h2><p>'+e(lesson.metricInfo.definition)+'</p><p class="size-unit">共通の目盛り（'+e(lesson.metricInfo.unit)+'）</p>'+axis+'<div class="size-rows">'+rows+'</div><div class="size-legend"><span><b class="legend-range estimate"></b> 推定範囲</span><span><b class="legend-range"></b> 資料記載範囲</span><span><b class="legend-point mean"></b> 推定平均</span><span><b class="legend-point"></b> 個体記録</span></div><p class="muted">帯は資料の下端から上端まで、点は平均または個体記録を表す。帯は0からの棒ではありません。選択テーマごとに目盛りを切り替えます。</p></section><section class="panel size-mission"><span class="eyebrow">MEASUREMENT MISSION</span><h2>この数字から何が言える？</h2><p>'+e(lesson.question)+'</p><div class="choices" role="group" aria-label="数値の読み方">'+lesson.choices.map((c,i)=>'<button type="button" data-size-answer="'+i+'" aria-pressed="'+(i===choice)+'">'+e(c)+'</button>').join("")+'</div><div class="feedback" role="status">'+(feedback?'<strong>'+(feedback.correct?"資料の読み方が合っています。":"もう一度考えてみよう。")+'</strong><p>'+e(feedback.explanation)+'</p>':"数字の種類に注目して答えを選ぼう。")+'</div><p class="muted">体の大きさが似ていても、近縁・同じ生活・同じ能力を意味しない。回答はページ内だけに保持します。</p><button type="button" data-size-extinct="'+e(lesson.rows.find(r=>r.taxon.status==="extinct-exhibit").taxon.id)+'">絶滅動物の展示資料に戻る</button></section>';
}
function anatomyLab(){
 const l=anatomyLesson(state.anatomyId),viewed=state.anatomyViewed.get(l.id)||new Set(),choice=state.anatomyAnswers.get(l.id),feedback=anatomyAnswer(l.id,choice);
 const source=r=>'<a href="'+e(r.url)+'" target="_blank" rel="noopener noreferrer">'+e(r.institution)+'：'+e(r.title)+'</a>';
 const buttons=anatomyLessons.map(t=>'<button type="button" data-anatomy-lesson="'+e(t.id)+'" aria-pressed="'+(t.id===l.id)+'"><strong>'+e(t.title)+'</strong><small>'+e(t.theme)+'</small></button>').join("");
 const cards=l.parts.map((p,i)=>'<article class="anatomy-part"><div class="anatomy-heading"><div><span class="eyebrow">PART '+(i+1)+'</span><h3>'+e(p.label)+'</h3></div><span class="evidence-tag">'+e(p.kindLabel)+'</span></div><div class="anatomy-pair"><div><span class="eyebrow">絶滅展示</span><strong>'+e(l.extinct.name)+'</strong><p>'+e(p.left)+'</p></div><div><span class="eyebrow">現生比較</span><strong>'+e(l.living.name)+'</strong><p>'+e(p.right)+'</p></div></div><div class="anatomy-evidence"><h4>資料から考えられること</h4><p>'+e(p.takeaway)+'</p><h4>資料の限界</h4><p>'+e(p.limit)+'</p><ul class="sources">'+p.references.map(r=>'<li>'+source(r)+'</li>').join("")+'</ul></div><button type="button" data-anatomy-part="'+e(p.id)+'" aria-pressed="'+viewed.has(p.id)+'">'+(viewed.has(p.id)?"✓ 読んだ（取り消す）":"資料を読んだ")+'</button></article>').join("");
 return '<section class="panel anatomy-intro"><span class="eyebrow">BODY &amp; EVOLUTION LAB</span><h2>体の構造と進化を比べよう</h2><p>絶滅した生き物と現在の生き物について、資料のどんな証拠から考えられるか調べよう。</p><p class="notice">標本・研究・図鑑の資料を読んで比べる試作です。標本画像や復元画は未採用。実物を観察したという記録にはならず、系統や暮らしを見た目だけで断定しません。</p><div class="anatomy-lessons" role="group" aria-label="体の比較テーマ">'+buttons+'</div></section><section class="panel anatomy-study"><h2>'+e(l.title)+'</h2><p>'+e(l.theme)+'</p><p class="anatomy-progress" role="status">資料を読んだ項目 '+viewed.size+' / '+l.parts.length+'</p><p class="muted">チェックは自分で読んだ項目の目印です。正答数・実物の発見数ではありません。</p><div class="anatomy-parts">'+cards+'</div></section><section class="panel anatomy-mission"><span class="eyebrow">EVOLUTION MISSION</span><h2>どんな証拠が必要？</h2><p>'+e(l.question.prompt)+'</p><div class="choices" role="group" aria-label="証拠の答え">'+l.question.choices.map((c,i)=>'<button type="button" data-anatomy-answer="'+i+'" aria-pressed="'+(choice===i)+'">'+e(c)+'</button>').join("")+'</div><div class="feedback" role="status">'+(feedback?'<strong>'+(feedback.correct?"資料の読み方が合っています。":"もう一度考えてみよう。")+'</strong><p>'+e(feedback.explanation)+'</p><ul class="sources">'+feedback.references.map(r=>'<li>'+source(r)+'</li>').join("")+'</ul>':"自分の考えを選んでみよう。")+'</div><button type="button" data-anatomy-extinct="'+e(l.extinctId)+'">絶滅動物の展示資料へ</button>'+(l.sizeId?'<button type="button" data-anatomy-size="'+e(l.sizeId)+'">大きさ比較研究室へ</button>':"")+'<p class="muted">チェックと回答はこのページ内だけで保持します。既存の学習記録には加算しません。</p></section>';
}
let mapScrollLeft=0;
function render(focus=false){
 const previous=root.querySelector(".world-map-scroll");
 if(previous)mapScrollLeft=previous.scrollLeft;
 modes.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===state.mode)));
 root.innerHTML=state.mode==="gallery"?gallery():state.mode==="timeline"?timeline():state.mode==="world"?worldExplorer():state.mode==="size"?sizeLab():state.mode==="anatomy"?anatomyLab():quiz();
 const next=root.querySelector(".world-map-scroll");if(next)next.scrollLeft=mapScrollLeft;
 if(focus)root.focus({preventScroll:true});
}
function revealWorldMarker(regionId){
 const scroller=root.querySelector(".world-map-scroll"),marker=[...root.querySelectorAll("[data-world-map]")].find(b=>b.dataset.worldMap===regionId);
 if(!scroller||!marker)return;
 const frame=scroller.getBoundingClientRect(),box=marker.getBoundingClientRect();
 if(box.left<frame.left||box.right>frame.right)scroller.scrollLeft+=box.left-frame.left-(frame.width-box.width)/2;
}
modes.forEach(b=>b.addEventListener("click",()=>{state.mode=b.dataset.mode;render(true);}));
root.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b||!root.contains(b))return;const {entry:id,filter,recordEntry,answer}=b.dataset;
 const {worldEra,worldRegion,worldMission,worldAnswer,worldMap:mapRegion,sizeLesson:lessonId,sizeAnswer:answerId,sizeExtinct,anatomyLesson:anatomyId,anatomyPart,anatomyAnswer:anatomyChoice,anatomyExtinct,anatomySize}=b.dataset;
 const focusWorld=(attr,value)=>{render();[...root.querySelectorAll("["+attr+"]")].find(x=>x.getAttribute(attr)===value)?.focus({preventScroll:true});};
 if(anatomyId&&anatomyLesson(anatomyId)){state.anatomyId=anatomyId;focusWorld("data-anatomy-lesson",anatomyId);return;}
 if(anatomyPart&&anatomyLesson(state.anatomyId).parts.some(p=>p.id===anatomyPart)){
  const viewed=state.anatomyViewed.get(state.anatomyId)||new Set();
  if(viewed.has(anatomyPart))viewed.delete(anatomyPart);else viewed.add(anatomyPart);
  state.anatomyViewed.set(state.anatomyId,viewed);focusWorld("data-anatomy-part",anatomyPart);return;
 }
 if(anatomyChoice!==undefined){const n=Number(anatomyChoice);if(anatomyAnswer(state.anatomyId,n)){state.anatomyAnswers.set(state.anatomyId,n);focusWorld("data-anatomy-answer",anatomyChoice);}return;}
 if(anatomyExtinct&&entry(anatomyExtinct)){state.id=anatomyExtinct;state.mode="gallery";render(true);return;}
 if(anatomySize&&sizeLesson(anatomySize)){state.sizeId=anatomySize;state.mode="size";render(true);return;}
 if(lessonId&&sizeLesson(lessonId)){state.sizeId=lessonId;focusWorld("data-size-lesson",lessonId);return;}
 if(answerId!==undefined){const n=Number(answerId);if(sizeAnswer(state.sizeId,n)){state.sizeAnswers.set(state.sizeId,n);focusWorld("data-size-answer",answerId);}return;}
 if(sizeExtinct&&entry(sizeExtinct)){state.id=sizeExtinct;state.mode="gallery";render(true);return;}
 if(worldEra&&eraFilters.some(x=>x.id===worldEra)){state.worldEra=worldEra;focusWorld("data-world-era",worldEra);return;}
 if(mapRegion&&worldRegions.some(x=>x.id===mapRegion)){state.worldRegion=mapRegion;focusWorld("data-world-map",mapRegion);revealWorldMarker(mapRegion);return;}
 if(worldRegion&&(worldRegion==="all"||worldRegions.some(x=>x.id===worldRegion))){state.worldRegion=worldRegion;focusWorld("data-world-region",worldRegion);revealWorldMarker(worldRegion);return;}
 if(worldMission&&worldMissions.some(x=>x.id===worldMission)){state.worldMission=worldMission;focusWorld("data-world-mission",worldMission);return;}
 if(worldAnswer!==undefined){const n=Number(worldAnswer);if(worldMissionAnswer(state.worldMission,n)){state.worldAnswers.set(state.worldMission,n);focusWorld("data-world-answer",worldAnswer);}return;}
 if(b.hasAttribute("data-world-investigate")){const m=worldMissions.find(x=>x.id===state.worldMission);state.worldRegion=m.regionId;state.worldEra=entry(m.entryId).period;render();revealWorldMarker(state.worldRegion);const count=root.querySelector(".world-count");count.tabIndex=-1;count.focus();return;}

 if(id&&entry(id)){state.id=id;render();root.querySelector('[data-entry="'+id+'"]')?.focus({preventScroll:true});return;}
 if(filter&&entry(filter)){if(state.selected.has(filter))state.selected.delete(filter);else state.selected.add(filter);render();root.querySelector('[data-filter="'+filter+'"]')?.focus({preventScroll:true});return;}
 if(recordEntry&&entry(recordEntry)){state.id=recordEntry;state.mode="gallery";render(true);return;}
 if(answer!==undefined){const n=Number(answer);if(evidenceAnswer(state.id,n)){state.answers.set(state.id,n);render();root.querySelector('[data-answer="'+n+'"]')?.focus({preventScroll:true});}return;}
 if(b.hasAttribute("data-open-quiz")){state.mode="quiz";render(true);}
 if(b.hasAttribute("data-open-entry")){state.mode="gallery";render(true);}
});
render();
