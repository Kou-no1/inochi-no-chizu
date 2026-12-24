import {worksheetLinks} from "./worksheet-links.mjs";
import {comparisonSheetCodes,comparisonSheetForCode} from "./photo-comparison-model.mjs";
const guidedRows=comparisonSheetCodes.map(id=>{const plan=comparisonSheetForCode(id);return Object.freeze({id,kind:"photo-inquiry",speciesIds:Object.freeze(plan.photos.map(p=>p.id))});});
const map=new Map([...worksheetLinks,...guidedRows].map(r=>[r.id,r]));
export function normalizeWorksheetId(value){
 if(typeof value!=="string"||value.length>80)return "";
 const s=value.normalize("NFKC").trim().toUpperCase().replace(/[‐‑‒–—−]/g,"-").replace(/\s+/g,"");
 return /^(?:IC01-(?:\d{2}-[AB]|C\d{2})|IC02-P0[1-4])$/.test(s)?s:"";
}
export const worksheetFor=value=>map.get(normalizeWorksheetId(value))||null;
export function worksheetActions(row){
 if(!row||worksheetFor(row.id)!==row)return [];
 const actions=row.speciesIds.map(id=>({kind:"detail",id,route:"detail/"+id}));
 if(row.kind==="photo-inquiry")actions.push({kind:"photo-inquiry",id:row.speciesIds[0],route:"compare/observe/"+row.id,second:row.speciesIds[1]});
 if(row.kind==="compare")actions.push({kind:"compare",id:row.speciesIds[0],route:"compare/pair/"+row.speciesIds[0],second:row.speciesIds[1]});
 for(const id of row.speciesIds)actions.push({kind:"journal",id,route:"journal/"+id});
 return actions;
}
