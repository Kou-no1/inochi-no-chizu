"""Build private, self-contained native-crop learning prototype. No release mode."""
import argparse, base64, copy, hashlib, io, json, math, re, zipfile
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image, ImageChops
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]

def sha(b): return hashlib.sha256(b).hexdigest()
def ppi(w,h,a,b): return math.floor(25.4/min(a/w,b/h))
def build(archive,config,template,out):
    out=Path(out).resolve(); archive=Path(archive)
    if out.exists() or ((ROOT/'data.mjs').is_file() and out.is_relative_to(ROOT)): raise ValueError('new private output required')
    if config.get('schema')!=1 or config.get('releaseAllowed') is not False or not re.fullmatch(r'[a-z][a-z0-9-]*',config['speciesId']): raise ValueError('draft config required')
    sid=config['speciesId']; d=copy.deepcopy(config)
    if archive.stat().st_size>200_000_000: raise ValueError('archive too large')
    with zipfile.ZipFile(archive) as z:
        if len(z.namelist())!=len(set(z.namelist())) or sum(i.file_size for i in z.infolist())>200_000_000 or z.testzip() is not None: raise ValueError('invalid archive')
        m=json.loads(z.read('manifest.json'));r=next(x for x in m['items'] if x['id']==sid);raw=z.read('masters/'+sid+'.png')
        if m['volume']!='vol01' or m['publicationReview']['status']!='pending' or r['scienceReview']['status']!='pending' or r['rightsReview']['status']!='pending' or r['origin']!='gpt-images' or r['upscaled'] is not False or r['master']!='masters/'+sid+'.png' or sha(raw)!=r['sha256'] or sha(raw)!=d['masterSHA256'] or r['name']!=d['name'] or r['scientific']!=d['scientific']: raise ValueError('source master mismatch')
        with Image.open(io.BytesIO(raw)) as im:
            if im.format!='PNG' or im.width*im.height>30_000_000 or getattr(im,'is_animated',False): raise ValueError('native PNG required')
            im.load();master=im.convert('RGB')
        w,h=master.size
        if [w,h]!=d['nativePixels'] or [w,h]!=r['nativePixels']:raise ValueError('native size mismatch')
        views=d['views'];ids={v['id'] for v in views}
        if not 4<=len(views)<=6 or len(ids)!=len(views) or views[0]['id']!='whole' or views[0]['box']!=[0,0,w,h]:raise ValueError('whole and at least three detail views required')
        boxes=set();metrics=[]
        for v in views:
            box=v['box']
            if len(box)!=4 or any(type(k) is not int for k in box):raise ValueError('invalid box')
            x,y,cw,ch=box
            if x<0 or y<0 or min(cw,ch)<=0 or x+cw>w or y+ch>h or tuple(box) in boxes:raise ValueError('invalid or repeated box')
            boxes.add(tuple(box)); density=ppi(cw,ch,126,84) if v['id']=='whole' else ppi(cw,ch,43,29)
            if density<300:raise ValueError('native placement below 300ppi')
            if v['id']=='whole':b=raw
            else:
                outbuf=io.BytesIO();crop=master.crop((x,y,x+cw,y+ch));crop.save(outbuf,format='PNG');b=outbuf.getvalue()
                with Image.open(io.BytesIO(b)) as c:
                    if ImageChops.difference(c.convert('RGB'),crop).getbbox() is not None:raise ValueError('crop pixel mismatch')
            v['image']='data:image/png;base64,'+base64.b64encode(b).decode('ascii');metrics.append({'id':v['id'],'pixels':[cw,ch],'placementPpi':density,'sha256':sha(b)})
    sources={s['id'] for s in d['sources']}
    for s in d['sources']:
        u=urlsplit(s['url'])
        if u.scheme!='https' or not u.hostname or u.username or u.password:raise ValueError('invalid source')
    parts=d['parts']
    if not parts or len({p['id'] for p in parts})!=len(parts):raise ValueError('invalid parts')
    for p in parts:
        v=next((v for v in views if v['id']==p['view'] and v['id']!='whole'),None)
        if not v or p['source'] not in sources or any(not p.get(k) for k in ('label','where','simple','detail','meaning','observe')):raise ValueError('invalid part')
        x,y,cw,ch=v['box'];px,py=p['point']
        if not (x<=px<=x+cw and y<=py<=y+ch):raise ValueError('point outside associated view')
    if any(not any(p['view']==v['id'] for p in parts) for v in views[1:]):raise ValueError('unlinked detail view')
    if len(d['missions'])<2 or len(d['quiz'])<2 or any(len(q['choices'])!=3 or type(q['correct']) is not int or not 0<=q['correct']<3 for q in d['quiz']):raise ValueError('invalid learning activity')
    text=Path(template).read_text(encoding='utf-8')
    if text.count('__ATLAS_DATA__')!=1:raise ValueError('invalid template')
    payload=json.dumps(d,ensure_ascii=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
    out.parent.mkdir(parents=True,exist_ok=True)
    with out.open('x',encoding='utf-8') as f:f.write(text.replace('__ATLAS_DATA__',payload))
    return {'mode':'draft-not-for-sale','releaseAllowed':False,'speciesId':sid,'views':metrics,'parts':len(parts),'missions':len(d['missions']),'quiz':len(d['quiz']),'bytes':out.stat().st_size,'sha256':sha(out.read_bytes())}
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--archive',type=Path,required=True);a.add_argument('--config',type=Path,default=HERE/'detail-atlas.json');a.add_argument('--template',type=Path,default=HERE/'detail-atlas.html');a.add_argument('--out',type=Path,required=True);p=a.parse_args();print(json.dumps(build(p.archive,json.loads(p.config.read_text(encoding='utf-8')),p.template,p.out),ensure_ascii=False,indent=2))
