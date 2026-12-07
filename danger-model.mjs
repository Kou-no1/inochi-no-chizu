export const kinds={animal:"危険動物",plant:"危険植物",fungus:"毒キノコ"};
export const places=["学校・公園","庭・畑","山・森","草むら・水辺","海・磯"];
export const hazards=["かまれる・おそわれる","刺される","触れる","食べる","感染症"];
export const normalize=s=>String(s??"").normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).trim();
export const filterDanger=(data,f={})=>data.filter(e=>(!f.kind||e.kind===f.kind)&&(!f.place||e.places.includes(f.place))&&(!f.hazard||e.hazards.includes(f.hazard))&&(!normalize(f.query)||normalize([e.name,e.reading,kinds[e.kind],...e.places,...e.hazards].join(" ")).includes(normalize(f.query))));
export const readProgress=(storage,missions)=>{try{const raw=JSON.parse(storage.getItem("inochi-danger-v1")||"{}");const valid=new Set(missions.map(m=>m.id));return {passed:Array.isArray(raw?.passed)?[...new Set(raw.passed.filter(x=>valid.has(x)))]:[]};}catch{return {passed:[]};}};
export const saveProgress=(storage,p)=>{try{storage.setItem("inochi-danger-v1",JSON.stringify(p));return true;}catch{return false;}};
export const emergencySource="https://www.j-poison-ic.jp/general-public/response-to-a-poisoning-accident/at-home/";
