import json
import unittest
from pathlib import Path
from build import blocked_master_digests

class Phase45BatchTest(unittest.TestCase):
    def test_excluded_batch_outputs(self):
        path=Path(__file__).with_name("phase45-batch-report.json")
        data=json.loads(path.read_text(encoding="utf-8"))
        blocked=blocked_master_digests()
        self.assertEqual(len(data["rejectedOutputs"]),7)
        self.assertTrue({v["sha256"] for v in data["rejectedOutputs"]}<=blocked)
        self.assertFalse(data["releaseAllowed"])
        self.assertEqual(len(data["remainingSpecies"]),8)
        self.assertEqual(data["registeredDraftCount"],12)
        self.assertNotIn("a700d30818abc8671ffe315ff6d3ea8e34bd4571d50a9eb406a021c58b89f654",blocked)
if __name__=="__main__":unittest.main()
