import {prefectureMatch} from "./prefecture-model.mjs";
export const regions = ["北海道","東北","関東","中部","近畿","中国","四国","九州","奄美","沖縄","小笠原"];
export const groups = ["哺乳類","鳥類","爬虫類","両生類","魚類","昆虫","貝類","その他動物","植物","菌類"];
export const habitats = ["森林","湿地","河川・湖沼","高山","草地・低木林","海・海岸"];
export const ranks = {CR:"絶滅危惧ⅠA類",EN:"絶滅危惧ⅠB類",I:"絶滅危惧Ⅰ類（CR+EN）",VU:"絶滅危惧Ⅱ類",NT:"準絶滅危惧",DD:"情報不足",EX:"絶滅",EW:"野生絶滅"};
export const rankMeaning = {CR:"野生で絶滅する危険が極めて高い",EN:"野生で絶滅する危険が高い",I:"絶滅する危険が高く、国の評価でⅠA類とⅠB類を分けていない",VU:"絶滅の危険が増大している",NT:"将来、絶滅危惧種になる可能性がある",DD:"評価に必要な情報が不足している",EX:"絶滅したと考えられる",EW:"自然分布域の野生では存続していない"};
export const isThreatened = s => ["CR","EN","I","VU"].includes(s.rank);
export const initialFilters = () => ({region:"",prefecture:"",group:"",rank:"",habitat:"",scope:"threatened",query:"",media:""});
const normalize = s => String(s||"").normalize("NFKC").toLocaleLowerCase("ja").replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).trim();
export function filterSpecies(data,f={}) {
 const q=normalize(f.query);
 return data.filter(s=>(!f.region||s.regions.includes(f.region))&&prefectureMatch(s,f.prefecture)&&(!f.group||s.group===f.group)&&(!f.rank||s.rank===f.rank)&&(!f.habitat||s.habitats.includes(f.habitat))&&(!f.scope||f.scope==="all"||(f.scope==="threatened"&&isThreatened(s))||(f.scope==="species"&&s.taxon==="種"&&isThreatened(s))||(f.scope==="subspecies"&&s.taxon==="亜種"&&isThreatened(s))||(f.scope==="watch"&&s.rank==="NT"))&&(!q||normalize([s.name,s.scientific,s.previousScientific,s.group,...s.regions,...s.habitats].join(" ")).includes(q)));
}
export function readState(storage) {
 const empty={discovered:[],notes:{},level:"standard",contrast:false};
 try {const v=JSON.parse(storage.getItem("inochi-no-chizu-v1")||"null");if(!v||typeof v!=="object")return empty;return {discovered:Array.isArray(v.discovered)?[...new Set(v.discovered.filter(x=>typeof x==="string"))]:[],notes:v.notes&&typeof v.notes==="object"&&!Array.isArray(v.notes)?Object.fromEntries(Object.entries(v.notes).filter(([k,x])=>typeof x==="string"&&!["__proto__","constructor","prototype"].includes(k))):{},level:v.level==="easy"?"easy":"standard",contrast:v.contrast===true};} catch{return empty;}
}
export function writeState(storage,state) {try{storage.setItem("inochi-no-chizu-v1",JSON.stringify(state));return true;}catch{return false;}}
export function quizOptions(data,answer,offset=0){const pool=data.filter(s=>s.id!==answer.id);const same=pool.filter(s=>s.group===answer.group);const other=pool.filter(s=>s.group!==answer.group);const ordered=[...same,...other];const n=ordered.length;const opts=[answer,...Array.from({length:Math.min(2,n)},(_,i)=>ordered[(offset+i)%n])];const k=offset%opts.length;return opts.slice(k).concat(opts.slice(0,k));}
