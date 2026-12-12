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
def validate_comparisons(plan,configs):
 if not isinstance(plan,list) or len(plan)>16:raise ValueError('invalid comparison plan')
 byid={c['speciesId']:{p['id'] for p in c['parts']} for c in configs};seen=set();endpoints=set()
 for row in plan:
  if not isinstance(row,dict) or not isinstance(row.get('id'),str) or not re.fullmatch(r'[a-z][a-z0-9-]*',row['id']) or row['id'] in seen:raise ValueError('invalid comparison id')
  if any(not isinstance(row.get(k),str) or not row[k].strip() for k in ('title','question','look')):raise ValueError('missing comparison text')
  items=row.get('items')
  if not isinstance(items,list) or len(items)!=2 or any(not isinstance(i,dict) or set(i)!= {'speciesId','partId'} or not all(isinstance(v,str) for v in i.values()) for i in items):raise ValueError('comparison needs two parts')
  if items[0]['speciesId']==items[1]['speciesId']:raise ValueError('comparison needs different species')
  for i in items:
   if i['partId'] not in byid.get(i['speciesId'],set()):raise ValueError('unknown comparison part')
  key=frozenset((i['speciesId'],i['partId']) for i in items)
  if key in endpoints:raise ValueError('duplicate comparison pair')
  endpoints.add(key);seen.add(row['id'])
 return plan

def preview_for_part(d,p):
 v=next(x for x in d['views'] if x['id']==p['view'])
 with Image.open(io.BytesIO(base64.b64decode(v['image'].split(',',1)[1]))) as im:
  im.thumbnail((480,360));b=io.BytesIO();im.convert('RGB').save(b,format='JPEG',quality=88)
 src=next(x for x in d['sources'] if x['id']==p['source'])
 return dict(name=d['name'],label=p['label'],meaning=p['meaning'],observe=p['observe'],source=src['label'],view=v['title'],image=base64.b64encode(b.getvalue()).decode())

def comparison_html(plan,previews):
 if not plan:return ''
 e=html.escape;sections=[]
 for row in plan:
  cards=[]
  for i in row['items']:
   p=previews[(i['speciesId'],i['partId'])]
   cards.append('<article class="compare-card"><img alt="'+e(p['name']+'｜'+p['view'],quote=True)+'" src="data:image/jpeg;base64,'+p['image']+'"><div><h3>'+e(p['name'])+'</h3><p><strong>'+e(p['label'])+'</strong></p><p>はたらき・観察：'+e(p['meaning'])+'</p><p>'+e(p['observe'])+'</p><p class="compare-meta">原寸切り出しの縮小見本・未審査｜参照：'+e(p['source'])+'</p><a class="compare-link" href="'+e(i['speciesId']+'.html',quote=True)+'">精密観察室でくわしく見る →</a></div></article>')
  sections.append('<details class="compare-topic" id="topic-'+e(row['id'],quote=True)+'"><summary>'+e(row['title'])+'</summary><p>'+e(row['question'])+'</p><div class="compare-grid">'+''.join(cards)+'</div><p class="compare-look">'+e(row['look'])+'</p></details>')
 return '<section class="compare-room" aria-labelledby="compare-heading"><h2 id="compare-heading">生き物のつくりを見比べる</h2><p>気になるテーマを選び、2種の部位を比べてみよう。画像は原寸切り出しの縮小見本で、尺度は統一されていません。生成画像は形態・権利審査前。図から分かることと資料で確認した事実を区別しよう。</p>'+''.join(sections)+'</section>'

def validate_inquiries(plan,configs):
 if not isinstance(plan,list) or len(plan)>20:raise ValueError('invalid inquiry plan')
 byid={c['speciesId']:c for c in configs};ids=set();endpoints=set()
 keys={'id','speciesId','partId','title','context','predict','limit','transfer'}
 for row in plan:
  if not isinstance(row,dict) or set(row)!=keys or any(not isinstance(v,str) or not v.strip() for v in row.values()):raise ValueError('invalid inquiry fields')
  if not re.fullmatch(r'[a-z][a-z0-9-]*',row['id']) or row['id'] in ids:raise ValueError('invalid inquiry id')
  cfg=byid.get(row['speciesId']);part=next((p for p in cfg['parts'] if p['id']==row['partId']),None) if cfg else None
  if part is None or not part.get('detail') or part.get('source') not in {s['id'] for s in cfg['sources']}:raise ValueError('unknown inquiry evidence')
  key=(row['speciesId'],row['partId'])
  if key in endpoints:raise ValueError('duplicate inquiry part')
  ids.add(row['id']);endpoints.add(key)
 return plan

