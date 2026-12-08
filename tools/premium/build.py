#!/usr/bin/env python3
"""Private production builder for Inochi no Chizu PREMIUM. Never uploads files."""
import argparse, base64, hashlib, html, json, math, re, shutil, tempfile
import fitz
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

LIMIT=48_000_000 # margin below note's documented 50 MB/file limit
DPI=300
VOLUME="日本の美しい希少生物20選"
FORMATS={"atlas":(210,297,126,84),"poster":(297,420,255,170),"cards":(210,297,78,52)}
OBSERVATION_BOXES={"inline":(43,29),"full-page":(64,44),"poster-study":(43,29)}
POSTER_LAYOUTS={"large":(255,170),"study":(126,84)}
OBSERVATION_FEATURES={"feather","fur","eye","scale","beak","foot","shell","skin","flower","leaf","stem","wing","antenna","other"}

def esc(v): return html.escape(str(v or ""),quote=True)
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def fit(w,h,boxw,boxh):
    scale=min(boxw/w,boxh/h)
    return w*scale,h*scale,25.4/scale

def approval(row,field):
    r=row.get(field,{})
    return r.get("status")=="approved" and all(isinstance(r.get(k),str) and r[k].strip() for k in ("reviewer","date","evidence"))

def read_plan(path, release=False):
    src=Path(path).read_text(encoding="utf-8").strip()
    prefix="export const premiumVolume = "
    if not src.startswith(prefix) or not src.endswith(";"):
        raise ValueError("unexpected premium plan format")
    plan=json.loads(src[len(prefix):-1])
    if plan.get("id")!="vol01" or len(plan.get("items",[]))!=20:
        raise ValueError("unexpected premium volume plan")
    ids=[row["id"] for row in plan["items"]]
    if len(set(ids))!=20:
        raise ValueError("duplicate editorial plan ID")
    if release:
        pending=[row["id"] for row in plan["items"] if row.get("status")=="revision-required"]
        if pending: raise ValueError("editorial revision required: "+", ".join(pending))
    return ids

def blocked_master_digests(registry_path=None):
    """Known revision-only trials may not enter any print or viewer manifest."""
    path=Path(registry_path) if registry_path else Path(__file__).with_name("editorial-review.json")
    if not path.is_file():
        if registry_path is not None: raise ValueError("revision registry not found")
        return set()
    registry=json.loads(path.read_text(encoding="utf-8"))
    blocked=set()
    for trial in registry.get("revisionTrials",[]):
        for variant in trial.get("variants",[]):
            if variant.get("status")!="revision-required": continue
            digest=variant.get("sha256")
            if not isinstance(digest,str) or not re.fullmatch(r"[a-f0-9]{64}",digest):
                raise ValueError("invalid revision registry digest")
            blocked.add(digest)
    return blocked

