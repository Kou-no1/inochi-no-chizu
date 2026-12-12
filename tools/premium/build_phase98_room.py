"""Integrate verified private review assets into a multi-species room."""
import argparse, base64, hashlib, io, json, re, zipfile
from pathlib import Path
from PIL import Image
HERE=Path(__file__).resolve().parent
BEETLE_SHA='3a2754d036eb2128120de77b14cbb56f6849fd876449dd94ba10e6e79540a0d8'
RECOVERED_SHA='412e69d747f0fd2e9a94003ae3e4e0ebe73293f5c59b25b90cd50d28497ca44a'
RABBIT_SHA='8ef474f224d39449bf26df56f931d355b83ec348393e01354f1dc5839b430472'
SPECIES=[('sharp-diving-beetle','シャープゲンゴロウモドキ','Dytiscus sharpi'),('amami-rabbit','アマミノクロウサギ','Pentalagus furnessi'),('japanese-ptarmigan','ライチョウ','Lagopus muta japonica'),('giant-salamander','オオサンショウウオ','Andrias japonicus')]
AWCC={'label':'環境省 奄美野生生物保護センター','url':'https://kyushu.env.go.jp/okinawa/awcc/animal.html'}
FOREST={'label':'九州森林管理局 アマミノクロウサギ','url':'https://www.rinya.maff.go.jp/kyusyu/keikaku/hogorin/kisyousyu/amaminokurousagi.html'}
PTARM={'label':'環境省 ライチョウ','url':'https://www.env.go.jp/nature/kisho/hogozoushoku/raicho.html'}
SALAM={'label':'国土交通省 オオサンショウウオの形態','url':'https://www.cgr.mlit.go.jp/ootagawa/Bio/amphi/index406.htm'}
RECOVERED=[
 ('rabbit-paw-original.png','amami-rabbit','paw','前脚・爪','爪の数・曲がり・脚との比率を資料と照合する。',['爪の数と形','前脚の比率','毛の分布'],[AWCC,FOREST],False,'d8ed813565c5061cc20fe283d5c07ecc48c029d16b02e8551cf753844df13c2b'),
 ('rabbit-fur-original.png','amami-rabbit','fur','体毛','色・毛の向き・質感を資料と照合する。',['毛色','毛の質感','毛の向き'],[AWCC,FOREST],False,'464a101c4aa3b12d699db628d0244667f1cd7f0c17d42dc9b9ca78a0b5237c25'),
 ('ptarmigan-feet-original.png','japanese-ptarmigan','feet','足・趾','哺乳類の足のように見える点を優先して検討する。',['趾の数','爪の数・形','羽毛の分布','足の比率'],[PTARM],True,'27c35aa488aa3d58a9a61e568ced2dd02aebb902725d5dff475daaa4ec58ac8a'),
 ('ptarmigan-head-original.png','japanese-ptarmigan','head','頭部・くちばし','くちばし先端と頭部の比率を再確認する。',['くちばしの先端','頭部の比率','眼と羽毛の位置'],[PTARM],True,'688ad16d2c35436c604d0e9871478257358e31eb1239a49108d95fb7b1d61112'),
 ('ptarmigan-plumage-original.png','japanese-ptarmigan','plumage','羽毛','羽毛の形と重なりを資料で確かめる。',['羽毛の形','色と季節','羽毛の重なり'],[PTARM],False,'9ee95811e8a6d417fa1359aa563c9394a491d056fb700db4ff05546b4cddd71e'),
 ('salamander-head-original.png','giant-salamander','head','頭部・口・眼','頭部の輪郭と眼・口の位置を照合する。',['口の位置と輪郭','眼の大きさ','皮膚の質感'],[SALAM],False,'39f737f80e1ab2f4a56a254fd301bbae65329d4646d1e7f89d81d55e1edb6e5f')]
RABBIT_CROPS=[('ear','耳',[535,8,540,350],'耳介の長さ・丸み・付け根','bb6e85de36bee6aa3713e1c739b9437f88df993ca4316bb9993b92d2133bb909'),('eye','眼',[430,285,400,360],'眼の大きさと頭部の比率','b7ef6f77302dc190b8493a4b151b1271deb643be6b84d0c03ab31a798e94fcc5'),('muzzle','鼻先',[92,475,400,365],'鼻面の長さ・輪郭','d5782a6ddfcfddf80d42199ad67b6b5ae8321d400b6d67c8d73c11a09af637dd')]
def sha(b):return hashlib.sha256(b).hexdigest()
def pinned(path,digest,limit=60_000_000):
    p=Path(path)
    if not p.is_file() or p.stat().st_size>limit:raise ValueError('input missing or oversized')
    b=p.read_bytes()
    if sha(b)!=digest:raise ValueError('input digest mismatch: '+p.name)
    return b
def png(raw,pixels):
    with Image.open(io.BytesIO(raw)) as im:
        if im.format!='PNG' or im.mode!='RGB' or list(im.size)!=pixels:raise ValueError('PNG format or dimensions')
        im.load();return im.copy()
def view(raw,ident,label,kind,question,file,pixels,digest,box=None):
    if sha(raw)!=digest:raise ValueError('image digest mismatch')
    png(raw,pixels)
    return dict(id=ident,label=label,kind=kind,question=question,file=file,pixels=pixels,sha256=digest,box=box,data='data:image/png;base64,'+base64.b64encode(raw).decode())
