import copy
import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

from PIL import Image, ImageChops
import candidate_intake as c

class IntakeTest(unittest.TestCase):
    def setUp(self):
        self.registry=json.loads((c.HERE/"editorial-review.json").read_text(encoding="utf-8"))
    def fixture(self, root):
        sid=self.registry["next"][0]["id"]
        im=Image.new("RGB",(1536,1024),(241,233,207))
        im.putpixel((250,250),(10,30,80))
        path=root/(sid+".png")
        im.save(path)
        config={"schema":1,"items":[{"id":sid,"origin":"gpt-images","nativeOriginal":True,"visualCheck":{"singleSpecimen":True,"noTextOrPanels":True,"note":"合成テスト素材。実際の生物原画ではない。"},"observations":[{"title":"検査1","note":"合成素材の切り出し","box":[0,0,600,480]},{"title":"検査2","note":"合成素材の切り出し","box":[600,480,700,500]}]}]}
        return path, config
    def test_private_intake_preserves_exact_master_and_crops(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td)
            p,config=self.fixture(root); before=p.read_bytes(); registry=copy.deepcopy(self.registry)
            output=root/"intake.zip"; report=c.stage(root,config,registry,output)
            self.assertEqual(p.read_bytes(),before)
            self.assertEqual(registry,self.registry)
            self.assertFalse(report["releaseAllowed"])
            self.assertFalse(report["registered"])
            item=report["items"][0]
            self.assertEqual(item["status"],"intake-pending")
            self.assertEqual(item["scienceReview"],"pending")
            self.assertGreaterEqual(item["placementPpi"],300)
            with zipfile.ZipFile(output) as z:
                self.assertIsNone(z.testzip())
                self.assertEqual(z.read(item["original"]),before)
                self.assertEqual(json.loads(z.read("intake-report.json")),report)
                orig=c.decode_png(before)
                for ob in item["observations"]:
                    x,y,w,h=ob["box"]
                    self.assertIsNone(ImageChops.difference(c.decode_png(z.read(ob["path"])),orig.crop((x,y,x+w,y+h))).getbbox())
                    self.assertGreaterEqual(ob["placementPpi"],300)
            with self.assertRaisesRegex(ValueError,"new private output"):
                c.stage(root,config,registry,output)
    def test_rejections_leave_no_output(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td); p,config=self.fixture(root)
            output=root/"bad.zip"
            for field,value in [("singleSpecimen",False),("noTextOrPanels",False),("note","")]:
                x=copy.deepcopy(config);x["items"][0]["visualCheck"][field]=value
                with self.assertRaisesRegex(ValueError,"attestations"):c.stage(root,x,self.registry,output)
            for box,error in [([1500,0,600,480],"out-of-bounds"),([0,0,10,10],"below 300ppi")]:
                x=copy.deepcopy(config);x["items"][0]["observations"][0]["box"]=box
                with self.assertRaisesRegex(ValueError,error):c.stage(root,x,self.registry,output)
            x=copy.deepcopy(config);x["items"][0]["id"]=self.registry["drafts"][0]["id"]
            with self.assertRaisesRegex(ValueError,"already registered"):c.stage(root,x,self.registry,output)
            blocked=copy.deepcopy(self.registry)
            blocked["revisionTrials"].append({"variants":[{"sha256":c.sha(p.read_bytes()),"status":"revision-required"}]})
            with self.assertRaisesRegex(ValueError,"known rejected"):c.stage(root,config,blocked,output)
            Image.new("RGB",(100,100)).save(p)
            with self.assertRaisesRegex(ValueError,"whole-image placement"):c.stage(root,config,self.registry,output)
            self.assertFalse(output.exists())
    def test_phase52_exclusions(self):
        report=json.loads((c.HERE/"phase52-intake-record.json").read_text(encoding="utf-8"))
        allowed,excluded=c.registry_sets(self.registry)
        historical=set(report["remainingSpecies"])
        registered={r["id"] for r in self.registry["drafts"]}
        self.assertEqual(len(historical),5)
        self.assertTrue(set(allowed)<=historical)
        self.assertTrue(historical<=set(allowed)|registered)
        self.assertTrue({x["sha256"] for x in report["rejectedOutputs"]}<=excluded)
        self.assertEqual(report["verifiedMasters"],13)
        self.assertFalse(report["releaseAllowed"])

if __name__=="__main__":unittest.main()
