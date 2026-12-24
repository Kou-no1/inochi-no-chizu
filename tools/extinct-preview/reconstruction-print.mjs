import {reconstructionPlans,MAX_ART_BYTES} from "./reconstruction-plans.mjs";
import {planPrintBatch,assertUniquePrintCandidates,MAX_PRINT_BATCH_FILES,MAX_BATCH_BYTES} from "./print-batch-intake.mjs";
import {inspectArtFile} from "./reconstruction-raster.mjs";
import {MAX_PACKET_BYTES,parseReviewPacket,bindPrintCandidate,printPlates,PRINT_LAYOUTS} from "./reconstruction-print-model.mjs";
const editor=document.getElementById("print-editor"),pages=document.getElementById("print-pages"),status=document.getElementById("print-status");
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const e=esc,candidates=new Map(),previews=new Map();
let selected=reconstructionPlans[0].id,serial=0,packetFile=null,artFile=null,allMode=false,layout="large",missingMode="placeholder";
function renderEditor(){
 editor.innerHTML='<div class="print-taxa" role="group" aria-label="図鑑の分類群">'+reconstructionPlans.map((p,i)=>'<button type="button" data-print-taxon="'+e(p.id)+'" aria-pressed="'+(p.id===selected)+'"><strong>'+String(i+1).padStart(2,"0")+' '+e(p.name)+'</strong><small>'+(candidates.has(p.id)?"原画と記録を照合済み":"原画未登録")+'</small></button>').join("")+'</div><label for="proof-packet">校正JSON</label><input type="file" id="proof-packet" accept=".json,application/json"><label for="proof-art">同じ候補の原画</label><input type="file" id="proof-art" accept="image/png,image/jpeg,image/webp"><button type="button" id="proof-bind">2ファイルを照合・見本に反映</button>';
}
function evidenceHtml(p){
 const card=p.evidenceCard;
 const number=s=>card.sources.findIndex(x=>x.id===s.id)+1;
 const lines='<div class="plate-note-lines" aria-hidden="true"><i></i><i></i><i></i></div>';
 return '<section class="plate-evidence-card"><h3>資料から探究する（原画未制作）</h3><p>このページには復元画・標本画像を掲載していません。資料の記述をもとに考えます。</p><div class="plate-evidence-records">'+card.evidence.map(r=>'<p>'+e(r.text)+' <span class="evidence-ref">[資料'+number(r.source)+']</span></p>').join("")+'</div>'+(card.catalogue.length?'<h3>標本の記録を確認する</h3>'+card.catalogue.map(r=>'<p><b>'+e(r.title)+'</b><br>'+e(r.identifierLabel)+'：'+e(r.identifier??"未確認")+(r.relatedIdentifier?' ／ 関連番号：'+e(r.relatedIdentifier):"")+' <span class="evidence-ref">[資料'+number(r.source)+']</span><br>'+e(r.limit)+'</p>').join(""):"")+'<h3>記録の種類を区別しよう</h3>'+card.records.map(r=>'<p><b>'+e(r.date)+'</b>　'+e(r.label)+' <span class="evidence-ref">[資料'+number(r.source)+']</span></p>').join("")+'<h3>自分の言葉で説明する</h3><p>'+e(card.question)+'</p>'+lines+'<h3>資料だけでは決められないこと</h3><p>'+e(card.limit)+'</p><h3>参照資料</h3><ol>'+card.sources.map((s,i)=>'<li><b>'+ (i+1)+'. '+e(s.institution)+'</b> '+e(s.title)+'<br><span class="plate-url">'+e(s.url)+'</span></li>').join("")+'</ol></section>';
}
function plateHtml(p){
 if(p.evidenceCard)return '<article class="print-plate evidence-only-plate" data-plate="'+e(p.id)+'"><div class="plate-top"><div><span class="plate-overline">まなびたね　/　失われたいのちの博物館</span><h2>'+e(p.name)+'</h2><p class="plate-latin">'+e(p.scientific)+(p.rank==="subspecies"?" ／ 亜種名で掲載・分類説あり":"")+'</p></div><span class="plate-number">PLATE '+String(p.number).padStart(2,"0")+'</span></div><div class="plate-stamp">資料読解版・制作校正見本　｜　公開・販売不可</div>'+evidenceHtml(p)+'<div class="plate-footer"><span>科学・権利：独立審査前　／　原画未制作</span><span>'+String(p.number).padStart(2,"0")+' / 08</span></div></article>';
 const c=p.candidate,r=p.resolution,preview=previews.get(p.id),sources=p.sources.map((s,i)=>'<li><b>'+ (i+1)+'. '+e(s.institution)+'</b> '+e(s.title)+'<br><span class="plate-url">'+e(s.url)+'</span></li>').join("");
 return '<article class="print-plate '+(p.layout==="compact"?"compact-plate":"large-plate")+'" data-plate="'+e(p.id)+'"><div class="plate-top"><div><span class="plate-overline">まなびたね　/　失われたいのちの博物館</span><h2>'+e(p.name)+'</h2><p class="plate-latin">'+e(p.scientific)+(p.rank==="subspecies"?" ／ 亜種名で掲載・分類説あり":"")+'</p></div><span class="plate-number">PLATE '+String(p.number).padStart(2,"0")+'</span></div><div class="plate-stamp">制作・印刷校正見本　｜　公開・販売不可</div><div class="plate-art"><div class="plate-frame">'+(c&&preview?'<img src="'+e(preview)+'" alt="未承認の生成復元画候補">':'<div class="plate-placeholder"><strong>原画未制作・未登録</strong><span>制作後に原画と校正記録を照合します。</span></div>')+'</div><p class="plate-caption">'+(c?"生成復元画候補（実物写真ではありません）・ "+c.file.width+" × "+c.file.height+" px ／ 計算上 "+r.ppi+" PPI（"+r.printWidthMm+" × "+r.printHeightMm+" mmに配置）":"原画枠 "+p.frame.width+" × "+p.frame.height+" mm（実寸ではない）")+'</p><p class="plate-art-status">'+e(p.artStatus)+'</p></div><div class="plate-info"><section><h3>資料で分かること</h3><p>'+e(p.summary)+'</p><p><b>過去の広域分布：</b>'+e(p.region)+'</p></section><section><h3>記録を読み解く</h3>'+p.records.map(r=>'<p><b>'+e(r.date)+'</b>　'+e(r.label)+'</p>').join("")+'</section></div><section class="plate-uncertainty"><h3>復元上の不確実性</h3><p>'+e(p.uncertainty)+'</p></section><section class="plate-question"><h3>探究の問い</h3><p>'+e(p.question)+'</p><p class="plate-targets">資料の確認ポイント：'+e(p.targets.join("・"))+'</p></section>'+(p.layout==="compact"?'<section class="plate-notes"><h3>探究メモ</h3><p>図版から気づいたこと（推定を含む）と、原資料で次に確かめたいことを書こう。</p><div class="plate-note-lines" aria-hidden="true"><i></i><i></i><i></i></div></section>':'')+'<section class="plate-sources"><h3>参照資料（原画の転載元ではありません）</h3><ol>'+sources+'</ol></section><div class="plate-footer"><span>科学・権利：独立審査前　／　正式な評価原典は要確認</span><span>'+String(p.number).padStart(2,"0")+' / 08</span></div></article>';
}
function renderPages(){pages.innerHTML=printPlates(allMode?undefined:[selected],candidates,layout,missingMode).map(plateHtml).join("");}
function resetInputs(){packetFile=null;artFile=null;}
function release(id){if(previews.has(id))URL.revokeObjectURL(previews.get(id));previews.delete(id);candidates.delete(id);}
function select(id){serial++;selected=id;allMode=false;resetInputs();renderEditor();renderPages();status.textContent=candidates.has(id)?"照合済み候補を表示中。独立審査前です。":"校正記録と原画を選択してください。";}
editor.addEventListener("change",ev=>{if(ev.target.id==="proof-packet"){serial++;packetFile=ev.target.files?.[0]||null;}if(ev.target.id==="proof-art"){serial++;artFile=ev.target.files?.[0]||null;}});
editor.addEventListener("click",async ev=>{
 const b=ev.target.closest("button");if(!b)return;
 if(b.dataset.printTaxon&&reconstructionPlans.some(p=>p.id===b.dataset.printTaxon)){select(b.dataset.printTaxon);editor.querySelector('[data-print-taxon="'+selected+'"]')?.focus({preventScroll:true});return;}
 if(b.id!=="proof-bind")return;
 const id=selected,token=++serial,pf=packetFile,af=artFile;let image;
 status.textContent="2ファイルを検査しています。";
 try{
  if(!pf||!af||pf.size>MAX_PACKET_BYTES)throw Error("校正JSONと同じ原画の両方を選んでください。");
  const packet=parseReviewPacket(await pf.text());
  if(packet.entryId!==id)throw Error("分類群が異なる校正記録です。");
  image=await inspectArtFile(af);const candidate=bindPrintCandidate(id,packet,image.file);
  if(token!==serial||selected!==id)return;
  const proposed=new Map(candidates);proposed.set(id,candidate);assertUniquePrintCandidates(proposed);
  const url=URL.createObjectURL(new Blob([af],{type:image.file.mime}));
  release(id);candidates.set(id,candidate);previews.set(id,url);resetInputs();renderEditor();renderPages();status.textContent="2ファイルの照合に成功しました。独立審査前の印刷見本です。";
 }catch(err){if(token===serial&&selected===id)status.textContent="反映できませんでした。"+err.message+(candidates.has(id)?" 前の候補は保持しています。":"");}
 finally{image?.bitmap.close();}
});
const batchInput=document.getElementById("print-batch-files"),batchButton=document.getElementById("print-batch-bind");
batchInput.addEventListener("change",()=>{serial++;status.textContent=batchInput.files.length+"ファイルを選択しました。一括照合ボタンを押してください。";});
batchButton.addEventListener("click",async()=>{
 const token=++serial,files=[...batchInput.files],rawPackets=[],images=[],byHash=new Map(),pendingUrls=new Map();
 status.textContent="一括照合を開始します。";
 try{
  if(!files.length||files.length>MAX_PRINT_BATCH_FILES||files.reduce((n,f)=>n+f.size,0)>MAX_BATCH_BYTES)throw Error("最大8組・容量上限内の原画と校正JSONを選んでください。");
  for(const [i,file] of files.entries()){
   if(token!==serial)return;
   status.textContent="端末内で照合中 "+(i+1)+" / "+files.length;
   if(/\.json$/i.test(file.name)||file.type==="application/json"){
    if(file.size>MAX_PACKET_BYTES)throw Error("校正JSONの容量が大きすぎます。");
    rawPackets.push(await file.text());
   }else{
    if(file.size>MAX_ART_BYTES)throw Error("原画は20 MiB以内にしてください。");
    let image;try{image=await inspectArtFile(file);images.push(image.file);byHash.set(image.file.sha256,file);}finally{image?.bitmap.close();}
   }
  }
  if(token!==serial)return;
  const plan=planPrintBatch(rawPackets,images,candidates);
  for(const {id,candidate} of plan.additions)pendingUrls.set(id,URL.createObjectURL(new Blob([byHash.get(candidate.file.sha256)],{type:candidate.file.mime})));
  if(token!==serial)return;
  // Commit only after every candidate and object URL has been prepared.
  for(const {id,candidate} of plan.additions){candidates.set(id,candidate);previews.set(id,pendingUrls.get(id));}
  pendingUrls.clear();batchInput.value="";resetInputs();allMode=true;
  renderEditor();renderPages();
  status.textContent="一括照合成功：新規 "+plan.additions.length+"件、同一記録 "+plan.unchanged+"件。現在 "+plan.totalAfter+" / 8件。独立審査前です。";
 }catch(err){if(token===serial)status.textContent="一括反映を中止しました。"+err.message+" 前の候補は保持しています。";}
 finally{for(const url of pendingUrls.values())URL.revokeObjectURL(url);}
});
const layoutGroup=document.getElementById("print-layouts");
layoutGroup.addEventListener("click",ev=>{
 const b=ev.target.closest("[data-print-layout]"),id=b?.dataset.printLayout;
 if(!id||!Object.hasOwn(PRINT_LAYOUTS,id)||id===layout)return;
 layout=id;
 for(const button of layoutGroup.querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.printLayout===layout));
 renderPages();
});
const missingGroup=document.getElementById("print-missing-modes");
missingGroup.addEventListener("click",ev=>{
 const b=ev.target.closest("[data-missing-mode]"),id=b?.dataset.missingMode;
 if(!["placeholder","evidence"].includes(id)||id===missingMode)return;
 missingMode=id;
 for(const button of missingGroup.querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.missingMode===missingMode));
 renderPages();
});
document.getElementById("print-clear").addEventListener("click",()=>{release(selected);select(selected);status.textContent="候補を解除しました。元ファイルは変更しません。";});
async function print(all){
 serial++;resetInputs();renderEditor();allMode=all;renderPages();
 try{await Promise.all([...pages.querySelectorAll("img")].map(img=>img.decode()));await document.fonts.ready;window.print();}
 catch{status.textContent="画像を表示できないため印刷を中止しました。";}
}
document.getElementById("print-current").addEventListener("click",()=>print(false));
document.getElementById("print-all").addEventListener("click",()=>print(true));
window.addEventListener("pagehide",()=>{serial++;for(const id of [...previews.keys()])release(id);});
select(selected);
