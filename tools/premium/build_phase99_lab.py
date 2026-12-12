"""Build the private comparison lab from the exact Phase98 review artifact.

Images are checked, never regenerated or re-encoded.  The public repository
contains this builder and its template; the image-bearing output stays outside it.
"""

import argparse
import base64
import binascii
import copy
import hashlib
import io
import json
import os
from pathlib import Path
import re
from urllib.parse import urlsplit

from PIL import Image


HERE = Path(__file__).resolve().parent
SOURCE_SHA256 = "7d2be9fd5e4c40f5663bc15927baaff6596a4e322378a7fb4f5ea6a6877fa7d4"
SOURCE_BYTES = 48_825_662
DATA_PREFIX = "data:image/png;base64,"
STATUSES = {
    "initial-review-only",
    "revision-required",
    "revision-candidate-independent-review-pending",
}
HISTORICAL_VIEWS = {"old-original", "posterior-93"}
THEMES = [
    {
        "id": "body-cover", "title": "毛と羽",
        "question": "候補画像に描かれた毛と羽の向き・重なりを見比べ、照合資料で確かめたい箇所を記録する。",
        "limit": "生成候補の見た目だけで、実物の色・構造や保温力を決めない。",
        "left": "amami-rabbit/fur/original",
        "right": "japanese-ptarmigan/plumage/original",
    },
    {
        "id": "feet-claws", "title": "足と爪",
        "question": "候補画像の足先・爪・表面の描写を比べ、資料と異なる可能性がある箇所を探す。",
        "limit": "ライチョウの足は修正待ち。描かれた趾や爪の数を正解として扱わない。",
        "left": "amami-rabbit/paw/original",
        "right": "japanese-ptarmigan/feet/original",
    },
    {
        "id": "eyes-head", "title": "眼と頭",
        "question": "候補画像の眼の位置・輪郭を比べ、頭部全体や照合資料で確認したい点を記録する。",
        "limit": "眼の切り出しと頭部全体を表示。共通縮尺ではなく、視力や実物の眼の大きさは比較できない。",
        "left": "amami-rabbit/head/eye",
        "right": "giant-salamander/head/original",
    },
    {
        "id": "mouth-beak", "title": "口とくちばし",
        "question": "候補画像の口とくちばしの輪郭を比べ、照合資料と見直すべき形を記録する。",
        "limit": "ライチョウの頭部は修正待ち。画像だけで食べ物・かむ力・食べ方を判断しない。",
        "left": "giant-salamander/head/original",
        "right": "japanese-ptarmigan/head/original",
    },
    {
        "id": "leg-joints", "title": "脚と関節",
        "question": "候補画像の脚のつながり・曲がり・先端の描写を比べ、各資料で確かめる箇所を記録する。",
        "limit": "遊泳脚は修正待ち。異なる生き物の脚を同じ構造として扱わず、画像から動きや力を断定しない。",
        "left": "amami-rabbit/paw/original",
        "right": "sharp-diving-beetle/swim/original",
    },
]


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def text_field(value, label):
    require(isinstance(value, str) and bool(value.strip()), "invalid " + label)
    return value


def digest_field(value, label):
    require(isinstance(value, str) and re.fullmatch(r"[0-9a-f]{64}", value),
            "invalid " + label)
    return value


def identifier(value, label):
    require(isinstance(value, str) and re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value),
            "invalid " + label)
    return value


def integer_list(value, length, label, minimum=0):
    require(isinstance(value, list) and len(value) == length and
            all(type(x) is int and x >= minimum for x in value), "invalid " + label)
    return value


def checked_image(view):
    """Return decoded pixels for validation while preserving the original data URL."""
    dims = integer_list(view.get("pixels"), 2, "image dimensions", 1)
    require(dims[0] * dims[1] <= 4_000_000, "image dimensions too large")
    digest = digest_field(view.get("sha256"), "image digest")
    data = view.get("data")
    require(isinstance(data, str) and data.startswith(DATA_PREFIX),
            "only embedded PNG data URLs are accepted")
    require(len(data) <= 14_000_000, "image data too large")
    try:
        raw = base64.b64decode(data[len(DATA_PREFIX):], validate=True)
    except (ValueError, binascii.Error) as error:
        raise ValueError("invalid image base64") from error
    require(sha(raw) == digest, "image digest mismatch")
    try:
        with Image.open(io.BytesIO(raw)) as image:
            require(image.format == "PNG" and image.mode == "RGB" and
                    list(image.size) == dims and getattr(image, "n_frames", 1) == 1,
                    "PNG format, mode or dimensions mismatch")
            image.load()
            return image.copy()
    except (OSError, SyntaxError) as error:
        raise ValueError("invalid PNG image") from error


