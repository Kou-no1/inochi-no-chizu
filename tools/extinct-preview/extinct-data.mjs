// S56 / Phase106a. Review-only source-based exhibit; not the live atlas.
export const exhibitVersion="106a-review";
export const extinctEntries=Object.freeze([
 {id:"extinct-dodo",name:"ドードー",scientific:"Raphus cucullatus",rank:"species",period:"historical",status:"museum-described-extinct",assessment:null,review:"source-checked-draft",region:"モーリシャス島（過去の分布）",summary:"飛べない鳥。残された骨や皮膚、当時の絵・記録から姿や暮らしを研究する。",records:[
  {kind:"last-accepted-sighting",year:1662,label:"広く採用されている最後の目撃記録",source:"oxford"},
  {kind:"catalog-record",year:1656,label:"トラデスカント・コレクションの記載",source:"oxford"}
 ],evidence:[{kind:"specimen",text:"オックスフォードに頭部の皮膚や骨などが残る。",source:"oxford"},{kind:"historical-art",text:"17世紀の絵や記述があるが、正確な姿には不明な点が残る。",source:"oxford-detail"}],factors:[{text:"持ち込まれた動物の影響や人間による捕獲が関係したと考えられている。",certainty:"推定・複合要因",source:"oxford"}],uncertainty:"目撃記録の年を最後の個体が死んだ年と同一視しない。オックスフォードの別の教育ページには1681年との記述もあり、資料間の相違を残す。",sources:[
  {id:"oxford",institution:"Oxford University Museum of Natural History",title:"The Oxford Dodo",url:"https://oumnh.ox.ac.uk/learn-the-oxford-dodo"},
  {id:"oxford-detail",institution:"Oxford University Museum of Natural History",title:"The Oxford Dodo (scientific name and appearance)",url:"https://oumnh.ox.ac.uk/oxford-dodo-0"},
  {id:"oxford-learning",institution:"Oxford University Museum of Natural History",title:"Dodo (Learning Zone; different sighting date)",url:"https://learningzone.oumnh.ox.ac.uk/dodo"}
 ],question:{prompt:"1662年の目撃記録から、何が言える？",choices:["最後の個体がその年に死んだと断定できる","資料に広く採用された目撃記録の年だと説明できる","その年の全個体数が分かる"],correct:1,explanation:"目撃記録と絶滅が起きた時期は別の情報。分からないことは残しておこう。",source:"oxford"}},
 {id:"extinct-great-auk",name:"オオウミガラス",scientific:"Pinguinus impennis",rank:"species",period:"historical",status:"museum-described-extinct",assessment:null,review:"source-checked-draft",region:"北大西洋（過去の分布）",summary:"飛べない海鳥。剥製・卵・歴史資料から、暮らしや人間活動との関係を考える。",records:[
  {kind:"last-known-breeding-pair",year:1844,label:"最後とされる繁殖ペアの記録",source:"nhm"},
  {kind:"reported-sighting",year:1852,label:"博物館解説にある後年の目撃記述（確度の独立確認待ち）",source:"nhm"}
 ],evidence:[{kind:"specimen",text:"博物館に剥製標本と卵が保存されている。",source:"nhm"}],factors:[{text:"肉、羽毛、油、収集などを目的とした過剰な捕獲が大きく影響した。",certainty:"博物館資料に基づく説明",source:"nhm"}],uncertainty:"1844年の繁殖ペアと1852年の目撃記述は異なる種類の記録。絶滅年を一つに決めない。別の博物館解説は1844年を絶滅年として記す。",sources:[
  {id:"nhm",institution:"Natural History Museum, London",title:"When worlds collide: The lesson of the great auk",url:"https://www.nhm.ac.uk/discover/worlds-collide-great-auk.html"},
  {id:"nhm-banks",institution:"Natural History Museum, London",title:"Joseph Banks: scientist, explorer and botanist",url:"https://www.nhm.ac.uk/discover/joseph-banks-scientist-explorer-and-botanist.html"}
 ],question:{prompt:"1844年と1852年の記録を比べるときに大切なのは？",choices:["同じ出来事としてまとめる","新しい方だけを絶滅年にする","記録の種類と確かさを分ける"],correct:2,explanation:"繁殖ペアと目撃記述は別の証拠。確かさも区別する。",source:"nhm"}},
 {id:"extinct-passenger-pigeon",name:"リョコウバト",scientific:"Ectopistes migratorius",rank:"species",period:"historical",status:"museum-described-extinct",assessment:null,review:"source-checked-draft",region:"北アメリカ（過去の分布）",summary:"かつて大きな群れで暮らした鳥。最後に知られる飼育個体マーサの標本が残されている。",records:[
  {kind:"documented-wild-capture",year:1900,label:"野生個体の確認された捕獲記録の一つ",source:"si-spotlight"},
  {kind:"last-known-captive-death",year:1914,label:"最後に知られる個体マーサの死亡記録",source:"si-martha"}
 ],evidence:[{kind:"specimen",text:"マーサの剥製と解剖学的標本がスミソニアンに保存されている。",source:"si-martha"}],factors:[{text:"大規模な狩猟と森林の減少が個体数の急減に関係した。",certainty:"博物館資料に基づく説明",source:"si-snapshot"}],uncertainty:"1900年は野生の確認記録の一つであり、最後の野生個体の死亡年とは限らない。",sources:[
  {id:"si-martha",institution:"Smithsonian National Museum of Natural History",title:"Martha, the Last Passenger Pigeon",url:"https://naturalhistory.si.edu/research/vertebrate-zoology/birds/collections-overview/martha-last-passenger-pigeon"},
  {id:"si-spotlight",institution:"Smithsonian Institution",title:"The Last Passenger Pigeon",url:"https://www.si.edu/spotlight/passenger-pigeon"},
  {id:"si-snapshot",institution:"Smithsonian Institution",title:"The Last Passenger Pigeon (2026)",url:"https://www.si.edu/collections/snapshot/last-passenger-pigeon"}
 ],question:{prompt:"マーサの標本から調べられることは？",choices:["その個体の体の形や特徴","昔の野生個体すべての数","絶滅の原因の割合をすべて確定すること"],correct:0,explanation:"標本から体の特徴を調べられるが、個体数や原因は別の資料も必要。",source:"si-martha"}},
 {id:"extinct-thylacine",name:"フクロオオカミ",scientific:"Thylacinus cynocephalus",rank:"species",period:"historical",status:"museum-described-extinct",assessment:null,review:"source-checked-draft",region:"タスマニアなど（過去の分布）",summary:"有袋類の肉食動物。動物園の記録、標本、過去の写真を組み合わせて研究する。",records:[
  {kind:"documented-wild-capture",year:1930,label:"野生個体の捕獲に関する記録",source:"nma-classroom"},
  {kind:"last-known-captive-death",year:1936,label:"最後に知られる飼育個体の死亡記録",source:"nma"},
  {kind:"official-listing-reported",year:1986,label:"博物館教材が記す公式な絶滅扱いの年（評価原典未確認）",source:"nma-classroom"}
 ],evidence:[{kind:"historical-photo",text:"1933年の飼育個体の写真がオーストラリア博物館で紹介されている。",source:"am"},{kind:"specimen",text:"博物館に皮などの標本が残されている。",source:"nma-classroom"}],factors:[{text:"捕獲・生息環境の変化など複数の要因が関係したとされる。",certainty:"推定・複合要因",source:"nma"}],uncertainty:"その後の目撃報告はあるが、現在生きていることを確認する確かな証拠は示されていない。最後の個体の性別・通称についても古い説明を無条件に使わない。",sources:[
  {id:"nma",institution:"National Museum of Australia",title:"Extinction of thylacine",url:"https://www.nma.gov.au/defining-moments/resources/extinction-of-thylacine?pubDate=20250412"},
  {id:"nma-classroom",institution:"National Museum of Australia",title:"Extinction of thylacine (Digital Classroom)",url:"https://digital-classroom.nma.gov.au/defining-moments/extinction-thylacine"},
  {id:"am",institution:"Australian Museum",title:"Thylacine",url:"https://australian.museum/learn/australia-over-time/extinct-animals/the-thylacine/"}
 ],question:{prompt:"1936年の死亡記録と1986年の公式扱いの記述はどう違う？",choices:["同じ出来事を違う数字で書いている","個体の記録と評価・公表の記録は別","1986年までその個体が生きていた"],correct:1,explanation:"生き物の最後の確認記録と、人が絶滅を評価した時期は別。評価原典の確認も必要。",source:"nma-classroom"}}
]);
const text=x=>typeof x==="string"&&x.trim().length>0;
const https=x=>{try{const u=new URL(x);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
const recordKinds=new Set(["last-accepted-sighting","catalog-record","last-known-breeding-pair","reported-sighting","documented-wild-capture","last-known-captive-death","official-listing-reported"]);
const evidenceKinds=new Set(["specimen","historical-art","historical-photo"]);
export function validateExtinctDraft(entries=extinctEntries){
 if(!Array.isArray(entries))throw Error("invalid catalog");
 const ids=new Set();
 for(const e of entries){
  if(!/^extinct-[a-z0-9-]+$/.test(e.id)||ids.has(e.id)||e.rank!=="species"||e.period!=="historical"||e.assessment!==null||e.review!=="source-checked-draft"||e.status!=="museum-described-extinct")throw Error("invalid draft identity");
  ids.add(e.id);
  if(![e.name,e.scientific,e.region,e.summary,e.uncertainty].every(text))throw Error("missing draft text");
  if(!Array.isArray(e.sources)||e.sources.length<1||new Set(e.sources.map(s=>s.id)).size!==e.sources.length||!e.sources.every(s=>text(s.id)&&text(s.institution)&&text(s.title)&&https(s.url)))throw Error("invalid source registry");
  const refs=new Set(e.sources.map(s=>s.id)),validRef=x=>refs.has(x.source);
  if(!e.records.length||!e.records.every(r=>recordKinds.has(r.kind)&&Number.isInteger(r.year)&&r.year>0&&r.year<=2026&&text(r.label)&&validRef(r)))throw Error("invalid record");
  if(!e.evidence.length||!e.evidence.every(x=>evidenceKinds.has(x.kind)&&text(x.text)&&validRef(x)))throw Error("invalid evidence");
  if(!e.factors.length||!e.factors.every(x=>text(x.text)&&text(x.certainty)&&validRef(x)))throw Error("invalid factor");
  const q=e.question;
  if(!text(q.prompt)||!text(q.explanation)||!Array.isArray(q.choices)||q.choices.length!==3||!q.choices.every(text)||!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.choices.length||!validRef(q))throw Error("invalid question");
 }
 return true;
}
validateExtinctDraft();
export function recordTimeline(ids=extinctEntries.map(e=>e.id)){
 const selected=new Set(ids);
 return extinctEntries.filter(e=>selected.has(e.id)).flatMap(e=>e.records.map(r=>({...r,entryId:e.id,name:e.name}))).sort((a,b)=>a.year-b.year||a.entryId.localeCompare(b.entryId));
}
export function evidenceAnswer(id,choice){
 const entry=extinctEntries.find(e=>e.id===id);
 if(!entry||!Number.isInteger(choice)||choice<0||choice>=entry.question.choices.length)return null;
 return {correct:choice===entry.question.correct,explanation:entry.question.explanation,source:entry.sources.find(s=>s.id===entry.question.source)};
}
