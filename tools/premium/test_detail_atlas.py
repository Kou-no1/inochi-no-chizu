import copy, io, json, tempfile, unittest, zipfile
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright, expect
import build_detail_atlas as atlas

class DetailAtlasTest(unittest.TestCase):
    def fixture(self,root):
        cfg=json.loads((atlas.HERE/'detail-atlas.json').read_text(encoding='utf-8'))
        im=Image.new('RGB',(1536,1024),(230,220,193)); im.putpixel((540,685),(14,20,25))
        buf=io.BytesIO();im.save(buf,format='PNG');raw=buf.getvalue();cfg['masterSHA256']=atlas.sha(raw)
        sid=cfg['speciesId'];path='masters/'+sid+'.png'
        row={'id':sid,'master':path,'name':cfg['name'],'scientific':cfg['scientific'],'nativePixels':cfg['nativePixels'],'sha256':cfg['masterSHA256'],'origin':'gpt-images','upscaled':False,'scienceReview':{'status':'pending'},'rightsReview':{'status':'pending'}}
        a=root/'source.zip'
        with zipfile.ZipFile(a,'w') as z:
            z.writestr(path,raw);z.writestr('manifest.json',json.dumps({'volume':'vol01','publicationReview':{'status':'pending'},'items':[row]}))
        return a,cfg,raw,im
    def test_native_crop_build_and_browser(self):
        import base64,re
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);a,cfg,raw,im=self.fixture(root);before=a.read_bytes();prior=copy.deepcopy(cfg);out=root/'atlas.html';template=atlas.HERE/'detail-atlas.html'
            r=atlas.build(a,cfg,template,out)
            self.assertEqual(a.read_bytes(),before);self.assertEqual(cfg,prior);self.assertFalse(r['releaseAllowed']);self.assertEqual([v['placementPpi'] for v in r['views']],[309,472,401,507]);self.assertEqual((r['parts'],r['missions'],r['quiz']),(6,2,3))
            html=out.read_text(encoding='utf-8');data=json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>',html,re.S).group(1))
            for v in data['views']:
                b=base64.b64decode(v['image'].split(',',1)[1]);x,y,w,h=v['box']
                with Image.open(io.BytesIO(b)) as image:self.assertIsNone(ImageChops.difference(image.convert('RGB'),im.crop((x,y,x+w,y+h))).getbbox())
                if v['id']=='whole':self.assertEqual(b,raw)
            with self.assertRaisesRegex(ValueError,'new private output'):atlas.build(a,cfg,template,out)
            for mutate,err in [(lambda c:c['views'].pop(),'at least three'),(lambda c:c['parts'][0].update(point=[0,0]),'point outside'),(lambda c:c.update(masterSHA256='0'*64),'source master mismatch'),(lambda c:c.update(releaseAllowed=True),'draft config')]:
                bad=copy.deepcopy(cfg);mutate(bad)
                with self.assertRaisesRegex(ValueError,err):atlas.build(a,bad,template,root/'bad.html')
            with sync_playwright() as pw:
                browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
                try:
                    ctx=browser.new_context(viewport={'width':1280,'height':900},offline=True);p=ctx.new_page();errors=[];external=[]
                    p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:external.append(r.url) if r.url.startswith(('https:','http:')) else None)
                    p.set_content(html,wait_until='load');expect(p.locator('#image')).to_have_js_property('naturalWidth',1536);expect(p.locator('#tabs button')).to_have_count(4);expect(p.locator('.spot')).to_have_count(6)
                    for title,w in [('頭部・前胸',660),('後脚・遊泳毛',680),('上翅・縁取り',825)]:
                        p.get_by_role('button',name=title,exact=True).click();expect(p.locator('#image')).to_have_js_property('naturalWidth',w)
                    p.get_by_role('button',name='4倍',exact=True).click();expect(p.locator('#meta')).to_contain_text('4倍');self.assertTrue(p.locator('#viewport').evaluate('(e)=>e.scrollWidth>e.clientWidth'))
                    p.locator('#parts button').filter(has_text='遊泳用後脚').click();expect(p.locator('#image')).to_have_js_property('naturalWidth',680);expect(p.locator('#description')).to_contain_text('オール')
                    p.get_by_role('button',name='くわしい',exact=True).click();expect(p.locator('#description')).to_contain_text('面積');p.get_by_role('button',name='全体図',exact=True).click();p.locator('.spot').filter(has_text='5').click();expect(p.locator('#description')).to_contain_text('上翅');p.locator('#goDetail').click();expect(p.locator('#image')).to_have_js_property('naturalWidth',825)
                    # Observation mode is optional, transient and does not change source, selection or zoom.
                    p.get_by_role('button',name='全体図',exact=True).click()
                    p.get_by_role('button',name='4倍',exact=True).click()
                    selected=p.locator('#description h3').inner_text()
                    src=p.locator('#image').get_attribute('src')
                    toggle=p.locator('#markerToggle')
                    toggle.focus();toggle.press('Space')
                    expect(toggle).to_have_attribute('aria-pressed','false')
                    expect(toggle).to_be_focused()
                    expect(p.locator('.spot')).to_have_count(0)
                    expect(p.locator('#description h3')).to_have_text(selected)
                    expect(p.locator('#meta')).to_contain_text('4倍')
                    self.assertEqual(p.locator('#image').get_attribute('src'),src)
                    p.get_by_role('button',name='1倍',exact=True).click()
                    p.locator('#focusPart').click()
                    expect(p.locator('#meta')).to_contain_text('2倍')
                    expect(p.locator('#focusStatus')).to_contain_text(selected)
                    expect(p.locator('.spot')).to_have_count(0)
                    toggle.click();expect(toggle).to_have_attribute('aria-pressed','true')
                    expect(p.locator('.spot')).to_have_count(6)
                    for width in (320,1280):
                        p.set_viewport_size({'width':width,'height':844})
                        p.locator('#focusPart').click()
                        self.assertTrue(p.evaluate("""() => {const v=document.querySelector('#viewport').getBoundingClientRect(), s=document.querySelector('.spot[aria-pressed="true"]').getBoundingClientRect();const x=s.left+s.width/2,y=s.top+s.height/2;return x>=v.left-2&&x<=v.right+2&&y>=v.top-2&&y<=v.bottom+2}"""),str(width))
                    p.get_by_role('button',name='1倍',exact=True).click()
                    # Comparison stays optional and uses whole/crop when no independent detail exists.
                    toggle_cmp=p.locator('#compareToggle')
                    expect(toggle_cmp).to_have_attribute('aria-expanded','false')
                    expect(p.locator('#compareBody')).to_be_hidden()
                    toggle_cmp.press('Space')
                    expect(p.locator('#compareBody')).to_be_visible()
                    expect(p.locator('#comparePair figure')).to_have_count(2)
                    expect(p.locator('#comparePair')).to_contain_text('全体原画・同じ元画像')
                    expect(p.locator('#compareOptions button')).to_have_count(0)
                    selected=p.locator('#description h3').inner_text()
                    expect(p.locator('#comparePart')).to_contain_text(selected)
                    p.locator('#parts button').last.click()
                    expect(p.locator('#comparePart')).to_contain_text(p.locator('#description h3').inner_text())
                    for width in (320,1280):
                        p.set_viewport_size({'width':width,'height':844})
                        self.assertTrue(p.evaluate('() => document.documentElement.scrollWidth<=innerWidth+2'),str(width))
                    toggle_cmp.click()
                    expect(p.locator('#compareBody')).to_be_hidden()
                    expect(p.locator('#comparePair figure')).to_have_count(0)
                    p.locator('#missions input').first.check();self.assertTrue(p.locator('#missions input').first.is_checked())
                    p.get_by_role('button',name='前脚',exact=True).click();expect(p.locator('.feedback')).to_contain_text('もう一度');p.get_by_role('button',name='後脚',exact=True).click();expect(p.locator('#score')).to_have_text('1 / 3')
                    p.get_by_role('button',name='次の問題',exact=True).click();p.get_by_role('button',name='内側の翅などを守る',exact=True).click();p.get_by_role('button',name='次の問題',exact=True).click();p.get_by_role('button',name='断定せず追加資料で調べる',exact=True).click();expect(p.locator('#score')).to_have_text('3 / 3');p.get_by_role('button',name='最初から',exact=True).click();expect(p.locator('#score')).to_have_text('0 / 3')
                    for w in [320,390,768,1024,1440]:
                        p.set_viewport_size({'width':w,'height':844});self.assertTrue(p.evaluate('() => document.documentElement.scrollWidth<=innerWidth+2'),str(w))
                    self.assertEqual(errors,[]);self.assertEqual(external,[])
                finally:browser.close()
if __name__=='__main__':unittest.main()
