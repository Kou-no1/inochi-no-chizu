export const COURSE_KEY="inochi-course-v1";
export const courses = Object.freeze({
  "1": {
    "title": "いきものの からだを みよう",
    "goal": "体の形や色を観察して、特徴を言葉にする。",
    "steps": [
      {
        "id": "bird-pattern",
        "title": "くちばしと もよう",
        "entryId": "okinawa-rail",
        "question": "からだの もようは どれ？",
        "choices": [
          "しまもよう",
          "みずたまだけ",
          "もようが ない"
        ],
        "correct": 0,
        "explanation": "白と黒のしま模様が目印だよ。",
        "route": "observe/okinawa-rail",
        "action": "しゃしんを かんさつ",
        "task": "赤い嘴や脚、白黒のしま模様を確かめよう。",
        "related": []
      },
      {
        "id": "frog-color",
        "title": "いろを みよう",
        "entryId": "amami-ishikawa-frog",
        "question": "この カエルの からだに ある いろは？",
        "choices": [
          "あおと むらさき",
          "みどりと きんいろ",
          "まっしろ"
        ],
        "correct": 1,
        "explanation": "緑の地に金色の斑紋があるよ。",
        "route": "gallery/show/amami-ishikawa-frog",
        "action": "かたちを みる",
        "task": "体の色と模様を資料で確かめよう。",
        "related": []
      },
      {
        "id": "bird-note",
        "title": "きづきを はなそう",
        "entryId": "japanese-ptarmigan",
        "question": "ふゆに はねが しろく なるのは？",
        "choices": [
          "アマミノクロウサギ",
          "ミヤコタナゴ",
          "ライチョウ"
        ],
        "correct": 2,
        "explanation": "ライチョウは季節によって羽の色が変わるよ。",
        "route": "detail/japanese-ptarmigan",
        "action": "ずかんを ひらく",
        "task": "気づいた特徴を大人に話してみよう。",
        "related": []
      }
    ]
  },
  "2": {
    "title": "すみかを たんけんしよう",
    "goal": "生き物が暮らす場所の違いを知り、大切にする。",
    "steps": [
      {
        "id": "forest-rabbit",
        "title": "森の生き物",
        "entryId": "amami-rabbit",
        "question": "アマミノクロウサギの主なすみかは？",
        "choices": [
          "森",
          "海の中",
          "雪の上だけ"
        ],
        "correct": 0,
        "explanation": "古い森林や餌のある周辺環境を利用するよ。",
        "route": "explore/habitat/forest",
        "action": "森へ たんけん",
        "task": "すみかを見つけよう。",
        "related": []
      },
      {
        "id": "water-fish",
        "title": "水辺の生き物",
        "entryId": "miyako-bitterling",
        "question": "ミヤコタナゴが暮らすのは？",
        "choices": [
          "砂漠",
          "湧水のある水路や池",
          "山のてっぺんだけ"
        ],
        "correct": 1,
        "explanation": "水路や池などの淡水の環境を利用する魚だよ。",
        "route": "explore/habitat/freshwater",
        "action": "水辺を たんけん",
        "task": "水がある場所に注目しよう。",
        "related": []
      },
      {
        "id": "forest-care",
        "title": "すみかを守る",
        "entryId": "okinawa-rail",
        "question": "森で暮らす鳥を守るには？",
        "choices": [
          "鳥を持ち帰る",
          "森をなくす",
          "森を守り、道路の事故を減らす"
        ],
        "correct": 2,
        "explanation": "森の環境を守り、交通事故を防ぐことが大切だよ。",
        "route": "explore/mission",
        "action": "守るミッション",
        "task": "人の暮らしと生き物のすみかを考えよう。",
        "related": []
      }
    ]
  },
  "3": {
    "title": "体のつくりをくらべよう",
    "goal": "観察した共通点・相違点と、暮らしとの関係を説明する。",
    "steps": [
      {
        "id": "two-birds",
        "title": "鳥の特徴をくらべる",
        "entryId": "okinawa-rail",
        "question": "ヤンバルクイナについて資料から分かることは？",
        "choices": [
          "地上で餌を探す",
          "海の中で一生暮らす",
          "冬は白い羽になる"
        ],
        "correct": 0,
        "explanation": "ヤンバルクイナは地上で昆虫などを探す。ライチョウとは暮らす環境も異なるね。",
        "route": "compare/pair/okinawa-rail",
        "action": "2種をくらべる",
        "task": "ヤンバルクイナとライチョウの写真・資料を見比べよう。",
        "related": [
          "japanese-ptarmigan"
        ]
      },
      {
        "id": "body-shape",
        "title": "体の形と暮らし",
        "entryId": "ryukyu-leaf-turtle",
        "question": "リュウキュウヤマガメの主な生活場所は？",
        "choices": [
          "高い木の枝だけ",
          "森林の地表",
          "海の底"
        ],
        "correct": 1,
        "explanation": "陸生のカメで、森林の地表を主に利用する。",
        "route": "detail/ryukyu-leaf-turtle",
        "action": "カメの図鑑を開く",
        "task": "体の形だけでなく、すみかの資料も読もう。",
        "related": []
      },
      {
        "id": "evidence-compare",
        "title": "観察をまとめる",
        "entryId": "amami-rabbit",
        "question": "写真や資料を比べるときに大切なのは？",
        "choices": [
          "色が似ていれば同じ種と決める",
          "名前だけで暮らしを決める",
          "同じ点と違う点を、見た資料とともに記録する"
        ],
        "correct": 2,
        "explanation": "見たことと資料から分かったことを分けて記録すると、根拠がはっきりする。",
        "route": "study/sheet/amami-rabbit",
        "action": "比較・観察シート",
        "task": "短い耳など観察した特徴を紙にまとめよう。",
        "related": []
      }
    ]
  },
  "4": {
    "title": "季節とすみかの変化を調べよう",
    "goal": "季節による変化、環境の変化、保全を区別して考える。",
    "steps": [
      {
        "id": "winter-feathers",
        "title": "季節と羽の色",
        "entryId": "japanese-ptarmigan",
        "question": "ライチョウについて正しいのは？",
        "choices": [
          "夏と冬で羽の色が変わる",
          "一年中同じ羽色だと資料にある",
          "冬になると魚になる"
        ],
        "correct": 0,
        "explanation": "季節による羽色の変化がある。長期的な気候変動とは区別しよう。",
        "route": "explore/habitat/alpine",
        "action": "高山へ探検",
        "task": "資料で夏と冬の特徴を確かめよう。",
        "related": []
      },
      {
        "id": "highland-plant",
        "title": "高山植物を守る",
        "entryId": "kitadake-flower",
        "question": "キタダケソウを守る観察方法は？",
        "choices": [
          "花を摘む",
          "決められた道を歩き、踏み込みを避ける",
          "自生地の詳しい場所を公開する"
        ],
        "correct": 1,
        "explanation": "盗掘や踏み込みが課題なので、観察ルールを守ろう。",
        "route": "detail/kitadake-flower",
        "action": "植物を調べる",
        "task": "高山に適応する植物と保全の資料を読もう。",
        "related": []
      },
      {
        "id": "mountain-change",
        "title": "変化の根拠",
        "entryId": "japanese-ptarmigan",
        "question": "高山の環境変化を考えるとき、何が役立つ？",
        "choices": [
          "一枚の絵だけで原因を決める",
          "季節の変化をすべて気候変動と呼ぶ",
          "植生や生き物の継続的な観察記録を比べる"
        ],
        "correct": 2,
        "explanation": "季節・長期変化を区別して、継続調査を根拠に考えよう。",
        "route": "study/sheet/lesson-mountain-bird",
        "action": "高山のワークシート",
        "task": "環境が変わると食べ物やすみかにどんな影響があるか考えよう。",
        "related": [
          "kitadake-flower"
        ]
      }
    ]
  },
  "5": {
    "title": "魚と貝の関係から生き物のつながりを学ぼう",
    "goal": "産卵を支える関係と水辺の環境を、根拠をもとに説明する。",
    "steps": [
      {
        "id": "fish-eggs",
        "title": "魚と貝の関係",
        "entryId": "miyako-bitterling",
        "question": "ミヤコタナゴはどこに卵を産む？",
        "choices": [
          "二枚貝の中",
          "木の葉の上だけ",
          "砂浜の乾いた砂の中"
        ],
        "correct": 0,
        "explanation": "淡水二枚貝の中に産卵する。貝は卵が育つ場所を支えている。",
        "route": "observe/miyako-bitterling",
        "action": "魚を拡大観察する",
        "task": "魚と貝の関係を写真と資料で調べよう。",
        "related": []
      },
      {
        "id": "water-network",
        "title": "水辺のつながり",
        "entryId": "amami-ishikawa-frog",
        "question": "アマミイシカワガエルを守るには、どの環境が大切？",
        "choices": [
          "水辺だけを見ればよい",
          "森と水辺のつながり",
          "海の中だけ"
        ],
        "correct": 1,
        "explanation": "森林と水辺を一体として守ることが大切。利用する環境は生き物によって異なる。",
        "route": "study",
        "action": "環境のつながりを調べる",
        "task": "カエルと魚が必要とする環境を比べよう。",
        "related": [
          "miyako-bitterling"
        ]
      },
      {
        "id": "protect-network",
        "title": "保全の方法を考える",
        "entryId": "miyako-bitterling",
        "question": "魚の産卵を支えるために大切な考え方は？",
        "choices": [
          "魚だけを別の池へ放す",
          "貝を野外から採って集める",
          "魚・貝・水辺の関係を考えて保全する"
        ],
        "correct": 2,
        "explanation": "生き物のつながりを考えることが大切。放流や採取は個人で行わない。",
        "route": "study/sheet/lesson-mussel-fish",
        "action": "A4に考えをまとめる",
        "task": "魚だけでなく貝の暮らしも必要だと説明しよう。",
        "related": []
      }
    ]
  },
  "6": {
    "title": "生き物と環境のつながりを考えよう",
    "goal": "食べ物・すみか・人間活動を関連づけ、根拠のある保全策を考える。",
    "steps": [
      {
        "id": "cat-food",
        "title": "食べ物と環境",
        "entryId": "iriomote-cat",
        "question": "イリオモテヤマネコの食べ物について正しいのは？",
        "choices": [
          "カエルや鳥、昆虫など多様な餌",
          "植物の蜜だけ",
          "一種類の魚だけ"
        ],
        "correct": 0,
        "explanation": "多様な餌を利用するため、森林や水辺など複数の環境を考える。",
        "route": "study/sheet/lesson-tidal-cat",
        "action": "食べ物の関係を調べる",
        "task": "水辺と森林で得られる餌を資料から考えよう。",
        "related": []
      },
      {
        "id": "relationship-types",
        "title": "関係の種類",
        "entryId": "miyako-bitterling",
        "question": "魚と淡水二枚貝の産卵を支える関係は？",
        "choices": [
          "必ず食べる・食べられる関係",
          "卵が育つ場所を提供する関係",
          "どちらにも関係がない"
        ],
        "correct": 1,
        "explanation": "すべての生き物のつながりが食物連鎖ではない。繁殖を支える関係もある。",
        "route": "study",
        "action": "生態系のつながりを見る",
        "task": "食べ物・繁殖・すみかの関係を区別しよう。",
        "related": [
          "iriomote-cat"
        ]
      },
      {
        "id": "people-action",
        "title": "人の行動と保全",
        "entryId": "iriomote-cat",
        "question": "人ができる保全行動として適切なのは？",
        "choices": [
          "野生の個体を捕獲する",
          "希少種の詳細な場所を投稿する",
          "交通事故の防止・適切なペット飼養・環境保全"
        ],
        "correct": 2,
        "explanation": "人の生活と野生生物の両方を考え、保全活動につなげる。",
        "route": "explore/mission",
        "action": "保全ミッション",
        "task": "資料にある課題と対応する保全策を整理しよう。",
        "related": []
      }
    ]
  },
  "pre": {
    "title": "いきものの いろ・かたち",
    "goal": "おうちの人と写真を見て、色や形を見つける。",
    "steps": [
      {
        "id": "red-beak",
        "title": "みつけよう",
        "entryId": "okinawa-rail",
        "question": "くちばしの いろは？",
        "choices": [
          "あか",
          "あお",
          "むらさき"
        ],
        "correct": 0,
        "explanation": "あかい くちばしが みえるね。",
        "route": "observe/okinawa-rail",
        "action": "しゃしんを おおきく みる",
        "task": "赤いくちばしと脚、白黒のしま模様を見てみよう。",
        "related": []
      },
      {
        "id": "short-ear",
        "title": "くらべよう",
        "entryId": "amami-rabbit",
        "question": "みみは どんな かたち？",
        "choices": [
          "とても ながい",
          "みじかい",
          "はねの かたち"
        ],
        "correct": 1,
        "explanation": "みじかい みみが とくちょうだよ。",
        "route": "gallery/show/amami-rabbit",
        "action": "しゃしんを みる",
        "task": "耳の長さに注目しよう。",
        "related": []
      },
      {
        "id": "safe-look",
        "title": "たいせつにしよう",
        "entryId": "ryukyu-leaf-turtle",
        "question": "もりの いきものを みつけたら？",
        "choices": [
          "つかまえる",
          "いえに もっていく",
          "そっと みる"
        ],
        "correct": 2,
        "explanation": "そっと 見て、すみかに いてもらおう。",
        "route": "protect",
        "action": "いのちを まもる",
        "task": "野生の生き物は捕まえず、持ち帰らないよ。",
        "related": []
      }
    ]
  },
  "middle": {
    "title": "測り方と資料をそろえて比較しよう",
    "goal": "単位・測定対象・評価年の違いに注意し、根拠を明示する。",
    "steps": [
      {
        "id": "wing-span",
        "title": "測定対象を理解する",
        "entryId": "bonin-flying-fox",
        "question": "翼開長は何を表す？",
        "choices": [
          "両翼を広げた端から端までの幅",
          "片方の耳の長さ",
          "頭から胴までの長さ"
        ],
        "correct": 0,
        "explanation": "翼開長と片翼の翼長、体長は測定対象が異なる。",
        "route": "compare/learn",
        "action": "測り方を確かめる",
        "task": "図鑑には翼開長約80cmと記録されている。",
        "related": []
      },
      {
        "id": "compare-units",
        "title": "条件をそろえて比べる",
        "entryId": "amami-rabbit",
        "question": "異なる生き物の大きさを比較するとき、まず確認することは？",
        "choices": [
          "数字の大小だけ",
          "何を測った数値か、単位と範囲",
          "名前の長さ"
        ],
        "correct": 1,
        "explanation": "頭胴長と全長などを混同しない。単位、測定対象、範囲をそろえる。",
        "route": "compare/size",
        "action": "大きさを比較する",
        "task": "頭胴長41〜51cmと翼開長約80cmは別の測定対象。",
        "related": [
          "bonin-flying-fox"
        ]
      },
      {
        "id": "assessment-year",
        "title": "評価資料を読む",
        "entryId": "japanese-ptarmigan",
        "question": "絶滅危惧の区分を比べるときに必要なのは？",
        "choices": [
          "区分だけで現在の個体数を推定する",
          "違う年の評価を同時点だとみなす",
          "評価年と出典を確認し、区分の意味を区別する"
        ],
        "correct": 2,
        "explanation": "評価年が違う資料は同じ時点の結果ではない。区分から個体数を直接読み取ることもできない。",
        "route": "protect",
        "action": "評価区分の意味を読む",
        "task": "評価年・出典を資料で確かめよう。",
        "related": [
          "bonin-flying-fox"
        ]
      }
    ]
  },
  "older": {
    "title": "根拠から保全を考える探究コース",
    "goal": "観察事実・評価・仮説・検証方法を区別し、保全策を説明する。",
    "steps": [
      {
        "id": "risk-not-cause",
        "title": "評価と原因を分ける",
        "entryId": "coastal-violet",
        "question": "絶滅リスクが増大したという評価だけから言えるのは？",
        "choices": [
          "評価上の絶滅リスクが増したこと。原因の特定には追加資料が必要",
          "すべての減少原因が特定できたこと",
          "直ちに個体数がゼロになったこと"
        ],
        "correct": 0,
        "explanation": "リスクの評価と具体的な原因の証明は別である。追加資料や継続調査が必要。",
        "route": "detail/coastal-violet",
        "action": "評価資料を確認する",
        "task": "評価資料と生育環境についての資料を区別しよう。",
        "related": []
      },
      {
        "id": "identification-limits",
        "title": "観察と同定の限界",
        "entryId": "giant-salamander",
        "question": "オオサンショウウオと外来近縁種・交雑個体の区別は？",
        "choices": [
          "写真の色だけで必ず判定できる",
          "写真だけでは区別できず専門的調査が必要",
          "個人で採取して移動すればよい"
        ],
        "correct": 1,
        "explanation": "外見だけでは区別できない場合がある。専門家の調査を根拠にし、捕獲や移動は行わない。",
        "route": "detail/giant-salamander",
        "action": "同定の注意を読む",
        "task": "資料から確認できる事実と、外見で判断できないことを分けよう。",
        "related": []
      },
      {
        "id": "proposal-check",
        "title": "保全策を検証する",
        "entryId": "miyako-bitterling",
        "question": "保全策の効果を検証するには？",
        "choices": [
          "対策を行った事実だけで成功とする",
          "一度の観察で効果を断定する",
          "水辺・貝・魚の状況を継続調査し、対策前後を比較する"
        ],
        "correct": 2,
        "explanation": "保全の効果は複数の関係と継続的な記録を根拠に検討する。",
        "route": "study/sheet/lesson-mussel-fish",
        "action": "探究の提案を紙にまとめる",
        "task": "仮説と必要な調査項目、判断の限界を記述しよう。",
        "related": []
      }
    ]
  }
});
export const courseFor=grade=>Object.hasOwn(courses,grade)?courses[grade]:null;
export function emptyCourseState(){return {schemaVersion:1,completed:{}};}
export function normalizeCourseState(raw){
  const out=emptyCourseState();
  if(raw?.schemaVersion!==1||!raw.completed||typeof raw.completed!=="object"||Array.isArray(raw.completed))return out;
  for(const [grade,c] of Object.entries(courses)){
    const values=Object.hasOwn(raw.completed,grade)?raw.completed[grade]:null;
    if(!Array.isArray(values))continue;
    const valid=c.steps.filter(s=>values.includes(s.id)).map(s=>s.id);
    if(valid.length)out.completed[grade]=valid;
  }
  return out;
}
export function readCourseState(storage){
  try{return normalizeCourseState(JSON.parse(storage.getItem(COURSE_KEY)||"null"));}catch{return emptyCourseState();}
}
export function writeCourseState(storage,state){
  try{
    const prior=storage.getItem(COURSE_KEY);
    if(prior!==null&&prior!==undefined&&prior!==""){
      const parsed=JSON.parse(prior);
      if(parsed?.schemaVersion!==1)return false;
    }
    storage.setItem(COURSE_KEY,JSON.stringify(normalizeCourseState(state)));
    return true;
  }catch{return false;}
}
export function courseProgress(state,grade){
  const c=courseFor(grade);
  if(!c)return {done:0,total:0,next:null,complete:false};
  const completed=normalizeCourseState(state).completed[grade]||[];
  const next=c.steps.find(s=>!completed.includes(s.id));
  return {done:completed.length,total:c.steps.length,next:(next||c.steps.at(-1)).id,complete:completed.length===c.steps.length};
}
export function checkCourseAnswer(grade,stepId,choice){
  const s=courseFor(grade)?.steps.find(x=>x.id===stepId);
  if(!s||!Number.isInteger(choice)||choice<0||choice>=s.choices.length)return null;
  return {correct:choice===s.correct,explanation:s.explanation};
}
export function recordCourseAnswer(state,grade,stepId,choice){
  if(checkCourseAnswer(grade,stepId,choice)?.correct!==true)return null;
  const out=normalizeCourseState(state);
  out.completed[grade]=[...new Set([...(out.completed[grade]||[]),stepId])];
  return normalizeCourseState(out);
}
export function resetCourse(state,grade){
  const out=normalizeCourseState(state);
  if(courseFor(grade))delete out.completed[grade];
  return out;
}
