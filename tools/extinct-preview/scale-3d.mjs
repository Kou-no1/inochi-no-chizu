import {SCALE_EXHIBIT,SCALE_MISSIONS,mission,initialScaleState,scaleStep,scaleObservation,scaleFeedback} from "./scale-3d-model.mjs";
const $=id=>document.getElementById(id);
const e=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let state=initialScaleState(),viewport=null,serial=0,quality="low",loading=false;
const stage=$("scale-stage"),fallback=$("scale-fallback"),camera=$("scale-camera"),status=$("scale-status");
const buttons=(labels,attr,value)=>labels.map((label,i)=>'<button type="button" '+attr+'="'+i+'" aria-pressed="'+(value===i)+'">'+e(label)+'</button>').join("");
$("scale-missions").innerHTML=SCALE_MISSIONS.map((m,i)=>'<button type="button" data-mission="'+e(m.id)+'" aria-pressed="'+(m.id===state.id)+'">研究 '+(i+1)+'：'+m.heightCm+'cm</button>').join("");
$("scale-sources").innerHTML=SCALE_EXHIBIT.rows.map(r=>'<article class="scale-source"><strong>'+e(r.name)+'：'+r.lowCm+'〜'+r.highCm+'cm</strong><p>'+e(r.kindLabel)+'。'+e(r.scope)+'</p><a href="'+e(r.source.url)+'" target="_blank" rel="noopener noreferrer">'+e(r.source.institution)+'：'+e(r.source.title)+'</a></article>').join("");
function drawFallback(){
 const o=scaleObservation(state.heightCm);
 const pct=n=>n/SCALE_EXHIBIT.maxCm*100;
 const axis=Array.from({length:5},(_,i)=>'<span class="scale-tick" style="bottom:'+pct(i*100)+'%">'+i+'m</span>').join("");
 const cols=o.rows.map((r,i)=>'<div class="scale-column"><i class="scale-rail"></i><i class="scale-band '+(i===0?"estimate ":"")+(r.contains?"hit":"")+'" style="bottom:'+pct(r.lowCm)+'%;height:'+pct(r.highCm-r.lowCm)+'%"></i><i class="scale-beam" style="bottom:'+pct(o.cm)+'%"></i><span class="scale-label">'+(i===0?"マンモス":"ゾウ")+'</span></div>').join("");
 fallback.innerHTML='<div class="scale-chart" role="img" aria-label="'+e("共通目盛り0から4m、"+o.rows.map(r=>r.name+" "+r.lowCm+"から"+r.highCm+"cm").join("、")+"、基準線"+o.cm+"cm")+'"><div class="scale-plot">'+axis+'</div>'+cols+'<div class="scale-column"><i class="scale-stick" style="height:'+pct(SCALE_EXHIBIT.referenceCm)+'%"></i><i class="scale-beam" style="bottom:'+pct(o.cm)+'%"></i><span class="scale-label">基準1.5m</span></div></div><p class="muted">帯は資料範囲、線は選んだ高さ。幅は体格を表しません。</p>';
}
function paint(){
 const m=mission(state.id),o=scaleObservation(state.heightCm),predicted=state.prediction!==null,observed=state.observed;
 for(const b of $("scale-missions").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.mission===state.id));
 $("scale-prompt").textContent=m.prompt;
 if(!$("scale-predict").children.length)$("scale-predict").innerHTML=buttons(m.choices,"data-predict",state.prediction);
 for(const b of $("scale-predict").querySelectorAll("button")){b.setAttribute("aria-pressed",String(Number(b.dataset.predict)===state.prediction));b.disabled=predicted;}
 $("scale-prediction").textContent=predicted?"予想："+m.choices[state.prediction]:"予想はまだ選んでいません。";
 $("scale-observe-panel").hidden=!predicted;
 $("scale-explain-panel").hidden=!observed;
 $("scale-height").value=String(state.heightCm);$("scale-value").textContent=state.heightCm+" cm";
 $("scale-height").disabled=observed;
 $("scale-minus").disabled=observed||state.heightCm===0;$("scale-plus").disabled=observed||state.heightCm===SCALE_EXHIBIT.maxCm;
 $("scale-target").textContent="ミッションの高さ："+m.heightCm+" cm に線を合わせよう。";
 $("scale-observe").disabled=!predicted||observed||state.heightCm!==m.heightCm;
 $("scale-results").innerHTML=o.rows.map(r=>'<article class="scale-result"><b>'+e(r.name)+'</b><span>'+r.lowCm+'〜'+r.highCm+'cm（'+e(r.kindLabel)+'）</span><strong>'+ (r.contains?"選んだ高さは資料範囲に入る":"選んだ高さは今回の資料範囲に入らない")+'</strong></article>').join("")+'<p class="muted">'+e(SCALE_EXHIBIT.notice)+'</p>';
 if(!$("scale-answer").children.length)$("scale-answer").innerHTML=buttons(m.choices,"data-answer",state.answer);
 for(const b of $("scale-answer").querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.answer)===state.answer));
 const f=scaleFeedback(state);$("scale-feedback").textContent=f?(f.correct?"資料の読み方が合っています。":"もう一度資料を確かめよう。")+" "+f.explanation+" 予想："+(f.predictionMatched?"資料と一致":"資料を見て考え直せる"):"根拠になる説明を選ぼう。";
 if($("scale-reflect").value!==state.reflection)$("scale-reflect").value=state.reflection;
 drawFallback();viewport?.setHeight(state.heightCm);
}
function update(event){state=scaleStep(state,event);paint();}
function switchTo2D(message="2D測定図に戻りました。同じ学習を続けられます。"){
 serial++;loading=false;viewport?.dispose();viewport=null;stage.replaceChildren();stage.hidden=true;fallback.hidden=false;camera.hidden=true;
 $("scale-enable").disabled=false;$("scale-disable").disabled=true;status.textContent=message;
}
$("scale-enable").addEventListener("click",async()=>{
 if(viewport||loading||state.prediction===null)return;
 loading=true;const token=++serial;$("scale-enable").disabled=true;$("scale-disable").disabled=false;
 status.textContent="3D表示を準備しています。2Dでも学習できます。";
 try{
  const mod=await import("./scale-3d-viewport.mjs");
  if(token!==serial)return;
  stage.hidden=false;
  const next=mod.mountScaleViewport(stage,{heightCm:state.heightCm,quality,onLost:()=>switchTo2D("3D描画が中断されました。2Dで同じ学習を続けます。")});
  if(token!==serial){next.dispose();return;}
  viewport=next;fallback.hidden=true;camera.hidden=false;status.textContent="3D測定模型を表示中。";
 }catch{if(token===serial)switchTo2D("3Dを利用できないため、2D測定図で学習を続けます。");}
 finally{if(token===serial)loading=false;}
});
$("scale-disable").addEventListener("click",()=>switchTo2D());
$("scale-camera").addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;if(b.dataset.scaleCamera)viewport?.move(b.dataset.scaleCamera);if(b.dataset.scaleQuality){quality=b.dataset.scaleQuality;viewport?.setQuality(quality);for(const x of document.querySelectorAll("[data-scale-quality]"))x.setAttribute("aria-pressed",String(x.dataset.scaleQuality===quality));}});
function reset(id){switchTo2D();state=initialScaleState(id);paint();}
$("scale-missions").addEventListener("click",ev=>{const b=ev.target.closest("[data-mission]");if(b)reset(b.dataset.mission);});
$("scale-retry").addEventListener("click",()=>reset(state.id));
$("scale-predict").addEventListener("click",ev=>{const b=ev.target.closest("[data-predict]");if(b){update({type:"predict",choice:Number(b.dataset.predict)});$("scale-height").focus({preventScroll:true});}});
$("scale-height").addEventListener("input",ev=>update({type:"height",cm:Number(ev.target.value)}));
$("scale-minus").addEventListener("click",()=>update({type:"height",cm:state.heightCm-10}));
$("scale-plus").addEventListener("click",()=>update({type:"height",cm:state.heightCm+10}));
$("scale-observe").addEventListener("click",()=>{update({type:"observe"});$("scale-answer").querySelector("button")?.focus({preventScroll:true});});
$("scale-answer").addEventListener("click",ev=>{const b=ev.target.closest("[data-answer]");if(b)update({type:"answer",choice:Number(b.dataset.answer)});});
$("scale-reflect").addEventListener("input",ev=>{state=scaleStep(state,{type:"reflect",value:ev.target.value});});
window.addEventListener("pagehide",()=>switchTo2D());
paint();
