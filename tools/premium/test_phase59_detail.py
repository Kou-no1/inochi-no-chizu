import json,unittest
from pathlib import Path
from build import blocked_master_digests
class Phase59ReportTest(unittest.TestCase):
 def test_preserved_native_and_independent_inventory(self):
  root=Path(__file__).resolve().parent
  load=lambda name:json.loads((root/name).read_text(encoding='utf-8'))
  s=load('detail-collection-phase59.json');prior=load('detail-collection-phase58.json');r=load('phase59-detail-report.json');p=load('detail-atlas-spec.json')
  self.assertEqual(s['configs'],prior['configs']);self.assertEqual(s['dedicated'][:3],prior['dedicated'])
  self.assertEqual((r['species'],r['wholeViews'],r['nativeCropViews'],r['dedicatedViews'],r['parts'],r['missions'],r['quiz']),(14,14,42,4,58,28,42))
  n=s['dedicated'][-1]
  self.assertEqual(n['speciesId'],'amami-rabbit');self.assertEqual(n['nativePixels'],[1536,1024]);self.assertEqual(set(n['points']),{'ear','eye','fur'})
  self.assertEqual({k:v for k,v in r['dedicatedNew'].items() if k not in ('bytes','placementPpi')},n)
  self.assertEqual(len({x['sha256'] for x in s['dedicated']}),4)
  blocked=blocked_master_digests()
  self.assertTrue({x['sha256'] for x in r['rejectedOutputs']}<=blocked)
  self.assertTrue(all(x['sha256'] not in blocked for x in s['dedicated']))
  self.assertGreaterEqual(p['rollout']['current']['dedicatedOriginalCandidates'],4)
  self.assertFalse(r['releaseAllowed']);self.assertTrue(all(v=='pending' for v in r['review'].values()))
if __name__=='__main__':unittest.main()
