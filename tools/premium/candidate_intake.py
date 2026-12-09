#!/usr/bin/env python3
"""Stage separately generated original PNGs as *unapproved* review candidates.

No generation, publishing, registration, or modification of existing production assets.
"""
import argparse
import hashlib
import io
import json
import math
import re
import zipfile
from pathlib import Path

from PIL import Image, ImageChops

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MAX_BYTES = 40_000_000
MAX_TOTAL = 200_000_000
MAX_PIXELS = 30_000_000
ID = re.compile(r"[a-z][a-z0-9-]{0,79}")
HEX = re.compile(r"[a-f0-9]{64}")

def sha(data):
    return hashlib.sha256(data).hexdigest()

def ppi(w, h, a, b):
    return math.floor(25.4 / min(a/w, b/h))

def read_png(path):
    if path.is_symlink() or not path.is_file() or path.stat().st_size > MAX_BYTES:
        raise ValueError("missing, linked, or oversized original: " + path.name)
    raw = path.read_bytes()
    if len(raw) > MAX_BYTES:
        raise ValueError("oversized original")
    return raw, decode_png(raw)

def decode_png(raw):
    with Image.open(io.BytesIO(raw)) as im:
        if im.format != "PNG" or getattr(im, "is_animated", False) or im.width * im.height > MAX_PIXELS:
            raise ValueError("static native PNG required")
        im.load()
        if im.mode != "RGB":
            if im.mode == "RGBA" and im.getchannel("A").getextrema() == (255, 255):
                return im.convert("RGB")
            raise ValueError("opaque RGB artwork required")
        return im.copy()

def encode(im):
    b = io.BytesIO()
    im.save(b, format="PNG", optimize=False)
    return b.getvalue()

def registry_sets(registry):
    if registry.get("volume") != "vol01":
        raise ValueError("wrong volume")
    drafts = registry.get("drafts", [])
    pending = registry.get("next", [])
    if len(drafts) + len(pending) != 20:
        raise ValueError("editorial inventory mismatch")
    known = {x["id"] for x in drafts}
    allowed = {x["id"]: x for x in pending}
    if len(known) != len(drafts) or len(allowed) != len(pending) or known & set(allowed):
        raise ValueError("duplicate editorial IDs")
    used = {x["sha256"] for x in drafts}
    blocked = {v["sha256"] for t in registry.get("revisionTrials", []) for v in t.get("variants", []) if v.get("status") == "revision-required"}
    if len(used) != len(drafts) or used & blocked or not all(isinstance(h, str) and HEX.fullmatch(h) for h in used | blocked):
        raise ValueError("invalid or conflicting editorial hashes")
    return allowed, used | blocked

