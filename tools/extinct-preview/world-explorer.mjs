// S56 Phase107a: broad evidence regions, not reconstructed range polygons.
import {extinctEntries,recordDateLabel} from "./extinct-data.mjs";
const byId=new Map(extinctEntries.map(x=>[x.id,x]));
const freezeRows=rows=>Object.freeze(rows.map(Object.freeze));
export const worldRegions=freezeRows([
 {id:"north-america",label:"北アメリカ",subtitle:"北部・中南部の広域記録"},
 {id:"central-south-america",label:"中南米",subtitle:"中米・南米西部の広域記録"},
 {id:"north-atlantic",label:"北大西洋",subtitle:"海と島の記録"},
 {id:"northern-eurasia",label:"ユーラシア北部",subtitle:"寒冷地と島の記録"},
 {id:"north-pacific",label:"北太平洋・ベーリング海",subtitle:"海域の標本記録"},
 {id:"japan",label:"日本列島",subtitle:"本州・四国・九州"},
 {id:"oceania",label:"オセアニア",subtitle:"大陸・島の記録"},
 {id:"indian-ocean",label:"インド洋",subtitle:"モーリシャス島"}
]);
export const eraFilters=freezeRows([
 {id:"all",label:"すべての時代"},
 {id:"historical",label:"歴史時代の記録"},
 {id:"palaeontological",label:"化石・古い組織の記録"}
]);
const extraSources=Object.freeze({
 "florida-smilodon":Object.freeze({id:"florida-smilodon",institution:"Florida Museum of Natural History",title:"Smilodon fatalis – Florida Vertebrate Fossils",url:"https://www.floridamuseum.ufl.edu/florida-vertebrate-fossils/species/smilodon-fatalis/"})
});
const links=[
 ["extinct-dodo","indian-ocean","historical-range","oxford","モーリシャス島の記録","インド洋の島にいたと資料が説明する。博物館の所在地ではない。"],
 ["extinct-great-auk","north-atlantic","historical-range","nhm","北大西洋の海域と島々","海で暮らし、島で繁殖した記録。海域全体が繁殖地だったわけではない。"],
 ["extinct-passenger-pigeon","north-america","historical-range","si-snapshot","北アメリカの落葉樹林","森の広域分布についての解説。最後の飼育個体の所在地とは別。"],
 ["extinct-thylacine","oceania","mixed-evidence","nma","タスマニア・オーストラリア大陸・ニューギニア","大陸や島の化石記録と、タスマニアでの歴史記録は同じ時代の分布ではない。"],
 ["extinct-japanese-wolf","japan","historical-range","kahaku-skin","本州・四国・九州の森林","亜種として掲載された日本の分類群の記録。他地域のオオカミ全体とは区別する。"],
 ["extinct-steller-sea-cow","north-pacific","specimen-collection","si-bone","ベーリング海周辺の部分骨格","1882年の骨の収集資料。生きていた時期や全分布をこの資料だけで示すことはできない。"],
 ["extinct-woolly-mammoth","northern-eurasia","past-range","nhm-mammoth","ユーラシア北部・ウランゲリ島","広域分布と最後まで残った島の集団を区別する。年代は概略。"],
 ["extinct-woolly-mammoth","north-america","past-range","nhm-mammoth","北アメリカ北部・セントポール島","大陸と島の集団が途絶えた時期は異なる。年代は概略。"],
 ["extinct-smilodon-fatalis","north-america","past-range","florida-smilodon","北アメリカ中南部","ファタリス種の広域分布。ラ・ブレアなど一地域の化石年代だけで種全体を判断しない。"],
 ["extinct-smilodon-fatalis","central-south-america","past-range","florida-smilodon","中央アメリカ・南アメリカ西部","ファタリス種の分布として資料に記載。スミロドン属全体の分布と混同しない。"]
];
export const regionEvidence=freezeRows(links.map(([entryId,regionId,kind,sourceId,label,limit])=>({entryId,regionId,kind,sourceId,label,limit})));
export const evidenceKindLabels=Object.freeze({"historical-range":"歴史的分布の資料","past-range":"古い広域分布の資料","mixed-evidence":"時代の異なる証拠","specimen-collection":"標本収集の記録"});
export function regionSource(row){
 const own=byId.get(row.entryId)?.sources.find(s=>s.id===row.sourceId);
 return own||(row.entryId==="extinct-smilodon-fatalis"&&row.sourceId==="florida-smilodon"?extraSources[row.sourceId]:null);
}
export function validateWorldEvidence(rows=regionEvidence){
 if(!Array.isArray(rows)||rows.length===0)throw Error("missing region evidence");
 const keys=new Set(),covered=new Set();
 for(const r of rows){
  const entry=byId.get(r.entryId),key=r.entryId+"/"+r.regionId;
  if(!entry||!worldRegions.some(g=>g.id===r.regionId)||keys.has(key)||!Object.hasOwn(evidenceKindLabels,r.kind)||!r.label||!r.limit||!regionSource(r))throw Error("invalid region evidence");
  if(Object.keys(r).some(k=>!["entryId","regionId","kind","sourceId","label","limit"].includes(k)))throw Error("unreviewed geometry or metadata");
  if(r.kind==="past-range"&&entry.period!=="palaeontological")throw Error("wrong date basis");
  if(r.kind==="historical-range"&&entry.period!=="historical")throw Error("wrong date basis");
  keys.add(key);covered.add(r.entryId);
 }
 if(covered.size!==extinctEntries.length)throw Error("missing taxon");
 return true;
}
validateWorldEvidence();
export function worldEvidenceFor(regionId="all",era="all"){
 if(regionId!=="all"&&!worldRegions.some(g=>g.id===regionId))return [];
 if(!eraFilters.some(f=>f.id===era))return [];
 return regionEvidence.filter(r=>(regionId==="all"||r.regionId===regionId)&&(era==="all"||byId.get(r.entryId).period===era)).map(r=>({...r,entry:byId.get(r.entryId),source:regionSource(r)}));
}
export function worldRegionCounts(era="all"){
 return worldRegions.map(r=>({...r,count:new Set(worldEvidenceFor(r.id,era).map(e=>e.entryId)).size}));
}
export function worldRecordSummary(id){
 const e=byId.get(id);return e?e.records.map(r=>({kind:r.kind,label:r.label,date:recordDateLabel(r),source:e.sources.find(s=>s.id===r.source)})):[];
}
export const worldMissions=freezeRows([
 {id:"island-time",entryId:"extinct-woolly-mammoth",regionId:"northern-eurasia",prompt:"大陸と島のマンモスの記録が違う年代まで残ったのは？",choices:["地球上の全部の集団が同時に消えた","地域ごとの集団の記録を区別して考える","島で最後に見つかった化石の年が全個体の死亡日"],correct:1,explanation:"大陸と島の記録は別々に調べよう。ある地域の記録を世界全体へ広げない。",sourceId:"nhm-mammoth"},
 {id:"bone-place",entryId:"extinct-steller-sea-cow",regionId:"north-pacific",prompt:"1882年に集められた骨の場所を見つけた。何が言える？",choices:["1882年にも生きていた","その場所が種の全分布だ","骨が収集された地域と年の記録である"],correct:2,explanation:"標本の採集場所・年と、生存した場所・時期は区別する。",sourceId:"si-bone"},
 {id:"different-times",entryId:"extinct-thylacine",regionId:"oceania",prompt:"オーストラリア大陸の化石とタスマニアの歴史記録を比べるときは？",choices:["証拠の時代と種類を確かめる","同じ年の分布とみなす","今もその場所に生きていると考える"],correct:0,explanation:"化石と歴史記録は、同じ時代の分布を示すとは限らない。",sourceId:"nma"},
 {id:"local-global",entryId:"extinct-japanese-wolf",regionId:"japan",prompt:"ニホンオオカミの記録が途絶えたことから、何を考える？",choices:["全世界のオオカミが絶滅した","対象の分類群と地域の範囲を確かめる","日本以外のオオカミの資料は不要"],correct:1,explanation:"どの分類群・地域の記録かを確認し、別の分類群全体に一般化しない。",sourceId:"kahaku-skin"}
]);
export function worldMissionAnswer(id,choice){
 const m=worldMissions.find(x=>x.id===id);
 if(!m||!Number.isInteger(choice)||choice<0||choice>=m.choices.length)return null;
 return {correct:choice===m.correct,explanation:m.explanation,source:regionSource(m)};
}
