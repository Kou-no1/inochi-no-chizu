import json
import unittest
from pathlib import Path
from build import blocked_master_digests
class Phase46ReviewTest(unittest.TestCase):
    def test_two_non_specimen_outputs_remain_blocked(self):
        data=json.loads(Path(__file__).with_name("phase46-proof-review.json").read_text(encoding="utf-8"))
        blocked=blocked_master_digests()
        self.assertEqual(len(data["rejectedOutputs"]),2)
        self.assertTrue({r["sha256"] for r in data["rejectedOutputs"]}<=blocked)
        self.assertTrue(all(r["sha256"] not in blocked for r in data["items"]))
        self.assertFalse(data["releaseAllowed"])
if __name__=="__main__":unittest.main()
