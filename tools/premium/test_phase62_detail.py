import json,unittest
from pathlib import Path
from build import blocked_master_digests

class Phase62ReportTest(unittest.TestCase):
 def test_additive_candidate_and_integrity(self):
  root=Path(__file__).resolve().parent
  load=lambda n:json.loads((root/n).read_text(encoding='utf-8'))
  old=load('detail-collection-phase61.json');new=load('detail-collection-phase62.json');r=load('phase62-detail-report.json')
  self.assertEqual(new['configs'],old['configs']);self.assertEqual(new['dedicated'][:-1],old['dedicated'])
  v=new['dedicated'][-1];self.assertEqual(v['speciesId'],'amami-rabbit');self.assertEqual(v['id'],'rabbit-fur-original');self.assertEqual(v['nativePixels'],[1536,1024]);self.assertEqual(set(v['points']),{'fur'})
  self.assertEqual(v,{k:x for k,x in r['dedicatedNew'].items() if k not in ('bytes','placementPpi')});self.assertEqual(len({x['sha256'] for x in new['dedicated']}),6)
  self.assertEqual(sum(x['speciesId']=='amami-rabbit' for x in new['dedicated']),3);self.assertTrue(all(x['sha256'] not in blocked_master_digests() for x in new['dedicated']))
  self.assertFalse(r['releaseAllowed']);self.assertTrue(all(x=='pending' for x in r['review'].values()));self.assertEqual(r['dedicatedViews'],6);self.assertGreaterEqual(load('detail-atlas-spec.json')['rollout']['current']['dedicatedOriginalCandidates'],6)
if __name__=='__main__':unittest.main()
