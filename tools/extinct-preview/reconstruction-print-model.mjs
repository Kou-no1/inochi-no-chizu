// Phase110b: A4 proof layout, not a published illustrated catalogue.
import {extinctEntries,recordDateLabel} from "./extinct-data.mjs";
import {collectionFor} from "./specimen-collection.mjs";
import {reconstructionPlans,reconstructionPlan,makeArtReviewPacket,ART_PRODUCTION_VERSION,ART_FRAME_MM,printResolution,TARGET_PPI} from "./reconstruction-plans.mjs";
export const MAX_PACKET_BYTES=256*1024;
export const PRINT_PROOF_VERSION="110b-1";
const require=(v,msg)=>{if(!v)throw Error(msg);};
export function parseReviewPacket(raw){
 require(typeof raw==="string"&&new TextEncoder().encode(raw).length<=MAX_PACKET_BYTES,"校正JSONの容量が大きすぎます。");
 let p;try{p=JSON.parse(raw);}catch{throw Error("校正JSONを読み込めません。");}
 const plan=reconstructionPlan(p?.entryId);
 require(plan&&p.schema===1&&p.productionVersion===ART_PRODUCTION_VERSION&&p.mediaKind==="generated-reconstruction-candidate","対応する校正記録ではありません。");
 require(p.name===plan.name&&p.scientific===plan.scientific&&p.uncertainty===plan.unknown&&p.scienceReview==="pending-independent"&&p.rightsReview==="pending-file-specific"&&p.publicationApproved===false&&p.saleApproved===false&&p.assetPath===null,"未承認の制作記録だけを使用できます。");
 require(Array.isArray(p.checklist)&&p.checklist.length===plan.targets.length&&p.checklist.every((t,i)=>t.id===plan.targets[i].id&&t.label===plan.targets[i].label&&t.guide===plan.targets[i].guide),"形態確認項目が現在の制作指示と一致しません。");
 require(Array.isArray(p.sourceRefs)&&p.sourceRefs.length===plan.sourceRefs.length&&p.sourceRefs.every((s,i)=>s.id===plan.sourceRefs[i].id&&s.url===plan.sourceRefs[i].url),"参照資料が現在の制作指示と一致しません。");
 const fresh=makeArtReviewPacket(plan.id,{file:p.file,checks:Object.fromEntries(p.checklist.map(t=>[t.id,t.status])),notes:p.notes,generation:p.generation,sourceSize:p.sourceSize,upscale:p.upscale});
 // Never trust imported PPI or flags. Reconstruct the packet from canonical
 // plan and validate recorded fields; the image is verified separately.
 return fresh;
}
export function bindPrintCandidate(id,packet,verifiedFile){
 require(packet?.entryId===id&&reconstructionPlan(id),"選択した分類群と校正記録が一致しません。");
 const p=parseReviewPacket(JSON.stringify(packet));
 require(verifiedFile&&["sha256","bytes","width","height","mime"].every(k=>p.file[k]===verifiedFile[k]),"原画のハッシュ・容量・寸法・形式が校正記録と一致しません。");
 return {packet:p,file:{...p.file},printResolution:p.printResolution,scienceReview:"pending-independent",rightsReview:"pending-file-specific",publicationApproved:false,saleApproved:false};
}
export const printQuestions=Object.freeze({
 "extinct-dodo":"標本で確かめられる部分と、復元した部分を分けて考えよう。",
 "extinct-great-auk":"飛べない鳥の翼と足には、どんな特徴がありそうかな。資料で確かめよう。",
 "extinct-passenger-pigeon":"雌の標本と生体の復元で、見え方にどんな違いが生じるかな。",
 "extinct-thylacine":"オオカミと似ている特徴、系統が違うことを資料で確かめよう。",
 "extinct-japanese-wolf":"実物骨格と剥製は、それぞれどんな特徴を調べる資料かな。",
 "extinct-steller-sea-cow":"骨格から分かることと、体表など推定になることを区別しよう。",
 "extinct-woolly-mammoth":"牙・耳・体毛と寒冷な環境の関係を資料から考えよう。",
 "extinct-smilodon-fatalis":"犬歯の化石から調べられることと、毛の模様の推定を分けよう。"
});
export const PRINT_LAYOUTS=Object.freeze({
 large:Object.freeze({id:"large",label:"大判図版",frame:ART_FRAME_MM}),
 compact:Object.freeze({id:"compact",label:"小型図版＋探究メモ",frame:Object.freeze({width:120,height:80})})
});
export function layoutResolution(file,layout="large"){
 const l=PRINT_LAYOUTS[layout];
 require(Object.hasOwn(PRINT_LAYOUTS,layout)&&l,"未対応の印刷レイアウト");
 const original=printResolution(file.width,file.height),frame=l.frame;
 const scale=Math.min(frame.width/file.width,frame.height/file.height);
 const ppi=Math.floor(25.4/scale);
 return {layout,frame,ppi,meetsTarget:original.aspectFit&&ppi>=TARGET_PPI,printWidthMm:Math.round(file.width*scale*10)/10,printHeightMm:Math.round(file.height*scale*10)/10,largeFrameTarget:original.meetsTarget,deliveryTarget:file.width>=2400&&file.height>=1600,nativePixelsUnchanged:true};
}
// Optional evidence-only replacement for unregistered artwork. The canonical
// collection/record data stays independent of any generated image.
export function evidenceStudyCard(id){
 const entry=extinctEntries.find(x=>x.id===id);if(!entry)return null;
 const resolve=source=>{const s=entry.sources.find(x=>x.id===source);require(s,"参照資料が見つかりません。");return {...s};};
 const catalogue=collectionFor("all",id).map(r=>({title:r.title,identifier:r.identifier,identifierLabel:r.identifierLabel,relatedIdentifier:r.relatedIdentifier??null,limit:r.limit,source:{id:"catalogue:"+r.id,institution:r.institutionName,title:r.title,url:r.url}}));
 return {id,catalogue,records:entry.records.map(r=>({date:recordDateLabel(r),label:r.label,source:resolve(r.source)})),evidence:entry.evidence.map(x=>({text:x.text,source:resolve(x.source)})),limit:entry.uncertainty,question:entry.question.prompt,sources:[...new Map([...entry.records.map(r=>resolve(r.source)),...entry.evidence.map(r=>resolve(r.source)),resolve(entry.question.source),...catalogue.map(r=>r.source)].map(s=>[s.id,s])).values()],imageIncluded:false,publicationApproved:false,saleApproved:false};
}
export function printPlate(id,candidate=null,layout="large",missingMode="placeholder"){
 const plan=reconstructionPlan(id),entry=extinctEntries.find(x=>x.id===id);if(!plan||!entry)return null;
 if(candidate)require(candidate.packet?.entryId===id&&candidate.publicationApproved===false&&candidate.saleApproved===false&&candidate.scienceReview==="pending-independent"&&candidate.rightsReview==="pending-file-specific","未承認の校正候補のみ扱います。");
 require(Object.hasOwn(PRINT_LAYOUTS,layout),"未対応の印刷レイアウト");
 require(["placeholder","evidence"].includes(missingMode),"未対応の未制作枠表示");
 const l=PRINT_LAYOUTS[layout],resolution=candidate?layoutResolution(candidate.file,layout):null;
 const artStatus=candidate?(layout==="compact"?(resolution.meetsTarget?"小型図版の計算上の解像度・比率目安を満たす":"小型図版の寸法または比率目安未達")+"／"+(resolution.largeFrameTarget&&resolution.deliveryTarget?"大判・納品寸法目安を満たす":"大判または原画納品目標は未達")+"／独立審査前":(resolution.meetsTarget?"寸法・比率の目安を満たす／独立審査前":"寸法または比率目安未達／独立審査前")):"原画未制作・未登録";
 return {id,number:reconstructionPlans.findIndex(x=>x.id===id)+1,name:plan.name,scientific:plan.scientific,rank:entry.rank,region:entry.region,summary:entry.summary,records:entry.records.slice(0,2).map(r=>({label:r.label,date:recordDateLabel(r)})),uncertainty:plan.unknown,targets:plan.targets.map(t=>t.label),question:printQuestions[id],sources:plan.sourceRefs,frame:l.frame,layout,resolution,artStatus,candidate,evidenceCard:!candidate&&missingMode==="evidence"?evidenceStudyCard(id):null,publicationApproved:false,saleApproved:false};
}
export function printPlates(ids=reconstructionPlans.map(p=>p.id),candidates=new Map(),layout="large",missingMode="placeholder"){
 require(Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(id=>reconstructionPlan(id)),"印刷対象を確認してください。");
 return reconstructionPlans.filter(p=>ids.includes(p.id)).map(p=>printPlate(p.id,candidates.get(p.id)||null,layout,missingMode));
}
