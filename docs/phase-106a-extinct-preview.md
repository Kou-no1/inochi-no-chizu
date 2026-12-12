# Phase106a — S56 失われたいのちの博物館・証拠の展示試作

2026-12-12 JST。master v2.8.1およびS56個別指示の独立展示方式に沿う。Phase105ブランチの印刷修正候補を基準とする。前段の実CI 48954676155 はモデル合格、48954676185 はIC02-P01のA4校正PDFが2ページになり不合格。印刷用の全体グリッド・余白・footerを調整し、失敗したPDFも検査前に保存する変更をPhase105側にコミットした。修正後のCI・全ページ目視・試し刷りは未確認。Phase103CのPWA更新問題は未解決。本番・main・販売は変更しない。

## 展示の範囲
tools/extinct-preview/ に独立した実動作レビュー候補を配置する。公開用ビルダー・SWの許可リストには含めず、現行200項目、77写真、保存8キーと分離。レビューURLはGitHub Pages等に配信されていない。ソースは公開リポジトリにあるが、未審査画像や購入用原本は置かない。

歴史時代の4種（ドードー、オオウミガラス、リョコウバト、フクロオオカミ）。それぞれの博物館解説・標本資料を2026-12-12に確認。年代は絶滅年の断定ではなく、9件の記録として種類を分けた。博物館資料における絶滅の説明とIUCN等の評価原典を区別し、正式評価欄はnullのまま。絶滅年の単純化はしない。復元画像・標本画像・数値測定・過去分布地図は今回未採用。

- ドードー：Oxford University Museum of Natural History の [The Oxford Dodo](https://oumnh.ox.ac.uk/learn-the-oxford-dodo) / [解説](https://oumnh.ox.ac.uk/oxford-dodo-0) / [Learning Zone](https://learningzone.oumnh.ox.ac.uk/dodo)。最後の目撃記録として広く採用される1662年と別ページの1681年の相違を明示。絶滅年を同一視しない。
- オオウミガラス：Natural History Museum の [When worlds collide](https://www.nhm.ac.uk/discover/worlds-collide-great-auk.html) / [Joseph Banks](https://www.nhm.ac.uk/discover/joseph-banks-scientist-explorer-and-botanist.html)。1844年の繁殖ペアの記録と1852年の後年の目撃記述を区別。後者の確度・正式評価の独立確認待ち。
- リョコウバト：Smithsonianの [Martha](https://naturalhistory.si.edu/research/vertebrate-zoology/birds/collections-overview/martha-last-passenger-pigeon)、[Spotlight](https://www.si.edu/spotlight/passenger-pigeon)、[Snapshot](https://www.si.edu/collections/snapshot/last-passenger-pigeon)。1900年の野生捕獲記録の一つと1914年の最後に知られる飼育個体を分ける。
- フクロオオカミ：National Museum of Australia の [Digital Classroom](https://digital-classroom.nma.gov.au/defining-moments/extinction-thylacine) と [Australian Museum](https://australian.museum/learn/australia-over-time/extinct-animals/the-thylacine/)。1936年死亡と1986年の公式扱いの記述を区別（評価原典の確認待ち）。古い個体名・性別を断定しない。

## 学習機能
紺と琥珀色の独立展示。種別カード、資料の種類と根拠、記録を時系列で並べる年表（実年代の線形縮尺ではない）、種フィルタ、4問の根拠クイズと解説。現生種保全への入口は既存アプリに戻す。学年別コースの正式統合・画像カードは次工程。写真や復元画のかわりに未審査素材を使わない。記録や答えはページ内のみ保持し、既存端末ストレージには一切書き込まない。

## 検証
Nodeの5テストで種IDの独立、根拠、年表9件、評価の混同拒否、未知ID、クイズ、保存不変、公開シェル除外を検査する。専用Chromium CIで4画面幅、年表フィルタ、種選択、クイズ再挑戦、無保存、画面キャプチャを検証する。テスト実装時点では合否未確認、実機未確認。

## 次の段階
Phase106b：IUCNなど評価原典と標本の正式資料を照合、復元画の科学・権利審査と制作台帳を作る。候補8種の残り（ニホンオオカミ、ステラーカイギュウ、ケナガマンモス、スミロドン）を追加調査。化石分類群・地域絶滅・野生絶滅・現代のEXのデータ区分を作り、未確認分類群は登録しない。原画はGPT Imagesの高精細制作を別工程とし、実物資料との比較・検証前には公開しない。
Phase107：評価区分、時代、広域過去分布、化石・標本の証拠、現生保全との連携。PWAの配信・記録保全を確認するまで公開アプリへ組み込まない。絶滅展示の有料商品の採否は実用性と権利を確認した後。動画は未制作、必要性を次段階で判断し、Muse台帳への登録・右下固定クレジット「🌱まなびたね/manabitane.jp」を守る。
