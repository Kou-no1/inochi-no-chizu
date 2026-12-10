import base64,copy,io,json,re,tempfile,unittest,zipfile
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright,expect
import build_detail_collection as c
import build_detail_atlas as atlas

class DetailCollectionTest(unittest.TestCase):
 spec_name='detail-collection.json'
 counts=(3,12,1,14,6,9)
 def fixture(self,root):
  spec=json.loads((c.HERE/self.spec_name).read_text(encoding='utf-8'))
  first=json.loads((c.HERE/'detail-atlas.json').read_text(encoding='utf-8'))
  a=root/'source.zip';rows=[];masters={}
  with zipfile.ZipFile(a,'w') as z:
   for n,cfg in enumerate([first,*spec['configs']]):
    im=Image.new('RGB',tuple(cfg['nativePixels']),(220+n*8,210,190));im.putpixel((20,20),(15,30,50));buf=io.BytesIO();im.save(buf,format='PNG');raw=buf.getvalue()
    sid=cfg['speciesId'];cfg['masterSHA256']=atlas.sha(raw);path='masters/'+sid+'.png'
    z.writestr(path,raw);masters[sid]=im
    rows.append(dict(id=sid,master=path,name=cfg['name'],scientific=cfg['scientific'],nativePixels=cfg['nativePixels'],sha256=cfg['masterSHA256'],origin='gpt-images',upscaled=False,scienceReview={'status':'pending'},rightsReview={'status':'pending'}))
   z.writestr('manifest.json',json.dumps(dict(volume='vol01',publicationReview={'status':'pending'},items=rows)))
  dedicated={}
  for i,extra in enumerate(spec['dedicated']):
   p=root/extra['file'];Image.new('RGB',tuple(extra['nativePixels']),(125+i*10,100,55)).save(p);extra['sha256']=atlas.sha(p.read_bytes());dedicated[extra['id']]=p
  return a,spec,first,masters,dedicated
 def test_collection_and_offline_browser(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);a,spec,first,masters,dedicated=self.fixture(root);template=c.HERE/'detail-atlas.html';out=root/'collection.zip';before=a.read_bytes();original=copy.deepcopy(spec)
   r=c.build(a,spec,first,root,template,out)
   self.assertEqual((r['species'],r['nativeViews'],r['dedicatedViews'],r['parts'],r['missions'],r['quiz']),self.counts)
   self.assertEqual(before,a.read_bytes());self.assertEqual(original,spec);self.assertFalse(r['releaseAllowed'])
   with zipfile.ZipFile(out) as z:
    self.assertIsNone(z.testzip());self.assertEqual(len(z.namelist()),self.counts[0]+3)
    for f in r['files']:self.assertEqual(atlas.sha(z.read(f['file'])),f['sha256'])
    with sync_playwright() as pw:
     browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
     try:
      ctx=browser.new_context(viewport={'width':1280,'height':900},offline=True);errors=[];external=[]
      page=ctx.new_page();page.set_content(z.read('index.html').decode());expect(page.locator('.card')).to_have_count(self.counts[0]);
      for row in r['items']:
       expect(page.locator('.card[href="'+row['speciesId']+'.html"]')).to_contain_text('専用原画候補 '+str(len(row['dedicatedViews']))+'/3枚')
      plan=spec.get('comparisonPairs',[])
      self.assertEqual(r['comparisonPairs'],len(plan))
      expect(page.locator('.compare-topic')).to_have_count(len(plan))
      for topic in plan:
       section=page.locator('#topic-'+topic['id'])
       summary=section.locator('summary')
       summary.focus();summary.press('Enter')
       self.assertTrue(section.evaluate('(e)=>e.open'))
       expect(section.locator('.compare-card')).to_have_count(2)
       expect(section).to_contain_text(topic['question'])
       for i,item in enumerate(topic['items']):
        card=section.locator('.compare-card').nth(i)
        expect(card.locator('a')).to_have_attribute('href',item['speciesId']+'.html')
        expect(card).to_contain_text('原寸切り出しの縮小見本・未審査')
        self.assertTrue(card.locator('img').get_attribute('src').startswith('data:image/jpeg;base64,'))
       for w in (320,1280):
        page.set_viewport_size({'width':w,'height':844})
        self.assertTrue(page.evaluate('() => document.documentElement.scrollWidth<=innerWidth+2'),(topic['id'],w))
       summary.press('Enter')
       self.assertFalse(section.evaluate('(e)=>e.open'))
      inquiry=spec.get('habitatInquiries',[])
      self.assertEqual(r['habitatInquiries'],len(inquiry))
      expect(page.locator('.inquiry-link')).to_have_count(len(inquiry))
      for i,item in enumerate(inquiry):
       link=page.locator('.inquiry-link').nth(i)
       expect(link).to_have_attribute('href',item['speciesId']+'.html#inquiry-'+item['id'])
       expect(link).to_contain_text(item['predict'])
      if inquiry:
       # Actual offline file-to-file navigation using the generated fixture archive.
       target=root/'expanded';z.extractall(target)
       page.goto((target/'index.html').as_uri())
       page.locator('.inquiry-link').first.click()
       self.assertTrue(page.url.endswith('#inquiry-'+inquiry[0]['id']))
       expect(page.locator('#inquiry-'+inquiry[0]['id'])).to_be_visible()
      page.close()
      for row in r['items']:
       sid=row['speciesId'];page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda req:external.append(req.url) if req.url.startswith(('https:','http:')) else None)
       html=z.read(sid+'.html').decode();d=json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>',html,re.S).group(1))
       page.set_content(html,wait_until='load');expect(page.locator('#tabs button')).to_have_count(len(d['views']));expect(page.locator('#tabs [data-kind="whole"]')).to_have_count(1);expect(page.locator('#tabs [data-kind="crop"]')).to_have_count(len(row['nativeViews'])-1);expect(page.locator('#tabs [data-kind="dedicated"]')).to_have_count(len(row['dedicatedViews']));expect(page.locator('#parts button')).to_have_count(row['parts']);expect(page.locator('header a')).to_have_attribute('href','index.html')
       lessons=[x for x in inquiry if x['speciesId']==sid]
       expect(page.locator('#inquiries')).to_be_visible() if lessons else expect(page.locator('#inquiries')).to_be_hidden()
       for item in lessons:
        panel=page.locator('#inquiry-'+item['id']);part=next(p for p in d['parts'] if p['id']==item['partId']);source=next(s for s in d['sources'] if s['id']==part['source'])
        evidence=panel.locator('details');expect(evidence.locator('p').first).to_be_hidden()
        panel.locator('button').click();expect(page.locator('#description h3')).to_have_text(part['label']);expect(page.locator('#inquiryReturn')).to_have_attribute('href','#inquiry-'+item['id']);expect(page.locator('#viewport')).to_be_focused()
        summary=evidence.locator('summary');summary.focus();summary.press('Enter');expect(evidence).to_contain_text(part['detail']);expect(evidence.locator('p').first).to_be_visible();expect(evidence).to_contain_text(item['limit']);expect(evidence.locator('a')).to_have_attribute('href',source['url']);expect(panel).to_contain_text(item['transfer']);expect(page.locator('#score')).to_have_text('0 / 3')
        summary.press('Enter');expect(evidence.locator('p').first).to_be_hidden()
        for w in (320,1280):
         page.set_viewport_size({'width':w,'height':844});self.assertTrue(page.evaluate('() => document.documentElement.scrollWidth<=innerWidth+2'),(sid,w))
       for v in d['views']:
        raw=base64.b64decode(v['image'].split(',',1)[1]);x,y,w,h=v['box']
        if v.get('kind')=='dedicated-original':self.assertEqual(raw,dedicated[v['id']].read_bytes())
        else:
         with Image.open(io.BytesIO(raw)) as im:self.assertIsNone(ImageChops.difference(im.convert('RGB'),masters[sid].crop((x,y,x+w,y+h))).getbbox())
        page.locator('#tabs').get_by_role('button',name=v['title'],exact=True).click();expect(page.locator('#image')).to_have_js_property('naturalWidth',w)
        page.get_by_role('button',name='4倍',exact=True).click();expect(page.locator('#meta')).to_contain_text('4倍');page.get_by_role('button',name='1倍',exact=True).click()
        if v.get('kind')=='dedicated-original':
         expect(page.locator('#meta')).to_contain_text('独立生成・未審査の専用原画');expect(page.locator('.spot')).to_have_count(len(v['points']));
         for pid in v['points']:
          label=next(p['label'] for p in d['parts'] if p['id']==pid)
          page.locator('#parts button').filter(has_text=label).click();expect(page.locator('#description h3')).to_have_text(label)
          page.locator('#description').get_by_role('button',name='専用拡大原画を見る：'+v['title'],exact=True).click();expect(page.locator('#description h3')).to_have_text(label)
          expect(page.locator('#meta')).to_contain_text('独立生成・未審査の専用原画');page.locator('#plate').get_by_role('button',name=label,exact=True).click();expect(page.locator('#description h3')).to_have_text(label)
       if row['dedicatedViews']:
        page.locator('#compareToggle').click()
        for v in [v for v in d['views'] if v.get('kind')=='dedicated-original']:
         label=next(p['label'] for p in d['parts'] if p['id']==next(iter(v['points'])))
         page.locator('#parts button').filter(has_text=label).click()
         expect(page.locator('#comparePart')).to_contain_text(label)
         choice=page.locator('#compareOptions').get_by_role('button',name=v['title'],exact=True)
         choice.click()
         expect(choice).to_have_attribute('aria-pressed','true')
         expect(choice).to_be_focused()
         expect(page.locator('#comparePair figure')).to_have_count(2)
         expect(page.locator('#comparePair figure').last).to_contain_text('独立生成・未審査の専用原画')
         self.assertEqual(page.locator('#comparePair figure img').last.get_attribute('src'),v['image'])
         self.assertEqual(page.locator('#description h3').inner_text(),label)
        page.locator('#compareToggle').click()
        expect(page.locator('#compareBody')).to_be_hidden()
       for part in d['parts']:
        page.locator('#parts button').filter(has_text=part['label']).click();expect(page.locator('#description h3')).to_have_text(part['label'])
        page.get_by_role('button',name='くわしい',exact=True).click();expect(page.locator('#description')).to_contain_text(part['detail']);page.get_by_role('button',name='かんたん',exact=True).click()
       for i,q in enumerate(d['quiz']):
        page.locator('#quiz .choices button').nth(q['correct']).click();expect(page.locator('#score')).to_have_text(f'{i+1} / 3')
        if i<2:page.get_by_role('button',name='次の問題',exact=True).click()
       page.locator('#missions input').first.check();self.assertTrue(page.locator('#missions input').first.is_checked())
       for w in [320,390,768,1024,1440]:
        page.set_viewport_size({'width':w,'height':844});self.assertTrue(page.evaluate('() => document.documentElement.scrollWidth<=innerWidth+2'),(sid,w))
       page.close()
      self.assertEqual(errors,[]);self.assertEqual(external,[])
     finally:browser.close()
   for change,msg in [(lambda v:v.update(sha256='0'*64),'digest mismatch'),(lambda v:v.update(upscaled=True),'unapproved native'),(lambda v:v.update(points={'hindleg':[9999,0]}),'hotspot')]:
    bad=copy.deepcopy(spec);change(bad['dedicated'][0])
    with self.assertRaisesRegex(ValueError,msg):c.build(a,bad,first,root,template,root/'bad.zip')
   with self.assertRaisesRegex(ValueError,'digest mismatch or duplicate'):c.build(a,spec,first,root,template,root/'blocked.zip',{'revisionTrials':[{'variants':[{'sha256':spec['dedicated'][0]['sha256'],'status':'revision-required'}]}]})
   self.assertFalse((root/'bad.zip').exists());self.assertFalse((root/'blocked.zip').exists())
