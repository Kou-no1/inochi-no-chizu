"""Read-only audit of the distinct Phase 96 private proof archive."""
import argparse
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path
from PIL import Image, ImageChops

HERE=Path(__file__).resolve().parent
REPORT=HERE/"phase96-beetle-elytra-proof.json"
ARCHIVE_SHA="2525d985e66024066da903b0a7d888732f4d072204c2897a1814f3f39b54ab8c"
def digest(raw):
    return hashlib.sha256(raw).hexdigest()
def read_report():
    return json.loads(REPORT.read_text(encoding="utf-8"))
def validate_report(r, prior):
    if r["releaseAllowed"] is not False or r["mode"]!="draft-not-for-sale" or r["replacesExistingHash"] is not False:
        raise ValueError("draft status required")
    if r["id"]!="sharp-diving-beetle-elytra-phase96" or r["speciesId"]!="sharp-diving-beetle" or r["origin"]!="gpt-images" or r["upscaled"] is not False:
        raise ValueError("unexpected identity")
    old=next(x for x in prior["dedicated"] if x["id"]=="elytra-original")
    if r["previousMissingOriginal"]["sha256"]!=old["sha256"] or r["original"]["sha256"]==old["sha256"]:
        raise ValueError("old original identity changed")
    if any(r[key]!="pending" for key in ("scienceReview","rightsReview","publicationReview")):
        raise ValueError("independent reviews pending")
    if r["visualReview"]["status"]!="revision-required":
        raise ValueError("revision required")
    w,h=r["original"]["nativePixels"]
    if [w,h]!=[1024,1536] or len(r["crops"])!=3 or {c["id"] for c in r["crops"]}!={"seam","margin","surface"}:
        raise ValueError("invalid native inventory")
    hashes=set()
    for x in [r["original"],*r["crops"],r["proof"]]:
        if not re.fullmatch(r"[a-f0-9]{64}",x["sha256"]) or x["sha256"] in hashes or not 0<x["bytes"]<=40_000_000:
            raise ValueError("invalid record hash/size")
        hashes.add(x["sha256"])
    for c in r["crops"]:
        x,y,cw,ch=c["box"]
        if min(x,y)<0 or min(cw,ch)<=0 or x+cw>w or y+ch>h or c["nativePixels"]!=[cw,ch]:
            raise ValueError("crop bounds")
        if 25.4/min(44/cw,29/ch)<300:
            raise ValueError("crop placement resolution")
    if len(r["proof"]["placements"])!=4 or min(x["effectivePpi"] for x in r["proof"]["placements"])!=r["checks"]["minEffectivePpi"]:
        raise ValueError("placement record mismatch")
    if r["checks"]["minEffectivePpi"]<300 or r["checks"]["pdfImages"]!=4 or r["checks"]["physicalPrint"]!="pending":
        raise ValueError("invalid proof status")
def verify_archive(path):
    path=Path(path)
    if not path.is_file() or path.stat().st_size>40_000_000 or digest(path.read_bytes())!=ARCHIVE_SHA:
        raise ValueError("archive differs from reviewed bytes")
    r=read_report()
    validate_report(r,json.loads((HERE/"detail-collection-phase70.json").read_text(encoding="utf-8")))
    assets=[r["original"],*r["crops"]]
    expected={a["file"] for a in assets}|{"proof/"+r["proof"]["file"],"review-report.json","README.txt"}
    with zipfile.ZipFile(path) as z:
        if len(z.namelist())!=len(expected) or set(z.namelist())!=expected or z.testzip() is not None:
            raise ValueError("archive inventory")
        if json.loads(z.read("review-report.json"))!=r:
            raise ValueError("report mismatch")
        images={}
        for a in assets:
            raw=z.read(a["file"])
            if len(raw)!=a["bytes"] or digest(raw)!=a["sha256"]:
                raise ValueError("PNG hash mismatch")
            with Image.open(io.BytesIO(raw)) as im:
                if im.format!="PNG" or im.mode!="RGB" or list(im.size)!=a["nativePixels"]:
                    raise ValueError("PNG dimensions or format")
                im.load()
                images[a["file"]]=im.copy()
        original=images[r["original"]["file"]]
        for c in r["crops"]:
            x,y,w,h=c["box"]
            if ImageChops.difference(original.crop((x,y,x+w,y+h)),images[c["file"]]).getbbox() is not None:
                raise ValueError("not a native pixel crop")
        pdf=z.read("proof/"+r["proof"]["file"])
        if not pdf.startswith(b"%PDF-") or len(pdf)!=r["proof"]["bytes"] or digest(pdf)!=r["proof"]["sha256"]:
            raise ValueError("proof hash mismatch")
    return {"verifiedPngs":4,"verifiedProof":True,"releaseAllowed":False}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive",type=Path)
    args=p.parse_args()
    print(json.dumps(verify_archive(args.archive),ensure_ascii=False))
