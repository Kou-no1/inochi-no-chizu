import {MAX_ART_BYTES} from "./reconstruction-plans.mjs";
import {MAX_PACKET_BYTES} from "./reconstruction-print-model.mjs";
import {inspectArtFile} from "./reconstruction-raster.mjs";
import {MAX_BATCH_FILES,MAX_BATCH_BYTES,batchPreflight,learningSheets,packSchedule} from "./learning-pack-model.mjs";
const $=id=>document.getElementById(id),input=$("pack-files"),status=$("pack-status"),result=$("pack-result"),exportButton=$("pack-export"),pages=$("pack-pages");
const e=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let report=null,serial=0,selected=learningSheets()[0].id,mode="student";
function resultView(r){
 const rowHtml=r.rows.map(x=>'<article class="pack-row"><h3>'+e(x.name)+'</h3><p class="scientific">'+e(x.scientific)+'</p><p><strong>'+(x.matched?"原画・記録一致":"未照合")+'</strong>'+(x.matched?'　'+x.width+' × '+x.height+' px / 大判 '+x.ppi+' PPI':'')+'</p>'+(x.matched?'<p>小型120×80mm： '+x.compactPpi+' PPI ／ '+(x.compactPlacementTarget?'配置目安を満たす':'配置目安未達')+'</p>':'')+'<p>形態仮校正 '+x.checked+'/'+x.checkTotal+' ／ '+(x.productionReady?"技術目安を満たす":"制作上の確認あり")+'</p>'+(x.issues.length?'<ul>'+x.issues.map(s=>'<li>'+e(s)+'</li>').join("")+'</ul>':'')+'<p class="muted">科学・権利の独立審査前</p></article>').join("");
 result.innerHTML='<p class="pack-summary">照合 '+r.matched+' / '+r.total+'　｜　技術目安を満たす '+r.productionReady+' / '+r.total+'</p><p>小型図版の配置目安 '+r.compactPlacementCount+' / '+r.total+'（原画納品・科学・権利の合格とは別）</p><p class="notice">'+(r.technicalPreflightComplete?"技術上の検査は完了しました。公開・販売は未承認です。":"原画・制作記録の確認が残っています。公開・販売は未承認です。")+'</p><div class="pack-grid">'+rowHtml+'</div>'+(r.errors.length?'<h3>入力エラー</h3><ul>'+r.errors.map(s=>'<li>'+e(s)+'</li>').join("")+'</ul>':'')+(r.unmatched.length?'<h3>対応記録と照合できなかった原画</h3><ul>'+r.unmatched.map(f=>'<li>'+e(f.name)+'</li>').join("")+'</ul>':'')+'<h3>公開前に必要な確認</h3><ol>'+r.releaseGates.map(s=>'<li>'+e(s)+'</li>').join("")+'</ol>';
}
function reset(){serial++;report=null;exportButton.disabled=true;input.value="";status.textContent="原画・記録は未選択です。";result.replaceChildren();$("pack-scan").disabled=false;}
$("pack-reset").addEventListener("click",reset);
input.addEventListener("change",()=>{serial++;report=null;exportButton.disabled=true;result.replaceChildren();$("pack-scan").disabled=false;status.textContent=input.files.length+"件を選択しました。";});
$("pack-scan").addEventListener("click",async()=>{
 const files=[...input.files],token=++serial;report=null;exportButton.disabled=true;result.replaceChildren();
 if(!files.length||files.length>MAX_BATCH_FILES||files.reduce((s,f)=>s+f.size,0)>MAX_BATCH_BYTES){status.textContent="ファイル数・合計容量を確認してください。";return;}
 $("pack-scan").disabled=true;
 const packets=[],images=[],errors=[];
 try{
  for(const [i,f] of files.entries()){
   if(token!==serial)return;
   status.textContent="端末内で検査中 "+(i+1)+" / "+files.length;
   try{
    if(/\.json$/i.test(f.name)||f.type==="application/json"){if(f.size>MAX_PACKET_BYTES)throw Error("校正JSONが大きすぎます。");packets.push(await f.text());}
    else{if(f.size>MAX_ART_BYTES)throw Error("原画は20 MiB以内です。");let img;try{img=await inspectArtFile(f);images.push(img.file);}finally{img?.bitmap.close();}}
   }catch(err){errors.push(f.name+": "+err.message);}
  }
  if(token!==serial)return;
  report=batchPreflight(packets,images,errors);resultView(report);exportButton.disabled=false;status.textContent="検査完了。原画は取り込んでいません。";
 }catch(err){if(token===serial)status.textContent="検査できませんでした。"+err.message;}
 finally{if(token===serial)$("pack-scan").disabled=false;}
});
exportButton.addEventListener("click",()=>{if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="inochi-learning-pack-preflight.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);});
function header(s,teacher){
 return '<div class="sheet-top"><div><div class="sheet-series">まなびたね / 失われたいのちの博物館</div><h2>'+e(s.title)+'</h2><p>'+e(s.theme)+'</p></div><div class="sheet-index">CASE '+String(s.number).padStart(2,"0")+'<br>'+(teacher?"教師用解説":"児童用ワーク")+'</div></div><p class="sheet-stamp">制作校正見本 ｜ 独立審査前・公開販売不可</p>';
}
const sourceList=s=>'<section class="sheet-sources"><h3>参照資料（台帳・博物館解説）</h3>'+s.records.map(r=>'<div><b>'+r.letter+'　'+e(r.institutionName)+'</b><br><a href="'+e(r.url)+'" target="_blank" rel="noopener noreferrer">'+e(r.url)+'</a></div>').join("")+'</section>';
function sheetFooter(s,teacher){return '<div class="sheet-footer"><span>資料整理の学習シミュレーション　/　実物の観察・発掘ではありません</span><span>'+String(s.number).padStart(2,"0")+' '+(teacher?"T":"S")+'</span></div>';}
function evidence(s){return '<div class="sheet-evidence">'+s.records.map(r=>'<section><h3><span class="sheet-letter">'+r.letter+'</span> '+e(r.taxon.name)+'</h3><strong>'+e(r.title)+'</strong><p>'+e(r.kindLabel)+' ／ '+e(r.identifierLabel)+'： '+e(r.identifier??"未確認")+'</p>'+(r.relatedIdentifier?'<p>関連番号： '+e(r.relatedIdentifier)+'</p>':'')+'<p>'+e(r.timeLabel||"収集時期")+'： '+e(r.time?.label||"今回は未確認")+'</p><p>'+e(r.description)+'</p><p class="sheet-limit"><b>資料の限界：</b> '+e(r.limit)+'</p></section>').join("")+'</div>';}
function student(s){return '<article class="learning-sheet student-sheet" data-sheet="'+e(s.id)+'-student">'+header(s,false)+'<p class="sheet-goal"><b>めあて：</b> '+e(s.teacher.goal)+'</p>'+evidence(s)+'<div class="sheet-questions">'+s.questions.map(q=>'<section class="sheet-question"><h3>Q'+q.number+'　'+e(q.prompt)+'</h3><p class="sheet-answer-space">根拠の資料　□ A　□ B　　説明の番号（　　　　）</p><ol class="sheet-options">'+q.choices.map((c,i)=>'<li>'+String(i+1)+'.　'+e(c)+'</li>').join("")+'</ol><p class="sheet-write-label">そう考えた理由：</p><div class="sheet-lines"><i></i><i></i></div></section>').join("")+'</div><section class="sheet-reflection"><h3>次の問い・振り返り</h3><p>'+e(s.notePrompt)+'</p><div class="sheet-lines"><i></i><i></i><i></i></div></section>'+sourceList(s)+sheetFooter(s,false)+'</article>';}
function teacher(s){
 const schedule=steps=>'<div class="sheet-schedule">'+steps.map(x=>'<div><b>'+x.minutes+'分</b>　'+e(x.label)+'</div>').join("")+'</div>';
 return '<article class="learning-sheet teacher-sheet" data-sheet="'+e(s.id)+'-teacher">'+header(s,true)+'<p class="sheet-goal"><b>学習目標：</b> '+e(s.teacher.goal)+'</p><section class="teacher-schedule"><h3>授業45分・家庭15分の展開例</h3><div class="sheet-evidence"><section><h4>教室で45分</h4>'+schedule(packSchedule.classSteps)+'</section><section><h4>家庭で15分</h4>'+schedule(packSchedule.homeSteps)+'</section></div></section><section class="teacher-answers"><h3>解答と根拠</h3>'+s.questions.map(q=>'<div class="teacher-answer"><h4>Q'+q.number+'　根拠 '+q.evidenceLetter+' ／ 説明 '+(q.correct+1)+'</h4><p><b>選ぶ説明：</b> '+e(q.choices[q.correct])+'</p><p>'+e(q.explanation)+'</p><p class="sheet-limit"><b>根拠の資料：</b> '+e(s.records.find(r=>r.id===q.recordId).title)+'　／　'+e(s.records.find(r=>r.id===q.recordId).limit)+'</p></div>').join("")+'</section><section class="teacher-notes"><h3>指導上のポイント</h3><p><b>つまずき：</b> '+e(s.teacher.misconception)+'</p><p><b>振り返りの例：</b> '+e(s.teacher.example)+'</p><p><b>発展：</b> '+e(s.teacher.extension)+'</p><h3>見取り（自由記述の例を唯一の正解にしない）</h3><p>□ 根拠の資料を選べる　□ 説明と資料の関係を述べられる　□ 資料の限界や次の問いを挙げられる</p><p>自動採点・点数化はしません。児童の言葉をもとに対話し、正確な情報を資料で確かめます。</p></section>'+sourceList(s)+sheetFooter(s,true)+'</article>';
}
function renderSheets(){
 const all=learningSheets(),chosen=all.find(s=>s.id===selected);
 $("pack-lessons").innerHTML=all.map(s=>'<button type="button" data-pack-lesson="'+e(s.id)+'" aria-pressed="'+(s.id===selected)+'">CASE '+s.number+'　'+e(s.title)+'</button>').join("");
 for(const b of $("pack-modes").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.packMode===mode));
 pages.innerHTML=mode==="all"?all.map(s=>student(s)+teacher(s)).join(""):mode==="teacher"?teacher(chosen):student(chosen);
}
$("pack-lessons").addEventListener("click",ev=>{const b=ev.target.closest("[data-pack-lesson]");if(!b)return;selected=b.dataset.packLesson;if(mode==="all")mode="student";renderSheets();$("pack-lessons").querySelector('[data-pack-lesson="'+selected+'"]')?.focus({preventScroll:true});});
$("pack-modes").addEventListener("click",ev=>{const b=ev.target.closest("[data-pack-mode]");if(!b)return;mode=b.dataset.packMode;renderSheets();});
$("pack-print").addEventListener("click",async()=>{await document.fonts.ready;window.print();});
window.addEventListener("pagehide",()=>{serial++;report=null;});
renderSheets();
