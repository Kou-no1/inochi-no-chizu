#!/usr/bin/env python3
"""Private draft-only, art-independent inquiry workbook for the Vol.01 editorial plan."""
import argparse
import json
import re
import math
import shutil
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

import fitz
from playwright.sync_api import sync_playwright
from build import esc, read_catalog, check_pdf, split_pdf, sha, LIMIT
from combine_batches import read_plan

RANKS={"CR":"絶滅危惧IA類","EN":"絶滅危惧IB類","VU":"絶滅危惧II類"}
ROOT=Path(__file__).resolve().parents[2]
SAFE="野生の生き物を捕獲・採取・移動しない。希少種の詳しい生息地点は探したり共有したりしない。"

def valid_url(s):
    try:
        u=urlsplit(s)
        return u.scheme=="https" and bool(u.hostname) and not u.username and not u.password
    except (ValueError,TypeError): return False

def require_text(row,key,limit=250):
    s=row.get(key)
    if not isinstance(s,str) or not s.strip() or len(s)>limit:
        raise ValueError("invalid "+key)
    return s

def load_content(catalog_path, plan_path, topics_path):
    catalog=read_catalog(catalog_path)
    order=read_plan(plan_path)
    data=json.loads(Path(topics_path).read_text(encoding="utf-8"))
    if data.get("volume")!="vol01" or data.get("schema")!=1:
        raise ValueError("unsupported inquiry workbook schema")
    topics=data.get("topics",[])
    cross=data.get("cross",[])
    known={row["id"]:row for row in catalog}
    if [row["id"] for row in topics]!=order:
        raise ValueError("inquiry topics must exactly match the 20-item editorial plan in order")
    if len(set(row["id"] for row in catalog))!=len(catalog):
        raise ValueError("duplicate catalog id")
    rows=[]
    for t in topics:
        sid=t["id"]
        e=known.get(sid)
        if not e or e.get("rank") not in RANKS or type(e.get("year")) is not int:
            raise ValueError("invalid assessment for "+sid)
        for k,n in (("name",30),("scientific",100),("group",20),("easy",130),("description",180),("threat",160),("protection",160)):
            require_text(e,k,n)
        habitats=e.get("habitats")
        if not isinstance(habitats,list) or not habitats or any(not isinstance(h,str) or not h.strip() or len(h)>40 for h in habitats):
            raise ValueError("invalid habitat for "+sid)
        if not valid_url(e.get("source")) or (e.get("assessmentSource") and not valid_url(e["assessmentSource"])):
            raise ValueError("HTTPS sources required for "+sid)
        for k,n in (("theme",35),("observe",150),("inquire",150),("guide",200)):
            require_text(t,k,n)
        rows.append({"entry":e,"topic":t})
    if len(cross)!=5 or len(set(x["id"] for x in cross))!=5:
        raise ValueError("five distinct cross-curricular topics required")
    for c in cross:
        for k,n in (("title",40),("subjects",35),("task",180),("guide",200)):
            require_text(c,k,n)
        ids=c.get("ids",[])
        if not isinstance(ids,list) or len(ids)!=2 or len(set(ids))!=2 or any(sid not in order for sid in ids):
            raise ValueError("cross-curricular topics require two distinct Vol.01 entries")
    return rows,cross

