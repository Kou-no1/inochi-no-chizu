import tempfile
import unittest
from pathlib import Path
from PIL import Image
import learning_pack, sample_release, release_review

class ReleaseReviewTest(unittest.TestCase):
    def test_actual_full_review(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);pack=root/"pack";sample=root/"sample";out=root/"review"
            learning_pack.build_pack(pack)
            sample_release.build(sample)
            r=release_review.review(pack,sample,out)
            self.assertEqual(r["pages"],90)
            self.assertEqual(r["renderCount"],180)
            self.assertEqual(r["pageGroups"],{"student":46,"teacher":26,"classroom":12,"sample":4,"sample-guide":2})
            self.assertEqual(len(r["contactSheets"]),34)
            self.assertFalse(r["releaseAllowed"])
            self.assertEqual(r["checks"]["humanVisualReview"],"pending")
            for rec in r["records"]:
                self.assertEqual(rec["visualReview"],"pending")
                for mode,rel in rec["renders"].items():
                    with Image.open(out/rel) as im:self.assertEqual(im.mode,"RGB" if mode=="color" else "L")
            for rel in r["contactSheets"]:
                with Image.open(out/rel) as im:self.assertEqual(im.size,(1020,1010))
            self.assertIn("sample 04",(out/"manual-review.md").read_text(encoding="utf-8"))
            self.assertIn("sample-guide 02",(out/"manual-review.md").read_text(encoding="utf-8"))
            self.assertEqual([x["worksheetIds"] for x in r["records"] if x["group"]=="sample-guide"],[["IC01-01-A"],["IC01-C02"]])
            with self.assertRaisesRegex(ValueError,"new review directory"):release_review.review(pack,sample,out)
            with self.assertRaisesRegex(ValueError,"outside public repository"):release_review.review(pack,sample,release_review.ROOT/"unsafe-review")
            (sample/"note-sns-draft.md").write_text("modified",encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"sample member mismatch"):release_review.review(pack,sample,root/"tampered")
if __name__=="__main__":unittest.main()
