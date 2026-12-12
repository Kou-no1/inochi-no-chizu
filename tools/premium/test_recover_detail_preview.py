import base64,copy,io,json,tempfile,unittest,zipfile
from pathlib import Path
from PIL import Image
from recover_detail_preview import recover,sha
from audit_detail_packs import audit

class RecoveryTest(unittest.TestCase):
    def test_recovery_and_audit(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);buf=io.BytesIO()
            Image.new("RGB",(1536,1024),(90,120,150)).save(buf,format="PNG");png=buf.getvalue()
            entry=dict(id="sample",speciesId="a",file="sample.png",sha256=sha(png),nativePixels=[1536,1024],origin="gpt-images",upscaled=False,scienceReview="pending",rightsReview="pending")
            missing=dict(entry,id="missing",file="missing.png",sha256="3"*64)
            spec=dict(schema=1,releaseAllowed=False,configs=[],dedicated=[entry,missing])
            first=dict(speciesId="a",masterSHA256="1"*64)
            registry=dict(volume="vol01",drafts=[],revisionTrials=[])
            html=root/"preview.html";html.write_text('<img src="data:image/png;base64,'+base64.b64encode(png).decode()+'">',encoding="utf-8")
            raw=html.read_bytes();record=dict(schema=1,mode="draft-not-for-sale",releaseAllowed=False,preview=dict(bytes=len(raw),sha256=sha(raw)),verifiedOriginals=1,registeredDedicated=2,missingDedicated=["missing.png"])
            target=root/"recovered.zip";report=recover(html,spec,record,target)
            self.assertEqual(report["recoveredDedicated"],1)
            self.assertEqual(report["missingDedicated"],["missing.png"])
            self.assertFalse(report["releaseAllowed"])
            self.assertEqual(html.read_bytes(),raw)
            with zipfile.ZipFile(target) as z:
                self.assertEqual(z.read("sample.png"),png)
                self.assertIsNone(z.testzip())
            checked=audit([target],spec,first,registry)
            self.assertEqual(checked["verifiedDedicated"],1)
            self.assertEqual(checked["missingDedicated"],["missing.png"])
            with self.assertRaisesRegex(ValueError,"new private output"):
                recover(html,spec,record,target)
            bad=copy.deepcopy(record);bad["preview"]["sha256"]="4"*64
            with self.assertRaisesRegex(ValueError,"preview hash or size mismatch"):
                recover(html,spec,bad,root/"bad.zip")
            bad=copy.deepcopy(record);bad["missingDedicated"]=[]
            with self.assertRaisesRegex(ValueError,"preview inventory mismatch"):
                recover(html,spec,bad,root/"wrong.zip")
            badspec=copy.deepcopy(spec);badspec["dedicated"][0]["sha256"]="5"*64
            with self.assertRaisesRegex(ValueError,"unregistered or repeated image"):
                recover(html,badspec,record,root/"unknown.zip")
            self.assertFalse((root/"unknown.zip").exists())
if __name__=="__main__":unittest.main()
