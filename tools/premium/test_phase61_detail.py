import json,unittest
from pathlib import Path
from build import blocked_master_digests

class Phase61ReportTest(unittest.TestCase):
 def test_additive_candidate_and_rejection(self):
  root=Path(__file__).resolve().parent
  load=lambda n:json.loads((root/n).read_text(encoding='utf-8'))
  old=load('detail-collection-phase59.json');new=load('detail-collection-phase61.json');r=load('phase61-detail-report.json')
  self.assertEqual(new['configs'],old['configs']);self.assertEqual(new['dedicated'][:-1],old['dedicated'])
  v=new['dedicated'][-1];self.assertEqual(v['speciesId'],'amami-rabbit');self.assertEqual(v['id'],'rabbit-paw-original');self.assertEqual(v['nativePixels'],[1536,1024]);self.assertEqual(set(v['points']),{'claw'})
  self.assertEqual(v,{k:x for k,x in r['dedicatedNew'].items() if k not in ('bytes','placementPpi')});self.assertEqual(len({x['sha256'] for x in new['dedicated']}),5)
  blocked=blocked_master_digests();self.assertTrue(all(x['sha256'] not in blocked for x in new['dedicated']));self.assertTrue(all(x['sha256'] in blocked for x in r['rejectedOutputs']))
  self.assertFalse(r['releaseAllowed']);self.assertTrue(all(x=='pending' for x in r['review'].values()));self.assertEqual(r['dedicatedViews'],5);self.assertGreaterEqual(load('detail-atlas-spec.json')['rollout']['current']['dedicatedOriginalCandidates'],5)
if __name__=='__main__':unittest.main()
