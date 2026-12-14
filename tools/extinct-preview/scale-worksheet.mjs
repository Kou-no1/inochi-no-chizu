import {SCALE_EXHIBIT} from "./scale-3d-model.mjs";
const chart=document.createElement("div");chart.className="range-chart";chart.setAttribute("role","img");chart.setAttribute("aria-label",SCALE_EXHIBIT.rows.map(r=>r.name+" "+r.lowCm+"〜"+r.highCm+"cm").join("、"));
const pct=n=>100*n/SCALE_EXHIBIT.maxCm;
for(let n=0;n<=SCALE_EXHIBIT.maxCm;n+=100){const tick=document.createElement("div");tick.className="range-tick";tick.style.bottom=pct(n)+"%";const label=document.createElement("span");label.textContent=n+"cm";tick.append(label);chart.append(tick);}
for(const r of SCALE_EXHIBIT.rows){const col=document.createElement("div");col.className="range-column";const band=document.createElement("div");band.className="range-band";band.style.bottom=pct(r.lowCm)+"%";band.style.height=pct(r.highCm-r.lowCm)+"%";const label=document.createElement("div");label.className="range-name";label.textContent=r.name;col.append(band,label);chart.append(col);}
document.getElementById("comparison").append(chart);
for(const r of SCALE_EXHIBIT.rows){const p=document.createElement("p");p.textContent=r.name+"："+r.lowCm+"〜"+r.highCm+"cm。"+r.source.institution+" "+r.source.url;document.getElementById("sources").append(p);}
const note=document.createElement("p");note.textContent="資料の概略範囲であり、全個体の上下限ではありません。";document.getElementById("sources").append(note);
document.getElementById("print").addEventListener("click",()=>window.print());