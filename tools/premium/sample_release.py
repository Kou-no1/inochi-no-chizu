#!/usr/bin/env python3
"""Private, review-only free sample and honest marketing renders. Never publishes."""
import argparse
import base64
import json
import math
import shutil
import subprocess
import tempfile
from pathlib import Path

import fitz
from PIL import Image
from playwright.sync_api import sync_playwright
from build import esc, check_pdf, read_catalog, sha, LIMIT
from inquiry import ROOT, CSS, SAFE, field, page, src, safety, load_content, load_worksheet_links

IDS=("okinawa-rail","miyako-bitterling","amami-ishikawa-frog")
EXTRA_CSS="""
.sample-header{display:grid;gap:2mm;margin-bottom:3mm}
.sample-header h1{font-size:24pt}
.sample-photo{margin:0;min-width:0;display:grid;gap:1mm}
.sample-photo img{display:block;width:100%;height:auto;object-fit:contain;border-radius:1.4mm;background:#f0f2ed}
.sample-photo figcaption{font-size:7.4pt;line-height:1.35;overflow-wrap:anywhere}
.sample-hero{display:grid;grid-template-columns:96mm 1fr;gap:5mm;align-items:start;margin:3mm 0}
.sample-copy{display:grid;gap:2mm}
.sample-compare{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin:3mm 0}
.sample-compare>div{min-width:0;border:.25mm solid #b6c6b5;border-radius:1.6mm;padding:3mm;display:grid;align-content:start;gap:1.5mm}
.sample-compare .sample-photo img{width:76mm;max-width:100%;height:auto}
.sample-choices{display:grid;gap:1.4mm;margin:3mm 0}
.sample-choices p{padding:1.8mm 3mm;border:.25mm solid #aebeb0;border-radius:1.2mm}
.sample-steps{display:grid;gap:2mm;margin:3mm 0}
.sample-steps section{border:.25mm solid #b6c6b5;border-left:1mm solid #38675b;padding:3mm}
.sample-facts{display:grid;gap:1mm;padding:3mm;background:#f1f5ef;border-radius:1.6mm}
.sample-guide{padding:3mm;margin:2.5mm 0;border:.25mm solid #b6c6b5;border-radius:1.5mm}
.sample-guide p{font-size:10.5pt}
.sample-small{font-size:9pt}
"""
def material():
    catalog={e["id"]:e for e in read_catalog(ROOT/"data.mjs")}
    text=(ROOT/"local-media.mjs").read_text(encoding="utf-8")
    photos=json.loads(text[text.index("{"):text.rindex("}")+1])
    result={}
    for sid in IDS:
        e=catalog[sid];m=photos[sid];v=m["variants"]["zoom"]
        if m.get("status")!="licensed-reference" or m.get("local") is not True or m.get("license") not in ("CC BY-SA 4.0","CC BY 4.0","CC0 1.0"):
            raise ValueError("sample photo rights must be reviewed: "+sid)
        for k in ("author","source","licenseUrl","changes","kind"):
            if not m.get(k):raise ValueError("missing photo credit: "+sid+" "+k)
        path=(ROOT/v["path"]).resolve()
        if not path.is_relative_to(ROOT/"assets/photos") or not path.is_file() or sha(path)!=v["sha256"] or path.stat().st_size!=v["bytes"]:
            raise ValueError("sample image hash/size mismatch: "+sid)
        with Image.open(path) as im:
            if im.format!="WEBP" or im.size!=(v["width"],v["height"]):raise ValueError("unexpected native image: "+sid)
            im.load()
        result[sid]={"entry":e,"media":m,"path":path,"width":v["width"],"height":v["height"],"sha256":v["sha256"]}
    rows,cross=load_content(ROOT/"data.mjs",ROOT/"premium-data.mjs",Path(__file__).with_name("inquiry-topics.json"))
    return result,load_worksheet_links(rows,cross)
def photo(row,width):
    m=row["media"]
    native_ppi=row["width"]*25.4/width
    if native_ppi<300:raise ValueError("sample photo placement below 300ppi")
    image=base64.b64encode(row["path"].read_bytes()).decode("ascii")
    return ('<figure class="sample-photo"><img style="width:'+str(width)+'mm;max-width:100%" src="data:image/webp;base64,'+image+'" alt="'+esc(m["subject"])+'">'
            '<figcaption>'+esc(m["kind"])+' / '+esc(m["author"])+' / <a href="'+esc(m["source"])+'">出典：Wikimedia Commons</a> / <a href="'+esc(m["licenseUrl"])+'">'+esc(m["license"])+'</a><br>'+esc(m["changes"])+'・印刷配置時に縮小。写真は生成原画ではありません。</figcaption></figure>')