def inspect(manifest, root, release=False, catalog=None, plan=None):
    rows=manifest.get("items",[])
    if not rows or len(rows)>20 or len({r['id'] for r in rows})!=len(rows): raise ValueError("1–20 distinct catalog items required")
    if release and len(rows)!=20: raise ValueError("Vol.01 requires 20 approved items")
    if release and catalog is None: raise ValueError("release requires the current catalog")
    if release and (plan is None or [r["id"] for r in rows]!=list(plan)): raise ValueError("release requires the exact Vol.01 editorial plan in order")
    known={e["id"]:e for e in (catalog or [])}
    checked=[]
    master_hashes=set()
    blocked=blocked_master_digests()
    for r in rows:
        if r.get("revisionRequired",False) is not False or r.get("sha256") in blocked:
            raise ValueError("revision-only artwork is excluded: "+str(r.get("id")))
        if not re.fullmatch(r"[a-z][a-z0-9-]*",r['id']): raise ValueError("invalid id")
        if r.get('origin')!='gpt-images' or r.get('exhibit')!='endemic': raise ValueError("Vol.01 only accepts original endemic-specimen art")
        for k in ('name','scientific','rank','year','source','description','habitat','protection','master','sha256'):
            if not r.get(k): raise ValueError(f"{r['id']}: missing {k}")
        if not r['source'].startswith('https://'): raise ValueError('HTTPS source required')
        if len(r['description'])>180 or len(r['protection'])>130 or len(r['name'])>24 or len(r['habitat'])>50 or len(r['source'])>240: raise ValueError('text exceeds layout budget')
        if catalog is not None:
            e=known.get(r['id'])
            if not e or e.get('name')!=r['name'] or e.get('scientific')!=r['scientific'] or e.get('year')!=r['year'] or e.get('rank')!=r['rank'].split('｜')[0] or r['source'] not in (e.get('source'),e.get('assessmentSource')): raise ValueError('catalog identity or assessment differs: '+r['id'])
        p=(root/r['master']).resolve(); p.relative_to(root.resolve())
        if not p.is_file() or sha(p)!=r['sha256']: raise ValueError(f"{r['id']}: master digest mismatch")
        if r['sha256'] in master_hashes: raise ValueError('duplicate master image')
        master_hashes.add(r['sha256'])
        with Image.open(p) as im:
            im.verify()
        with Image.open(p) as im:
            if im.format!='PNG' or getattr(im,'is_animated',False): raise ValueError('static PNG master required')
            w,h=im.size
        if [w,h]!=r.get('nativePixels'): raise ValueError('declared and actual pixel dimensions differ')
        if r.get('upscaled') is not False: raise ValueError('native non-upscaled master declaration required')
        placements={k:fit(w,h,a,b) for k,(_,_,a,b) in FORMATS.items()}
        poster_layout=r.get("posterLayout","large")
        if not isinstance(poster_layout,str) or poster_layout not in POSTER_LAYOUTS:
            raise ValueError("invalid poster layout")
        placements["poster"]=fit(w,h,*POSTER_LAYOUTS[poster_layout])
        if 'cardDescription' in r and (not isinstance(r['cardDescription'],str) or not 1<=len(r['cardDescription'])<=80): raise ValueError('card description exceeds layout budget')
        observations=r.get('observations',[])
        if not isinstance(observations,list) or len(observations)>4: raise ValueError('at most four observation crops')
        layout=r.get('observationLayout','full-page' if len(observations)>2 else 'inline')
        if not isinstance(layout,str) or layout not in OBSERVATION_BOXES: raise ValueError('invalid observation layout')
        if layout=='inline' and len(observations)>2: raise ValueError('inline supports at most two observation crops')
        if layout=='full-page' and not observations: raise ValueError('full-page requires observation crops')
        if poster_layout=='study' and not observations: raise ValueError('study poster requires observation crops')
        if layout=='poster-study': raise ValueError('poster-study is reserved for poster placement')
        crop_ppis=[]
        poster_crop_ppis=[]
        seen_boxes=set()
        seen_titles=set()
        for ob in observations:
            if not isinstance(ob,dict) or not isinstance(ob.get('title'),str) or not 1<=len(ob['title'])<=20 or not isinstance(ob.get('text'),str) or not 1<=len(ob['text'])<=65: raise ValueError('invalid observation text')
            box=ob.get('box')
            if not isinstance(box,list) or len(box)!=4 or any(type(n)!=int for n in box): raise ValueError('invalid crop coordinates')
            x,y,cw,ch=box
            if min(x,y)<0 or min(cw,ch)<=0 or x+cw>w or y+ch>h: raise ValueError('observation crop outside native master')
            if not ob['title'].strip() or not ob['text'].strip(): raise ValueError('empty observation text')
            title=ob['title'].strip()
            if tuple(box) in seen_boxes or title in seen_titles: raise ValueError('duplicate observation crop or title')
            seen_boxes.add(tuple(box))
            seen_titles.add(title)
            if 'feature' in ob and (not isinstance(ob['feature'],str) or ob['feature'] not in OBSERVATION_FEATURES): raise ValueError('invalid observation feature')
            crop_ppis.append(fit(cw,ch,*OBSERVATION_BOXES[layout])[2])
            if poster_layout=='study': poster_crop_ppis.append(fit(cw,ch,*OBSERVATION_BOXES['poster-study'])[2])
        blockers=[]
        if any(ppi<DPI for ppi in crop_ppis): blockers.append('観察部分図の解像度不足')
        if any(ppi<DPI for ppi in poster_crop_ppis): blockers.append('A3観察ポスターの部分図解像度不足')
        if not approval(r,'scienceReview') or r.get('scienceReview',{}).get('independent') is not True: blockers.append('形態・分類の独立確認')
        if not approval(r,'rightsReview'): blockers.append('商用利用・第三者権利の確認')
        for k,(_,_,dpi) in placements.items():
            if dpi<DPI: blockers.append(f'{k} 解像度不足 ({math.floor(dpi)} ppi)')
        if release and blockers: raise ValueError(f"{r['id']}: "+' / '.join(blockers))
        checked.append({**r,'path':p,'width':w,'height':h,'placements':placements,'observationPpis':crop_ppis,'observationLayout':layout,'posterLayout':poster_layout,'posterObservationPpis':poster_crop_ppis,'blockers':blockers})
    if release and not approval(manifest,'publicationReview'): raise ValueError('publication approval not recorded')
    return checked

