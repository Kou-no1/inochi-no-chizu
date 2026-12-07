import {prefectures,bounds} from "./prefecture-data.mjs";
export {prefectures,bounds};
const islandRegion={"沖縄":"47","奄美":"46","小笠原":"13"};
export const prefectureByCode=code=>prefectures.find(p=>p.code===code);
export function prefectureCodes(e){return [...new Set([...(e.prefectureCodes||[]),...e.regions.filter(r=>islandRegion[r]).map(r=>islandRegion[r])])];}
export function prefectureMatch(e,code){return !code||prefectureCodes(e).includes(code);}
export function relatedRegions(code){const p=prefectureByCode(code);if(!p)return [];const r=p.region==="九州・沖縄"?"九州":p.region;return code==="13"?["関東","小笠原"]:code==="46"?["九州","奄美"]:code==="47"?["沖縄"]:[r];}
export function pathFor(p){return p.rings.map(r=>"M"+Array.from({length:r.length/2},(_,i)=>r[i*2]+","+r[i*2+1]).join("L")+"Z").join(" ");}
