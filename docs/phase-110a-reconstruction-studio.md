# Phase110a — 高精細復元画図鑑の制作仕様・原画校正室

2026-12-12 JST。master v2.8.1 / S56。Phase109c PR #98 の Validate atlas 48968664864、独立展示CI 48968664926 は合格。専用3D CI 48968664983 の synthetic は合格、museum は公式GLB 6,045,060 bytes / SHA-256 一致後にブラウザのCSPによるwaitForFunctionのEvalErrorで停止。親ブランチ28c4d6aでlocator待機へ変更（CSPは緩和しない）。再検証は別途確認。独立試作のみ、本番・main・公開200項目/77写真、既存8保存キー、販売設定は変更しない。

## 制作仕様
8分類群の個別GPT Images向け制作指示と32形態チェックを reconstruction-plans.mjs に追加。既存分類群IDと制作ブリーフIDを保持。横3:2、目標2400×1600px以上、生成可能なネイティブ解像度を記録、拡大履歴は別記。対象1個体、全身、自然な姿勢、無地背景、細部が分かる照明。画像内に文字・縮尺・装飾・ロゴを生成しない。ラベル・出典・生成復元画表示は組版時に追加。原画はGPT Imagesで制作する想定、今回の実画像生成・取得・採用数は0。実物写真・標本画像の代わりではない。正確な姿の証明ではない。

- ドードー：Oxford の保存頭骨・皮膚・足、古い絵に見られる体格差。https://www.oumnh.ox.ac.uk/node/315156 、https://www.oumnh.ox.ac.uk/flight-dodo 、https://oumnh.ox.ac.uk/oxford-dodo-0
- オオウミガラス：既存NHMの海鳥資料と歴史資料。羽衣・季節・くちばし・足は個別の同定済み資料の独立確認が必要。
- リョコウバト：Smithsonian USNM 223979 / 関連番号236650、成体雌。https://www.si.edu/object/ectopistes-migratorius%3Anmnhvz_4264779 、https://naturalhistory.si.edu/visit/accessibility/audio-and-visual-description/from-these-lands-visual-description-tour 。個体マーサの保存標本と、生体の復元を区別。
- フクロオオカミ：Australian Museum https://australian.museum/learn/australia-over-time/extinct-animals/the-thylacine/ 。有袋類、頭部・耳・背の暗色縞・尾と四肢の資料。犬の骨格を代用しない。
- ニホンオオカミ：国立科学博物館 https://db.kahaku.go.jp/exh/col_z1_01/1759498 、https://db.kahaku.go.jp/exh/col_z1_01/1747004 。骨格・剥製・分類説を確認。比率・色は追加の個別照合が必要。
- ステラーカイギュウ：既存Smithsonian骨格・肋骨資料を根拠候補とする。頭部・前肢・尾・全身軟部は一次資料の追加照合待ち。現生海牛類の外形を代用しない。
- ケナガマンモス：NHM https://www.nhm.ac.uk/discover/were-all-mammoths-woolly.html と保存組織・牙資料。曲がる牙、肩から尾側へ下がる背、耳・尾、体毛。毛色・個体差を注記。
- スミロドン（ファタリス）：La Brea Tar Pits https://tarpits.org/stories/pick-your-summer-chill-or-fierce-sloth-or-saber-toothed 、既存化石資料。上犬歯・前肢、毛色と模様の不確実性。分類未確認の3D資料を根拠に採用しない。

上記は制作・校正の参考資料で、科学監修・画像再利用許諾を保証しない。資料ページの図版をそのまま再配布しない。

## 実装した制作レビュー
reconstruction-studio.html の制作専用ページ、8点一括Markdown・個別制作指示のダウンロード。各分類群の4項目（未確認/要修正/仮校正済み）。ローカル静止PNG/JPEG/WebPを20 MiB以下、最大8192px・24 Miピクセル、ヘッダー/デコード/実寸一致/SHA-256検証。アニメーション・不正形式は拒否。実際の画像枠164×110mmに切らず収めた際のPPIを算出し、300以上かつ横比率1.35〜1.65を寸法目安とする。実ネイティブ解像度や細部品質を保証しない。拡大・生成条件・不確実性・仮校正・出典をJSONへ書き出す。画像本体を配信せず、候補ごとにページ内メモリで保持。別画像に更新時は同じ候補の仮校正を初期化し、不正ファイルでの置換はしない。CSP、外部自動通信なし、既存学習データ・自動保存なし。

全チェック済みでもパケットの scienceReview / rightsReview は pending、publicationApproved / saleApproved は false、assetPath null。採用処理や販売機能ではない。次の独立審査に引き渡すための記録。

## QA
モデルテスト5件（8件・32項目、出典、PPI/比率、承認不可、画像ヘッダー、公開分離）。独立展示ブラウザCIに新規studio smoke（合成色見本PNG/JPEG/WebPを使うUIテスト。復元画とみなさない）、画像デコード、ハッシュ、校正、JSON実保存、誤ファイルの保持、候補切替、4画面幅、既存データ不変、外部通信なし。新CIの合否は別途記録。実原画・独立審査・実印刷・実機未確認。Phase110bは実原画の作成と校正後のA4図鑑組版・カラー/白黒の実PDF確認。Phase110cはnote商品設計と販売審査。Phase105印刷修正の統合、PWA問題、正式評価原典確認は公開ゲート。