import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import fitz
import inquiry

ROOT=Path(__file__).resolve().parents[2]
CATALOG=ROOT/"data.mjs"
PLAN=ROOT/"premium-data.mjs"
TOPICS=Path(__file__).with_name("inquiry-topics.json")

class InquiryTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name)
    def tearDown(self): self.tmp.cleanup()
    def test_content_and_layout_counts(self):
        rows,cross=inquiry.load_content(CATALOG,PLAN,TOPICS)
        self.assertEqual(len(rows),20)
        self.assertEqual(len(cross),5)
        self.assertEqual(len(set(r["topic"]["observe"] for r in rows)),20)
        self.assertEqual(len(set(r["topic"]["inquire"] for r in rows)),20)
        student,n=inquiry.document(rows,cross)
        teacher,m=inquiry.document(rows,cross,True)
        self.assertEqual((n,m),(46,26))
        self.assertEqual(student.count("制作試作・販売不可"),46)
        self.assertEqual(teacher.count("制作試作・販売不可"),26)
        for r in rows:
            name=r["entry"]["name"]
            self.assertIn(name,student)
            self.assertIn(name,teacher)
        self.assertIn("確認した事実",student)
        self.assertIn("自分の予想",student)
        self.assertIn("考察の例・指導のポイント",teacher)
        self.assertNotIn("<img",student)
        self.assertNotIn("<img",teacher)
        self.assertIn("詳しい生息地点は探したり共有したりしない",student)
    def test_changed_plan_and_duplicate_cross_rejected(self):
        d=json.loads(TOPICS.read_text(encoding="utf-8"))
        bad=self.root/"bad.json"
        d["topics"][0]["id"]=d["topics"][1]["id"]
        bad.write_text(json.dumps(d),encoding="utf-8")
        with self.assertRaisesRegex(ValueError,"exactly match"): inquiry.load_content(CATALOG,PLAN,bad)
        d=json.loads(TOPICS.read_text(encoding="utf-8"))
        d["cross"][0]["ids"]=["okinawa-rail","okinawa-rail"]
        bad.write_text(json.dumps(d),encoding="utf-8")
        with self.assertRaisesRegex(ValueError,"two distinct"): inquiry.load_content(CATALOG,PLAN,bad)
    def test_public_or_existing_output_refused(self):
        with self.assertRaisesRegex(ValueError,"outside the public repository"):
            inquiry.build(ROOT/"unsafe-inquiry-test")
        with self.assertRaisesRegex(ValueError,"must not already exist"):
            inquiry.build(self.root)
    def test_real_print_pdfs(self):
        out=self.root/"draft"
        report=inquiry.build(out)
        self.assertEqual(report["mode"],"draft-not-for-sale")
        self.assertEqual(report["studentPages"],46)
        self.assertEqual(report["teacherPages"],26)
        self.assertFalse(report["artIncluded"])
        self.assertTrue((out/"inquiry-report.json").is_file())
        self.assertEqual(sum(f["pages"] for f in report["files"]),72)
        for f in report["files"]:
            with fitz.open(out/f["file"]) as pdf:
                self.assertEqual(len(pdf),f["pages"])
                self.assertTrue(all(len(p.get_text().strip())>=35 for p in pdf))
                self.assertTrue(all("制作試作" in p.get_text().replace(" ","").replace("\n","") for p in pdf))
            self.assertEqual(inquiry.sha(out/f["file"]),f["sha256"])
            self.assertLessEqual(f["bytes"],inquiry.LIMIT)

if __name__=="__main__": unittest.main()
