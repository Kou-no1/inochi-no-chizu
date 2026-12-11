"""Assemble private visual learning-pack PDFs; never authorize release."""
import argparse,hashlib,json,math,shutil,tempfile,zipfile
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright
from audit_detail_packs import HERE,audit,sha
from build import check_pdf,pdf_min_ppi,LIMIT
from build_visual_observation import render as observation
from build_visual_comparison import render as comparison,ROOT
from learning_pack import verify_archive

ARCHIVE="inochi-visual-learning-pack-draft.zip"
GATES=("science","rights","visual","physical-print","classroom","value","url","store","publication")
def pdf_proof(browser,html,target,ids,dimensions,image_counts):
    w,h=dimensions
    p=browser.new_page(offline=True,viewport={"width":math.ceil(w/25.4*96),"height":math.ceil(h/25.4*96)})
    requests=[]
    try:
        p.route("**/*",lambda route:route.abort() if route.request.url.startswith(("http://","https://")) else route.continue_())
        p.on("request",lambda req:requests.append(req.url) if req.url.startswith(("http://","https://")) else None)
        p.goto(html.as_uri());p.evaluate("document.fonts.ready");p.emulate_media(media="print")
        geometry=p.evaluate("""() => Array.from(document.querySelectorAll('.sheet')).map(s=>({id:s.querySelector('footer span:last-child').textContent.split(' / ')[0],images:s.querySelectorAll('img').length,bad:s.querySelector('main').getBoundingClientRect().bottom>s.querySelector('footer').getBoundingClientRect().top-2||s.scrollWidth>s.clientWidth+2||[...s.querySelectorAll('img')].some(im=>!im.complete||!im.naturalWidth||im.getBoundingClientRect().right>s.getBoundingClientRect().right)}))""")
        if requests or [x["id"] for x in geometry]!=ids or [x["images"] for x in geometry]!=image_counts or any(x["bad"] for x in geometry):
            raise ValueError("HTML inventory or geometry mismatch")
        p.pdf(path=str(target),print_background=True,prefer_css_page_size=True)
    finally:p.close()
    check_pdf(target,len(ids),w,h)
    if target.stat().st_size>LIMIT:
        raise ValueError("PDF exceeds internal attachment budget")
    ppi=pdf_min_ppi(target)
    if ppi<299.9:
        raise ValueError("actual PDF image resolution below 300 ppi")
    proofs=[]
    with fitz.open(target) as d:
        for i,pg in enumerate(d):
            text=pg.get_text().replace(" ","").replace("\n","")
            if ids[i] not in text or "制作試作" not in text or "販売不可" not in text:
                raise ValueError("PDF identity or draft notice missing")
            info=pg.get_image_info()
            if len(info)!=image_counts[i] or any(not pg.rect.contains(fitz.Rect(v["bbox"])) for v in info):
                raise ValueError("PDF image placement mismatch")
            for kind,space in (("color",fitz.csRGB),("gray",fitz.csGRAY)):
                f=target.parent.parent/"proof"/f"{target.stem}-{i+1:02d}-{kind}.png"
                pg.get_pixmap(colorspace=space,alpha=False).save(f)
                proofs.append(f.name)
    return {"file":target.name,"pageIds":ids,"pages":len(ids),"dimensionsMm":list(dimensions),"actualMinPpi":round(ppi,2),"proofs":proofs}

