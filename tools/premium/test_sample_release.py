import tempfile
import unittest
from pathlib import Path
import json
import fitz
from PIL import Image
import sample_release as sample

class SampleReleaseTest(unittest.TestCase):
    def test_material_and_layout(self):
        rows,codes=sample.material()
        self.assertEqual(set(rows),set(sample.IDS))
        html,ids=sample.render_document(rows,codes)
        self.assertEqual(ids,("IC01-01-A","IC01-C02","IC01-14-B"))
        self.assertEqual(html.count('<span class="draft">制作試作・販売不可</span>'),4)
        self.assertEqual(html.count("data:image/webp;base64,"),3)
        for r in rows.values():
            self.assertIn(r["media"]["author"],html)
            self.assertIn(r["media"]["licenseUrl"],html)
        self.assertIn("84ページ版とは別教材",html)
        self.assertNotIn("https://note.com",html)
        guide,guide_ids=sample.render_quick_guide(rows,codes)
        self.assertEqual(guide_ids,("IC01-01-A","IC01-C02"))
        self.assertEqual(guide.count('<span class="draft">制作試作・販売不可</span>'),2)
        self.assertEqual(guide.count("data:image/webp;base64,"),2)
        for term in ("準備 2分","観察 5分","交流 15分","見取りの観点","今日のゴール","公開URL・QRは未確認"):
            self.assertIn(term,guide)
        self.assertNotIn("https://note.com",guide)
    def test_real_sample_assets_and_video(self):
        with tempfile.TemporaryDirectory() as td:
            out=Path(td)/"draft"
            r=sample.build(out)
            self.assertEqual(r["samplePages"],4)
            self.assertEqual(r["quickGuidePages"],2)
            self.assertEqual(r["quickGuideWorksheetIds"],["IC01-01-A","IC01-C02"])
            self.assertEqual(len(r["quickGuideImages"]),2)
            self.assertTrue(all(i["ppi"]>=299 for i in r["quickGuideImages"]))
            with fitz.open(out/"free-sample-use-guide-review.pdf") as pdf:self.assertEqual(len(pdf),2)
            for i in (1,2):
                for kind in ("color","gray"):
                    with Image.open(out/f"guide-page-{i:02d}-{kind}.png") as im:im.verify()
            self.assertFalse(r["releaseAllowed"])
            self.assertFalse(r["artIncluded"])
            self.assertEqual(len(r["pdfImages"]),3)
            self.assertTrue(all(i["ppi"]>=299 for i in r["pdfImages"]))
            self.assertEqual(r["video"]["width"],720)
            self.assertAlmostEqual(r["video"]["durationSeconds"],12,delta=.25)
            for f in r["files"]:
                self.assertEqual(sample.sha(out/f["file"]),f["sha256"])
            with fitz.open(out/"free-sample-review.pdf") as pdf:self.assertEqual(len(pdf),4)
            for name,size in (("note-header.png",(1280,670)),("product-contents.png",(1080,1350)),("short-01.png",(720,1280)),("family-guide-promo.png",(1080,1350)),("classroom-guide-promo.png",(1080,1350))):
                with Image.open(out/name) as im:self.assertEqual(im.size,size)
            self.assertTrue((out/"sample-preview-review.mp4").stat().st_size>1000)
            self.assertEqual(len(json.loads((out/"photo-credits.json").read_text())),3)
            with self.assertRaisesRegex(ValueError,"private new output"):sample.build(out)
            with self.assertRaisesRegex(ValueError,"private new output"):sample.build(sample.ROOT/"unsafe-sample")
if __name__=="__main__":unittest.main()
