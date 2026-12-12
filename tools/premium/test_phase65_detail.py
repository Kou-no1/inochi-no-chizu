import json,unittest
from pathlib import Path
from build import blocked_master_digests

class Phase65ReportTest(unittest.TestCase):
 def test_additive_candidate_and_integrity(self):
  root=Path(__file__).resolve().parent
  load=lambda n:json.loads((root/n).read_text(encoding='utf-8'))
  old=load('detail-collection-phase64.json');new=load('detail-collection-phase65.json');r=load('phase65-detail-report.json')
  for key in old:
   self.assertEqual(new[key][:-1] if key=='dedicated' else new[key],old[key])
  v=new['dedicated'][-1];self.assertEqual(v['speciesId'],'japanese-ptarmigan');self.assertEqual(v['id'],'ptarmigan-feet-original');self.assertEqual(v['nativePixels'],[1536,1024]);self.assertEqual(set(v['points']),{'foot'})
  self.assertEqual(v,{k:x for k,x in r['dedicatedNew'].items() if k not in ('bytes','placementPpi')});self.assertEqual(len({x['sha256'] for x in new['dedicated']}),7)
  self.assertTrue(all(x['sha256'] not in blocked_master_digests() for x in new['dedicated']))
  self.assertEqual(r['dedicatedViews'],7);self.assertGreaterEqual(load('detail-atlas-spec.json')['rollout']['current']['dedicatedOriginalCandidates'],7)
  self.assertEqual(r['comparisonPairs'],len(new['comparisonPairs']));self.assertEqual(r['habitatInquiries'],len(new['habitatInquiries']))
  self.assertFalse(r['releaseAllowed']);self.assertTrue(all(x=='pending' for x in r['review'].values()))
if __name__=='__main__':unittest.main()
