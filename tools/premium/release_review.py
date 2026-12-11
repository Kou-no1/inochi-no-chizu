#!/usr/bin/env python3
"""Read-only preflight of already-built private pack and sample; render every page for human review."""
import argparse
import json
import re
import shutil
import tempfile
import zipfile
from pathlib import Path

import fitz
from PIL import Image, ImageDraw
from build import sha, check_pdf
import learning_pack
import sample_release
from inquiry import ROOT, load_content, load_worksheet_links

GROUPS={"student":46,"teacher":26,"classroom":12,"sample":4,"sample-guide":2}
def require_private(path):
    path=Path(path).resolve()
    if path.is_relative_to(ROOT):raise ValueError("review data must be outside public repository")
    return path

def checked_file(root,row):
    name=row["file"]
    if not isinstance(name,str) or Path(name).name!=name or name in ("",".",".."):
        raise ValueError("invalid sample file name")
    p=root/name
    if p.is_symlink() or not p.is_file() or p.stat().st_size!=row["bytes"] or sha(p)!=row["sha256"]:
        raise ValueError("sample member mismatch: "+name)
    return p

def load_pack(root):
    root=require_private(root)
    manifest=json.loads((root/"pack-manifest.json").read_text(encoding="utf-8"))
    report=json.loads((root/"pack-report.json").read_text(encoding="utf-8"))
    if manifest.get("status")!="draft-not-for-sale" or manifest.get("releaseAllowed") is not False or report.get("releaseAllowed") is not False:
        raise ValueError("only draft pack allowed")
    if manifest.get("pageGroups")!={k:GROUPS[k] for k in ("student","teacher","classroom")} or manifest.get("artIncluded") is not False or manifest.get("qrIncluded") is not False:
        raise ValueError("unexpected pack scope")
    archive=root/learning_pack.ZIP_NAME
    if report.get("archive")!=archive.name or report.get("sha256")!=sha(archive) or report.get("bytes")!=archive.stat().st_size:raise ValueError("pack archive mismatch")
    learning_pack.verify_archive(archive,manifest)
    return archive,manifest

def load_sample(root):
    root=require_private(root)
    r=json.loads((root/"sample-report.json").read_text(encoding="utf-8"))
    if r.get("mode")!="draft-not-for-sale" or r.get("releaseAllowed") is not False or r.get("samplePages")!=4 or r.get("quickGuidePages")!=2 or r.get("separateFrom84PagePack") is not True or r.get("artIncluded") is not False or r.get("qrIncluded") is not False:raise ValueError("unexpected sample scope")
    if any(v!="pending" for v in r.get("review",{}).values()):raise ValueError("unexpected review claim")
    expected={"free-sample-review.pdf","note-header.png","product-contents.png","short-01.png","short-02.png","short-03.png","sample-preview-review.mp4","photo-credits.json","note-sns-draft.md"}|{"sample-page-%02d.png"%n for n in range(1,5)}
    expected|={"free-sample-use-guide-review.pdf","family-guide-promo.png","classroom-guide-promo.png"}|{"guide-page-%02d-%s.png"%(n,mode) for n in (1,2) for mode in ("color","gray")}
    if r.get("quickGuideWorksheetIds")!=["IC01-01-A","IC01-C02"]:raise ValueError("sample guide IDs mismatch")
    if len(r["files"])!=len(expected) or {f["file"] for f in r["files"]}!=expected:raise ValueError("sample inventory mismatch")
    for f in r["files"]:checked_file(root,f)
    guide=root/"free-sample-use-guide-review.pdf"
    sample_release.inspect_quick_guide(guide,r["quickGuideWorksheetIds"])
    return root/"free-sample-review.pdf",r

