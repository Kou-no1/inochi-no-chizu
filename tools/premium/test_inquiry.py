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
        links=inquiry.load_worksheet_links(rows,cross)
        self.assertEqual(len(links),45)
        for code in links.values():
            self.assertIn(code,student)
            self.assertIn(code,teacher)
        self.assertEqual(len(set(links.values())),45)
        self.assertIn("紙の教材とつなぐ",student)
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
    def test_worksheet_link_corruption_refused(self):
        rows,cross=inquiry.load_content(CATALOG,PLAN,TOPICS)
        text=(ROOT/"worksheet-links.mjs").read_text(encoding="utf-8").strip()
        prefix="export const worksheetLinks = "
        original=json.loads(text[len(prefix):-1])
        for mutate in ("duplicate","species","kind","pair"):
            data=json.loads(json.dumps(original))
            if mutate=="duplicate": data[1]["id"]=data[0]["id"]
            elif mutate=="species": data[0]["speciesIds"]=["unknown"]
            elif mutate=="kind": data[0]["kind"]="compare"
            else: data[1]["id"]="IC01-99-B"
            path=self.root/(mutate+".mjs")
            path.write_text(prefix+json.dumps(data)+";",encoding="utf-8")
            with self.assertRaises(ValueError): inquiry.load_worksheet_links(rows,cross,path)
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
        self.assertEqual(report["worksheetLinks"],45)
        self.assertFalse(report["qrIncluded"])
        self.assertTrue((out/"inquiry-report.json").is_file())
        self.assertEqual(sum(f["pages"] for f in report["files"]),72)
        rows,cross=inquiry.load_content(CATALOG,PLAN,TOPICS)
        codes=inquiry.load_worksheet_links(rows,cross)
        expected_student=[[]]
        expected_teacher=[[]]
        for row in rows:
            sid=row["entry"]["id"]
            a,b=codes[("observe",sid)],codes[("inquire",sid)]
            expected_student.extend([[a],[b]])
            expected_teacher.append([a,b])
        for c in cross:
            code=codes[("compare",c["id"])]
            expected_student.append([code])
            expected_teacher.append([code])
        for kind,expected in (("student",expected_student),("teacher",expected_teacher)):
            actual=[]
            for item in report["files"]:
                if not item["file"].startswith(kind): continue
                with fitz.open(out/item["file"]) as pdf:
                    actual.extend(pg.get_text().replace(" ","").replace("\n","") for pg in pdf)
            self.assertEqual(len(actual),len(expected))
            for page,want in zip(actual,expected):
                for code in codes.values():
                    self.assertEqual(code in page,code in want,code)
        for f in report["files"]:
            with fitz.open(out/f["file"]) as pdf:
                self.assertEqual(len(pdf),f["pages"])
                self.assertTrue(all(len(p.get_text().strip())>=35 for p in pdf))
                self.assertTrue(all("制作試作" in p.get_text().replace(" ","").replace("\n","") for p in pdf))
            self.assertEqual(inquiry.sha(out/f["file"]),f["sha256"])
            self.assertLessEqual(f["bytes"],inquiry.LIMIT)

if __name__=="__main__": unittest.main()
