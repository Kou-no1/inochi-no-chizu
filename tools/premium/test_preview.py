import copy
import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
import build as b
import preview

class PreviewTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name)
        self.repo=Path(__file__).resolve().parents[2]
        self.entries=b.read_catalog(self.repo/"data.mjs")
        self.rows=[]
        for i,sid in enumerate(("okinawa-rail","coastal-violet")):
            e=next(x for x in self.entries if x["id"]==sid)
            master=self.root/f"{sid}.png"
            Image.new("RGB",(1536,1024),(180+i,200,210)).save(master)
            self.rows.append({"id":sid,"name":e["name"],"scientific":e["scientific"],"rank":e["rank"],"year":e["year"],"source":e["source"],"exhibit":"endemic","origin":"gpt-images","master":master.name,"sha256":b.sha(master),"nativePixels":[1536,1024],"upscaled":False,"description":"試験専用ダミー画像です。","habitat":"試験","protection":"資料を確認。","observations":[{"title":"部分図","text":"試験用","box":[900,100,500,350]}],"scienceReview":{"status":"pending"},"rightsReview":{"status":"pending"}})
        self.manifest=self.root/"manifest.json"
        self.manifest.write_text(json.dumps({"items":self.rows},ensure_ascii=False),encoding="utf-8")
        self.out=self.root/"preview.html"

    def tearDown(self):self.tmp.cleanup()

    def test_export_private_draft_and_exclusive_creation(self):
        result=preview.export(self.manifest,self.out)
        self.assertEqual(result["mode"],"draft-not-for-sale")
        self.assertEqual(result["items"],2)
        self.assertEqual(result["sha256"],b.sha(self.out))
        html=self.out.read_text(encoding="utf-8")
        self.assertEqual(html.count("data:image/png;base64,"),2)
        self.assertIn("監修前・制作見本・販売不可・外部配布不可",html)
        self.assertIn("connect-src 'none'",html)
        self.assertNotIn(str(self.root),html)
        self.assertNotIn("<script src",html)
        with self.assertRaises(FileExistsError):preview.export(self.manifest,self.out)
        with self.assertRaisesRegex(ValueError,"outside the public repository"):
            preview.export(self.manifest,self.repo/"unsafe-preview-test.html")
        with self.assertRaisesRegex(ValueError,"HTML file"):
            preview.export(self.manifest,self.root/"wrong.pdf")

    def test_modified_master_refused(self):
        Image.new("RGB",(1536,1024),(0,0,0)).save(self.root/self.rows[0]["master"])
        with self.assertRaisesRegex(ValueError,"master digest mismatch"):
            preview.export(self.manifest,self.out)
        self.assertFalse(self.out.exists())

    def test_html_injection_is_escaped(self):
        row=copy.deepcopy(self.rows[0])
        row["description"]="<script>alert(123)</script>"
        data=b.inspect({"items":[row]},self.root)[0]
        html=preview.document([data])
        self.assertIn("&lt;script&gt;alert(123)&lt;/script&gt;",html)
        self.assertNotIn("<script>alert(123)</script>",html)

    def test_real_browser_offline_mobile_and_desktop(self):
        preview.export(self.manifest,self.out)
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
            try:
                for width,height in ((390,844),(1280,900)):
                    context=browser.new_context(viewport={"width":width,"height":height},offline=True)
                    page=context.new_page()
                    errors=[];remote=[]
                    page.on("pageerror",lambda e:errors.append(str(e)))
                    page.on("request",lambda r:remote.append(r.url) if r.url.startswith(("http://","https://")) else None)
                    page.goto(self.out.as_uri(),wait_until="load")
                    page.wait_for_function("Array.from(document.images).every(i=>i.complete&&i.naturalWidth===1536)")
                    panel=page.locator(".specimen:visible")
                    self.assertEqual(panel.count(),1)
                    stage=panel.locator(".viewport")
                    image=panel.locator("img")
                    fit_width=image.evaluate("e=>e.getBoundingClientRect().width")
                    panel.get_by_role("button",name="4倍",exact=True).click()
                    self.assertGreater(image.evaluate("e=>e.getBoundingClientRect().width"),fit_width*3.9)
                    self.assertTrue(stage.evaluate("e=>e.scrollWidth>e.clientWidth"))
                    stage.focus()
                    stage.press("Home")
                    self.assertAlmostEqual(image.evaluate("e=>e.getBoundingClientRect().width"),fit_width,delta=1)
                    panel.get_by_role("button",name="部分図 試験用").click()
                    self.assertGreater(image.evaluate("e=>e.getBoundingClientRect().width"),fit_width)
                    page.locator("[data-specimen='1']").click()
                    self.assertEqual(page.locator(".specimen:visible h2").inner_text(),self.rows[1]["name"])
                    self.assertIn("1倍",page.locator(".specimen:visible .zoom-status").inner_text())
                    self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"),width+1)
                    self.assertEqual(errors,[])
                    self.assertEqual(remote,[])
                    context.close()
            finally:browser.close()

if __name__=="__main__":unittest.main()