def head(k,title,desc):
    return '<div class="sample-header"><span class="kicker">'+esc(k)+'</span><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div>'
def name():
    return '<p class="name-line">日付：　　　　月　　　日　　名前：　　　　　　　　　　　　　　　</p>'
def box(title,text):
    return '<section class="sample-guide"><h2>'+esc(title)+'</h2><p>'+esc(text)+'</p></section>'
def render_document(rows,codes):
    rail=rows[IDS[0]];fish=rows[IDS[1]];frog=rows[IDS[2]]
    a,b,c=[rows[x]["entry"] for x in IDS]
    code_a=codes[("observe",a["id"])];code_b=codes[("compare","water")];code_c=codes[("inquire",b["id"])]
    p1=head("01 / OBSERVE","写真から発見しよう","ヤンバルクイナの体の特徴を、写真と資料を使って観察する。")+name()+ \
      '<div class="sample-hero">'+photo(rail,96)+'<div class="sample-copy"><h2>'+esc(a["name"])+'</h2><p>'+esc(a["easy"])+'</p><p>'+esc(a["description"])+'</p><p>観察する場所：くちばし、脚、体の模様。</p></div></div>'+ \
      field("写真で見えた特徴を2つ書こう",2)+field("資料と写真から確認できたこと",2)+ \
      '<h2>この鳥を守るために大切なのは？</h2><div class="sample-choices"><p>ア　鳥を捕まえて別の森へ移す</p><p>イ　森林を守り、交通事故を防ぐ</p><p>ウ　森をなくして道路を広げる</p></div>'+src([a])+safety()
    p2=head("02 / COMPARE","水辺の生き物をくらべよう","魚とカエルを比べ、暮らしを支える環境を考える。")+name()+ \
      '<div class="sample-compare">'+''.join('<div><h2>'+esc(r["entry"]["name"])+'</h2>'+photo(r,76)+'<p>'+esc(r["entry"]["description"])+'</p></div>' for r in (fish,frog))+'</div>'+ \
      field("共通する環境や特徴",2)+field("異なる環境や暮らし方",2)+field("資料から確認できたことを、根拠と一緒に書こう",2)+src([b,c])+safety()
    p3=head("03 / INQUIRE","いのちを守る提案をつくろう","事実・自分の考え・次の問いを分けてみよう。")+name()+ \
      '<div class="sample-facts"><h2>ミヤコタナゴの資料</h2><p>'+esc(b["description"])+'</p><p>課題：'+esc(b["threat"])+'</p><p>保全：'+esc(b["protection"])+'</p></div>'+ \
      box("今日の問い","魚だけを増やす対策では、なぜ十分でない場合があるのだろう。")+ \
      field("資料で分かったこと（事実）",3)+field("わたしの考え・理由（予想）",3)+field("守るための提案と、どう確かめるか",3)+field("次に調べたい問い",2)+src([b])+safety()
    p4=head("04 / GUIDE","大人といっしょに振り返ろう","解答の例・声かけ・アプリとの連動。")+ \
      box("1　ヤンバルクイナの観察","赤いくちばし・赤い脚・白黒の模様など。選択問題はイ。資料にある森林保全・事故防止を根拠とする。見えない部分を写真だけで断定しない。")+ \
      box("2　水辺の生き物の比較","魚は淡水の水路や池と二枚貝の関係、カエルは森林と水辺のつながり。どちらも水環境が重要だが、必要な環境や他の生き物との関係は同じではない。")+ \
      box("3　考え方の例","二枚貝は卵が育つ場所を提供する。魚と貝、水辺を含めて保全する必要がある。水辺・魚・貝の状況を継続調査することが検証の一例。個人で捕獲・放流・移動しない。")+ \
      '<div class="sample-steps"><section><h2>アプリと紙をつなぐ</h2><p>学習室 → 紙の教材とつなぐ → 教材IDを入力。紙の見本だけでも取り組める。</p><p>'+esc(code_a)+'：観察　'+esc(code_b)+'：比較　'+esc(code_c)+'：探究</p><p>アプリの正規公開URL・QRは未確認のため掲載しない。</p></section><section><h2>家庭・授業で使う</h2><p>書くことが難しいときは写真を指す、絵にする、口頭で話す方法でもよい。答えを先に教えず、資料と根拠を一緒に確かめる。</p></section></div>'+ \
      '<p class="sample-small">この4ページは独立した無料見本の確認用試作です。制作中の84ページ版とは別教材であり、84ページ版に写真や未審査原画が含まれるという意味ではありません。公開・配布は未承認。</p>'+safety()
    pages=[page(body,i+1,"無料見本・確認用",worksheet_code=code) for i,(body,code) in enumerate(zip((p1,p2,p3,p4),(code_a,code_b,code_c,"")))]
    return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>いのちの地図 無料見本</title><style>'+CSS+EXTRA_CSS+'</style></head><body>'+''.join(pages)+'</body></html>',(code_a,code_b,code_c)
