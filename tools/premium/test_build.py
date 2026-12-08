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
    def test_revision_only_artwork_and_editorial_gate(self):
        flagged=copy.deepcopy(self.manifest)
        flagged["items"][0]["revisionRequired"]=True
        with self.assertRaisesRegex(ValueError,"revision-only artwork"):
            b.inspect(flagged,self.root)
        registry=Path(__file__).with_name("editorial-review.json")
        known=b.blocked_master_digests(registry)
        self.assertTrue(known)
        bad=copy.deepcopy(self.manifest)
        bad["items"][0]["sha256"]=next(iter(known))
        with self.assertRaisesRegex(ValueError,"revision-only artwork"):
            b.inspect(bad,self.root)
        plan=Path(__file__).resolve().parents[2]/"premium-data.mjs"
        self.assertEqual(len(b.read_plan(plan)),20)
        with self.assertRaisesRegex(ValueError,"editorial revision required"):
            b.read_plan(plan,release=True)
        content=json.loads(plan.read_text(encoding="utf-8").strip()[len("export const premiumVolume = "):-1])
        for row in content["items"]:
            if row["status"]=="revision-required": row["status"]="draft-created"
        clean=self.root/"plan.mjs"
        clean.write_text("export const premiumVolume = "+json.dumps(content)+";\n",encoding="utf-8")
        self.assertEqual(b.read_plan(clean,release=True),b.read_plan(plan))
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
    def test_full_page_observation_layout_and_quality(self):
        self.row['observations']=[
            {'title':'羽','text':'羽の模様を資料と比べる。','feature':'feather','box':[0,0,900,600]},
            {'title':'目','text':'目の色に注目する。','feature':'eye','box':[400,0,900,600]},
            {'title':'脚','text':'脚の形を確認する。','feature':'foot','box':[100,400,900,600]},
            {'title':'嘴','text':'嘴の形を資料と比べる。','feature':'beak','box':[600,400,900,600]}]
        r=b.inspect(self.manifest,self.root)[0]
        self.assertEqual(r['observationLayout'],'full-page')
        self.assertTrue(all(ppi>=300 for ppi in r['observationPpis']))
        h,pages=b.doc('atlas',[r],True)
        self.assertEqual(pages,3)
        self.assertEqual(h.count('class="obs-page-card"'),4)
        self.assertIn('原画から切り出したネイティブ画素',h)
        self.row['observations'][0]['box']=[0,0,500,300]
        r=b.inspect(self.manifest,self.root)[0]
        self.assertIn('観察部分図の解像度不足',r['blockers'])
        self.row['observations'][0]['box']=self.row['observations'][1]['box']
        with self.assertRaisesRegex(ValueError,'duplicate observation'):b.inspect(self.manifest,self.root)
        self.row['observations'][0]['box']=[0,0,900,600]
        self.row['observationLayout']='inline'
        with self.assertRaisesRegex(ValueError,'inline supports'):b.inspect(self.manifest,self.root)
        self.row['observationLayout']='full-page'
        self.row['observations'][0]['feature']='unknown'
        with self.assertRaisesRegex(ValueError,'invalid observation feature'):b.inspect(self.manifest,self.root)
        self.row['observations']=[]
        with self.assertRaisesRegex(ValueError,'requires observation'):b.inspect(self.manifest,self.root)
    def test_explicit_full_page_with_two_crops(self):
        self.row['observationLayout']='full-page'
        self.row['observations']=[{'title':'目','text':'資料で確認。','box':[0,0,900,600]},{'title':'毛','text':'資料で確認。','box':[400,0,900,600]}]
        r=b.inspect(self.manifest,self.root)[0]
        self.assertEqual(b.doc('atlas',[r],True)[1],3)
        self.assertEqual(b.doc('poster',[r],True)[1],1)
        self.assertEqual(b.doc('cards',[r],True)[1],1)
    def test_study_poster_preserves_native_pixels_and_blocks_low_ppi(self):
        self.row['posterLayout']='study'
        with self.assertRaisesRegex(ValueError,'study poster requires'): b.inspect(self.manifest,self.root)
        self.row['observations']=[{'title':'目','text':'資料で確認する。','box':[100,100,650,450]}]
        r=b.inspect(self.manifest,self.root)[0]
        self.assertEqual(r['posterLayout'],'study')
        self.assertGreater(r['placements']['poster'][2],300)
        self.assertGreater(r['posterObservationPpis'][0],300)
        self.assertEqual(len(r['blockers']),2)
        h,pages=b.doc('poster',[r],True)
        self.assertEqual(pages,1)
        self.assertIn('A3 / STUDY POSTER',h)
        self.assertIn('最大126mm',h)
        self.row['observations'][0]['box']=[100,100,100,100]
        self.assertIn('A3観察ポスターの部分図解像度不足',b.inspect(self.manifest,self.root)[0]['blockers'])
        self.row['posterLayout']='unsupported'
        with self.assertRaisesRegex(ValueError,'invalid poster layout'): b.inspect(self.manifest,self.root)
    def test_release_must_match_exact_editorial_plan(self):
        rows=[{**self.row,'id':'item-'+str(i)} for i in range(20)]
        manifest={'items':rows}
        with self.assertRaisesRegex(ValueError,'exact Vol.01 editorial plan'):
            b.inspect(manifest,self.root,True,[])
        plan=[r['id'] for r in rows][::-1]
        with self.assertRaisesRegex(ValueError,'exact Vol.01 editorial plan'):
            b.inspect(manifest,self.root,True,[],plan)
        real=b.read_plan(Path(__file__).resolve().parents[2]/"premium-data.mjs")
        self.assertEqual(len(real),20)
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
        self.row['observations']=[{'title':'部分図'+str(i+1),'text':'試験用の部分図。','box':[i*100,0,900,600]} for i in range(4)]
        path.write_text(json.dumps(self.manifest,ensure_ascii=False),encoding="utf-8")
        r=b.build(path,out,catalog_path=Path(__file__).resolve().parents[2]/"data.mjs")
        self.assertEqual(r["mode"],"draft-not-for-sale")
        self.assertEqual(len(r["files"]),3)
        self.assertEqual({x["file"]:x["pages"] for x in r["files"]},{"atlas.pdf":3,"poster.pdf":1,"cards.pdf":1})
        self.assertTrue(all(x["bytes"]<b.LIMIT for x in r["files"]))
        self.assertTrue((out/"quality-report.json").is_file())
        self.assertEqual(r["checks"][0]["observationLayout"],"full-page")
        self.assertEqual(r["checks"][0]["observationCount"],4)
        self.assertEqual(len(r["checks"][0]["observationPpis"]),4)
        self.assertEqual(r["checks"][0]["posterLayout"],"large")
        self.row["posterLayout"]="study"
        path.write_text(json.dumps(self.manifest,ensure_ascii=False),encoding="utf-8")
        result=b.build(path,self.root/"study-result",catalog_path=Path(__file__).resolve().parents[2]/"data.mjs")
        poster=next(f for f in result["files"] if f["file"]=="poster.pdf")
        self.assertEqual(poster["pages"],1)
        self.assertGreaterEqual(poster["minEffectivePpi"],300)
        self.assertEqual(result["checks"][0]["posterLayout"],"study")
        self.assertEqual(len(result["checks"][0]["posterObservationPpis"]),4)
        with self.assertRaises(ValueError):b.build(path,out)
if __name__=="__main__":unittest.main()