CSS="""
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box}
html,body{margin:0;background:white;color:#23352f;font:11pt/1.48 'Noto Sans CJK JP','BIZ UDPGothic',Meiryo,sans-serif}
h1,h2,h3,p{margin:0}
.page{position:relative;width:210mm;height:297mm;padding:12mm 15mm 14mm;break-after:page;overflow:hidden;background:white}
.page:last-child{break-after:auto}
.header{display:flex;justify-content:space-between;align-items:center;gap:3mm;border-bottom:.5mm solid #284c43;padding-bottom:2mm;margin-bottom:4mm;font-size:8.5pt;font-weight:700}
.draft{color:#70411e;border:.3mm solid #ab8c64;border-radius:1mm;padding:1mm 2mm}
.kicker{letter-spacing:.12em;font-size:9pt;color:#416158;font-weight:700}
h1{font-size:24pt;line-height:1.25;margin:1mm 0 2mm;color:#163e36}
h2{font-size:13pt;color:#284c43;margin-bottom:1.3mm}
h3{font-size:11pt;margin-bottom:1mm}
.intro{font-size:10pt;margin-bottom:3mm}
.latin{font:italic 10pt Georgia,serif;overflow-wrap:anywhere;color:#53625b;margin-bottom:2mm}
.identity{display:flex;gap:5mm;flex-wrap:wrap;font-size:9.5pt;margin:2mm 0 3mm}
.identity span{border:1px solid #c5cfc4;padding:1mm 2mm;border-radius:1mm}
.name-line{font-size:10pt;margin-bottom:4mm;border-bottom:.2mm solid #9ba8a0;padding-bottom:2mm}
.prompt{border-left:1.4mm solid #38675b;background:#f0f5f1;padding:3mm;margin:3mm 0}
.prompt p{font-size:11pt;font-weight:700}
.field{margin:2.7mm 0}
.field h3{font-size:10.5pt}
.line{height:7.8mm;border-bottom:.25mm solid #a7b1aa}
.small .line{height:7mm}
.sketch{height:43mm;border:.3mm dashed #a7b1aa;padding:2mm;border-radius:1mm;color:#54675e;font-size:9pt}
.two{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.two>*{min-width:0}
.sources{font-size:7.8pt;line-height:1.43;color:#44554c;overflow-wrap:anywhere;border-top:.25mm solid #bcc8c0;padding-top:2mm;margin-top:3mm}
.sources p{margin-bottom:.7mm}
a{color:#314d43;text-decoration:underline}
.footer{position:absolute;bottom:8mm;left:15mm;right:15mm;display:flex;justify-content:space-between;gap:5mm;border-top:.25mm solid #bcc8c0;padding-top:1.7mm;font-size:8pt;color:#4e6358}
.safety{font-size:8pt;color:#4e6358;margin-top:2mm}
.box{padding:4mm;background:#f3f6f1;border:.25mm solid #c5cfc4;border-radius:2mm;margin:3mm 0}
.box p{font-size:10.5pt}
.fact{border-bottom:.25mm solid #c5cfc4;padding:2.2mm 0;font-size:11pt}
.fact strong{display:block;color:#31574b;font-size:9.5pt}
.guide{border:.3mm solid #a7b9aa;padding:3.5mm;margin:3mm 0}
.guide p{font-size:10.5pt}
.steps{margin:4mm 0;display:grid;gap:3mm}
.step{border:.3mm solid #c5cfc4;padding:3.5mm;border-radius:1.5mm}
.cover h1{font-size:34pt;margin-top:9mm}
.cover .lead{font-size:15pt;margin:4mm 0 8mm}
.cover .cover-note{font-size:10pt;margin-top:5mm}
.compare-card{border:.3mm solid #c5cfc4;border-radius:2mm;padding:3mm}
.compare-card h3{font-size:12pt;color:#284c43;overflow-wrap:anywhere}
.compare-card p{font-size:9.5pt}
"""
def field(label,n=2,small=False):
    return '<section class="field'+(' small' if small else '')+'"><h3>'+esc(label)+'</h3>'+('<div class="line"></div>'*n)+'</section>'

def load_worksheet_links(rows,cross,path=None):
    """Use the exact same stable IDs as the free app; no URL or QR is assumed."""
    path=Path(path) if path is not None else ROOT/"worksheet-links.mjs"
    raw=path.read_text(encoding="utf-8").strip()
    prefix="export const worksheetLinks = "
    if not raw.startswith(prefix) or not raw.endswith(";"):
        raise ValueError("invalid worksheet link module")
    data=json.loads(raw[len(prefix):-1])
    if not isinstance(data,list) or len(data)!=45:
        raise ValueError("45 student worksheet links required")
    seen=set()
    expected={}
    for r in rows:
        sid=r["entry"]["id"]
        expected[("observe",sid)]=[sid]
        expected[("inquire",sid)]=[sid]
    for c in cross:
        expected[("compare",c["id"])]=c["ids"]
    result={}
    for r in data:
        if not isinstance(r,dict):
            raise ValueError("invalid worksheet link")
        code=r.get("id")
        ids=r.get("speciesIds")
        kind=r.get("kind")
        if not isinstance(code,str) or not re.fullmatch(r"IC01-(?:[0-9]{2}-[AB]|C[0-9]{2})",code) or code in seen:
            raise ValueError("invalid or duplicate worksheet ID")
        if not isinstance(ids,list) or not ids or not all(isinstance(x,str) for x in ids):
            raise ValueError("invalid worksheet species")
        key=(kind,r.get("crossId") if kind=="compare" else ids[0])
        if key not in expected or expected[key]!=ids or key in result:
            raise ValueError("worksheet content mismatch")
        if (kind=="observe" and not code.endswith("-A")) or (kind=="inquire" and not code.endswith("-B")) or (kind=="compare" and not code.startswith("IC01-C")):
            raise ValueError("worksheet ID kind mismatch")
        seen.add(code)
        result[key]=code
    if set(result)!=set(expected):
        raise ValueError("incomplete worksheet links")
    for r in rows:
        sid=r["entry"]["id"]
        if result[("observe",sid)][:-1]!=result[("inquire",sid)][:-1]:
            raise ValueError("worksheet pair mismatch")
    return result