CSS='''*{box-sizing:border-box}html,body{margin:0;background:#fff;font-family:"Noto Sans CJK JP","BIZ UDPGothic",Meiryo,sans-serif;color:#213b3a}body{font-size:10pt;line-height:1.62}h1,h2,h3,p,figure{margin:0}h1,h2{font-family:"Noto Serif CJK JP",serif;font-weight:700;line-height:1.25}a{color:#355d53;text-decoration:none;overflow-wrap:anywhere}.page{position:relative;break-after:page;overflow:hidden;background:#fbf8ef}.page:last-child{break-after:auto}.inner{padding:15mm 17mm}.topline{display:flex;justify-content:space-between;gap:8mm;align-items:center;border-bottom:.35mm solid #b29a66;padding-bottom:3mm;font-size:9pt;letter-spacing:.08em;color:#35584f}.edition{font-weight:700;color:#836735;font-size:8pt;letter-spacing:.14em}.draft{background:#f7e7d8;color:#783f23;font-weight:700;padding:1.5mm 3mm;border:.25mm solid #c4a187;border-radius:1.5mm;letter-spacing:0;font-size:8pt}.name{font-size:31pt;letter-spacing:.045em}.latin{font:italic 12pt Georgia,serif;color:#49675e}.plate{margin:5mm auto 2mm;display:flex;align-items:center;justify-content:center}.plate img{display:block;object-fit:contain}.label{font-size:7.5pt;color:#655e4f;line-height:1.5}.factrow{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin:5mm 0}.factrow>div{border-top:.35mm solid #b29a66;padding:3mm 0 1mm}.factrow small{display:block;font-size:8pt;color:#6c735f}.factrow strong{font-size:12pt;color:#21483c}.details{display:grid;gap:3mm}.details h3{font-size:10pt;color:#806232;font-weight:700}.details p{font-size:10pt}.fine{font-size:7.3pt;color:#5b675e;line-height:1.5;overflow-wrap:anywhere}.bottom{position:absolute;bottom:9mm;left:17mm;right:17mm;border-top:.25mm solid #b9ae94;padding-top:2mm;display:flex;justify-content:space-between;gap:4mm;font-size:8pt;color:#617369}.cover{background:#193a39;color:#fff8e5}.cover .inner{padding:18mm 16mm}.cover .topline{color:#dfd3b0;border-color:#c1a673}.cover h1{font-size:34pt;letter-spacing:.04em;margin:10mm 0 2mm}.cover .premium{font:17pt Georgia,serif;letter-spacing:.25em;color:#e3c58b}.cover .subtitle{font-size:14pt;margin-top:6mm;color:#f0e2c2}.cover .cover-art{border:1mm double #d6bc86;padding:3mm;background:#fff9e8;border-radius:2mm;margin:7mm auto 4mm;width:max-content}.cover .bottom{color:#e2d6b6;border-color:#9f9d79}.cover-note{font-size:9pt;line-height:1.7;color:#e1d6bf}.poster .inner{padding:17mm 20mm}.poster .name{font-size:45pt;text-align:center;margin:12mm 0 2mm}.poster .latin{text-align:center;font-size:17pt}.poster .plate{margin:10mm auto 3mm}.poster .poster-copy{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-top:10mm;font-size:14pt}.poster .poster-copy h3{color:#806232;font-size:12pt;margin-bottom:2mm}.poster .poster-fine{margin-top:9mm}.poster .bottom{left:20mm;right:20mm}.cards{background:white}.cards .inner{padding:8mm 10mm}.cards .topline{margin-bottom:5mm}.cardgrid{display:grid;grid-template-columns:repeat(2,90mm);grid-auto-rows:125mm;gap:3mm 5mm}.cutcard{border:.35mm dashed #8c967e;padding:4mm;display:flex;flex-direction:column;min-height:0;background:#fbf8ef;overflow:hidden}.cardhead{background:#264b43;color:#ffedc8;margin:-4mm -4mm 3mm;padding:2mm 4mm;display:flex;justify-content:space-between;font-size:8pt;letter-spacing:.1em}.cutcard h2{font-size:15pt;margin-top:2mm}.cutcard .latin{font-size:8pt}.cutcard .plate{margin:2mm auto}.cutcard .label{font-size:6.5pt}.cutcard .cardfacts{margin:2mm 0;font-size:9pt;line-height:1.45}.cutcard .fine{margin-top:auto;font-size:6.3pt}.cardback{border:.35mm dashed #8c967e;background:#faf7ee;padding:6mm;font-size:10pt}.cardback h2{font-size:15pt;margin:2mm 0 4mm}.line{border-bottom:.25mm solid #b1b8ab;height:9mm}.smallprint{font-size:7pt;margin-top:4mm;color:#53665b}.obs-panel{border:.25mm solid #d6cbb0;background:#f3efe4;border-radius:2mm;padding:2.5mm}.obs-grid{display:grid;grid-template-columns:1fr 1fr;gap:2mm;margin:2mm 0}.obs-card{display:flex;align-items:center;gap:2mm;min-width:0}.obs-card img{display:block;object-fit:contain;border:.2mm solid #d6cbb0}.obs-card strong{display:block;font-size:9pt;color:#21483c}.obs-card p{font-size:8.2pt;line-height:1.4}.obs-panel>.label{font-size:6.8pt}'''
CSS+='''.obs-plate .name{font-size:26pt;margin-top:5mm}.obs-intro{margin:3mm 0 5mm;font-size:10pt}.obs-page-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4mm}.obs-page-card{border:.3mm solid #c7b991;background:#fffdf5;border-radius:2mm;padding:3mm;min-height:72mm;display:flex;flex-direction:column;gap:1.5mm;min-width:0}.obs-page-card figure{height:44mm;display:flex;align-items:center;justify-content:center;background:#f3efe4}.obs-page-card img{display:block;object-fit:contain}.obs-page-card strong{font-size:11pt;color:#21483c}.obs-page-card p{font-size:9pt;line-height:1.5;overflow-wrap:anywhere}.obs-page-card .label{font-size:7pt;color:#655e4f}.obs-page-foot{margin-top:5mm;border-top:.25mm solid #d6cbb0;padding-top:3mm}.obs-page-foot p{margin-bottom:2mm}'''
CSS+='''.study-poster .name{font-size:36pt;margin:9mm 0 2mm;text-align:center}.study-poster .latin{text-align:center;font-size:15pt}.study-poster .study-plate{display:grid;grid-template-columns:126mm minmax(0,1fr);gap:9mm;align-items:center;margin:10mm 0 8mm}.study-poster .study-plate figure{margin:0}.study-poster .study-plate img{margin:auto}.study-poster .study-summary{display:grid;gap:5mm;min-width:0;font-size:12pt}.study-poster .study-summary h3,.study-poster .study-details h3{font-size:13pt;color:#806232;margin-bottom:1mm}.study-poster .study-details{border:.35mm solid #c7b991;padding:5mm;background:#f3efe4;border-radius:2mm}.study-poster .study-crops{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4mm;margin:3mm 0}.study-poster .study-crops .obs-page-card{min-height:49mm;gap:1.2mm;padding:2.5mm}.study-poster .study-crops .obs-page-card figure{height:29mm}.study-poster .study-crops .obs-page-card p{font-size:10pt}.study-poster .study-crops .obs-page-card .label{font-size:8pt}.study-poster .study-protection{margin-top:6mm;border-top:.3mm solid #b29a66;padding-top:4mm;font-size:12pt}.study-poster .study-fine{margin-top:4mm}.study-poster .bottom{left:20mm;right:20mm}'''
def label(r,fmt,draft):
    return f'GPT Imagesによる生成画 / 実物写真ではありません / {r["width"]}×{r["height"]} px / 配置時 約{math.floor(r["placements"][fmt][2])} ppi'+(' / 形態確認前・販売不可' if draft else '')
