"""Read-only, draft-only offline specimen review bundle from verified historical or current snapshots."""
import argparse, copy, hashlib, io, json, re, zipfile, tempfile, shutil
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image, ImageChops
ROOT=Path(__file__).resolve().parents[2]
HERE=Path(__file__).resolve().parent

def sha(b): return hashlib.sha256(b).hexdigest()
def png(b):
    with Image.open(io.BytesIO(b)) as im:
        if im.format!='PNG' or getattr(im,'is_animated',False) or im.width*im.height>30_000_000: raise ValueError('static PNG required')
        im.load(); return im.convert('RGB')
def good_url(s):
    u=urlsplit(s); return u.scheme=='https' and bool(u.hostname) and not u.username and not u.password

def build(archive,queue,snapshot,template,out):
    archive,out=Path(archive).resolve(),Path(out).resolve()
    if out.exists() or ((ROOT/'data.mjs').is_file() and out.is_relative_to(ROOT)): raise ValueError('new private output path required')
    if not archive.is_file() or archive.stat().st_size>200_000_000: raise ValueError('invalid source archive')
    digest=sha(archive.read_bytes()); ref=snapshot['archive']
    if snapshot.get('releaseAllowed') is not False or digest!=ref['sha256'] or archive.stat().st_size!=ref['bytes']: raise ValueError('source archive differs from verified snapshot')
    if queue.get('releaseAllowed') is not False or queue.get('volume')!='vol01' or len(queue['items'])!=20: raise ValueError('draft review queue required')
    rows=copy.deepcopy(queue['items']); ids=[r['id'] for r in rows]
    if len(set(ids))!=20 or any(not re.fullmatch(r'[a-z][a-z0-9-]{0,79}',s) for s in ids): raise ValueError('invalid queue IDs')
    expected={r['id']:r for r in snapshot['items']}
    verified={r['id'] for r in rows if r['assetStatus']=='verified-private-candidate'}
    missing=sum(r['assetStatus']=='registered-master-not-recovered' for r in rows)
    remaining=sum(r['assetStatus']=='awaiting-independent-art' for r in rows)
    count=len(verified)
    if not 1<=count<=20 or len(expected)!=len(snapshot['items']) or set(expected)!=verified or count+missing+remaining!=20: raise ValueError('asset inventory differs')
    for key,value in (('verifiedMasters',count),('verifiedCrops',2*count)):
        if key in ref and ref[key]!=value: raise ValueError('archive counts differ')
    for r in rows:
        if not all(r.get(k) for k in ('name','scientific','rank','year','source','checkpoints')) or not all(good_url(u) for u in r['source']) or not all(c.get('status')=='pending' and c.get('label') for c in r['checkpoints']) or set(r['reviews'])!={'science','rights','physicalPrint','publication'} or set(r['reviews'].values())!={'pending'}: raise ValueError('invalid or approved queue item')
    with tempfile.TemporaryDirectory(prefix='inochi-review-') as td:
        stage=Path(td)/'stage';stage.mkdir(); assets={}
        with zipfile.ZipFile(archive) as z:
            names=z.namelist()
            if len(names)!=len(set(names)) or len(names)>150 or sum(i.file_size for i in z.infolist())>200_000_000 or z.testzip() is not None: raise ValueError('invalid source ZIP')
            manifest=json.loads(z.read('manifest.json')); items=manifest['items']
            if manifest.get('volume')!='vol01' or manifest.get('publicationReview',{}).get('status')!='pending' or len(items)!=count or {r['id'] for r in items}!=verified: raise ValueError('invalid source manifest')
            for r in items:
                sid=r['id']; e=expected[sid]; path='masters/'+sid+'.png';raw=z.read(path);im=png(raw)
                if r['master']!=path or sha(raw)!=r['sha256'] or sha(raw)!=e['sha256'] or list(im.size)!=r['nativePixels'] or list(im.size)!=e['nativePixels'] or r.get('origin')!='gpt-images' or r.get('upscaled') is not False or r.get('scienceReview',{}).get('status')!='pending' or r.get('rightsReview',{}).get('status')!='pending': raise ValueError('master mismatch '+sid)
                crops=[]; assets[path]=raw
                if len(r['observations'])!=2: raise ValueError('two crops required')
                for i,o in enumerate(r['observations'],1):
                    x,y,w,h=o['box']; n=f'{sid}-observation-{i}.png';b=z.read(n);crop=png(b)
                    if not all(type(k) is int for k in [x,y,w,h]) or min(x,y)<0 or min(w,h)<=0 or x+w>im.width or y+h>im.height or crop.size!=(w,h) or ImageChops.difference(crop,im.crop((x,y,x+w,y+h))).getbbox() is not None: raise ValueError('crop mismatch '+n)
                    assets[n]=b;crops.append({'path':n,'label':o['title'],'text':o['text'],'pixels':[w,h]})
                r0=next(x for x in rows if x['id']==sid); r0.update(master=path,sha256=sha(raw),nativePixels=list(im.size),crops=crops)
            if set(names)!=set(assets)|{'manifest.json','quality-report.json','README.txt'}: raise ValueError('unexpected source members')
        payload={'schema':1,'archiveSHA256':digest,'releaseAllowed':False,'reviewStatus':'pending','items':rows}
        content=json.dumps(payload,ensure_ascii=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
        html=Path(template).read_text(encoding='utf-8')
        if html.count('__REVIEW_DATA__')!=1: raise ValueError('invalid template')
        (stage/'review.html').write_text(html.replace('__REVIEW_DATA__',content),encoding='utf-8')
        (stage/'README.txt').write_text(f'いのちの地図｜原画確認室（制作試作・販売不可）\nZIPをすべて展開し、review.htmlをブラウザーで開きます。画像はローカルにあり、通信不要です。\n{count}種の原画・{2*count}部分図、元原画未取得{missing}種、独立原画未作成{remaining}種。\n照合メモはJSONで保存・再読込できます。科学・権利・印刷・販売承認にはなりません。\n原画や児童データに書き込みません。資料リンクは利用者が開く場合のみ通信します。\n',encoding='utf-8')
        for n,b in assets.items():
            p=stage/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
        report={'schema':1,'mode':'draft-not-for-sale','releaseAllowed':False,'archiveSHA256':digest,'registeredDrafts':count+missing,'verifiedMasters':count,'verifiedCrops':2*count,'remainingSpecies':remaining,'missingPrivateMasters':missing,'reviews':'pending','files':[{'file':p.relative_to(stage).as_posix(),'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in sorted(stage.rglob('*')) if p.is_file()]}
        (stage/'review-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        temp=Path(td)/'bundle.zip'
        with zipfile.ZipFile(temp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for p in sorted(stage.rglob('*')):
                if p.is_file(): z.write(p,p.relative_to(stage).as_posix())
        with zipfile.ZipFile(temp) as z:
            if z.testzip() is not None: raise ValueError('output CRC error')
            for r in report['files']:
                if sha(z.read(r['file']))!=r['sha256']: raise ValueError('output member hash mismatch')
        out.parent.mkdir(parents=True,exist_ok=True)
        with out.open('xb') as f, temp.open('rb') as src: shutil.copyfileobj(src,f)
    return report
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--archive',required=True,type=Path);p.add_argument('--queue',type=Path,default=HERE/'phase53-science-review-queue.json');p.add_argument('--snapshot',type=Path,default=HERE/'phase53-master-checks.json');p.add_argument('--template',type=Path,default=HERE/'reviewer.html');p.add_argument('--out',required=True,type=Path);a=p.parse_args()
    print(json.dumps(build(a.archive,json.loads(a.queue.read_text(encoding='utf-8')),json.loads(a.snapshot.read_text(encoding='utf-8')),a.template,a.out),ensure_ascii=False,indent=2))
