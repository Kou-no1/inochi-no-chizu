# Phase109a — 化石・標本コレクション研究室

2026-12-12 JST。master v2.8.1 / S56。Phase108b（PR #95、760914f）の Validate atlas 48963587954、独立展示CI 48963587990 は成功。今回も独立展示 tools/extinct-preview/ のみ。main・本番・公開200項目/77写真・8保存キー・販売状態は変更しない。

## 学習機能
8分類群に対応する10資料カード。5種類の資料（保存組織、剥製・保存標本、実物骨格・骨、化石、複製）と分類群の組合せフィルター、個別出典、資料の限界、読んだ数の自己チェック（取消可）、4問の根拠ミッション、資料への絞り込み、個別展示へ移動。登録資料数を個体数・所有物・発掘数としない。読んだ状態・回答はページ内だけ。標本の採取、取引、記録の書込みなし。

## 今回確認した根拠
- ドードー：Oxford University Museum of Natural History https://www.oumnh.ox.ac.uk/flight-dodo 。保存された皮膚等と石こう複製を分ける。原標本の頭部は展示されていないとの説明。収蔵番号は今回未確認。
- オオウミガラス：Smithsonian Collections Search Center https://collections.si.edu/search/results.htm?fq=data_source%3A%22NMNH+-+Vertebrate+Zoology+-+Birds+Division%22&q=%22Grampus%22 。USNM 623455、部分骨格・上腕骨、1887年7月23日の収集記録。個別URLを取得できず検索結果の台帳記述を採用。生存日ではない。
- リョコウバト：Smithsonian https://www.si.edu/object/ectopistes-migratorius%3Anmnhvz_4264779 。マーサのUSNM 223979と剥製の関連番号236650を分け、個体を二重計数しない。
- フクロオオカミ：国立科学博物館 https://db.kahaku.go.jp/exh/col_z1_01/1747005 。剥製展示1点。1747005は展示ページIDであり収蔵番号ではない。
- ニホンオオカミ：同館 https://db.kahaku.go.jp/exh/col_z1_01/1759498 。実物骨格標本1点。展示ページIDと収蔵番号を区別。1905年の記録を当該標本の死亡年としない。
- ステラーカイギュウ：Smithsonian https://collections.si.edu/search/detail/edanmdm%3Anmnhvz_7274642 。USNM 218389、胸椎、1882年の収集記録。別番号の骨格資料と混同しない。
- ケナガマンモス：NHM Data Portal https://data.nhm.ac.uk/dataset/collection-specimens/resource/05ff2255-c38a-40c9-b657-4ccb55ab2feb/record/2723422 。PV M 10968 a、内部構造が見えるよう切断された牙断片。登録・更新日を標本の年代としない。
- スミロドン：Smithsonian https://www.si.edu/object/nmnhpaleobiology_3583034 （USNM V20750、更新世、頭骨・四肢・椎骨に関する要素、1949年の収集）。https://www.si.edu/object/saber-toothed-cat-saber-toothed-cat%3Anmnheducation_11015079 （EO400603、頭骨の教育用複製、画像再利用制限）。元標本と複製、収集年と地質年代、台帳CC0と画像利用条件を区別。

これらは台帳・博物館説明に基づく制作候補。画像は全件未選定、path・sha256 null、publish/sell false。個別画像の利用条件・独立科学レビューを経るまでは採用しない。今回の画像・3D実ファイルの取得なし。正式なIUCN評価や原標本の完全性を保証しない。

## 次の候補
Smithsonian 3D https://3d.si.edu/object/3d/19a0e367-a669-499b-b8c6-6809e5c4a249 はUSNM V8570の歯の3D資料でPublic Domain表示がある。ただし台帳に複数の学名が掲載されるため、ファイル単位の対象同定・スケール・利用条件・取得版・SHA-256・独立審査が必要。今回は10資料カードの登録には含めず、Phase109bで候補として確認する。実物画像や3Dモデルを生成画で代用しない。

## QA
新規モデルテスト7件：資料数・分類群・種別、番号型、採集日・年、画像利用制限、無効入力・未承認素材、ミッション、公開シェルと保存の分離。既存専用Chromium smokeに10カード、条件絞り込み、空結果、資料チェックの取消と保持、再挑戦、キーボード、320/390/768/1440px、48px操作、既存保存不変、キャプチャを追加。新CI、実機、独立審査は未確認。既存PWA更新問題・Phase105印刷修正の統合を公開ゲートとして維持。新規動画不要（資料索引の実装）。