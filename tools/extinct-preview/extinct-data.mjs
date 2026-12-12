// S56 / Phase106a. Review-only source-based exhibit; not the live atlas.
export const exhibitVersion="106bc-review";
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
 ,{id:"extinct-japanese-wolf",name:"ニホンオオカミ",scientific:"Canis lupus hodophilax",rank:"subspecies",period:"historical",status:"museum-described-extinct",assessment:null,review:"source-checked-draft",region:"本州・四国・九州の森林（過去の分布）",summary:"日本列島にいたオオカミの分類群。剥製や骨格標本から体の特徴を調べる。",records:[
  {kind:"last-confirmed-capture",year:1905,label:"国立科学博物館の解説にある最後の確かな捕獲例",source:"kahaku-skeleton"}
 ],evidence:[{kind:"specimen",text:"国立科学博物館に剥製標本と実物骨格標本がある。",source:"kahaku-skeleton"},{kind:"specimen",text:"剥製標本の展示記録には過去の分布が記されている。",source:"kahaku-skin"}],factors:[{text:"この展示資料だけで絶滅の原因や各要因の寄与は確定できない。追加資料を確認する。",certainty:"原因の独立調査待ち",source:"kahaku-skeleton"}],uncertainty:"国立科学博物館は亜種名を掲載しているが、独立種とする説も紹介している。タイリクオオカミ全体が絶滅したことを意味しない。捕獲記録の年と最後の個体の死亡年も別。",sources:[
  {id:"kahaku-skeleton",institution:"国立科学博物館",title:"ニホンオオカミ（実物骨格標本）",url:"https://db.kahaku.go.jp/exh/col_z1_01/1759498"},
  {id:"kahaku-skin",institution:"国立科学博物館",title:"ニホンオオカミ（剥製）",url:"https://db.kahaku.go.jp/exh/col_z1_01/1747004"}
 ],question:{prompt:"ニホンオオカミの確かな記録が1905年を最後に途絶えたことから、何が言える？",choices:["世界中のオオカミが絶滅した","最後の確かな捕獲例を説明できる","1905年に全個体の死亡を確認した"],correct:1,explanation:"対象は日本の分類群。捕獲記録と絶滅の実際の時期も区別する。",source:"kahaku-skeleton"}},
 {id:"extinct-steller-sea-cow",name:"ステラーカイギュウ",scientific:"Hydrodamalis gigas",rank:"species",period:"historical",status:"museum-described-extinct",assessment:null,review:"source-checked-draft",region:"北太平洋・ベーリング海周辺（過去の分布）",summary:"大型の草食性海生哺乳類。現生のジュゴンやマナティーと同じ海牛類の仲間。",records:[
  {kind:"extinction-reported",year:1768,label:"博物館解説に記される絶滅の年",source:"si-rib"},
  {kind:"specimen-collection",year:1882,label:"脊椎骨標本の収集記録（生存個体の記録ではない）",source:"si-bone"}
 ],evidence:[{kind:"specimen",text:"スミソニアンの教育資料に肋骨の断片がある。",source:"si-rib"},{kind:"specimen",text:"脊椎骨の部分骨格が収蔵されている。",source:"si-bone"}],factors:[{text:"肉・脂肪・皮などを目的とする捕獲が絶滅につながったと博物館が説明する。",certainty:"博物館資料に基づく説明",source:"si-rib"}],uncertainty:"1882年は骨を収集した年で、生存していた証拠ではない。1768年も資料上の絶滅時期であり、最後の個体の死亡を直接確認した記録とは区別する。",sources:[
  {id:"si-rib",institution:"Smithsonian National Museum of Natural History",title:"Sea Cow, EO50863",url:"https://www.si.edu/object/sea-cow%3Anmnheducation_10020407"},
  {id:"si-bone",institution:"Smithsonian National Museum of Natural History",title:"Hydrodamalis gigas, partial skeleton",url:"https://www.si.edu/object/hydrodamalis-gigas%3Anmnhvz_7274640"}
 ],question:{prompt:"1882年に骨が集められたことは何を示す？",choices:["1882年まで生きていた","骨が収集されたという記録","すべての骨の年代が1882年"],correct:1,explanation:"標本の収集時期とその生き物が生きていた時期は別。",source:"si-bone"}},
 {id:"extinct-woolly-mammoth",name:"ケナガマンモス",scientific:"Mammuthus primigenius",rank:"species",period:"palaeontological",status:"museum-described-extinct",assessment:null,review:"source-checked-draft",region:"ユーラシア北部・北アメリカ北部など（過去の広域分布）",summary:"ゾウの仲間。骨、歯、牙、保存された組織などの資料を組み合わせて研究する。",records:[
  {kind:"dated-tissue-reported",yearsAgo:52000,approximate:true,label:"凍結乾燥した皮膚試料の推定年代",source:"nhm-dna"},
  {kind:"population-end-reported",yearsAgo:10500,approximate:true,label:"大陸の集団が姿を消した時期（概略）",source:"nhm-mammoth"},
  {kind:"population-end-reported",yearsAgo:5600,approximate:true,label:"セントポール島の集団が姿を消した時期（概略）",source:"nhm-mammoth"},
  {kind:"population-end-reported",yearsAgo:4000,approximate:true,label:"ウランゲリ島に最後の集団が残った時期（概略）",source:"nhm-mammoth"}
 ],evidence:[{kind:"fossil",text:"自然史博物館の収蔵台帳に牙の断片が登録されている。",source:"nhm-tusk"},{kind:"preserved-tissue",text:"保存された皮膚から古いDNAを研究した事例がある。",source:"nhm-dna"}],factors:[{text:"気候・人間活動などが検討されるが、地域によって要因は異なる可能性があり、最後の集団の消滅理由も研究対象。",certainty:"複数仮説・地域差あり",source:"nhm-mammoth"}],uncertainty:"年代は資料にある概略の「年前」であり、正確な暦年へ換算しない。島ごとの記録を世界全体の同時絶滅と混同しない。",sources:[
  {id:"nhm-mammoth",institution:"Natural History Museum, London",title:"Were all mammoths woolly?",url:"https://www.nhm.ac.uk/discover/were-all-mammoths-woolly.html"},
  {id:"nhm-dna",institution:"Natural History Museum, London",title:"Woolly mammoth genome rebuilt in 3D from freeze-dried skin",url:"https://www.nhm.ac.uk/discover/news/2024/july/woolly-mammoth-genome-rebuilt-from-freeze-dried-skin.html"},
  {id:"nhm-tusk",institution:"Natural History Museum, London",title:"Collection specimen PV M 10968 a",url:"https://data.nhm.ac.uk/dataset/collection-specimens/resource/05ff2255-c38a-40c9-b657-4ccb55ab2feb/record/2723422"}
 ],question:{prompt:"大陸と島でマンモスの記録が途絶える時期が違うのは、どう考える？",choices:["全部同じ年に絶滅した","地域ごとの記録を区別して調べる","最も古い皮膚の年代が絶滅年"],correct:1,explanation:"大陸・島の集団は異なる時期まで残った。試料の年代と集団の消滅も別の証拠。",source:"nhm-mammoth"}},
 {id:"extinct-smilodon-fatalis",name:"スミロドン（ファタリス）",scientific:"Smilodon fatalis",rank:"species",period:"palaeontological",status:"museum-described-extinct",assessment:null,review:"source-checked-draft",region:"アメリカ大陸（過去の広域分布）",summary:"長い上犬歯をもつ絶滅したネコ科の仲間。化石から骨格を調べ、外見や行動を推定する。",records:[
  {kind:"local-faunal-disappearance-reported",yearsAgo:13000,approximate:true,label:"南カリフォルニアの大型哺乳類の消失に関する研究の概略時期",source:"tarpits-fire"},
  {kind:"extinction-approx-reported",yearsAgo:11000,approximate:true,label:"博物館解説が示すこの種の絶滅の概略時期",source:"tarpits-smilodon"}
 ],evidence:[{kind:"fossil",text:"ラ・ブレア・タールピットでは多数のスミロドンの化石が研究されている。",source:"tarpits-smilodon"},{kind:"reconstruction",text:"博物館の復元模型にも毛の模様など推定に基づく部分がある。",source:"nhm-model"}],factors:[{text:"南カリフォルニアの大型哺乳類について、人間活動・火災・気候に伴う生態系の変化を検討した研究がある。",certainty:"地域研究・世界全体への一般化不可",source:"tarpits-fire"}],uncertainty:"化石群の地域・年代と種全体の絶滅時期は異なる。毛色や模様など、化石から直接確かめられない外見は推定として示す。",sources:[
  {id:"tarpits-smilodon",institution:"La Brea Tar Pits",title:"Suiting Up for Smilodon",url:"https://tarpits.org/stories/suiting-smilodon"},
  {id:"tarpits-fire",institution:"La Brea Tar Pits",title:"Playing With Fire: Extinction and Survival at La Brea Tar Pits",url:"https://tarpits.org/stories/playing-fire-extinction-and-survival-la-brea-tar-pits"},
  {id:"nhm-model",institution:"Natural History Museum of Los Angeles County",title:"Get a Grip on the Ice Age",url:"https://nhm.org/stories/get-grip-ice-age"}
 ],question:{prompt:"スミロドンの復元画で毛の模様が描かれているとき、どう考える？",choices:["必ず実物の模様と同じ","化石で直接確認できない部分は推定と区別する","絵があれば化石は調べなくてよい"],correct:1,explanation:"骨格など化石で調べられる特徴と、毛の模様など推定による復元は分けて考える。",source:"nhm-model"}}

]);
const text=x=>typeof x==="string"&&x.trim().length>0;
const https=x=>{try{const u=new URL(x);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
const recordKinds=new Set(["last-accepted-sighting","catalog-record","last-known-breeding-pair","reported-sighting","documented-wild-capture","last-known-captive-death","official-listing-reported","last-confirmed-capture","extinction-reported","specimen-collection"]);
const palaeoKinds=new Set(["dated-tissue-reported","population-end-reported","local-faunal-disappearance-reported","extinction-approx-reported"]);
const evidenceKinds=new Set(["specimen","historical-art","historical-photo","fossil","preserved-tissue","reconstruction"]);
export function validateExtinctDraft(entries=extinctEntries){
 if(!Array.isArray(entries))throw Error("invalid catalog");
 const ids=new Set();
 for(const e of entries){
  if(!/^extinct-[a-z0-9-]+$/.test(e.id)||ids.has(e.id)||!["species","subspecies"].includes(e.rank)||!["historical","palaeontological"].includes(e.period)||(e.rank==="subspecies"&&e.period!=="historical")||e.assessment!==null||e.review!=="source-checked-draft"||e.status!=="museum-described-extinct")throw Error("invalid draft identity");
  ids.add(e.id);
  if(![e.name,e.scientific,e.region,e.summary,e.uncertainty].every(text))throw Error("missing draft text");
  if(!Array.isArray(e.sources)||e.sources.length<1||new Set(e.sources.map(s=>s.id)).size!==e.sources.length||!e.sources.every(s=>text(s.id)&&text(s.institution)&&text(s.title)&&https(s.url)))throw Error("invalid source registry");
  const refs=new Set(e.sources.map(s=>s.id)),validRef=x=>refs.has(x.source);
  if(!Array.isArray(e.records)||!e.records.length||!e.records.every(r=>text(r.label)&&validRef(r)&&(e.period==="historical"?recordKinds.has(r.kind)&&Number.isInteger(r.year)&&r.year>0&&r.year<=2026&&!Object.hasOwn(r,"yearsAgo")&&!Object.hasOwn(r,"approximate"):palaeoKinds.has(r.kind)&&Number.isInteger(r.yearsAgo)&&r.yearsAgo>0&&r.approximate===true&&!Object.hasOwn(r,"year"))))throw Error("invalid record");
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
 return extinctEntries.filter(e=>selected.has(e.id)&&e.period==="historical").flatMap(e=>e.records.map(r=>({...r,entryId:e.id,name:e.name}))).sort((a,b)=>a.year-b.year||a.entryId.localeCompare(b.entryId));
}
export function palaeoTimeline(ids=extinctEntries.map(e=>e.id)){
 const selected=new Set(ids);
 return extinctEntries.filter(e=>selected.has(e.id)&&e.period==="palaeontological").flatMap(e=>e.records.map(r=>({...r,entryId:e.id,name:e.name}))).sort((a,b)=>b.yearsAgo-a.yearsAgo||a.entryId.localeCompare(b.entryId));
}
export function recordDateLabel(record){
 if(Number.isInteger(record.year)&&!Object.hasOwn(record,"yearsAgo"))return record.year+"年";
 if(Number.isInteger(record.yearsAgo)&&record.approximate===true&&!Object.hasOwn(record,"year"))return "約"+record.yearsAgo.toLocaleString("ja-JP")+"年前";
 throw Error("invalid date basis");
}
export function evidenceAnswer(id,choice){
 const entry=extinctEntries.find(e=>e.id===id);
 if(!entry||!Number.isInteger(choice)||choice<0||choice>=entry.question.choices.length)return null;
 return {correct:choice===entry.question.correct,explanation:entry.question.explanation,source:entry.sources.find(s=>s.id===entry.question.source)};
}
