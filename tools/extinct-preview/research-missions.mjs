// Phase109b: a catalogue-based simulation of post-excavation research.
// Every evidence card is drawn from the existing collection. No new specimen
// claims, fabricated excavation coordinates, media assets or persistent writes.
import {collectionRecords,collectionRecord} from "./specimen-collection.mjs";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export const researchCases=freeze([
 {id:"dodo-original-copy",title:"実物と複製を見分ける",theme:"ドードーの頭部資料",records:["dodo-original","dodo-casts"],questions:[
  {id:"dna",prompt:"保存された古い組織について調べるための資料はどちら？ その資料で何が言える？",recordId:"dodo-original",choices:["原標本の全身が残る","頭部の皮膚などの保存資料が研究に使われる","石こうの複製そのものに古いDNAがある"],correct:1,explanation:"原標本の保存組織は研究資料。全身の保存や複製中のDNAまでは示さない。"},
  {id:"copy",prompt:"他館との資料交換にも使われた資料はどちら？",recordId:"dodo-casts",choices:["頭部の石こう複製。原標本とは別","原標本の頭部すべて","複製も生物の実物の組織"],correct:0,explanation:"複製は形の学習に利用できるが、原標本の組織そのものではない。"}
 ],notePrompt:"原標本と複製で、調べられることがどう違うか考えよう。"},
 {id:"smilodon-fossil-copy",title:"化石と教育用模型を調べる",theme:"スミロドンの骨格資料",records:["smilodon-fossil","smilodon-cast"],questions:[
  {id:"bone",prompt:"更新世の骨格要素を含む収蔵記録を選ぼう。1949年は何の年？",recordId:"smilodon-fossil",choices:["全身が完全に保存された年","動物が生きていた地質年代","台帳に記された資料の収集年"],correct:2,explanation:"化石の地質年代と採集・収集の年代は別。完全骨格であるとも確定していない。"},
  {id:"media",prompt:"台帳メタデータと掲載画像の利用条件が異なる教育用資料を選ぼう。",recordId:"smilodon-cast",choices:["CC0なら掲載画像も自由に使える","複製資料であり画像は個別の条件を確認する","教育用複製なら実物と同じ測定値になる"],correct:1,explanation:"資料の種類、原標本との関係、画像の権利を別に確かめる。"}
 ],notePrompt:"化石と複製を使うとき、何を区別して記録する？"},
 {id:"collection-dates",title:"収集日と生存の時期を分ける",theme:"海辺の生き物の骨の資料",records:["auk-humerus","sea-cow-vertebra"],questions:[
  {id:"bird",prompt:"1887年7月23日の記録を含む骨資料を選び、その日付の意味を考えよう。",recordId:"auk-humerus",choices:["骨の収集日","絶滅が確定した日","生きていた個体の目撃日"],correct:0,explanation:"台帳にあるのは骨の収集日。生存した時期を直接示さない。"},
  {id:"sea",prompt:"1882年の収集記録を含む部分骨格を選ぼう。何が言える？",recordId:"sea-cow-vertebra",choices:["この種は1882年まで生きていた","1882年に骨が収集されたという記録がある","全ての骨の地質年代は1882年"],correct:1,explanation:"胸椎の収集時期とその個体の生存時期は別の情報。"}
 ],notePrompt:"資料の年代を確かめるには、どの種類の日付が必要？"},
 {id:"catalogue-labels",title:"標本ラベルの番号を調べる",theme:"フクロオオカミとニホンオオカミ",records:["thylacine-kahaku","wolf-kahaku"],questions:[
  {id:"skin",prompt:"剥製の展示記録を選ぼう。1747005はどんな番号？",recordId:"thylacine-kahaku",choices:["最後の個体の確定収蔵番号","生きていた個体の数","展示ページの識別子"],correct:2,explanation:"展示ページIDを収蔵番号として扱わない。標本の個体同定は追加確認が必要。"},
  {id:"skeleton",prompt:"実物骨格の展示記録を選ぼう。1759498について何が言える？",recordId:"wolf-kahaku",choices:["展示記録を識別する番号","1905年に死亡した個体と確定する番号","ニホンオオカミの個体数"],correct:0,explanation:"展示ページの識別子。個体の採集・死亡時期や正式な収蔵番号は別の資料で調べる。"}
 ],notePrompt:"資料ラベルの番号が何を示すか、どのように確かめる？"},
 {id:"fragments-related",title:"断片と関連資料から考える",theme:"リョコウバトとマンモス",records:["martha-preparations","mammoth-tusk"],questions:[
  {id:"related",prompt:"二つの関連する番号を持つ個体の記録を選ぼう。個体数はどう考える？",recordId:"martha-preparations",choices:["番号が二つなら必ず二個体","同一個体マーサの関連資料を二個体と数えない","番号は絶滅時の個体数を表す"],correct:1,explanation:"個体と標本・関連記録の番号は一対一とは限らない。台帳の関連を確認する。"},
  {id:"fragment",prompt:"切断された牙の断片の記録を選ぼう。どこまで分かる？",recordId:"mammoth-tusk",choices:["資料の更新年が牙の絶対年代","断片から全個体の大きさが正確に分かる","内部を調べるため加工された断片。今回の絶対年代は未確認"],correct:2,explanation:"実物の断片から調べられる情報と、追加資料が必要な情報を分ける。"}
 ],notePrompt:"一つの断片や番号からは決められないことを挙げよう。"}
]);
const caseById=new Map(researchCases.map(c=>[c.id,c]));
const text=s=>typeof s==="string"&&s.trim().length>0;
export const RESEARCH_NOTE_LIMIT=600;
export function validateResearchCases(cases=researchCases){
 if(!Array.isArray(cases)||!cases.length)throw Error("invalid research cases");
 const ids=new Set(),covered=new Set();
 for(const c of cases){
  if(!/^[a-z-]+$/.test(c.id)||ids.has(c.id)||![c.title,c.theme,c.notePrompt].every(text)||!Array.isArray(c.records)||c.records.length!==2||new Set(c.records).size!==2||!Array.isArray(c.questions)||c.questions.length!==2)throw Error("invalid research case");
  ids.add(c.id);
  for(const r of c.records){if(!collectionRecord(r)||covered.has(r))throw Error("invalid or duplicated catalogue evidence");covered.add(r);}
  const qs=new Set(),evidence=new Set();
  for(const q of c.questions){
   if(!/^[a-z-]+$/.test(q.id)||qs.has(q.id)||!c.records.includes(q.recordId)||evidence.has(q.recordId)||![q.prompt,q.explanation].every(text)||!Array.isArray(q.choices)||q.choices.length!==3||!q.choices.every(text)||new Set(q.choices).size!==3||!Number.isInteger(q.correct)||q.correct<0||q.correct>=3)throw Error("invalid research question");
   qs.add(q.id);evidence.add(q.recordId);
  }
 }
 if(covered.size!==collectionRecords.length)throw Error("missing catalogue evidence");
 return true;
}
validateResearchCases();
export function researchCase(id){
 const c=caseById.get(id);
 return c?{...c,evidence:c.records.map(collectionRecord)}:null;
}
export function emptyResearchState(){return {revealed:[],answers:{},note:""};}
function validateState(c,s){
 if(!s||!Array.isArray(s.revealed)||new Set(s.revealed).size!==s.revealed.length||s.revealed.some(r=>!c.records.includes(r))||!s.answers||typeof s.answers!=="object"||Array.isArray(s.answers)||typeof s.note!=="string"||s.note.length>RESEARCH_NOTE_LIMIT)throw Error("invalid research state");
 for(const [id,a] of Object.entries(s.answers)){
  if(!c.questions.some(q=>q.id===id)||!a||!(a.evidenceId===null||s.revealed.includes(a.evidenceId))||!(a.choice===null||Number.isInteger(a.choice)&&a.choice>=0&&a.choice<3)||s.revealed.length!==c.records.length)throw Error("invalid research answer");
 }
 return s;
}
function requireCase(id){const c=caseById.get(id);if(!c)throw Error("unknown research case");return c;}
export function revealResearchRecord(id,state,recordId){
 const c=requireCase(id),s=validateState(c,state);
 if(!c.records.includes(recordId))throw Error("foreign catalogue record");
 if(s.revealed.includes(recordId))return s;
 return {...s,revealed:[...s.revealed,recordId]};
}
export function setResearchAnswer(id,state,questionId,update){
 const c=requireCase(id),s=validateState(c,state);
 if(s.revealed.length!==c.records.length||!c.questions.some(q=>q.id===questionId)||!update||typeof update!=="object"||Object.keys(update).some(k=>!["evidenceId","choice"].includes(k)))throw Error("research question not available");
 const answer={evidenceId:null,choice:null,...s.answers[questionId],...update};
 const next={...s,answers:{...s.answers,[questionId]:answer}};
 return validateState(c,next);
}
export function setResearchNote(id,state,note){
 const c=requireCase(id),s=validateState(c,state);
 if(typeof note!=="string"||note.length>RESEARCH_NOTE_LIMIT)throw Error("note exceeds limit");
 return {...s,note};
}
export function researchFeedback(id,state,questionId){
 const c=requireCase(id),s=validateState(c,state),q=c.questions.find(x=>x.id===questionId),a=s.answers[questionId];
 if(!q||!a||a.evidenceId===null||a.choice===null)return null;
 const evidenceCorrect=a.evidenceId===q.recordId,choiceCorrect=a.choice===q.correct;
 return {correct:evidenceCorrect&&choiceCorrect,evidenceCorrect,choiceCorrect,explanation:q.explanation,record:collectionRecord(q.recordId)};
}
export function researchProgress(id,state){
 const c=requireCase(id),s=validateState(c,state),correct=c.questions.filter(q=>researchFeedback(id,s,q.id)?.correct).length;
 return {revealed:s.revealed.length,totalRecords:c.records.length,correct,totalQuestions:c.questions.length,ready:s.revealed.length===c.records.length&&correct===c.questions.length};
}
export function researchReport(id,state){
 const c=requireCase(id),s=validateState(c,state);
 if(!researchProgress(id,s).ready)return null;
 const lines=["いのちの地図｜資料整理シミュレーション・研究報告",c.title,"対象："+c.theme,"","【確認した資料】"];
 for(const recordId of c.records){const r=collectionRecord(recordId);lines.push(r.taxon.name+"： "+r.title,r.institutionName,r.identifierLabel+"： "+(r.identifier??"未確認"),r.timeLabel? r.timeLabel+"： "+r.time.label:"収集時期： 今回未確認",r.description,"資料の限界： "+r.limit,"原資料： "+r.url,"");}
 lines.push("【根拠を選んで考えたこと】");
 for(const q of c.questions){const r=collectionRecord(q.recordId);lines.push(q.prompt,"根拠： "+r.title,"選んだ説明： "+q.choices[q.correct],q.explanation,"");}
 lines.push("【自分の考え・次の問い（自動採点なし）】",s.note||"未記入","","学習用の資料整理シミュレーションです。実物の採取・発掘・標本同定を行った報告ではありません。資料画像・復元画は未採用。");
 return lines.join("\n");
}
