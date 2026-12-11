import base64,copy,hashlib,io,json,re,tempfile,unittest,zipfile
from pathlib import Path
from PIL import Image
import fitz
from playwright.sync_api import sync_playwright,expect
from build_visual_observation import render

class VisualObservationTest(unittest.TestCase):
    def test_private_visual_print(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td)
            buf=io.BytesIO();Image.new("RGB",(1536,1024),(80,130,200)).save(buf,format="PNG");raw=buf.getvalue()
            entry=dict(id="test-eye",speciesId="a",title="目の拡大",file="test-eye.png",sha256=hashlib.sha256(raw).hexdigest(),nativePixels=[1536,1024],origin="gpt-images",upscaled=False,scienceReview="pending",rightsReview="pending",points={"eye":[500,300]},source="s",note="形態の独立審査前")
            missing=dict(entry,id="test-missing",file="test-missing.png",sha256="3"*64)
            first=dict(speciesId="a",name="試験種",masterSHA256="1"*64,parts=[dict(id="eye",label="目",observe="位置を探す",detail="形を確認",source="s")],sources=[dict(id="s",label="資料",url="https://example.org/reference")])
            spec=dict(schema=1,releaseAllowed=False,configs=[],dedicated=[entry,missing]);registry=dict(volume="vol01",drafts=[],revisionTrials=[])
            manifest=dict(schema=1,mode="draft-not-for-sale",releaseAllowed=False,items=[{k:entry[k] for k in ("file","sha256","nativePixels","origin","upscaled","scienceReview","rightsReview")}|{"bytes":len(raw)}])
            pack=root/"pack.zip"
            with zipfile.ZipFile(pack,"w") as z:
                z.writestr(entry["file"],raw);z.writestr("candidate-manifest.json",json.dumps(manifest))
            before=pack.read_bytes();out=root/"worksheet.html"
            report=render([pack],spec,first,registry,out)
            self.assertEqual(report["pages"],1);self.assertEqual(report["missingDedicated"],["test-missing.png"])
            self.assertGreaterEqual(report["items"][0]["conservativePpi"],300)
            self.assertFalse(report["releaseAllowed"]);self.assertEqual(report["printReview"],"pending")
            self.assertEqual(before,pack.read_bytes())
            text=out.read_text(encoding="utf-8")
            self.assertEqual(base64.b64decode(re.search(r'data:image/png;base64,([^"]+)',text).group(1)),raw)
            self.assertNotIn("test-missing",text)
            with self.assertRaisesRegex(ValueError,"new private output"):render([pack],spec,first,registry,out)
            bad=copy.deepcopy(spec);bad["dedicated"][0]["points"]["eye"]=[9999,0]
            with self.assertRaisesRegex(ValueError,"invalid observation point"):render([pack],bad,first,registry,root/"bad.html")
            self.assertFalse((root/"bad.html").exists())
            with sync_playwright() as pw:
                browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
                try:
                    p=browser.new_page(offline=True,viewport={"width":794,"height":1123})
                    requests=[];p.on("request",lambda req:requests.append(req.url) if req.url.startswith(("http:","https:")) else None)
                    p.goto(out.as_uri())
                    p.evaluate("document.fonts.ready")
                    expect(p.locator(".sheet")).to_have_count(1)
                    self.assertEqual(p.locator("img").evaluate("(e) => [e.naturalWidth,e.naturalHeight]"),[1536,1024])
                    p.emulate_media(media="print")
                    self.assertTrue(p.evaluate("() => {const m=document.querySelector('main'),f=document.querySelector('footer');return m.getBoundingClientRect().bottom < f.getBoundingClientRect().top && document.querySelector('.sheet').scrollWidth <= document.querySelector('.sheet').clientWidth+2}"))
                    self.assertEqual(requests,[])
                    pdf=root/"worksheet.pdf";p.pdf(path=str(pdf),print_background=True,prefer_css_page_size=True)
                    with fitz.open(pdf) as d:
                        self.assertEqual(len(d),1)
                        pg=d[0];self.assertAlmostEqual(pg.rect.width,210*72/25.4,delta=2)
                        self.assertAlmostEqual(pg.rect.height,297*72/25.4,delta=2)
                        self.assertGreater(len(pg.get_images()),0)
                        self.assertGreater(pg.get_pixmap(colorspace=fitz.csGRAY).width,500)
                finally:browser.close()
if __name__=="__main__":unittest.main()
