import json
import tempfile
import unittest
import zipfile
from pathlib import Path

import fitz
import learning_pack as pack

class LearningPackTest(unittest.TestCase):
    def test_spec_and_note_draft(self):
        s=pack.spec()
        self.assertEqual(s["status"],"draft-not-for-sale")
        self.assertTrue(all(g["status"]=="pending" for g in s["approvals"]))
        first,note=pack.text_files(s,{}) .values()
        self.assertIn("計84ページ",first)
        self.assertIn("公開・販売不可",note)
        self.assertIn("未測定",note)
        self.assertNotIn("https://note.com",note)

    def test_real_assembly_and_verification(self):
        with tempfile.TemporaryDirectory() as td:
            out=Path(td)/"pack"
            r=pack.build_pack(out)
            self.assertEqual(r["pages"],84)
            self.assertFalse(r["releaseAllowed"])
            m=json.loads((out/"pack-manifest.json").read_text(encoding="utf-8"))
            zpath=out/r["archive"]
            self.assertEqual(pack.sha(zpath),r["sha256"])
            pack.verify_archive(zpath,m)
            self.assertEqual(m["pageGroups"],{"student":46,"teacher":26,"classroom":12})
            with zipfile.ZipFile(zpath) as z:
                count=0
                for name in z.namelist():
                    if name.endswith(".pdf"):
                        with fitz.open(stream=z.read(name),filetype="pdf") as pdf:count+=len(pdf)
                self.assertEqual(count,84)
                self.assertIn("note-draft.md",z.namelist())
                self.assertIn("source/classroom-plans.json",z.namelist())
                self.assertIn("qa/review-checklist.json",z.namelist())
                self.assertFalse(any(n.endswith((".png",".webp",".jpg")) for n in z.namelist()))
                self.assertFalse(json.loads(z.read("qa/review-checklist.json"))["releaseAllowed"])
                tampered=Path(td)/"tampered.zip"
                with zipfile.ZipFile(tampered,"w") as bad:
                    for name in z.namelist():bad.writestr(name,b"changed" if name=="README-FIRST.txt" else z.read(name))
            with self.assertRaisesRegex(ValueError,"archive member mismatch"):pack.verify_archive(tampered,m)
            with self.assertRaisesRegex(ValueError,"private new output"):pack.build_pack(out)
            with self.assertRaisesRegex(ValueError,"private new output"):pack.build_pack(pack.ROOT/"unsafe-pack")
if __name__=="__main__":unittest.main()
