import {species} from "./data.mjs";
import {renderPhoto,renderCredit} from "./media.mjs";
import {stageArt} from "./stage-art.mjs";
export const HOME_GUIDE_KEY="inochi-home-guide-v1";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const grades=Object.freeze([
  {id:"pre",label:"就学前",title:"しゃしんで いきものを みよう",desc:"大人と一緒に、色や形を見つけよう。",route:"observe/okinawa-rail"},
  {id:"1",label:"小1",title:"いきものの かたちを みよう",desc:"くちばしや脚の形を写真で見つけよう。",route:"observe/okinawa-rail"},
  {id:"2",label:"小2",title:"すみかを たんけんしよう",desc:"森に暮らす生き物を見つけよう。",route:"explore/habitat/forest"},
  {id:"3",label:"小3",title:"体のつくりをくらべよう",desc:"鳥の体や暮らしを比べ、同じところ・違うところを見つけよう。",route:"compare/pair/okinawa-rail"},
  {id:"4",label:"小4",title:"生き物と季節・すみかを調べよう",desc:"高山の生き物の特徴と環境を考えよう。",route:"explore/habitat/alpine"},
  {id:"5",label:"小5",title:"魚と貝の関係を考えよう",desc:"写真・資料を読み、卵が育つ場所を調べよう。",route:"observe/miyako-bitterling"},
  {id:"6",label:"小6",title:"生き物と環境のつながりを考えよう",desc:"森・川・他の生き物が暮らしを支える理由を調べよう。",route:"study"},
  {id:"middle",label:"中学生",title:"資料から比較・考察しよう",desc:"測定方法や範囲をそろえて、生き物の大きさを比べよう。",route:"compare/size"},
  {id:"older",label:"高校生以上",title:"根拠を示して保全を考えよう",desc:"資料から分かったことと予想を分け、環境のつながりを説明しよう。",route:"study/sheet/lesson-mussel-fish"}
]);
const validGrade=id=>typeof id==="string"&&(id===""||grades.some(g=>g.id===id));
export function readHomeGrade(storage){
  try{const v=JSON.parse(storage.getItem(HOME_GUIDE_KEY)||"null");return v?.schemaVersion===1&&validGrade(v.grade)?v.grade:"";}catch{return "";}
}
export function writeHomeGrade(storage,grade){
  if(!validGrade(grade))return false;
  try{storage.setItem(HOME_GUIDE_KEY,JSON.stringify({schemaVersion:1,grade}));return true;}catch{return false;}
}
export const gradeRecommendation=grade=>grades.find(g=>g.id===grade)||null;
export const homeActions=Object.freeze([
  {id:"observe",route:"observe",title:"写真でじっくり観察する",desc:"見て、考えて、1つの発見を確かめよう。",photoIds:["okinawa-rail"],primary:true},
  {id:"explore",route:"explore",title:"生き物をさがしにいく",desc:"すみかや地域を選んで探検しよう。",stage:"forest"},
  {id:"compare",route:"compare",title:"生き物をくらべる",desc:"大きさや体の特徴の違いを見つけよう。",photoIds:["amami-rabbit","japanese-ptarmigan"]},
  {id:"record",route:"explore/cards",title:"自分の発見図鑑をつくる",desc:"発見カードを集め、学んだことを振り返ろう。",photoIds:["iriomote-cat"]},
  {id:"protect",route:"explore/mission",title:"いのちを守る方法を考える",desc:"自然を守る選択にチャレンジしよう。",stage:"wetland"},
  {id:"study",route:"study/sheet",title:"調べたことを紙にまとめる",desc:"生き物を選び、A4の調べ学習シートを作ろう。",photoIds:["miyako-bitterling"]}
]);
function actionCard(a){
  const entries=(a.photoIds||[]).map(id=>species.find(e=>e.id===id));
  const art=a.stage?stageArt[a.stage]:null;
  const visual=art?'<div class="home-action-landscape"><img src="'+esc(art.path)+'" width="'+art.width+'" height="'+art.height+'" alt="" loading="lazy" decoding="async"><span>AI生成の環境イメージ</span></div>':'<div class="home-action-photos'+(entries.length>1?' pair':'')+'">'+entries.map(e=>renderPhoto(e,{eager:!!a.primary})).join("")+'</div>';
  return '<article class="home-action-card'+(a.primary?' home-featured-action':'')+'"><button type="button" class="home-action-button" data-home-action="'+esc(a.id)+'" data-page="'+esc(a.route)+'">'+visual+'<span class="home-action-copy">'+(a.primary?'<span class="home-action-kicker">はじめての人におすすめ</span>':'')+'<strong>'+esc(a.title)+'</strong><span>'+esc(a.desc)+'</span><span class="home-action-arrow" aria-hidden="true">→</span></span></button>'+(art?'<p class="home-art-credit">GPT Imagesによる架空の環境イメージ（実際の生息地ではありません）。</p>':entries.map(renderCredit).join(""))+'</article>';
}
export function renderHomeGuide(grade=""){
  const selected=gradeRecommendation(grade);
  return '<div class="home-start">'+actionCard(homeActions[0])+'<section class="home-grade-panel" aria-labelledby="home-grade-title"><div><h2 id="home-grade-title">学年からおすすめを選ぶ</h2><p>選ばなくても自由に学べます。学年は学習の目安です。</p></div><div class="home-grade-buttons" role="group" aria-label="学年を選ぶ">'+grades.map(g=>'<button type="button" data-home-grade="'+g.id+'" aria-pressed="'+(g.id===grade)+'">'+(g.id===grade?'<span aria-hidden="true">✓ </span>':'')+esc(g.label)+'</button>').join("")+'<button type="button" data-home-grade="" aria-pressed="'+(!selected)+'">'+(!selected?'<span aria-hidden="true">✓ </span>':'')+'自由に選ぶ</button></div><p class="home-grade-status" role="status"></p>'+(selected?'<div class="home-recommend" aria-live="polite"><div><span class="home-action-kicker">'+esc(selected.label)+'のおすすめ</span><h3>'+esc(selected.title)+'</h3><p>'+esc(selected.desc)+'</p></div><button class="home-course-start" type="button" data-page="course/'+esc(selected.id)+'">3ステップの学習コースへ →</button><button class="home-recommend-start" type="button" data-page="'+esc(selected.route)+'">この活動だけ始める</button></div>':'<p class="home-grade-hint">まず写真観察から始めても、下の活動から選んでもOK。</p><button type="button" class="home-course-start" data-page="course">学習コースを選ぶ →</button>')+'<p class="home-grade-hint">選んだ学年だけをこの端末に保存します。名前・学校名は不要です。</p></section></div><section class="home-purpose" aria-labelledby="home-purpose-title"><h2 id="home-purpose-title">やりたいことから選ぶ</h2><div class="home-action-grid">'+homeActions.slice(1).map(actionCard).join("")+'</div></section>';
}