def checked_sources(sources):
    require(isinstance(sources, list) and sources, "missing source references")
    result, unwrapped = [], 0
    for source in sources:
        require(isinstance(source, dict), "invalid source reference")
        label = text_field(source.get("label"), "source label")
        url = source.get("url")
        # The pinned Phase98 head room accidentally nests its source record here.
        # Unwrap that exact shape without altering the URL or inventing a source.
        if isinstance(url, dict):
            require(set(url) == {"label", "url"}, "invalid nested source reference")
            text_field(url.get("label"), "nested source label")
            url = url.get("url")
            unwrapped += 1
        text_field(url, "source URL")
        parsed = urlsplit(url)
        require(parsed.scheme == "https" and parsed.hostname and
                parsed.username is None and parsed.password is None and
                not any(c.isspace() for c in url), "source URL must be HTTPS")
        result.append({"label": label, "url": url})
    return result, unwrapped


def normalize_payload(payload):
    """Validate an in-memory Phase98 payload and normalize its immutable assets.

    This pure validator is also used with synthetic test data.  It does not claim
    a verified source artifact or attach curated themes; load_source does that
    only after checking the exact source file digest and complete inventory.
    """
    require(isinstance(payload, dict) and payload.get("schema") == 2 and
            payload.get("mode") == "draft-not-for-sale" and
            payload.get("releaseAllowed") is False, "invalid source review mode")
    species = payload.get("species")
    rooms = payload.get("rooms")
    require(isinstance(species, list) and species and isinstance(rooms, list) and rooms,
            "missing species or rooms")
    species_ids = set()
    for item in species:
        require(isinstance(item, dict), "invalid species")
        sid = identifier(item.get("id"), "species id")
        require(sid not in species_ids, "duplicate species id")
        species_ids.add(sid)
        text_field(item.get("name"), "species name")
        text_field(item.get("scientific"), "scientific name")
        require(type(item.get("rooms")) is int and item["rooms"] > 0, "invalid species room count")

    assets, room_ids, asset_ids, image_hashes = [], set(), set(), set()
    room_counts = dict.fromkeys(species_ids, 0)
    crops_verified = source_urls_normalized = 0
    for room in rooms:
        require(isinstance(room, dict), "invalid room")
        sid = room.get("speciesId")
        rid = room.get("id")
        require(sid in species_ids and isinstance(rid, str) and
                rid.startswith(sid + "/") and rid.count("/") == 1, "invalid room identity")
        identifier(rid.split("/")[1], "room id")
        require(rid not in room_ids, "duplicate room id")
        room_ids.add(rid)
        room_counts[sid] += 1
        title = text_field(room.get("title"), "room title")
        status = room.get("status")
        require(status in STATUSES, "unknown review status")
        phase = room.get("phase")
        require(type(phase) is int and 0 < phase <= 98, "invalid room phase")
        input_digest = digest_field(room.get("archiveSha256"), "source input digest")
        review = room.get("review")
        require(isinstance(review, dict), "missing review")
        pending = review.get("pending")
        require(isinstance(pending, list) and pending and
                all(isinstance(x, str) and x.strip() for x in pending), "missing review pending items")
        normalized_review = {"pending": copy.deepcopy(pending)}
        for key in ("observations", "changed"):
            if key in review:
                normalized_review[key] = text_field(review[key], "review " + key)
        require(len(normalized_review) > 1, "missing review observations")
        sources, unwrapped = checked_sources(room.get("sources"))
        source_urls_normalized += unwrapped
        require(isinstance(room.get("views"), list) and room["views"] and
                isinstance(room.get("comparison"), list), "invalid room views")
        views = room["views"] + room["comparison"]
        by_id, images = {}, {}
        for view in views:
            require(isinstance(view, dict), "invalid view")
            vid = identifier(view.get("id"), "view id")
            require(vid not in by_id, "duplicate view id")
            by_id[vid] = view
            images[vid] = checked_image(view)
        require("original" in by_id and by_id["original"].get("box") is None,
                "missing original image")

        for view in views:
            vid = view["id"]
            aid = rid + "/" + vid
            require(aid not in asset_ids, "duplicate asset identity")
            require(view["sha256"] not in image_hashes, "duplicate image digest")
            asset_ids.add(aid)
            image_hashes.add(view["sha256"])
            historical = vid in HISTORICAL_VIEWS
            require(not historical or rid == "sharp-diving-beetle/head",
                    "historical view outside registered head room")
            crop_box, parent = view.get("box"), None
            if crop_box is not None:
                integer_list(crop_box, 4, "crop box")
                x, y, width, height = crop_box
                require(width > 0 and height > 0 and view["pixels"] == [width, height],
                        "crop dimensions mismatch")
                parent_id = "old-original" if vid == "posterior-93" else "original"
                require(parent_id in by_id and by_id[parent_id].get("box") is None,
                        "missing crop parent")
                original = by_id[parent_id]
                require(x + width <= original["pixels"][0] and
                        y + height <= original["pixels"][1], "crop outside parent bounds")
                expected = images[parent_id].crop((x, y, x + width, y + height))
                require(expected.tobytes() == images[vid].tobytes(),
                        "crop pixels differ from registered parent")
                parent = {"id": rid + "/" + parent_id, "sha256": original["sha256"],
                          "pixels": copy.deepcopy(original["pixels"])}
                crops_verified += 1
            else:
                require(vid in {"original", "old-original"}, "view missing crop box")
            for key in ("label", "question", "kind", "file"):
                text_field(view.get(key), "view " + key)
            assets.append({
                "id": aid, "speciesId": sid, "roomId": rid, "roomTitle": title,
                "viewId": vid, "label": view["label"], "question": view["question"],
                "kind": view["kind"], "file": view["file"],
                "pixels": copy.deepcopy(view["pixels"]), "sha256": view["sha256"],
                "data": view["data"], "origin": "gpt-images", "upscaled": False,
                "status": "revision-required" if historical else status,
                "historical": historical, "phase": 93 if historical else phase,
                "review": copy.deepcopy(normalized_review), "sources": copy.deepcopy(sources),
                "sourceInputSha256": input_digest, "cropBox": copy.deepcopy(crop_box),
                "parentOriginal": parent,
            })
        for image in images.values():
            image.close()

    require(all(room_counts[s["id"]] == s["rooms"] for s in species),
            "species room count mismatch")
    return {
        "schema": 3, "phase": 99, "mode": "draft-not-for-sale", "releaseAllowed": False,
        "scienceReview": "pending", "rightsReview": "pending", "publicationReview": "pending",
        "species": copy.deepcopy(species), "assets": assets,
        "validation": {"cropPixelsVerified": crops_verified,
                       "legacySourceUrlsUnwrapped": source_urls_normalized},
    }