def pic(r,fmt):
    w,h,_=r['placements'][fmt]
    data=base64.b64encode(r['path'].read_bytes()).decode()
    return f'<img alt="{esc(r["name"])}の生成画" src="data:image/png;base64,{data}" style="width:{w:.3f}mm;height:{h:.3f}mm">'
def observation_cards(r,layout):
    """Crop only the original private master; never invent a detail or resample."""
    import io
    cards=[]
    with Image.open(r['path']) as im:
        for i,ob in enumerate(r.get('observations',[]),1):
            x,y,cw,ch=ob['box']; w,h,ppi=fit(cw,ch,*OBSERVATION_BOXES[layout])
            buf=io.BytesIO(); im.crop((x,y,x+cw,y+ch)).save(buf,format='PNG')
            data=base64.b64encode(buf.getvalue()).decode()
            img=f'<img src="data:image/png;base64,{data}" alt="{esc(ob["title"])}の原画部分図" style="width:{w:.3f}mm;height:{h:.3f}mm">'
            if layout in ('full-page','poster-study'):
                cards.append(f'<article class="obs-page-card"><figure>{img}</figure><strong>{i:02d}｜{esc(ob["title"])}</strong><p>{esc(ob["text"])}</p><p class="label">{cw}×{ch} px / 配置時 約{math.floor(ppi)} ppi</p></article>')
            else:
                cards.append(f'<div class="obs-card">{img}<div><strong>{esc(ob["title"])}</strong><p>{esc(ob["text"])}</p></div></div>')
    return ''.join(cards)

