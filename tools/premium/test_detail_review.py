import base64,copy,io,json,re,tempfile,unittest,zipfile,hashlib
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright,expect
from build_detail_review import render

class DetailReviewTest(unittest.TestCase):
    def test_private_sheet(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td)
            buf=io.BytesIO();Image.new('RGB',(1536,1024),(80,130,200)).save(buf,format='PNG');raw=buf.getvalue()
            entry=dict(id='test-eye',speciesId='a',title='目の拡大',file='test-eye.png',sha256=hashlib.sha256(raw).hexdigest(),nativePixels=[1536,1024],origin='gpt-images',upscaled=False,scienceReview='pending',rightsReview='pending',points={'eye':[500,300]},source='s',note='形態の独立審査前')
            missing=dict(entry,id='test-missing',file='test-missing.png',sha256='3'*64)
            first=dict(speciesId='a',name='試験種',masterSHA256='1'*64,parts=[dict(id='eye',label='目',observe='位置を探す',detail='形を確認',source='s')],sources=[dict(id='s',label='資料',url='https://example.org/reference')])
            spec=dict(schema=1,releaseAllowed=False,configs=[],dedicated=[entry,missing]);registry=dict(volume='vol01',drafts=[],revisionTrials=[])
            manifest=dict(schema=1,mode='draft-not-for-sale',releaseAllowed=False,items=[{k:entry[k] for k in ('file','sha256','nativePixels','origin','upscaled','scienceReview','rightsReview')}|{'bytes':len(raw)}])
            pack=root/'pack.zip'
            with zipfile.ZipFile(pack,'w') as z:z.writestr(entry['file'],raw);z.writestr('candidate-manifest.json',json.dumps(manifest))
            before=pack.read_bytes();out=root/'review.html'
            r=render([pack],spec,first,registry,out)
            self.assertEqual(r['verifiedDedicated'],1);self.assertEqual(r['missingDedicated'],['test-missing.png']);self.assertFalse(r['releaseAllowed']);self.assertEqual(before,pack.read_bytes())
            text=out.read_text(encoding='utf-8')
            self.assertEqual(base64.b64decode(re.search(r'data:image/png;base64,([^"]+)',text).group(1)),raw)
            with self.assertRaisesRegex(ValueError,'new private output'):render([pack],spec,first,registry,out)
            bad=copy.deepcopy(spec);bad['dedicated'][0]['points']['eye']=[9999,0]
            with self.assertRaisesRegex(ValueError,'invalid review point'):render([pack],bad,first,registry,root/'bad.html')
            self.assertFalse((root/'bad.html').exists())
            with sync_playwright() as pw:
                b=pw.chromium.launch(headless=True,args=['--no-sandbox'])
                try:
                    p=b.new_page(offline=True,viewport={'width':320,'height':844})
                    requests=[];p.on('request',lambda req:requests.append(req.url) if req.url.startswith(('http:','https:')) else None)
                    p.goto(out.as_uri())
                    expect(p.locator('.review')).to_have_count(1);expect(p.locator('.missing')).to_have_count(1);expect(p.locator('.overlay')).to_be_hidden()
                    expect(p.get_by_role('navigation',name='原本検査済み').locator('a')).to_have_attribute('href','#art-test-eye')
                    expect(p.get_by_role('navigation',name='原本未取得').locator('a')).to_have_attribute('href','#art-test-missing')
                    p.get_by_role('navigation',name='原本検査済み').locator('a').focus()
                    p.get_by_role('navigation',name='原本検査済み').locator('a').press('Enter')
                    self.assertTrue(p.url.endswith('#art-test-eye'))
                    expect(p.locator('#art-test-eye')).to_have_count(1)
                    p.locator('.overlay-toggle').focus();p.locator('.overlay-toggle').press('Space');expect(p.locator('.overlay')).to_be_visible()
                    expect(p.locator('.review a[target="_blank"]')).to_have_attribute('href','https://example.org/reference')
                    expect(p.locator('.review-notes')).to_have_count(1)
                    expect(p.locator('.missing .review-notes')).to_have_count(0)
                    expect(p.locator('.review-notes input[type=checkbox]')).to_have_count(5)
                    check=p.get_by_label('形態：資料・実物との一致を確認したか')
                    check.focus();check.press('Space');expect(check).to_be_checked()
                    expect(p.locator('.review .state')).to_contain_text('科学・権利審査前')
                    memo=p.get_by_label('資料の該当箇所・気になる形態・修正案')
                    memo.fill('形態要確認')
                    p.locator('.review .back-index').click()
                    self.assertTrue(p.url.endswith('#review-index'))
                    expect(memo).to_have_value('形態要確認')
                    p.emulate_media(media='print')
                    expect(p.locator('.review .paper-lines')).to_be_visible()
                    expect(memo).to_be_hidden()
                    expect(p.locator('.review-nav')).to_be_hidden()
                    p.emulate_media(media='screen')
                    self.assertTrue(p.evaluate("() => !document.querySelector('form') && !document.querySelector('script')"))
                    self.assertTrue(p.evaluate('() => document.documentElement.scrollWidth<=innerWidth+2'));self.assertEqual(requests,[])
                finally:b.close()
if __name__=='__main__':unittest.main()
