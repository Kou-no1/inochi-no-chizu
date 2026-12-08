import tempfile
import unittest
from pathlib import Path
import fitz
import classroom

class ClassroomTest(unittest.TestCase):
    def test_content(self):
        rows=classroom.content()
        self.assertEqual(len(rows),5)
        html,n=classroom.document(rows)
        self.assertEqual(n,12)
        self.assertEqual(html.count('<span class="draft">制作試作・販売不可</span>'),12)
        for lesson,plan,entries in rows:
            self.assertIn(lesson["code"],html)
            self.assertIn(plan["question"],html)
            self.assertIn(plan["model"],html)
        self.assertIn("板書・提示の例",html)
        self.assertIn("おうちで、いのちの探究",html)
        self.assertNotIn("<img",html)
    def test_real_pdf_and_output_guard(self):
        with tempfile.TemporaryDirectory() as td:
            out=Path(td)/"new"
            report=classroom.build(out)
            self.assertEqual(report["pages"],12)
            self.assertEqual(report["mode"],"draft-not-for-sale")
            self.assertFalse(report["qrIncluded"])
            with fitz.open(out/report["file"]) as pdf:
                self.assertEqual(len(pdf),12)
                self.assertTrue(all("制作試作" in p.get_text().replace(" ","").replace("\n","") for p in pdf))
            self.assertEqual(classroom.sha(out/report["file"]),report["sha256"])
            with self.assertRaisesRegex(ValueError,"private new output"): classroom.build(out)
            with self.assertRaisesRegex(ValueError,"private new output"): classroom.build(classroom.ROOT/"unsafe-classroom")
if __name__=="__main__": unittest.main()
