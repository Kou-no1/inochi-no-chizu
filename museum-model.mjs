import {hasPhoto,hasLocalPhoto} from "./media.mjs";
import {discoveryProgress,scopeEntries,expeditionScope,habitatSpecs,groupSpecs} from "./expedition-model.mjs";
export const stageSpecs=[
 {id:"forest",title:"深い森の探検",label:"森林",caption:"木々の間に隠れた命に出会おう。",entryId:"okinawa-rail",palette:["#193b39","#497d63","#c7d9ac"]},
 {id:"wetland",title:"湿地の探検",label:"湿地",caption:"陸と水が出会う場所へ。",entryId:"abe-salamander",palette:["#315853","#729384","#d9cf91"]},
 {id:"freshwater",title:"川・湖の探検",label:"河川・湖沼",caption:"流れる水と命のつながりを調べよう。",entryId:"miyako-bitterling",palette:["#234961","#568e9d","#b0d5d4"]},
 {id:"alpine",title:"高山の探検",label:"高山",caption:"寒さの厳しい山の世界へ。",entryId:"japanese-ptarmigan",palette:["#53677a","#a5b5bd","#f0e8dc"]},
 {id:"meadow",title:"草原の探検",label:"草地・低木林",caption:"小さな花や昆虫を見つけよう。",entryId:"hanashinobu",palette:["#586342","#9caa68","#e4d5a2"]},
 {id:"sea",title:"海の特別展示",label:"海・海岸",caption:"海の生き物と、安全な観察を学ぼう。",entryId:"lionfish",palette:["#153c54","#337d91","#b1dedb"]}
];
const normalize=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).trim();
export function marineEntries(danger){return danger.filter(e=>e.kind==="animal"&&e.places.includes("海・磯"));}
export function stageRows(species,danger,discovered){return stageSpecs.map(s=>({...s,progress:discoveryProgress(scopeEntries(species,expeditionScope("habitat",s.id)),discovered),special:s.id==="sea",exhibitCount:s.id==="sea"?marineEntries(danger).length:0}));}
export const heroIds=["okinawa-rail","japanese-ptarmigan","amami-ishikawa-frog"];
export function heroSpecimens(entries){return heroIds.map(id=>entries.find(e=>e.id===id&&hasPhoto(e))).filter(Boolean);}
export function collectionRows(entries,discovered,{status="all",group="all",query="",habitat="all"}={}){const found=new Set(discovered||[]),q=normalize(query);return entries.map((entry,index)=>({entry,owned:found.has(entry.id),number:index+1})).filter(r=>(status==="all"||(status==="owned"&&r.owned)||(status==="missing"&&!r.owned))&&(group==="all"||r.entry.group===group)&&(habitat==="all"||r.entry.habitats.includes(habitat))&&(!q||normalize([r.entry.name,r.entry.scientific,r.entry.previousScientific,r.entry.group].join(" ")).includes(q)));}
export function collectionShelves(entries,discovered){
 return habitatSpecs.map(([id,name])=>({id,name,...discoveryProgress(scopeEntries(entries,expeditionScope("habitat",id)),discovered)}));
}
export function collectionCardRecord(entries,discovered,id){
 const index=entries.findIndex(e=>e.id===id);if(index<0)return null;
 return {entry:entries[index],number:index+1,owned:new Set(discovered||[]).has(id)};
}
export function catalogReadiness(species,danger){const all=[...species,...danger],photos=all.filter(hasPhoto).length;return {total:all.length,photos,missing:all.length-photos,local:all.filter(hasLocalPhoto).length,endemic:species.length,danger:danger.length,target:200,remaining:Math.max(0,200-all.length),habitats:habitatSpecs.map(([id,name])=>({id,name,count:species.filter(s=>s.habitats.includes(name)).length})),groups:groupSpecs.map(([id,name])=>({id,name,count:species.filter(s=>s.group===name).length}))};}
