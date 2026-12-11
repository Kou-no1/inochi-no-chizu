import copy
import json
import unittest
from pathlib import Path
from verify_phase94_revision import load_record, validate_record
HERE=Path(__file__).resolve().parent
class Phase94RevisionTest(unittest.TestCase):
    def setUp(self):
        self.record=load_record()
        self.old=json.loads((HERE/"phase93-beetle-head-proof.json").read_text(encoding="utf-8"))
        self.registry=json.loads((HERE/"detail-collection-phase70.json").read_text(encoding="utf-8"))
    def test_distinct_revision_preserves_old_original(self):
        validate_record(self.record,self.old,self.registry)
    def test_reject_approval_and_hash_reuse(self):
        for k,v in [("releaseAllowed",True),("replacesExistingHash",True),("scienceReview","approved")]:
            bad=copy.deepcopy(self.record)
            bad[k]=v
            with self.assertRaises(ValueError):validate_record(bad,self.old,self.registry)
        bad=copy.deepcopy(self.record)
        bad["original"]["sha256"]=self.old["original"]["sha256"]
        with self.assertRaises(ValueError):validate_record(bad,self.old,self.registry)
    def test_reject_low_resolution_proof(self):
        bad=copy.deepcopy(self.record)
        bad["proof"]["minEffectivePpi"]=299
        with self.assertRaises(ValueError):validate_record(bad,self.old,self.registry)
if __name__=="__main__":
    unittest.main()
