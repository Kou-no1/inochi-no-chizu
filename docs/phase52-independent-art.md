# 残り5種｜独立した画像生成用指示

**1種類ずつ新しいチャットで使う。** このページ全体を画像生成へ渡さない。各英語指定だけをコピーし、公的資料を確認する。生成結果は文字入り誌面や別種の図ではなく、単体原画のPNGを用意する。候補は独立審査前。誤った画像は登録しない。

## 1. bonin-tiger-beetle

Single adult Cicindela bonina, dorsal three-quarter view. Dark metallic green back, metallic green legs, six legs, large compound eyes and mandibles, long slender antennae; verify markings against the species reference, do not invent white spots. Isolated scientific watercolor on plain ivory paper, one specimen, no text.

照合点：背面の暗緑色／下面と肢の金緑色光沢／長い触角と大きな複眼／発達した大顎と6本の脚

- https://www.env.go.jp/nature/kisho/hogozoushoku/ogasawarahanmyo.html

ファイル名：`bonin-tiger-beetle.png`

## 2. bonin-dragonfly

Single adult Hemicordulia ogasawarensis, dorsal view, dull dark metallic green body, subtle yellow abdominal marks, four transparent wings fully within the image, dark wing veins and pterostigmata, six legs. Isolated scientific watercolor on plain ivory paper, no text.

照合点：全身の鈍い暗緑色金属光沢／腹部のわずかな黄色斑／4枚の無色透明な翅／黒い翅脈と縁紋

- https://www.env.go.jp/nature/kisho/hogozoushoku/ogasawaratonbo.html
- https://www.env.go.jp/nature/np/animal_prot/fauna/insc02_ogasawarensis.html

ファイル名：`bonin-dragonfly.png`

## 3. yaku-gecko

Single adult Gekko yakuensis in dorsal three-quarter view, grey-brown or green-brown with two rows of small dark spots, yellowish lip scales, adhesive toes and ringed tail. Full body on plain ivory paper, scientific watercolor, no text.

照合点：灰褐色または緑褐色の背面／背中の左右2列の点状暗色斑／黄色みを帯びる唇板／尾の大型鱗と環状溝／趾の付着器

- https://ikilog.biodic.go.jp/rl_rdb/a/957.html

ファイル名：`yaku-gecko.png`

## 4. miyako-bitterling

Single breeding male Tanakia tanago in lateral view, small compressed body, very short pair of barbels, incomplete lateral line confined to anterior scales, dark spindle-shaped dorsal fin marks, purple iridescence and red-black pelvic and anal fins. Plain ivory paper, scientific watercolor, no text.

照合点：小型で側扁した魚体／口の端の短い口ひげ一対／不完全な側線（前方のみ）／背びれ条間の紡錘形暗色斑／繁殖期雄の紫・朱赤・黒・白の婚姻色

- https://www.env.go.jp/nature/kisho/hogozoushoku/miyakotanago.html
- https://www.kahaku.go.jp/research/db/zoology/uodas_freshdb/area/cyprinnidae/acheilognathinae/tanakia/108.html
- https://www.pref.kanagawa.jp/docs/a4y/images/miyakotanago.html
- https://www.town.onjuku.chiba.jp/sub6/3/mtanago/chara.html

ファイル名：`miyako-bitterling.png`

## 5. sharp-diving-beetle

Single adult male Dytiscus sharpi, dorsal three-quarter view, elongate oval olive-black body with narrow yellow margins of pronotum and elytra, six legs and flattened swimming hindlegs, slender antennae. Verify subspecies differences. Isolated scientific watercolor on plain ivory paper, no text.

照合点：雄の長卵形の体／緑味を帯びた黒褐色の背面／前胸・上翅側縁の黄色い縁取り／扁平な遊泳用後脚／前脚・中脚の吸盤構造

- https://www.pref.kyoto.jp/kankyo/rdb/bio/db/ins0013.html

ファイル名：`sharp-diving-beetle.png`

## 取り込み
`python tools/premium/candidate_intake.py --input /private/inochi/incoming --config /private/inochi/intake.json --out /private/inochi/intake-review.zip`

`tools/premium/intake-template.json` のコピーを使用し、生成できた種のみ残す。目視確認・原寸の申告と2つの切り出し座標・タイトル・メモを入力。既定値は全て未確認でそのままでは拒否する。原画候補ZIPを検査し、独立審査後に別途登録する。既存制作ZIPに書き込まず、公開・販売しない。
