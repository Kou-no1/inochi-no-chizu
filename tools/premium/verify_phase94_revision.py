"""Verify the Phase 94 private comparison archive without writing or approving assets."""
import argparse
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path
from PIL import Image, ImageChops

HERE = Path(__file__).resolve().parent
def digest(data):
    return hashlib.sha256(data).hexdigest()

def load_record():
    return json.loads((HERE/"phase94-beetle-head-revision.json").read_text(encoding="utf-8"))

def validate_record(r, old, registry):
    if r["id"] != "sharp-diving-beetle-head-phase94" or r["mode"] != "draft-not-for-sale" or r["releaseAllowed"] is not False or r["replacesExistingHash"] is not False:
        raise ValueError("not a distinct private candidate")
    if any(r[k] != "pending" for k in ("scienceReview","rightsReview","publicationReview")):
        raise ValueError("review approval forbidden")
    if r["visualReview"]["status"] != "revision-candidate-independent-review-pending":
        raise ValueError("revision review status")
    if r["comparisonOriginal"] != old["original"]:
        raise ValueError("comparison original mismatch")
    missing = next(x for x in registry["dedicated"] if x["id"] == "head-original")
    if r["previousMissingOriginal"]["sha256"] != missing["sha256"] or r["previousMissingOriginal"]["status"] != "still-missing":
        raise ValueError("missing original identity changed")
    if r["original"]["sha256"] in {missing["sha256"], old["original"]["sha256"]}:
        raise ValueError("new candidate must have a distinct hash")
    for a in (r["original"],r["comparisonOriginal"],r["proof"],r["archive"]):
        if not re.fullmatch(r"[a-f0-9]{64}",a["sha256"]) or not 0<a["bytes"]<=40_000_000:
            raise ValueError("invalid asset record")
    if not re.fullmatch(r"[a-f0-9]{64}",r["embeddedReportSha256"]):
        raise ValueError("invalid report hash")
    if r["original"]["nativePixels"] != [1536,1024] or r["comparisonOriginal"]["nativePixels"] != [1536,1024]:
        raise ValueError("invalid native dimensions")
    if r["proof"]["pages"] != 2 or r["proof"]["imagePlacements"] != 8 or r["proof"]["minEffectivePpi"] < 300 or r["checks"]["nativeCrops"] != 5 or r["checks"]["physicalPrint"] != "pending":
        raise ValueError("proof status")

def verify_archive(path):
    r=load_record()
    old=json.loads((HERE/"phase93-beetle-head-proof.json").read_text(encoding="utf-8"))
    registry=json.loads((HERE/"detail-collection-phase70.json").read_text(encoding="utf-8"))
    validate_record(r,old,registry)
    path=Path(path)
    if not path.is_file() or path.stat().st_size!=r["archive"]["bytes"] or digest(path.read_bytes())!=r["archive"]["sha256"]:
        raise ValueError("archive differs from reviewed bytes")
    with zipfile.ZipFile(path) as z:
        raw=z.read("review-report.json")
        if digest(raw)!=r["embeddedReportSha256"]:
            raise ValueError("embedded report hash mismatch")
        a=json.loads(raw)
        for k in ("id","mode","releaseAllowed","original","comparisonOriginal","previousMissingOriginal","replacesExistingHash","scienceReview","rightsReview","publicationReview"):
            if a[k]!=r[k]:
                raise ValueError("report mismatch: "+k)
        if a["origin"]!="gpt-images" or a["upscaled"] is not False:
            raise ValueError("origin")
        crops=a["crops"]
        keys={(c["originalPhase"],c["id"]) for c in crops}
        if len(crops)!=5 or keys!={(94,"antenna"),(94,"eye"),(94,"pronotum"),(93,"posterior"),(94,"posterior")}:
            raise ValueError("crop inventory")
        assets=[r["comparisonOriginal"],r["original"],*crops]
        expected={x["file"] for x in assets}|{"proof/"+r["proof"]["file"],"review-report.json","README.txt"}
        if len(z.namelist())!=len(expected) or set(z.namelist())!=expected or z.testzip() is not None:
            raise ValueError("archive inventory")
        images={}
        for x in assets:
            raw=z.read(x["file"])
            if len(raw)!=x["bytes"] or digest(raw)!=x["sha256"]:
                raise ValueError("PNG bytes mismatch")
            with Image.open(io.BytesIO(raw)) as im:
                if im.format!="PNG" or im.mode!="RGB" or list(im.size)!=x["nativePixels"]:
                    raise ValueError("PNG format/dimensions")
                im.load()
                images[x["file"]]=im.copy()
        originals={93:images[r["comparisonOriginal"]["file"]],94:images[r["original"]["file"]]}
        for crop in crops:
            x,y,w,h=crop["box"]
            if min(x,y)<0 or min(w,h)<=0 or x+w>1536 or y+h>1024 or crop["nativePixels"]!=[w,h]:
                raise ValueError("crop bounds")
            if ImageChops.difference(originals[crop["originalPhase"]].crop((x,y,x+w,y+h)),images[crop["file"]]).getbbox() is not None:
                raise ValueError("not native crop")
        if next(x for x in crops if x["id"]=="posterior" and x["originalPhase"]==93)["box"] != next(x for x in crops if x["id"]=="posterior" and x["originalPhase"]==94)["box"]:
            raise ValueError("comparison crop coordinate mismatch")
        pdf=z.read("proof/"+r["proof"]["file"])
        if not pdf.startswith(b"%PDF-") or len(pdf)!=r["proof"]["bytes"] or digest(pdf)!=r["proof"]["sha256"]:
            raise ValueError("PDF bytes mismatch")
        placements=a["proof"]["placements"]
        if len(placements)!=8 or min(x["effectivePpi"] for x in placements)!=r["proof"]["minEffectivePpi"] or any(x["effectivePpi"]<300 for x in placements):
            raise ValueError("recorded placement resolution")
    return {"verifiedPngs":7,"verifiedNativeCrops":5,"verifiedProofBytes":True,"releaseAllowed":False}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive",type=Path)
    print(json.dumps(verify_archive(p.parse_args().archive),ensure_ascii=False))
