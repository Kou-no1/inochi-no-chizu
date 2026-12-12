export const navItems=[
 ["map","ホーム","ホーム・地図"],["atlas","図鑑","大図鑑"],["explore","探検","探検隊"],
 ["gallery","写真","写真ギャラリー"],["compare","比較","比較研究室"],["study","学習室","いのちの学習室"],
 ["notes","記録","発見記録・探究手帳"],["protect","保護","いのちを守る"],["danger","危険生物","危険生物の特別展示"]
];
const roots=new Set(navItems.map(x=>x[0]));
const aliases={observe:"gallery",course:"study",journal:"notes",backup:"notes",worksheet:"study",educator:"study",premium:"study"};
const labels={map:"ホーム・地図",atlas:"大図鑑",detail:"生き物の詳細",explore:"探検隊",gallery:"写真ギャラリー",compare:"比較研究室",study:"いのちの学習室",notes:"発見図鑑・研究ノート",protect:"いのちを守る",danger:"危険生物の特別展示",observe:"写真観察",course:"学年別学習コース",journal:"探究手帳",backup:"学習記録のバックアップ",worksheet:"紙の教材とつなぐ",educator:"家庭・授業の活用ガイド",premium:"教材のご案内"};
const sublabels={explore:{habitat:"すみか別探検",region:"地域別探検",pref:"都道府県別探検",group:"なかま別探検",all:"全国探検",coast:"海岸の探検",collection:"発見スタンプ",cards:"発見カード",card:"発見カード展示室",mission:"保護ミッション",research:"保護研究員ラボ",silhouette:"かたちクイズ",classic:"特徴クイズ"},study:{ecosystem:"生き物と環境",network:"つながり実験室",body:"体のつくり",sheet:"調べ学習シート"},compare:{observe:"写真を並べて観察",size:"大きさを比べる",pair:"生き物を比べる",learn:"測り方を学ぶ"},gallery:{show:"写真観察",quiz:"写真クイズ"},premium:{sample:"無料見本"}};
const parse=route=>String(route||"").replace(/^#/,"").split("/");
const alias=page=>Object.hasOwn(aliases,page)?aliases[page]:null;
export function navSection(route,detailFrom="atlas"){
 const [page]=parse(route);
 if(page==="detail"){const [from]=parse(detailFrom);return roots.has(from)?from:alias(from)||"atlas";}
 return roots.has(page)?page:alias(page)||"map";
}
export function navLocation(route){
 const [page,sub]=parse(route);
 if(!Object.hasOwn(labels,page))return labels.map;
 return Object.hasOwn(sublabels,page)&&Object.hasOwn(sublabels[page],sub)?labels[page]+" ／ "+sublabels[page][sub]:labels[page];
}
export function renderNavigation(route,detailFrom){
 const active=navSection(route,detailFrom);
 return navItems.map(([id,short,label])=>'<button type="button" data-page="'+id+'" aria-label="'+label+'" '+(id===active?'aria-current="page"':'')+'>'+short+'</button>').join("");
}