GUIDE_CSS="""
.quick-hero{display:grid;grid-template-columns:84mm minmax(0,1fr);gap:5mm;margin:2mm 0 3mm;align-items:start}
.quick-hero .sample-photo img{width:84mm;max-width:100%}
.quick-outcome{border:.3mm solid #52695c;padding:3mm;display:grid;gap:2mm}
.quick-outcome h2{font-size:14pt}
.quick-flow{display:grid;gap:2mm;margin:3mm 0}
.quick-step{display:grid;grid-template-columns:28mm 1fr;gap:3mm;border:.25mm solid #9aab9f;padding:2.5mm;align-items:start}
.quick-step strong{font-size:11pt;color:#244d3b}
.quick-step p{font-size:10pt;margin:0}
.quick-step b{font-size:10pt}
.quick-check{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin:3mm 0}
.quick-check section{padding:3mm;border:.25mm solid #9aab9f}
.quick-check p{font-size:9.5pt}
.quick-example{margin:2mm 0;border-left:1mm solid #557564;padding:2mm 3mm;font-size:10pt}
.quick-example h2{font-size:12pt}
"""

def render_quick_guide(rows,codes):
    rail=rows[IDS[0]];fish=rows[IDS[1]];frog=rows[IDS[2]]
    a,b,c=[rows[x]["entry"] for x in IDS]
    code_a=codes[("observe",a["id"])];code_b=codes[("compare","water")]
    def flow(items):
        return '<div class="quick-flow">'+''.join('<section class="quick-step"><strong>'+esc(time)+'</strong><div><b>'+esc(title)+'</b><p>'+esc(body)+'</p></div></section>' for time,title,body in items)+'</div>'
    def outcome(title,body):
        return '<div class="quick-outcome"><h2>'+esc(title)+'</h2><p>'+esc(body)+'</p></div>'
    def example(title,body):
        return '<section class="quick-example"><h2>'+esc(title)+'</h2><p>'+esc(body)+'</p></section>'
    p1=head("FOR FAMILY / 15 MIN","おうちで写真観察","無料見本1ページから。親子で発見を言葉や絵にする活動です。")+         '<div class="quick-hero">'+photo(rail,84)+outcome("今日のゴール","写真で見つけた特徴を2つ、資料で確認できたことを1つ記録する。")+ '</div>'+         flow((("準備 2分","写真をひらく","無料見本の観察ページ、筆記用具を用意。紙だけでも始められます。"),("観察 5分","指さして発見する","「どこを見てそう思った？」と聞く。くちばし、脚、模様などに注目。"),("確認 5分","資料を読む","写真で見えたことと資料で確認したことを分ける。"),("振り返り 3分","自分の言葉で伝える","見つけた特徴を絵や言葉で記録し、次に調べたいことを話す。")))+         example("声かけの例","赤いところはどこ？ 写真だけで分からないことは何かな？ 答えを急がず、資料と見比べてみよう。")+         '<div class="quick-check"><section><h2>低学年・書くのが苦手な子</h2><p>指さし・口頭・絵で答えてよい。大人が記録を手伝う。</p></section><section><h2>アプリを使う場合</h2><p>学習室 → 紙の教材とつなぐ → '+esc(code_a)+'。公開URL・QRは未確認。</p></section></div>'+src([a])+safety()
    p2=head("FOR CLASSROOM / 45 MIN","授業で比較・探究","無料見本2〜3ページと4ページの考え方の例を使う。時間・学年は目安。")+         '<div class="quick-hero">'+photo(fish,84)+outcome("今日のゴール","2種に共通する点と異なる点を資料から考え、守るための提案を根拠と一緒に書く。")+ '</div>'+         flow((("導入 8分","問いをもつ","魚とカエルの参考写真を示し、共通点と違いを予想する。"),("個人 12分","資料から確認","無料見本2ページに記録。事実と予想を分け、根拠を示す。"),("交流 15分","説明して考え直す","ペアで見比べる。3ページの提案を考え、資料に戻って理由を確かめる。"),("まとめ 10分","成果を残す","提案と確かめ方、次の問いを記録。4ページの考え方の例は最後に参照。")))+         example("発問の例","どちらにも水が関係するけれど、必要な環境は同じかな？ その理由が分かる資料はどこ？")+         '<div class="quick-check"><section><h2>見取りの観点</h2><p>比較・資料の根拠・提案の理由がつながっているか。記述・口頭の両方で確認。</p></section><section><h2>準備・アプリ連動</h2><p>見本2〜4ページ、筆記用具、必要に応じて投影。教材ID '+esc(code_b)+'。紙のみでも可。</p></section></div>'+src([b,c])+safety()
    pages=[page(body,i+1,"無料見本・大人向け別冊") for i,body in enumerate((p1,p2))]
    return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>いのちの地図 無料見本 活用ガイド</title><style>'+CSS+EXTRA_CSS+GUIDE_CSS+'</style></head><body>'+''.join(pages)+'</body></html>',(code_a,code_b)

