import json, unittest
from pathlib import Path
from build import blocked_master_digests
class Phase56Test(unittest.TestCase):
    def test_report_and_scope(self):
        root=Path(__file__).resolve().parent
        r=json.loads((root/"phase56-detail-report.json").read_text(encoding="utf-8"))
        s=json.loads((root/"detail-collection-phase56.json").read_text(encoding="utf-8"))
        previous=json.loads((root/"detail-collection.json").read_text(encoding="utf-8"))
        self.assertEqual(s["configs"][:2],previous["configs"])
        self.assertEqual(s["dedicated"][:1],previous["dedicated"])
        self.assertEqual((r["species"],r["wholeViews"],r["nativeCropViews"],r["dedicatedViews"],r["parts"],r["missions"],r["quiz"]),(5,5,15,2,22,10,15))
        self.assertTrue(all(p>=300 for x in r["views"] for p in x["nativePpis"]+x.get("dedicatedPpis",[])))
        self.assertTrue({v["sha256"] for v in r["rejectedOutputs"]}<=blocked_master_digests())
        self.assertFalse(any(v["sha256"] in blocked_master_digests() for v in s["dedicated"]))
        self.assertFalse(r["releaseAllowed"])
        self.assertTrue(all(v=="pending" for v in r["review"].values()))
if __name__=="__main__":unittest.main()
