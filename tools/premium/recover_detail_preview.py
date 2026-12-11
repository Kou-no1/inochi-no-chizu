"""Recover unchanged registered candidate PNGs from a trusted private preview."""
import argparse,base64,hashlib,io,json,re,zipfile
from html.parser import HTMLParser
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
HASH=re.compile(r'[a-f0-9]{64}')
MAX=100_000_000
KEYS=('file','sha256','nativePixels','origin','upscaled','scienceReview','rightsReview')

def sha(raw): return hashlib.sha256(raw).hexdigest()

class Preview(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True); self.images=[]
    def handle_starttag(self,tag,attrs):
        if tag=='img': self.images.append(dict(attrs).get('src',''))

def recover(preview,spec,record,out,private_root=None):
    preview=Path(preview);out=Path(out).resolve()
    root=Path(private_root).resolve() if private_root is not None else ROOT
    if out.exists() or out.is_relative_to(root): raise ValueError('new private output required')
    if preview.is_symlink() or not preview.is_file() or preview.stat().st_size>MAX: raise ValueError('invalid preview file')
    if spec.get('schema')!=1 or spec.get('releaseAllowed') is not False or record.get('schema')!=1 or record.get('releaseAllowed') is not False or record.get('mode')!='draft-not-for-sale': raise ValueError('draft-only records required')
    proof=record['preview'];raw=preview.read_bytes()
    if not HASH.fullmatch(proof['sha256']) or len(raw)!=proof['bytes'] or sha(raw)!=proof['sha256']: raise ValueError('preview hash or size mismatch')
    rows=spec['dedicated'];byhash={};names=set()
    for r in rows:
        name=r['file'];digest=r['sha256'];dims=r['nativePixels']
        if not re.fullmatch(r'[a-z][a-z0-9-]{0,79}\.png',name) or name in names or not HASH.fullmatch(digest) or digest in byhash or r['origin']!='gpt-images' or r['upscaled'] is not False or r['scienceReview']!='pending' or r['rightsReview']!='pending' or not isinstance(dims,list) or len(dims)!=2 or any(type(x) is not int or x<=0 for x in dims) or max(dims)<1536 or dims[0]*dims[1]>30_000_000: raise ValueError('invalid draft inventory')
        byhash[digest]=r;names.add(name)
    parser=Preview();parser.feed(raw.decode('utf-8'));parser.close()
    assets={};items=[]
    for src in parser.images:
        if not src.startswith('data:image/png;base64,'): raise ValueError('unexpected preview image')
        png=base64.b64decode(src.split(',',1)[1],validate=True);digest=sha(png);r=byhash.get(digest)
        if r is None or r['file'] in assets or len(png)>40_000_000: raise ValueError('unregistered or repeated image')
        with Image.open(io.BytesIO(png)) as im:
            if im.format!='PNG' or getattr(im,'is_animated',False) or list(im.size)!=r['nativePixels']: raise ValueError('original dimensions or format mismatch')
            im.load()
        assets[r['file']]=png;items.append({k:r[k] for k in KEYS}|{'bytes':len(png)})
    missing=sorted(names-set(assets))
    if len(assets)!=record['verifiedOriginals'] or len(names)!=record['registeredDedicated'] or missing!=sorted(record['missingDedicated']) or not assets: raise ValueError('preview inventory mismatch')
    manifest={'schema':1,'mode':'draft-not-for-sale','releaseAllowed':False,'items':items}
    out.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(out,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for name,png in assets.items(): z.writestr(name,png)
        z.writestr('candidate-manifest.json',json.dumps(manifest,ensure_ascii=False,indent=2))
        z.writestr('README.txt','Private recovery from a verified preview. Not the original ZIP. No publication or sale. All images remain unreviewed.')
    with zipfile.ZipFile(out) as z:
        if z.testzip() is not None or any(z.read(n)!=v for n,v in assets.items()) or json.loads(z.read('candidate-manifest.json'))!=manifest: raise ValueError('ZIP verification failed')
    return {'schema':1,'mode':'draft-not-for-sale','releaseAllowed':False,'sourcePreviewSHA256':proof['sha256'],'registeredDedicated':len(names),'recoveredDedicated':len(assets),'missingDedicated':missing,'items':items,'archive':out.name,'bytes':out.stat().st_size,'sha256':sha(out.read_bytes()),'scienceReview':'pending','rightsReview':'pending','wholeOriginalsChecked':False}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--preview',type=Path,required=True);p.add_argument('--spec',type=Path,required=True);p.add_argument('--record',type=Path,required=True);p.add_argument('--out',type=Path,required=True)
    a=p.parse_args();load=lambda x:json.loads(x.read_text(encoding='utf-8'))
    print(json.dumps(recover(a.preview,load(a.spec),load(a.record),a.out),ensure_ascii=False,indent=2))
