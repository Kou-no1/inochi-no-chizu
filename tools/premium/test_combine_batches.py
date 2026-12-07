import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from build import read_catalog, sha
from combine_batches import combine

class BatchTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name)
        self.repo=Path(__file__).resolve().parents[2]
        self.catalog=read_catalog(self.repo/"data.mjs")
        self.a=self.batch("a","coastal-violet",10)
        self.b=self.batch("b","iriomote-cat",20)
    def tearDown(self): self.tmp.cleanup()
    def batch(self,folder,sid,color):
        d=self.root/folder
        d.mkdir()
        e=next(row for row in self.catalog if row["id"]==sid)
        p=d/"art.png"
        Image.new("RGB",(1536,1024),(color,100,120)).save(p)
        row={"id":sid,"name":e["name"],"scientific":e["scientific"],"rank":e["rank"],"year":e["year"],"source":e["source"],"exhibit":"endemic","origin":"gpt-images","master":"art.png","sha256":sha(p),"nativePixels":[1536,1024],"upscaled":False,"description":"試験専用","habitat":"試験","protection":"試験","scienceReview":{"status":"pending"},"rightsReview":{"status":"pending"}}
        manifest=d/"manifest.json"
        manifest.write_text(json.dumps({"volume":"vol01","items":[row],"publicationReview":{"status":"approved","reviewer":"fixture","date":"2026-12-07","evidence":"fixture"}},ensure_ascii=False),encoding="utf-8")
        return manifest
    def test_merge_keeps_bytes_and_plan_order(self):
        out=self.root/"merged"
        r=combine([self.a,self.b],out)
        self.assertEqual(r["items"],2)
        self.assertEqual(len(r["missing"]),18)
        m=json.loads((out/"manifest.json").read_text(encoding="utf-8"))
        self.assertEqual([row["id"] for row in m["items"]],["iriomote-cat","coastal-violet"])
        self.assertEqual(m["publicationReview"],{"status":"pending"})
        for row in m["items"]:
            self.assertEqual(sha(out/row["master"]),row["sha256"])
        self.assertTrue((self.a.parent/"art.png").is_file())
        self.assertTrue((self.b.parent/"art.png").is_file())
        with self.assertRaises(FileExistsError): combine([self.a,self.b],out)
        self.assertTrue((out/"manifest.json").is_file())
    def test_duplicate_or_changed_master_is_refused(self):
        c=self.batch("c","iriomote-cat",30)
        out=self.root/"failed"
        with self.assertRaisesRegex(ValueError,"duplicate item"): combine([self.b,c],out)
        self.assertFalse(out.exists())
        (self.b.parent/"art.png").write_bytes(b"changed")
        with self.assertRaisesRegex(ValueError,"master digest mismatch"): combine([self.b],out)
        self.assertFalse(out.exists())
    def test_public_output_is_refused(self):
        with self.assertRaisesRegex(ValueError,"outside the public repository"):
            combine([self.a],self.repo/"unsafe-batch-test")
    def test_unplanned_item_refused(self):
        sid=next(row["id"] for row in self.catalog if row["id"] not in __import__("combine_batches").read_plan(self.repo/"premium-data.mjs"))
        c=self.batch("other",sid,40)
        with self.assertRaisesRegex(ValueError,"outside Vol.01 editorial plan"):
            combine([c],self.root/"invalid-plan")

if __name__=="__main__": unittest.main()
