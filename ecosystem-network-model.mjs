import {ecosystemLessons} from "./ecosystem-data.mjs";

// Only relationships already documented in the linked existing lessons.
// A single case is a conceptual network, not a complete local food web.
const resources={
 "forest-rail":[["small-animals","昆虫などの小動物","餌の選択肢が少なくなる可能性がある。"]],
 "island-bat":[["fruit","植物の果実","果実を食べる機会が減るかもしれない。"],["nectar","花蜜","花蜜を利用できる機会が減るかもしれない。"],["leaves","葉","葉を食べる機会が減るかもしれない。"]],
 "tidal-cat":[["frogs","カエル","カエルを餌にできる機会が減るかもしれない。"],["insects","昆虫","昆虫を餌にできる機会が減るかもしれない。"],["birds","鳥など","鳥などを餌にできる機会が減るかもしれない。"]],
 "mountain-bird":[["buds","高山植物の芽","植物の芽を食べる機会が減るかもしれない。"],["seeds","高山植物の種子","種子を食べる機会が減るかもしれない。"]],
 "mussel-fish":[["mussels","淡水の二枚貝","産卵し、卵が育つ場所が少なくなる可能性がある。"]],
 "tree-woodpecker":[["mature-forest","大きな木のある森","巣を作れる場所が少なくなる可能性がある。"]],
 "rice-river":[["connected-water","川と水路・水田のつながり","利用できる水辺の環境が減る可能性がある。"]]
};
export const networkCases=ecosystemLessons.map(l=>({
 ...l,resources:resources[l.id].map(([id,label,effect])=>({id,label,effect}))
}));
export const relationChoices=[
 {id:"food",label:"食べる・食べられる",arrow:"食べられるもの → 食べるもの"},
 {id:"breeding",label:"繁殖を支える",arrow:"卵が育つ場所を支える →"},
 {id:"habitat",label:"すみかを支える",arrow:"生活する環境を支える →"}
];
export function networkCase(id){return networkCases.find(c=>c.id===id)||null;}
export function networkCasesForHabitat(habitat){return networkCases.filter(c=>c.habitat.split("・").includes(habitat)||c.habitat===habitat);}
export function networkCaseForSpecies(id){return networkCases.find(c=>c.entryId===id)||null;}
export function networkScenario(c,id){
 const selected=c?.resources.find(r=>r.id===id);
 if(!selected)return null;
 return {selected:selected.id,label:selected.label,effect:selected.effect,otherLinks:c.resources.filter(r=>r.id!==id).map(r=>r.id),
  caveat:"この図は一部の関係だけを示す学習モデル。別の餌や環境、季節なども影響するため、実際の個体数や影響の大きさは予測できません。"};
}
export function checkRelation(c,id){
 if(!c||!relationChoices.some(r=>r.id===id))return null;
 return id===c.type?{correct:true,text:"正解！ "+c.explain}:{correct:false,text:"もう一度考えよう。矢印の意味と資料を見直してね。"};
}
