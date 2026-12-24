# Phase109c — 3D標本資料の参照と形状確認室

2026-12-12 JST。master v2.8.1 / S56。Phase109b PR #97（0e70ca5）の Validate atlas 48965364822 と独立展示ブラウザCI 48965364825 は合格。今回は tools/extinct-preview/ の独立制作レビューだけを追加。main、本番、公開200項目・77写真、既存保存8キー、販売設定は変更しない。

## 原資料と採用状態
- Smithsonian National Museum of Natural History、USNM V8570、Record ID nmnhpaleobiology_12307012。
- 公式3Dページ https://3d.si.edu/object/3d/19a0e367-a669-499b-b8c6-6809e5c4a249
- 収蔵台帳 https://www.si.edu/object/smilodon-fatalis-leidy%3Anmnhpaleobiology_12307012
- 2026-12-12に公開ページの説明・媒体のPublic Domain表示・低解像度GLBの提供を確認。台帳にはSmilodon fatalis、S. neogaeus、S. populator、Canis dirus、Bisonの複数の掲載学名がある。歯の対象を単一種と断定しない。尺度と個別ファイルの権利・科学審査は未完了。
- 取得候補 https://3d-api.si.edu/content/document/3d_package:19a0e367-a669-499b-b8c6-6809e5c4a249/resources/Smilodon_fatalis_-Leidy-150k-4096_std.glb
- 二次データセットのバイト列指紋を照合候補として固定（6,045,060 bytes、SHA-256 4b0c2cb8ca242ee0ff30500f7741d6fef516070c1351850b472b589965c83aec）。参照 https://huggingface.co/datasets/hugging-3d/smithsonian-open-access-3d/viewer/metadata/train?p=3 。これは当方が取得した実ファイルのハッシュではない。今回の実行環境からの取得はDNS・バイナリ取得制約のため失敗。実ファイル採用数0、verifiedSha256/assetPath null、publish/sell false。
- 公式ページへの明示リンクは使用できる。外部3Dをiframeで自動ロードしない。公式ページの画像やモデルを生成画像で代用しない。模型の色や寸法、分類、実物全身の復元を保証しない。

## 実装
1. 独立展示の3D標本資料入口。資料番号・出典・学名の不確実性・利用条件・確認状態を表示。公式ページと収蔵台帳に明示リンク。
2. 制作レビュー専用 scan-review.html。取得済みGLBを手動選択。容量、候補ハッシュ、GLB 2.0構造、埋込みバッファ、頂点数、必須拡張、外部URIなしを検証。候補と一致しないファイルは表示しない。ローカルのThree.js 0.180.0（GLTFLoader/OrbitControls、Draco/Meshoptのローカルデコーダ）を使う。ローカルで npm install --no-save --no-package-lock three@0.180.0 を行いリポジトリルートからHTTPサーバーで開く。未準備時は公式ページを案内。CSPを設け、外部自動取得と保存を防ぐ。
3. 形状の正規化と中立色材質、ドラッグ・タッチ・上下左右回転、拡大縮小、初期表示、表示解除、WebGL非対応時の案内。実寸計測・色の再現ではない。読み込み切替やページ離脱時にGPU資源を解放。ファイルはページメモリ内のみ。既存学習記録に書き込まない。
4. テスト用の四面体は技術検証のみ。博物館の標本とは扱わず通常ファイル選択でも拒否される。

## 検証
- Nodeの候補・GLB検証テスト4件。サイズ/ハッシュ、外部URI・異常構造・未対応形式拒否、公開シェル除外。
- 専用CI Phase109c 3D review proofs は synthetic と museum の2ジョブ。前者は合成四面体で実際のWebGL描画・回転・ズーム・リセット・解放・誤ファイル拒否を検査。後者は公式候補ファイルの取得、容量・SHA-256、実際のレビュー入力経由の表示を検査する。取得失敗や指紋不一致時は不合格。科学・権利の独立承認ではない。どちらも320/390/768/1440px・48px操作、外部自動通信なし、既存記録不変を確認する。元ファイルはCI一時領域で使用し、成果物へ含めない。
- 新CI、実機、科学審査、実モデルの表示、公開承認は未確認。先に技術試験を確認し、失敗があれば原因を記録する。

## 次の段階
Phase110a: 高精細復元画の制作候補を個別に科学資料と結びつけ、8分類群の制作ブリーフを更新。独立審査と画像版/ハッシュ/権利を紐付け、採用前に形態を確認する。今回の3D候補を同定・尺度・科学/権利のレビューなしに図鑑の根拠画像へ採用しない。Phase110b: 印刷校正と商品候補。本番前にはPhase105印刷修正の統合、PWA更新不具合・正式評価原典・実機・科学/権利審査も必要。今回は動画制作なし。