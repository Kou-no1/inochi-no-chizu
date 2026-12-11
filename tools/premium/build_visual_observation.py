"""Private A4 visual observation worksheets from audited dedicated PNG originals."""
import argparse,base64,html,json,zipfile
from pathlib import Path
from urllib.parse import urlsplit
from audit_detail_packs import audit,sha,expected_inventory,HERE

ROOT=HERE.parents[1]
CSS="""@page{size:A4 portrait;margin:0}
*{box-sizing:border-box}html,body{margin:0;background:white;color:#182d27;font:10pt/1.45 'Noto Sans CJK JP','BIZ UDPGothic',Meiryo,sans-serif}
.sheet{width:210mm;height:297mm;padding:12mm 14mm;position:relative;break-after:page;background:white;overflow:hidden}
.sheet:last-child{break-after:auto}h1,h2,p,figure{margin:0}h1{font-size:21pt;line-height:1.2;margin:2mm 0}h2{font-size:11pt;margin:0 0 1mm}
header{display:flex;justify-content:space-between;align-items:center;gap:3mm;border-bottom:1px solid #343e37;padding-bottom:2mm;font-size:9pt;font-weight:700}
.draft{border:1px solid #555;padding:1mm 2mm;color:#111}main{padding-top:2mm}
.intro{font-size:9pt;margin:1mm 0 2mm}.name{border-bottom:1px solid #777;padding:1mm 0;margin-bottom:2mm}
.art{display:grid;grid-template-columns:126mm minmax(0,1fr);gap:3mm;align-items:start}
.art img{display:block;width:126mm;height:84mm;object-fit:contain;border:0.2mm solid #888}
.prompt{border:0.2mm solid #777;padding:2mm;overflow-wrap:anywhere}.prompt ul{padding-left:4mm;margin:1mm 0}.prompt li{margin:1mm 0}
figcaption{font-size:8pt;margin:1mm 0 2mm}.steps{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin:2mm 0}
.panel{border:0.25mm solid #555;padding:2.5mm;min-width:0}.panel p{font-size:9pt}
.sketch{height:33mm;border:0.2mm dashed #777;margin-top:1mm}
.line{height:8mm;border-bottom:0.2mm solid #777}.wide{margin:2mm 0}
.source{font-size:8pt;overflow-wrap:anywhere;border-top:0.2mm solid #888;padding-top:1mm}.source p{margin:0.6mm 0}
footer{position:absolute;bottom:8mm;left:14mm;right:14mm;border-top:1px solid #555;padding-top:1mm;font-size:8pt;display:flex;justify-content:space-between;gap:2mm}
@media screen{body{background:#e5ece8}.sheet{margin:10px auto;box-shadow:0 2px 10px #0002}}
@media print{html,body{color:#111}.sheet{margin:0}.draft{color:#111}}
"""
def render(archives,spec,first,registry,out):
    out=Path(out).resolve()
    if out.exists() or out.is_relative_to(ROOT):
        raise ValueError("new private output required")
    report=audit(archives,spec,first,registry)
    expected,species,_=expected_inventory(spec,first,registry)
    verified={item["file"]:item for item in report["items"]}
    assets={}
    for archive in archives:
        with zipfile.ZipFile(archive) as z:
            for name in verified.keys() & set(z.namelist()):
                raw=z.read(name)
                if sha(raw)!=verified[name]["sha256"]:
                    raise ValueError("original changed after audit")
                assets.setdefault(name,raw)
    if set(assets)!=set(verified) or not assets:
        raise ValueError("verified originals required")
    e=lambda v:html.escape(str(v),quote=True)
    sheets=[];inventory=[]
    for name,row in expected.items():
        if name not in assets:
            continue
        cfg=species[row["speciesId"]]
        w,h=row["nativePixels"]
        # Contain preserves aspect ratio; the limiting physical dimension determines PPI.
        ppi=max(w*25.4/126,h*25.4/84)
        if ppi<300:
            raise ValueError("insufficient print resolution: "+name)
        parts={p["id"]:p for p in cfg["parts"]}
        sources={s["id"]:s for s in cfg["sources"]}
        points=row.get("points")
        if not isinstance(points,dict) or not points:
            raise ValueError("observation points required")
        prompts=[];refs=[]
        for pid,q in points.items():
            part=parts.get(pid)
            if not part or not isinstance(q,list) or len(q)!=2 or any(type(x) is not int for x in q) or not 0<=q[0]<w or not 0<=q[1]<h:
                raise ValueError("invalid observation point")
            prompts.append("<li>"+e(part["label"])+"："+e(part["observe"])+"</li>")
            if part["source"] not in refs:
                refs.append(part["source"])
        if row["source"] not in refs:
            refs.append(row["source"])
        source_html=[]
        for sid in refs:
            s=sources[sid];u=urlsplit(s["url"])
            if u.scheme!="https" or not u.hostname or u.username or u.password:
                raise ValueError("invalid observation source")
            source_html.append("<p>"+e(s["label"])+"｜"+e(s["url"])+"</p>")
        src="data:image/png;base64,"+base64.b64encode(assets[name]).decode("ascii")
        title=e(cfg.get("name",row["speciesId"]))+"｜"+e(row["title"])
        sheets.append(
            '<section class="sheet"><header><span>まなびたね｜いのちの地図　観察ワーク</span><span class="draft">制作試作・販売不可</span></header><main>'
            '<h1>'+title+'</h1><p class="intro">生成イラスト（科学・権利審査前）。絵で気づいたことと、資料で確かめたことを区別する。</p><p class="name">日付：　　　　　名前：</p>'
            '<div class="art"><figure><img alt="'+title+'" src="'+src+'" width="'+str(w)+'" height="'+str(h)+'"><figcaption>観察用原画・実物の縮尺ではありません。</figcaption></figure>'
            '<section class="prompt"><h2>01　どこを見る？</h2><ul>'+''.join(prompts)+'</ul><p>形・大きさの関係・模様を見つけよう。</p></section></div>'
            '<div class="steps"><section class="panel"><h2>02　見えたものを描く</h2><p>注目した部分をスケッチし、矢印や言葉を添えよう。</p><div class="sketch"></div></section>'
            '<section class="panel"><h2>03　資料で確かめる</h2><p>資料名・年・該当箇所、確認できた事実を書こう。</p><div class="line"></div><div class="line"></div><div class="line"></div><div class="line"></div></section></div>'
            '<section class="panel wide"><h2>04　考えをつなぐ</h2><p>体のつくりとくらしの関係について、予想と根拠を分けて書こう。</p><div class="line"></div><div class="line"></div></section>'
            '<section class="source"><h2>参考資料（大人と確認）</h2>'+''.join(source_html)+'<p>希少種を採取・捕獲せず、詳しい生息地点を探さない。生成画だけで種を同定しない。</p></section></main>'
            '<footer><span>内部確認用｜科学・権利審査前</span><span>'+e(row["id"])+' / '+str(len(sheets)+1)+'</span></footer></section>')
        inventory.append({"id":row["id"],"file":name,"sha256":sha(assets[name]),"nativePixels":[w,h],"conservativePpi":round(ppi,2)})
    page='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; connect-src \'none\'; base-uri \'none\'"><title>いのちの地図｜観察ワーク制作試作</title><style>'+CSS+'</style></head><body>'+''.join(sheets)+'</body></html>'
    out.parent.mkdir(parents=True,exist_ok=True)
    with out.open("x",encoding="utf-8") as f:
        f.write(page)
    return {"mode":"draft-not-for-sale","releaseAllowed":False,"pages":len(sheets),"items":inventory,"missingDedicated":report["missingDedicated"],"scienceReview":"pending","rightsReview":"pending","printReview":"pending","sha256":sha(out.read_bytes())}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--pack",action="append",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--spec",type=Path,default=HERE/"detail-collection-phase70.json")
    p.add_argument("--first",type=Path,default=HERE/"detail-atlas.json")
    p.add_argument("--registry",type=Path,default=HERE/"editorial-review.json")
    a=p.parse_args();load=lambda path:json.loads(path.read_text(encoding="utf-8"))
    print(json.dumps(render(a.pack,load(a.spec),load(a.first),load(a.registry),a.out),ensure_ascii=False,indent=2))
