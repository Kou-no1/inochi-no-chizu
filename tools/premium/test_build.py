import copy, json, tempfile, unittest
from pathlib import Path
from PIL import Image
import build as b

class BuilderTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name)
        self.master=self.root/"fixture.png"
        Image.new("RGB",(1536,1024),(225,210,180)).save(self.master)
        self.row={"id":"fixture","name":"試験用","scientific":"Test fixture","rank":"VU｜絶滅危惧Ⅱ類","year":2025,"exhibit":"endemic","origin":"gpt-images","master":"fixture.png","sha256":b.sha(self.master),"nativePixels":[1536,1024],"upscaled":False,"source":"https://example.com/source","description":"動作確認専用のダミー。実在の生き物の図ではありません。","habitat":"試験用","protection":"確認用。","scienceReview":{"status":"pending"},"rightsReview":{"status":"pending"}}
        self.manifest={"items":[self.row],"publicationReview":{"status":"pending"}}
    def tearDown(self): self.tmp.cleanup()
    def test_native_resolution_and_draft(self):
        r=b.inspect(self.manifest,self.root)[0]
        self.assertEqual(r["width"],1536)
        self.assertGreater(r["placements"]["atlas"][2],300)
        self.assertLess(r["placements"]["poster"][2],300)
        self.assertEqual(len(r["blockers"]),3)
        for fmt in b.FORMATS:
            h,pages=b.doc(fmt,[r],True)
            self.assertIn("制作試作・販売不可",h)
            self.assertIn("実物写真ではありません",h)
            self.assertGreater(pages,0)
    def test_sale_blocked(self):
        with self.assertRaisesRegex(ValueError,"20 approved"):
            b.inspect(self.manifest,self.root,True,[])
    def test_hash_and_native_size_and_duplicate_rejected(self):
        for key,value in (("sha256","bad"),("nativePixels",[3072,2048]),("upscaled",True),("exhibit","danger")):
            m=copy.deepcopy(self.manifest);m["items"][0][key]=value
            with self.assertRaises(ValueError):b.inspect(m,self.root)
        m=copy.deepcopy(self.manifest);m["items"].append({**self.row,"id":"other"})
        with self.assertRaisesRegex(ValueError,"duplicate master"):b.inspect(m,self.root)
    def test_observation_crop_and_native_ppi(self):
        self.row['observations']=[{'title':'部分図','text':'元画像の一部を使う。','box':[100,100,600,400]}]
        r=b.inspect(self.manifest,self.root)[0]
        self.assertGreater(r['observationPpis'][0],300)
        h,_=b.doc('atlas',[r],True)
        self.assertIn('観察のポイント',h)
        self.assertIn('原画の一部を切り出した部分図',h)
        self.row['observations'][0]['box']=[10,10,100,100]
        self.assertIn('観察部分図の解像度不足',b.inspect(self.manifest,self.root)[0]['blockers'])
        self.row['observations'][0]['box']=[1400,900,600,400]
        with self.assertRaisesRegex(ValueError,'outside native master'):
            b.inspect(self.manifest,self.root)
    def test_separate_card_copy(self):
        self.row['cardDescription']='短いカード専用解説。'
        r=b.inspect(self.manifest,self.root)[0]
        h,_=b.doc('cards',[r],True)
        self.assertIn(self.row['cardDescription'],h)
        self.assertNotIn(self.row['description'],h)
        self.row['cardDescription']='長'*81
        with self.assertRaisesRegex(ValueError,'card description'):
            b.inspect(self.manifest,self.root)
    def test_real_draft_pdf_output(self):
        path=self.root/"manifest.json";path.write_text(json.dumps(self.manifest,ensure_ascii=False),encoding="utf-8")
        out=self.root/"result"
        # This fixture lives outside the repo. Use the checked catalog entry for integration.
        actual=b.read_catalog(Path(__file__).resolve().parents[2]/"data.mjs")
        entry=next(e for e in actual if e["id"]=="coastal-violet")
        self.row.update(id=entry["id"],name=entry["name"],scientific=entry["scientific"],year=entry["year"],rank=entry["rank"]+"｜絶滅危惧Ⅱ類",source=entry["source"])
        path.write_text(json.dumps(self.manifest,ensure_ascii=False),encoding="utf-8")
        r=b.build(path,out,catalog_path=Path(__file__).resolve().parents[2]/"data.mjs")
        self.assertEqual(r["mode"],"draft-not-for-sale")
        self.assertEqual(len(r["files"]),3)
        self.assertEqual({x["file"]:x["pages"] for x in r["files"]},{"atlas.pdf":2,"poster.pdf":1,"cards.pdf":1})
        self.assertTrue(all(x["bytes"]<b.LIMIT for x in r["files"]))
        self.assertTrue((out/"quality-report.json").is_file())
        with self.assertRaises(ValueError):b.build(path,out)
if __name__=="__main__":unittest.main()