def page(body,number,kind,extra="",worksheet_code=""):
    return ('<section class="page '+extra+'"><header class="header"><span>まなびたね｜いのちの地図　'+esc(kind)+'</span>'
            '<span class="draft">制作試作・販売不可</span></header><main>'+body+'</main>'
            '<footer class="footer"><span>INOCHI NO CHIZU / VOL.01</span><span class="worksheet-id">'+esc(worksheet_code)+'</span><span>'+str(number).zfill(2)+'</span></footer></section>')

def src(entries):
    lines=[]
    for e in entries:
        urls=[("種別資料",e["source"])]
        a=e.get("assessmentSource")
        if a and a!=e["source"]: urls.append(("評価資料",a))
        for label,url in urls:
            lines.append('<p>'+esc(e["name"])+'｜'+label+'：<a href="'+esc(url)+'">'+esc(url)+'</a></p>')
    return '<div class="sources">'+''.join(lines)+'</div>'

def heading(e,title,stage):
    return ('<div class="kicker">'+esc(stage)+'</div><h1>'+esc(e["name"])+'</h1><p class="latin">'+esc(e["scientific"])+'</p>'
            '<h2>'+esc(title)+'</h2><div class="identity"><span>'+esc(e["group"])+'</span><span>'+esc(e["rank"])+'｜'+RANKS[e["rank"]]+'（'+str(e["year"])+'年）</span></div>')

def name_line():
    return '<p class="name-line">日付：　　　　月　　　日　　名前：</p>'

def question(s):
    return '<div class="prompt"><h2>探究の問い</h2><p>'+esc(s)+'</p></div>'

def safety():
    return '<p class="safety">'+esc(SAFE)+'</p>'

def student_cover():
    return ('<div class="kicker">NATURAL HISTORY / VOL.01</div><h1>いのちの地図<br>探究学習ワークブック</h1><p class="lead">日本の美しい希少生物20選</p>'
            +name_line()+'<div class="steps"><section class="step"><h2>01　観察する</h2><p>無料図鑑や信頼できる資料で、生き物の特徴を調べる。スケッチや言葉で記録しよう。</p></section>'
            '<section class="step"><h2>02　根拠を集める</h2><p>確かめた事実と、自分の予想を分ける。資料名・発行年・ページなどを記録しよう。</p></section>'
            '<section class="step"><h2>03　守る方法を考える</h2><p>自然と人の暮らしの両方を考え、提案とその理由を書こう。分からないことは追加の問いにしよう。</p></section></div>'
            '<p class="cover-note">教材IDは各ページ下部にあります。アプリの学習室で「紙の教材とつなぐ」を選んで入力すると、対応する図鑑や探究手帳を開けます。紙だけでも学習できます。</p><p class="cover-note">基本20種×2ページ、教科横断5テーマ。絶滅危惧の区分は資料の評価年を確認し、個体数や危険性の順位と混同しない。絵や写真だけで種を同定しない。</p>'+safety())

def student_observe(e,t):
    return (heading(e,t["theme"]+"｜観察と資料調べ","STEP 01 / BASIC")+name_line()+question(t["observe"])
            +'<div class="two"><section class="field"><h3>資料を見てスケッチしよう</h3><div class="sketch">形・色・模様に注目</div></section><div>'
            +field("体の特徴・気づいたこと",3,True)+field("調べた資料名",1,True)+'</div></div>'
            +field("すみか・食べ物・植物なら育つ条件",2)+field("どんな課題がある？　資料に書かれた事実",2)
            +field("まだ分からないこと・次の問い",2)+src([e])+safety())