def observation_panel(r):
    if not r.get('observations'):
        return '<div style="border:.25mm solid #d6cbb0;background:#f3efe4;border-radius:2mm;padding:3mm"><h3>観察のヒント</h3><p>形・色・模様のうち、気になった特徴を資料で確かめてみよう。どんな環境に暮らすのかも考えてみよう。</p></div>'
    if r['observationLayout']=='full-page':
        return '<div class="obs-panel"><h3>精密観察ページへ</h3><p>次のページで、原画の部分図と観察のポイントを比べよう。</p></div>'
    return '<div class="obs-panel"><h3>観察のポイント</h3><div class="obs-grid">'+observation_cards(r,'inline')+'</div><p class="label">原画の一部を切り出した部分図。別画像の生成や画素の拡大は行っていません。</p></div>'

def observation_plate(r,draft,number):
    return (header(draft,f'DETAIL PLATE {number:02d}')+
        '<h1 class="name">精密観察｜'+esc(r['name'])+'</h1><p class="latin">'+esc(r['scientific'])+'</p>'+
        '<p class="obs-intro">形・色・模様をじっくり見て、生き物の特徴を資料と照らし合わせよう。</p>'+
        '<div class="obs-page-grid">'+observation_cards(r,'full-page')+'</div>'+
        '<div class="obs-page-foot"><p class="fine">GPT Imagesによる生成画の部分図です。実物写真ではありません。原画から切り出したネイティブ画素を使用し、別画像の生成・画素の拡大は行っていません。'+('形態確認前・販売不可。' if draft else '')+'</p>'+
        source(r)+'<p class="fine">絵だけで野生の生き物を同定したり、採取・捕獲したりしないでください。</p></div>'+
        footer(f'{number:02d} / DETAIL',draft))

