import {metrics,measurements,references} from "./measurements.mjs";
export const cm=v=>String(Number(v.toFixed(3)));
export function lengthLabel(m){const approx=m.precision.startsWith("approx")?"約":"";return approx+cm(m.min)+(m.min!==m.max?"〜"+cm(m.max):"")+" cm";}
export function scaleFor(values){const high=Math.max(1,...values.filter(v=>Number.isFinite(v)&&v>0));const pow=10**Math.floor(Math.log10(high/4));const step=[1,2,2.5,5,10].map(n=>n*pow).find(n=>n>=high/5)||10*pow;const max=Number((Math.ceil(high/step)*step).toFixed(8));return {max,step,ticks:Array.from({length:Math.round(max/step)+1},(_,i)=>Number((i*step).toFixed(8)))};}
export function barFractions(m,scale){if(!Number.isFinite(scale)||scale<=0||!Number.isFinite(m.min)||!Number.isFinite(m.max)||m.min<0||m.max<m.min||m.max>scale)throw Error("invalid measurement scale");return {certain:100*m.min/scale,range:100*(m.max-m.min)/scale};}
export function getMeasurement(key){return measurements.find(m=>m.key===key);}
export function measurementRows(keys,refs){const items=[...new Set(keys)].map(getMeasurement).filter(Boolean);const objects=[...new Set(refs)].map(id=>references.find(r=>r.id===id)).filter(Boolean).map(r=>({key:r.id,name:r.name,metric:"reference",min:r.cm,max:r.cm,precision:"reported",reference:true}));const rows=[...items,...objects];const scale=scaleFor(rows.map(m=>m.max));return {rows,scale};}
export function sameMetric(keys){return new Set(keys.map(getMeasurement).filter(Boolean).map(m=>m.metric)).size<=1;}
export function searchEntries(entries,query,group){const n=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).trim();const q=n(query);return entries.filter(e=>(!group||e.group===group)&&(!q||n(e.name+" "+(e.scientific||e.reading||"")).includes(q)));}
export function updateSelection(ids,id,limit){if(ids.includes(id))return ids.filter(x=>x!==id);if(ids.length>=limit)return ids.slice();return [...ids,id];}
export function choosePair(pair,id,slot){if(![0,1].includes(slot)||pair[1-slot]===id)return pair.slice();const next=pair.slice();next[slot]=id;return next;}
export function compareFacts(e,rankNames){if(!e)return {};return e.kind?{"図鑑":"危険生物","分類":({animal:"危険動物",plant:"危険植物",fungus:"毒キノコ"})[e.kind],"すみか・環境":e.places.join("・"),"特徴":e.traits,"注意すること":e.risk,"守る行動":e.action,"評価":"対象外（この図鑑では未評価）"}:{"図鑑":"固有種・固有亜種","分類":e.group+"／固有"+e.taxon,"すみか・環境":e.habitats.join("・"),"特徴":e.description,"注意すること":e.threat,"守る行動":e.protection,"評価":e.rank+" "+rankNames[e.rank]+"（"+e.year+"年）"};}
export {metrics,measurements,references};
