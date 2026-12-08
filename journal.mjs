import {species} from "./data.mjs";
import {hasPhoto,renderPhoto,renderCredit,wirePhotos,zoomButton} from "./media.mjs";
import {JOURNAL_KEY,MAX_RECORDS,MAX_FIELD,BACKUP_LIMIT,readJournal,makeJournalRecord,appendJournal,removeJournalRecord,journalText,snapshotBackup,inspectBackup,backupKeys} from "./journal-model.mjs";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const btn=(route,label,cls="secondary")=>'<button class="'+cls+'" type="button" data-page="'+esc(route)+'">'+esc(label)+'</button>';
const fmt=d=>new Date(d).toLocaleString("ja-JP");
function downloadText(text,name,type){
 const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement("a");
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function head(title,desc){return '<section class="journal-head"><span class="museum-overline">MY NATURE RESEARCH</span><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p><div class="inline-actions">'+btn("map","ホームへ")+btn("notes","発見図鑑・従来の研究ノート")+'</div></section>';}
function recordCard(r){
 return '<article class="panel journal-record"><header><h3>'+esc(r.speciesName)+'</h3><p class="muted">'+esc(fmt(r.createdAt))+'</p></header>'+[["資料で分かったこと",r.fact],["自分の考え",r.thought],["次に調べたいこと",r.question]].filter(([,v])=>v).map(([label,value])=>'<section><h4>'+label+'</h4><p>'+esc(value)+'</p></section>').join("")+'<p class="journal-catalog-source">記録時の図鑑資料：'+esc(r.catalogSource)+'</p><div class="inline-actions">'+(species.some(s=>s.id===r.speciesId)?btn("detail/"+r.speciesId,"図鑑で確かめる"):"")+'<button class="secondary" type="button" data-journal-export="'+esc(r.id)+'">この記録を保存</button></div><details><summary>記録管理</summary><button class="secondary" type="button" data-journal-delete="'+esc(r.id)+'">この探究手帳の記録を削除</button></details></article>';
}
export function renderJournal(main,speciesId,storage){
 const e=species.find(s=>s.id===speciesId),state=readJournal(storage);
 const records=state.ok?[...state.value.records].reverse():[];
 main.innerHTML=head("わたしの探究手帳","見つけた事実、自分の考え、次の問いを分けて、自分だけの研究を残そう。")+
 '<p class="journal-privacy">名前・学校名・希少種の詳しい発見場所は書かないでね。記録は端末内だけに保存します。</p>'+
 '<section class="panel journal-picker"><h2>1　調べる生き物を選ぶ</h2><label for="journal-search">生き物の名前をさがす</label><input id="journal-search" type="search" maxlength="100" placeholder="例：ライチョウ"><div class="journal-species-list" role="group" aria-label="生き物の選択"></div></section>'+
 (e?'<section class="panel journal-editor"><h2>2　'+esc(e.name)+'の探究を記録する</h2><div class="journal-specimen">'+(hasPhoto(e)?'<div>'+renderPhoto(e,{eager:true})+renderCredit(e)+zoomButton(e)+'</div>':"")+'<div><p>'+esc(e.easy)+'</p>'+btn("detail/"+e.id,"出典・図鑑を確認する")+'</div></div><form id="journal-form"><p class="muted">どれか一つから書けます。保存するまでは記録されません。</p><label for="journal-fact">資料で分かったこと（事実）</label><textarea id="journal-fact" name="fact" maxlength="'+MAX_FIELD+'" rows="3" placeholder="写真や資料から確かめたこと"></textarea><label for="journal-thought">自分の考え（予想・理由）</label><textarea id="journal-thought" name="thought" maxlength="'+MAX_FIELD+'" rows="3" placeholder="なぜだろう、どうなるだろう"></textarea><label for="journal-question">次に調べたいこと（問い）</label><textarea id="journal-question" name="question" maxlength="'+MAX_FIELD+'" rows="3" placeholder="もっと調べたいこと"></textarea><button class="primary" type="submit" '+(!state.ok?"disabled":"")+'>新しい探究記録を保存する</button><p class="journal-save-status" role="status"></p></form></section>':'<p class="muted">生き物を選ぶと、探究の記入欄が開きます。</p>')+
 '<section class="journal-history"><div class="section-title"><div><h2>3　これまでの探究</h2><p>'+records.length+' / '+MAX_RECORDS+'件。従来の研究ノートとは別の記録です。</p></div>'+btn("backup","学習記録をバックアップ")+'</div><p class="journal-history-status" role="status">'+(!state.ok?esc(state.error):"")+'</p><div class="journal-record-grid">'+(records.length?records.map(recordCard).join(""):'<p class="empty">'+(state.ok?"まだ探究記録がありません。":"保存状態を確認してください。")+'</p>')+'</div></section>';
 const query=main.querySelector("#journal-search"),list=main.querySelector(".journal-species-list");
 function picker(){
  const q=query.value.trim().normalize("NFKC").toLowerCase(),quick=["okinawa-rail","iriomote-cat","miyako-bitterling","japanese-ptarmigan","amami-ishikawa-frog","amami-rabbit"];
  const matches=q?species.filter(s=>[s.name,s.scientific,s.id,...(s.regions||[])].some(x=>String(x).normalize("NFKC").toLowerCase().includes(q))):quick.map(id=>species.find(s=>s.id===id)).filter(Boolean);
  list.innerHTML=matches.length?matches.slice(0,24).map(s=>'<button class="journal-choice" type="button" data-page="journal/'+esc(s.id)+'" aria-pressed="'+(s.id===e?.id)+'">'+(s.id===e?.id?"✓ ":"")+esc(s.name)+'</button>').join("")+(matches.length>24?'<p class="muted">検索結果の先頭24件です。名前を絞り込んでね。</p>':""):'<p class="muted">該当する生き物はありません。</p>';
 }
 query.addEventListener("input",picker);picker();wirePhotos(main);
 const form=main.querySelector("#journal-form");
 if(form)form.addEventListener("submit",ev=>{
  ev.preventDefault();const status=form.querySelector(".journal-save-status"),fields=Object.fromEntries(new FormData(form));
  if(!Object.values(fields).some(v=>String(v).trim())){status.textContent="どれか一つを書いてみよう。";return;}
  try{
   const id=globalThis.crypto?.randomUUID?.()||("note-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));
   const record=makeJournalRecord(e.id,fields,{id,createdAt:new Date().toISOString()}),result=appendJournal(storage,record);
   if(!result.ok){status.textContent=result.error;return;}
   renderJournal(main,e.id,storage);
   main.querySelector(".journal-save-status").textContent="新しい探究記録を保存しました。";
   main.querySelector(".journal-save-status").scrollIntoView({block:"nearest"});
  }catch{status.textContent="保存できませんでした。入力内容を確認してください。";}
 });
 for(const b of main.querySelectorAll("[data-journal-export]"))b.addEventListener("click",()=>{const r=records.find(x=>x.id===b.dataset.journalExport);if(r)downloadText(journalText([r]),"inochi-inquiry-"+r.id+".txt","text/plain;charset=utf-8");});
 for(const b of main.querySelectorAll("[data-journal-delete]"))b.addEventListener("click",()=>{
  if(!window.confirm("この探究手帳の記録1件だけを削除しますか？従来の研究ノートは変更しません。"))return;
  const result=removeJournalRecord(storage,b.dataset.journalDelete);
  if(result.ok){renderJournal(main,speciesId,storage);main.querySelector(".journal-history-status").textContent="この探究記録だけを削除しました。";}
  else main.querySelector(".journal-history-status").textContent=result.error;
 });
}
export function renderBackup(main,storage){
 main.innerHTML=head("学習記録のバックアップ","端末内の学習記録を、別の場所に保管できるJSONファイルにまとめます。")+
 '<section class="panel journal-backup"><h2>記録をファイルに保存する</h2><p>この操作は読み取り専用です。保存済みの記録を書き換えません。</p><ul>'+backupKeys.map(([,label])=>'<li>'+esc(label)+'</li>').join("")+'</ul><p class="notice">ファイルには手書きのノート内容も含まれます。家族・先生など信頼できる人と管理し、不特定多数に公開しないでください。ダウンロード画像、未保存の入力、端末間の同期データは含みません。</p><button class="primary" type="button" data-backup-download>JSONバックアップを保存する</button><p class="backup-status" role="status"></p></section><section class="panel journal-backup"><h2>保存したファイルを確認する</h2><p>バックアップの形式と項目を確認するだけです。復元・上書きは行いません。</p><label for="backup-file">JSONバックアップを選択（8MBまで）</label><input type="file" id="backup-file" accept=".json,application/json"><div class="backup-preview" role="status"></div></section>'+btn("journal","探究手帳へ戻る");
 const status=main.querySelector(".backup-status"),file=main.querySelector("#backup-file"),preview=main.querySelector(".backup-preview");
 main.querySelector("[data-backup-download]").addEventListener("click",()=>{
  try{
   const raw=snapshotBackup(storage,new Date().toISOString()),summary=inspectBackup(raw);
   if(!summary.stored){status.textContent="この端末に保存された学習記録が見つかりませんでした。";return;}
   downloadText(raw,"inochi-learning-backup-"+new Date().toISOString().slice(0,10)+".json","application/json");
   status.textContent=summary.stored+"種類の記録を含むバックアップのダウンロードを開始しました。保存先を確認してください。"+(summary.warnings?" 形式を確認できない記録も元の文字列のまま保持しています。":"");
  }catch{status.textContent="バックアップを作れませんでした。端末の保存設定やファイル容量を確認してください。";}
 });
 file.addEventListener("change",async()=>{
  const selected=file.files?.[0];preview.textContent="";if(!selected)return;
  try{
   if(selected.size>BACKUP_LIMIT)throw Error("too large");
   const report=inspectBackup(await selected.text());
   if(file.files?.[0]!==selected)return;
   preview.innerHTML='<p><strong>形式確認：'+esc(fmt(report.createdAt))+'</strong></p><p>'+report.stored+'種類の保存記録。'+report.warnings+'件は形式・版の確認が必要です。</p><div class="backup-rows">'+report.rows.map(r=>'<div><strong>'+esc(r.label)+'</strong><span>'+esc(r.state)+' / '+r.bytes+' bytes</span></div>').join("")+'</div><p>この端末の記録は変更していません。復元機能は未提供です。</p>';
  }catch{if(file.files?.[0]===selected)preview.textContent="対応するバックアップ形式ではないか、容量が上限を超えています。端末の記録は変更していません。";}
 });
}