def study_poster(r,draft,number):
    return (header(draft,'A3 / STUDY POSTER')+
        '<h1 class="name">'+esc(r['name'])+'</h1><p class="latin">'+esc(r['scientific'])+'</p>'+
        '<div class="study-plate"><figure class="plate">'+pic(r,'poster')+'</figure>'+
        '<div class="study-summary"><div><h3>どんな生き物？</h3><p>'+esc(r['description'])+'</p></div>'+
        '<div><h3>すみか・評価</h3><p>'+esc(r['habitat'])+'<br>'+esc(r['rank'])+'（'+esc(r['year'])+'年）</p></div></div></div>'+
        '<p class="label">'+esc(label(r,'poster',draft))+' / 全身画は最大126mmの配置枠を使用</p>'+
        '<div class="study-details"><h3>細部をじっくり観察しよう</h3><div class="study-crops">'+observation_cards(r,'poster-study')+'</div>'+
        '<p class="label">原画から切り出した部分図。画素は追加せず、同じ原画の特徴を資料と照合します。</p></div>'+
        '<div class="study-protection"><h3>いのちを守るために</h3><p>'+esc(r['protection'])+'</p></div>'+
        '<div class="study-fine">'+source(r)+'<p class="fine">絵だけで種の同定や安全性の判断をせず、野生の生き物の捕獲・採取はしないでください。</p></div>'+
        footer(f'A3 / STUDY / {number:02d}',draft))

def header(draft,tag='PREMIUM / VOL.01'):
    return '<div class="topline"><span>まなびたね｜いのちの地図</span><span class="edition">'+esc(tag)+'</span>'+('<span class="draft">制作試作・販売不可</span>' if draft else '')+'</div>'
def footer(page,draft):
    return '<div class="bottom"><span>INOCHI NO CHIZU / NATURAL HISTORY</span><span>'+('監修前の制作見本　' if draft else '')+esc(page)+'</span></div>'
def source(r):
    return '<p class="fine">資料：<a href="'+esc(r['source'])+'">環境省などの種別資料</a>（評価 '+esc(r['year'])+'年）　'+esc(r['source'])+'</p>'