def student_inquire(e,t):
    return (heading(e,t["theme"]+"｜考えを深める","STEP 02 / CHALLENGE")+name_line()+question(t["inquire"])
            +field("確認した事実（資料・発行年なども記録）",3)
            +field("自分の予想・理由（まだ確かめていないこと）",3)
            +field("いのちを守るための提案",3)
            +field("提案の効果をどう確かめる？",2)
            +field("友達の考えを聞いて、考え直したこと",2)+src([e])+safety())

def student_cross(c,entries):
    a,b=entries
    return ('<div class="kicker">CROSS-CURRICULAR / '+esc(c["subjects"])+'</div><h1>'+esc(c["title"])+'</h1>'+name_line()+question(c["task"])
            +'<div class="two">'+''.join('<section class="compare-card"><h3>'+esc(e["name"])+'</h3><p>'+esc(e["rank"])+'（'+str(e["year"])+'年）</p>'+field("資料から分かったこと",3,True)+'</section>' for e in entries)+'</div>'
            +field("共通点と違い",3)+field("根拠をもとにした提案",3)+field("追加で調べること",2)+src(entries)+safety())

def teacher_cover():
    return ('<div class="kicker">TEACHER GUIDE / VOL.01</div><h1>教師・保護者用<br>探究学習ガイド</h1><p class="lead">観察・根拠・考察・提案をつなぐ</p>'
            '<div class="steps"><section class="step"><h2>導入　約10分</h2><p>無料図鑑や資料を読み、観察から問いを作る。低学年には口頭での回答や絵でもよい。</p></section>'
            '<section class="step"><h2>展開　約25分</h2><p>事実と予想を区別して調べる。高学年以降は出典・評価年・異なる資料を確認する。</p></section>'
            '<section class="step"><h2>共有・振り返り　約10分</h2><p>友達の考えを聞き、根拠に基づいて考え直す。所要時間は学年・授業の実態で調整する。</p></section></div>'
            '<div class="box"><h2>見取りの観点</h2><p>観察：特徴を資料から表現できたか。根拠：事実と予想を区別したか。考察：環境との関係を説明したか。行動：安全で実行可能な提案をしたか。</p></div>'
            '<p class="cover-note">指導例は唯一の正解ではありません。種別資料・評価年を確認し、科学的な新情報があれば更新してください。教材は制作試作です。</p>'+safety())

def teacher_species(e,t):
    facts=[("体・生態",e["easy"]+" "+e["description"]),("すみか","・".join(e["habitats"])),("課題",e["threat"]),("保全の取り組み",e["protection"])]
    return (heading(e,t["theme"]+"｜指導の手引き","TEACHER / MODEL REASONING")
            +'<div class="box"><h2>観察の問い</h2><p>'+esc(t["observe"])+'</p></div>'
            +''.join('<div class="fact"><strong>'+esc(k)+'</strong>'+esc(v)+'</div>' for k,v in facts)
            +'<div class="guide"><h2>発展の問い</h2><p>'+esc(t["inquire"])+'</p><h2 style="margin-top:2mm">考察の例・指導のポイント</h2><p>'+esc(t["guide"])+'</p></div>'
            +'<p class="intro">児童の提案は、資料とつながっているか、安全か、効果の確かめ方を考えているかで見る。資料にない事実を断定しない。</p>'+src([e])+safety())

def teacher_cross(c,entries):
    return ('<div class="kicker">TEACHER / '+esc(c["subjects"])+'</div><h1>'+esc(c["title"])+'</h1>'+question(c["task"])
            +''.join('<div class="fact"><strong>'+esc(e["name"])+'｜'+esc(e["rank"])+'（'+str(e["year"])+'年）</strong>'+esc(e["easy"])+' '+esc(e["description"])+'<br>課題：'+esc(e["threat"])+'</div>' for e in entries)
            +'<div class="guide"><h2>考察の例・指導のポイント</h2><p>'+esc(c["guide"])+'</p></div>'
            +'<div class="box"><h2>振り返りの観点</h2><p>共通点と違いを比較したか。資料に書かれたことと自分の解釈を区別したか。自分でできることと専門家が行うことを分けたか。</p></div>'+src(entries)+safety())

