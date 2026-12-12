import {prefectureByCode,prefectureMatch} from "./prefecture-model.mjs";
import {conservationMissions,silhouetteQuestions} from "./expedition-data.mjs";
export const regionSpecs=[["hokkaido","北海道"],["tohoku","東北"],["kanto","関東"],["chubu","中部"],["kinki","近畿"],["chugoku","中国"],["shikoku","四国"],["kyushu","九州"],["amami","奄美"],["okinawa","沖縄"],["ogasawara","小笠原"]];
export const groupSpecs=[["mammal","哺乳類"],["bird","鳥類"],["reptile","爬虫類"],["amphibian","両生類"],["fish","魚類"],["insect","昆虫"],["mollusk","貝類"],["plant","植物"],["other","その他動物"],["fungus","菌類"]];
export const habitatSpecs=[["forest","森林"],["wetland","湿地"],["freshwater","河川・湖沼"],["alpine","高山"],["meadow","草地・低木林"],["sea","海・海岸"]];
export function expeditionScope(mode,seed){
 if(mode==="habitat"){const h=habitatSpecs.find(x=>x[0]===seed);return h?{type:"habitat",id:h[0],name:h[1]}:null;}
 if(mode==="region"){const r=regionSpecs.find(x=>x[0]===seed);return r?{type:"region",id:r[0],name:r[1]}:null;}
 if(mode==="group"){const g=groupSpecs.find(x=>x[0]===seed);return g?{type:"group",id:g[0],name:g[1]}:null;}
 if(mode==="pref"){const p=prefectureByCode(seed);return p?{type:"pref",id:p.code,name:p.name}:null;}
 return mode==="all"?{type:"all",id:"all",name:"日本全国"}:null;
}
export function scopeEntries(entries,scope){if(!scope)return [];return entries.filter(e=>scope.type==="all"||(scope.type==="region"&&e.regions.includes(scope.name))||(scope.type==="group"&&e.group===scope.name)||(scope.type==="habitat"&&e.habitats.includes(scope.name))||(scope.type==="pref"&&prefectureMatch(e,scope.id)));}
export function discoveryProgress(entries,discovered){const ids=new Set(discovered||[]),total=entries.length,found=entries.filter(e=>ids.has(e.id)).length;return {total,found,percent:total?Math.floor(found/total*100):0,complete:total>0&&found===total};}
export function progressBy(entries,discovered,type){const specs=type==="region"?regionSpecs:type==="habitat"?habitatSpecs:groupSpecs;return specs.map(([id,name])=>({id,name,...discoveryProgress(scopeEntries(entries,{type,id,name}),discovered)}));}
export function expeditionPath(region="",prefecture=""){if(prefectureByCode(prefecture))return "explore/pref/"+prefecture;const r=regionSpecs.find(x=>x[1]===region);return r?"explore/region/"+r[0]:"explore/all";}
export function makeRun(entries,scope,discovered,limit=5){const pool=scopeEntries(entries,scope),known=new Set(discovered||[]);return [...pool.filter(e=>!known.has(e.id)),...pool.filter(e=>known.has(e.id))].slice(0,limit).map(e=>e.id);}
export function featureOptions(entries,answer,index=0){const different=entries.filter(e=>e.id!==answer.id),noOverlap=e=>!e.regions.some(r=>answer.regions.includes(r));const preferred=different.filter(e=>e.group===answer.group&&noOverlap(e));const fallback=different.filter(e=>e.group!==answer.group);const rest=different.filter(e=>!preferred.includes(e)&&!fallback.includes(e));const pool=[...preferred,...fallback,...rest],offset=pool.length?index%pool.length:0;const rotated=pool.slice(offset).concat(pool.slice(0,offset));const options=[answer,...rotated.slice(0,2)];const shift=index%options.length;return options.slice(shift).concat(options.slice(0,shift));}
export function habitatFeatureOptions(entries,scope,answer,index=0){
 if(scope?.type!=="habitat")return [];
 const pool=scopeEntries(entries,scope);
 if(!pool.some(e=>e.id===answer?.id))return [];
 return featureOptions(pool,answer,index);
}
export function silhouetteOptions(q,index){const labels=silhouetteQuestions.map(x=>x.group).filter(x=>x!==q.group);const o=[q.group,labels[index%labels.length],labels[(index+1)%labels.length]];const k=index%o.length;return o.slice(k).concat(o.slice(0,k));}
export const expeditionKey="inochi-expedition-v1";
const knownIds=(rows)=>new Set(rows.map(r=>r.id));
const clean=(v,ids)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==="string"&&ids.has(x)))]:[];
export function readExpeditionState(storage){const empty={missions:[],silhouettes:[]};try{const v=JSON.parse(storage.getItem(expeditionKey)||"{}");return {missions:clean(v?.missions,knownIds(conservationMissions)),silhouettes:clean(v?.silhouettes,knownIds(silhouetteQuestions))};}catch{return empty;}}
export function writeExpeditionState(storage,state){try{storage.setItem(expeditionKey,JSON.stringify(state));return true;}catch{return false;}}
export function completeChallenge(state,type,id,correct){const rows=type==="missions"?conservationMissions:type==="silhouettes"?silhouetteQuestions:[];if(!correct||!rows.some(r=>r.id===id)||state[type].includes(id))return state;return {...state,[type]:[...state[type],id]};}
export function achievementList(entries,discovered,state){const p=discoveryProgress(entries,discovered);return [{id:"first",name:"はじめての発見",description:"1項目を発見",earned:p.found>=1},{id:"five",name:"自然の探検家",description:"5項目を発見",earned:p.found>=5},{id:"fifteen",name:"いのちの研究員",description:"15項目を発見",earned:p.found>=15},{id:"all",name:"図鑑マスター",description:"収録全項目を発見",earned:p.complete},{id:"region",name:"地域のものしり",description:"1地域の収録全項目を発見",earned:progressBy(entries,discovered,"region").some(r=>r.complete)},{id:"group",name:"なかまの博士",description:"1分類の収録全項目を発見",earned:progressBy(entries,discovered,"group").some(r=>r.complete)},{id:"shape",name:"かたちの博士",description:"シルエット7問をクリア",earned:silhouetteQuestions.every(q=>state.silhouettes.includes(q.id))},{id:"protect",name:"いのちの守り手",description:"保護ミッション8問をクリア",earned:conservationMissions.every(q=>state.missions.includes(q.id))}];}
