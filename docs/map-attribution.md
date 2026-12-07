# 都道府県地図 v0.5.0

地図データ: [miruky/nihonmap](https://github.com/miruky/nihonmap/tree/bd83ce0ad86fe63fac4206b9852d3b28409423b6) の src/lib/data/prefectures.ts をJSON相当のES Moduleへ変換。MITライセンス（同梱のLICENSE-nihonmap.txt参照）。原典 Natural Earth 1:10m admin-1 states and provinces、パブリックドメイン（https://www.naturalearthdata.com/about/terms-of-use/）。簡略化された境界であり公式の境界・領土図ではない。島しょは地域ボタンも提供。

都道府県選択では個別出典により対応付けできたコードのみを扱う。小笠原→東京都、奄美→鹿児島県、沖縄→沖縄県は既存の広域分布データから行政区分を対応付ける。地方全体のデータを各県に割り振らない。収録0件は不在を意味しない。都道府県別確認は不完全であり、同じ地方を表示する導線を用意。希少種の巣・自生地・座標は記録しない。
