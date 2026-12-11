"""Render a private A3 comparison proof PDF and inspect actual image placement."""
import argparse,json,math,shutil,tempfile
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright
from audit_detail_packs import HERE,sha
from build_visual_comparison import render,ROOT
from build import check_pdf,pdf_min_ppi

def build(archives,spec,first,registry,plan,out):
    out=Path(out).resolve()
    if out.exists() or out.is_relative_to(ROOT):
        raise ValueError("new private output required")
    with tempfile.TemporaryDirectory(prefix="inochi-a3-proof-") as td:
        work=Path(td);html=work/"poster.html"
        report=render(archives,spec,first,registry,plan,html,poster=True)
        if not report["outputCreated"]:
            return report
        pdf=work/"poster.pdf";requests=[]
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
            try:
                p=browser.new_page(offline=True,viewport={"width":math.ceil(297/25.4*96),"height":math.ceil(420/25.4*96)})
                p.route("**/*",lambda route:route.abort() if route.request.url.startswith(("http://","https://")) else route.continue_())
                p.on("request",lambda req:requests.append(req.url) if req.url.startswith(("http://","https://")) else None)
                p.goto(html.as_uri());p.evaluate("document.fonts.ready");p.emulate_media(media="print")
                overflow=p.evaluate("""() => Array.from(document.querySelectorAll('.sheet')).map((s,i)=>({i:i+1,bad:s.querySelector('main').getBoundingClientRect().bottom>s.querySelector('footer').getBoundingClientRect().top-2 || s.scrollWidth>s.clientWidth+2 || [...s.querySelectorAll('img')].some(im=>!im.complete||!im.naturalWidth||im.getBoundingClientRect().right>s.getBoundingClientRect().right)})).filter(x=>x.bad).map(x=>x.i)""")
                if overflow or requests:
                    raise ValueError("layout or network check failed: "+str(overflow))
                p.pdf(path=str(pdf),print_background=True,prefer_css_page_size=True)
            finally:browser.close()
        check_pdf(pdf,report["pages"],297,420)
        min_ppi=pdf_min_ppi(pdf)
        if min_ppi<299.9:
            raise ValueError("actual embedded image resolution below 300 ppi")
        proofs=[]
        with fitz.open(pdf) as d:
            for i,pg in enumerate(d,1):
                info=pg.get_image_info()
                if len(info)!=2 or any(not pg.rect.contains(fitz.Rect(v["bbox"])) for v in info):
                    raise ValueError("wrong image count or placement")
                for kind,space in (("color",fitz.csRGB),("gray",fitz.csGRAY)):
                    pix=pg.get_pixmap(matrix=fitz.Matrix(1,1),colorspace=space,alpha=False)
                    if pix.width<800 or pix.height<1100:
                        raise ValueError("invalid proof render")
                    f=work/f"page-{i:02d}-{kind}.png";pix.save(f)
                    proofs.append({"file":f.name,"sha256":sha(f.read_bytes())})
        report.update(actualPdfMinPpi=round(min_ppi,2),pdfSizeMm=[297,420],pdfSha256=sha(pdf.read_bytes()),proofs=proofs,layoutCheck="automated-pass",physicalPrintReview="pending",visualReview="pending")
        (work/"poster-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
        out.mkdir(parents=True,exist_ok=False)
        for f in work.iterdir():
            shutil.copy2(f,out/f.name)
        return report

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--pack",action="append",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--spec",type=Path,default=HERE/"detail-collection-phase70.json")
    p.add_argument("--first",type=Path,default=HERE/"detail-atlas.json")
    p.add_argument("--registry",type=Path,default=HERE/"editorial-review.json")
    p.add_argument("--plan",type=Path,default=HERE/"visual-comparison-plan.json")
    a=p.parse_args();load=lambda x:json.loads(x.read_text(encoding="utf-8"))
    print(json.dumps(build(a.pack,load(a.spec),load(a.first),load(a.registry),load(a.plan),a.out),ensure_ascii=False,indent=2))