class DetailCollectionPhase56Test(DetailCollectionTest):
 spec_name='detail-collection-phase56.json'
 counts=(5,20,2,22,10,15)

class DetailCollectionPhase57Test(DetailCollectionTest):
 spec_name='detail-collection-phase57.json'
 counts=(8,32,2,34,16,24)

 def test_five_independent_details_can_coexist_with_provisional_crops(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td)
   a,spec,first,masters,existing=self.fixture(root)
   d=copy.deepcopy(first)
   used={d['masterSHA256']}
   for i in range(5):
    v=copy.deepcopy(spec['dedicated'][0])
    v['id']='test-macro-'+str(i);v['file']=v['id']+'.png'
    path=root/v['file'];Image.new('RGB',(1536,1024),(110+i*10,120,70)).save(path);v['sha256']=atlas.sha(path.read_bytes())
    result=c.add_dedicated(d,v,root,used)
    self.assertEqual(result['kind'],'dedicated-original')
    if i==2:self.assertEqual(len(d['views']),7)
   self.assertEqual(len(d['views']),9)
   v['id']='test-macro-six';v['file']=v['id']+'.png'
   path=root/v['file'];Image.new('RGB',(1536,1024),(181,122,70)).save(path);v['sha256']=atlas.sha(path.read_bytes())
   with self.assertRaisesRegex(ValueError,'too many dedicated'):
    c.add_dedicated(d,v,root,used)

class DetailCollectionPhase70Test(DetailCollectionTest):
 spec_name='detail-collection-phase70.json'
 counts=(14,56,10,58,28,42)

if __name__=='__main__':unittest.main()