def room(species,ident,phase,title,status,observations,pending,sources,views,archive_sha,comparison=None):
    return dict(speciesId=species,id=species+'/'+ident,phase=phase,title=title,status=status,review=dict(observations=observations,pending=pending),sources=sources,views=views,comparison=comparison or [],archiveSha256=archive_sha)
def load_beetle(path):
    raw=pinned(path,BEETLE_SHA)
    m=re.search(rb'<script[^>]*id="payload"[^>]*>(.*?)</script>',raw,re.S)
    if not m:raise ValueError('missing prior payload')
    d=json.loads(m.group(1))
    if d['releaseAllowed'] is not False or d['mode']!='draft-not-for-sale' or len(d['rooms'])!=3:raise ValueError('invalid prior review')
    for r in d['rooms']:
        r['speciesId']='sharp-diving-beetle';r['id']='sharp-diving-beetle/'+r['id']
        for v in r['views']+r['comparison']:
            b=base64.b64decode(v['data'].split(',',1)[1],validate=True)
            if sha(b)!=v['sha256']:raise ValueError('prior image digest')
            png(b,v['pixels'])
    if sum(len(r['views'])+len(r['comparison']) for r in d['rooms'])!=15:raise ValueError('prior inventory')
    return d['rooms']
def load_rabbit(path):
    b=pinned(path,RABBIT_SHA);im=png(b,[1536,1024]);views=[view(b,'original','頭部専用原画','独立生成原画','耳・眼・鼻面の比率を確認する。','rabbit-head-phase92-original.png',[1536,1024],RABBIT_SHA)]
    for ident,label,box,question,digest in RABBIT_CROPS:
        x,y,w,h=box;crop=im.crop((x,y,x+w,y+h));buf=io.BytesIO();crop.save(buf,'PNG')
        views.append(view(buf.getvalue(),ident,label,'原画の切り出し',question,'rabbit-head-phase92-'+ident+'-crop.png',[w,h],digest,box))
    return room('amami-rabbit','head',92,'頭部・耳・眼','initial-review-only','頭部候補。元画素から3点を再切り出しし、既存台帳のPNGハッシュに一致。耳・眼・鼻面の比率と毛色は独立審査待ち。',['耳介の長さ・形','眼の比率','鼻面の形','毛色と毛の質感'],[FOREST,AWCC],views,RABBIT_SHA)
def load_recovered(path):
    b=pinned(path,RECOVERED_SHA);rooms=[]
    with zipfile.ZipFile(io.BytesIO(b)) as z:
        expected={r[0] for r in RECOVERED}|{'candidate-manifest.json','README.txt'}
        if len(z.namelist())!=len(expected) or set(z.namelist())!=expected or z.testzip() is not None:raise ValueError('recovered inventory')
        manifest=json.loads(z.read('candidate-manifest.json'));by_file={x['file']:x for x in manifest['items']}
        if manifest['releaseAllowed'] is not False or manifest['mode']!='draft-not-for-sale' or len(by_file)!=6:raise ValueError('recovered status')
        for file,species,ident,title,note,pending,sources,rev,digest in RECOVERED:
            a=by_file[file];raw=z.read(file)
            if a['sha256']!=digest or len(raw)!=a['bytes'] or a['origin']!='gpt-images' or a['upscaled'] is not False or any(a[k]!='pending' for k in ('scienceReview','rightsReview')):raise ValueError('recovered record')
            v=view(raw,'original','専用原画','独立生成原画',note,file,a['nativePixels'],digest)
            rooms.append(room(species,ident,78,title,'revision-required' if rev else 'initial-review-only',note,pending,sources,[v],RECOVERED_SHA))
    return rooms
def build(beetle,rabbit,recovered,out,template):
    out=Path(out).resolve();root=HERE.parents[1]
    if out.exists() or out.is_relative_to(root):raise ValueError('new private output outside repository required')
    rooms=load_beetle(beetle)+[load_rabbit(rabbit)]+load_recovered(recovered)
    views=[v for r in rooms for v in r['views']+r['comparison']]
    if len(rooms)!=10 or len({r['id'] for r in rooms})!=10 or len(views)!=25 or len({v['sha256'] for v in views})!=25:raise ValueError('room or view inventory')
    species=[dict(id=i,name=n,scientific=s,rooms=sum(r['speciesId']==i for r in rooms)) for i,n,s in SPECIES]
    payload=dict(schema=2,mode='draft-not-for-sale',releaseAllowed=False,species=species,rooms=rooms)
    t=Path(template).read_text(encoding='utf-8')
    if t.count('__ROOM_DATA__')!=1:raise ValueError('template placeholder')
    with out.open('x',encoding='utf-8') as f:f.write(t.replace('__ROOM_DATA__',json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')))
    return dict(schema=1,phase=98,mode=payload['mode'],releaseAllowed=False,species=species,rooms=len(rooms),views=len(views),originals=11,nativeCrops=14,inputs=dict(beetle=BEETLE_SHA,rabbit=RABBIT_SHA,recovered=RECOVERED_SHA),file=out.name,bytes=out.stat().st_size,sha256=sha(out.read_bytes()),scienceReview='pending',rightsReview='pending',publicationReview='pending')
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ('beetle','rabbit','recovered','out'):p.add_argument('--'+arg,type=Path,required=True)
    p.add_argument('--template',type=Path,default=HERE/'phase98-room.html');a=p.parse_args()
    print(json.dumps(build(a.beetle,a.rabbit,a.recovered,a.out,a.template),ensure_ascii=False,indent=2))
