import {resolvedMedia} from "./media.mjs";
export function photoPlan(entries,group="all"){
 const rows=entries.filter(e=>group==="all"||(group==="danger"?Boolean(e.kind):group==="endemic"?!e.kind:false)).map(resolvedMedia).filter(m=>m.local&&m.variants?.card&&m.variants?.zoom);
 const unique=[...new Map(rows.map(m=>[m.variants.zoom.path,m])).values()];
 return {count:unique.length,cards:unique.map(m=>m.variants.card.path),zooms:unique.map(m=>m.variants.zoom.path),cardBytes:unique.reduce((a,m)=>a+m.variants.card.bytes,0),zoomBytes:unique.reduce((a,m)=>a+m.variants.zoom.bytes,0)};
}
export const mb=bytes=>(bytes/1_000_000).toFixed(1)+" MB";
let state={cards:[],zooms:[],available:false,busy:false,message:"端末保存の状態を確認中…",completed:0,total:0};
let panel=null,entries=[],statusToken=0;
const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const groups=[["endemic","固有種の図鑑"],["danger","危険生物の図鑑"],["all","全図鑑"]];
export function renderOfflinePanel(data){
 const p=photoPlan(data);
 return '<section class="panel offline-photo-info" id="offline-panel"><h2>オフラインでも観察しよう</h2><p>一覧用の写真は初回保存に含まれます。拡大用の高精細写真は、観察したときや下のボタンで保存できます。</p><div class="offline-storage-grid"><div><strong>'+p.count+'項目</strong><span>一覧用 '+mb(p.cardBytes)+'</span></div><div><strong>'+mb(p.zoomBytes)+'</strong><span>拡大用（任意保存）</span></div></div><div id="offline-actions"></div></section>';
}
function paint(){
 if(!panel?.isConnected)return;const target=panel.querySelector("#offline-actions");if(!target)return;
 const p=photoPlan(entries),c=new Set(state.cards),z=new Set(state.zooms),cards=p.cards.filter(x=>c.has(x)).length,zooms=p.zooms.filter(x=>z.has(x)).length;
 const previouslyFocused=document.activeElement?.dataset?.offline;
 target.innerHTML='<p class="offline-status" role="status" aria-live="polite">'+escape(state.message)+'</p><p class="muted">一覧用 '+(state.available?cards:"—")+' / '+p.count+'枚・拡大用 '+(state.available?zooms:"—")+' / '+p.count+'枚</p>'+(state.busy&&state.total?'<progress max="'+state.total+'" value="'+state.completed+'" aria-label="拡大画像保存の進み具合"></progress>':'')+'<div class="offline-options">'+groups.map(([g,label])=>{const plan=photoPlan(entries,g),todo=plan.zooms.filter(x=>!z.has(x)).length;return '<button type="button" class="secondary offline-option" data-offline="'+g+'" '+(!state.available||state.busy||!todo?"disabled":"")+'><strong>'+label+'</strong><small>'+plan.count+'項目 / '+mb(plan.zoomBytes)+'</small><span>'+(state.available&&!todo?"保存済み":"拡大用を保存")+'</span></button>';}).join("")+'</div><div class="inline-actions"><button class="secondary" data-offline="refresh" '+(state.busy?"disabled":"")+'>保存状況を確認</button><button class="secondary" data-offline="clear" '+(!state.available||state.busy||!zooms?"disabled":"")+'>拡大画像の保存を解除</button></div><p class="muted">学習記録は消えません。端末の空き容量やブラウザー設定によって保存が解除される場合があります。アプリ更新後は拡大写真の再保存が必要なことがあります。</p>';
 if(previouslyFocused)target.querySelector('[data-offline="'+previouslyFocused+'"]:not(:disabled)')?.focus({preventScroll:true});
}
function callWorker(type,paths=[],onProgress=()=>{}){
 return new Promise((resolve,reject)=>{
   const controller=navigator.serviceWorker?.controller;if(!controller){reject(Error("端末保存の準備ができていません。オンラインでページを開き直してください。"));return;}
   const channel=new MessageChannel();let timer;const finish=(fn,v)=>{clearTimeout(timer);channel.port1.close();fn(v);};
   const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>finish(reject,Error("端末保存の応答を確認できません。保存状況をもう一度確認してください。")),type==="PHOTO_SAVE"?60000:8000);};
   channel.port1.onmessage=e=>{const r=e.data||{};if(r.type==="progress"){arm();onProgress(r);return;}if(r.type==="done")finish(resolve,r);else if(r.type==="error")finish(reject,Error(r.error));};
   arm();controller.postMessage({type,paths},[channel.port2]);
 });
}
function apply(r){state.cards=Array.isArray(r.cards)?r.cards:[];state.zooms=Array.isArray(r.zooms)?r.zooms:[];state.available=true;}
async function refresh(){if(state.busy)return;const token=++statusToken;try{const r=await callWorker("PHOTO_STATUS");if(token!==statusToken||state.busy)return;apply(r);state.message=r.busy?"別の画面で画像を保存しています。":"端末保存の状態を確認しました。";}catch(e){if(token!==statusToken||state.busy)return;state.available=false;state.message=e.message;}paint();}
async function action(key){
 if(state.busy)return;
 if(key==="refresh"){await refresh();return;}
 if(key==="clear"&&!confirm("拡大用写真の端末保存を解除しますか？ 学習記録と一覧用写真は残ります。"))return;
 if(!state.available)return;
 const plan=photoPlan(entries,key),stored=new Set(state.zooms),todo=plan.zooms.filter(p=>!stored.has(p));
 state.busy=true;state.completed=0;state.total=key==="clear"?0:todo.length;state.message=key==="clear"?"拡大画像の保存を解除しています…":"拡大用の写真を保存しています…";statusToken++;paint();
 try{
   const r=await callWorker(key==="clear"?"PHOTO_CLEAR":"PHOTO_SAVE",todo,p=>{state.completed=p.completed;state.message=p.completed+" / "+p.total+"枚処理済み（未保存 "+p.failed+"枚）";paint();});apply(r);
   state.message=key==="clear"?"拡大画像の保存を解除しました。":r.failed?.length?r.failed.length+"枚を保存できませんでした。通信や空き容量を確認して再試行してください。":"選んだ拡大用写真を保存しました。";
 }catch(e){state.message=e.message;}
 finally{state.busy=false;state.total=0;paint();}
}
export function wireOfflinePanel(data){
 panel=document.querySelector("#offline-panel");entries=data;if(!panel)return;paint();panel.onclick=e=>{const b=e.target.closest("[data-offline]");if(b)action(b.dataset.offline);};refresh();
}
export function installOfflineEvents(){navigator.serviceWorker?.addEventListener("controllerchange",()=>{if(panel?.isConnected)refresh();});window.addEventListener("online",()=>{if(panel?.isConnected)refresh();});}
