import json,unittest
from pathlib import Path
from build import blocked_master_digests
class Phase57ReportTest(unittest.TestCase):
 def test_inventory_and_exclusions(self):
  root=Path(__file__).resolve().parent
  load=lambda name:json.loads((root/name).read_text(encoding='utf-8'))
  s=load('detail-collection-phase57.json');prior=load('detail-collection-phase56.json');r=load('phase57-detail-report.json');p=load('detail-atlas-spec.json')
  self.assertEqual(s['configs'][:4],prior['configs']);self.assertEqual(s['dedicated'],prior['dedicated'])
  self.assertEqual((r['species'],r['wholeViews'],r['nativeCropViews'],r['dedicatedViews'],r['parts'],r['missions'],r['quiz']),(8,8,24,2,34,16,24))
  self.assertEqual({x['speciesId'] for x in s['configs'][4:]},{x['id'] for x in r['added']})
  self.assertTrue(all(n>=300 for x in r['added'] for n in x['nativePpis']))
  self.assertEqual(p['dedicatedAssetRequirements']['maximumPerSpecies'],5);self.assertEqual(p['maximumCombinedViews'],11)
  blocked=blocked_master_digests();self.assertTrue({x['sha256'] for x in r['rejectedOutputs']}<=blocked)
  self.assertTrue(all(x['sha256'] not in blocked for x in s['dedicated']))
  self.assertFalse(r['releaseAllowed']);self.assertTrue(all(v=='pending' for v in r['review'].values()))
if __name__=='__main__':unittest.main()
