import {renderCredit} from "./media.mjs";
import {PHOTO_COMPARISON_KEY,PHOTO_COMPARISON_MAX_MEMO,PHOTO_COMPARISON_MAX_PAIRS,PHOTO_COMPARISON_MAX_BYTES,publicComparisonPhotos,photoComparisonThemes,comparisonPhoto,photoPairIdentity,photoPairMemo,updatePhotoSelection,updatePhotoMemo,serializePhotoComparison,parsePhotoComparison,mergePhotoComparison,readPhotoComparison,writePhotoComparisonLocked,comparisonInquiryPlan,appendInquiryHeading,comparisonPlanForCode,observationTargets,observationChoices,observationSummary,appendObservationSummary} from "./photo-comparison-model.mjs";

export const escapePhotoComparisonText=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const esc=escapePhotoComparisonText;
const cleanupByMain=new WeakMap();
const zoomKey=side=>side+"Zoom";
const idKey=side=>side+"Id";
const sideLabel=side=>side==="left"?"A":"B";

export function renderPhotoComparison(main,{navigation="",storage,locks,themeCode=""}={}){
 cleanupByMain.get(main)?.();
 let store=storage;
 if(store===undefined){try{store=window.localStorage;}catch{store=null;}}
 const loaded=readPhotoComparison(store);
 let state=loaded.state,raw=loaded.raw,writable=loaded.writable,storageError=loaded.error||"",pickerSide="left",pickerGroup="",pickerQuery="",pickerReturn=null,inquiryStage="observe",inquiryPair=null,observationChecks=Object.create(null);
 const seeded=comparisonPlanForCode(themeCode);if(seeded){state=updatePhotoSelection(state,{leftId:seeded.photos[0].id,rightId:seeded.photos[1].id,leftZoom:1,rightZoom:1,linked:state.selection.linked});}
 let lockManager=locks,saveQueue=Promise.resolve(),pendingSaves=0;
 if(lockManager===undefined){try{lockManager=window.navigator.locks;}catch{lockManager=null;}}
 if(!lockManager||typeof lockManager.request!=="function"){writable=false;storageError=storageError||"このブラウザーでは安全な端末保存を利用できません。この画面のメモはJSONで保存してください。";}
 // navigation is application-owned markup supplied by compare.mjs, never file data.
 main.innerHTML=`<section id="photo-comparison" class="photo-comparison"><div class="atlas-header"><span class="muted">NATURAL HISTORY LAB / 比較研究室</span><h1>写真を並べて観察しよう</h1><p>見えるところをよく見て、共通点と違いを自分の言葉にしよう。</p></div>${navigation}<section class="photo-compare-themes-section" aria-labelledby="photo-compare-themes-title"><div class="photo-compare-section-head"><h2 id="photo-compare-themes-title">テーマからはじめる</h2><span>${publicComparisonPhotos.length}種類の写真から選べます</span></div><div id="photo-compare-themes" class="photo-compare-themes" role="group" aria-label="写真比較のテーマ"></div></section><div class="photo-compare-toolbar"><div><h2 id="photo-compare-theme-title"></h2><p id="photo-compare-question"></p><p id="photo-compare-limit" class="photo-compare-muted"></p></div><div class="photo-compare-actions"><button type="button" id="photo-compare-swap">AとBを入れ替える</button><button type="button" id="photo-compare-link" aria-pressed="false">表示倍率を連動</button></div></div><div id="photo-compare-panels" class="photo-compare-panels"></div><section class="photo-inquiry" aria-labelledby="photo-inquiry-title"><div class="photo-inquiry-head"><div><span class="muted">3 STEPS / 比較観察ミッション</span><h2 id="photo-inquiry-title">見つけたことを研究しよう</h2></div><span id="photo-compare-inquiry-code"></span></div><section class="photo-observation-checks" aria-labelledby="photo-observation-title"><h3 id="photo-observation-title">どこが見えるかな？</h3><p class="photo-compare-muted">写真を見て、自分で確認しよう。見えないときは不明で大丈夫。正誤や発見数の判定はしません。</p><div id="photo-compare-observation-targets"></div><p id="photo-compare-observation-count" role="status"></p><button type="button" id="photo-compare-observation-save">観察チェックをメモに追記</button></section><div id="photo-compare-inquiry-steps" class="photo-inquiry-steps" role="group" aria-label="観察の3ステップ"></div><div class="photo-inquiry-task"><h3 id="photo-compare-inquiry-prompt"></h3><p id="photo-compare-inquiry-hint"></p><div id="photo-compare-inquiry-sources" class="photo-inquiry-sources" hidden></div><div class="photo-inquiry-actions"><button type="button" id="photo-compare-inquiry-write" class="photo-compare-primary">メモに見出しを入れて書く</button><button type="button" id="photo-compare-inquiry-next">次のステップへ</button><a id="photo-compare-inquiry-sheet" class="comparison-sheet-link" target="_blank" rel="noopener" hidden>写真付きA4ワークを開く（別画面）</a></div><p class="photo-compare-muted">正解を自動判定しません。見たこと・予想・資料で確かめたことを分けよう。メモは今の2枚の写真に保存されます。</p></div><details class="photo-inquiry-guide"><summary>家庭15分・授業45分の進め方</summary><p><strong>家庭：</strong>写真を見る5分 → 予想3分 → 資料確認4分 → メモと振り返り3分。</p><p><strong>授業：</strong>問いを共有5分 → 個人観察10分 → 比較・予想10分 → 資料確認10分 → 記録・交流10分。</p><button type="button" data-page="educator">家庭・授業ガイドを開く</button></details></section><section class="photo-compare-notes" aria-labelledby="photo-compare-memo-title"><div class="photo-compare-note-editor"><h2 id="photo-compare-memo-title">見つけたことを残そう</h2><p id="photo-compare-memo-pair" class="photo-compare-muted"></p><label for="photo-compare-memo">共通点・違い・次に確かめたいこと</label><textarea id="photo-compare-memo" maxlength="${PHOTO_COMPARISON_MAX_MEMO}" placeholder="「ウサギは…」「ライチョウは…」のように、生き物の名前を使って書こう。"></textarea><div class="photo-compare-note-count"><span id="photo-compare-memo-count"></span><span id="photo-compare-note-total"></span></div><p class="photo-compare-muted">メモは2枚の写真の組み合わせに保存します。AとBを入れ替えても同じメモが表示されます。</p></div><div class="photo-compare-note-tools"><button type="button" id="photo-compare-export" class="photo-compare-primary">メモをJSONで保存</button><button type="button" id="photo-compare-import">メモを読み込む</button><input id="photo-compare-import-file" type="file" accept=".json,application/json" hidden><p id="photo-compare-storage" class="photo-compare-muted"></p><p class="photo-compare-muted">読み込みは同じ写真セットのメモに対応します。内容が異なる既存メモは上書きしません。</p><p id="photo-compare-status" class="photo-compare-status" role="status" aria-live="polite"></p></div></section><p class="photo-compare-safety">写真の大きさは共通の縮尺ではありません。写真だけで生き物の安全性や食用可否を判断しないでください。</p><dialog id="photo-compare-picker" class="photo-compare-picker" aria-labelledby="photo-compare-picker-title"><div class="photo-compare-picker-head"><h2 id="photo-compare-picker-title">観察する写真を選ぶ</h2><button type="button" id="photo-compare-picker-close">閉じる</button></div><div class="photo-compare-picker-body"><label for="photo-compare-search">生き物の名前でさがす</label><input id="photo-compare-search" type="search" autocomplete="off" placeholder="例：ウサギ、ライチョウ"><div id="photo-compare-groups" class="photo-compare-groups" role="group" aria-label="写真のなかま"></div><p id="photo-compare-picker-count" class="photo-compare-muted" aria-live="polite"></p><div id="photo-compare-choices" class="photo-compare-choices"></div></div></dialog></section>`;
 const view=main.querySelector("#photo-comparison"),$=id=>view.querySelector("#photo-compare-"+id);
 if(!loaded.ok&&typeof loaded.raw==="string"){
  const recovery=document.createElement("button");recovery.type="button";recovery.id="photo-compare-recover";recovery.textContent="読み込めなかった元データを保存";
  recovery.addEventListener("click",()=>{const url=URL.createObjectURL(new Blob([loaded.raw],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="inochi-photo-comparison-recovery.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus("読み込めなかった元データの保存を開始しました。元の端末データは変更していません。");});
  $("export").after(recovery);
 }
 const selected=side=>comparisonPhoto(state.selection[idKey(side)]);
 function setStatus(message,error=false){$("status").textContent=message;$("status").classList.toggle("is-error",error);}
 function updateStorage(){
  $("storage").textContent=storageError||"この端末に自動保存します。ブラウザーのデータを消す前や別の端末へ移る前に、JSONで保存してください。";
  $("storage").classList.toggle("is-error",Boolean(storageError));
 }
 function persist(){
  if(!writable){setStatus(storageError,true);return Promise.resolve(false);}
  const snapshot=state;pendingSaves++;setStatus("この端末に保存しています。");
  const job=saveQueue.then(async()=>{
   if(!writable)return false;
   // Same-tab writes use the raw string from the preceding completed save.
   // Web Locks serializes the read/check/write section across tabs on this origin.
   const result=await writePhotoComparisonLocked(store,snapshot,raw,lockManager);
   if(result.ok){raw=result.raw;storageError="";updateStorage();return true;}
   if(["changed","corrupt","locking-unavailable"].includes(result.reason))writable=false;
   storageError=result.error;updateStorage();return false;
  });
  const completed=job.then(ok=>{pendingSaves--;if(!pendingSaves)setStatus(ok?"この端末に保存しました。":storageError,!ok);return ok;},()=>{pendingSaves--;storageError="端末に保存できませんでした。この画面のメモはJSONで保存してください。";updateStorage();setStatus(storageError,true);return false;});
  saveQueue=completed.then(()=>undefined);return completed;
 }
 function fit(side){
  const image=$(side+"-image"),stage=$(side+"-stage"),canvas=$(side+"-canvas");if(!image||!stage?.clientWidth)return;
  const photo=selected(side),width=image.naturalWidth||photo.zoom.width,height=image.naturalHeight||photo.zoom.height;
  const displayWidth=Math.max(1,Math.min(stage.clientWidth,stage.clientHeight*width/height)*state.selection[zoomKey(side)]);
  image.style.width=displayWidth+"px";canvas.style.width=Math.max(stage.clientWidth,displayWidth)+"px";canvas.style.height=Math.max(stage.clientHeight,displayWidth*height/width)+"px";
 }
 function renderScale(){
  for(const side of ["left","right"]){
   for(const button of $(side+"-zoom").querySelectorAll("[data-photo-zoom]"))button.setAttribute("aria-pressed",String(Number(button.dataset.photoZoom)===state.selection[zoomKey(side)]));
   fit(side);
  }
  $("link").setAttribute("aria-pressed",String(state.selection.linked));
 }
 function panel(side){
  const p=selected(side);
  return `<article class="photo-compare-panel" aria-labelledby="photo-compare-${side}-name"><div class="photo-compare-panel-head"><div class="photo-compare-name"><span class="photo-compare-letter" aria-hidden="true">${sideLabel(side)}</span><div><h2 id="photo-compare-${side}-name">${esc(p.name)}</h2><p class="photo-compare-muted">${esc(p.group)}${p.scientific?" ／ "+esc(p.scientific):""}</p></div></div><button type="button" id="photo-compare-choose-${side}" aria-haspopup="dialog">写真を変更</button></div><div class="photo-compare-image-wrap"><div id="photo-compare-${side}-stage" class="photo-compare-stage" tabindex="0" role="region" aria-label="${sideLabel(side)}の写真。拡大時はスクロールして観察できます"><div id="photo-compare-${side}-canvas" class="photo-compare-canvas"><img id="photo-compare-${side}-image" class="photo-compare-image" src="${esc(p.zoom.path)}" alt="${esc(p.subject+"（"+p.kind+"）")}" data-photo-id="${esc(p.id)}" data-photo-variant="zoom" decoding="async"></div></div><p id="photo-compare-${side}-resolution" class="photo-compare-resolution" role="status">登録済みの拡大用写真</p><div class="photo-compare-zoom-row"><span>表示倍率</span><div id="photo-compare-${side}-zoom" class="photo-compare-zoom" role="group" aria-label="${sideLabel(side)}の表示倍率">${[1,2,4].map(n=>`<button type="button" data-photo-zoom="${n}" aria-pressed="${state.selection[zoomKey(side)]===n}">${n}倍</button>`).join("")}</div></div><p class="photo-compare-muted">画面に収まる表示を基準に拡大します。実寸大・共通縮尺ではありません。</p></div><div class="photo-compare-credit">${renderCredit({id:p.id,name:p.name})}</div></article>`;
 }
 function renderPanels(){
  $("panels").innerHTML=panel("left")+panel("right");
  for(const side of ["left","right"]){
   const image=$(side+"-image"),p=selected(side),resolution=$(side+"-resolution");
   image.addEventListener("load",()=>fit(side));
   const fallback=()=>{
    if(image.dataset.photoVariant==="zoom"){
     image.dataset.photoVariant="card";image.src=p.card.path;resolution.textContent="拡大用写真を読み込めないため、同じ写真の一覧用画像を表示しています。";
    }else{image.hidden=true;resolution.textContent="写真を読み込めません。オンラインで開くか、写真の端末保存を確認してください。";}
   };
   image.addEventListener("error",fallback);if(image.complete&&!image.naturalWidth)fallback();
   $("choose-"+side).addEventListener("click",()=>openPicker(side));
   $(side+"-zoom").querySelectorAll("[data-photo-zoom]").forEach(button=>button.addEventListener("click",()=>{
    const n=Number(button.dataset.photoZoom),selection={...state.selection,[zoomKey(side)]:n};if(selection.linked)selection[zoomKey(side==="left"?"right":"left")]=n;
    state=updatePhotoSelection(state,selection);renderScale();persist();
   }));
   fit(side);
  }
  renderScale();
 }
 function activeTheme(){const pair=photoPairIdentity(state.selection.leftId,state.selection.rightId);return photoComparisonThemes.find(t=>photoPairIdentity(t.leftId,t.rightId).key===pair.key);}
 function syncTheme(){
  const theme=activeTheme();$("theme-title").textContent=theme?.title||"自分で選んだ2つの生き物";$("question").textContent=theme?.question||"写真で見える輪郭、色、模様、並び方を見比べよう。";$("limit").textContent=theme?.limit||"見えることと、まだ分からないことを分けて記録しよう。撮影方向や季節、個体の状態が異なる場合があります。";
  $("themes").querySelectorAll("[data-photo-theme]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.photoTheme===theme?.id)));
 }
 function renderObservationChecks(plan){
  const targets=observationTargets(plan),root=$("observation-targets");
  root.innerHTML=targets.map(t=>'<article class="observation-target"><h4>'+esc(t.label)+'</h4><div class="observation-pair">'+plan.photos.map((p,i)=>'<div><strong>'+["A","B"][i]+'　'+esc(p.name)+'</strong><div class="observation-buttons">'+observationChoices.map(c=>'<button type="button" data-observe-target="'+esc(t.id)+'" data-observe-photo="'+esc(p.id)+'" data-observe-choice="'+esc(c.id)+'" aria-pressed="'+(observationChecks[p.id]?.[t.id]===c.id)+'">'+esc(c.id==="unclear"?"不明":c.label)+'</button>').join("")+'</div></div>').join("")+'</div></article>').join("");
  const buttons=[...root.querySelectorAll("[data-observe-target]")];
  for(const button of buttons)button.addEventListener("click",()=>{
   const {observePhoto:p,observeTarget:t,observeChoice:c}=button.dataset;
   const checks=observationChecks[p]??(observationChecks[p]=Object.create(null));
   if(checks[t]===c)delete checks[t];else checks[t]=c;
   renderObservationChecks(plan);
   [...root.querySelectorAll("[data-observe-target]")].find(b=>b.dataset.observePhoto===p&&b.dataset.observeTarget===t&&b.dataset.observeChoice===c)?.focus({preventScroll:true});
  });
  const count=plan.photos.reduce((sum,p)=>sum+targets.filter(t=>observationChecks[p.id]?.[t.id]).length,0);
  $("observation-count").textContent="確認したところ "+count+" / "+(targets.length*2);
  $("observation-save").disabled=count===0;
 }
 $("observation-save").addEventListener("click",()=>{
  if($("memo").disabled){setStatus("メモの保存上限です。JSONで保存して整理してください。",true);return;}
  try{
   const plan=comparisonInquiryPlan(state.selection.leftId,state.selection.rightId),result=appendObservationSummary($("memo").value,observationSummary(plan,observationChecks));
   if(result.added){state=updatePhotoMemo(state,result.memo);syncNotes();persist();}
   $("memo").focus();
  }catch(error){setStatus(error.message,true);}
 });
 function syncInquiry(){
  const plan=comparisonInquiryPlan(state.selection.leftId,state.selection.rightId);
  if(inquiryPair!==plan.pairKey){inquiryPair=plan.pairKey;inquiryStage="observe";observationChecks=Object.create(null);}
  renderObservationChecks(plan);
  const sheet=$("inquiry-sheet");sheet.hidden=!plan.code;if(plan.code)sheet.href="#worksheet/"+plan.code;else sheet.removeAttribute("href");
  const index=plan.stages.findIndex(s=>s.id===inquiryStage),stage=plan.stages[index];
  $("inquiry-code").textContent=plan.code?"教材ID "+plan.code:"自由観察";
  $("inquiry-steps").innerHTML=plan.stages.map((s,i)=>'<button type="button" data-inquiry-step="'+esc(s.id)+'" aria-pressed="'+(s.id===inquiryStage)+'"><span>STEP '+(i+1)+'</span><strong>'+esc(s.label)+'</strong></button>').join("");
  $("inquiry-steps").querySelectorAll("[data-inquiry-step]").forEach(b=>b.addEventListener("click",()=>{inquiryStage=b.dataset.inquiryStep;syncInquiry();$("inquiry-steps").querySelector('[data-inquiry-step="'+inquiryStage+'"]').focus({preventScroll:true});}));
  $("inquiry-prompt").textContent=stage.prompt;$("inquiry-hint").textContent=stage.hint;
  const sources=$("inquiry-sources");sources.replaceChildren();sources.hidden=stage.id!=="evidence";
  if(!sources.hidden){
   for(const src of plan.sources){
    const row=document.createElement("div"),name=document.createElement("strong");name.textContent=src.name;row.append(name);
    for(const [url,label] of [[src.catalogSource,"図鑑の資料"],[src.photoSource,"写真の出典"]]){
     if(!url)continue;const a=document.createElement("a");a.href=url;a.textContent=label;a.target="_blank";a.rel="noopener noreferrer";row.append(a);
    }
    sources.append(row);
   }
  }
  $("inquiry-next").textContent=index===plan.stages.length-1?"最初のステップに戻る":"次のステップへ";
 }
 $("inquiry-next").addEventListener("click",()=>{const stages=comparisonInquiryPlan(state.selection.leftId,state.selection.rightId).stages;inquiryStage=stages[(stages.findIndex(s=>s.id===inquiryStage)+1)%stages.length].id;syncInquiry();});
 $("inquiry-write").addEventListener("click",()=>{
  if($("memo").disabled){setStatus("これ以上の組み合わせは保存できません。既存メモをJSONで保存して整理してください。",true);return;}
  try{
   const result=appendInquiryHeading($("memo").value,inquiryStage);
   if(result.added){state=updatePhotoMemo(state,result.memo);syncNotes();persist();}
   $("memo").focus();$("memo").setSelectionRange(result.caret,result.caret);
  }catch(error){setStatus(error.message,true);}
 });
 function syncNotes(){
  const memo=photoPairMemo(state);$("memo").value=memo;$("memo-pair").textContent=selected("left").name+" と "+selected("right").name;$("memo-count").textContent=memo.length+" / "+PHOTO_COMPARISON_MAX_MEMO+"文字";$("note-total").textContent="記録した組み合わせ："+state.pairs.length+" / "+PHOTO_COMPARISON_MAX_PAIRS+"組";
  $("memo").disabled=state.pairs.length>=PHOTO_COMPARISON_MAX_PAIRS&&!memo;
  if($("memo").disabled)setStatus("メモが200組に達しました。既存のメモをJSONで保存してから、不要な組み合わせのメモを整理してください。",true);
 }
 function render(){renderPanels();syncTheme();syncNotes();syncInquiry();updateStorage();}
 function chooseTheme(theme){state=updatePhotoSelection(state,{leftId:theme.leftId,rightId:theme.rightId,leftZoom:1,rightZoom:1,linked:state.selection.linked});render();persist();}
 $("themes").innerHTML=photoComparisonThemes.map(t=>`<button type="button" data-photo-theme="${esc(t.id)}" aria-pressed="false"><span class="photo-compare-theme-images"><img src="${esc(comparisonPhoto(t.leftId).card.path)}" alt="" loading="lazy"><img src="${esc(comparisonPhoto(t.rightId).card.path)}" alt="" loading="lazy"></span><strong>${esc(t.title)}</strong><span>${esc(comparisonPhoto(t.leftId).name)} × ${esc(comparisonPhoto(t.rightId).name)}</span></button>`).join("");
 $("themes").querySelectorAll("[data-photo-theme]").forEach(button=>button.addEventListener("click",()=>chooseTheme(photoComparisonThemes.find(t=>t.id===button.dataset.photoTheme))));
 function renderChoices(){
  const normal=value=>value.normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)),query=normal(pickerQuery.trim()),other=selected(pickerSide==="left"?"right":"left").id;
  const choices=publicComparisonPhotos.filter(p=>(!pickerGroup||p.group===pickerGroup)&&(!query||normal(p.name+" "+p.scientific).includes(query)));
  $("picker-count").textContent=choices.length+"件の写真。もう一方に表示中の生き物は選べません。";
  $("choices").innerHTML=choices.length?choices.map(p=>`<button type="button" data-photo-pick="${esc(p.id)}" aria-pressed="${selected(pickerSide).id===p.id}"${other===p.id?" disabled":""}><img src="${esc(p.card.path)}" alt="" loading="lazy" decoding="async"><strong>${esc(p.name)}</strong><span>${esc(p.group)}</span>${other===p.id?'<small>もう一方で表示中</small>':""}</button>`).join(""):'<p class="photo-compare-empty">条件に合う写真がありません。名前やなかまを変えて探してみよう。</p>';
  $("choices").querySelectorAll("[data-photo-pick]").forEach(button=>button.addEventListener("click",()=>{
   const selection={...state.selection,[idKey(pickerSide)]:button.dataset.photoPick,[zoomKey(pickerSide)]:1};if(selection.linked)selection[zoomKey(pickerSide==="left"?"right":"left")]=1;
   state=updatePhotoSelection(state,selection);$("picker").close();render();pickerReturn=$("choose-"+pickerSide);pickerReturn.focus({preventScroll:true});persist();
  }));
 }
 function renderGroups(){
  const groups=[...new Set(publicComparisonPhotos.map(p=>p.group))];$("groups").innerHTML=["",...groups].map(group=>`<button type="button" data-photo-group="${esc(group)}" aria-pressed="${group===pickerGroup}">${esc(group||"すべて")}</button>`).join("");
  $("groups").querySelectorAll("[data-photo-group]").forEach(button=>button.addEventListener("click",()=>{pickerGroup=button.dataset.photoGroup;$("groups").querySelectorAll("[data-photo-group]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.photoGroup===pickerGroup)));renderChoices();}));
 }
 function openPicker(side){pickerSide=side;pickerGroup="";pickerQuery="";pickerReturn=$("choose-"+side);$("search").value="";$("picker-title").textContent=sideLabel(side)+"の写真を選ぶ";renderGroups();renderChoices();$("picker").showModal();$("search").focus();}
 $("picker-close").addEventListener("click",()=>$("picker").close());$("picker").addEventListener("close",()=>pickerReturn?.isConnected&&pickerReturn.focus({preventScroll:true}));$("search").addEventListener("input",event=>{pickerQuery=event.target.value;renderChoices();});
 $("swap").addEventListener("click",()=>{const s=state.selection;state=updatePhotoSelection(state,{leftId:s.rightId,rightId:s.leftId,leftZoom:s.rightZoom,rightZoom:s.leftZoom,linked:s.linked});render();persist();});
 $("link").addEventListener("click",()=>{const s=state.selection,linked=!s.linked;state=updatePhotoSelection(state,{...s,linked,rightZoom:linked?s.leftZoom:s.rightZoom});renderScale();persist();});
 $("memo").addEventListener("input",()=>{try{state=updatePhotoMemo(state,$("memo").value);$("memo-count").textContent=$("memo").value.length+" / "+PHOTO_COMPARISON_MAX_MEMO+"文字";$("note-total").textContent="記録した組み合わせ："+state.pairs.length+" / "+PHOTO_COMPARISON_MAX_PAIRS+"組";persist();}catch(error){setStatus(error.message,true);}});
 $("export").addEventListener("click",()=>{
  const blob=new Blob([serializePhotoComparison(state)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="inochi-photo-comparison-notes.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus("メモのJSON保存を開始しました。写真本体は含みません。");
 });
 $("import").addEventListener("click",()=>$("import-file").click());$("import-file").addEventListener("change",async event=>{
  const file=event.target.files[0];if(!file)return;
  try{
   if(file.size>PHOTO_COMPARISON_MAX_BYTES)throw Error("4MB以下のメモJSONを選んでください。");
   const incoming=parsePhotoComparison(await file.text()),result=mergePhotoComparison(state,incoming);state=result.state;syncNotes();await persist();await saveQueue;
   const saving=pendingSaves>0,stored=!saving&&!storageError&&writable&&raw===serializePhotoComparison(state);
   const suffix=saving?"現在の編集を保存しています。":stored?"この端末に保存しました。":"端末への保存はできていません。終了前にJSONで保存してください。";
   setStatus("メモを読み込みました。追加 "+result.added+"件、同じ内容 "+result.unchanged+"件。"+(result.conflicts?"内容が異なる "+result.conflicts+"件は既存メモを保持しました。":"")+suffix,!saving&&!stored);
  }catch(error){setStatus("読み込めませんでした。保存データは変更していません。"+error.message,true);}
  finally{event.target.value="";}
 });
 const resize=()=>{if(view.isConnected){fit("left");fit("right");}};
 const externalChange=event=>{if(view.isConnected&&event.key===PHOTO_COMPARISON_KEY&&event.newValue!==raw){writable=false;storageError="別の画面でメモが更新されています。この画面のメモをJSONで保存してから開き直してください。";updateStorage();setStatus(storageError,true);}};
 window.addEventListener("resize",resize);window.addEventListener("storage",externalChange);
 cleanupByMain.set(main,()=>{window.removeEventListener("resize",resize);window.removeEventListener("storage",externalChange);});
 render();if(storageError)setStatus(storageError,true);
}
