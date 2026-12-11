"""Private visual comparison worksheets. Only audited, matching dedicated originals."""
import argparse,base64,html,json,re,zipfile
from pathlib import Path
from urllib.parse import urlsplit
from audit_detail_packs import audit,sha,expected_inventory,HERE

ROOT=HERE.parents[1]
CSS="""@page{size:A4 portrait;margin:0}
*{box-sizing:border-box}html,body{margin:0;background:white;color:#182d27;font:10pt/1.4 'Noto Sans CJK JP','BIZ UDPGothic',Meiryo,sans-serif}
.sheet{width:210mm;height:297mm;padding:12mm 14mm;position:relative;overflow:hidden;break-after:page;background:white}
.sheet:last-child{break-after:auto}h1,h2,h3,p,figure{margin:0}h1{font-size:21pt;line-height:1.2;margin:2mm 0}h2{font-size:11pt;margin:0 0 1mm}h3{font-size:11pt;margin:0 0 1mm}
header{display:flex;justify-content:space-between;gap:3mm;border-bottom:1px solid #444;padding-bottom:2mm;font-size:9pt;font-weight:700}
.draft{border:1px solid #555;padding:1mm 2mm;color:#111}.intro{font-size:9pt;margin:1mm 0 2mm}
.name{border-bottom:1px solid #777;padding:1mm 0;margin-bottom:2mm}
.question{padding:2mm;border-left:1mm solid #555;margin:2mm 0;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4mm}
.picture{min-width:0;border:0.25mm solid #777;padding:2mm;overflow-wrap:anywhere}
.picture img{display:block;width:84mm;height:56mm;object-fit:contain;margin:0 auto}
figcaption{font-size:8pt;margin:1mm 0}.caption{font-size:9pt}
.panel{border:0.25mm solid #555;padding:2mm;margin:2mm 0;min-width:0}
.panel p{font-size:9pt}.line{height:7mm;border-bottom:0.2mm solid #777}
.sketch{height:20mm;border:0.2mm dashed #888;margin:1mm 0}
.source{font-size:7.8pt;overflow-wrap:anywhere;border-top:0.2mm solid #888;padding-top:1mm}.source p{margin:0.5mm 0}
footer{position:absolute;bottom:8mm;left:14mm;right:14mm;border-top:1px solid #555;padding-top:1mm;font-size:8pt;display:flex;justify-content:space-between;gap:2mm}
@media screen{body{background:#e5ece8}.sheet{margin:10px auto;box-shadow:0 2px 10px #0002}}
@media print{html,body{color:#111}.sheet{margin:0}}
"""

def validate_plan(plan,expected,species):
    if plan.get("schema")!=1 or plan.get("releaseAllowed") is not False:
        raise ValueError("private draft comparison plan required")
    rows=plan.get("pairs")
    if not isinstance(rows,list) or not 1<=len(rows)<=20:
        raise ValueError("comparison inventory required")
    byid={v["id"]:v for v in expected.values()};seen=set();endpoints=set();result=[]
    for row in rows:
        rid=row.get("id")
        if not isinstance(rid,str) or not re.fullmatch(r"[a-z][a-z0-9-]{0,79}",rid) or rid in seen:
            raise ValueError("invalid comparison id")
        for key,limit in (("title",40),("question",130),("limit",130)):
            val=row.get(key)
            if not isinstance(val,str) or not val.strip() or len(val)>limit:
                raise ValueError("invalid comparison text")
        items=row.get("items")
        if not isinstance(items,list) or len(items)!=2:
            raise ValueError("two parts required")
        resolved=[]
        for item in items:
            if not isinstance(item,dict) or set(item)!={"artId","partId"} or not all(isinstance(x,str) for x in item.values()):
                raise ValueError("invalid comparison item")
            art=byid.get(item["artId"])
            if art is None:
                raise ValueError("unknown original")
            cfg=species[art["speciesId"]];pid=item["partId"]
            part=next((x for x in cfg["parts"] if x["id"]==pid),None)
            q=art.get("points",{}).get(pid)
            w,h=art["nativePixels"]
            if part is None or not isinstance(q,list) or len(q)!=2 or any(type(x) is not int for x in q) or not 0<=q[0]<w or not 0<=q[1]<h:
                raise ValueError("original does not contain requested observation part")
            source=next((s for s in cfg["sources"] if s["id"]==part["source"]),None)
            art_source=next((s for s in cfg["sources"] if s["id"]==art["source"]),None)
            for s in (source,art_source):
                if s is None:
                    raise ValueError("missing comparison source")
                u=urlsplit(s["url"])
                if u.scheme!="https" or not u.hostname or u.username or u.password:
                    raise ValueError("invalid comparison source")
            resolved.append((art,cfg,part,source,art_source))
        if resolved[0][0]["speciesId"]==resolved[1][0]["speciesId"]:
            raise ValueError("comparison requires different species")
        key=frozenset((a["speciesId"],b["id"]) for a,_,b,_,_ in resolved)
        if key in endpoints:
            raise ValueError("duplicate comparison pair")
        seen.add(rid);endpoints.add(key);result.append((row,resolved))
    return result

