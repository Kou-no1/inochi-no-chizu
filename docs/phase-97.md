# Phase 97 — シャープゲンゴロウモドキの統合精密観察確認室

Phase96の図鑑CI・印刷CI合格。Phase94〜96の実ZIPをSHA-256、埋め込み審査報告、メンバー一覧、CRC、PNG実バイト・画素寸法・元画像と切り出しの画素一致、PDFハッシュで検査した。新規生成・旧欠落原画復元なし。

- 現行3部位の専用候補3点・元画素切り出し9点、旧頭部案1点・後縁比較用2点、計15ビュー。生成候補・修正待ち・比較用を区別。実物写真ではない。
- 単一HTML、画像の実PNGをbase64で保持。通信せず閲覧、部位切替、1〜4倍、比較用画素範囲表示、審査項目チェック、部位別メモ、ハッシュ付きJSON保存。外部資料リンクは利用者が選んだ場合のみ。メモは画面内、承認・採用・自動保存・外部送信はしない。
- 実HTMLでオフラインChromium検証（page.set_content）。15ビューのロード・埋め込みハッシュ、4倍の表示幅、キーボード、メモ保存・部位別消去、比較、320/390/768/1024/1440px幅・48px操作・横はみ出しなし、ネットワーク0・JSエラー0を確認。1440pxと390pxの表示を目視。実端末・直接file://起動・独立形態審査・権利審査は未確認。
- 実画像付きHTMLはチャット側のみ。公開リポジトリには素材を含まないテンプレートとビルダー、回帰テスト、実検証報告のみ。ビルダーにリポジトリ外出力制限を追加。CIとリポジトリ版ビルダーの再実行は未確認。main、本番、公開写真77項目、販売状態、旧原画台帳を維持。

実行: python tools/premium/build_phase97_room.py --phase94 /path/to/inochi_phase94_revision_materials.zip --phase95 /path/to/inochi_phase95_review_materials.zip --phase96 /path/to/inochi_phase96_review_materials.zip --out /private/review.html