def inspect_quick_guide(path,codes):
    check_pdf(path,2,210,297)
    if path.stat().st_size>LIMIT:raise ValueError("guide PDF exceeds attachment budget")
    rendered=[];images=[]
    with fitz.open(path) as pdf:
        for i,pg in enumerate(pdf):
            txt=pg.get_text().replace(" ","").replace("\n","")
            if "制作試作" not in txt or "販売不可" not in txt or codes[i] not in txt:
                raise ValueError("guide identity or draft notice missing")
            info=pg.get_image_info()
            if len(info)!=1:raise ValueError("expected one licensed photo per guide page")
            im=info[0];b=fitz.Rect(im["bbox"])
            if b.is_empty or not pg.rect.contains(b):raise ValueError("guide image placement")
            ppi=min(im["width"]*72/b.width,im["height"]*72/b.height)
            if ppi<299:raise ValueError("actual guide image PPI below 300")
            images.append({"page":i+1,"ppi":round(ppi,1),"pixels":[im["width"],im["height"]]})
            rendered.append((pg.get_pixmap(matrix=fitz.Matrix(1.5,1.5),alpha=False).tobytes("png"),pg.get_pixmap(matrix=fitz.Matrix(1.5,1.5),colorspace=fitz.csGRAY,alpha=False).tobytes("png")))
    return rendered,images

def render_pdf(browser,target,html):
    p=browser.new_page(viewport={"width":math.ceil(210/25.4*96),"height":math.ceil(297/25.4*96)})
    try:
        p.route("**/*",lambda r:r.abort() if r.request.url.startswith(("http://","https://")) else r.continue_())
        p.set_content(html,wait_until="load");p.evaluate("document.fonts.ready");p.emulate_media(media="print")
        if p.evaluate("() => [...document.images].some(i=>!i.complete||!i.naturalWidth)"):raise ValueError("sample photo failed")
        overflow=p.evaluate("""() => [...document.querySelectorAll('.page')].map((e,i)=>({page:i+1,over:e.querySelector('main').getBoundingClientRect().bottom>e.querySelector('.footer').getBoundingClientRect().top-2||e.scrollWidth>e.clientWidth+2})).filter(r=>r.over).map(r=>r.page)""")
        if overflow:raise ValueError("sample overflow pages: "+str(overflow))
        p.pdf(path=str(target),print_background=True,prefer_css_page_size=True)
    finally:p.close()
def inspect_sample(pdf_path,codes):
    check_pdf(pdf_path,4,210,297)
    if pdf_path.stat().st_size>LIMIT:raise ValueError("sample PDF exceeds attachment budget")
    rendered=[];images=[]
    with fitz.open(pdf_path) as pdf:
        for i,p in enumerate(pdf):
            txt=p.get_text().replace(" ","").replace("\n","")
            if "制作試作" not in txt or "販売不可" not in txt:raise ValueError("draft label missing")
            if i<3 and codes[i] not in txt:raise ValueError("worksheet ID missing")
            for info in p.get_image_info():
                rect=fitz.Rect(info["bbox"])
                if not rect.width or not rect.height:continue
                ppi=min(info["width"]*72/rect.width,info["height"]*72/rect.height)
                if ppi<299:raise ValueError("actual PDF image PPI below 300: "+str(ppi))
                images.append({"page":i+1,"ppi":round(ppi,1),"pixels":[info["width"],info["height"]]})
            pix=p.get_pixmap(matrix=fitz.Matrix(1.5,1.5),alpha=False)
            rendered.append(pix.tobytes("png"))
    if sorted(x["page"] for x in images)!=[1,2,2]:raise ValueError("expected exactly three reference photos on pages 1 and 2")
    return rendered,images
