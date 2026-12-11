"""Validate the exact Phase 91 reviewed photo artifact. Never changes public media."""
import argparse, hashlib, io, json, zipfile
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
REVIEW=ROOT/"tools/photo-evidence-phase91.json"
def sha(b):return hashlib.sha256(b).hexdigest()
def verify(archive,review=None):
    review=review if review is not None else json.loads(REVIEW.read_text(encoding="utf-8"))
    if review.get("mode")!="editorial-review-only" or review.get("releaseAllowed") is not False:
        raise ValueError("review only")
    if sha(Path(archive).read_bytes())!=review["archiveSHA256"]:raise ValueError("archive digest mismatch")
    ids=set();expected={"CREDITS.md","candidate-report.json","contact-sheet.png"}
    with zipfile.ZipFile(archive) as z:
        if z.testzip() is not None:raise ValueError("archive CRC")
        if len(z.namelist())!=len(set(z.namelist())):raise ValueError("duplicate ZIP member")
        actual=json.loads(z.read("candidate-report.json"))
        if actual.get("mode")!="candidate-review-only" or actual.get("releaseAllowed") is not False:raise ValueError("unexpected candidate state")
        source={r["id"]:r["media"] for r in actual["items"]}
        if len(source)!=len(actual["items"]):raise ValueError("duplicate candidate")
        for row in review["items"]:
            id=row["id"]
            if id in ids or id not in source or row.get("releaseAllowed") is not False:raise ValueError("candidate identity")
            if any(row.get(k)!="pending" for k in ("independentIdentification","rightsFinal","locationFinal","publicationApproval")):raise ValueError("unapproved review state")
            ids.add(id);m=source[id]
            if m.get("releaseAllowed") is not False or m.get("status")!="candidate-pending-visual-review":raise ValueError("candidate state")
            for key in ("author","license","source","variants"):
                if row[key]!=m[key]:raise ValueError("metadata mismatch: "+key)
            if set(row["variants"])!={"card","zoom"}:raise ValueError("variant inventory")
            for kind,v in row["variants"].items():
                member=f"assets/photos/{id}-{kind}.webp"
                if v["path"]!="./"+member:raise ValueError("path mismatch")
                expected.add(member);raw=z.read(member)
                if len(raw)!=v["bytes"] or sha(raw)!=v["sha256"]:raise ValueError("image digest mismatch")
                with Image.open(io.BytesIO(raw)) as im:
                    im.load()
                    if im.format!="WEBP" or im.size!=(v["width"],v["height"]) or im.getexif() or any(im.info.get(k) for k in ("exif","xmp","icc_profile")):raise ValueError("image verification")
        if ids!=set(source) or set(z.namelist())!=expected or len(ids)!=review["reviewedItems"] or len(expected)-3!=review["verifiedWebPFiles"]:raise ValueError("archive inventory")
    return {"reviewed":len(ids),"files":len(expected)-3,"releaseAllowed":False}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("archive",type=Path);a=p.parse_args();print(json.dumps(verify(a.archive),ensure_ascii=False))
