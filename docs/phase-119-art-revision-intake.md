# Phase119 — 原画修正版の分離保管・再審査引継ぎ

2026-12-13 JST。統合draft PR #104、Phase118の8b33df7d4eb40433bb24a68c80b5de50fe9bfde7は全6系統のCI成功（Validate atlas 49079740813、3D 49079740774、PWA 49079740773、Browser 49079740826、独立展示 49079740770、印刷ビルダー 49079740781）。

## 今回の制作状況
リョコウバトの単体成体雌の原画生成を試みたが、複数分類群を含む図鑑ポスターが出力されたため不採用。同じ出力を別分類群へ割り当てない。原画候補6/8、未制作2/8（リョコウバト・ニホンオオカミ）。大判原画目標達成0/8、小型配置325PPI 6/8のまま。

## 修正版の受け入れ
art-revision-intake.mjsを追加。正規のverifyOriginalPairs結果と旧校正記録のSHA-256を基に、分類群別修正依頼JSONを出力。修正理由・生成方法・元解像度・加工履歴・新原画SHA-256を必須にする。同一画像/既存他分類群の原画の再使用、異なる原画/校正記録への紐付け、PNG以外、承認フラグ変更を拒否。旧原画と旧校正記録をpreviousにコピー、新原画と新校正記録をcandidateへ出力。新たな形態チェックを全て未確認、科学/権利確認票を全てpendingとし、以前の審査・確認者を引き継がない。旧所見はrevision.jsonへ保持。原本・リポジトリ外の新規ディレクトリのみ出力、上書き不可。ヘッダーと指紋の検証であり、デコード・内容同定・科学/権利の承認ではない。
テスト2件とCIを追加（合成ヘッダーのみの技術検証）。新CI未確認。

```sh
node tools/extinct-preview/art-revision-intake.mjs --from /extracted-pack --templates /new-requests
node tools/extinct-preview/art-revision-intake.mjs --from /extracted-pack --request /filled.json --candidate /new.png --out /new-dir
```

## 実ファイル
チャット側でPhase118 ZIPのmanifest記載23ファイルを容量・SHA-256・CRC照合し、6原画の実デコード、校正JSONと独立確認票の指紋を確認。6件の未記入修正依頼、未制作2点の既存制作指示、修正事項・手順README・元パック指紋・台帳・manifestを含む新規ZIP（11ファイル）を生成。ZIP SHA-256 17bb059abfa067b8f09688627fc3c9ece6e9f5c20577cd3ceb93ce81f0470b86。ローカル生成はCLIの実行結果とは区別する。元原画/PDF・校正票を変更せず、新規原画・PDFなし。main・本番・既存データ・販売設定は変更しない。

## 未完了
残り2原画の制作、既存6原画の修正と独立審査、大判原画寸法、試し刷り・物理端末・公開URL・正式評価・公開販売承認。