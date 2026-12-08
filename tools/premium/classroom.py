#!/usr/bin/env python3
"""Draft-only supplementary classroom and family guide, separate from the 72-page workbook."""
import argparse
import json
import math
import shutil
import tempfile
from pathlib import Path

import fitz
from playwright.sync_api import sync_playwright
from build import esc, check_pdf, sha
from inquiry import ROOT, SAFE, CSS, load_content, load_worksheet_links, page, src, require_text

PLAN_FILE=Path(__file__).with_name("classroom-plans.json")
EXTRA_CSS="""
.cl-block{border:.25mm solid #c5cfc4;border-radius:1.5mm;padding:3mm;margin:2.8mm 0}
.cl-block h2{margin:0 0 1mm}.cl-block p{font-size:10pt}
.cl-row{display:grid;grid-template-columns:19mm 1fr;gap:3mm;border-bottom:.25mm solid #c5cfc4;padding:2.5mm 0;font-size:10pt}
.cl-row strong{color:#284c43}.cl-board{background:#f0f4ef;padding:4mm;border:.3mm solid #8fa397;border-radius:2mm;margin:3mm 0}
.cl-board p{margin:2mm 0;font-size:11pt}
.cl-rubric{display:grid;grid-template-columns:1fr 1fr;gap:2mm;margin:3mm 0}.cl-rubric .cl-block{margin:0}
.cl-cover h1{font-size:30pt;margin:10mm 0 5mm}.cl-cover p{margin:3mm 0}.cl-small{font-size:9pt;color:#44554c}
"""
def content():
    rows,cross=load_content(ROOT/"data.mjs",ROOT/"premium-data.mjs",Path(__file__).with_name("inquiry-topics.json"))
    codes=load_worksheet_links(rows,cross)
    raw=(ROOT/"educator-data.mjs").read_text(encoding="utf-8").strip()
    prefix="export const educatorLessons = "
    if not raw.startswith(prefix) or not raw.endswith(";"): raise ValueError("invalid educator data")
    lessons=json.loads(raw[len(prefix):-1])
    data=json.loads(PLAN_FILE.read_text(encoding="utf-8"))
    if data.get("schema")!=1 or data.get("volume")!="vol01": raise ValueError("invalid classroom plan schema")
    plans=data.get("plans")
    if not isinstance(plans,dict) or set(plans)!={c["id"] for c in cross}: raise ValueError("classroom topics mismatch")
    if [l["id"] for l in lessons]!=[c["id"] for c in cross]: raise ValueError("educator topics mismatch")
    known={r["entry"]["id"]:r["entry"] for r in rows}
    result=[]
    for l,c in zip(lessons,cross):
        if l["code"]!=codes[("compare",c["id"])] or l["ids"]!=c["ids"]: raise ValueError("classroom worksheet mismatch")
        for k in ("title","target","subjects","goal","homePrompt","material"): require_text(l,k,180)
        p=plans[c["id"]]
        for k in ("question","anticipated","support","model","extension"): require_text(p,k,250)
        if not isinstance(p.get("board"),list) or len(p["board"])!=3 or any(not isinstance(x,str) or not x.strip() or len(x)>130 for x in p["board"]): raise ValueError("invalid board plan")
        result.append((l,p,[known[sid] for sid in c["ids"]]))
    return result

def block(title,text):
    return '<section class="cl-block"><h2>'+esc(title)+'</h2><p>'+esc(text)+'</p></section>'
def base_title(l,tag):
    return '<div class="kicker">'+esc(tag)+'</div><h1>'+esc(l["title"])+'</h1><p class="intro">'+esc(l["target"])+'｜'+esc(l["subjects"])+'｜教材ID '+esc(l["code"])+'</p>'
def timeline(p):
    stages=[
      ("5分","導入","2種の資料を提示し、今日の問いを確認する。"),
      ("10分","資料調べ","種別図鑑を開き、体の特徴、環境、課題、評価年を確認する。"),
      ("15分","個人・ペアの考察","対応する紙の比較課題で、共通点・違いと提案を根拠付きで書く。"),
      ("10分","共有","提案の理由を資料とともに説明し、別の意見を聞いて考え直す。"),
      ("5分","振り返り","次に確かめたいことを記録する。希望者は探究手帳にもまとめる。")]
    return '<div>'+''.join('<div class="cl-row"><strong>'+a+'</strong><div><strong>'+b+'</strong><p>'+c+'</p></div></div>' for a,b,c in stages)+'</div>'
def lesson_page(l,p,entries):
    return (base_title(l,"CLASSROOM / 45 MINUTES")+block("学習のねらい",l["goal"])+block("中心発問",p["question"])+block("準備と操作","A4用紙・鉛筆・無料図鑑。学習室の「紙の教材とつなぐ」で "+l["code"]+" を入力。紙教材の該当ページまたは白紙を使う。")+timeline(p)+block("授業前の確認","時間は目安。写真未収録の種は資料中心で進める。通信が不安定な場合は資料を先に準備する。")+src(entries))