def document(rows,cross,teacher=False):
    kind="教師・保護者用" if teacher else "児童・生徒用"
    pages=[]
    codes=load_worksheet_links(rows,cross)
    def add(body,extra="",worksheet_code=""): pages.append(page(body,len(pages)+1,kind,extra,worksheet_code))
    add(teacher_cover() if teacher else student_cover(),"cover")
    known={r["entry"]["id"]:r["entry"] for r in rows}
    for r in rows:
        e,t=r["entry"],r["topic"]
        a=codes[("observe",e["id"])]
        b=codes[("inquire",e["id"])]
        if teacher: add(teacher_species(e,t),worksheet_code=a+" / "+b)
        else:
            add(student_observe(e,t),worksheet_code=a)
            add(student_inquire(e,t),worksheet_code=b)
    for c in cross:
        entries=[known[sid] for sid in c["ids"]]
        add(teacher_cross(c,entries) if teacher else student_cross(c,entries),worksheet_code=codes[("compare",c["id"])])
    return ('<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>いのちの地図 探究学習</title><style>'+CSS+'</style></head><body>'+''.join(pages)+'</body></html>',len(pages))

def build(out,catalog_path=None,plan_path=None,topics_path=None,browser_path=None):
    out=Path(out).resolve()
    if (ROOT/"data.mjs").is_file() and out.is_relative_to(ROOT):
        raise ValueError("private output must be outside the public repository")
    if out.exists():
        raise ValueError("output directory must not already exist")
    rows,cross=load_content(catalog_path or ROOT/"data.mjs",plan_path or ROOT/"premium-data.mjs",topics_path or Path(__file__).with_name("inquiry-topics.json"))
    files=[]
    with tempfile.TemporaryDirectory(prefix="inochi-inquiry-") as td:
        temp=Path(td)
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=browser_path,headless=True,args=["--no-sandbox"])
            try:
                for name,teacher in (("student",False),("teacher",True)):
                    content,n=document(rows,cross,teacher)
                    p=browser.new_page(viewport={"width":math.ceil(210/25.4*96),"height":math.ceil(297/25.4*96)})
                    try:
                        p.route("**/*",lambda route:route.abort() if route.request.url.startswith(("http://","https://")) else route.continue_())
                        p.set_content(content,wait_until="load")
                        p.evaluate("document.fonts.ready")
                        p.emulate_media(media="print")
                        overflow=p.evaluate("""() => Array.from(document.querySelectorAll('.page')).map((e,i)=>({page:i+1,over:e.querySelector('main').getBoundingClientRect().bottom>e.querySelector('.footer').getBoundingClientRect().top-2 || e.scrollWidth>e.clientWidth+2})).filter(r=>r.over).map(r=>r.page)""")
                        if overflow: raise ValueError(name+" overflow pages: "+str(overflow))
                        target=temp/(name+".pdf")
                        p.pdf(path=str(target),print_background=True,prefer_css_page_size=True)
                    finally: p.close()
                    check_pdf(target,n,210,297)
                    with fitz.open(target) as pdf:
                        for i,pg in enumerate(pdf):
                            # Verify text exists on every page; avoid empty or accidental blank pages.
                            txt=pg.get_text()
                            if len(txt.strip())<35 or "制作試作" not in txt.replace(" ","").replace("\n",""):
                                raise ValueError(name+" missing draft label or content on page "+str(i+1))
                    for part,count in split_pdf(target,n,210,297):
                        files.append({"file":part.name,"pages":count,"bytes":part.stat().st_size,"sha256":sha(part)})
            finally: browser.close()
        report={"mode":"draft-not-for-sale","volume":"vol01","species":len(rows),"crossCurricular":len(cross),"studentPages":1+2*len(rows)+len(cross),"teacherPages":1+len(rows)+len(cross),"artIncluded":False,"worksheetLinks":45,"qrIncluded":False,"files":files}
        (temp/"inquiry-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        out.mkdir(parents=True,exist_ok=False)
        try:
            for p in temp.iterdir(): shutil.copy2(p,out/p.name)
        except BaseException:
            shutil.rmtree(out)
            raise
    return report

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out",required=True,type=Path)
    p.add_argument("--browser")
    a=p.parse_args()
    print(json.dumps(build(a.out,browser_path=a.browser),ensure_ascii=False,indent=2))
