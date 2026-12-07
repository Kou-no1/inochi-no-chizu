# v0.17.0 — 画像集中制作 第1弾

収録200項目（本編123・安全77）を維持。GPT Imagesで制作した環境イメージを6個の512×512 WebPに切り出してローカル化し、森林・湿地・河川・湖沼・高山・草地・低木林・海・海岸の従来の背景SVGを置き換える。生成画像は架空の環境イメージと常時表示し、希少種の実物写真・同定資料・実際の生息地として扱わない。生物の画像収録率には含めない。6件の合計は543178 bytes。個別SHA-256・サイズ・生成元は assets/stage-art-index.json、実ファイルは assets/stages/ に登録。初回PWA保存に含める。GPT Imagesの種別精密画は今回未生成。

## 追加写真候補
- リュウキュウヤマガメ（Geoemyda japonica） / [Protostega123](https://commons.wikimedia.org/wiki/File:Geoemyda_japonica.jpg) / CC BY-SA 4.0 / 飼育個体の参考写真
- ヤエヤマセマルハコガメ（Cuora flavomarginata evelynae） / [merec0](https://commons.wikimedia.org/wiki/File:Cuora_flavomarginata_evelynae_(Iriomote).jpg) / CC BY 2.0 / 野生個体の参考写真
- ヤエヤマイシガメ（Mauremys mutica kami） / [Photaro](https://commons.wikimedia.org/wiki/File:Mauremys_mutica_kami_Stuffed_specimen.jpg) / CC BY-SA 3.0 / 博物館の剥製標本の参考写真
- キタノメダカ（Oryzias sakaizumii） / [Brent Tibbats](https://commons.wikimedia.org/wiki/File:Oryzias_sakaizumii.jpg) / CC BY 3.0 / 飼育展示個体の参考写真（原画像640px）
- ナゴヤダルマガエル（Pelophylax porosus brevipodus、旧学名 Rana porosa brevipoda） / [Koolah](https://commons.wikimedia.org/wiki/File:Rana_porosa_brevipoda.jpg) / CC BY-SA 3.0 / 野生個体の参考写真（原画像640px）
- シャープゲンゴロウモドキ（Dytiscus sharpi） / [要塞騎士](https://commons.wikimedia.org/wiki/File:Dytiscus_sharpi_in_Kamogawa_Seaworld_2017-07-24_No.1.jpg) / CC BY-SA 4.0 / 飼育・繁殖展示個体の参考写真
- ハブ（Protobothrops flavoviridis） / [Motokoka](https://commons.wikimedia.org/wiki/File:Protobothrops_flavoviridis%2C_Sunshine_Aquarium.jpg) / CC BY-SA 4.0 / 飼育展示個体の参考写真
- ヒメハブ（Ovophis okinavensis） / [Syced](https://commons.wikimedia.org/wiki/File:Ovophis_Okinavensis_at_iZoo.jpg) / CC0 1.0 / 飼育展示個体の参考写真

実物の飼育展示・標本・地域概略のみの野生画像を優先。個別Commonsファイルページの作者・許諾を照合。エゾホトケドジョウの飼育写真は撮影者自身がピンぼけを明記しているため今回保留。希少な野生生物の詳細な撮影座標を含む作品は採用しない。候補は実バイト・作者・ライセンス・メタデータ除去・デコードの検証後のみ登録。専門家による同定、スマートフォン実機、本番公開は未実施。
