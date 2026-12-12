import json,unittest
from pathlib import Path
from build import blocked_master_digests
from audit_detail_packs import expected_inventory
class Phase70ReportTest(unittest.TestCase):
 def test_additive_candidate_and_inventory(self):
  root=Path(__file__).resolve().parent
  load=lambda n:json.loads((root/n).read_text(encoding='utf-8'))
  old=load('detail-collection-phase68.json');new=load('detail-collection-phase70.json');r=load('phase70-detail-report.json')
  for key in old:self.assertEqual(new[key][:-1] if key=='dedicated' else new[key],old[key])
  v=new['dedicated'][-1];self.assertEqual(v['speciesId'],'giant-salamander');self.assertEqual(v['id'],'salamander-head-original');self.assertEqual(set(v['points']),{'mouth','eye'})
  self.assertEqual(v,{k:x for k,x in r['dedicatedNew'].items() if k not in ('bytes','placementPpi')});self.assertEqual(len({x['sha256'] for x in new['dedicated']}),10)
  self.assertTrue(all(x['sha256'] not in blocked_master_digests() for x in new['dedicated']))
  self.assertEqual(r['dedicatedViews'],10);self.assertGreaterEqual(load('detail-atlas-spec.json')['rollout']['current']['dedicatedOriginalCandidates'],10)
  expected,_,_=expected_inventory(new,load('detail-atlas.json'),load('editorial-review.json'))
  self.assertEqual(len(expected),10);self.assertTrue(set(r['missingDedicatedFiles'])<=set(expected));self.assertEqual(r['verifiedPrivatePackFiles']+len(r['missingDedicatedFiles']),len(expected))
  self.assertEqual(r['comparisonPairs'],len(new['comparisonPairs']));self.assertEqual(r['habitatInquiries'],len(new['habitatInquiries']))
  self.assertFalse(r['releaseAllowed']);self.assertTrue(all(x=='pending' for x in r['review'].values()))
if __name__=='__main__':unittest.main()
