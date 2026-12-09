"""Read-only candidate ZIP audit. Reports integrity, never scientific or release approval."""
import argparse
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path, PurePosixPath
from PIL import Image, ImageChops

LIMIT = 200_000_000
MEMBER_LIMIT = 40_000_000
ROOT = Path(__file__).resolve().parents[2]
ID = re.compile(r'[a-z][a-z0-9-]{0,79}')
DIGEST = re.compile(r'[a-f0-9]{64}')

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def png(raw):
    with Image.open(io.BytesIO(raw)) as im:
        if im.format != 'PNG' or getattr(im, 'is_animated', False) or im.width * im.height > 30_000_000:
            raise ValueError('static PNG required within pixel budget')
        im.load()
        return im.convert('RGB')

def audit(archive, registry):
    archive = Path(archive)
    if not archive.is_file() or archive.stat().st_size > LIMIT:
        raise ValueError('archive missing or exceeds limit')
    if registry.get('volume') != 'vol01':
        raise ValueError('wrong editorial volume')
    drafts = registry.get('drafts', [])
    known = {d['id']: d for d in drafts}
    if len(known) != len(drafts) or not 1 <= len(known) <= 20:
        raise ValueError('invalid editorial IDs')
    digests = {d['sha256'] for d in drafts}
    if len(digests) != len(drafts) or any(not DIGEST.fullmatch(s) for s in digests):
        raise ValueError('invalid editorial digests')
    blocked = {v['sha256'] for t in registry.get('revisionTrials', []) for v in t.get('variants', []) if v.get('status') == 'revision-required'}
    if blocked & digests:
        raise ValueError('blocked hash registered as master')
    with zipfile.ZipFile(archive) as z:
        infos = z.infolist()
        names = [i.filename for i in infos]
        if len(names) > 150 or len(names) != len(set(names)) or sum(i.file_size for i in infos) > LIMIT:
            raise ValueError('unsafe archive inventory')
        for i in infos:
            p = PurePosixPath(i.filename)
            if p.is_absolute() or '..' in p.parts or '\\' in i.filename or i.is_dir() or i.file_size > MEMBER_LIMIT:
                raise ValueError('unsafe archive member')
        if z.testzip() is not None:
            raise ValueError('archive CRC mismatch')
        m = json.loads(z.read('manifest.json'))
        if m.get('volume') != 'vol01' or m.get('publicationReview', {}).get('status') != 'pending':
            raise ValueError('draft-only manifest required')
        rows = m.get('items', [])
        if not 1 <= len(rows) <= 20 or len({r['id'] for r in rows}) != len(rows):
            raise ValueError('invalid manifest IDs')
        allowed = {'manifest.json', 'quality-report.json', 'README.txt'}
        actual = []
        for r in rows:
            sid = r['id']
            if not ID.fullmatch(sid) or sid not in known:
                raise ValueError('unregistered master: ' + sid)
            d = known[sid]
            if d.get('status') != 'draft-created' or d.get('scienceReview') != 'pending' or d.get('rightsReview') != 'pending' or r.get('origin') != 'gpt-images' or r.get('upscaled') is not False or r.get('revisionRequired', False) is not False or r.get('scienceReview', {}).get('status') != 'pending' or r.get('rightsReview', {}).get('status') != 'pending':
                raise ValueError('draft-only master required: ' + sid)
            path = 'masters/' + sid + '.png'
            if r.get('master') != path:
                raise ValueError('unexpected master path: ' + sid)
            allowed.add(path)
            raw = z.read(path)
            digest = sha(raw)
            if digest in blocked or digest != d['sha256'] or digest != r['sha256'] or len(raw) != d['bytes']:
                raise ValueError('master hash or size mismatch: ' + sid)
            im = png(raw)
            if list(im.size) != r['nativePixels'] or list(im.size) != d['nativePixels']:
                raise ValueError('master dimensions mismatch: ' + sid)
            observations = r.get('observations', [])
            if not isinstance(observations, list) or not 1 <= len(observations) <= 4:
                raise ValueError('observation count mismatch: ' + sid)
            crops = []
            for n, ob in enumerate(observations, 1):
                box = ob['box']
                if len(box) != 4 or any(type(v) is not int for v in box):
                    raise ValueError('invalid observation box')
                x,y,w,h = box
                if x < 0 or y < 0 or w <= 0 or h <= 0 or x+w > im.width or y+h > im.height:
                    raise ValueError('observation outside master')
                name = sid + '-observation-' + str(n) + '.png'
                allowed.add(name)
                crop_raw = z.read(name)
                crop = png(crop_raw)
                if crop.size != (w,h) or ImageChops.difference(crop, im.crop((x,y,x+w,y+h))).getbbox() is not None:
                    raise ValueError('crop pixel mismatch: ' + name)
                crops.append({'file': name, 'sha256': sha(crop_raw), 'pixels': [w,h]})
            actual.append({'id':sid,'sha256':digest,'bytes':len(raw),'nativePixels':list(im.size),'crops':crops})
        if set(names) != allowed:
            raise ValueError('unexpected or missing archive members')
    present = {r['id'] for r in actual}
    return {'schema':1,'status':'draft-not-for-sale','releaseAllowed':False,'archiveSHA256':sha(archive.read_bytes()),'registeredDrafts':len(known),'verifiedMasters':len(actual),'verifiedCrops':sum(len(r['crops']) for r in actual),'missingPrivateMasters':sorted(set(known)-present),'blockedTrialCount':len(blocked),'items':actual,'scienceReview':'pending','rightsReview':'pending','publicationReview':'pending'}

if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--archive',type=Path,required=True)
    p.add_argument('--registry',type=Path,default=Path(__file__).with_name('editorial-review.json'))
    p.add_argument('--out',type=Path,required=True)
    a=p.parse_args()
    if a.out.resolve().is_relative_to(ROOT) or a.out.exists():
        raise ValueError('new private report path required')
    report=audit(a.archive,json.loads(a.registry.read_text(encoding='utf-8')))
    with a.out.open('x',encoding='utf-8') as f:json.dump(report,f,ensure_ascii=False,indent=2)
    print(json.dumps({k:v for k,v in report.items() if k!='items'},ensure_ascii=False))
