# Phase 98 — 複数種の精密観察確認室

Phase97の図鑑・印刷CI合格。リポジトリ外で4種10室25ビューの実HTMLを生成。原画11点（旧案含む）、元画素切り出し14点。新規生成なし。
- Phase97 HTMLの15画像、Phase92ウサギ原画・再切り出し3点、Phase78回収ZIP6点のハッシュ・画素寸法を検査。
- 種選択画像カード、部位切替、1〜4倍、旧案比較、種・部位別メモとJSON保存。修正待ち・未審査状態を保持。ライチョウ入口は足ではなく羽毛の候補を表示。
- 実HTMLのオフラインChromium検証: 25ビュー、拡大、比較、キーボード、メモ保存と個別消去、5幅320/390/768/1024/1440px、通信0・エラー0。直接file://と実機未確認。
- 共通UIは複数種に対応するが、入力ビルダーは今回の3入力ハッシュ・4種に固定。ウサギ頭部のarchiveSha256は元PNGのハッシュ。任意の別種追加・再審査は次工程。
- 公開／販売／児童配布不可。独立形態・権利審査未完。実画像はリポジトリ外。ローカル版を実生成、コミット後のCI・リポジトリ版での実原画再生成は未確認。main、本番、既存記録、公開写真77項目、販売状態は維持。

実行: python tools/premium/build_phase98_room.py --beetle /private/inochi_phase97_beetle_review_room.html --rabbit /private/rabbit-head-phase92-original.png --recovered /private/inochi_phase78_recovered_detail_candidates.zip --out /private/phase98-room.html
