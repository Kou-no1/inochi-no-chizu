import {SCALE_EXHIBIT,SCALE_MISSIONS,scaleObservation} from "./scale-3d-model.mjs";
for(const m of SCALE_MISSIONS){const p=document.createElement("p");p.textContent=m.heightCm+"cm："+m.choices[scaleObservation(m.heightCm).choice]+"。"+m.explanation;document.getElementById("answers").append(p);}
for(const r of SCALE_EXHIBIT.rows){const p=document.createElement("p");p.textContent=r.name+"："+r.lowCm+"〜"+r.highCm+"cm。"+r.source.institution+" "+r.source.url;document.getElementById("sources").append(p);}
document.getElementById("print").addEventListener("click",()=>window.print());