def unique_json_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "duplicate JSON field")
        result[key] = value
    return result


def load_source(source):
    path = Path(source)
    require(path.is_file() and path.stat().st_size == SOURCE_BYTES, "source size mismatch")
    raw = path.read_bytes()
    require(sha(raw) == SOURCE_SHA256, "source digest mismatch")
    matches = re.findall(rb'<script\b[^>]*\bid="payload"[^>]*>(.*?)</script>', raw, re.S)
    require(len(matches) == 1, "missing or duplicate source payload")
    try:
        payload = json.loads(matches[0], object_pairs_hook=unique_json_object)
    except (json.JSONDecodeError, UnicodeDecodeError) as error:
        raise ValueError("invalid source JSON") from error
    data = normalize_payload(payload)
    assets = data["assets"]
    require(len(data["species"]) == 4 and len(payload["rooms"]) == 10 and len(assets) == 25 and
            sum(a["parentOriginal"] is None for a in assets) == 11 and
            data["validation"]["cropPixelsVerified"] == 14, "source inventory mismatch")
    asset_ids = {a["id"] for a in assets}
    require(all(t[side] in asset_ids for t in THEMES for side in ("left", "right")),
            "theme references missing asset")
    data["source"] = {"phase": 98, "sha256": SOURCE_SHA256, "bytes": SOURCE_BYTES}
    data["themes"] = copy.deepcopy(THEMES)
    return data


def build(source, out, template=HERE / "phase99-lab.html"):
    """Validate everything before creating a new, external, image-bearing file."""
    target = Path(out)
    require(not os.path.lexists(target), "new private output required; existing path preserved")
    target = target.resolve()
    require(not target.is_relative_to(HERE.parents[1]), "private output must be outside repository")
    require(target.parent.is_dir(), "output parent directory must exist")
    if source is not None:
        require(target != Path(source).resolve(), "source must not be overwritten")
    template_path = Path(template)
    text = template_path.read_text(encoding="utf-8")
    require(text.count("__LAB_DATA__") == 1, "template must contain one __LAB_DATA__ token")
    data = load_source(source)
    encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    rendered = text.replace("__LAB_DATA__", encoded).encode("utf-8")
    with target.open("xb") as output:
        output.write(rendered)
    return {
        "schema": 1, "phase": 99, "mode": data["mode"], "releaseAllowed": False,
        "source": copy.deepcopy(data["source"]), "species": copy.deepcopy(data["species"]),
        "rooms": len({a["roomId"] for a in data["assets"]}), "views": len(data["assets"]),
        "originals": sum(a["parentOriginal"] is None for a in data["assets"]),
        "nativeCrops": data["validation"]["cropPixelsVerified"], "themes": len(data["themes"]),
        "historicalViews": sum(a["historical"] for a in data["assets"]),
        "validation": copy.deepcopy(data["validation"]),
        "file": target.name, "bytes": len(rendered), "sha256": sha(rendered),
        "scienceReview": "pending", "rightsReview": "pending", "publicationReview": "pending",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--template", type=Path, default=HERE / "phase99-lab.html")
    args = parser.parse_args()
    print(json.dumps(build(args.source, args.out, args.template), ensure_ascii=False, indent=2))