def render_assets(browser,dir,rendered,rows,guide_renders):
    """Screenshots of actual generated pages; not mock app screens."""
    credits="写真：Daiju Azuma・Totti（CC BY-SA 4.0）、Mmsmr（CC0 1.0）。各写真の出典・変更履歴は見本PDFとphoto-credits.jsonに記載。"
    specs=[
      ("note-header.png",1280,670,0,"写真から、いのちを学ぶ","観察・根拠・考察をつなぐ 無料見本4ページ"),
      ("product-contents.png",1080,1350,1,"比べて考える、探究教材","制作中の84ページ版とは別の無料見本"),
      ("short-01.png",720,1280,0,"01 写真で発見","色・形・特徴を見つける"),
      ("short-02.png",720,1280,1,"02 2種を比較","森と水辺のつながりを考える"),
      ("short-03.png",720,1280,2,"03 考えをまとめる","事実・考え・次の問いを記録"),
      ("family-guide-promo.png",1080,1350,4,"親子で15分の写真観察","準備・観察・資料・振り返り／時間は目安"),
      ("classroom-guide-promo.png",1080,1350,5,"45分の比較・探究授業","発問・交流・成果物／時間は目安")
    ]
    actual_pages=list(rendered)+[color for color,gray in guide_renders]
    for name,w,h,i,title,sub in specs:
        wide=w>h
        img=base64.b64encode(actual_pages[i]).decode("ascii")
        markup='<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;font-family:"Noto Sans CJK JP",sans-serif}body{background:#173d36;color:#fff8e8;padding:28px;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:12px}header{font-size:18px;font-weight:700;letter-spacing:2px}main{min-height:0;display:grid;'+('grid-template-columns:1.1fr 1fr;' if wide else 'grid-template-rows:auto minmax(0,1fr);')+'gap:16px;align-items:center}h1{font-size:'+('54px' if wide else '42px')+';line-height:1.27;margin:0 0 14px}p{font-size:'+('24px' if wide else '23px')+';line-height:1.45;margin:0}figure{margin:0;min-height:0;height:100%;display:flex;align-items:center;justify-content:center}img{max-height:100%;max-width:100%;object-fit:contain;box-shadow:0 8px 30px #0005}footer{font-size:15px;color:#f3e4bc;border-top:1px solid #d0b983;padding-top:10px;line-height:1.4}.draft{font-weight:700;color:#ffde99}</style></head><body><header>まなびたね / いのちの地図</header><main><div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div><figure><img src="data:image/png;base64,'+img+'" alt="生成済み無料見本PDFの実ページ"></figure></main><footer><div class="draft">制作試作・公開販売不可</div><div>'+esc(credits)+'</div></footer></body></html>'
        p=browser.new_page(viewport={"width":w,"height":h},device_scale_factor=1)
        try:
            p.route("**/*",lambda r:r.abort() if r.request.url.startswith(("http://","https://")) else r.continue_())
            p.set_content(markup,wait_until="load");p.evaluate("document.fonts.ready")
            if p.evaluate("() => document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1||!document.images[0].naturalWidth"):raise ValueError("promo layout overflow: "+name)
            p.screenshot(path=str(dir/name),animations="disabled")
        finally:p.close()
        with Image.open(dir/name) as im:
            if im.size!=(w,h):raise ValueError("promo size mismatch")
            im.verify()
    return [s[0] for s in specs]
