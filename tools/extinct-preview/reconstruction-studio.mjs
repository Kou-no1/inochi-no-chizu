import {reconstructionPlans,reconstructionPlan,makeArtReviewPacket,productionBriefMarkdown,MAX_ART_BYTES} from "./reconstruction-plans.mjs";
import {inspectArtFile} from "./reconstruction-raster.mjs";
const root=document.getElementById("studio");
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const e=esc,drafts=new Map(),states=["unchecked","needs-revision","checked-in-draft"],labels=["未確認","要修正","仮校正済み"];
let selected=reconstructionPlans[0].id,serial=0;
function draft(id=selected){if(!drafts.has(id))drafts.set(id,{file:null,preview:null,checks:{},notes:"",generation:"",sourceSize:"",upscale:"",status:"原画未選択"});return drafts.get(id);}
function download(name,contents,mime){
 const url=URL.createObjectURL(new Blob([contents],{type:mime}));
 const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
document.getElementById("studio-briefs").addEventListener("click",()=>download("inochi-reconstruction-briefs.md",productionBriefMarkdown(),"text/markdown;charset=utf-8"));
function field(id,label,value,placeholder=""){
 return '<label for="studio-'+id+'">'+e(label)+'</label><textarea id="studio-'+id+'" data-studio-field="'+id+'" maxlength="1200" rows="2" placeholder="'+e(placeholder)+'">'+e(value)+'</textarea>';
}
function render(){
 const p=reconstructionPlan(selected),d=draft(),packet=d.file?makeArtReviewPacket(selected,d):null;
 const choices=reconstructionPlans.map((p,i)=>'<button type="button" data-studio-taxon="'+e(p.id)+'" aria-pressed="'+(selected===p.id)+'"><span class="eyebrow">PLATE '+String(i+1).padStart(2,"0")+'</span><strong>'+e(p.name)+'</strong><small>'+e(p.scientific)+'</small><small>'+(drafts.get(p.id)?.file?"原画仮確認中":"制作指示のみ")+'</small></button>').join("");
 const refs=p.sourceRefs.map(s=>'<li><a href="'+e(s.url)+'" target="_blank" rel="noopener noreferrer">'+e(s.institution)+'：'+e(s.title)+'</a></li>').join("");
 const checks=p.targets.map(t=>'<article class="studio-check"><h3>'+e(t.label)+'</h3><p>'+e(t.guide)+'</p><div class="studio-check-buttons" role="group" aria-label="'+e(t.label)+'">'+states.map((v,i)=>'<button type="button" data-studio-check="'+e(t.id)+'" data-studio-value="'+v+'" aria-pressed="'+((d.checks[t.id]||"unchecked")===v)+'"'+(d.file?"":" disabled")+'>'+labels[i]+'</button>').join("")+'</div></article>').join("");
 root.innerHTML='<section class="panel"><h2>1　制作する分類群を選ぶ</h2><div class="studio-choices" role="group" aria-label="分類群">'+choices+'</div></section><section class="panel studio-brief"><span class="eyebrow">PRODUCTION BRIEF / NOT APPROVED</span><h2>'+e(p.name)+'</h2><p class="scientific">'+e(p.scientific)+'</p><h3>構図</h3><p>'+e(p.pose)+'</p><p class="notice">'+e(p.unknown)+'</p><h3>参照資料</h3><ul class="sources">'+refs+'</ul><details><summary>個別の画像生成指示</summary><pre>'+e(p.prompt)+'</pre></details><button type="button" data-studio-prompt>この分類群の制作指示を保存</button></section><section class="panel"><h2>2　原画ファイルを確認する</h2><p>静止画PNG・JPEG・WebP、20 MiB以内。横3:2を目安に、2400×1600 px以上の納品を目標とします。実際の生成解像度と拡大履歴は別途記録します。異なる原画に差し替えると、その候補の仮校正欄は初期化されます。</p><label for="studio-file">制作した原画を選ぶ（自動アップロードなし）</label><input id="studio-file" type="file" accept="image/png,image/jpeg,image/webp"><p class="studio-status" role="status" aria-live="polite">'+e(d.status)+'</p><div class="studio-preview">'+(d.preview?'<img src="'+e(d.preview)+'" alt="選択した未承認の生成復元画候補。">':'<p>未制作・原画未選択<br>ここに確認した候補原画を表示します。</p>')+'</div><p class="muted">候補原画・生成復元画。実物写真ではありません。</p>'+(packet?'<dl class="specimen-meta"><div><dt>ファイル</dt><dd>'+e(d.file.name)+'</dd></div><div><dt>画像寸法</dt><dd>'+d.file.width+' × '+d.file.height+' px</dd></div><div><dt>A4内の画像枠（164×110 mm）</dt><dd>'+packet.printResolution.printWidthMm+' × '+packet.printResolution.printHeightMm+' mm</dd></div><div><dt>計算上の印刷解像度</dt><dd>'+packet.printResolution.ppi+' PPI ／ '+(packet.printResolution.meetsTarget?"寸法・比率目安を満たす":"寸法または比率目安を満たさない")+'</dd></div><div><dt>SHA-256</dt><dd class="studio-hash">'+e(d.file.sha256)+'</dd></div></dl><p class="muted">'+e(packet.printResolution.warning)+'</p><button type="button" data-studio-clear>この原画と仮校正を解除</button>':"")+'</section><section class="panel"><h2>3　形態・制作履歴の仮校正</h2><p class="studio-count" role="status">仮校正済み '+p.targets.filter(t=>d.checks[t.id]==="checked-in-draft").length+' / '+p.targets.length+'。独立科学審査とは別です。</p><div class="studio-checks">'+checks+'</div><div class="studio-fields">'+field("generation","生成・作成の方法、モデル・版、作成日",d.generation,"使用した生成ツール、日付など")+field("sourceSize","元の生成解像度",d.sourceSize,"例：1536 × 1024 px。未確認なら未確認")+field("upscale","拡大・加工履歴と使用素材",d.upscale,"例：拡大なし。権利・素材確認状況")+field("notes","修正点・不確実性・独立審査への引継ぎ",d.notes,"確かめた資料・必要な修正など")+'</div><button type="button" data-studio-export'+(packet?"":" disabled")+'>候補原画の校正記録をJSON保存</button><p class="notice">全項目を仮校正済みにしても科学・権利は審査待ちのままです。公開・販売フラグはfalse、画像パスは未採用です。</p></section>';
}
function discard(d){if(d.preview)URL.revokeObjectURL(d.preview);d.preview=null;d.file=null;d.checks={};d.notes="";d.generation="";d.sourceSize="";d.upscale="";d.status="原画未選択";}
root.addEventListener("click",ev=>{
 const b=ev.target.closest("button");if(!b||b.disabled)return;const d=draft(),p=reconstructionPlan(selected),{studioTaxon,studioCheck,studioValue}=b.dataset;
 if(studioTaxon&&reconstructionPlan(studioTaxon)){serial++;if(d.status==="画像を検査しています。")d.status=d.file?"前の確認済み候補を保持":"原画未選択";selected=studioTaxon;render();root.querySelector('[data-studio-taxon="'+selected+'"]')?.focus({preventScroll:true});return;}
 if(studioCheck&&d.file&&p.targets.some(t=>t.id===studioCheck)&&states.includes(studioValue)){
  d.checks[studioCheck]=studioValue;render();root.querySelector('[data-studio-check="'+studioCheck+'"][data-studio-value="'+studioValue+'"]')?.focus({preventScroll:true});return;
 }
 if(b.hasAttribute("data-studio-clear")){serial++;discard(d);render();root.querySelector("#studio-file")?.focus();return;}
 if(b.hasAttribute("data-studio-prompt")){download("inochi-"+p.id+"-brief.txt",p.prompt+"\n\n参照資料：\n"+p.sourceRefs.map(s=>s.title+" "+s.url).join("\n"),"text/plain;charset=utf-8");return;}
 if(b.hasAttribute("data-studio-export")&&d.file){download("inochi-"+selected+"-art-review.json",JSON.stringify(makeArtReviewPacket(selected,d),null,2),"application/json;charset=utf-8");}
});
root.addEventListener("input",ev=>{
 const f=ev.target.dataset.studioField;if(!["generation","sourceSize","upscale","notes"].includes(f))return;
 draft()[f]=ev.target.value.slice(0,1200);
});
root.addEventListener("change",async ev=>{
 if(ev.target.id!=="studio-file")return;
 const file=ev.target.files?.[0];if(!file)return;
 const id=selected,d=draft(),token=++serial;
 d.status="画像を検査しています。";root.querySelector(".studio-status").textContent=d.status;
 let image;
 try{
  if(file.size>MAX_ART_BYTES)throw Error("20 MiB以内の画像を選んでください。");
  image=await inspectArtFile(file);
  if(token!==serial||id!==selected)return;
  const old=d.file?.sha256;
  if(old&&old!==image.file.sha256){discard(d);}
  if(d.preview)URL.revokeObjectURL(d.preview);
  d.file=image.file;d.preview=URL.createObjectURL(new Blob([file],{type:image.file.mime}));d.status="寸法・画像デコード・SHA-256確認済み（仮校正用）";
 }catch(error){if(token===serial&&id===selected)d.status="画像を採用できませんでした。"+error.message+(d.file?" 前の候補を保持しています。":"");}
 finally{image?.bitmap.close();if(token===serial&&id===selected)render();}
});
window.addEventListener("pagehide",()=>{serial++;for(const d of drafts.values())discard(d);});
render();
