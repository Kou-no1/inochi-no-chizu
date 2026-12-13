// Phase123 / master v2.9. Canonical source: existing size-lab measurement rows.
// A metre in this measurement installation is one scene unit. No animal
// silhouette, mass-as-volume, reconstructed individual or measured scan.
import {sizeLesson} from "./size-lab.mjs";
const lesson=sizeLesson("elephant-height");
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
if(!lesson||lesson.metric!=="shoulder"||lesson.metricInfo.unit!=="cm"||lesson.rows.length!==2||!lesson.rows.every(r=>r.range&&r.low<r.high))throw Error("Invalid canonical shoulder data");
export const SCALE_EXHIBIT=freeze({id:"s56-shoulder-range-3d",version:1,unit:"m",measurement:"shoulder-height",maxCm:lesson.axisMax,stepCm:10,referenceCm:150,rows:lesson.rows.map((r,i)=>({id:r.id,taxonId:r.taxon.id,name:r.taxon.name,kind:r.kind,kindLabel:r.kindLabel,lowCm:r.low,highCm:r.high,x:i===0?-1.25:1.25,scope:r.scope,source:r.source,original:r.original})),notice:"測定柱は肩高の資料範囲を表す模型です。動物の全身・個体・体積・体重は再現しません。1.5mの柱は長さの基準で、人間の平均身長ではありません。"});
export const SCALE_MISSIONS=freeze([
 {id:"overlap",prompt:"320cmの高さは、どちらの資料範囲に入るかな？",heightCm:320,choices:["マンモスだけ","ゾウだけ","両方","どちらにも入らない"],explanation:"両方の資料範囲が重なる高さです。マンモスがすべてのゾウより高いとは言えません。"},
 {id:"lower",prompt:"200cmの高さは、どちらの資料範囲に入るかな？",heightCm:200,choices:["マンモスだけ","ゾウだけ","両方","どちらにも入らない"],explanation:"この高さは今回のゾウの資料範囲に含まれます。範囲外だからといって、実際にその高さの個体がいなかった証明ではありません。"},
 {id:"upper",prompt:"370cmの高さは、どちらの資料範囲に入るかな？",heightCm:370,choices:["マンモスだけ","ゾウだけ","両方","どちらにも入らない"],explanation:"今回のゾウの資料範囲に含まれます。資料に示された概略範囲の比較で、すべての個体の大小を決めるものではありません。"}
]);
export function validHeight(cm){return Number.isInteger(cm)&&cm>=0&&cm<=SCALE_EXHIBIT.maxCm&&cm%SCALE_EXHIBIT.stepCm===0;}
export function scaleObservation(cm){
 if(!validHeight(cm))throw Error("Invalid ruler height");
 const rows=SCALE_EXHIBIT.rows.map(r=>({...r,contains:cm>=r.lowCm&&cm<=r.highCm}));
 const choice=rows[0].contains?(rows[1].contains?2:0):(rows[1].contains?1:3);
 return {cm,metres:cm/100,rows,choice,overlapCm:[Math.max(...rows.map(r=>r.lowCm)),Math.min(...rows.map(r=>r.highCm))]};
}
export function scaleGeometry(cm){
 const o=scaleObservation(cm);
 return {rulerY:o.metres,axisHeight:SCALE_EXHIBIT.maxCm/100,referenceHeight:SCALE_EXHIBIT.referenceCm/100,bands:o.rows.map(r=>({id:r.id,x:r.x,bottom:r.lowCm/100,top:r.highCm/100,center:(r.lowCm+r.highCm)/200,height:(r.highCm-r.lowCm)/100,contains:r.contains}))};
}
export function mission(id){return SCALE_MISSIONS.find(m=>m.id===id)||null;}
export function initialScaleState(id=SCALE_MISSIONS[0].id){if(!mission(id))throw Error("Unknown mission");return {id,prediction:null,heightCm:150,observed:false,answer:null,reflection:""};}
export function scaleStep(state,event){
 const m=mission(state.id);if(!m)throw Error("Unknown mission");
 if(event.type==="select")return initialScaleState(event.id);
 if(event.type==="predict"&&state.prediction===null&&Number.isInteger(event.choice)&&event.choice>=0&&event.choice<4)return {...state,prediction:event.choice};
 if(event.type==="height"&&state.prediction!==null&&!state.observed&&validHeight(event.cm))return {...state,heightCm:event.cm};
 if(event.type==="observe"&&state.prediction!==null&&state.heightCm===m.heightCm)return {...state,observed:true};
 if(event.type==="answer"&&state.observed&&Number.isInteger(event.choice)&&event.choice>=0&&event.choice<4)return {...state,answer:event.choice};
 if(event.type==="reflect"&&typeof event.value==="string"&&event.value.length<=300)return {...state,reflection:event.value};
 return state;
}
export function scaleFeedback(state){
 if(!state.observed||state.answer===null)return null;
 const m=mission(state.id),correct=scaleObservation(m.heightCm).choice;
 return {correct:state.answer===correct,correctChoice:correct,predictionMatched:state.prediction===correct,explanation:m.explanation};
}