def build(out,browser_path=None):
    out=Path(out).resolve()
    if out.is_relative_to(ROOT) or out.exists():raise ValueError("private new output directory required")
    rows,codes=material();html,selected=render_document(rows,codes);guide_html,guide_ids=render_quick_guide(rows,codes)
    with tempfile.TemporaryDirectory(prefix="inochi-sample-") as td:
        tmp=Path(td);pdf=tmp/"free-sample-review.pdf"
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=browser_path,headless=True,args=["--no-sandbox"])
            try:
                render_pdf(browser,pdf,html)
                rendered,images=inspect_sample(pdf,selected)
                guide_pdf=tmp/"free-sample-use-guide-review.pdf"
                render_pdf(browser,guide_pdf,guide_html)
                guide_renders,guide_images=inspect_quick_guide(guide_pdf,guide_ids)
                assets=render_assets(browser,tmp,rendered,rows,guide_renders)
            finally:browser.close()
        photo_credits={sid:{k:r["media"][k] for k in ("author","source","license","licenseUrl","changes","kind","subject")} | {"nativePixels":[r["width"],r["height"]],"sha256":r["sha256"]} for sid,r in rows.items()}
        (tmp/"photo-credits.json").write_text(json.dumps(photo_credits,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        for i,raw in enumerate(rendered,1):(tmp/("sample-page-%02d.png"%i)).write_bytes(raw)
        for i,(color,gray) in enumerate(guide_renders,1):
            (tmp/("guide-page-%02d-color.png"%i)).write_bytes(color)
            (tmp/("guide-page-%02d-gray.png"%i)).write_bytes(gray)
        # Silent 12-second preview made of the three real-page screenshots.
        ffmpeg=shutil.which("ffmpeg");ffprobe=shutil.which("ffprobe")
        if not ffmpeg or not ffprobe:raise ValueError("ffmpeg and ffprobe required for preview")
        inputs=[]
        for name in ("short-01.png","short-02.png","short-03.png"):
            inputs.extend(["-loop","1","-framerate","24","-t","4","-i",str(tmp/name)])
        video=tmp/"sample-preview-review.mp4"
        subprocess.run([ffmpeg,"-v","error","-y",*inputs,"-filter_complex","[0:v][1:v][2:v]concat=n=3:v=1:a=0[v]","-map","[v]","-an","-c:v","libx264","-pix_fmt","yuv420p","-r","24","-movflags","+faststart",str(video)],check=True,capture_output=True)
        probe=json.loads(subprocess.run([ffprobe,"-v","error","-show_streams","-show_format","-of","json",str(video)],check=True,capture_output=True,text=True).stdout)
        streams=probe["streams"]
        if len(streams)!=1 or streams[0]["codec_type"]!="video" or (streams[0]["width"],streams[0]["height"])!=(720,1280) or abs(float(probe["format"]["duration"])-12)>0.25:raise ValueError("unexpected video spec")
        (tmp/"note-sns-draft.md").write_text("# 未公開・販売不可／成人向け告知下書き\n\n生き物を知るだけで終わらず、写真と資料を見比べ、根拠をもとに自分の考えをまとめる。いのちの地図の探究学習パックを準備しています。\n\n4ページの無料見本は観察・比較・探究と大人向けの考え方の例。別冊2ページでは家庭15分と授業45分の活動手順を紹介します（時間は目安）。写真は出典付き参考写真です。制作中の84ページ版は別教材です。\n\n公開URL・価格・利用条件・科学と権利の確認、実機印刷、公開承認後に案内を確定します。\n\n候補タグ：#家庭学習 #小学校理科 #総合的な学習 #調べ学習 #生き物\n",encoding="utf-8")
        report={"mode":"draft-not-for-sale","releaseAllowed":False,"samplePages":4,"quickGuidePages":2,"quickGuideWorksheetIds":list(guide_ids),"quickGuideImages":guide_images,"separateFrom84PagePack":True,"worksheetIds":list(selected),"pdfImages":images,"artIncluded":False,"qrIncluded":False,"video":{"width":720,"height":1280,"durationSeconds":float(probe["format"]["duration"]),"audio":False},"review":{"visual":"pending","science":"pending","rights":"pending","publication":"pending"},"files":[{"file":p.name,"bytes":p.stat().st_size,"sha256":sha(p)} for p in sorted(tmp.iterdir()) if p.is_file()]}
        (tmp/"sample-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        out.mkdir(parents=True,exist_ok=False)
        try:
            for p in tmp.iterdir():shutil.copy2(p,out/p.name)
            for r in report["files"]:
                if sha(out/r["file"])!=r["sha256"]:raise ValueError("copy hash mismatch")
        except BaseException:
            shutil.rmtree(out);raise
    return report
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True);p.add_argument("--browser")
    a=p.parse_args();print(json.dumps(build(a.out,a.browser),ensure_ascii=False,indent=2))