def doc(fmt,rows,draft):
    w,h,*_=FORMATS[fmt]; pages=[]
    def page(body,cls=''): return f'<section class="page {cls}"><div class="inner">{body}</div></section>'
    if fmt=='atlas':
        first=rows[0]
        pages.append(page(header(draft)+'<h1>いのちの地図</h1><div class="premium">PREMIUM</div><p class="subtitle">'+VOLUME+'<br>自然史図鑑 Vol.01</p><div class="cover-art">'+pic(first,'atlas')+'</div><p class="cover-note">'+('企画20種のうち '+str(len(rows))+'種の制作見本。公開・販売前の確認用。<br>生成画は実物写真ではありません。形態・利用条件は確認中です。' if draft else '日本の自然を、精密な博物画で学ぶ。')+'</p>'+footer('COVER',draft),'cover'))
        for i,r in enumerate(rows,1):
            body=header(draft,f'PLATE {i:02d}')+'<div style="margin-top:5mm"><h1 class="name">'+esc(r['name'])+'</h1><p class="latin">'+esc(r['scientific'])+'</p>'+('<p class="label">旧学名：'+esc(r['previousScientific'])+'</p>' if r.get('previousScientific') else '')+'</div><figure class="plate">'+pic(r,fmt)+'</figure><p class="label" style="text-align:center">'+esc(label(r,fmt,draft))+'</p><div class="factrow"><div><small>絶滅危惧の評価</small><strong>'+esc(r['rank'])+'</strong></div><div><small>すみか</small><strong>'+esc(r['habitat'])+'</strong></div></div><div class="details"><div><h3>どんな生き物？</h3><p>'+esc(r['description'])+'</p></div><div><h3>いのちを守るために</h3><p>'+esc(r['protection'])+'</p></div>'+observation_panel(r)+source(r)+'<p class="fine">野生の生き物は採取・捕獲しません。絵から種の同定や安全性の判断をしないでください。</p></div>'+footer(f'{i:02d}',draft)
            pages.append(page(body))
            if r['observationLayout']=='full-page':
                pages.append(page(observation_plate(r,draft,i),'obs-plate'))
    elif fmt=='poster':
        for i,r in enumerate(rows,1):
            if r['posterLayout']=='study':
                pages.append(page(study_poster(r,draft,i),'poster study-poster'))
                continue
            body=header(draft,'NATURAL HISTORY POSTER')+'<h1 class="name">'+esc(r['name'])+'</h1><p class="latin">'+esc(r['scientific'])+'</p><figure class="plate">'+pic(r,fmt)+'</figure><p class="label" style="text-align:center">'+esc(label(r,fmt,draft))+'</p><div class="poster-copy"><div><h3>生き物の特徴</h3><p>'+esc(r['description'])+'</p></div><div><h3>すみかと評価</h3><p>'+esc(r['habitat'])+'<br>'+esc(r['rank'])+'（'+esc(r['year'])+'年）</p></div></div><div class="poster-fine">'+source(r)+'<p class="fine">'+esc(r['protection'])+'</p></div>'+footer(f'A3 / {i:02d}',draft)
            pages.append(page(body,'poster'))
    else:
        for off in range(0,len(rows),4):
            cards=[]
            for i,r in enumerate(rows[off:off+4],off+1):
                cards.append('<article class="cutcard"><div class="cardhead"><span>発見カード</span><span>NO. '+str(i).zfill(2)+'</span></div><h2>'+esc(r['name'])+'</h2><p class="latin">'+esc(r['scientific'])+'</p><figure class="plate">'+pic(r,fmt)+'</figure><p class="label">'+esc(label(r,fmt,draft))+'</p><div class="cardfacts">'+esc(r['rank'])+'<br>'+esc(r['habitat'])+'<br>'+esc(r.get('cardDescription',r['description']))+'</div>'+source(r)+'</article>')
            if draft and len(cards)==1: cards.append('<article class="cardback"><span class="edition">OBSERVATION NOTE</span><h2>観察メモ</h2><p>葉や花の形で気づいたことを、資料を見て書こう。</p>'+('<div class="line"></div>'*5)+'<p class="smallprint">カードの形・文字サイズの確認用。生き物の同定や採取には使用しません。</p></article>')
            pages.append(page(header(draft,'COLLECTION CARDS')+'<div class="cardgrid">'+''.join(cards)+'</div><p class="smallprint">A4・100%で印刷。点線で切り取るカードです。'+('　制作見本' if draft else '')+'</p>','cards'))
    return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>いのちの地図 PREMIUM</title><style>@page{size:'+str(w)+'mm '+str(h)+'mm;margin:0}.page{width:'+str(w)+'mm;height:'+str(h)+'mm}'+CSS+'</style></head><body>'+''.join(pages)+'</body></html>',len(pages)

def pdf_min_ppi(path):
    values=[]
    with fitz.open(path) as pdf:
        for p in pdf:
            for i in p.get_image_info():
                b=fitz.Rect(i["bbox"])
                if b.width>0 and b.height>0: values.append(min(i["width"]*72/b.width,i["height"]*72/b.height))
    if not values: raise ValueError("PDF image missing")
    return min(values)

def check_pdf(path, pages, w, h):
    with fitz.open(path) as pdf:
        if len(pdf)!=pages: raise ValueError(f"{path.name}: expected {pages} pages, got {len(pdf)}")
        for p in pdf:
            if abs(p.rect.width-w/25.4*72)>1 or abs(p.rect.height-h/25.4*72)>1: raise ValueError('wrong PDF page dimensions')
        return len(pdf)

def split_pdf(path,pages,w,h):
    if path.stat().st_size<=LIMIT:
        return [(path,check_pdf(path,pages,w,h))]
    with fitz.open(path) as original:
        def part(start,end):
            dest=path.with_name(f"{path.stem}-{start+1:02d}-{end+1:02d}.pdf")
            with fitz.open() as d:
                d.insert_pdf(original,from_page=start,to_page=end,links=True)
                d.save(dest,garbage=4,deflate=True)
            if dest.stat().st_size<=LIMIT: return [(dest,check_pdf(dest,end-start+1,w,h))]
            dest.unlink()
            if start==end: raise ValueError('one page exceeds the attachment budget; review source encoding without upscaling')
            mid=(start+end)//2
            return part(start,mid)+part(mid+1,end)
        result=part(0,pages-1)
    path.unlink()
    return result

