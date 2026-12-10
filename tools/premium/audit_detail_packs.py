"""Read-only audit of private dedicated-detail PNG packs. Never authorizes release."""
import argparse,hashlib,io,json,re,zipfile
from pathlib import Path
from PIL import Image

HERE=Path(__file__).resolve().parent
ID=re.compile(r'[a-z][a-z0-9-]{0,79}')
HASH=re.compile(r'[a-f0-9]{64}')
LIMIT=200_000_000
MEMBER=40_000_000

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def expected_inventory(spec,first,registry):
    if spec.get('schema')!=1 or spec.get('releaseAllowed') is not False:
        raise ValueError('draft-only config required')
    if registry.get('volume')!='vol01':
        raise ValueError('wrong registry volume')
    configs=[first,*spec['configs']]
    species={c['speciesId']:c for c in configs}
    if len(species)!=len(configs) or not 1<=len(species)<=20:
        raise ValueError('invalid species inventory')
    excluded={c['masterSHA256'] for c in configs}
    excluded.update(x['sha256'] for x in registry.get('drafts',[]))
    excluded.update(v['sha256'] for t in registry.get('revisionTrials',[]) for v in t.get('variants',[]) if v.get('status')=='revision-required')
    if any(not isinstance(h,str) or not HASH.fullmatch(h) for h in excluded):
        raise ValueError('invalid excluded digest')
    expected={};digests=set()
    for row in spec.get('dedicated',[]):
        rid=row['id'];sid=row['speciesId'];name=row['file'];digest=row['sha256']
        if not ID.fullmatch(rid) or name!=rid+'.png' or name in expected or sid not in species or not HASH.fullmatch(digest) or digest in excluded|digests:
            raise ValueError('invalid or conflicting expected original')
        if row.get('origin')!='gpt-images' or row.get('upscaled') is not False or row.get('scienceReview')!='pending' or row.get('rightsReview')!='pending':
            raise ValueError('draft-only original required')
        dims=row['nativePixels']
        if not isinstance(dims,list) or len(dims)!=2 or any(type(x) is not int or x<=0 for x in dims) or max(dims)<1536 or dims[0]*dims[1]>30_000_000:
            raise ValueError('invalid expected dimensions')
        expected[name]=row;digests.add(digest)
    return expected,species,excluded

def audit(archives,spec,first,registry):
    expected,species,excluded=expected_inventory(spec,first,registry)
    if not 1<=len(archives)<=20:
        raise ValueError('1–20 private packs required')
    verified={};packs=[];repeats=0
    for archive in archives:
        path=Path(archive)
        if path.is_symlink() or not path.is_file() or path.stat().st_size>LIMIT:
            raise ValueError('private pack missing or oversized')
        with zipfile.ZipFile(path) as z:
            infos=z.infolist();names=[i.filename for i in infos]
            if not 2<=len(names)<=102 or len(names)!=len(set(names)) or sum(i.file_size for i in infos)>LIMIT or any(i.is_dir() or i.file_size>MEMBER for i in infos):
                raise ValueError('unsafe archive inventory')
            if 'candidate-manifest.json' not in names or any(n not in expected and n not in {'candidate-manifest.json','README.txt'} for n in names):
                raise ValueError('unexpected archive member')
            if z.testzip() is not None:
                raise ValueError('ZIP CRC mismatch')
            manifest=json.loads(z.read('candidate-manifest.json'))
            if manifest.get('schema')!=1 or manifest.get('mode')!='draft-not-for-sale' or manifest.get('releaseAllowed') is not False:
                raise ValueError('draft-only candidate manifest required')
            items=manifest.get('items')
            if not isinstance(items,list) or not items or any(not isinstance(x,dict) or not isinstance(x.get('file'),str) for x in items):
                raise ValueError('invalid candidate manifest')
            files=[x['file'] for x in items]
            if len(set(files))!=len(files) or set(files)!=set(names)-{'candidate-manifest.json','README.txt'}:
                raise ValueError('candidate inventory mismatch')
            for row in items:
                name=row['file'];wanted=expected[name];raw=z.read(name);digest=sha(raw)
                if digest in excluded or digest!=wanted['sha256'] or digest!=row.get('sha256') or type(row.get('bytes')) is not int or len(raw)!=row['bytes']:
                    raise ValueError('original digest or byte count mismatch: '+name)
                for k in ('nativePixels','origin','upscaled','scienceReview','rightsReview'):
                    if row.get(k)!=wanted[k] or (k=='upscaled' and row.get(k) is not False):
                        raise ValueError('candidate metadata mismatch: '+name)
                with Image.open(io.BytesIO(raw)) as im:
                    if im.format!='PNG' or getattr(im,'is_animated',False) or im.width*im.height>30_000_000 or list(im.size)!=wanted['nativePixels']:
                        raise ValueError('native PNG dimensions mismatch: '+name)
                    im.load()
                if name in verified:
                    repeats+=1
                else:
                    verified[name]={'file':name,'speciesId':wanted['speciesId'],'sha256':digest,'bytes':len(raw),'nativePixels':wanted['nativePixels'],'scienceReview':'pending','rightsReview':'pending'}
            packs.append({'file':path.name,'members':len(files),'archiveSHA256':sha(path.read_bytes())})
    coverage=[]
    for sid in species:
        registered=[name for name,row in expected.items() if row['speciesId']==sid]
        present=[name for name in registered if name in verified]
        coverage.append({'speciesId':sid,'registeredCandidates':len(registered),'verifiedPrivateFiles':len(present),'missingRegisteredFiles':[n for n in registered if n not in verified],'remainingToThree':max(0,3-len(registered))})
    return {'schema':1,'mode':'draft-not-for-sale','releaseAllowed':False,'registeredDedicated':len(expected),'verifiedDedicated':len(verified),'missingDedicated':sorted(set(expected)-set(verified)),'identicalOverlaps':repeats,'dedicatedInventoryComplete':set(verified)==set(expected),'wholeOriginalsChecked':False,'completeCollectionBuildVerified':False,'scienceReview':'pending','rightsReview':'pending','packs':packs,'items':list(verified.values()),'speciesCoverage':coverage}

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pack',type=Path,action='append',required=True)
    parser.add_argument('--spec',type=Path,default=HERE/'detail-collection-phase66.json')
    parser.add_argument('--first',type=Path,default=HERE/'detail-atlas.json')
    parser.add_argument('--registry',type=Path,default=HERE/'editorial-review.json')
    a=parser.parse_args()
    load=lambda p:json.loads(p.read_text(encoding='utf-8'))
    print(json.dumps(audit(a.pack,load(a.spec),load(a.first),load(a.registry)),ensure_ascii=False,indent=2))
