import {prefectures,bounds,prefectureByCode,prefectureCodes,relatedRegions,pathFor} from "./prefecture-model.mjs";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function renderPrefMap(species,filters,scopeFilter){
 const candidates=scopeFilter(species,{...filters,region:"",prefecture:"",query:"",group:"",rank:"",habitat:""});
 const counts=Object.fromEntries(prefectures.map(p=>[p.code,candidates.filter(s=>prefectureCodes(s).includes(p.code)).length]));
 const current=prefectureByCode(filters.prefecture),selectedRegion=filters.region;
 const selection=current?.name||selectedRegion||"全国";
 const regionList=current?relatedRegions(current.code):selectedRegion==="奄美"?["九州"]:selectedRegion==="小笠原"?["関東"]:selectedRegion?[selectedRegion]:[];
 const regional=prefectures.filter(p=>!regionList.length||regionList.some(r=>relatedRegions(p.code).includes(r)));
 const paths=prefectures.map(p=>'<path data-pref-shape="'+p.code+'" class="pref-shape '+(current?.code===p.code?"selected":selectedRegion&&relatedRegions(p.code).includes(selectedRegion)?"region-active":counts[p.code]?"has-records":"")+'" d="'+pathFor(p)+'" role="button" tabindex="0" aria-pressed="'+(current?.code===p.code)+'" aria-label="'+esc(p.name+" 収録確認 "+counts[p.code]+"項目")+'"><title>'+esc(p.name+" · "+counts[p.code]+"項目")+'</title></path>').join("");
 const buttons=regional.map(p=>'<button type="button" class="pref-button" data-pref-select="'+p.code+'" aria-pressed="'+(current?.code===p.code)+'"><strong>'+esc(p.name)+'</strong><small>'+counts[p.code]+'項目</small></button>').join("");
 return '<div class="prefmap"><div class="prefmap-caption"><span>選択中</span><strong>'+esc(selection)+'</strong>'+(current?'<button class="region-chip" data-pref-clear>全国に戻る</button>':'')+'</div><svg viewBox="-35 -35 '+(bounds.maxX+70)+' '+(bounds.maxY+70)+'" role="group" aria-label="47都道府県の簡略地図" class="pref-svg"><g fill-rule="evenodd">'+paths+'</g></svg><div class="map-key"><span><i class="known-swatch"></i>都道府県と結び付けた収録あり</span><span><i class="unknown-swatch"></i>未収録・未照合</span></div><p class="map-caption">境界は簡略表示。生息地の位置や個体数は示しません。島しょ部は下の地域ボタンからも選べます。</p><div class="pref-pick"><h3>都道府県からさがす</h3><div class="pref-buttons">'+buttons+'</div></div></div>';
}
export function prefectureCaption(code){const p=prefectureByCode(code);return p?p.name:null;}
export function relatedButtons(code){return relatedRegions(code).map(r=>'<button class="secondary" data-pref-region="'+esc(r)+'">'+esc(r)+'地方・地域の図鑑も見る</button>').join("");}
