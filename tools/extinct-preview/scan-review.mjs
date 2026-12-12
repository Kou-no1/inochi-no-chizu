import {scanCandidate,MAX_SCAN_BYTES,verifyScanBytes} from "./scan-candidate.mjs";
const $=id=>document.getElementById(id),input=$("scan-input"),stage=$("scan-stage"),status=$("scan-status"),proof=$("scan-proof"),controls=[...document.querySelectorAll("[data-scan-control]")];
$("scan-original").href=scanCandidate.objectUrl;$("scan-file").href=scanCandidate.fileUrl;
$("scan-meta").textContent=scanCandidate.institution+" ／ "+scanCandidate.title+" ／ "+scanCandidate.licenseLabel+"。複数の学名が登録されています。";
let viewport=null,serial=0;
function release(){
 viewport?.dispose();viewport=null;controls.forEach(b=>b.disabled=true);
 const p=document.createElement("p");p.textContent="確認済みファイルを選ぶと表示します。";stage.replaceChildren(p);proof.hidden=true;proof.textContent="";
}
function clear(){serial++;release();input.value="";status.textContent="ファイル未選択";}
$("scan-clear").addEventListener("click",clear);
controls.forEach(b=>b.addEventListener("click",()=>viewport?.move(b.dataset.scanControl)));
input.addEventListener("change",async()=>{
 const id=++serial;release();
 const file=input.files?.[0];if(!file){status.textContent="ファイル未選択";return;}
 status.textContent="ファイルを確認しています。";
 try{
  if(file.size>MAX_SCAN_BYTES||file.size!==scanCandidate.expectedBytes)throw Error("指定候補の容量と一致しません。");
  const bytes=await file.arrayBuffer(),verified=await verifyScanBytes(bytes);
  if(id!==serial)return;
  // Import the local, pinned development dependency only after bytes match.
  let module;try{module=await import("./scan-viewport.mjs");}catch{throw Error("ローカルの3D表示ライブラリを準備できません。公式3Dページで確認してください。");}
  if(id!==serial)return;
  const temp=document.createElement("div");temp.className="scan-stage-inner";stage.replaceChildren(temp);
  const next=await module.mountScanViewport(temp,bytes);
  if(id!==serial){next.dispose();return;}
  viewport=next;controls.forEach(b=>b.disabled=false);
  status.textContent="指定バイト列と構造を確認しました。形状確認用に表示中（科学・権利審査前）。";
  proof.textContent=scanCandidate.identifier+"\nSHA-256: "+verified.sha256+"\n容量: "+verified.bytes.toLocaleString("ja-JP")+" bytes\n頂点参照数: "+verified.vertices.toLocaleString("ja-JP")+"\n実寸・分類・販売の承認ではありません。";proof.hidden=false;
 }catch(error){
  if(id!==serial)return;
  release();status.textContent="表示できませんでした。"+(error?.message||"モデルの確認に失敗しました。");input.value="";
 }
});
window.addEventListener("pagehide",()=>{serial++;release();});
