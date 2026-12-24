// Phase108b: source-reading comparison, not a substitute for verified anatomy images.
import {extinctEntries} from "./extinct-data.mjs";
import {sizeLessons} from "./size-lab.mjs";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export const anatomySources=freeze({
 "nhm-elephant":{institution:"Natural History Museum, London",title:"Were all mammoths woolly?",url:"https://www.nhm.ac.uk/discover/were-all-mammoths-woolly.html"},
 "nhm-molars":{institution:"Natural History Museum, London",title:"Mammoth evolution as a model for species origins",url:"https://www.nhm.ac.uk/our-science/research/projects/mammoth-evolution-model-species-origins.html"},
 "nhm-divergence":{institution:"Natural History Museum, London",title:"Convergent evolution explained with 13 examples",url:"https://www.nhm.ac.uk/discover/convergent-evolution.html"},
 "florida-cat":{institution:"Florida Museum of Natural History",title:"Smilodon fatalis",url:"https://www.floridamuseum.ufl.edu/florida-vertebrate-fossils/species/smilodon-fatalis/"},
 "labrea-cat":{institution:"La Brea Tar Pits",title:"Smilodon, Saber-Tooths, and Tigers…Oh My!",url:"https://tarpits.org/stories/smilodon-saber-tooths-and-tigersoh-my"},
 "labrea-forelimbs":{institution:"La Brea Tar Pits",title:"Pick Your Summer! Chill or Fierce? Sloth or Saber-toothed?",url:"https://tarpits.org/stories/pick-your-summer-chill-or-fierce-sloth-or-saber-toothed"},
 "si-tiger":{institution:"Smithsonian National Zoo",title:"Tiger",url:"https://nationalzoo.si.edu/animals/tiger"},
 "newton2021":{institution:"Newton et al. (2021), Communications Biology",title:"Ontogenetic origins of cranial convergence between the extinct marsupial thylacine and placental gray wolf",url:"https://doi.org/10.1038/s42003-020-01569-x"},
 "rovinsky2021":{institution:"Rovinsky et al. (2021), BMC Ecology and Evolution",title:"Functional ecological convergence between the thylacine and small prey-focused canids",url:"https://doi.org/10.1186/s12862-021-01788-8"},
 "figueirido2011":{institution:"Figueirido & Janis (2011), Biology Letters",title:"The predatory behaviour of the thylacine: Tasmanian tiger or marsupial wolf?",url:"https://doi.org/10.1098/rsbl.2011.0364"},
 "oxford-dodo":{institution:"Oxford University Museum of Natural History",title:"The Oxford Dodo",url:"https://www.oumnh.ox.ac.uk/learn-the-oxford-dodo"},
 "oxford-dna":{institution:"Oxford University Museum of Natural History",title:"How did the Dodo evolve?",url:"https://www.oumnh.ox.ac.uk/learn-how-did-dodo-evolve"},
 "oxford-appearance":{institution:"Oxford University Museum of Natural History",title:"The Oxford Dodo",url:"https://oumnh.ox.ac.uk/oxford-dodo-0"}
});
export const anatomyKinds=freeze({
 "documented-feature":"標本・資料に記された特徴",
 "research-inference":"研究からの推定",
 "relationship":"分類・系統の資料",
 "competing-results":"研究結果の違い",
 "limits":"まだ分からないこと"
});
// Paired descriptions are source summaries. They never claim that a learner
// has observed the original specimen. Unknown counterparts remain explicit.
export const anatomyLessons=freeze([
 {id:"elephant",title:"マンモスとゾウ",extinctId:"extinct-woolly-mammoth",living:{id:"living-asian-elephant",name:"アジアゾウ",scientific:"Elephas maximus"},sizeId:"elephant-height",theme:"共通の祖先と環境への適応",parts:[
  {id:"tusks",label:"牙と頭部",kind:"documented-feature",left:"牙は大きく曲がり、らせん状の曲がり方が特徴とされる。",right:"現生ゾウの牙は比較的単純な曲がり方をする。",takeaway:"同じゾウ科でも牙や頭骨の形に違いがある。",limit:"牙の有無・長さ・形には性別や個体差がある。すべてのアジアゾウに同じ大きな牙があるとはいえない。",sources:["nhm-elephant"]},
  {id:"coat",label:"体毛と耳",kind:"research-inference",left:"厚い体毛と小さな耳など、寒い環境に適応した特徴がある。",right:"体毛はまばらで、マンモスより耳が大きい。",takeaway:"体の特徴と環境との関係を考えることができる。",limit:"復元画の毛色や一個体の姿から全個体を決めない。現在の環境だけで昔の進化を説明しきれない。",sources:["nhm-divergence","nhm-elephant"]},
  {id:"molars",label:"奥歯と系統",kind:"relationship",left:"化石の奥歯の高さやエナメル質の隆線から、食性と進化の変化を研究している。",right:"同じゾウ科の現生の仲間。マンモスから直接生じた種ではない。",takeaway:"歯の化石と年代の資料は進化を調べる手がかりになる。",limit:"奥歯の形だけで全ての食べ物や季節を確定しない。系統と個体の成長を混同しない。",sources:["nhm-molars","nhm-elephant"]}
 ],question:{prompt:"今のアジアゾウは、ケナガマンモスがそのまま進化した動物？",choices:["そうだ","違う。共通の祖先を持つ別の系統","体毛が少なければ別の科"],correct:1,explanation:"両者はゾウ科の仲間だが、マンモスが現生ゾウへ直接変化したわけではない。",sources:["nhm-elephant"]}},
 {id:"saber-cat",title:"スミロドンとトラ",extinctId:"extinct-smilodon-fatalis",living:{id:"living-tiger",name:"トラ",scientific:"Panthera tigris"},sizeId:"cat-mass",theme:"歯・骨格と暮らしの推定",parts:[
  {id:"canines",label:"犬歯",kind:"documented-feature",left:"ファタリス種は長く湾曲した上犬歯を持ち、その形態を化石から調べられる。",right:"鋭い歯と強いあごを持つネコ科の現生動物。",takeaway:"歯を比べると、同じネコ科の中でも形態が異なると分かる。",limit:"犬歯の長さだけで強さや狩りの成功率を決められない。",sources:["florida-cat","si-tiger"]},
  {id:"limbs",label:"四肢と動き",kind:"research-inference",left:"丈夫な前肢の骨や傷の研究から、体の使い方を推定している。",right:"強い体と俊敏な動きを持ち、待ち伏せなどをすることが資料に記されている。",takeaway:"絶滅動物は骨格、現生動物は観察など、使える証拠が違う。",limit:"化石から一連の行動を直接見たわけではない。体重・骨の太さだけで運動能力を順位付けしない。",sources:["labrea-forelimbs","si-tiger"]},
  {id:"coat",label:"毛の模様と分類",kind:"limits",left:"毛色や模様は化石だけから確定しにくく、復元画によって描き方が違う。",right:"縞模様が特徴で、個体ごとに模様が違う。",takeaway:"スミロドンはネコ科だが、現生のトラそのものではない。",limit:"サーベルタイガーという通称でトラの縞模様を移して描かない。",sources:["labrea-cat","si-tiger"]}
 ],question:{prompt:"スミロドンの復元画にトラのような縞がある。どう考える？",choices:["通称にタイガーとあるので正確","化石から必ず縞が見つかった","模様の根拠を調べ、未確認なら復元上の推定とする"],correct:2,explanation:"復元画の見た目をそのまま証拠にせず、どの特徴が資料で確認されているか調べよう。",sources:["labrea-cat","si-tiger"]}},
 {id:"marsupial",title:"フクロオオカミとオオカミ",extinctId:"extinct-thylacine",living:{id:"living-gray-wolf",name:"タイリクオオカミ",scientific:"Canis lupus"},sizeId:null,theme:"収斂進化と研究方法の違い",parts:[
  {id:"skull",label:"頭骨の形",kind:"relationship",left:"有袋類。頭骨の形がオオカミと似ている点を比較した発生研究がある。",right:"真獣類のイヌ科。フクロオオカミとは離れた系統。",takeaway:"離れた系統で似た特徴が生じることを収斂進化という。",limit:"2021年の発生研究は頭骨の成長と形の類似を扱う。近縁関係や生態全体の一致を証明するものではない。",sources:["newton2021"]},
  {id:"ecology",label:"頭骨と食性",kind:"competing-results",left:"別の2021年研究は、多数の肉食哺乳類と頭骨を比較した結果、オオカミとの収斂を支持する証拠が乏しいと報告した。",right:"比較対象に含まれる。研究では、フクロオオカミは小型の獲物を捕る別のイヌ科に近い傾向を示した。",takeaway:"似た形という印象と、測定して推定した機能・生態は同じではない。",limit:"研究の問い、標本、比較する分類群、分析法が異なる。どちらか一方から全ての狩り方を断定しない。",sources:["newton2021","rovinsky2021"]},
  {id:"forelimb",label:"前肢の関節",kind:"research-inference",left:"肘の骨格を分析し、待ち伏せ型に近い動きを推定した研究がある。",right:"同研究では、追跡型のイヌ科の比較例として扱われている。",takeaway:"頭骨だけでなく、四肢の資料も調べると仮説を検討できる。",limit:"骨格からの推定であり、一個体ごとの行動や群れの行動を直接観察した記録ではない。",sources:["figueirido2011"]}
 ],question:{prompt:"似た頭骨があることだけで、狩り方も同じだと言える？",choices:["言えない。異なる研究や骨格・生態の資料を確かめる","同じだと断定できる","同じ種と考えてよい"],correct:0,explanation:"収斂した形態と機能・生態の同一性は別の問い。研究方法の違いも確認しよう。",sources:["newton2021","rovinsky2021"]}},
 {id:"dodo",title:"ドードーと現生のハト",extinctId:"extinct-dodo",living:{id:"living-nicobar-pigeon",name:"ミノバト",scientific:"Caloenas nicobarica"},sizeId:null,theme:"見た目だけでは分からない系統",parts:[
  {id:"head",label:"頭部と足の標本",kind:"documented-feature",left:"オックスフォードには頭骨・頭部の皮膚や足の骨などが保存されている。",right:"現生の比較対象。今回は同じ測定条件の頭骨標本を採用していない。",takeaway:"残された標本から確かめられる特徴を、記録画と区別する。",limit:"標本のない部位や生きていた個体全体の正確な姿は、少数の標本だけでは確定できない。",sources:["oxford-dodo","oxford-appearance"]},
  {id:"dna",label:"DNAと系統",kind:"relationship",left:"保存組織のDNA解析などにより、ハトの仲間と分かった。",right:"ドードーとロドリゲスドードーの最も近い現生の仲間として博物館が紹介している。",takeaway:"見た目が違っても、DNAなどから系統上の近さを調べられる。",limit:"現生のミノバトがドードーそのものの直接の祖先・子孫だという意味ではない。",sources:["oxford-dna"]},
  {id:"flight",label:"島の暮らしと飛ぶ力",kind:"research-inference",left:"飛べない鳥。島で地上生活に適応していったと考えられている。",right:"現生の近縁種。今回の資料では翼の測定値を並べる比較はしていない。",takeaway:"島の環境と体の特徴が変化してきた過程を考えよう。",limit:"島に住む鳥が必ず飛べなくなるわけではない。現在の外見から過去の個体の行動を決めない。",sources:["oxford-dna","oxford-dodo"]}
 ],question:{prompt:"見た目が大きく違うドードーとミノバトを、どんな資料で系統比較できる？",choices:["体重だけ","DNAの研究など、共通の祖先を調べる資料","昔の絵の色だけ"],correct:1,explanation:"DNAなどの証拠を組み合わせて系統を考えよう。見た目だけでは近さを決められない。",sources:["oxford-dna"]}}
]);
export function validateAnatomy(lessons=anatomyLessons){
 if(!Array.isArray(lessons)||!lessons.length)throw Error("missing anatomy lessons");
 const ids=new Set();
 const validSources=xs=>Array.isArray(xs)&&xs.length>0&&new Set(xs).size===xs.length&&xs.every(k=>Object.hasOwn(anatomySources,k));
 for(const l of lessons){
  if(!/^[a-z-]+$/.test(l.id)||ids.has(l.id)||!extinctEntries.some(x=>x.id===l.extinctId)||!/^living-[a-z-]+$/.test(l.living?.id||"")||!l.living.name||!l.living.scientific||!l.theme||!l.title||l.parts.length!==3)throw Error("invalid anatomy lesson");
  if(l.sizeId!==null&&!sizeLessons.some(s=>s.id===l.sizeId&&s.ids.some(id=>id.startsWith(l.id==="elephant"?"mammoth-":"smilodon-"))))throw Error("invalid size handoff");
  ids.add(l.id);const parts=new Set();
  for(const p of l.parts){
   if(!/^[a-z-]+$/.test(p.id)||parts.has(p.id)||!Object.hasOwn(anatomyKinds,p.kind)||![p.label,p.left,p.right,p.takeaway,p.limit].every(x=>typeof x==="string"&&x.trim())||!validSources(p.sources))throw Error("invalid anatomy evidence");
   if(Object.keys(p).some(k=>!["id","label","kind","left","right","takeaway","limit","sources"].includes(k)))throw Error("unreviewed asset metadata");
   parts.add(p.id);
  }
  const q=l.question;
  if(!q.prompt||!q.explanation||!Array.isArray(q.choices)||q.choices.length!==3||!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.choices.length||!validSources(q.sources))throw Error("invalid anatomy question");
 }
 return true;
}
validateAnatomy();
export function anatomyLesson(id){
 const l=anatomyLessons.find(x=>x.id===id);if(!l)return null;
 const sources=ids=>ids.map(id=>({...anatomySources[id],id}));
 const extinct=extinctEntries.find(x=>x.id===l.extinctId);
 return {...l,extinct,parts:l.parts.map(p=>({...p,kindLabel:anatomyKinds[p.kind],references:sources(p.sources)})),question:{...l.question,references:sources(l.question.sources)}};
}
export function anatomyAnswer(id,choice){
 const l=anatomyLesson(id);
 if(!l||!Number.isInteger(choice)||choice<0||choice>=l.question.choices.length)return null;
 return {correct:choice===l.question.correct,explanation:l.question.explanation,references:l.question.references};
}
