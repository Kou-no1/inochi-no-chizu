// Phase110a — production instructions, not scientifically approved illustrations.
import {extinctEntries} from "./extinct-data.mjs";
import {mediaBriefs} from "./media-briefs.mjs";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export const ART_FRAME_MM=freeze({width:164,height:110});
export const TARGET_PPI=300;
export const MAX_ART_BYTES=20*1024*1024;
export const MAX_ART_PIXELS=24*1024*1024;
export const ART_PRODUCTION_VERSION="110a-1";
const extraSources=freeze({
 "dodo-remains":{institution:"Oxford University Museum of Natural History",title:"The Oxford Dodo",url:"https://www.oumnh.ox.ac.uk/node/315156"},
 "dodo-flight":{institution:"Oxford University Museum of Natural History",title:"Flight of the dodo",url:"https://www.oumnh.ox.ac.uk/flight-dodo"},
 "martha-record":{institution:"Smithsonian National Museum of Natural History",title:"Ectopistes migratorius — USNM 223979 / related 236650",url:"https://www.si.edu/object/ectopistes-migratorius%3Anmnhvz_4264779"},
 "martha-appearance":{institution:"Smithsonian National Museum of Natural History",title:"From These Lands Visual Description Tour",url:"https://naturalhistory.si.edu/visit/accessibility/audio-and-visual-description/from-these-lands-visual-description-tour"},
 "smilodon-coat":{institution:"La Brea Tar Pits",title:"Pick Your Summer! Chill or Fierce? Sloth or Saber-toothed?",url:"https://tarpits.org/stories/pick-your-summer-chill-or-fierce-sloth-or-saber-toothed"},
 "wolf-bones":{institution:"国立科学博物館",title:"ニホンオオカミ（実物骨格標本）",url:"https://db.kahaku.go.jp/exh/col_z1_01/1759498"}
});
const rows=[
 {id:"extinct-dodo",pose:"左向きの自然な斜め側面、足先まで入る地上立ち姿。",reference:["dodo-remains","dodo-flight","oxford-detail"],targets:[
  {id:"head",label:"頭部・くちばし",guide:"現存頭骨、頭部の皮膚と資料解説に照合。童話の図像を形態の根拠にしない。"},
  {id:"body",label:"体格・体の輪郭",guide:"過度に丸い体格を避け、骨格資料と比較。古い絵の体格差を説明可能にする。"},
  {id:"feet",label:"脚・足・翼",guide:"足の骨格・保存部位を照合し、飛べない鳥としての翼・脚の構造を確認。"},
  {id:"surface",label:"羽色と軟部",guide:"正確な羽色・羽の配置は不確実。復元上の仮説を注記する。"}
 ],unknown:"正確な全身の外形と羽色は未確定。剥製の全身が現存するかのように描写しない。"},
 {id:"extinct-great-auk",pose:"全身側面を中心とする自然な立ち姿。水かき・くちばしが確認できる構図。",reference:["nhm","nhm-banks"],targets:[
  {id:"head",label:"頭部・くちばし",guide:"同定済みの剥製・記録画に照合し、頭部とくちばしをペンギンから流用しない。"},
  {id:"wing",label:"翼・肩",guide:"飛翔不能と水中生活を示す資料を確認。現生ペンギンと同じ形態と断定しない。"},
  {id:"feet",label:"脚・足",guide:"姿勢、脚、足の位置と形を原標本資料で確認する。"},
  {id:"surface",label:"羽色・季節差",guide:"季節、成長段階、個体差を区別し、採用する羽衣の根拠資料を指定する。"}
 ],unknown:"剥製の個体差・保存状態・羽衣の季節差がある。個別標本と同じ姿の再現ではない。"},
 {id:"extinct-passenger-pigeon",pose:"成体の雌として指定、枝に自然に止まり長い尾・両脚の構造を見せる。",reference:["martha-record","martha-appearance","si-martha","si-spotlight"],targets:[
  {id:"head",label:"頭・くちばし",guide:"マーサの標本資料を参考にし、別のハト種と混同しない。"},
  {id:"tail",label:"尾・翼",guide:"長いくさび状の尾と翼の形を博物館解説・標本資料に照合。"},
  {id:"plumage",label:"成体雌の羽衣",guide:"雌の資料と雄の特徴を混在させない。保存標本の色を生体色の確定値としない。"},
  {id:"feet",label:"足と止まり姿勢",guide:"足指・関節・枝への接触を確認。個体マーサを完全再現した写真としない。"}
 ],unknown:"参考は成体雌の標本。保存時の変化や生体色の不確実性を注記する。"},
 {id:"extinct-thylacine",pose:"全身の斜め側面、口を閉じ、尾先まで収まる四足立ち。",reference:["am","nma-classroom"],targets:[
  {id:"skull",label:"頭部・耳",guide:"犬に似るが有袋類。頭部と短い丸みのある耳を記録資料で照合。"},
  {id:"torso",label:"胴と四肢",guide:"頭骨・骨格・歴史写真を照合し、オオカミの骨格を代用しない。"},
  {id:"tail",label:"尾の構造",guide:"記録資料に沿う硬めの尾と胴へのつながり。イヌの巻き尾にしない。"},
  {id:"stripes",label:"背の縞・体毛",guide:"博物館解説の暗色縞と短い体毛を参照し、個体差・不明な色を区別。"}
 ],unknown:"特定の最後の個体、性別、個体ごとの模様や色を断定しない。"},
 {id:"extinct-japanese-wolf",pose:"自然な斜め側面の四足立ち、頭骨・尾・四肢が比較しやすい構図。",reference:["wolf-bones","kahaku-skin"],targets:[
  {id:"skull",label:"頭骨と顔の比率",guide:"国立科学博物館の実物骨格・剥製と照合。現生の大型オオカミや犬を代用しない。"},
  {id:"limbs",label:"四肢と体格",guide:"同定済みの標本資料に照合する。測定条件未確認の比率は確定しない。"},
  {id:"tail",label:"尾と姿勢",guide:"剥製の姿勢だけを自然な生体姿勢の証明にしない。"},
  {id:"coat",label:"体毛と分類",guide:"保存標本の色・個体差と復元上の仮定を分け、分類説も注記。"}
 ],unknown:"亜種名・独立種説の相違を維持し、毛色、比率、個体の同定は専門家の追加確認を要する。"},
 {id:"extinct-steller-sea-cow",pose:"水中の水平な斜め側面、全身の輪郭・前肢・尾が切れない構図。",reference:["si-bone","si-rib"],targets:[
  {id:"body",label:"胴の骨格",guide:"収蔵骨格資料を基に体の構造を確認。骨格断片だけで全身の比率を確定しない。"},
  {id:"head",label:"頭部・口",guide:"頭部の形や軟部は別途歴史資料・骨格資料の照合が必要。現生ジュゴンの頭部を流用しない。"},
  {id:"appendages",label:"前肢・尾",guide:"前肢・尾の形状を一次資料や同定済み骨格から確認。写真のない軟部は推定として扱う。"},
  {id:"surface",label:"体表・色",guide:"色と皮膚表面の表現は仮説。部分骨格から直接分かる情報ではない。"}
 ],unknown:"全身軟部・皮膚・色の資料が限られる。歴史資料の追加照合前は確定復元として扱わない。"},
 {id:"extinct-woolly-mammoth",pose:"全身の斜め側面、2本の牙、耳、肩、尾と四足を明瞭に見せる自然な立ち姿。",reference:["nhm-mammoth","nhm-dna","nhm-tusk"],targets:[
  {id:"tusks",label:"牙と頭骨",guide:"らせん状に曲がる牙と頭骨の特徴を博物館資料に照合。別種マンモスの骨格を混用しない。"},
  {id:"body",label:"肩と背の輪郭",guide:"高い肩から後方へ下がる背の形を確認。体格・性別差を考慮。"},
  {id:"ears",label:"耳・尾・四肢",guide:"小さな耳・短い尾と、ゾウ科の四肢を資料に照合。"},
  {id:"coat",label:"体毛・色",guide:"寒冷地への適応と体毛資料を確認。毛色は個体差・保存状態・復元上の推定を注記。"}
 ],unknown:"復元上の毛色や個体差を区別。全マンモス種が同じ形とはしない。"},
 {id:"extinct-smilodon-fatalis",pose:"斜め側面の自然な立ち姿、長い上犬歯と四肢が確認できる。極端な開口や戦闘場面なし。",reference:["tarpits-smilodon","smilodon-coat","nhm-model"],targets:[
  {id:"teeth",label:"長い上犬歯と頭骨",guide:"ファタリス種の同定済み化石に照合。未同定のUSNM V8570の3D候補は根拠にしない。"},
  {id:"forelimbs",label:"前肢・胴",guide:"骨格資料に沿って前肢を確認し、別種のネコ科の比率を代用しない。"},
  {id:"pose",label:"四肢と姿勢",guide:"自然な関節位置と接地を確認。能力や狩猟行動を外見だけで断定しない。"},
  {id:"coat",label:"毛・模様",guide:"毛の保存資料は確認されていない。模様・色は復元上の仮説とし、トラの縞を確定採用しない。"}
 ],unknown:"毛色・模様・個体の細部は不明。生成復元画を写真・標本画像と表記しない。"}
];
const style="GPT Imagesで制作する教育用自然史図鑑のオリジナル科学復元イラスト。横3:2、2400×1600 px以上の納品目標（生成可能な最大ネイティブ解像度で制作、実寸と拡大履歴を記録）。対象1個体だけ、全身を中央に収め上下左右に余裕、細部の見える柔らかな照明、落ち着いた明るい無地背景、自然な姿勢。博物館の既存写真・作家の絵を模写しない。実物写真と誤認する演出、文字、透かし、ロゴ、寸法線、複数個体、装飾枠、誇張、余分な肢、切れた体を避ける。図鑑のラベル・出典・生成復元画の表示は後工程で組版する。科学的に未確認の箇所は推定として別途メモし、独立審査前には公開しない。";
function resolveSource(entry,id){return extraSources[id]||entry.sources.find(s=>s.id===id)||null;}
export const reconstructionPlans=freeze(rows.map(r=>{
 const entry=extinctEntries.find(x=>x.id===r.id);
 return {...r,entryId:r.id,name:entry.name,scientific:entry.scientific,briefId:mediaBriefs.find(b=>b.entryId===r.id).candidateId,sourceRefs:r.reference.map(id=>({id,...resolveSource(entry,id)})),prompt:[style,"対象："+entry.name+"（"+entry.scientific+"）。",r.pose,...r.targets.map(t=>t.label+"："+t.guide),"不確実性："+r.unknown].join("\n"),art:{state:"brief-only",assetPath:null,sha256:null,scienceReview:"pending-independent",rightsReview:"pending-file-specific",publicationApproved:false,saleApproved:false}};
}));
export function validateReconstructionPlans(plans=reconstructionPlans){
 if(!Array.isArray(plans)||plans.length!==extinctEntries.length)throw Error("原画候補が不足しています。");
 const ids=new Set();
 for(const p of plans){
  const e=extinctEntries.find(x=>x.id===p.entryId);
  if(!e||p.id!==p.entryId||ids.has(p.id)||p.name!==e.name||p.scientific!==e.scientific||p.briefId!==mediaBriefs.find(b=>b.entryId===e.id)?.candidateId||p.targets?.length!==4||new Set(p.targets.map(t=>t.id)).size!==4||!p.targets.every(t=>/^[a-z-]+$/.test(t.id)&&t.label&&t.guide)||!p.unknown||!p.prompt.includes(p.scientific)||!Array.isArray(p.reference)||!p.reference.length||!p.reference.every(id=>resolveSource(e,id))||p.sourceRefs.length!==p.reference.length||!p.sourceRefs.every((s,i)=>s.id===p.reference[i]&&s.url===resolveSource(e,s.id).url))throw Error("原画指示または資料参照が不正です。");
  const a=p.art;if(!a||a.state!=="brief-only"||a.assetPath!==null||a.sha256!==null||a.scienceReview!=="pending-independent"||a.rightsReview!=="pending-file-specific"||a.publicationApproved!==false||a.saleApproved!==false)throw Error("未承認原画は採用できません。");
  ids.add(p.id);
 }
 return true;
}
validateReconstructionPlans();
export const reconstructionPlan=id=>reconstructionPlans.find(p=>p.id===id)||null;
export function printResolution(width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>8192||height>8192||width*height>MAX_ART_PIXELS)throw Error("対応する画像寸法を超えています。");
 // Fitting without cropping; effective PPI at the actual contained print size.
 const ppi=Math.floor(Math.max(width/ART_FRAME_MM.width,height/ART_FRAME_MM.height)*25.4);
 const orientation=width>=height,aspect=width/height,aspectFit=aspect>=1.35&&aspect<=1.65;
 const scale=Math.min(ART_FRAME_MM.width/width,ART_FRAME_MM.height/height);
 return {width,height,ppi,meetsTarget:ppi>=TARGET_PPI&&aspectFit,orientation,aspectFit,frame:ART_FRAME_MM,printWidthMm:Math.round(width*scale*10)/10,printHeightMm:Math.round(height*scale*10)/10,warning:"計算上のPPI。元画像の細部・形態の正確さ・印刷品質を保証しません。"};
}
const text=x=>typeof x==="string"&&x.trim().length>0;
export function makeArtReviewPacket(id,{file,checks={},notes="",generation="",sourceSize="",upscale=""}={}){
 const plan=reconstructionPlan(id);if(!plan)throw Error("原画候補が見つかりません。");
 if(!file||!text(file.name)||!/^[0-9a-f]{64}$/.test(file.sha256)||!Number.isInteger(file.bytes)||file.bytes<=0||file.bytes>MAX_ART_BYTES||!["image/png","image/jpeg","image/webp"].includes(file.mime))throw Error("画像ファイルを確認してください。");
 const resolution=printResolution(file.width,file.height);
 const statuses=["unchecked","needs-revision","checked-in-draft"];
 if(Object.keys(checks).some(k=>!plan.targets.some(t=>t.id===k))||Object.values(checks).some(v=>!statuses.includes(v))||![notes,generation,sourceSize,upscale].every(x=>typeof x==="string"&&x.length<=1200))throw Error("校正記録が不正です。");
 return {schema:1,productionVersion:ART_PRODUCTION_VERSION,entryId:id,name:plan.name,scientific:plan.scientific,sourceRefs:plan.sourceRefs,mediaKind:"generated-reconstruction-candidate",file:{name:file.name,mime:file.mime,bytes:file.bytes,width:file.width,height:file.height,sha256:file.sha256},printResolution:resolution,checklist:plan.targets.map(t=>({...t,status:checks[t.id]||"unchecked"})),notes,generation,sourceSize,upscale,uncertainty:plan.unknown,scienceReview:"pending-independent",rightsReview:"pending-file-specific",publicationApproved:false,saleApproved:false,assetPath:null};
}
export function productionBriefMarkdown(){
 return "# 失われたいのちの博物館｜高精細復元画 制作指示書\n\n制作候補8点・独立科学/権利審査前。実物写真ではない。\n\n"+reconstructionPlans.map((p,i)=>"## "+(i+1)+". "+p.name+"（"+p.scientific+"）\n\n"+p.prompt+"\n\n### 参照資料\n"+p.sourceRefs.map(s=>"- "+s.institution+"："+s.title+" "+s.url).join("\n")+"\n\n### 校正項目\n"+p.targets.map(t=>"- [ ] "+t.label+"："+t.guide).join("\n")+"\n").join("\n---\n\n");
}