def inquiry_index(plan,configs):
 if not plan:return ''
 e=html.escape;byid={c['speciesId']:c for c in configs};links=[]
 for row in plan:
  cfg=byid[row['speciesId']]
  links.append('<a class="inquiry-link" href="'+e(row['speciesId']+'.html#inquiry-'+row['id'],quote=True)+'"><strong>'+e(row['title'])+'</strong><span>'+e(cfg['name'])+'</span><span>'+e(row['predict'])+'</span><b>探究する →</b></a>')
 return '<section class="compare-room" aria-labelledby="inquiry-heading"><h2 id="inquiry-heading">くらしと体のつくりを考える</h2><p>予想、観察、資料、説明の順に探究しよう。答えを急がず、いつでも資料を見られます。点数や記録は保存しません。</p><div class="inquiry-grid">'+''.join(links)+'</div></section>'

def build(archive,spec,first,folder,template,out,registry=None):
 out=Path(out).resolve();folder=Path(folder)
 if out.exists() or ((ROOT/'data.mjs').is_file() and out.is_relative_to(ROOT)):raise ValueError('new private output required')
 if spec.get('schema')!=1 or spec.get('releaseAllowed') is not False:raise ValueError('draft collection required')
 configs=[first,*spec['configs']];ids=[x['speciesId'] for x in configs]
 if not 1<=len(ids)<=20 or len(set(ids))!=len(ids) or any(x.get('releaseAllowed') is not False for x in configs):raise ValueError('invalid collection')
 plan=validate_comparisons(spec.get('comparisonPairs',[]),configs)
 inquiries=validate_inquiries(spec.get('habitatInquiries',[]),configs)
 needed={(i['speciesId'],i['partId']) for row in plan for i in row['items']};previews={}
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
   d=json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>',p.read_text(encoding='utf-8'),re.S).group(1));d['collectionIndex']=True;d['habitatInquiries']=[x for x in inquiries if x['speciesId']==sid]
   details=[add_dedicated(d,v,folder,used) for v in extras if v['speciesId']==sid]
   for part in d['parts']:
    key=(sid,part['id'])
    if key in needed:previews[key]=preview_for_part(d,part)
   f=sid+'.html';files[f]=text.replace('__ATLAS_DATA__',payload(d)).encode();reports.append(dict(speciesId=sid,nativeViews=r['views'],dedicatedViews=details,parts=r['parts'],missions=r['missions'],quiz=r['quiz'],sha256=atlas.sha(files[f])))
   with Image.open(io.BytesIO(base64.b64decode(d['views'][0]['image'].split(',',1)[1]))) as im:
    im.thumbnail((480,360));b=io.BytesIO();im.convert('RGB').save(b,format='JPEG',quality=88);thumb=base64.b64encode(b.getvalue()).decode()
   cards.append('<a class="card" href="'+html.escape(f)+'"><img alt="" src="data:image/jpeg;base64,'+thumb+'"><div><h2>'+html.escape(d['name'])+'</h2><p>'+html.escape(d['scientific'])+'</p><p>全体図＋'+str(len(d['views'])-1)+'拡大図・'+str(len(d['parts']))+'部位｜専用原画候補 '+str(len(details))+'/3枚</p><strong>観察する →</strong></div></a>')
  compare_section=comparison_html(plan,previews);inquiry_section=inquiry_index(inquiries,configs)
  files['index.html']=('''<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'"><title>いのちの地図｜精密観察室</title><style>*{box-sizing:border-box}body{margin:0;background:#edf1ec;color:#193c34;font:16px/1.55 system-ui,sans-serif}header{background:#173c35;color:#fff9e8;padding:24px}main{max-width:1200px;margin:auto;padding:16px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:14px}.card{display:grid;gap:10px;color:inherit;text-decoration:none;background:white;border:1px solid #abbcb0;border-radius:14px;overflow:hidden}.card img{width:100%;height:230px;object-fit:contain;background:#fff4db}.card div{padding:0 14px 16px}.card h2{font-size:1.2rem}.card p{margin:6px 0}.card:focus-visible{outline:3px solid #b18339}.notice{padding:12px;background:#fff1d7;border-radius:10px}.compare-room{display:grid;gap:10px;margin:20px 0;padding:16px;background:#fff;border:1px solid #abbcb0;border-radius:14px}.compare-room h2,.compare-room h3,.compare-room p{margin:0}.compare-topic{border:1px solid #abbcb0;border-radius:10px;padding:8px;min-width:0}.compare-topic summary{min-height:48px;display:list-item;cursor:pointer;font-weight:700;padding:10px;color:#193c34}.compare-topic summary:focus-visible,.compare-link:focus-visible{outline:3px solid #b18339;outline-offset:2px}.compare-topic[open] summary{border-bottom:1px solid #abbcb0;margin-bottom:8px}.compare-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}.compare-card{border:1px solid #abbcb0;border-radius:10px;overflow:hidden;min-width:0}.compare-card img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:contain;background:#fff4db}.compare-card div{padding:12px;display:grid;gap:8px;overflow-wrap:anywhere}.compare-meta{font-size:.85rem;color:#38544a}.compare-link{display:block;min-height:48px;padding:10px;border:1px solid #8ba59a;border-radius:8px;color:#193c34;font-weight:700}.compare-look{padding:10px;background:#edf4ec;border-radius:8px}.inquiry-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:10px}.inquiry-link{display:grid;gap:6px;min-height:48px;border:1px solid #8ba59a;border-radius:10px;padding:12px;color:inherit;text-decoration:none;background:#edf4ec;overflow-wrap:anywhere}.inquiry-link:focus-visible{outline:3px solid #b18339;outline-offset:2px}.inquiry-link span{font-size:.9rem}.inquiry-link b{color:#28574a}@media(max-width:580px){.compare-room{padding:10px}.compare-grid{grid-template-columns:1fr}}</style><header><p>MANABITANE / PRIVATE ATLAS</p><h1>いのちの地図｜精密観察室</h1><p>からだのつくりを見つけ、意味とはたらきを考えよう。</p></header><main><p class="notice">制作試作・販売不可。全体画・元画素切り出しと独立生成原画を区別します。全画像の科学・権利審査は未完。記録は各ページ内のみで、移動するとリセットされます。</p>'''+inquiry_section+compare_section+'''<div class="cards">'''+''.join(cards)+'</div></main></html>').encode()
 report=dict(schema=1,mode='draft-not-for-sale',releaseAllowed=False,species=len(reports),nativeViews=sum(len(r['nativeViews']) for r in reports),dedicatedViews=sum(len(r['dedicatedViews']) for r in reports),parts=sum(r['parts'] for r in reports),missions=sum(r['missions'] for r in reports),quiz=sum(r['quiz'] for r in reports),comparisonPairs=len(plan),habitatInquiries=len(inquiries),items=reports,files=[dict(file=k,bytes=len(b),sha256=atlas.sha(b)) for k,b in sorted(files.items())])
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
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--archive',required=True,type=Path);p.add_argument('--dedicated-dir',required=True,type=Path);p.add_argument('--out',required=True,type=Path);p.add_argument('--spec',type=Path,default=HERE/'detail-collection-phase70.json');p.add_argument('--registry',type=Path,default=HERE/'editorial-review.json');a=p.parse_args();load=lambda path:json.loads(path.read_text(encoding='utf-8'));print(json.dumps(build(a.archive,load(a.spec),load(HERE/'detail-atlas.json'),a.dedicated_dir,HERE/'detail-atlas.html',a.out,load(a.registry)),ensure_ascii=False,indent=2))