def render(archives,spec,first,registry,plan,out):
    out=Path(out).resolve()
    if out.exists() or out.is_relative_to(ROOT):
        raise ValueError("new private output required")
    expected,species,_=expected_inventory(spec,first,registry)
    resolved=validate_plan(plan,expected,species)
    report=audit(archives,spec,first,registry)
    verified={x["file"]:x for x in report["items"]};assets={}
    for archive in archives:
        with zipfile.ZipFile(archive) as z:
            for name in verified.keys() & set(z.namelist()):
                raw=z.read(name)
                if sha(raw)!=verified[name]["sha256"]:
                    raise ValueError("original changed after audit")
                assets.setdefault(name,raw)
    if set(assets)!=set(verified):
        raise ValueError("verified original missing after audit")
    e=lambda x:html.escape(str(x),quote=True)
    pages=[];ready=[];missing=[]
    for row,items in resolved:
        absent=[a["file"] for a,_,_,_,_ in items if a["file"] not in assets]
        if absent:
            missing.append({"id":row["id"],"missing":absent});continue
        pictures=[];refs=[];inventory=[]
        for n,(art,cfg,part,source,art_source) in enumerate(items,1):
            name=art["file"];w,h=art["nativePixels"]
            ppi=max(w*25.4/84,h*25.4/56)
            if ppi<300:
                raise ValueError("insufficient print resolution")
            title=e(cfg["name"])+"｜"+e(part["label"])
            image="data:image/png;base64,"+base64.b64encode(assets[name]).decode("ascii")
            pictures.append('<section class="picture"><h3>'+str(n)+'　'+title+'</h3><figure><img alt="'+title+'" src="'+image+'" width="'+str(w)+'" height="'+str(h)+'"><figcaption>生成原画・審査前／実寸ではない</figcaption></figure><p class="caption">'+e(part["observe"])+'</p><div class="sketch" aria-label="スケッチ欄"></div></section>')
            for s in (source,art_source):
                value=(cfg["name"],s["label"],s["url"])
                if value not in refs:
                    refs.append(value)
            inventory.append({"artId":art["id"],"partId":part["id"],"sha256":sha(assets[name]),"ppi":round(ppi,2)})
        sources=''.join("<p>"+e(n)+"｜"+e(label)+"："+e(url)+"</p>" for n,label,url in refs)
        pages.append('<section class="sheet"><header><span>まなびたね｜いのちの地図　比較ワーク</span><span class="draft">制作試作・販売不可</span></header><main><h1>'+e(row["title"])+'</h1><p class="intro">生成画は科学・権利審査前。画像の縮尺はそろえていません。資料で事実を確認しましょう。</p><p class="name">日付：　　　　　名前：</p><div class="question">'+e(row["question"])+'</div><div class="grid">'+''.join(pictures)+'</div><div class="grid"><section class="panel"><h2>共通するところ</h2><div class="line"></div><div class="line"></div></section><section class="panel"><h2>違うところ</h2><div class="line"></div><div class="line"></div></section></div><section class="panel"><h2>資料で確かめたこと・くらしとの関係</h2><p>資料名・根拠と自分の予想を分けて書く。</p><div class="line"></div><div class="line"></div></section><p class="intro">'+e(row["limit"])+'</p><section class="source"><h2>参考資料（大人と確認）</h2>'+sources+'<p>希少種を捕獲・採取しない。詳しい生息地点を探さない。生成画で種を同定しない。</p></section></main><footer><span>内部確認用｜科学・権利審査前</span><span>'+e(row["id"])+' / '+str(len(pages)+1)+'</span></footer></section>')
        ready.append({"id":row["id"],"items":inventory})
    result={"mode":"draft-not-for-sale","releaseAllowed":False,"pages":len(pages),"ready":ready,"missing":missing,"scienceReview":"pending","rightsReview":"pending","printReview":"pending"}
    if not pages:
        result["outputCreated"]=False
        return result
    page='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; connect-src \'none\'; base-uri \'none\'"><title>いのちの地図｜比較ワーク制作試作</title><style>'+CSS+'</style></head><body>'+''.join(pages)+'</body></html>'
    out.parent.mkdir(parents=True,exist_ok=True)
    with out.open("x",encoding="utf-8") as f:
        f.write(page)
    result.update(outputCreated=True,sha256=sha(out.read_bytes()))
    return result

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--pack",action="append",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--spec",type=Path,default=HERE/"detail-collection-phase70.json")
    p.add_argument("--first",type=Path,default=HERE/"detail-atlas.json")
    p.add_argument("--registry",type=Path,default=HERE/"editorial-review.json")
    p.add_argument("--plan",type=Path,default=HERE/"visual-comparison-plan.json")
    a=p.parse_args();load=lambda path:json.loads(path.read_text(encoding="utf-8"))
    print(json.dumps(render(a.pack,load(a.spec),load(a.first),load(a.registry),load(a.plan),a.out),ensure_ascii=False,indent=2))
