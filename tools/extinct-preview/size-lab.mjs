// S56 Phase108a: numeric comparison of cited measurements, not animal reconstructions.
// Values refer to sources' reported ranges, estimates or individual records.
import {extinctEntries} from "./extinct-data.mjs";
const freezeRows=rows=>Object.freeze(rows.map(Object.freeze));
export const sizeSources=Object.freeze({
 "nhm-mammoth":Object.freeze({institution:"Natural History Museum, London",title:"Were all mammoths woolly?",url:"https://www.nhm.ac.uk/discover/were-all-mammoths-woolly.html"}),
 "si-elephant":Object.freeze({institution:"Smithsonian's National Zoo",title:"Asian elephant",url:"https://nationalzoo.si.edu/animals/asian-elephant"}),
 "fm-smilodon":Object.freeze({institution:"Florida Museum of Natural History",title:"Smilodon fatalis",url:"https://www.floridamuseum.ufl.edu/florida-vertebrate-fossils/species/smilodon-fatalis/"}),
 "si-tigers":Object.freeze({institution:"Smithsonian's National Zoo",title:"New at the Zoo: Amur Tiger Nikita (2019)",url:"https://nationalzoo.si.edu/animals/news/new-zoo-amur-tiger-nikita"}),
 "rovinsky2020":Object.freeze({institution:"Rovinsky et al. (2020), Proceedings of the Royal Society B",title:"Did the thylacine violate the costs of carnivory?",url:"https://doi.org/10.1098/rspb.2020.1537"}),
 "am-dingo":Object.freeze({institution:"Australian Museum",title:"Dingo",url:"https://australian.museum/learn/animals/mammals/dingo/"})
});
export const sizeTaxa=freezeRows([
 {id:"extinct-woolly-mammoth",name:"ケナガマンモス",scientific:"Mammuthus primigenius",status:"extinct-exhibit"},
 {id:"living-asian-elephant",name:"アジアゾウ",scientific:"Elephas maximus",status:"living-comparison"},
 {id:"extinct-smilodon-fatalis",name:"スミロドン（ファタリス）",scientific:"Smilodon fatalis",status:"extinct-exhibit"},
 {id:"living-amur-tiger",name:"アムールトラ",scientific:"Panthera tigris（アムールの個体群）",status:"living-comparison"},
 {id:"extinct-thylacine",name:"フクロオオカミ",scientific:"Thylacinus cynocephalus",status:"extinct-exhibit"},
 {id:"living-dingo",name:"ディンゴ",scientific:"Canis familiaris（ディンゴ）",status:"living-comparison"}
]);
export const sizeMetrics=Object.freeze({
 shoulder:Object.freeze({label:"肩の高さ",unit:"cm",definition:"地面から肩までの高さ。頭の高さ・全長とは違う。"}),
 mass:Object.freeze({label:"体重",unit:"kg",definition:"からだの質量。長さ・体積とは違う。"})
});
export const sizeKinds=Object.freeze({
 "estimated-range":"推定・資料記載範囲",
 "reported-range":"資料記載範囲",
 "estimated-mean":"研究の推定平均",
 "individual":"個体の体重記録"
});
const measurements=[
 {id:"mammoth-shoulder",taxonId:"extinct-woolly-mammoth",metric:"shoulder",kind:"estimated-range",low:300,high:350,sourceId:"nhm-mammoth",original:"3–3.5 m（肩高）",scope:"博物館解説の概略値。性別・地域・個体で差がある。全個体の上下限ではない。"},
 {id:"elephant-shoulder",taxonId:"living-asian-elephant",metric:"shoulder",kind:"reported-range",low:180,high:380,sourceId:"si-elephant",original:"1.8–3.8 m（肩高）",scope:"動物園の解説が示す一般的な肩高。成長段階・性別などで差がある。"},
 {id:"mammoth-mass",taxonId:"extinct-woolly-mammoth",metric:"mass",kind:"estimated-range",low:4000,high:6000,sourceId:"nhm-mammoth",original:"約4–6 t（体重の概略）",scope:"化石などからの推定を含む博物館解説。性別や個体による差がある。"},
 {id:"elephant-mass",taxonId:"living-asian-elephant",metric:"mass",kind:"reported-range",low:2750,high:5420,sourceId:"si-elephant",original:"2,750–5,420 kg（成体の一般的な値）",scope:"解説の成体体重の目安。全個体の最小・最大値ではない。"},
 {id:"smilodon-mass",taxonId:"extinct-smilodon-fatalis",metric:"mass",kind:"estimated-range",low:160,high:280,sourceId:"fm-smilodon",original:"160–280 kg（Christiansen and Harris 2005 の推定を博物館が紹介）",scope:"ファタリス種の推定値。別のスミロドン種には適用しない。"},
 {id:"tiger-nikita",taxonId:"living-amur-tiger",metric:"mass",kind:"individual",value:135,sourceId:"si-tigers",original:"135 kg（Nikita、雌）",scope:"2019年の動物園記事に記された一個体の値。野生集団の平均ではない。"},
 {id:"tiger-pavel",taxonId:"living-amur-tiger",metric:"mass",kind:"individual",value:155,sourceId:"si-tigers",original:"155 kg（Pavel、雄）",scope:"2019年の動物園記事に記された一個体の値。性別全体や種の最大値ではない。"},
 {id:"thylacine-mean",taxonId:"extinct-thylacine",metric:"mass",kind:"estimated-mean",value:16.7,sourceId:"rovinsky2020",original:"16.7 kg（雌雄を合わせた推定平均）",scope:"2020年研究の推定平均。93成体の資料を用いた研究で、すべての個体の体重ではない。"},
 {id:"thylacine-female",taxonId:"extinct-thylacine",metric:"mass",kind:"estimated-mean",value:13.7,sourceId:"rovinsky2020",original:"13.7 kg（雌の推定平均）",scope:"同研究の雌の平均。個体の最小値ではない。"},
 {id:"thylacine-male",taxonId:"extinct-thylacine",metric:"mass",kind:"estimated-mean",value:19.7,sourceId:"rovinsky2020",original:"19.7 kg（雄の推定平均）",scope:"同研究の雄の平均。個体の最大値ではない。"},
 {id:"dingo-mass",taxonId:"living-dingo",metric:"mass",kind:"reported-range",low:12,high:24,sourceId:"am-dingo",original:"12–24 kg（体重）",scope:"博物館資料の記載範囲。フクロオオカミの平均値とは異なる種類の数値。"}
];
export const sizeMeasurements=freezeRows(measurements);
export const sizeLessons=freezeRows([
 {id:"elephant-height",title:"マンモスとゾウの肩の高さ",metric:"shoulder",axisMax:400,step:100,ids:Object.freeze(["mammoth-shoulder","elephant-shoulder"]),question:"資料の範囲が重なっているとき、どう考える？",choices:Object.freeze(["どのマンモスもどのゾウより高い","どちらにも重なる肩の高さがあると考えられる","肩の高さが同じなら体重も同じ"]),correct:1,explanation:"同じ測定項目の範囲を比べよう。範囲が重なることは個体の大小や体重を決めるものではない。"},
 {id:"elephant-mass",title:"マンモスとゾウの体重",metric:"mass",axisMax:6000,step:1500,ids:Object.freeze(["mammoth-mass","elephant-mass"]),question:"このグラフの4,000 kgと6,000 kgは何を表す？",choices:Object.freeze(["マンモスの資料に示される体重の概略範囲","すべてのマンモスの正確な体重","マンモスの肩の高さ"]),correct:0,explanation:"化石資料からの推定も含む概略範囲。体重と長さを混ぜず、個体差や推定の限界も考える。"},
 {id:"cat-mass",title:"スミロドンとトラの体重",metric:"mass",axisMax:320,step:80,ids:Object.freeze(["smilodon-mass","tiger-nikita","tiger-pavel"]),question:"トラ2頭の体重から、すべてのトラの体重を決められる？",choices:Object.freeze(["決められる","スミロドンの推定範囲と同じ扱いにできる","決められない。個体記録と推定範囲を分ける"]),correct:2,explanation:"トラの2点は特定の飼育個体の記録。絶滅動物の推定範囲や種全体の最大値と同じ意味ではない。"},
 {id:"thylacine-mass",title:"フクロオオカミとディンゴの体重",metric:"mass",axisMax:28,step:7,ids:Object.freeze(["thylacine-mean","thylacine-female","thylacine-male","dingo-mass"]),question:"フクロオオカミの雌雄の推定平均は、最小体重と最大体重なの？",choices:Object.freeze(["違う。それぞれの集団の推定平均","そうだ。すべての個体がその間にいる","ディンゴと同じ種類の動物という証拠"]),correct:0,explanation:"平均と範囲を区別しよう。似た体重でも近縁とは限らない。フクロオオカミは有袋類、ディンゴはイヌの仲間。"}
]);
const taxonById=new Map(sizeTaxa.map(t=>[t.id,t]));
const isPositive=n=>Number.isFinite(n)&&n>0;
const isRange=k=>k==="estimated-range"||k==="reported-range";
export function validateSizeData(rows=sizeMeasurements,lessons=sizeLessons){
 const map=new Map(),used=new Set();
 for(const row of rows){
  if(!taxonById.has(row.taxonId)||map.has(row.id)||!Object.hasOwn(sizeMetrics,row.metric)||!Object.hasOwn(sizeKinds,row.kind)||!Object.hasOwn(sizeSources,row.sourceId)||!row.original||!row.scope)throw Error("invalid measurement");
  const range=isRange(row.kind);
  if(range?(!isPositive(row.low)||!isPositive(row.high)||row.low>=row.high||Object.hasOwn(row,"value")):(!isPositive(row.value)||Object.hasOwn(row,"low")||Object.hasOwn(row,"high")))throw Error("invalid measurement values");
  const t=taxonById.get(row.taxonId);
  if(t.status==="extinct-exhibit"&&(!extinctEntries.some(e=>e.id===t.id)||!row.kind.startsWith("estimated-")))throw Error("invalid extinct estimate");
  if(t.status==="living-comparison"&&(row.kind.startsWith("estimated-")||extinctEntries.some(e=>e.id===t.id)))throw Error("invalid living comparison");
  map.set(row.id,row);
 }
 const lessonIds=new Set();
 for(const l of lessons){
  if(lessonIds.has(l.id)||!Object.hasOwn(sizeMetrics,l.metric)||!isPositive(l.axisMax)||!isPositive(l.step)||l.axisMax/l.step!==4||l.ids.length<2||new Set(l.ids).size!==l.ids.length||l.choices.length!==3||!Number.isInteger(l.correct)||l.correct<0||l.correct>=l.choices.length||!l.explanation)throw Error("invalid lesson");
  const statuses=new Set();
  for(const id of l.ids){const row=map.get(id);if(!row||row.metric!==l.metric||(isRange(row.kind)?row.high:row.value)>l.axisMax)throw Error("incompatible metric or scale");statuses.add(taxonById.get(row.taxonId).status);used.add(id);}
  if(statuses.size!==2)throw Error("comparison must include living and extinct");
  lessonIds.add(l.id);
 }
 if(used.size!==rows.length)throw Error("unassigned measurements");
 return true;
}
validateSizeData();
const num=x=>x.toLocaleString("ja-JP",{maximumFractionDigits:2});
export function sizeLesson(id){
 const l=sizeLessons.find(x=>x.id===id);if(!l)return null;
 const metric=sizeMetrics[l.metric],ticks=Array.from({length:5},(_,i)=>({value:i*l.step,label:num(i*l.step)}));
 const rows=l.ids.map(id=>{
  const r=sizeMeasurements.find(x=>x.id===id),range=isRange(r.kind),low=range?r.low:r.value,high=range?r.high:r.value;
  return {...r,taxon:taxonById.get(r.taxonId),source:sizeSources[r.sourceId],kindLabel:sizeKinds[r.kind],range,label:(range?num(low)+"〜"+num(high):num(low))+" "+metric.unit,start:low/l.axisMax*100,end:high/l.axisMax*100};
 });
 return {...l,metricInfo:metric,ticks,rows};
}
export function sizeAnswer(id,choice){
 const l=sizeLessons.find(x=>x.id===id);
 if(!l||!Number.isInteger(choice)||choice<0||choice>=l.choices.length)return null;
 return {correct:choice===l.correct,explanation:l.explanation};
}