def assemble(archives,spec,first,registry,plan,guides,out):
    out=Path(out).resolve()
    if out.exists() or out.is_relative_to(ROOT):
        raise ValueError("new private output required")
    audited=audit(archives,spec,first,registry)
    with tempfile.TemporaryDirectory(prefix="inochi-visual-pack-") as td:
        work=Path(td);stage=work/"package";stage.mkdir()
        for name in ("pdf","proof","qa"):(stage/name).mkdir()
        obs=observation(archives,spec,first,registry,work/"observation.html")
        student=comparison(archives,spec,first,registry,plan,work/"comparison.html")
        teacher=comparison(archives,spec,first,registry,plan,work/"teacher.html",teacher_guides=guides)
        poster=comparison(archives,spec,first,registry,plan,work/"poster.html",poster=True)
        # Compare IDs and original bytes, not PPI (A3 and A4 placements differ).
        def identity(r):
            return [(x["id"],[(i["artId"],i["partId"],i["sha256"]) for i in x["items"]]) for x in r["ready"]]
        if not identity(student)==identity(teacher)==identity(poster) or not student["missing"]==teacher["missing"]==poster["missing"]:
            raise ValueError("student, teacher and poster mismatch")
        observed={i["file"]:i["sha256"] for i in obs["items"]}
        if observed!={i["file"]:i["sha256"] for i in audited["items"]}:
            raise ValueError("observation inventory mismatch")
        pair_ids=[x["id"] for x in student["ready"]]
        obs_ids=[x["id"] for x in obs["items"]]
        jobs=[("observation",obs_ids,(210,297),1)]
        if pair_ids:
            jobs.extend((name,pair_ids,dims,2) for name,dims in (("comparison",(210,297)),("teacher",(210,297)),("poster",(297,420))))
        reports=[]
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
            try:
                for name,ids,dims,count in jobs:
                    reports.append(pdf_proof(browser,work/(name+".html"),stage/"pdf"/(name+".pdf"),ids,dims,[count]*len(ids)))
            finally:browser.close()
        missing=audited["missingDedicated"]
        page_groups={name:len(ids) for name,ids,_,_ in jobs}
        complete=not missing and not student["missing"]
        readme=("制作試作・販売不可\nまなびたね｜いのちの地図　ビジュアル探究追加パック\n\n"
                +"対象：小学中・高学年を中心とする探究学習の制作候補。\n"
                +"このZIPは内部確認用です。生成原画・科学的記述・権利・印刷・授業利用・販売の審査は未完了です。\n"
                +"構成：観察、比較、教師用比較ガイド（別PDF）、A3比較ポスター。原画の登録状況により一部は未収録です。\n"
                +"観察 "+str(len(obs_ids))+"ページ／比較・教師用・A3ポスター 各"+str(len(pair_ids))+"ページ。\n"
                +"原本欠落 "+str(len(missing))+"点、比較未収録 "+str(len(student["missing"]))+"テーマ。\n"
                +"既存の84ページ学習パック、全身原画図鑑、元PNG、公開URL・QR、購入リンクは含みません。\n"
                +"proof/ は画面確認用。原寸印刷や専門家審査の代わりにはなりません。\n"
                +"無料アプリの基本学習と安全情報は維持。商品内容と価格は未決定です。\n")
        (stage/"README-FIRST.txt").write_text(readme,encoding="utf-8")
        qa={"mode":"draft-not-for-sale","releaseAllowed":False,"inventoryComplete":complete,"registeredDedicated":audited["registeredDedicated"],"verifiedDedicated":audited["verifiedDedicated"],"missingDedicated":missing,"missingPairs":student["missing"],"observation":obs,"comparison":student,"teacher":teacher,"poster":poster,"pdf":reports,"gates":{key:"pending" for key in GATES}}
        (stage/"qa"/"review-report.json").write_text(json.dumps(qa,ensure_ascii=False,indent=2),encoding="utf-8")
        manifest={"schema":1,"productId":"inochi-visual-inquiry-addon","status":"draft-not-for-sale","releaseAllowed":False,"inventoryComplete":complete,"pages":sum(page_groups.values()),"pageGroups":page_groups,"missingDedicated":missing,"missingPairs":student["missing"],"wholeAtlasIncluded":False,"baseWorkbookIncluded":False,"files":[{"path":f.relative_to(stage).as_posix(),"bytes":f.stat().st_size,"sha256":sha(f.read_bytes())} for f in sorted(stage.rglob("*")) if f.is_file()]}
        (stage/"pack-manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
        archive=work/ARCHIVE
        with zipfile.ZipFile(archive,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for f in sorted(stage.rglob("*")):
                if f.is_file():z.write(f,f.relative_to(stage).as_posix())
        verify_archive(archive,manifest)
        result={"mode":"draft-not-for-sale","releaseAllowed":False,"inventoryComplete":complete,"pages":manifest["pages"],"pageGroups":page_groups,"missingDedicated":missing,"missingPairs":student["missing"],"archive":ARCHIVE,"bytes":archive.stat().st_size,"sha256":sha(archive.read_bytes()),"attachmentBudgetExceeded":archive.stat().st_size>LIMIT,"wholeAtlasIncluded":False,"baseWorkbookIncluded":False}
        out.mkdir(parents=True,exist_ok=False)
        try:
            shutil.copy2(archive,out/ARCHIVE)
            shutil.copy2(stage/"pack-manifest.json",out/"pack-manifest.json")
            (out/"pack-report.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
            verify_archive(out/ARCHIVE,manifest)
        except BaseException:
            shutil.rmtree(out)
            raise
    return result

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--pack",action="append",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    for key,file in (("spec","detail-collection-phase70.json"),("first","detail-atlas.json"),("registry","editorial-review.json"),("plan","visual-comparison-plan.json"),("guides","visual-comparison-teacher.json")):
        p.add_argument("--"+key,type=Path,default=HERE/file)
    a=p.parse_args();load=lambda path:json.loads(path.read_text(encoding="utf-8"))
    print(json.dumps(assemble(a.pack,load(a.spec),load(a.first),load(a.registry),load(a.plan),load(a.guides),a.out),ensure_ascii=False,indent=2))