def expected_codes():
    rows,cross=load_content(ROOT/"data.mjs",ROOT/"premium-data.mjs",Path(__file__).with_name("inquiry-topics.json"))
    ids=load_worksheet_links(rows,cross)
    student=[[]];teacher=[[]];classroom=[[]]
    for r in rows:
        sid=r["entry"]["id"];a,b=ids[("observe",sid)],ids[("inquire",sid)]
        student.extend([[a],[b]]);teacher.append([a,b])
    for c in cross:
        code=ids[("compare",c["id"])]
        student.append([code]);teacher.append([code]);classroom.extend([[code],[code]])
    classroom.append([])
    sample=[[ids[("observe","okinawa-rail")]],[ids[("compare","water")]],[ids[("inquire","miyako-bitterling")]],[]]
    return {"student":student,"teacher":teacher,"classroom":classroom,"sample":sample,"sample-guide":[sample[0],sample[1]]},set(ids.values())

def pdf_streams(archive,manifest,sample):
    groups={"student":[],"teacher":[],"classroom":[],"sample":[]}
    for row in manifest["files"]:
        path=row["path"]
        if not path.startswith("pdf/"):continue
        name=Path(path).name
        m=re.fullmatch(r"(student|teacher)(?:-(\d+)-(\d+))?\.pdf",name)
        if m:
            group=m.group(1);start=int(m.group(2) or 1);end=int(m.group(3) or GROUPS[group])
        elif name=="classroom-guide.pdf":group,start,end="classroom",1,12
        else:raise ValueError("unexpected pack PDF")
        groups[group].append((start,end,path))
    with zipfile.ZipFile(archive) as z:
        for group in ("student","teacher","classroom"):
            pos=1
            for start,end,path in sorted(groups[group]):
                if start!=pos or end<start or end>GROUPS[group]:raise ValueError("missing, duplicate or unordered PDF pages")
                yield group,start,end,path,z.read(path)
                pos=end+1
            if pos!=GROUPS[group]+1:raise ValueError("incomplete group")
    yield "sample",1,4,sample.name,sample.read_bytes()
    guide=sample.with_name("free-sample-use-guide-review.pdf")
    yield "sample-guide",1,2,guide.name,guide.read_bytes()

def render_pages(stage,archive,manifest,sample):
    expected,allcodes=expected_codes()
    records=[]
    for group,start,end,path,raw in pdf_streams(archive,manifest,sample):
        with fitz.open(stream=raw,filetype="pdf") as pdf:
            if len(pdf)!=end-start+1:raise ValueError("actual page count mismatch: "+path)
            for offset,p in enumerate(pdf):
                n=start+offset;txt=p.get_text().replace(" ","").replace("\n","")
                if len(txt)<35 or "制作試作" not in txt or "販売不可" not in txt:raise ValueError("blank page or missing review notice")
                if abs(p.rect.width-210/25.4*72)>1 or abs(p.rect.height-297/25.4*72)>1:raise ValueError("not A4")
                found=sorted(set(re.findall(r"IC01-(?:\d{2}-[AB]|C\d{2})",txt)))
                want=expected[group][n-1]
                # The sample adult guide lists all three sample codes together.
                if group=="sample" and n==4:want=[x[0] for x in expected["sample"][:3]]
                if set(found)!=set(want) or not set(found)<=allcodes:raise ValueError("worksheet ID mismatch "+group+" "+str(n))
                paths={}
                for mode,space in (("color",fitz.csRGB),("gray",fitz.csGRAY)):
                    folder=stage/"pages"/mode/group;folder.mkdir(parents=True,exist_ok=True)
                    dest=folder/("%03d.png"%n)
                    pix=p.get_pixmap(matrix=fitz.Matrix(2,2),colorspace=space,alpha=False)
                    pix.save(dest)
                    with Image.open(dest) as im:
                        if im.size!=(pix.width,pix.height):raise ValueError("page render dimensions mismatch")
                        im.load()
                        if im.getextrema()==(255,255) or im.getextrema()==((255,255),(255,255),(255,255)):raise ValueError("blank raster")
                    paths[mode]=dest.relative_to(stage).as_posix()
                records.append({"group":group,"page":n,"sourcePdf":path,"worksheetIds":found,"textCharacters":len(txt),"images":len(p.get_image_info()),"dpi":144,"renders":paths,"visualReview":"pending","printReview":"pending"})
    if len(records)!=sum(GROUPS.values()) or len({(r["group"],r["page"]) for r in records})!=sum(GROUPS.values()):raise ValueError("90 distinct pages required")
    return records
