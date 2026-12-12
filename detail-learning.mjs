import {hasPhoto} from "./media.mjs";
import {observationQuestions} from "./observation-data.mjs";
import {compareButton} from "./compare.mjs";

const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const prompts={
 "哺乳類":"耳・脚・体毛など、写真で見える部分の形を見つけよう。",
 "鳥類":"くちばし・脚・羽の形や模様を見つけよう。",
 "爬虫類":"体の表面・頭・脚など、写真で見える部分を観察しよう。",
 "両生類":"皮膚の模様・目・脚など、写真で見える部分を観察しよう。",
 "魚類":"体の形・ひれ・模様など、写真で見える特徴を見つけよう。",
 "昆虫":"頭・胸・腹や脚など、写真で見える部分を探そう。",
 "貝類":"殻など、写真で見える形や模様を観察しよう。",
 "植物":"葉・茎・花など、写真で見える部分の形を見つけよう。",
 "菌類":"写真で見える形や表面のようすを観察しよう。"
};
export function detailQuestion(entry,photo=hasPhoto(entry),questions=observationQuestions){
 if(!entry?.id||entry.kind)return null;
 const candidates=questions.filter(q=>q.entryId===entry.id&&["観察","暮らし"].includes(q.type)&&(photo||q.type!=="観察"));
 return candidates.find(q=>q.type==="観察")||candidates[0]||null;
}
export function detailPrompt(entry,photo=hasPhoto(entry)){
 return photo?(prompts[entry.group]||"写真で見える形や模様、体の部分を見つけよう。"):"写真は準備中。図鑑の説明から、体の特徴やすみかを調べよう。";
}
export function detailAnswer(q,index){
 if(!q||!Number.isInteger(index)||index<0||index>=q.choices.length)return null;
 return index===q.correct?{correct:true,text:"正解！ "+q.explanation}:{correct:false,text:"もう一度考えてみよう。ヒントと写真・資料を見直してね。"};
}
function sourceLink(entry,q){
 const raw=q?.source||entry.source;
 try{const u=new URL(raw);if(u.protocol!=="https:"||u.username||u.password)return "";return '<a class="detail-learning-source" href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">根拠の資料を開く</a>';}catch{return "";}
}
export function renderDetailLearning(entry){
 const photo=hasPhoto(entry),q=detailQuestion(entry,photo),id=esc(entry.id);
 const quiz=q?'<div class="detail-learning-quiz" data-detail-question="'+esc(q.id)+'"><p class="detail-question-kind">'+esc(q.type==="観察"?"写真・資料で考える":"資料で考える")+'</p><h3>'+esc(q.prompt)+'</h3><details class="detail-learning-hint"><summary>ヒントを見る</summary><p>'+esc(q.hint)+'</p></details><div class="detail-learning-answers" role="group" aria-label="答えを選ぶ">'+q.choices.map((label,i)=>'<button type="button" data-detail-answer="'+i+'" aria-pressed="false">'+esc(label)+'</button>').join("")+'</div><p class="detail-learning-feedback" role="status" aria-live="polite"></p></div>':'<div class="detail-no-question"><h3>資料で確かめよう</h3><p>どこにすむ？　どんな特徴がある？　下の図鑑の説明を読んで、気になったことを一つ見つけよう。</p></div>';
 return '<section id="detail-learning" class="panel detail-learning" tabindex="-1" aria-labelledby="detail-learning-title"><header><span class="museum-overline">OBSERVE / THINK / RECORD</span><h2 id="detail-learning-title">この生き物をもっと知ろう</h2><p>写真で見えること、資料に書かれていること、自分の考えを分けよう。</p></header><div class="detail-learning-steps"><article class="detail-learning-step"><span class="detail-step-number">01</span><h3>'+esc(photo?"写真を観察する":"説明を読む")+'</h3><p>'+esc(detailPrompt(entry,photo))+'</p><p class="muted">'+esc(photo?"写真は参考資料です。上の写真を拡大して、見える部分だけを観察しよう。読めないときは資料から学ぼう。":"写真がなくても、資料から学習を進められます。")+'</p></article><article class="detail-learning-step detail-learning-evidence"><span class="detail-step-number">02</span><h3>根拠を確かめる</h3>'+sourceLink(entry,q)+quiz+'</article><article class="detail-learning-step"><span class="detail-step-number">03</span><h3>くらべて、考えを残す</h3><p>気づいたことから、次の活動を選ぼう。すべて無料の学習機能です。</p><div class="detail-learning-actions">'+compareButton(entry.id)+'<button class="primary" type="button" data-page="journal/'+id+'">探究手帳に書く →</button><button class="secondary" type="button" data-page="study/sheet/'+id+'">調べ学習シートを作る</button></div><p class="muted">クイズの回答はこの画面だけ。発見登録や記録保存は自分で行います。</p></article></div></section>';
}
export function wireDetailLearning(root,entry){
 const panel=root.querySelector(".detail-learning-quiz"),q=detailQuestion(entry);
 if(!panel||!q)return;
 const feedback=panel.querySelector(".detail-learning-feedback"),buttons=[...panel.querySelectorAll("[data-detail-answer]")];
 let done=false;
 for(const b of buttons)b.addEventListener("click",()=>{
  if(done)return;
  const index=Number(b.dataset.detailAnswer),result=detailAnswer(q,index);if(!result)return;
  for(const [i,button] of buttons.entries()){
   button.textContent=q.choices[i];button.classList.remove("detail-answer-right","detail-answer-retry");
   button.setAttribute("aria-pressed",String(i===index));
  }
  b.classList.add(result.correct?"detail-answer-right":"detail-answer-retry");
  b.textContent=q.choices[index]+(result.correct?"（正解）":"（もう一度）");
  feedback.textContent=result.text;
  if(result.correct){done=true;buttons.forEach(button=>button.setAttribute("aria-disabled","true"));}
 });
}
