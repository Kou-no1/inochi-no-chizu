# Phase108a — 大きさ比較研究室（絶滅動物と現生動物）

2026-12-12 JST。master v2.8.1 / S56。Phase107b（PR #93、067d7c2）の Validate atlas 48961177862 と専用ブラウザCI 48961177774 は成功。独立展示 tools/extinct-preview/ に限定して実装。main、公開版、200項目・77写真、既存8保存キー、販売設定は変更しない。

## 実装した学習
4テーマ、6比較分類群、11の測定資料、4問の証拠クイズ。肩高(cm)・体重(kg)を別テーマとし、ゼロ基準の共通目盛りを同じテーマ内で使う。資料記載の範囲は下端から上端までの帯、推定範囲は破線・模様入り、研究の推定平均はひし形、個体記録は丸。平均を最小・最大値に変換しない。単位換算の元値、資料種別、対象と限界、出典を各行に表示。絶滅動物は推定であり、現生動物の参考値と統計的に同等な標本とはみなさない。復元画や実寸シルエット、身長の正確な再現、競争ランキングは未採用。表示色だけで意味を区別しない。回答は画面内だけに保持し、既存学習データへの書込みなし。

## 出典照合（2026-12-12）
- Natural History Museum [Were all mammoths woolly?](https://www.nhm.ac.uk/discover/were-all-mammoths-woolly.html)：ケナガマンモスの肩高3–3.5 m、体重およそ4–6 tという解説の概略値。cm・kgへ換算。全個体の上下限ではない。
- Smithsonian National Zoo [Asian elephant](https://nationalzoo.si.edu/animals/asian-elephant)：肩高1.8–3.8 m、成体体重2,750–5,420 kgの記載。記事の一般的な値であって厳密な分布の両端ではない。
- Florida Museum [Smilodon fatalis](https://www.floridamuseum.ufl.edu/florida-vertebrate-fossils/species/smilodon-fatalis/)：Christiansen and Harris (2005) の推定160–280 kgを紹介。ファタリス種のみ。原論文と推定手法の独立照合は今後。
- Smithsonian National Zoo [New at the Zoo: Amur Tiger Nikita](https://nationalzoo.si.edu/animals/news/new-zoo-amur-tiger-nikita)：2019年の記事にある飼育個体Nikita 135 kg、Pavel 155 kg。現在の体重、野生集団の平均・最小最大値ではない。
- Rovinsky et al. (2020) [Did the thylacine violate the costs of carnivory?](https://doi.org/10.1098/rspb.2020.1537)、[大学の書誌・抄録](https://research.monash.edu/en/publications/did-the-thylacine-violate-the-costs-of-carnivory-body-mass-and-se/)：93成体資料を扱う研究の抄録記載の推定平均（雌雄全体16.7、雌13.7、雄19.7 kg）。過去の29.5 kgという平均推定を採用しない。個体の値・範囲ではない。論文本文結論の雄平均記載には抄録との不一致があるため、今回は抄録・大学書誌を出典とし、独立科学レビューで確認する。
- Australian Museum [Dingo](https://australian.museum/learn/animals/mammals/dingo/)：体重12–24 kg。分類名は同館の表記 Canis familiaris (breed Dingo) に沿い、別の分類説を否定しない。

## QA
新規モデルテスト6件：測定項目・値・単位・出典・軸上の位置、範囲と点、平均の意味、無効入力・保存独立。専用Chromium smoke：4テーマ、単位、範囲/個体/平均、クイズ再挑戦、キーボード、320/390/768/1440pxと48pxボタン、既存保存の不変、実画面キャプチャ。新CIは実行後に確認。科学的独立照合・実機・画面目視は未実施。

## 次
Phase108b：骨格・歯・頭部・四肢、体毛などを分類と進化の比較へ接続する。写真・化石標本・復元画は許諾と形態レビュー済みの実ファイルだけを採用。ドードーとハトの体の比較は同じ定義の測定資料を確認後に追加。Phase109：標本・化石研究室。Phase110：高精細図鑑の商品候補。今回は数値資料を扱うので新規画像・動画は不要と判断。PWA更新不具合、Phase105印刷修正の統合、正式評価原典・独立科学審査、販売承認は公開前に必要。
