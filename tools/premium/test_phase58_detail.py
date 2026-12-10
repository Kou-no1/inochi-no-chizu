import json,unittest
from pathlib import Path
from build import blocked_master_digests
class Phase58ReportTest(unittest.TestCase):
 def test_inventory_and_provenance(self):
  root=Path(__file__).resolve().parent
  load=lambda name:json.loads((root/name).read_text(encoding='utf-8'))
  s=load('detail-collection-phase58.json');prior=load('detail-collection-phase57.json');r=load('phase58-detail-report.json');p=load('detail-atlas-spec.json');m=load('phase53-master-checks.json')
  self.assertEqual(s['configs'][:7],prior['configs']);self.assertEqual(s['dedicated'][:2],prior['dedicated'])
  self.assertEqual((r['species'],r['wholeViews'],r['nativeCropViews'],r['dedicatedViews'],r['parts'],r['missions'],r['quiz']),(14,14,42,3,58,28,42))
  self.assertEqual({x['speciesId'] for x in s['configs'][7:]},{x['id'] for x in r['added']})
  first=load('detail-atlas.json')
  self.assertEqual({x['speciesId'] for x in [first,*s['configs']]},{x['id'] for x in m['items']})
  self.assertTrue(all(n>=300 for x in r['added'] for n in x['nativePpis']))
  self.assertEqual(s['dedicated'][-1],r['dedicatedNew'])
  self.assertEqual(r['dedicatedNew']['nativePixels'],[1024,1536])
  self.assertEqual(len({x['sha256'] for x in s['dedicated']}),3)
  self.assertTrue(all(x['sha256'] not in blocked_master_digests() for x in s['dedicated']))
  self.assertGreaterEqual(p['rollout']['current']['dedicatedOriginalCandidates'],3)
  self.assertFalse(r['releaseAllowed']);self.assertTrue(all(v=='pending' for v in r['review'].values()))
if __name__=='__main__':unittest.main()
