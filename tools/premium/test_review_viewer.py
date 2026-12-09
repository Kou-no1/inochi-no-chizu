import copy
import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect
import build_review as review

class ReviewTest(unittest.TestCase):
    def fixture(self,root,queue_name='phase46-science-review-queue.json'):
        queue=json.loads((review.HERE/queue_name).read_text(encoding='utf-8'))
        expected=[]; items=[]; members={}
        for i,r in enumerate(queue['items']):
            if r['assetStatus']!='verified-private-candidate':continue
            sid=r['id'];im=Image.new('RGB',(80,60),(i*9,160,200));raw=io.BytesIO();im.save(raw,format='PNG')
            b=raw.getvalue();path='masters/'+sid+'.png';members[path]=b
            expected.append({'id':sid,'sha256':review.sha(b),'nativePixels':[80,60]})
            obs=[]
            for n,box in enumerate(([4,5,20,20],[25,15,30,25]),1):
                x,y,w,h=box;buf=io.BytesIO();im.crop((x,y,x+w,y+h)).save(buf,format='PNG')
                members[f'{sid}-observation-{n}.png']=buf.getvalue();obs.append({'title':f'部分図{n}','text':'合成素材の検査専用','box':box})
            items.append({'id':sid,'master':path,'sha256':review.sha(b),'nativePixels':[80,60],'origin':'gpt-images','upscaled':False,'scienceReview':{'status':'pending'},'rightsReview':{'status':'pending'},'observations':obs})
        members.update({'manifest.json':json.dumps({'volume':'vol01','publicationReview':{'status':'pending'},'items':items}),'quality-report.json':'{}','README.txt':'synthetic test fixture, not specimen art'})
        a=root/'fixture.zip'
        with zipfile.ZipFile(a,'w') as z:
            for path,raw in members.items():z.writestr(path,raw)
        s={'releaseAllowed':False,'archive':{'sha256':review.sha(a.read_bytes()),'bytes':a.stat().st_size},'items':expected}
        return a,queue,s
    def test_read_only_bundle_and_browser(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);a,q,s=self.fixture(root);before=a.read_bytes();out=root/'review.zip'
            r=review.build(a,copy.deepcopy(q),s,review.HERE/'reviewer.html',out)
            self.assertEqual(a.read_bytes(),before);self.assertEqual(r['verifiedMasters'],10);self.assertEqual(r['verifiedCrops'],20)
            with zipfile.ZipFile(out) as z:
                self.assertEqual(len(z.namelist()),33);self.assertIsNone(z.testzip());z.extractall(root/'preview')
                for f in r['files']:self.assertEqual(review.sha(z.read(f['file'])),f['sha256'])
            with self.assertRaisesRegex(ValueError,'new private output'):review.build(a,q,s,review.HERE/'reviewer.html',out)
            bad=copy.deepcopy(s);bad['archive']['sha256']='0'*64
            with self.assertRaisesRegex(ValueError,'source archive differs'):review.build(a,q,bad,review.HERE/'reviewer.html',root/'bad.zip')
            with sync_playwright() as pw:
                browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
                try:
                    c=browser.new_context(viewport={'width':1280,'height':900},accept_downloads=True)
                    page=c.new_page();errors=[];external=[]
                    page.on('pageerror',lambda e:errors.append(str(e)))
                    page.on('request',lambda req:external.append(req.url) if req.url.startswith(('http:','https:')) else None)
                    page.route('**/*',lambda route:route.abort() if route.request.url.startswith(('http:','https:')) else route.continue_())
                    page.goto((root/'preview'/'review.html').as_uri())
                    expect(page.locator('.viewport img')).to_have_js_property('naturalWidth',80)
                    self.assertEqual(page.locator('#species-list button').count(),20)
                    self.assertEqual(page.locator('.stats strong').all_inner_texts(),['10','2','8'])
                    page.get_by_role('button',name='4倍',exact=True).click()
                    self.assertEqual(page.locator('.viewport img').evaluate('(e)=>e.style.width'),'400%')
                    page.get_by_role('button',name='部分図 1',exact=True).click()
                    expect(page.locator('.viewport img')).to_have_js_property('naturalWidth',20)
                    page.locator('.check').first.get_by_role('button',name='要修正',exact=True).click()
                    page.locator('.check textarea').first.fill('照合テスト <script>文字のみ</script>')
                    with page.expect_download() as d:page.locator('#export').click()
                    exported=json.loads(Path(d.value.path()).read_text())
                    self.assertFalse(exported['releaseAllowed']);self.assertEqual(exported['records'][0]['checkpoints'][0]['status'],'要修正')
                    page.locator('#filters').get_by_role('button',name='独立原画未作成',exact=True).click()
                    self.assertEqual(page.locator('#species-list button').count(),8)
                    page.locator('#species-list button').first.click();self.assertEqual(page.locator('.viewport').count(),0)
                    page.locator('#import').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"releaseAllowed":true}'})
                    expect(page.locator('#notice')).to_contain_text('読み込めません')
                    page.locator('#filters').get_by_role('button',name='実原画あり・未審査',exact=True).click()
                    for i in range(10):
                        page.locator('#species-list button').nth(i).click()
                        expect(page.locator('.viewport img')).to_have_js_property('naturalWidth',80)
                        expect(page.locator('.crop img').nth(0)).to_have_js_property('naturalWidth',20)
                        expect(page.locator('.crop img').nth(1)).to_have_js_property('naturalWidth',30)
                        self.assertEqual(page.locator('.crop img').count(),2)
                    page.locator('#species-list button').first.click()
                    self.assertIn('照合テスト',page.locator('.check textarea').first.input_value())
                    page.once('dialog',lambda d:d.accept())
                    page.locator('#import').set_input_files({'name':'notes.json','mimeType':'application/json','buffer':json.dumps(exported,ensure_ascii=False).encode()})
                    expect(page.locator('#notice')).to_contain_text('読み込みました')
                    for w in [320,390,768,1280]:
                        page.set_viewport_size({'width':w,'height':900})
                        self.assertTrue(page.evaluate('() => document.documentElement.scrollWidth<=innerWidth+2'),str(w))
                    self.assertEqual(errors,[]);self.assertEqual(external,[])
                finally:browser.close()
    def test_new_inventory_and_queue_not_mutated(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);a,q,s=self.fixture(root,'phase48-science-review-queue.json');before=copy.deepcopy(q)
            r=review.build(a,q,s,review.HERE/'reviewer.html',root/'new.zip')
            self.assertEqual(q,before)
            self.assertEqual((r['registeredDrafts'],r['verifiedMasters'],r['verifiedCrops'],r['remainingSpecies'],r['missingPrivateMasters']),(13,11,22,7,2))
            with zipfile.ZipFile(root/'new.zip') as z:
                self.assertEqual(len(z.namelist()),36)
                self.assertIsNone(z.testzip())
                self.assertIn('11種の原画・22部分図',z.read('README.txt').decode('utf-8'))
    def test_current_inventory_and_queue_not_mutated(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);a,q,s=self.fixture(root,'phase49-science-review-queue.json');before=copy.deepcopy(q)
            r=review.build(a,q,s,review.HERE/'reviewer.html',root/'current.zip')
            self.assertEqual(q,before)
            self.assertEqual((r['registeredDrafts'],r['verifiedMasters'],r['verifiedCrops'],r['remainingSpecies'],r['missingPrivateMasters']),(14,12,24,6,2))
            with zipfile.ZipFile(root/'current.zip') as z:
                self.assertEqual(len(z.namelist()),39)
                self.assertIsNone(z.testzip())
                self.assertIn('12種の原画・24部分図',z.read('README.txt').decode('utf-8'))
    def test_phase50_updated_queue(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);a,q,s=self.fixture(root,'phase50-science-review-queue.json');before=copy.deepcopy(q)
            r=review.build(a,q,s,review.HERE/'reviewer.html',root/'phase50.zip')
            self.assertEqual(q,before)
            self.assertEqual((r['registeredDrafts'],r['verifiedMasters'],r['verifiedCrops'],r['remainingSpecies'],r['missingPrivateMasters']),(14,12,24,6,2))
            with zipfile.ZipFile(root/'phase50.zip') as z:
                self.assertEqual(len(z.namelist()),39)
                self.assertIsNone(z.testzip())
                self.assertIn('雄しべ8本',z.read('review.html').decode('utf-8'))
    def test_phase51_current_queue(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);a,q,s=self.fixture(root,'phase51-science-review-queue.json');before=copy.deepcopy(q)
            r=review.build(a,q,s,review.HERE/'reviewer.html',root/'phase51.zip')
            self.assertEqual(q,before)
            self.assertEqual((r['registeredDrafts'],r['verifiedMasters'],r['verifiedCrops'],r['remainingSpecies'],r['missingPrivateMasters']),(15,13,26,5,2))
            with zipfile.ZipFile(root/'phase51.zip') as z:
                self.assertEqual(len(z.namelist()),42)
                self.assertIsNone(z.testzip())
                self.assertIn('葯の色',z.read('review.html').decode('utf-8'))
    def test_phase53_current_queue(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);a,q,s=self.fixture(root,'phase53-science-review-queue.json');before=copy.deepcopy(q)
            r=review.build(a,q,s,review.HERE/'reviewer.html',root/'phase53.zip')
            self.assertEqual(q,before)
            self.assertEqual((r['registeredDrafts'],r['verifiedMasters'],r['verifiedCrops'],r['remainingSpecies'],r['missingPrivateMasters']),(16,14,28,4,2))
            with zipfile.ZipFile(root/'phase53.zip') as z:
                self.assertEqual(len(z.namelist()),45)
                self.assertIsNone(z.testzip())
                self.assertIn('暗赤色斑紋',z.read('review.html').decode('utf-8'))
    def test_rejected_outputs(self):
        from build import blocked_master_digests
        r=json.loads((review.HERE/'phase47-review-record.json').read_text(encoding='utf-8'))
        self.assertEqual(len(r['rejectedOutputs']),2)
        self.assertTrue({x['sha256'] for x in r['rejectedOutputs']}<=blocked_master_digests())
        self.assertFalse(r['releaseAllowed'])
if __name__=='__main__':unittest.main()