def teaching_page(l,p,entries):
    return (base_title(l,"TEACHER / BOARD & ASSESSMENT")+block("予想される反応・つまずき",p["anticipated"])+block("発問・支援",p["support"])+'<div class="cl-board"><h2>板書・提示の例</h2>'+''.join('<p>'+esc(s)+'</p>' for s in p["board"])+'</div>'+block("考察例（唯一の正解ではない）",p["model"])+'<div class="cl-rubric">'+block("観察・根拠","資料を示して特徴・共通点・違いを説明できるか。")+block("考察・提案","資料の事実と予想を区別し、安全で実行可能な案を説明できるか。")+'</div>'+block("次の学習",p["extension"])+'<p class="cl-small">'+esc(SAFE)+'</p>')
def cover():
    return ('<div class="kicker">MANABITANE / VOL.01</div><h1>いのちの地図<br>授業と家庭学習の手引き</h1><p class="lead">5つの教科横断テーマ × 45分の授業案</p>'+block("教材の構成","各テーマの学習のねらい・時間配分・発問、児童の反応・板書例・考察例・評価の観点を2ページずつ収録。")+block("紙とアプリをつなぐ","各テーマには既存ワークブックの比較課題IDを掲載。無料図鑑と紙の記述を組み合わせる。教材の準備がなくても白紙で進められる。")+block("使う前に","学年・時間は目安。指導要領との完全な対応、実授業での効果、印刷物の目視確認、権利・販売審査は未完。制作試作・販売不可。")+'<p class="cl-small">'+esc(SAFE)+'</p>')
def family():
    return ('<div class="kicker">FAMILY / 15 MINUTES</div><h1>おうちで、いのちの探究</h1><p class="intro">家族と一緒に、気づきと問いを見つける。</p>'+block("3分｜見てみよう","2種の写真や資料を開く。見つけた色、形、すみかについて自由に話す。")+block("7分｜くらべて考えよう","紙に同じところ・違うところを1つずつ書く。書くことが難しければ絵や口頭でもよい。資料に書いてある事実と自分の考えを分ける。")+block("5分｜伝えよう","「どの資料から分かった？」「次は何を調べたい？」と聞き、子どもの言葉で振り返る。無理に全部終えなくてよい。")+block("テーマの選び方","家庭・授業での使い方のページから、気になるテーマを選ぶ。教材IDを使うと対応する図鑑が開く。紙だけでも学べる。")+block("大人の声かけ","先に答えを教えるのではなく、一緒に資料を読み、分からないことは次の問いにする。名前や学校名、詳しい生息地点は記録しない。")+'<p class="cl-small">'+esc(SAFE)+'</p>')
def document(items):
    pages=[]
    def add(body,code="",cls=""):
        pages.append(page(body,len(pages)+1,"授業・家庭学習ガイド",cls,code))
    add(cover(),cls="cl-cover")
    for l,p,e in items:
        add(lesson_page(l,p,e),l["code"])
        add(teaching_page(l,p,e),l["code"])
    add(family())
    return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>授業・家庭学習ガイド</title><style>'+CSS+EXTRA_CSS+'</style></head><body>'+''.join(pages)+'</body></html>',len(pages)

def build(out,browser_path=None):
    out=Path(out).resolve()
    if out.is_relative_to(ROOT) or out.exists(): raise ValueError("private new output directory required")
    items=content();html,n=document(items)
    with tempfile.TemporaryDirectory(prefix="inochi-classroom-") as td:
        temp=Path(td);target=temp/"classroom-guide.pdf"
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=browser_path,headless=True,args=["--no-sandbox"])
            try:
                p=browser.new_page(viewport={"width":math.ceil(210/25.4*96),"height":math.ceil(297/25.4*96)})
                p.route("**/*",lambda route:route.abort() if route.request.url.startswith(("http://","https://")) else route.continue_())
                p.set_content(html,wait_until="load");p.evaluate("document.fonts.ready");p.emulate_media(media="print")
                overflow=p.evaluate("""() => Array.from(document.querySelectorAll('.page')).map((e,i)=>({page:i+1,over:e.querySelector('main').getBoundingClientRect().bottom>e.querySelector('.footer').getBoundingClientRect().top-2 || e.scrollWidth>e.clientWidth+2})).filter(x=>x.over).map(x=>x.page)""")
                if overflow: raise ValueError("classroom overflow pages: "+str(overflow))
                p.pdf(path=str(target),print_background=True,prefer_css_page_size=True)
            finally: browser.close()
        check_pdf(target,n,210,297)
        with fitz.open(target) as pdf:
            codes=[None]+[l["code"] for l,_,_ in items for _ in range(2)]+[None]
            for pg,code in zip(pdf,codes):
                text=pg.get_text().replace(" ","").replace("\n","")
                if "制作試作" not in text or len(text)<35 or (code and code not in text): raise ValueError("missing classroom content or worksheet ID")
        report={"mode":"draft-not-for-sale","pages":n,"lessons":len(items),"artIncluded":False,"qrIncluded":False,"file":target.name,"bytes":target.stat().st_size,"sha256":sha(target)}
        out.mkdir(parents=True,exist_ok=False)
        try:
            shutil.copy2(target,out/target.name)
            (out/"classroom-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        except BaseException:
            shutil.rmtree(out)
            raise
    return report
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",required=True,type=Path);p.add_argument("--browser")
    a=p.parse_args();print(json.dumps(build(a.out,a.browser),ensure_ascii=False,indent=2))
