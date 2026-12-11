import base64,copy,hashlib,io,json,re,tempfile,unittest,zipfile
from pathlib import Path
from PIL import Image
import fitz
from playwright.sync_api import sync_playwright
from audit_detail_packs import expected_inventory,HERE
from build_visual_comparison import render,validate_plan,validate_guides
from build_visual_poster import build as build_poster
from visual_learning_pack import assemble,ARCHIVE
from learning_pack import verify_archive

class VisualComparisonTest(unittest.TestCase):
    def test_real_plan(self):
        load=lambda n:json.loads((HERE/n).read_text(encoding="utf-8"))
        spec=load("detail-collection-phase70.json");first=load("detail-atlas.json");registry=load("editorial-review.json")
        expected,species,_=expected_inventory(spec,first,registry)
        rows=validate_plan(load("visual-comparison-plan.json"),expected,species)
        self.assertEqual(len(rows),4)
        self.assertEqual(len(validate_guides(load("visual-comparison-teacher.json"),rows)),4)
    def test_private_comparison(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);entries=[];configs=[];raws={}
            for i,color in enumerate(((80,130,200),(180,130,90),(90,100,140))):
                sid="species-"+str(i);aid="art-"+str(i)
                buf=io.BytesIO();Image.new("RGB",(1536,1024),color).save(buf,format="PNG");raw=buf.getvalue()
                entry=dict(id=aid,speciesId=sid,title="目",file=aid+".png",sha256=hashlib.sha256(raw).hexdigest(),nativePixels=[1536,1024],origin="gpt-images",upscaled=False,scienceReview="pending",rightsReview="pending",points={"eye":[500,300]},source="s")
                cfg=dict(speciesId=sid,name="試験種"+str(i),masterSHA256=str(i+1)*64,parts=[dict(id="eye",label="目",observe="位置を探す",source="s")],sources=[dict(id="s",label="資料",url="https://example.org/reference")])
                entries.append(entry);configs.append(cfg);raws[entry["file"]]=raw
            spec=dict(schema=1,releaseAllowed=False,configs=configs[1:],dedicated=entries);registry=dict(volume="vol01",drafts=[],revisionTrials=[])
            def pair(i,j):
                return dict(id="pair-"+str(j),title="目の比較",question="どこに目が付く？",limit="実寸ではない。",items=[dict(artId="art-"+str(k),partId="eye") for k in (i,j)])
            plan=dict(schema=1,releaseAllowed=False,pairs=[pair(0,1),pair(0,2)])
            def pack_for(name,selected):
                pack=root/name;manifest=dict(schema=1,mode="draft-not-for-sale",releaseAllowed=False,items=[{k:e[k] for k in ("file","sha256","nativePixels","origin","upscaled","scienceReview","rightsReview")}|{"bytes":len(raws[e["file"]])} for e in selected])
                with zipfile.ZipFile(pack,"w") as z:
                    for e in selected:z.writestr(e["file"],raws[e["file"]])
                    z.writestr("candidate-manifest.json",json.dumps(manifest))
                return pack
            pack=pack_for("pack.zip",entries[:2]);before=pack.read_bytes();out=root/"compare.html"
            r=render([pack],spec,configs[0],registry,plan,out)
            self.assertEqual(r["pages"],1);self.assertEqual(r["missing"],[{"id":"pair-2","missing":["art-2.png"]}])
            self.assertFalse(r["releaseAllowed"]);self.assertEqual(r["printReview"],"pending")
            self.assertEqual(before,pack.read_bytes())
            text=out.read_text(encoding="utf-8")
            self.assertEqual([base64.b64decode(x) for x in re.findall(r'data:image/png;base64,([^"]+)',text)],[raws["art-0.png"],raws["art-1.png"]])
            self.assertNotIn("試験種2",text)
            guides=dict(schema=1,releaseAllowed=False,entries=[dict(id=row["id"],items=row["items"],common="共通の解答例",difference="相違点の解答例",reason="根拠の例",prompt="発問の例",extension="追加の探究") for row in plan["pairs"]])
            teacher=root/"teacher.html"
            tr=render([pack],spec,configs[0],registry,plan,teacher,teacher_guides=guides)
            self.assertEqual(tr["audience"],"teacher")
            self.assertEqual(r["ready"],tr["ready"])
            self.assertEqual(r["missing"],tr["missing"])
            tt=teacher.read_text(encoding="utf-8")
            self.assertEqual([base64.b64decode(x) for x in re.findall(r'data:image/png;base64,([^"]+)',tt)],[raws["art-0.png"],raws["art-1.png"]])
            self.assertIn("共通の解答例",tt)
            self.assertNotIn("共通の解答例",text)
            badguide=copy.deepcopy(guides);badguide["entries"][0]["items"].reverse()
            with self.assertRaisesRegex(ValueError,"guide pair mismatch"):
                render([pack],spec,configs[0],registry,plan,root/"badguide.html",teacher_guides=badguide)
            only=pack_for("one.zip",entries[:1]);none=root/"none.html"
            result=render([only],spec,configs[0],registry,plan,none)
            self.assertFalse(result["outputCreated"]);self.assertFalse(none.exists())
            po=root/"poster-proof"
            pr=build_poster([pack],spec,configs[0],registry,plan,po)
            self.assertEqual(pr["pages"],1)
            self.assertEqual(pr["pdfSizeMm"],[297,420])
            self.assertGreaterEqual(pr["actualPdfMinPpi"],299.9)
            self.assertEqual(pr["physicalPrintReview"],"pending")
            self.assertFalse(pr["releaseAllowed"])
            self.assertEqual(pr["missing"],r["missing"])
            self.assertEqual(len(pr["proofs"]),2)
            self.assertTrue(all((po/x["file"]).is_file() for x in pr["proofs"]))
            self.assertTrue((po/"poster-report.json").is_file())
            poster=(po/"poster.html").read_text(encoding="utf-8")
            self.assertEqual([base64.b64decode(x) for x in re.findall(r'data:image/png;base64,([^"]+)',poster)],[raws["art-0.png"],raws["art-1.png"]])
            self.assertNotIn("共通の解答例",poster)
            package=root/"visual-pack"
            # Observation worksheets also require a note/detail on the fixture.
            for cfg in configs:
                cfg["parts"][0]["detail"]="確認"
            vr=assemble([pack],spec,configs[0],registry,plan,guides,package)
            self.assertEqual(vr["pages"],5)
            self.assertEqual(vr["pageGroups"],{"observation":2,"comparison":1,"teacher":1,"poster":1})
            self.assertFalse(vr["inventoryComplete"]);self.assertFalse(vr["releaseAllowed"])
            self.assertEqual(vr["missingPairs"],r["missing"])
            manifest=json.loads((package/"pack-manifest.json").read_text(encoding="utf-8"))
            verify_archive(package/ARCHIVE,manifest)
            with zipfile.ZipFile(package/ARCHIVE) as z:
                self.assertIn("pdf/teacher.pdf",z.namelist())
                self.assertEqual(len([x for x in z.namelist() if x.startswith("proof/")]),10)
                self.assertFalse(any(x.endswith(".html") for x in z.namelist()))
                qa=json.loads(z.read("qa/review-report.json"))
                self.assertTrue(all(v=="pending" for v in qa["gates"].values()))
            with self.assertRaisesRegex(ValueError,"new private output"):
                assemble([pack],spec,configs[0],registry,plan,guides,package)
            self.assertEqual(before,pack.read_bytes())
            absent=root/"no-poster"
            nr=build_poster([only],spec,configs[0],registry,plan,absent)
            self.assertFalse(nr["outputCreated"]);self.assertFalse(absent.exists())
            with self.assertRaisesRegex(ValueError,"teacher and poster modes"):
                render([pack],spec,configs[0],registry,plan,root/"mixed.html",teacher_guides=guides,poster=True)
            bad=copy.deepcopy(plan);bad["pairs"][0]["items"][0]["partId"]="unknown"
            with self.assertRaisesRegex(ValueError,"requested observation part"):render([pack],spec,configs[0],registry,bad,root/"bad.html")
            with sync_playwright() as pw:
                b=pw.chromium.launch(headless=True,args=["--no-sandbox"])
                try:
                    p=b.new_page(offline=True,viewport={"width":794,"height":1123})
                    requests=[];p.on("request",lambda req:requests.append(req.url) if req.url.startswith(("http:","https:")) else None)
                    p.goto(out.as_uri());p.evaluate("document.fonts.ready")
                    p.emulate_media(media="print")
                    self.assertEqual(p.locator("img").count(),2)
                    self.assertTrue(p.evaluate("() => Array.from(document.images).every(i=>i.naturalWidth===1536 && i.naturalHeight===1024)"))
                    self.assertTrue(p.evaluate("() => document.querySelector('main').getBoundingClientRect().bottom < document.querySelector('footer').getBoundingClientRect().top"))
                    self.assertEqual(requests,[])
                    pdf=root/"compare.pdf";p.pdf(path=str(pdf),print_background=True,prefer_css_page_size=True)
                    with fitz.open(pdf) as d:
                        self.assertEqual(len(d),1)
                        self.assertAlmostEqual(d[0].rect.width,210*72/25.4,delta=2)
                        self.assertAlmostEqual(d[0].rect.height,297*72/25.4,delta=2)
                        self.assertGreaterEqual(len(d[0].get_images()),2)
                        self.assertGreater(d[0].get_pixmap(colorspace=fitz.csGRAY).width,500)
                    p.goto(teacher.as_uri());p.evaluate("document.fonts.ready")
                    self.assertEqual(p.locator(".teacher-sheet .point").count(),2)
                    self.assertTrue(p.evaluate("() => document.querySelector('main').getBoundingClientRect().bottom < document.querySelector('footer').getBoundingClientRect().top"))
                    self.assertEqual(requests,[])
                    tp=root/"teacher.pdf";p.pdf(path=str(tp),print_background=True,prefer_css_page_size=True)
                    with fitz.open(tp) as d:
                        self.assertEqual(len(d),1)
                        self.assertGreaterEqual(len(d[0].get_images()),2)
                        self.assertGreater(d[0].get_pixmap(colorspace=fitz.csGRAY).width,500)
                finally:b.close()

if __name__=="__main__":unittest.main()
