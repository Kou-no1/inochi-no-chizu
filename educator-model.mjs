import {educatorLessons} from "./educator-data.mjs";
export const lessonFor=id=>educatorLessons.find(l=>l.id===id)||null;
export const formats=Object.freeze({
 home:{name:"家庭で約15分",stages:[{minutes:3,title:"いっしょに見る",task:"写真や資料を開き、気になったところを話す。"},{minutes:7,title:"くらべて考える",task:"2種の共通点・違いを紙に書く。資料にないことは予想として区別する。"},{minutes:5,title:"伝える・振り返る",task:"分かったことと次に調べたいことを一つずつ伝える。"}]},
 school:{name:"授業で約45分",stages:[{minutes:5,title:"問いをもつ",task:"2種の特徴を提示して、今日の問いを確認する。"},{minutes:10,title:"資料を調べる",task:"無料図鑑で特徴・すみか・課題・保全の取り組みを確認する。"},{minutes:15,title:"根拠から考える",task:"紙に事実・予想・提案を書き、違う意見と比べる。"},{minutes:10,title:"考えを伝え合う",task:"どの資料から考えたかを説明する。分からないことを残してよい。"},{minutes:5,title:"振り返る",task:"次に調べたいことを記録する。希望する場合は探究手帳へ。"}]}
});
export const formatFor=id=>Object.hasOwn(formats,id)?formats[id]:formats.school;
export function makePlan(id,mode){
 const lesson=lessonFor(id);
 if(!lesson)return null;
 const format=formatFor(mode);
 return {lesson,format,minutes:format.stages.reduce((n,s)=>n+s.minutes,0)};
}