def contact_sheets(stage,records):
    result=[]
    for group in GROUPS:
        rows=[r for r in records if r["group"]==group]
        for mode in ("color","gray"):
            for first in range(0,len(rows),6):
                chunk=rows[first:first+6]
                sheet=Image.new("RGB",(1020,1010),"#e6e9e4")
                draw=ImageDraw.Draw(sheet)
                draw.text((20,10),f"{group.upper()} / {mode.upper()} / pages {chunk[0]['page']}-{chunk[-1]['page']} / REVIEW ONLY",fill="#18372f")
                for i,row in enumerate(chunk):
                    x=16+(i%3)*336;y=38+(i//3)*482
                    with Image.open(stage/row["renders"][mode]) as im:
                        thumb=im.convert("RGB");thumb.thumbnail((316,447),Image.Resampling.LANCZOS)
                        sheet.paste(thumb,(x+(316-thumb.width)//2,y))
                    draw.text((x,y+452),f"p. {row['page']:02d} / pending",fill="#18372f")
                rel=Path("contact")/mode/(f"{group}-{first//6+1:02d}.png")
                dest=stage/rel;dest.parent.mkdir(parents=True,exist_ok=True);sheet.save(dest)
                result.append(rel.as_posix())
    return result
def review(pack_root,sample_root,out):
    out=require_private(out)
    if out.exists():raise ValueError("new review directory required")
    archive,manifest=load_pack(pack_root)
    sample,sr=load_sample(sample_root)
    with tempfile.TemporaryDirectory(prefix="inochi-review-") as td:
        stage=Path(td)/"review";stage.mkdir()
        records=render_pages(stage,archive,manifest,sample)
        sheets=contact_sheets(stage,records)
        report={"schema":1,"status":"draft-not-for-sale","releaseAllowed":False,"packSHA256":sha(archive),"sampleSHA256":sha(sample),"sampleGuideSHA256":sha(sample.with_name("free-sample-use-guide-review.pdf")),"pages":len(records),"pageGroups":GROUPS,"renderCount":2*len(records),"contactSheets":sheets,"records":records,"checks":{"fileIntegrity":"passed","pageCount":"passed","worksheetIDs":"passed","renderedColorAndGray":"passed","humanVisualReview":"pending","physicalPrint":"pending","scienceReview":"pending","rightsReview":"pending","actualUsers":"pending","officialURLAndQR":"pending","publicationApproval":"pending"}}
        (stage/"review-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        lines=["# 全ページ校正チェックシート","自動レンダリングは完了。目視・実機印刷・科学・権利審査・公開承認は未実施。","|ページ|文字・図の読みやすさ|余白・書き込み欄|出典・ID|白黒での識別|修正事項|","|---|---|---|---|---|---|"]
        for r in records:lines.append(f"|{r['group']} {r['page']:02d}|未確認|未確認|未確認|未確認||")
        (stage/"manual-review.md").write_text("\n".join(lines)+"\n",encoding="utf-8")
        out.mkdir(parents=True,exist_ok=False)
        try:
            for p in stage.iterdir():
                if p.is_dir():shutil.copytree(p,out/p.name)
                else:shutil.copy2(p,out/p.name)
        except BaseException:
            shutil.rmtree(out);raise
    return report
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--pack",required=True,type=Path);p.add_argument("--sample",required=True,type=Path);p.add_argument("--out",required=True,type=Path)
    a=p.parse_args();r=review(a.pack,a.sample,a.out);print(json.dumps({k:v for k,v in r.items() if k!="records"},ensure_ascii=False,indent=2))
