# Phase 70 — オオサンショウウオ頭部・専用原画候補

2026-12-10。Phase69の図鑑・印刷CI合格を確認。指定外画像の過去試作は拒否台帳のまま維持し、再生成したオオサンショウウオの頭部の独立原画候補を1点登録。1536×1024 PNG、3035711 bytes、SHA-256 39f737f80e1ab2f4a56a254fd301bbae65329d4646d1e7f89d81d55e1edb6e5f。126×84mm配置で309ppi（計算値）。口と目の観察座標を設定。頭部の扁平さ、目の相対寸法、口の輪郭、皮膚の隆起・斑紋、前肢の描写を専門資料と照合する必要がある。生成画で種・交雑個体を同定しない。

旧Phase68制作ZIPを読取専用で引継ぎ、5点の原PNGに新規1点を追加。全6点についてPNGデコード、寸法、マニフェストのバイト数、SHA-256、ZIP CRC、原本バイト一致をローカルで検証した。旧4点の専用原画と全体原画ZIPは未取得。全14種の完全版再生成と実原画UI、科学・権利・印刷・出版審査は未完。

14種、全体14、原寸切り出し42、専用原画候補10（計66ビュー候補）、部位58、ミッション28、クイズ42、比較8、探究8。既定ビルダー・監査・審査確認室・合成fixtureテストを最新設定へ更新。main・本番・既存データ・販売設定変更なし。

監査: python tools/premium/audit_detail_packs.py --pack /private/inochi/inochi_phase70_private_detail_candidates.zip
審査室: python tools/premium/build_detail_review.py --pack /private/inochi/inochi_phase70_private_detail_candidates.zip --out /private/inochi/detail-review70.html
