export const metrics = {
  "body": {
    "label": "体長",
    "description": "資料が体長として示した長さ。測り方は分類群によって異なる。"
  },
  "total": {
    "label": "全長",
    "description": "資料が全長として示した長さ。尾やくちばしなどを含むことがある。"
  },
  "headbody": {
    "label": "頭胴長",
    "description": "頭から胴の終わりまで。通常、尾は含まない。"
  },
  "span": {
    "label": "翼開長",
    "description": "左右の翼を広げたときの両端の距離。"
  },
  "wing": {
    "label": "翼長",
    "description": "片方の翼の測定値。翼を広げた幅とは異なる。"
  },
  "forearm": {
    "label": "前腕長",
    "description": "前腕の長さ。コウモリなどの形態を調べる測定値。"
  },
  "leaf": {
    "label": "葉の長さ",
    "description": "葉の長さ。植物全体の高さではない。"
  },
  "stalk": {
    "label": "花茎の高さ",
    "description": "花をつける茎の高さ。"
  },
  "height": {
    "label": "高さ",
    "description": "植物の高さ。"
  }
};
export const measurements = [
  {
    "key": "okinawa-rail-total",
    "id": "okinawa-rail",
    "metric": "total",
    "min": 30,
    "max": 30,
    "precision": "reported",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/yambarukuina.html",
    "checked": "2026-12-07"
  },
  {
    "key": "amami-rabbit-headbody",
    "id": "amami-rabbit",
    "metric": "headbody",
    "min": 41,
    "max": 51,
    "precision": "range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/amaminokurousagi.html",
    "checked": "2026-12-07"
  },
  {
    "key": "bonin-flying-fox-body",
    "id": "bonin-flying-fox",
    "metric": "body",
    "min": 20,
    "max": 25,
    "precision": "range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/ogasawaraokomori.html",
    "checked": "2026-12-07"
  },
  {
    "key": "bonin-flying-fox-span",
    "id": "bonin-flying-fox",
    "metric": "span",
    "min": 80,
    "max": 80,
    "precision": "approx",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/ogasawaraokomori.html",
    "checked": "2026-12-07"
  },
  {
    "key": "bonin-flying-fox-forearm",
    "id": "bonin-flying-fox",
    "metric": "forearm",
    "min": 13,
    "max": 15,
    "precision": "range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/ogasawaraokomori.html",
    "checked": "2026-12-07"
  },
  {
    "key": "miyako-bitterling-body",
    "id": "miyako-bitterling",
    "metric": "body",
    "min": 3,
    "max": 4,
    "precision": "range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/miyakotanago.html",
    "checked": "2026-12-07"
  },
  {
    "key": "abe-salamander-total-male",
    "id": "abe-salamander",
    "metric": "total",
    "min": 10.7,
    "max": 10.7,
    "precision": "approx",
    "note": "オスの記載値",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/abesanshouo.html",
    "checked": "2026-12-07"
  },
  {
    "key": "abe-salamander-total-female",
    "id": "abe-salamander",
    "metric": "total",
    "min": 9.6,
    "max": 9.6,
    "precision": "approx",
    "note": "メスの記載値",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/abesanshouo.html",
    "checked": "2026-12-07"
  },
  {
    "key": "okinawa-woodpecker-total",
    "id": "okinawa-woodpecker",
    "metric": "total",
    "min": 30,
    "max": 30,
    "precision": "reported",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/noguchigera.html",
    "checked": "2026-12-07"
  },
  {
    "key": "okinawa-woodpecker-wing",
    "id": "okinawa-woodpecker",
    "metric": "wing",
    "min": 15,
    "max": 17,
    "precision": "range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/noguchigera.html",
    "checked": "2026-12-07"
  },
  {
    "key": "ayu-modoki-total",
    "id": "ayu-modoki",
    "metric": "total",
    "min": 15,
    "max": 20,
    "precision": "range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/ayumodoki.html",
    "checked": "2026-12-07"
  },
  {
    "key": "bonin-tiger-beetle-body",
    "id": "bonin-tiger-beetle",
    "metric": "body",
    "min": 1,
    "max": 1.5,
    "precision": "range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/ogasawarahanmyo.html",
    "checked": "2026-12-07"
  },
  {
    "key": "bonin-dragonfly-body",
    "id": "bonin-dragonfly",
    "metric": "body",
    "min": 4.7,
    "max": 4.7,
    "precision": "approx",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/ogasawaratonbo.html",
    "checked": "2026-12-07"
  },
  {
    "key": "asahi-orchid-leaf",
    "id": "asahi-orchid",
    "metric": "leaf",
    "min": 30,
    "max": 60,
    "precision": "range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/asahiebine.html",
    "checked": "2026-12-07"
  },
  {
    "key": "asahi-orchid-stalk",
    "id": "asahi-orchid",
    "metric": "stalk",
    "min": 50,
    "max": 100,
    "precision": "range",
    "note": "花茎の高さ",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/asahiebine.html",
    "checked": "2026-12-07"
  },
  {
    "key": "bonin-melastome-height",
    "id": "bonin-melastome",
    "metric": "height",
    "min": 100,
    "max": 100,
    "precision": "approx",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/muninnobotan.html",
    "checked": "2026-12-07"
  },
  {
    "key": "iriomote-cat-headbody",
    "id": "iriomote-cat",
    "metric": "headbody",
    "min": 50,
    "max": 60,
    "precision": "range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/iriomoteyamaneko.html",
    "checked": "2026-12-07"
  },
  {
    "key": "japanese-ptarmigan-total",
    "id": "japanese-ptarmigan",
    "metric": "total",
    "min": 37,
    "max": 37,
    "precision": "reported",
    "note": "成熟個体",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/raicho.html",
    "checked": "2026-12-07"
  },
  {
    "key": "yasha-beetle-total",
    "id": "yasha-beetle",
    "metric": "total",
    "min": 1.5,
    "max": 1.6,
    "precision": "approx-range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/yashagengoro.html",
    "checked": "2026-12-07"
  },
  {
    "key": "amami-thrush-wing",
    "id": "amami-thrush",
    "metric": "wing",
    "min": 16.5,
    "max": 16.5,
    "precision": "approx",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/otoratsugumi.html",
    "checked": "2026-12-07"
  },
  {
    "key": "yambaru-long-arm-beetle-body",
    "id": "yambaru-long-arm-beetle",
    "metric": "body",
    "min": 5,
    "max": 6,
    "precision": "approx-range",
    "note": "",
    "source": "https://www.env.go.jp/nature/kisho/hogozoushoku/yambarutenagakogane.html",
    "checked": "2026-12-07"
  }
];
export const references = [
  {
    "id": "ruler-15",
    "name": "15cm定規",
    "cm": 15
  },
  {
    "id": "ruler-30",
    "name": "30cm定規",
    "cm": 30
  },
  {
    "id": "one-meter",
    "name": "1mのものさし",
    "cm": 100
  },
  {
    "id": "one-cm",
    "name": "1cmの長さ",
    "cm": 1
  },
  {
    "id": "a4",
    "name": "A4用紙の長い辺",
    "cm": 29.7
  },
  {
    "id": "height-140",
    "name": "身長140cmの例",
    "cm": 140
  }
];
