import json,unittest
from pathlib import Path
from build import blocked_master_digests
class Phase50Test(unittest.TestCase):
    def test_revision_digests_excluded(self):
        p=json.loads(Path(__file__).with_name("phase50-review-report.json").read_text(encoding="utf-8"))
        blocked=blocked_master_digests()
        self.assertEqual(len(p["rejectedOutputs"]),3)
        self.assertTrue({x["sha256"] for x in p["rejectedOutputs"]}<=blocked)
        self.assertFalse(p["releaseAllowed"])
if __name__=="__main__":unittest.main()
