import copy
import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from PIL import Image
import master_audit as m
from build import blocked_master_digests

def encode(im):
    b=io.BytesIO();im.save(b,format="PNG");return b.getvalue()

class MasterAuditTest(unittest.TestCase):
    def fixture(self,root):
        im=Image.new("RGB",(80,60),(211,190,140))
        im.putpixel((10,10),(33,40,90))
        raw=encode(im);crop=encode(im.crop((5,5,25,25)))
        row={"id":"test-art","master":"masters/test-art.png","origin":"gpt-images","sha256":m.sha(raw),"nativePixels":[80,60],"upscaled":False,"scienceReview":{"status":"pending"},"rightsReview":{"status":"pending"},"observations":[{"box":[5,5,20,20]}]}
        manifest={"volume":"vol01","publicationReview":{"status":"pending"},"items":[row]}
        registry={"volume":"vol01","drafts":[{"id":"test-art","sha256":m.sha(raw),"bytes":len(raw),"nativePixels":[80,60],"status":"draft-created","scienceReview":"pending","rightsReview":"pending"},{"id":"missing","sha256":"0"*64}],"revisionTrials":[{"id":"rejected","variants":[{"sha256":"1"*64,"status":"revision-required"}]}]}
        members={"manifest.json":json.dumps(manifest),"quality-report.json":"{}","README.txt":"draft","masters/test-art.png":raw,"test-art-observation-1.png":crop}
        return registry,members,manifest
    def archive(self,root,members):
        path=root/"test.zip"
        with zipfile.ZipFile(path,"w") as z:
            for n,b in members.items():z.writestr(n,b)
        return path
    def test_read_only_and_missing(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);r,files,_=self.fixture(root);a=self.archive(root,files)
            before=a.read_bytes();report=m.audit(a,r)
            self.assertEqual(a.read_bytes(),before)
            self.assertEqual(report["verifiedMasters"],1);self.assertEqual(report["verifiedCrops"],1)
            self.assertEqual(report["missingPrivateMasters"],["missing"]);self.assertFalse(report["releaseAllowed"])
    def test_refuse_tampering_and_unregistered(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);r,files,manifest=self.fixture(root)
            for changed,error in [
              ({**files,"test-art-observation-1.png":encode(Image.new("RGB",(20,20),(0,0,0)))},"crop pixel mismatch"),
              ({**files,"masters/test-art.png":encode(Image.new("RGB",(80,60),(0,0,0)))},"master hash or size mismatch"),
              ({**files,"review-only/trial.png":b"not a master"},"unexpected or missing"),
              ({**files,"../outside.png":b"test"},"unsafe archive member")]:
                with self.assertRaisesRegex(ValueError,error):m.audit(self.archive(root,changed),r)
            a=self.archive(root,files)
            b=copy.deepcopy(r);b["drafts"][0]["id"]="other"
            with self.assertRaisesRegex(ValueError,"unregistered master"):m.audit(a,b)
            b=copy.deepcopy(r);b["revisionTrials"][0]["variants"][0]["sha256"]=b["drafts"][0]["sha256"]
            with self.assertRaisesRegex(ValueError,"blocked hash registered"):m.audit(a,b)
            b=copy.deepcopy(manifest);b["publicationReview"]["status"]="approved"
            with self.assertRaisesRegex(ValueError,"draft-only manifest"):m.audit(self.archive(root,{**files,"manifest.json":json.dumps(b)}),r)
    def test_fish_trials_are_blocked_in_shared_print_builder(self):
        report=json.loads((Path(__file__).with_name("phase43-revision-report.json")).read_text(encoding="utf-8"))
        self.assertEqual(len(report["variants"]),2)
        self.assertTrue({v["sha256"] for v in report["variants"]}<=blocked_master_digests())
if __name__=="__main__":unittest.main()
