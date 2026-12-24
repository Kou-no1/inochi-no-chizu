// Phase123: model-specific production contracts. No asset is received or adopted.
import {reconstructionPlans} from "./reconstruction-plans.mjs";
import {anatomyLesson} from "./anatomy-lab.mjs";
import {sizeLesson} from "./size-lab.mjs";
import {scanCandidate} from "./scan-candidate.mjs";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export const MODEL_BUDGET=freeze({format:"self-contained GLB 2.0",units:"metres",upAxis:"+Y",forwardAxis:"+Z",origin:"neutral standing pose, ground contact centre; swimming model uses a documented reference plane",mobile:{triangles:30000,textureMaxPx:1024,maxBytes:4*1024*1024},standard:{triangles:80000,textureMaxPx:2048,maxBytes:8*1024*1024},maxMaterialSlots:6,rig:"separate documented animation delivery only after anatomy review",textures:"PBR baseColor/normal/roughness as needed; packed UV, no external URI, no embedded personal information"});
const specifics={
 "extinct-dodo":{parts:["head_beak","wing_L","wing_R","foot_L","foot_R"],pose:"neutral ground stance, no invented flight rig",motion:"walking only after comparative gait evidence review; no flight"},
 "extinct-great-auk":{parts:["head_beak","wing_L","wing_R","foot_L","foot_R"],pose:"neutral ground stance; breeding plumage choice documented",motion:"swimming candidate, reviewed limb motion; no powered flight"},
 "extinct-passenger-pigeon":{parts:["head_beak","wing_L","wing_R","tail","foot_L","foot_R"],pose:"adult female, neutral perch stance, sex-specific plumage from specimen references",motion:"flight only after feather articulation and wingbeat evidence review"},
 "extinct-thylacine":{parts:["head","ear_L","ear_R","forelimbs","hindlimbs","tail"],pose:"neutral quadruped, historical photographs and skeletal references, not a wolf rig reused",motion:"walking after historical film/reference review, no unsupported running or hunting simulation"},
 "extinct-japanese-wolf":{parts:["head","ear_L","ear_R","forelimbs","hindlimbs","tail"],pose:"neutral quadruped, Japanese specimen proportions, taxonomy uncertainty retained",motion:"no reconstructed gait until independent review; no generic large gray wolf substitution"},
 "extinct-steller-sea-cow":{parts:["head","forelimb_L","forelimb_R","tail_fluke"],pose:"horizontal neutral swim posture; correct short hooked forelimbs using historical/osteological evidence",motion:"swimming candidate only after independent review of forelimbs and tail; no modern dugong motion substituted"},
 "extinct-woolly-mammoth":{parts:["head","tusk_L","tusk_R","ear_L","ear_R","trunk","forelimbs","hindlimbs","tail"],pose:"neutral quadruped; separate tusks, short tail and small ears; actual shoulder landmark",motion:"walking candidate with reviewed joint/foot contact; no generic elephant motion claimed as historical observation"},
 "extinct-smilodon-fatalis":{parts:["skull_region","upper_canine_L","upper_canine_R","forelimbs","hindlimbs","tail"],pose:"neutral quadruped; species-specific skull and forelimbs; no exaggerated gape",motion:"no hunting sequence; walk candidate only after comparative anatomy review"}
};
const pending=()=>({state:"not-received",version:null,author:null,license:null,licenseUrl:null,commercialUse:null,derivatives:null,redistribution:null,attribution:null,printUse:null,sourceModelPath:null,deliveryPath:null,thumbnailPath:null,sha256:null,scaleVerified:false,scienceReview:"pending-independent",rightsReview:"pending-file-specific",technicalQa:"not-run",publicationApproved:false,saleApproved:false});
const height=sizeLesson("elephant-height");
const measurementFor=id=>{const r=height.rows.find(r=>r.taxon.id===id);return r?{metric:"shoulder-height",unit:"m",low:r.low/100,high:r.high/100,kind:r.kind,source:r.source,scope:r.scope}:null;};
function commonPrompt(job){
 return [
  "独立した3D制作ジョブ "+job.modelId+" / "+job.name+"（"+job.scientific+"）。",
  "対象の1個体または指定した資料だけを制作。自然史博物館の観察教材として、形態・色・質感を一次資料と照合し、観測・推定・不明を別記する。",
  "制作対象："+job.pose,
  ...job.criteria.map(t=>t.label+"："+t.guide),
  "表示用の部位ID："+job.parts.join(", ")+"。外見上の名称とメッシュまたは選択用ノードの対応表を納品。見えない組織や根拠のない内部構造は作らない。",
  job.measurement?"測定基準：肩高の資料範囲 "+job.measurement.low+"〜"+job.measurement.high+" m。モデルの個体寸法・肩のランドマーク・姿勢は別途根拠を示す。範囲全体や平均個体とはみなさない。":"採用できる同条件の長さ測定値は未設定。単位・ランドマークの根拠が確認されるまでは形状観察専用。体重から寸法や体積を推定しない。",
  "納品：Blender編集原本、自己完結GLB 2.0（メートル、+Y上、+Z前、原点と基準面を記録）、部位対応JSON、表面PBR/UV、4方向確認レンダー、実測/推定の根拠、生成/加工履歴。",
  "軽量版：三角形3万以下、最大1024pxテクスチャ、4 MiB以下。標準版：8万以下、最大2048px、8 MiB以下。材質6枠以下。外部URI、スクリプト、透かし、ブランドロゴなし。簡略化で牙・翼・足などの特徴を失わない。初版は静止ポーズ。可動部は命名、関節範囲と根拠を記録する。",
  "動作は別工程："+job.motion+"。推定を実際の行動記録と混同しない。衝突・捕獲・戦闘・恐怖演出なし。",
  "科学・権利：参照資料と使用素材を区別、作者・ライセンス・商用利用/改変/再配布/印刷・帰属条件をファイル単位で提示。制作サービスへの外部送信・購入・契約は別途承認。独立審査前に公開・販売・正式採用しない。",
  "受入：同定・部位の形態/比率・質感/色の不確実性・前後左右・上下・尺度・LOD差・GLB実バイト/ハッシュ・権利・端末表示を別検査。",
  "参照資料："+job.sources.map(s=>s.title+" "+s.url).join("\n")
 ].join("\n\n");
}
const jobs=reconstructionPlans.map(p=>({modelId:"s56-glb-"+p.id,entryId:p.id,kind:"generated-or-authored-life-reconstruction",priority:"P1",name:p.name,scientific:p.scientific,pose:specifics[p.id].pose,motion:specifics[p.id].motion,parts:specifics[p.id].parts,criteria:p.targets,uncertainty:p.unknown,sources:p.sourceRefs,measurement:measurementFor(p.id),budget:MODEL_BUDGET,asset:pending()}));
for(const id of ["elephant","saber-cat","marsupial","dodo"]){
 const l=anatomyLesson(id);
 if(!l)throw Error("Missing comparator lesson "+id);
 jobs.push({modelId:"s56-glb-"+l.living.id,entryId:l.living.id,kind:"living-comparator",priority:"P1",name:l.living.name,scientific:l.living.scientific,pose:"neutral adult reference pose; exact sex/age and specimen or licensed source selected before modelling",motion:"static first; verified gait only in later independent review",parts:l.parts.map(p=>p.id),criteria:l.parts.map(p=>({id:p.id,label:p.label,guide:p.right+"／"+p.limit})),uncertainty:"現生種の個体差を維持。比較対象の現生種の資料を使用し、絶滅種の骨格を代用しない。",sources:[...new Map(l.parts.flatMap(p=>p.references).map(s=>[s.id,s])).values()],measurement:measurementFor(l.living.id),budget:MODEL_BUDGET,asset:pending()});
}
export const animalModelJobs=freeze(jobs.map(j=>({...j,prompt:commonPrompt(j)})));
export const existingScanReference=freeze({modelId:"s56-scan-"+scanCandidate.id,priority:"P0",entryId:null,kind:"museum-scan-reference",identifier:scanCandidate.identifier,source:scanCandidate.objectUrl,catalogue:scanCandidate.catalogueUrl,expectedSha256:scanCandidate.expectedSha256,expectedBytes:scanCandidate.expectedBytes,scaleVerified:false,status:"reference-only",technicalQa:"Phase109c verified exact candidate in CI; not an adopted asset",scienceReview:"pending-independent",rightsReview:"pending-file-specific",publicationApproved:false,saleApproved:false});
export function validate3DJobs(rows=animalModelJobs){
 const ids=new Set(),entries=new Set();
 if(rows.length!==12)throw Error("Expected eight extinct and four living model jobs");
 for(const j of rows){
  const a=j.asset;
  if(ids.has(j.modelId)||entries.has(j.entryId)||j.modelId!=="s56-glb-"+j.entryId||!j.name||!j.scientific||!j.parts.length||new Set(j.parts).size!==j.parts.length||!j.sources.length||!j.sources.every(s=>s.url.startsWith("https:"))||!j.prompt.includes(j.scientific)||j.priority!=="P1"||!a||a.state!=="not-received"||a.sha256!==null||a.sourceModelPath!==null||a.deliveryPath!==null||a.scaleVerified!==false||a.scienceReview!=="pending-independent"||a.rightsReview!=="pending-file-specific"||a.publicationApproved!==false||a.saleApproved!==false)throw Error("Invalid or adopted model job");
  ids.add(j.modelId);entries.add(j.entryId);
 }
 if(!reconstructionPlans.every(p=>entries.has(p.id)))throw Error("Missing extinct taxon");
 return true;
}
validate3DJobs();
export function modelJobMarkdown(){
 return "# まなびたね S56｜3D素材制作ジョブ（未受領・審査前）\n\n"+animalModelJobs.map(j=>"## "+j.modelId+" "+j.name+"\n\n"+j.prompt+"\n\n不確実性："+j.uncertainty+"\n").join("\n---\n\n");
}