def stage(input_dir, config, registry, out):
    input_dir, out = Path(input_dir).resolve(), Path(out).resolve()
    if out.exists() or out.is_relative_to(ROOT):
        raise ValueError("new private output path required")
    if not input_dir.is_dir():
        raise ValueError("input directory missing")
    allowed, excluded = registry_sets(registry)
    rows = config.get("items")
    if config.get("schema") != 1 or not isinstance(rows, list) or not 1 <= len(rows) <= len(allowed):
        raise ValueError("invalid intake config")
    seen, assets, reports = set(), {}, []
    for row in rows:
        sid = row.get("id")
        if not isinstance(sid, str) or not ID.fullmatch(sid) or sid not in allowed or sid in seen:
            raise ValueError("unknown, already registered, or duplicate species")
        seen.add(sid)
        check = row.get("visualCheck", {})
        if row.get("origin") != "gpt-images" or row.get("nativeOriginal") is not True or check.get("singleSpecimen") is not True or check.get("noTextOrPanels") is not True or not isinstance(check.get("note"), str) or not 1 <= len(check["note"].strip()) <= 1000:
            raise ValueError("explicit visual and native-origin attestations required")
        path = input_dir / (sid + ".png")
        raw, im = read_png(path)
        digest = sha(raw)
        if digest in excluded:
            raise ValueError("known rejected, registered, or duplicate digest")
        excluded.add(digest)
        w, h = im.size
        whole = ppi(w, h, 126, 84)
        if whole < 300:
            raise ValueError("whole-image placement below 300ppi")
        obs = row.get("observations")
        if not isinstance(obs, list) or len(obs) != 2:
            raise ValueError("exactly two native observation crops required")
        prefix = "intake/" + sid + "/"
        assets[prefix + "original.png"] = raw
        crops, boxes, titles = [], set(), set()
        for n, ob in enumerate(obs, 1):
            title, note, box = ob.get("title"), ob.get("note"), ob.get("box")
            if not isinstance(title, str) or not 1 <= len(title.strip()) <= 20 or title.strip() in titles or not isinstance(note, str) or not 1 <= len(note.strip()) <= 250:
                raise ValueError("distinct observation title and note required")
            if not isinstance(box, list) or len(box) != 4 or any(type(x) is not int for x in box):
                raise ValueError("invalid crop coordinates")
            x, y, cw, ch = box
            if min(x, y) < 0 or min(cw, ch) <= 0 or x+cw > w or y+ch > h or tuple(box) in boxes:
                raise ValueError("duplicate or out-of-bounds crop")
            crop_ppi = ppi(cw, ch, 43, 29)
            if crop_ppi < 300:
                raise ValueError("observation placement below 300ppi")
            boxes.add(tuple(box))
            titles.add(title.strip())
            original_crop = im.crop((x, y, x+cw, y+ch))
            name = prefix + "observation-" + str(n) + ".png"
            cb = encode(original_crop)
            if ImageChops.difference(decode_png(cb), original_crop).getbbox() is not None:
                raise ValueError("crop pixel mismatch")
            assets[name] = cb
            crops.append({"path":name, "title":title, "note":note, "box":box, "nativePixels":[cw,ch], "placementPpi":crop_ppi, "sha256":sha(cb)})
        reports.append({"id":sid, "status":"intake-pending", "original":prefix+"original.png", "sha256":digest, "bytes":len(raw), "nativePixels":[w,h], "placementPpi":whole, "visualAttestation":check, "originAttestation":"gpt-images, no upscale (declared, not independently proven)", "source":allowed[sid]["source"], "features":allowed[sid]["features"], "observations":crops, "scienceReview":"pending", "rightsReview":"pending", "publicationReview":"pending"})
    if sum(len(b) for b in assets.values()) > MAX_TOTAL:
        raise ValueError("candidate bundle exceeds size budget")
    report = {"schema":1, "mode":"intake-pending-not-for-sale", "releaseAllowed":False, "registered":False, "items":reports, "inventory":[{"path":k,"bytes":len(b),"sha256":sha(b)} for k,b in sorted(assets.items())]}
    assets["intake-report.json"] = (json.dumps(report, ensure_ascii=False, indent=2)+"\n").encode()
    assets["README.txt"] = ("制作確認用・公開販売不可\nこれは原画登録前の取り込み候補セットです。原画は既存制作ZIPに追加していません。科学・権利・画像内容の独立確認と台帳更新が別途必要です。入力の目視確認・由来は申告であり、自動認定ではありません。\n").encode()
    out.parent.mkdir(parents=True, exist_ok=True)
    created = False
    try:
        with out.open("xb") as target:
            created = True
            with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
                for name, b in sorted(assets.items()):
                    z.writestr(name, b)
        with zipfile.ZipFile(out) as z:
            if z.testzip() is not None or set(z.namelist()) != set(assets):
                raise ValueError("candidate ZIP integrity failure")
            for name, b in assets.items():
                if sha(z.read(name)) != sha(b):
                    raise ValueError("candidate ZIP hash mismatch")
    except BaseException:
        if created:
            out.unlink(missing_ok=True)
        raise
    return report

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--registry", type=Path, default=HERE/"editorial-review.json")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    report = stage(args.input, json.loads(args.config.read_text(encoding="utf-8")), json.loads(args.registry.read_text(encoding="utf-8")), args.out)
    print(json.dumps(report, ensure_ascii=False, indent=2))
