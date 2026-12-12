import copy,importlib.util,json,tempfile,unittest
from pathlib import Path
from PIL import Image
import hashlib
MODULE=Path(__file__).with_name("review-photo-candidates.py")
spec=importlib.util.spec_from_file_location("candidate_review",MODULE);r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
class CandidateTest(unittest.TestCase):
    def test_validation(self):
        plan=json.loads(r.PLAN.read_text(encoding="utf-8"));rows=plan["photos"];catalog={x["id"]:x["scientific"] for x in rows}
        self.assertEqual(len(r.prepare_rows(plan,{},catalog)),4)
        with self.assertRaisesRegex(ValueError,"existing"):
            r.prepare_rows(plan,{rows[0]["id"]:{}},catalog)
        bad=copy.deepcopy(plan);bad["releaseAllowed"]=True
        with self.assertRaisesRegex(ValueError,"review-only"):r.prepare_rows(bad,{},catalog)
    def test_fixture(self):
        class Fake:
            def metadata(self,rows):return {row["id"]:{} for row in rows}
            def import_photo(self,row,info):
                variants={}
                for k,dim in (("card",(640,320)),("zoom",(1280,640))):
                    p=self.OUT/(row["id"]+"-"+k+".webp");Image.new("RGB",dim,(90,120,150)).save(p,"WEBP")
                    variants[k]=dict(width=dim[0],height=dim[1],bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest())
                return dict(subject=row["subject"],author=row["author"],source=row["source"],license=row["licenses"][0],licenseUrl="https://creativecommons.org/",changes="fixture",variants=variants)
        original=(r.ROOT/"local-media.mjs").read_bytes()
        with tempfile.TemporaryDirectory() as td:
            out=Path(td)/"review";report=r.build(out,Fake())
            self.assertEqual(report["downloaded"],3);self.assertFalse(report["releaseAllowed"])
            self.assertIn("shinai-topmouth-gudgeon",report["pending"])
            self.assertTrue((out/"contact-sheet.png").is_file())
            self.assertTrue(all(x["media"]["status"]=="candidate-pending-visual-review" for x in report["items"]))
            self.assertEqual(original,(r.ROOT/"local-media.mjs").read_bytes())
            with self.assertRaisesRegex(ValueError,"new output"):r.build(out,Fake())
if __name__=="__main__":unittest.main()
