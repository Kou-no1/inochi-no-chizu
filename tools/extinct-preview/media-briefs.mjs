// Phase106b: research and reconstruction briefs, not approved image assets.
import {extinctEntries} from "./extinct-data.mjs";
const shared="科学資料に沿った高精細の自然史図鑑用復元画の制作計画。単一の対象、全身、自然な姿勢、明瞭な輪郭、落ち着いた無地背景。写真と偽らない。画面内に生成文字・ロゴ・目盛りを描かない。実寸比較・正確な採色・不明な形態を断定しない。独立形態審査後にのみ制作・採用する。原画、生成条件、版、画像SHA-256、校正結果を別途記録。";
const rows=[
 ["extinct-dodo","dodo-oxford","oxford","頭部・骨・当時の絵","資料によって外見が異なる。特定の古い絵を実物とみなさない。体格、くちばし、脚、羽の復元を比較資料で確認する。","oxford-detail"],
 ["extinct-great-auk","auk-nhm","nhm","剥製標本と卵の資料","現生ペンギンの姿をそのまま流用しない。くちばし・翼・頭部・羽の特徴を標本から確認する。","nhm"],
 ["extinct-passenger-pigeon","martha-si","si-martha","最後に知られる個体マーサの標本","マーサの性別・標本状態を他個体の特徴に一般化しない。羽色と体格の比較資料を追加する。","si-martha"],
 ["extinct-thylacine","thylacine-am","am","歴史写真・展示資料","記録写真の個体、方向、保存状態を確認。犬と同じ骨格にしない。背部の縞・尾・頭部の形態は資料照合を要する。","nma-classroom"],
 ["extinct-japanese-wolf","wolf-kahaku","kahaku-skeleton","実物骨格標本・剥製","ニホンオオカミの分類説と個体差を区別。現生オオカミや犬の外見を代用しない。頭骨・四肢・尾の比率は独立確認待ち。","kahaku-skin"],
 ["extinct-steller-sea-cow","sea-cow-si","si-bone","スミソニアン部分骨格","骨から分かる形態と軟部の推定を区別。ジュゴン・マナティーの写真を同種とみなさない。尾・前肢・体表は復元根拠を追加確認。","si-rib"],
 ["extinct-woolly-mammoth","mammoth-nhm","nhm-tusk","収蔵牙と保存組織の研究","ケナガマンモスの成体を対象とし、他のマンモス種と混同しない。牙・頭部・体毛・耳の形態と不明な毛色を区別する。","nhm-dna"],
 ["extinct-smilodon-fatalis","smilodon-tarpits","tarpits-smilodon","化石・博物館復元研究","ファタリス種を対象とする。トラやライオンの外見をそのまま代用しない。上犬歯・前肢・骨格は標本から確認、毛の模様は推定と表示。","nhm-model"]
];
export const mediaBriefs=Object.freeze(rows.map(([entryId,candidateId,sourceId,subject,constraint,reconstructionSource])=>Object.freeze({
 entryId,candidateId,sourceId,subject,reconstructionSource,
 evidenceImage:{state:"reference-only",kind:"specimen-or-record",assetPath:null,sha256:null,rightsReview:"pending-file-specific",scienceReview:"pending-independent",publish:false,sell:false},
 reconstruction:{state:"brief-only",kind:"generated-reconstruction",prompt:shared+" 対象："+extinctEntries.find(e=>e.id===entryId).name+"。"+constraint,uncertainty:constraint,assetPath:null,sha256:null,rightsReview:"pending",scienceReview:"pending-independent",publish:false,sell:false}
})));
export function validateMediaBriefs(briefs=mediaBriefs){
 if(!Array.isArray(briefs)||briefs.length!==extinctEntries.length)throw Error("incomplete briefs");
 const ids=new Set(),entries=new Set();
 for(const b of briefs){
  const entry=extinctEntries.find(e=>e.id===b.entryId);
  if(!entry||entries.has(b.entryId)||ids.has(b.candidateId)||!entry.sources.some(s=>s.id===b.sourceId)||!entry.sources.some(s=>s.id===b.reconstructionSource))throw Error("invalid candidate identity");
  entries.add(b.entryId);ids.add(b.candidateId);
  if(b.evidenceImage.kind!=="specimen-or-record"||b.evidenceImage.state!=="reference-only"||b.reconstruction.kind!=="generated-reconstruction"||b.reconstruction.state!=="brief-only"||typeof b.reconstruction.prompt!=="string"||!b.reconstruction.prompt.includes(entry.name)||!b.reconstruction.uncertainty)throw Error("invalid brief");
  for(const a of [b.evidenceImage,b.reconstruction])if(a.assetPath!==null||a.sha256!==null||a.publish!==false||a.sell!==false||!a.scienceReview.startsWith("pending")||!a.rightsReview.startsWith("pending"))throw Error("unapproved asset");
 }
 return true;
}
validateMediaBriefs();
export function mediaReviewFor(entryId){
 const b=mediaBriefs.find(r=>r.entryId===entryId);
 if(!b)return null;
 const entry=extinctEntries.find(e=>e.id===entryId);
 return {entryId,subject:b.subject,source:entry.sources.find(s=>s.id===b.sourceId),reconstructionSource:entry.sources.find(s=>s.id===b.reconstructionSource),uncertainty:b.reconstruction.uncertainty,status:"資料参照のみ・画像未採用"};
}
