import {hasPhoto,resolvedMedia} from "./media.mjs";
export const galleryGroups=[["all","すべて"],["endemic","固有種・固有亜種"],["animal","危険動物"],["plant","危険植物"],["fungus","毒キノコ"]];
const clean=s=>String(s??"").normalize("NFKC").toLocaleLowerCase("ja").replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).trim();
export function galleryLabel(e){return e.kind?({animal:"危険動物",plant:"危険植物",fungus:"毒キノコ"})[e.kind]:e.group+"・固有"+e.taxon;}
export function selectGallery(entries,{group="all",query="",favoritesOnly=false,favorites=[]}={}){
 const q=clean(query),ids=new Set(favorites);
 return entries.filter(e=>hasPhoto(e)&&(group==="all"||(group==="endemic"?!e.kind:e.kind===group))&&(!favoritesOnly||ids.has(e.id))&&(!q||clean([e.name,e.scientific,e.previousScientific,e.reading,e.group,resolvedMedia(e).subject,galleryLabel(e)].filter(Boolean).join(" ")).includes(q)));
}
export const adjacent=(entries,id,delta)=>{const index=entries.findIndex(x=>x.id===id);return index<0?null:entries[index+delta]||null;};
export const availableQuestions=(questions,entries)=>questions.filter(q=>entries.some(e=>e.id===q.entryId&&hasPhoto(e)));
const key="inochi-gallery-v1";
export function readGalleryState(storage,entries,questions){const empty={favorites:[],completed:[]},validE=new Set(entries.filter(hasPhoto).map(e=>e.id)),validQ=new Set(questions.map(q=>q.id));try{const obj=JSON.parse(storage.getItem(key)||"{}"),keep=(v,ids)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==="string"&&ids.has(x)))]:[];return {favorites:keep(obj?.favorites,validE),completed:keep(obj?.completed,validQ)};}catch{return empty;}}
export function writeGalleryState(storage,value){try{storage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export function toggleFavorite(state,id,entries){if(!entries.some(e=>e.id===id&&hasPhoto(e)))return state;return {...state,favorites:state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id]};}
export function recordAnswer(state,q,choice){if(choice!==q.correct||state.completed.includes(q.id))return state;return {...state,completed:[...state.completed,q.id]};}
