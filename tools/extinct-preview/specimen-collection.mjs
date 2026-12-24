// Phase109a — catalogue-based specimen study; no downloaded or approved images.
import {extinctEntries} from "./extinct-data.mjs";
const deepFreeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;};
const byTaxon=new Map(extinctEntries.map(x=>[x.id,x]));
export const collectionKinds=deepFreeze({
 "preserved-remains":"実物・保存された組織","mounted-skin":"剥製・保存標本","bone":"実物骨格・骨",
 "fossil":"化石資料","cast":"複製標本"
});
const institutions={
 oxford:"Oxford University Museum of Natural History",
 smithsonian:"Smithsonian National Museum of Natural History",
 kahaku:"国立科学博物館",nhm:"Natural History Museum, London"
};
const rows=[
 {id:"dodo-original",taxonId:"extinct-dodo",kind:"preserved-remains",institution:"oxford",title:"頭部の皮膚などの保存資料",identifier:null,identifierKind:"not-stated",sourceKind:"museum-article",url:"https://www.oumnh.ox.ac.uk/flight-dodo",time:null,description:"頭部の皮膚や足のうろこが残され、DNA研究にも利用される。",limit:"原標本の全身が残っているわけではない。原標本の頭部は脆弱なため展示されていないと解説されている。",rights:"画像の個別利用条件は未確認"},
 {id:"dodo-casts",taxonId:"extinct-dodo",kind:"cast",institution:"oxford",title:"頭部の石こう複製",identifier:null,identifierKind:"not-stated",sourceKind:"museum-article",url:"https://www.oumnh.ox.ac.uk/flight-dodo",time:null,description:"博物館が複製を作り、他の博物館との資料交換にも利用したことが紹介されている。",limit:"複製や複製から作った模型は原標本ではない。複製自体を古いDNAの試料とみなさない。",rights:"画像の個別利用条件は未確認"},
 {id:"auk-humerus",taxonId:"extinct-great-auk",kind:"bone",institution:"smithsonian",title:"上腕骨の部分骨格",identifier:"USNM 623455",identifierKind:"catalogue-number",sourceKind:"catalogue-search",url:"https://collections.si.edu/search/results.htm?fq=data_source%3A%22NMNH+-+Vertebrate+Zoology+-+Birds+Division%22&q=%22Grampus%22",time:{kind:"collection-date",label:"1887年7月23日"},description:"台帳の検索結果には上腕骨と、骨の収集日が記録されている。",limit:"収集日は生存個体の目撃日や死亡日ではない。個別詳細ページは今回未取得のため検索結果を出典とする。",rights:"画像の個別利用条件は未確認"},
 {id:"martha-preparations",taxonId:"extinct-passenger-pigeon",kind:"mounted-skin",institution:"smithsonian",title:"マーサの保存標本の関連記録",identifier:"USNM 223979",identifierKind:"catalogue-number",relatedIdentifier:"USNM 236650（剥製の関連番号）",sourceKind:"object-record",url:"https://www.si.edu/object/ectopistes-migratorius%3Anmnhvz_4264779",time:{kind:"collection-date",label:"1914年9月1日"},description:"最後に知られる個体マーサに関する液浸部分標本と剥製の関連記録。",limit:"223979と236650を別の個体とは数えない。関連番号は台帳の記述に沿って示す。写真の種類によって許諾は異なり得る。",rights:"台帳メタデータCC0。使用する個別画像は未選定"},
 {id:"thylacine-kahaku",taxonId:"extinct-thylacine",kind:"mounted-skin",institution:"kahaku",title:"フクロオオカミの剥製展示記録",identifier:"1747005",identifierKind:"exhibit-page-id",sourceKind:"exhibit-record",url:"https://db.kahaku.go.jp/exh/col_z1_01/1747005",time:null,description:"常設展示データベースは剥製1点を掲載する。",limit:"展示ページの識別子であり、収蔵標本番号ではない。最後に知られる個体の標本とは確認されていない。",rights:"展示画像の再利用条件は未確認"},
 {id:"wolf-kahaku",taxonId:"extinct-japanese-wolf",kind:"bone",institution:"kahaku",title:"ニホンオオカミの実物骨格展示記録",identifier:"1759498",identifierKind:"exhibit-page-id",sourceKind:"exhibit-record",url:"https://db.kahaku.go.jp/exh/col_z1_01/1759498",time:null,description:"常設展示データベースは実物骨格標本1点と亜種名を掲載し、独立種説にも触れる。",limit:"展示ページの識別子を収蔵番号と呼ばない。1905年の捕獲記録とこの個体の採集・死亡時期は別。",rights:"展示画像の再利用条件は未確認"},
 {id:"sea-cow-vertebra",taxonId:"extinct-steller-sea-cow",kind:"bone",institution:"smithsonian",title:"胸椎の部分骨格",identifier:"USNM 218389",identifierKind:"catalogue-number",sourceKind:"object-record",url:"https://collections.si.edu/search/detail/edanmdm%3Anmnhvz_7274642",time:{kind:"collection-year",label:"1882年"},description:"胸椎の部分骨格の収集記録。",limit:"骨を1882年に集めたことは、その年に個体が生存していた証拠ではない。",rights:"使用する個別画像は未選定"},
 {id:"mammoth-tusk",taxonId:"extinct-woolly-mammoth",kind:"fossil",institution:"nhm",title:"内部を見られるように加工された牙の断片",identifier:"PV M 10968 a",identifierKind:"catalogue-number",sourceKind:"object-record",url:"https://data.nhm.ac.uk/dataset/collection-specimens/resource/05ff2255-c38a-40c9-b657-4ccb55ab2feb/record/2723422",time:null,description:"牙の内部構造を調べられるよう切断された断片として収蔵されている。",limit:"登録年・データ更新年を化石の年代としない。この資料には採用できる絶対年代の情報がない。",rights:"収蔵データCC0。画像ファイルの利用条件は別途確認"},
 {id:"smilodon-fossil",taxonId:"extinct-smilodon-fatalis",kind:"fossil",institution:"smithsonian",title:"頭骨・四肢・椎骨の化石資料",identifier:"USNM V20750",identifierKind:"catalogue-number",sourceKind:"object-record",url:"https://www.si.edu/object/nmnhpaleobiology_3583034",time:{kind:"collection-year",label:"1949年"},description:"台帳は更新世の資料として、頭骨・四肢・椎骨に関する要素を記載している。",limit:"全身の完全骨格とは確認していない。1949年は収集年で、化石の地質年代ではない。",rights:"台帳メタデータCC0、掲載画像にPublic Domain表記。個別ファイル未選定"},
 {id:"smilodon-cast",taxonId:"extinct-smilodon-fatalis",kind:"cast",institution:"smithsonian",title:"頭骨と下あごの教育用複製",identifier:"USNM EO400603",identifierKind:"catalogue-number",sourceKind:"object-record",url:"https://www.si.edu/object/saber-toothed-cat-saber-toothed-cat%3Anmnheducation_11015079",time:null,description:"ラ・ブレアの化石頭骨をもとにした教育用複製として登録され、実物かどうかの欄でも複製と明示されている。",limit:"化石そのものではない。模型の寸法をそのまま原標本の計測値として採用しない。",rights:"台帳メタデータCC0だが掲載画像は再利用制限あり"}
];
export const collectionRecords=deepFreeze(rows.map(r=>({...r,review:"catalogue-draft",asset:{path:null,sha256:null,rightsReview:"pending-file-specific",scienceReview:"pending-independent",publish:false,sell:false}})));
export const identifierLabels=deepFreeze({"catalogue-number":"収蔵番号","exhibit-page-id":"展示ページID（収蔵番号ではない）","not-stated":"収蔵番号は今回未確認"});
export const timeLabels=deepFreeze({"collection-date":"収集日（台帳記載）","collection-year":"収集年（台帳記載）"});
export const collectionMissions=deepFreeze([
 {id:"real-or-cast",recordId:"smilodon-cast",prompt:"頭骨の教育用複製 EO400603 は、発掘された化石そのもの？",choices:["そうだ。形が似ているから実物","違う。台帳で複製と示されている","収蔵番号があれば必ず実物"],correct:1,explanation:"博物館にある資料でも複製は実物とは異なる。資料の種類を台帳で確かめよう。"},
 {id:"collection-time",recordId:"auk-humerus",prompt:"1887年の骨の収集記録から言えることは？",choices:["1887年まで生きていた","その年に種が絶滅した","その年に骨が収集されたという記録"],correct:2,explanation:"標本の収集年と生存年は別。骨がいつ生きていた個体のものかは追加の証拠が必要。"},
 {id:"record-number",recordId:"wolf-kahaku",prompt:"展示ページID 1759498 は何を示す？",choices:["展示記録を識別する番号","個体数","この資料の収蔵番号だと確定した番号"],correct:0,explanation:"ウェブページの識別子と博物館の収蔵番号は別の情報。分からない番号は作らない。"},
 {id:"rights-separate",recordId:"smilodon-cast",prompt:"台帳の文字情報にCC0と書いてある。掲載写真も自由に使える？",choices:["必ず自由に使える","写真ごとの条件を確認する必要がある","写真を切り抜けば自由"],correct:1,explanation:"文字情報と画像の権利は別。複製の資料でも写真の条件は個別に確かめよう。"}
]);
const hasText=s=>typeof s==="string"&&s.trim().length>0;
const secureUrl=s=>{try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
export function validateCollection(records=collectionRecords,missions=collectionMissions){
 if(!Array.isArray(records)||!records.length||!Array.isArray(missions))throw Error("invalid collection");
 const ids=new Set(),covered=new Set();
 for(const r of records){
  if(!/^[a-z0-9-]+$/.test(r.id)||ids.has(r.id)||!byTaxon.has(r.taxonId)||!Object.hasOwn(collectionKinds,r.kind)||!Object.hasOwn(institutions,r.institution)||!Object.hasOwn(identifierLabels,r.identifierKind)||!["object-record","exhibit-record","catalogue-search","museum-article"].includes(r.sourceKind)||!secureUrl(r.url)||![r.title,r.description,r.limit,r.rights].every(hasText)||r.review!=="catalogue-draft")throw Error("invalid collection record");
  if((r.identifierKind==="not-stated"?r.identifier!==null:!hasText(r.identifier))||(r.sourceKind==="exhibit-record")!==(r.identifierKind==="exhibit-page-id")||(r.sourceKind==="museum-article"&&r.identifierKind!=="not-stated"))throw Error("invalid identifier");
  if(r.time!==null&&(!Object.hasOwn(timeLabels,r.time.kind)||!hasText(r.time.label)))throw Error("invalid collection date");
  if(!r.asset||r.asset.path!==null||r.asset.sha256!==null||r.asset.rightsReview!=="pending-file-specific"||r.asset.scienceReview!=="pending-independent"||r.asset.publish!==false||r.asset.sell!==false)throw Error("unapproved asset");
  ids.add(r.id);covered.add(r.taxonId);
 }
 if(covered.size!==extinctEntries.length)throw Error("missing taxon");
 const missionIds=new Set();
 for(const m of missions){if(missionIds.has(m.id)||!ids.has(m.recordId)||!hasText(m.prompt)||!hasText(m.explanation)||m.choices.length!==3||!m.choices.every(hasText)||!Number.isInteger(m.correct)||m.correct<0||m.correct>=3)throw Error("invalid mission");missionIds.add(m.id);}
 return true;
}
validateCollection();
export function collectionFor(kind="all",taxonId="all"){
 if(kind!=="all"&&!Object.hasOwn(collectionKinds,kind)||taxonId!=="all"&&!byTaxon.has(taxonId))return [];
 return collectionRecords.filter(r=>(kind==="all"||r.kind===kind)&&(taxonId==="all"||r.taxonId===taxonId)).map(r=>({...r,taxon:byTaxon.get(r.taxonId),institutionName:institutions[r.institution],kindLabel:collectionKinds[r.kind],identifierLabel:identifierLabels[r.identifierKind],timeLabel:r.time?timeLabels[r.time.kind]:null}));
}
export function collectionRecord(id){return collectionFor().find(r=>r.id===id)||null;}
export function collectionAnswer(id,choice){
 const m=collectionMissions.find(x=>x.id===id);
 if(!m||!Number.isInteger(choice)||choice<0||choice>=m.choices.length)return null;
 return {correct:choice===m.correct,explanation:m.explanation,record:collectionRecord(m.recordId)};
}
