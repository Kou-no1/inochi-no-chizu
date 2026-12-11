# Phase 78 — 私的専用原画6点の原本復元

2026-12-11。Phase77の図鑑・印刷CI成功確認。Phase71の実原画確認HTMLを過去の保存ファイルから取得し、記録済みSHA-256と24,240,996 bytesが一致した。

- HTMLのdata:image/png;base64を実行せず抽出。Phase70の登録済み10原画のSHA-256・ネイティブ寸法・審査前メタデータに照合。アマミノクロウサギ2点、ライチョウ3点、オオサンショウウオ1点の6/6点が1536×1024、元PNGのハッシュ一致・デコード合格。拡大・再生成・再圧縮なし。
- 復元したPNGをcandidate-manifest.jsonと新しい私的ZIPにまとめ、CRCと全原画のバイト一致を再検査。旧ZIPそのものの復元ではない。ZIP名・ハッシュはphase78-recovery-report.jsonを参照。実ファイルは公開GitHubに置かない。
- 原画は6/10点を再取得。シャープゲンゴロウモドキの3点、アマミノクロウサギの頭部1点、全身原画ZIPは未取得。追加原画生成なし。既存比較4テーマのうち3テーマに必要な原画がそろったので、観察6・比較3・教師3・A3比較3＝15ページの部分パックを生成できる見込み。実教材の生成は未実施。
- 検査付き復元ツールと合成fixtureの回帰テストを追加。実際の復元は同等コードと台帳抜粋でローカル実行済み。CI、リポジトリの全体パック生成、科学・権利・印刷・販売審査は未確認。main、本番、学習データ、販売状態は維持。

例（既存のHTMLと新しいリポジトリ外の出力を使用）:
`python tools/premium/recover_detail_preview.py --preview /private/inochi/inochi_phase70_original_review.html --spec tools/premium/detail-collection-phase70.json --record tools/premium/phase71-actual-review-report.json --out /private/inochi/inochi_phase78_recovered_detail_candidates.zip`
