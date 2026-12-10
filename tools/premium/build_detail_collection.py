"""Build a private, multi-species detail atlas ZIP. No publication mode."""
import argparse,base64,copy,html,io,json,math,re,tempfile,zipfile
from pathlib import Path
from PIL import Image
import build_detail_atlas as atlas
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]

def payload(d):
 return json.dumps(d,ensure_ascii=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
def add_dedicated(d,v,folder,used):
 if not re.fullmatch(r'[a-z][a-z0-9-]*',v['id']) or v['id'] in {x['id'] for x in d['views']} or not v.get('title') or not v.get('note'):raise ValueError('invalid detail identity')
 if v.get('origin')!='gpt-images' or v.get('upscaled') is not False or v.get('scienceReview')!='pending' or v.get('rightsReview')!='pending':raise ValueError('unapproved native detail required')
 if v['source'] not in {s['id'] for s in d['sources']} or v['file']!=v['id']+'.png':raise ValueError('invalid detail source or filename')
 p=folder/v['file']
 if p.is_symlink() or not p.is_file() or p.stat().st_size>40_000_000:raise ValueError('private original missing or too large')
 raw=p.read_bytes();digest=atlas.sha(raw)
 if digest!=v['sha256'] or digest in used:raise ValueError('detail digest mismatch or duplicate')
 with Image.open(io.BytesIO(raw)) as im:
  if im.format!='PNG' or getattr(im,'is_animated',False) or im.width*im.height>30_000_000:raise ValueError('static native PNG required')
  im.load();w,h=im.size
 if [w,h]!=v['nativePixels'] or max(w,h)<1536 or atlas.ppi(w,h,126,84)<300:raise ValueError('dedicated detail resolution insufficient')
 points=v.get('points',{})
 if not points or not all(k in {p['id'] for p in d['parts']} and isinstance(q,list) and len(q)==2 and all(type(x) is int for x in q) and 0<=q[0]<w and 0<=q[1]<h for k,q in points.items()):raise ValueError('invalid dedicated hotspot coordinates')
 if sum(x.get('kind')=='dedicated-original' for x in d['views'])>=5 or len(d['views'])>=11:raise ValueError('too many dedicated detail views')
 used.add(digest);d['views'].append(dict(id=v['id'],title=v['title'],kind='dedicated-original',box=[0,0,w,h],points=points,note=v['note'],image='data:image/png;base64,'+base64.b64encode(raw).decode('ascii')))
 return dict(id=v['id'],kind='dedicated-original',nativePixels=[w,h],sha256=digest,placementPpi=atlas.ppi(w,h,126,84),scienceReview='pending',rightsReview='pending')
def build(archive,spec,first,folder,template,out,registry=None):
 out=Path(out).resolve();folder=Path(folder)
 if out.exists() or ((ROOT/'data.mjs').is_file() and out.is_relative_to(ROOT)):raise ValueError('new private output required')
 if spec.get('schema')!=1 or spec.get('releaseAllowed') is not False:raise ValueError('draft collection required')
 configs=[first,*spec['configs']];ids=[x['speciesId'] for x in configs]
 if not 1<=len(ids)<=20 or len(set(ids))!=len(ids) or any(x.get('releaseAllowed') is not False for x in configs):raise ValueError('invalid collection')
 extras=spec.get('dedicated',[])
 if any(v.get('speciesId') not in ids for v in extras):raise ValueError('unknown dedicated species')
 used={x['masterSHA256'] for x in configs}
 if registry:
  used.update(x['sha256'] for x in registry.get('drafts',[]));used.update(v['sha256'] for t in registry.get('revisionTrials',[]) for v in t.get('variants',[]) if v.get('status')=='revision-required')
 text=Path(template).read_text(encoding='utf-8');assert text.count('__ATLAS_DATA__')==1
 files={};reports=[];cards=[]
 with tempfile.TemporaryDirectory(prefix='inochi-detail-collection-') as td:
  for cfg in configs:
   sid=cfg['speciesId'];p=Path(td)/(sid+'.html');r=atlas.build(archive,cfg,template,p)
   d=json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>',p.read_text(encoding='utf-8'),re.S).group(1));d['collectionIndex']=True
   details=[add_dedicated(d,v,folder,used) for v in extras if v['speciesId']==sid]
   f=sid+'.html';files[f]=text.replace('__ATLAS_DATA__',payload(d)).encode();reports.append(dict(speciesId=sid,nativeViews=r['views'],dedicatedViews=details,parts=r['parts'],missions=r['missions'],quiz=r['quiz'],sha256=atlas.sha(files[f])))
   with Image.open(io.BytesIO(base64.b64decode(d['views'][0]['image'].split(',',1)[1]))) as im:
    im.thumbnail((480,360));b=io.BytesIO();im.convert('RGB').save(b,format='JPEG',quality=88);thumb=base64.b64encode(b.getvalue()).decode()
   cards.append('<a class="card" href="'+html.escape(f)+'"><img alt="" src="data:image/jpeg;base64,'+thumb+'"><div><h2>'+html.escape(d['name'])+'</h2><p>'+html.escape(d['scientific'])+'</p><p>全体図＋'+str(len(d['views'])-1)+'拡大図・'+str(len(d['parts']))+'部位｜専用原画候補 '+str(len(details))+'/3枚</p><strong>観察する →</strong></div></a>')
  files['index.html']=('''<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'"><title>いのちの地図｜精密観察室</title><style>*{box-sizing:border-box}body{margin:0;background:#edf1ec;color:#193c34;font:16px/1.55 system-ui,sans-serif}header{background:#173c35;color:#fff9e8;padding:24px}main{max-width:1200px;margin:auto;padding:16px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:14px}.card{display:grid;gap:10px;color:inherit;text-decoration:none;background:white;border:1px solid #abbcb0;border-radius:14px;overflow:hidden}.card img{width:100%;height:230px;object-fit:contain;background:#fff4db}.card div{padding:0 14px 16px}.card h2{font-size:1.2rem}.card p{margin:6px 0}.card:focus-visible{outline:3px solid #b18339}.notice{padding:12px;background:#fff1d7;border-radius:10px}</style><header><p>MANABITANE / PRIVATE ATLAS</p><h1>いのちの地図｜精密観察室</h1><p>からだのつくりを見つけ、意味とはたらきを考えよう。</p></header><main><p class="notice">制作試作・販売不可。全体画・元画素切り出しと独立生成原画を区別します。全画像の科学・権利審査は未完。記録は各ページ内のみで、移動するとリセットされます。</p><div class="cards">'''+''.join(cards)+'</div></main></html>').encode()
 report=dict(schema=1,mode='draft-not-for-sale',releaseAllowed=False,species=len(reports),nativeViews=sum(len(r['nativeViews']) for r in reports),dedicatedViews=sum(len(r['dedicatedViews']) for r in reports),parts=sum(r['parts'] for r in reports),missions=sum(r['missions'] for r in reports),quiz=sum(r['quiz'] for r in reports),items=reports,files=[dict(file=k,bytes=len(b),sha256=atlas.sha(b)) for k,b in sorted(files.items())])
 files['report.json']=(json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode();files['README.txt']='制作試作・販売不可。ZIPをすべて展開し、index.htmlを開く。原画は各HTML内に埋め込み済み。科学・権利審査未完。通信不要（資料リンクを開く場合を除く）。専用拡大原画は独立生成候補であり、実物の顕微鏡画像ではありません。'.encode()
 out.parent.mkdir(parents=True,exist_ok=True);created=False
 try:
  with out.open('xb') as f:
   created=True
   with zipfile.ZipFile(f,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for k,b in files.items():z.writestr(k,b)
  with zipfile.ZipFile(out) as z:
   if z.testzip() is not None or set(z.namelist())!=set(files) or any(atlas.sha(z.read(k))!=atlas.sha(b) for k,b in files.items()):raise ValueError('ZIP integrity failed')
 except BaseException:
  if created:out.unlink(missing_ok=True)
  raise
 return report
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--archive',required=True,type=Path);p.add_argument('--dedicated-dir',required=True,type=Path);p.add_argument('--out',required=True,type=Path);p.add_argument('--spec',type=Path,default=HERE/'detail-collection-phase62.json');p.add_argument('--registry',type=Path,default=HERE/'editorial-review.json');a=p.parse_args();load=lambda path:json.loads(path.read_text(encoding='utf-8'));print(json.dumps(build(a.archive,load(a.spec),load(HERE/'detail-atlas.json'),a.dedicated_dir,HERE/'detail-atlas.html',a.out,load(a.registry)),ensure_ascii=False,indent=2))
