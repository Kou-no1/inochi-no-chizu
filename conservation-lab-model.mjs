import {conservationMissions} from "./expedition-data.mjs";
import {species} from "./data.mjs";

// A qualitative classroom exercise based on existing conservation missions.
// The "two actions" limit is a learning constraint, not a real budget or prediction.
const plans={
 "rail-forest":{
  habitat:"forest",network:"forest-rail",challenge:"森のつながりと道路の安全、両方に目を向けよう。",
  actions:[["forest","森林のつながりを守る","tree-pine","すみかを支える取り組みを考える。",true],["poster","紹介ポスターだけを作る","book-open","関心を高めることはできるが、それだけでは森や道路の問題を解決したとはいえない。",false],["road","交通事故を減らす対策","signpost","道路を利用する人と管理者の安全対策を考える。",true]],
  checks:[["evidence","森のつながりと交通事故の記録を継続して確認","専門家・管理者の資料で両方の変化を確かめる。",true],["appearance","写真の鳥が元気そうかだけを見る","写真一枚だけでは保全の成果を判断できない。",false]]
 },
 "mussel-fish":{
  habitat:"freshwater",network:"mussel-fish",challenge:"魚の暮らしと卵が育つ場所を一緒に考えよう。",
  actions:[["fish","魚が暮らせる水辺を守る","fish","魚のすみかを支える。",true],["poster","魚の紹介だけをする","book-open","知ることは大切だが、貝や水辺の環境の保全も必要。",false],["mussels","二枚貝の暮らす環境を守る","waves","繁殖に必要な関係も守ることを考える。",true]],
  checks:[["appearance","魚の写真だけを見る","写真だけでは二枚貝や繁殖の状況は分からない。",false],["evidence","魚・貝・水辺の継続調査の資料を比べる","魚だけでなく繁殖を支える環境も資料で確かめる。",true]]
 },
 "river-network":{
  habitat:"freshwater",network:"rice-river",challenge:"川と水路・水田のつながりに注目しよう。",
  actions:[["river","川の環境を守る","waves","川を利用する生き物の環境を考える。",true],["poster","川の紹介だけをする","book-open","紹介だけでは水環境のつながりが保たれたか分からない。",false],["connection","水路・水田とのつながりを守る","route","川と周辺の環境を一緒に考える。",true]],
  checks:[["evidence","水辺のつながりと生き物の調査記録を確認","管理者や専門家の記録から変化を調べる。",true],["appearance","地図の色だけを見る","地図の色だけで通れる環境や保全の効果は判断できない。",false]]
 },
 "cat-road":{
  habitat:"wetland",network:"tidal-cat",challenge:"道路を利用する人と野生動物の安全を考えよう。",
  actions:[["sign","注意標識や案内を確認する","signpost","運転する大人が注意すべき場所や案内を知る。",true],["poster","動物の写真を集めるだけ","book-open","興味を持つきっかけにはなるが、事故防止には安全な行動も必要。",false],["drive","大人に安全運転を呼びかける","shield","状況に応じた安全な運転を考える。",true]],
  checks:[["appearance","動物の写真の枚数だけを数える","写真の枚数から交通事故の変化は分からない。",false],["evidence","管理者の交通事故記録や対策の資料を確認","事故の記録などを長期的に比べる。",true]]
 },
 "old-trees":{
  habitat:"forest",network:"tree-woodpecker",challenge:"餌を得る場所と子育ての場所を守ろう。",
  actions:[["forest","森林の環境を守る","tree-pine","餌を得る場所を支える森林の役割を考える。",true],["poster","鳥の紹介だけをする","book-open","学ぶことは大切だが、それだけで営巣環境は守れない。",false],["trees","営巣に使う大きな木を守る","leaf","古い森林や大きな木を保全する意味を考える。",true]],
  checks:[["evidence","森林環境と繁殖状況の専門調査を確認","専門家が公開する概略的な資料で環境と繁殖の変化を確かめる。",true],["appearance","木の写真一枚だけを見る","写真だけでは餌や繁殖への影響は分からない。",false]]
 }
};
export const researchCases=Object.entries(plans).map(([id,row])=>{
 const mission=conservationMissions.find(q=>q.id===id),e=species.find(s=>s.id===mission.entryId);
 return {...mission,source:e.source,...row,actions:row.actions.map(([id,label,icon,reason,relevant])=>({id,label,icon,reason,relevant})),checks:row.checks.map(([id,label,reason,relevant])=>({id,label,reason,relevant}))};
});
export function researchCase(id){return researchCases.find(c=>c.id===id)||null;}
export function researchCaseForNetwork(id){return researchCases.find(c=>c.network===id)||null;}
export function toggleAction(c,current,id){
 if(!c?.actions.some(a=>a.id===id))return current.slice();
 if(current.includes(id))return current.filter(x=>x!==id);
 return current.length<2?[...current,id]:current.slice();
}
export function evaluatePlan(c,ids){
 if(!c||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||ids.some(id=>!c.actions.some(a=>a.id===id)))return null;
 const actions=ids.map(id=>c.actions.find(a=>a.id===id));
 return {actions,complementary:actions.every(a=>a.relevant),missing:c.actions.filter(a=>a.relevant&&!ids.includes(a.id)),
  caveat:"この2つを選ぶ課題は学習用です。実際の保全の成果や個体数を予測するものではありません。ほかの対策・条件も専門家が検討します。"};
}
export function checkEvidence(c,id){
 const e=c?.checks.find(x=>x.id===id);return e?{correct:e.relevant,reason:e.reason}:null;
}