def read_catalog(path):
    src=Path(path).read_text(encoding='utf-8').strip()
    prefix='export const species = '
    if not src.startswith(prefix) or not src.endswith(';'): raise ValueError('unexpected catalog format')
    return json.loads(src[len(prefix):-1])

def build(manifest_path,out,release=False,browser_path=None,catalog_path=None,plan_path=None):
    manifest_path=Path(manifest_path).resolve(); out=Path(out).resolve()
    repo=Path(__file__).resolve().parents[2]
    if (repo/'data.mjs').is_file():
        if manifest_path.is_relative_to(repo) or out.is_relative_to(repo): raise ValueError('private input and output must be outside the public repository')
        catalog_path=catalog_path or repo/'data.mjs'
        plan_path=plan_path or repo/'premium-data.mjs'
    manifest=json.loads(manifest_path.read_text(encoding='utf-8'))
    rows=inspect(manifest,manifest_path.parent,release,read_catalog(catalog_path) if catalog_path else None,read_plan(plan_path,release=True) if release and plan_path else None)
    if (repo/'data.mjs').is_file() and any(r['path'].is_relative_to(repo) for r in rows): raise ValueError('private masters must be outside the public repository')
    if out.exists() and any(out.iterdir()): raise ValueError('Output directory must be empty')
    out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='inochi-premium-') as td:
        temp=Path(td); results=[]
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=browser_path,headless=True,args=['--no-sandbox'])
            try:
                for fmt,(w,h,*_) in FORMATS.items():
                    content,pages=doc(fmt,rows,not release); page=browser.new_page(viewport={'width':math.ceil(w/25.4*96),'height':math.ceil(h/25.4*96)})
                    page.route('**/*',lambda route:route.abort() if route.request.url.startswith(('http://','https://')) else route.continue_())
                    page.set_content(content,wait_until='load');page.evaluate('document.fonts.ready');page.wait_for_function('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')
                    page.emulate_media(media='print')
                    overflows=page.evaluate('''() => Array.from(document.querySelectorAll('.cutcard,.cardback')).some(e=>e.scrollHeight>e.clientHeight+3) || Array.from(document.querySelectorAll('.page')).some(e=>{const f=e.querySelector('.bottom'),children=Array.from(e.querySelector('.inner').children).filter(x=>x!==f);return children.some(x=>x.getBoundingClientRect().bottom>(f?f.getBoundingClientRect().top:e.getBoundingClientRect().bottom)+3)})''')
                    if overflows: raise ValueError(fmt+' contains overflowing print content')
                    path=temp/f'{fmt}.pdf';page.pdf(path=str(path),print_background=True,prefer_css_page_size=True);page.close()
                    check_pdf(path,pages,w,h)
                    for part,n in split_pdf(path,pages,w,h):
                        actual=pdf_min_ppi(part)
                        if release and actual<299.9: raise ValueError('actual embedded image resolution below 300 ppi')
                        results.append({'file':part.name,'pages':n,'bytes':part.stat().st_size,'sha256':sha(part),'minEffectivePpi':math.floor(actual)})
            finally: browser.close()
        report={'mode':'release' if release else 'draft-not-for-sale','items':len(rows),'files':results,'checks':[{'id':r['id'],'nativePixels':[r['width'],r['height']],'placements':{k:{'widthMm':round(a,2),'heightMm':round(b,2),'ppi':math.floor(d)} for k,(a,b,d) in r['placements'].items()},'observationPpis':[math.floor(d) for d in r['observationPpis']],'observationLayout':r['observationLayout'],'observationCount':len(r.get('observations',[])),'posterLayout':r['posterLayout'],'posterObservationPpis':[math.floor(d) for d in r['posterObservationPpis']],'blockers':r['blockers']} for r in rows]}
        (temp/'quality-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        for file in temp.iterdir(): shutil.copy2(file,out/file.name)
    return report

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--release',action='store_true');p.add_argument('--browser');p.add_argument('--catalog',type=Path);p.add_argument('--plan',type=Path);a=p.parse_args();print(json.dumps(build(a.manifest,a.out,a.release,a.browser,a.catalog,a.plan),ensure_ascii=False,indent=2))
if __name__=='__main__': main()
