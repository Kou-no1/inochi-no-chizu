import {hasPhoto,resolvedMedia} from "./media.mjs";
import {ranks} from "./model.mjs";
import {ecosystemLessons} from "./ecosystem-data.mjs";
export const templates=[["single","生き物調べ"],["compare","生き物くらべ"],["ecosystem","環境・つながり"]];
export const relationLabels={food:"食べる・食べられる",breeding:"繁殖を支える",habitat:"すみかを支える"};
const clean=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).trim();
export function studyEntries(entries,query="",group="all"){const q=clean(query);return entries.filter(e=>(group==="all"||(group==="endemic"?!e.kind:e.kind===group))&&(!q||clean([e.name,e.scientific,e.previousScientific,e.reading,e.group].filter(Boolean).join(" ")).includes(q))).sort((a,b)=>Number(hasPhoto(b))-Number(hasPhoto(a)));}
export function chooseWorksheetEntry(pair,slot,id,entries){if(![0,1].includes(slot)||!entries.some(e=>e.id===id)||pair[1-slot]===id)return pair.slice();const next=pair.slice();next[slot]=id;return next;}
export function worksheetSpec(entries,{template="single",ids=[],lessonId="",photos=true}={}){if(!templates.some(([v])=>v===template))throw Error("unknown template");if(template==="ecosystem"){const lesson=ecosystemLessons.find(x=>x.id===lessonId);if(!lesson)throw Error("unknown lesson");return {template,lesson,entries:[],photos:false};}const selected=ids.slice(0,template==="single"?1:2).map(id=>entries.find(e=>e.id===id));if(selected.length!==(template==="single"?1:2)||selected.some(e=>!e)||new Set(selected.map(e=>e.id)).size!==selected.length)throw Error("invalid selection");return {template,entries:selected,photos:Boolean(photos)};}
export function studentPrompts(e){return e.kind?["どんな特徴がある？","どんな環境で出会うことがある？","どんな危険がある？","見つけたらどう行動する？"]:["体の特徴・大きさ","すみか・日本での分布（概略）","絶滅の危機にある理由","いのちを守る取り組み"];}
export function referenceFor(e){const m=resolvedMedia(e);return {name:e.name,source:e.kind?e.source.url:e.source,sourceLabel:e.kind?e.source.label:(e.sourceLabel||"環境省：種別解説"),rank:e.kind?"絶滅危惧評価は対象外":e.rank+" "+ranks[e.rank]+"（"+e.year+"年）",media:hasPhoto(e)?m:null};}
