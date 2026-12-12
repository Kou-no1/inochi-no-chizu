# Phase108b — 体の構造と進化の資料比較研究室（展示試作）

2026-12-12 JST。master v2.8.1 / S56。Phase108aの固定コミット40d582c・PR #94はValidate atlas 48962417555と専用Chromium CI 48962417576の両方が成功。今回もtools/extinct-preview/の独立展示だけを変更し、main、本番、公開200項目・77写真、8保存キー、販売設定を維持する。

## 学習体験
4つの比較（マンモス／アジアゾウ、スミロドン／トラ、フクロオオカミ／タイリクオオカミ、ドードー／ミノバト）。各3枚、合計12枚の資料カードと4問の根拠クイズ。部位・証拠の種類、絶滅側と現生側の資料要約、資料から考えられること、限界、個別出典を提示する。現生側に対応する測定資料がない場合は未採用と明記。復元画・標本画像は未採用。実物観察を済ませたことにはしない。各カードの「資料を読んだ」は自己チェックであり、テーマ別にページ内のみ保持し取消可能。クイズは再挑戦可能。既存の発見数や学習記録には加算しない。マンモス・スミロドンは対応する大きさ研究室に接続するが、後者はアムールトラ個体の体重資料であり、トラ全体の比較ではない。フクロオオカミのサイズ比較はディンゴなので今回は直接接続しない。

## 参照した資料（2026-12-12確認、本文の独立科学審査は未完了）
- Natural History Museum: https://www.nhm.ac.uk/discover/were-all-mammoths-woolly.html 、https://www.nhm.ac.uk/our-science/research/projects/mammoth-evolution-model-species-origins.html 、https://www.nhm.ac.uk/discover/convergent-evolution.html 。ゾウ科の系統、牙の曲がり方、体毛と耳、化石奥歯の変化。現生のゾウはケナガマンモスの直接の子孫ではない。形態と環境との関係は長期の進化として説明する。
- Florida Museum: https://www.floridamuseum.ufl.edu/florida-vertebrate-fossils/species/smilodon-fatalis/ 、La Brea Tar Pits: https://tarpits.org/stories/smilodon-saber-tooths-and-tigersoh-my 、https://tarpits.org/stories/pick-your-summer-chill-or-fierce-sloth-or-saber-toothed 、Smithsonian: https://nationalzoo.si.edu/animals/tiger 。ファタリス種の上犬歯・前肢骨格・推定される体の使い方、現生トラの特徴、復元上の模様の不確実性。現生トラの縞を復元に移さない。強さ・能力のランキングを作らない。
- Newton et al. (2021) https://doi.org/10.1038/s42003-020-01569-x と Rovinsky et al. (2021) https://doi.org/10.1186/s12862-021-01788-8 。前者はフクロオオカミとオオカミの頭骨発生・形の類似、後者は56分類群の3D形態計測と生態的比較から、オオカミ・イヌとの収斂への支持は乏しく、別の小型獲物中心のイヌ科との類似を報告。研究対象・分析法の違いを明示し、形態の類似を狩り方の一致と同一視しない。Figueirido & Janis (2011) https://doi.org/10.1098/rsbl.2011.0364 の肘形態研究は行動の推定とする。
- Oxford University Museum of Natural History: https://www.oumnh.ox.ac.uk/learn-the-oxford-dodo 、https://www.oumnh.ox.ac.uk/learn-how-did-dodo-evolve 、https://oumnh.ox.ac.uk/oxford-dodo-0 。頭骨・足等の標本、DNA解析によるハト類との関係、島での地上生活と飛べなくなる過程の説明。ミノバトを現生近縁種とし、直接の祖先・子孫とはしない。現生側の翼・頭骨の同条件測定資料はまだ採用しない。

## QA
新規モデルテスト7件：4テーマ12カード、出典・限界、種と系統、両研究の扱い、無効素材・出典・数値比較の混入防止、クイズ。専用ブラウザsmokeにテーマ切替、自己チェックの分離・取消、クイズ再挑戦、資料のリンク数、数値比較と展示への移動、320/390/768/1440px・48px操作、キーボード、ストレージ不変、画面キャプチャを追加。新CI、実機、画面目視、科学的独立審査は結果確認後に記録。

## 次
Phase109: 化石・標本研究室。実ファイルの出典・標本番号・撮影者・権利・ハッシュ・科学レビューをそろえた素材のみ採用。写真と複製・復元模型・生成復元画の区分を明示。画像の制作ブリーフは既存の8件を維持する。今回は資料比較なので画像や動画を生成しない。Phase110の印刷図鑑は採用審査、実寸PPI、カラー/白黒の校正、権利、販売承認を条件とする。本番への統合前にPhase105印刷修正、PWA更新問題、正式評価の確認も必要。
