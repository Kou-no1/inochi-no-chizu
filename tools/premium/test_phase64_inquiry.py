import copy,json,unittest
from pathlib import Path
from build_detail_collection import validate_inquiries

class Phase64InquiryTest(unittest.TestCase):
 def test_inquiry_plan(self):
  root=Path(__file__).resolve().parent
  load=lambda n:json.loads((root/n).read_text(encoding='utf-8'))
  old=load('detail-collection-phase63.json');new=load('detail-collection-phase64.json')
  for key in old:self.assertEqual(old[key],new[key])
  configs=[load('detail-atlas.json'),*new['configs']];plan=new['habitatInquiries']
  self.assertEqual(len(plan),8);self.assertEqual(len({x['speciesId'] for x in plan}),8)
  self.assertEqual(validate_inquiries(plan,configs),plan)
  for change in (lambda x:x[0].update(partId='unknown'),lambda x:x[0].update(id='../bad'),lambda x:x[0].update(transfer=''),lambda x:x.append(copy.deepcopy(x[0])),lambda x:x.append(dict(x[0],id='other'))):
   invalid=copy.deepcopy(plan);change(invalid)
   with self.assertRaises(ValueError):validate_inquiries(invalid,configs)
if __name__=='__main__':unittest.main()
