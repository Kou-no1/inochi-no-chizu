import copy,json,unittest
from pathlib import Path
from build_detail_collection import validate_comparisons

class Phase63PlanTest(unittest.TestCase):
 def test_curated_plan(self):
  root=Path(__file__).resolve().parent
  load=lambda n:json.loads((root/n).read_text(encoding='utf-8'))
  old=load('detail-collection-phase62.json');new=load('detail-collection-phase63.json')
  self.assertEqual(new['configs'],old['configs']);self.assertEqual(new['dedicated'],old['dedicated'])
  configs=[load('detail-atlas.json'),*new['configs']];plan=new['comparisonPairs']
  self.assertEqual(len(plan),8);self.assertEqual(len({i['speciesId'] for row in plan for i in row['items']}),14)
  self.assertEqual(validate_comparisons(plan,configs),plan)
  for mutation in (
   lambda p:p[0]['items'][0].update(partId='unknown'),
   lambda p:p[0]['items'][1].update(speciesId=p[0]['items'][0]['speciesId']),
   lambda p:p.append(copy.deepcopy(p[0])),
   lambda p:p[0].update(question=''),
   lambda p:p[0].update(id='../bad')):
   bad=copy.deepcopy(plan);mutation(bad)
   with self.assertRaises(ValueError):validate_comparisons(bad,configs)
if __name__=='__main__':unittest.main()
