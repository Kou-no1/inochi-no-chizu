import copy
import json
import unittest
from pathlib import Path
from verify_phase96_proof import read_report,validate_report
HERE=Path(__file__).resolve().parent
class Phase96ProofTest(unittest.TestCase):
    def setUp(self):
        self.r=read_report()
        self.prior=json.loads((HERE/"detail-collection-phase70.json").read_text(encoding="utf-8"))
    def test_distinct_native_review_candidate(self):
        validate_report(self.r,self.prior)
        self.assertEqual(len(self.r["crops"]),3)
    def test_reject_promotion_and_old_hash(self):
        for key,value in [("releaseAllowed",True),("replacesExistingHash",True),("scienceReview","approved")]:
            bad=copy.deepcopy(self.r);bad[key]=value
            with self.assertRaises(ValueError):validate_report(bad,self.prior)
        bad=copy.deepcopy(self.r);bad["original"]["sha256"]=bad["previousMissingOriginal"]["sha256"]
        with self.assertRaises(ValueError):validate_report(bad,self.prior)
    def test_reject_invalid_crop(self):
        bad=copy.deepcopy(self.r);bad["crops"][0]["box"]=[1400,0,540,350]
        with self.assertRaises(ValueError):validate_report(bad,self.prior)
if __name__=="__main__":unittest.main()

