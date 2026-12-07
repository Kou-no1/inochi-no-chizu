# v0.15.0 — 167項目・海の安全展示

本編90分類群、危険生物・食品安全77項目、合計167項目。追加26項目（固有13、安全13）。200項目まで33。既存IDと順序を保持。安全13項目は海の摂食リスク8、毒ヘビ4、作物の食品安全1。食品安全は条件付きのリスクとして説明し、調理や同定の手順は教えない。毒キノコは厚労省一覧の19項目を既に収録しているため今回は追加しない。3問の安全ミッションを追加。

環境省第5次RDB HTML個別ページで日本固有・分類・評価を確認。分布は県・地方まで。確認できないサイズや環境区分は無理に記録しない。保全欄は一般的な保護の考え方。2022年に分かれたイボイモリ2種を別種として扱う。

## 固有分類群
- オットンガエル（Babina subaspera・VU・2026）：https://ikilog.biodic.go.jp/rl_rdb/a/753.html
- ホルストガエル（Babina holsti・EN・2026）：https://ikilog.biodic.go.jp/rl_rdb/a/729.html
- ハナサキガエル（Odorrana narina・VU・2026）：https://ikilog.biodic.go.jp/rl_rdb/a/756.html
- オキナワイボイモリ（Echinotriton andersoni・EN・2026）：https://ikilog.biodic.go.jp/rl_rdb/a/728.html
- アマミイボイモリ（Echinotriton raffaellii・VU・2026）：https://ikilog.biodic.go.jp/rl_rdb/a/752.html
- オキナワシリケンイモリ（Cynops ensicauda popei・EN・2026）：https://ikilog.biodic.go.jp/rl_rdb/a/727.html
- カンムリワシ（Spilornis cheela perplexus・CR・2026）：https://ikilog.biodic.go.jp/rl_rdb/a/791.html
- オーストンオオアカゲラ（Dendrocopos leucotos owstoni・VU・2026）：https://ikilog.biodic.go.jp/rl_rdb/a/875.html
- ヤクシマソウ（Sciaphila yakushimensis・CR・2025）：https://ikilog.biodic.go.jp/rl_rdb/c/189.html
- ヤクシマタニイヌワラビ（Athyrium yakusimense・CR・2025）：https://ikilog.biodic.go.jp/rl_rdb/c/80.html
- ヤクシマハチジョウシダ（Pteris yakuinsularis・VU・2025）：https://ikilog.biodic.go.jp/rl_rdb/c/1129.html
- オニコナスビ（Lysimachia tashiroi・EN・2025）：https://ikilog.biodic.go.jp/rl_rdb/c/947.html
- ソラチコザクラ（Primula sorachiana・VU・2025）：https://ikilog.biodic.go.jp/rl_rdb/c/1593.html

## 安全展示
- フグのなかま：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/poison/animal_det_01.html
- バラフエダイ：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/poison/animal_det_02.html
- バラハタ：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/poison/animal_det_02.html
- イシガキダイ：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/poison/animal_det_02.html
- アオブダイ：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/poison/animal_det_03.html
- ハコフグ：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/poison/animal_det_03.html
- バラムツ：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/poison/animal_08.html
- アブラソコムツ：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/poison/animal_08.html
- ハブ：https://www.pref.okinawa.jp/kurashikankyo/petgaiju/1018721/1005049/1005054.html
- ヒメハブ：https://www.pref.okinawa.jp/kurashikankyo/petgaiju/1018721/1005049/1005054.html
- サキシマハブ：https://www.pref.okinawa.jp/kurashikankyo/petgaiju/1018721/1005049/1005054.html
- タイワンハブ：https://www.pref.okinawa.jp/kurashikankyo/petgaiju/1018721/1005049/1005054.html
- ジャガイモ（食中毒に注意）：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000082069.html

## 写真候補
- オオサンショウウオとして掲載された展示個体（交雑の有無は未確認）：https://commons.wikimedia.org/wiki/File:Andrias_japonicus_at_Aquarium.jpg / Motokoka / CC BY-SA 4.0
- フグのなかま：トラフグ（Takifugu rubripes）：https://commons.wikimedia.org/wiki/File:Takifugu_rubripes_Kaikyokan.jpg / Totti / CC BY-SA 4.0
- イシガキダイ（Oplegnathus punctatus）：https://commons.wikimedia.org/wiki/File:%E7%9F%B3%E5%9E%A3%E9%AF%9B_oplegnathus_punctatus.jpg / Ishuty / CC BY-SA 4.0
Commonsの個別作品ページを確認。作者・ライセンス・実バイト変換の検証成功後に採用する。展示個体の遺伝的な同定は未検証。詳細な野生希少種の撮影地点が記載された写真は採用しない。

## 制作待ち台帳
`node tools/catalog-status.mjs` は実際の全データと画像インデックス、許可リスト、精密画審査台帳を照合して未登録の全項目をJSONで出力。危険生物は実物写真のみ。固有種は写真優先、資料照合・独立した形態確認前にAI精密画を公開しない。既存の個別審査台帳は維持。今回新規生成画は未制作。スマホ実機、本番公開、独立した専門家による形態確認は未実施。
