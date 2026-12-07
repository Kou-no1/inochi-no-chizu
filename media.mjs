import {localMedia} from "./local-media.mjs";
export const resolvedMedia=e=>localMedia[e?.id]||e?.media||{};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const link=(u,t)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>';
export const hasPhoto=e=>{const m=resolvedMedia(e);return m.status==="licensed-reference"&&Boolean(m.url&&m.source&&m.author&&m.licenseUrl);};
export const hasLocalPhoto=e=>Boolean(resolvedMedia(e).local);
export function filterByMedia(entries,mode=""){const present=entries.filter(hasPhoto),missing=entries.filter(e=>!hasPhoto(e));return mode==="photo"?present:mode==="missing"?missing:[...present,...missing];}
export function mediaCounts(entries){const photo=entries.filter(hasPhoto).length;return {total:entries.length,photo,missing:entries.length-photo,local:entries.filter(hasLocalPhoto).length};}
export function mediaBadge(e){return '<span class="tag">'+(hasPhoto(e)?"写真あり":"画像準備中")+'</span>';}
const placeholder='<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 37Q32 7 49 37M19 43Q32 21 45 43M32 13V51" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="32" cy="32" r="4" fill="currentColor"/></svg>';
export function renderPhoto(e,{eager=false,placeholderIcon=placeholder,preferZoom=false}={}){
 const m=resolvedMedia(e),ok=hasPhoto(e),url=preferZoom&&m.zoomUrl?m.zoomUrl:m.url;return '<div class="photo '+(ok?"":"missing")+'"><div class="placeholder">'+placeholderIcon+'<span>'+(ok?"写真を読み込めません":"写真・精細画を準備中")+'</span></div>'+(ok?'<img src="'+esc(url)+'"'+(preferZoom&&m.local&&m.url!==url?' data-photo-fallback="'+esc(m.url)+'"':"")+' alt="'+esc(m.subject||e.name)+"（"+esc(m.kind)+'）" loading="'+(eager?"eager":"lazy")+'" decoding="async" referrerpolicy="no-referrer">':'')+'</div>';
}
export function renderCredit(e){const m=resolvedMedia(e);return hasPhoto(e)?'<div class="credit">'+esc(m.kind)+(m.subject?"・"+esc(m.subject):"")+' / '+link(m.source,m.author+"・Wikimedia Commons")+' / '+link(m.licenseUrl,m.license)+' / '+esc(m.changes)+(m.local?' <span class="offline-photo-label">端末保存対応</span>':"")+'</div>':'<div class="credit">実物と利用条件を確認した画像を準備中。</div>';}
export function zoomButton(e){return hasPhoto(e)?'<button type="button" class="secondary zoom-open" data-media-zoom="'+esc(e.id)+'">写真を拡大して観察</button>':"";}
export function wirePhotos(root){root.querySelectorAll(".photo img").forEach(img=>{if(img.dataset.wired)return;img.dataset.wired="1";const fail=()=>{if(img.dataset.photoFallback&&!img.dataset.photoRetried){img.dataset.photoRetried="1";img.src=img.dataset.photoFallback;img.parentElement.classList.add("photo-lowres");return;}img.hidden=true;img.parentElement.classList.add("missing");};img.addEventListener("error",fail);if(img.complete&&!img.naturalWidth)fail();});}
export function installViewer(entries){
 const d=document.createElement("dialog");d.className="media-viewer";d.id="media-viewer";d.setAttribute("aria-labelledby","media-viewer-title");document.body.append(d);
 let factor=1,trigger=null;const setScale=(v)=>{factor=v;const img=d.querySelector(".zoom-image");if(img)img.style.width=(factor*100)+"%";d.querySelectorAll("[data-scale]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.scale)===factor)));};
 d.addEventListener("click",ev=>{const b=ev.target.closest("[data-scale]");if(b){setScale(Number(b.dataset.scale));}});
 d.addEventListener("close",()=>{trigger?.focus({preventScroll:true});});
 document.addEventListener("click",ev=>{const button=ev.target.closest("[data-media-zoom]");if(!button)return;const e=entries.find(x=>x.id===button.dataset.mediaZoom);if(!hasPhoto(e))return;trigger=button;factor=1;
 const m=resolvedMedia(e);d.innerHTML='<div class="viewer-head"><h2 id="media-viewer-title">'+esc(e.name)+'｜写真観察</h2><form method="dialog"><button class="secondary" aria-label="写真観察を閉じる" autofocus>閉じる ×</button></form></div><div class="viewer-toolbar"><span>拡大倍率</span>'+[1,1.5,2].map(n=>'<button type="button" class="chip" data-scale="'+n+'" aria-pressed="'+(n===1)+'">'+n+'倍</button>').join("")+'</div><div class="viewer-scroll" tabindex="0" aria-label="拡大写真。スクロールして観察"><img class="zoom-image" referrerpolicy="no-referrer" src="'+esc(m.zoomUrl||m.url)+'" alt="'+esc(m.subject||e.name)+'"><p class="viewer-error" role="status" hidden>写真を読み込めません。通信状況をご確認ください。</p></div>'+renderCredit(e)+'<p class="muted">拡大して体の特徴を観察できます。図鑑の写真だけで生物の安全性や食用可否を判断しないでください。</p>';
 const img=d.querySelector(".zoom-image"),message=d.querySelector(".viewer-error");let fallback=false;const onError=()=>{if(!fallback&&m.local&&m.url&&m.url!==m.zoomUrl){fallback=true;message.textContent="拡大用写真が未保存です。一覧用の写真を表示しています。";message.hidden=false;img.src=m.url;return;}img.hidden=true;message.textContent="写真を読み込めません。通信状況をご確認ください。";message.hidden=false;};img.addEventListener("error",onError);if(img.complete&&!img.naturalWidth)onError();d.showModal();setScale(1);
 });
}
