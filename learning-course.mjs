import {species} from "./data.mjs";
import {hasPhoto,renderPhoto,renderCredit,zoomButton,wirePhotos} from "./media.mjs";
import {grades} from "./home-guide.mjs";
import {courses,courseFor,readCourseState,writeCourseState,courseProgress,checkCourseAnswer,recordCourseAnswer,resetCourse} from "./course-model.mjs";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const link=(u,t)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>';
const btn=(route,label,cls="secondary")=>'<button type="button" class="'+cls+'" data-page="'+esc(route)+'">'+esc(label)+'</button>';
let volatileState=null;
export function currentCourseState(storage){return volatileState||readCourseState(storage);}
function save(storage,state){
  if(writeCourseState(storage,state)){volatileState=null;return true;}
  volatileState=state;return false;
}
function meter(p){return '<div class="course-progress"><strong>確かめたステップ '+p.done+' / '+p.total+'</strong><progress value="'+p.done+'" max="'+p.total+'" aria-label="確かめたステップ数"></progress></div>';}
function evidence(e,low){
 const photo=hasPhoto(e);
 return '<article class="course-evidence"><div class="course-evidence-text"><h3>'+esc(e.name)+'</h3><p>'+esc(e.easy)+'</p>'+(low?'':'<p>'+esc(e.description)+'</p><p><strong>課題：</strong>'+esc(e.threat)+'</p><p><strong>保全：</strong>'+esc(e.protection)+'</p>')+'<p class="course-source">'+link(e.source,"種別資料")+(e.assessmentSource&&e.assessmentSource!==e.source?' ・ '+link(e.assessmentSource,"評価資料"):'')+'（'+esc(e.year)+'年評価）</p></div>'+(photo?'<div class="course-evidence-picture">'+renderPhoto(e,{eager:true})+renderCredit(e)+zoomButton(e)+'</div>':'<p class="muted">写真は準備中。出典の資料で確かめよう。</p>')+'</article>';
}
function overview(main,storage){
 const state=currentCourseState(storage);
 main.innerHTML='<section class="course-head"><span class="museum-overline">LEARNING TRAILS</span><h1>いのちの学習コース</h1><p>学年は目安。好きなコースを選び、3つの発見を確かめよう。</p>'+btn("map","ホームへ戻る")+'</section><div class="course-catalog">'+grades.map(g=>{const c=courses[g.id],p=courseProgress(state,g.id);return '<article class="course-catalog-card"><button class="course-catalog-button" type="button" data-page="course/'+esc(g.id)+'"><span class="course-grade-label">'+esc(g.label)+'</span><strong>'+esc(c.title)+'</strong><span>'+esc(c.goal)+'</span><span>'+p.done+'/'+p.total+' ステップ確認済み · '+(p.done?"つづきから":"始める")+' →</span></button></article>';}).join("")+'</div><p class="muted">名前・学校名は不要。コースの確認記録はこの端末だけに保存されます。</p>';
}
export function renderCourse(main,grade,stepId,storage){
 const c=courseFor(grade),g=grades.find(x=>x.id===grade);
 if(!c||!g){overview(main,storage);return;}
 let state=currentCourseState(storage);
 const route="course/"+grade,selected=c.steps.find(s=>s.id===stepId)||c.steps.find(s=>s.id===courseProgress(state,grade).next);
 const stepRoute=route+"/"+selected.id,index=c.steps.indexOf(selected),low=grade==="pre"||grade==="1";
 function draw(feedback=null){
   const p=courseProgress(state,grade),done=new Set(state.completed[grade]||[]),next=c.steps[index+1];
   const sources=[selected.entryId,...selected.related].map(sid=>species.find(e=>e.id===sid)).filter(Boolean);
   main.innerHTML='<section class="course-head"><span class="museum-overline">LEARNING TRAIL / '+esc(g.label)+'</span><h1>'+esc(c.title)+'</h1><p>'+esc(c.goal)+'</p>'+meter(p)+'<div class="inline-actions">'+btn("map","ホームへ戻る")+btn("course","別のコースを選ぶ")+'</div>'+(p.complete?'<div class="course-finish" role="status"><strong>3つの発見を確かめたね！</strong><p>学んだことを誰かに説明したり、研究ノートに残したりしよう。</p>'+btn("notes","研究ノートを見る")+btn("journal/"+selected.entryId,"探究手帳にまとめる")+'</div>':'')+(volatileState?'<p class="course-storage-alert" role="status">端末に保存できなかったため、このページを開いている間だけ記録します。</p>':'')+'</section><section class="panel course-trail" aria-label="ステップを選ぶ"><div class="course-step-grid">'+c.steps.map((s,i)=>'<button class="course-step" type="button" data-page="'+esc(route+"/"+s.id)+'" '+(s.id===selected.id?'aria-current="step"':'')+'><span>STEP '+(i+1)+'</span><strong>'+esc(s.title)+'</strong><small>'+(done.has(s.id)?"✓ 確認済み":"未確認")+'</small></button>').join("")+'</div><p class="muted">どのステップからでも学べます。画面を開いただけでは確認済みになりません。</p></section><section class="panel course-lesson"><div class="course-lesson-head"><span class="museum-overline">STEP '+(index+1)+' / '+c.steps.length+'</span><h2>'+esc(selected.title)+'</h2><p>'+esc(selected.task)+'</p></div><div class="course-evidence-grid">'+sources.map(e=>evidence(e,low)).join("")+'</div><button type="button" class="secondary course-deeper" data-page="'+esc(selected.route)+'" data-course-return="'+esc(stepRoute)+'">'+esc(selected.action)+' →</button><section class="course-question"><h2>'+(low?"わかったかな？":"資料から確かめよう")+'</h2><p>'+esc(selected.question)+'</p><div class="course-answers">'+selected.choices.map((x,i)=>'<button type="button" class="course-answer'+(feedback?.choice===i?(feedback.correct?" is-correct":" is-wrong"):"")+'" data-course-answer="'+i+'" aria-pressed="'+(feedback?.choice===i)+'">'+esc(x)+(feedback?.choice===i?(feedback.correct?"（正解）":"（もう一度）"):"")+'</button>').join("")+'</div><div class="course-feedback" role="status" tabindex="-1">'+(feedback?'<strong>'+(feedback.correct?"正解！":"資料を見直そう")+'</strong><p>'+esc(feedback.correct?feedback.explanation:selected.task)+'</p>'+(feedback.correct?'<p>'+ (feedback.saved?"このステップの確認記録を保存したよ。":"正解したよ。記録は今回の画面内だけです。")+'</p>':''):'')+'</div></section><div class="course-next">'+(next?btn(route+"/"+next.id,"次のステップへ →","primary"):btn("notes","研究ノートを開く","primary"))+btn(route,"コースのつづきへ")+btn("journal/"+selected.entryId,"気づきを探究手帳に書く")+'</div><p class="muted">野生の生き物は採取・捕獲・移動しない。写真だけで種や安全性を判断しない。</p></section><details class="course-reset"><summary>このコースの記録管理</summary><p>このコースの確認済みステップのみ消去します。既存の発見カード・研究ノート・他のコースは変更しません。</p><button type="button" class="secondary" data-course-reset>このコースの確認記録を消す</button></details>';
   wirePhotos(main);
   main.querySelectorAll("[data-course-answer]").forEach(b=>b.addEventListener("click",()=>{
      const choice=Number(b.dataset.courseAnswer),result=checkCourseAnswer(grade,selected.id,choice);
      if(!result)return;
      let saved=false;
      if(result.correct){state=recordCourseAnswer(state,grade,selected.id,choice);saved=save(storage,state);}
      draw({...result,choice,saved});main.querySelector(".course-feedback")?.focus({preventScroll:true});
   }));
   main.querySelector("[data-course-reset]").addEventListener("click",()=>{
     if(!window.confirm("このコースの確認済みステップを消去しますか？"))return;
     state=resetCourse(state,grade);save(storage,state);draw();main.querySelector(".course-head")?.scrollIntoView({block:"start"});
   });
 }
 draw();
}
