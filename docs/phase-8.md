# v0.8.0 オフライン保存の最適化

従来46項目の画像: 一覧用3,570,066 bytes、拡大用13,353,740 bytes、合計16,923,806 bytes。初回インストールは一覧用のみ。拡大用は表示時に保存し、固有種・危険生物・全図鑑の3単位で任意保存。進捗・成功数・失敗を実キャッシュで確認する。拡大画像のみの解除で学習記録・一覧画像は維持。オフラインで拡大用がなければ一覧用にフォールバック。アップデートに伴う旧キャッシュの削除、ブラウザーの容量管理による消失の可能性を明示。上限は一覧用12MiB、拡大用64MiB。実機確認・専門家レビューは別途必要。

## 追加写真候補
- トリカブト属の参考（オクトリカブト） — [KENPEI](https://commons.wikimedia.org/wiki/File:Aconitum_japonicum2.jpg) / CC BY 3.0
- クワズイモ（Alocasia odora）の葉 — [Forest & Kim Starr](https://commons.wikimedia.org/wiki/File:Starr_080117-1770_Alocasia_odora.jpg) / CC BY 3.0
- スノーフレーク（Leucojum aestivum） — [Meneerke bloem](https://commons.wikimedia.org/wiki/File:Leucojum_aestivum_flowers.jpg) / CC BY-SA 3.0
- ヨウシュヤマゴボウ（Phytolacca americana）の花・若い果実 — [John Tann from Sydney, Australia](https://commons.wikimedia.org/wiki/File:Phytolacca_americana_flowers_and_fruit_(15609607683).jpg) / CC BY 2.0
- ハイイロゴケグモ（Latrodectus geometricus） — [LFrImagery](https://commons.wikimedia.org/wiki/File:Latrodectus_geometricus.jpg) / CC BY-SA 3.0
- キダチチョウセンアサガオ属（Brugmansia suaveolens） — [Saga70](https://commons.wikimedia.org/wiki/File:Brugmansia_suaveolens_1.jpg) / CC BY-SA 4.0

候補の個別Commonsファイルページを確認した。実際の登録はインポート処理の作者・ライセンス・画像検証成功を条件とする。ヨウシュヤマゴボウは別ファイルに種誤同定の注記があったため使用せず、John Tannの作品を選択。画像から食用・安全性を判断しない。AI画の新規生成・登録は未実施。
