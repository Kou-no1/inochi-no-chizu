"""Import only explicitly approved Commons photographs; never publish originals or EXIF."""
import hashlib, html, io, json, os, re, time, unicodedata
from pathlib import Path
from urllib.parse import urlencode, urlsplit, urlunsplit, quote, unquote
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from PIL import Image, ImageOps
ROOT=Path(__file__).resolve().parents[1]
MANIFEST=json.loads((ROOT/"tools/photo-allowlist.json").read_text(encoding="utf-8"))
OUT=ROOT/"assets/photos"
OUT.mkdir(parents=True,exist_ok=True)
Image.MAX_IMAGE_PIXELS=100_000_000
UA="InochiNoChizu educational atlas (https://github.com/Kou-no1/inochi-no-chizu; photo import)"
def request(url,limit=30*1024*1024):
    for attempt in range(3):
        try:
            with urlopen(Request(url,headers={"User-Agent":UA,"Accept":"application/json,image/*"}),timeout=35) as r:
                final=urlsplit(r.geturl())
                if final.scheme!="https" or final.hostname not in ("commons.wikimedia.org","upload.wikimedia.org","thumb.wikimedia.org"):
                    raise ValueError("unexpected redirected host")
                data=r.read(limit+1)
                if not data or len(data)>limit: raise ValueError("unexpected response size")
                return data
        except HTTPError as e:
            if e.code not in (429,502,503,504) or attempt==2: raise
            retry=e.headers.get("Retry-After","")
            delay=float(retry) if retry.isdigit() else 4*(attempt+1)
            if delay>60: raise RuntimeError("rate limit, retry window exceeds 60s")
            time.sleep(max(2,delay))
        except (TimeoutError,URLError):
            if attempt==2: raise
            time.sleep(4*(attempt+1))
def canonical(s):
    return unicodedata.normalize("NFC",s.removeprefix("File:").replace("_"," ")).strip()
def normalized(s):
    return "".join(ch for ch in unicodedata.normalize("NFKD",html.unescape(re.sub(r"<[^>]+>"," ",s))).casefold() if ch.isalnum())
def license_norm(s):
    return "CC0 1.0" if s in ("CC0","CC0 1.0") else s.strip()
def license_url(s):
    if s=="CC0 1.0": return "https://creativecommons.org/publicdomain/zero/1.0/"
    if not re.fullmatch(r"CC BY(?:-SA)? (?:2\.0|2\.5|3\.0|4\.0)",s): raise ValueError("unsupported license")
    return "https://creativecommons.org/licenses/"+("by-sa" if "BY-SA" in s else "by")+"/"+s.split()[-1]+"/"
def strip_tracking(url):
    p=urlsplit(url)
    if p.scheme!="https" or p.hostname not in ("upload.wikimedia.org","thumb.wikimedia.org"): raise ValueError("unexpected photo origin")
    return urlunsplit((p.scheme,p.netloc,p.path,"",""))
def metadata(rows):
    by_id={}
    for off in range(0,len(rows),10):
        batch=rows[off:off+10]
        try:
            url="https://commons.wikimedia.org/w/api.php?"+urlencode({"action":"query","format":"json","formatversion":"2","redirects":"1","titles":"|".join("File:"+r["file"] for r in batch),"prop":"imageinfo","iiprop":"url|size|mime|sha1|extmetadata","iiurlwidth":"1280"})
            q=json.loads(request(url,8*1024*1024))["query"]
            redirects={canonical(x["from"]):canonical(x["to"]) for x in q.get("normalized",[])+q.get("redirects",[])}
            for row in batch:
                name=canonical(row["file"])
                for _ in range(4):
                    if name not in redirects or redirects[name]==name: break
                    name=redirects[name]
                page=next((p for p in q.get("pages",[]) if canonical(p.get("title",""))==name),None)
                # Exact filename, allowing case/space normalization only. No unrelated redirects.
                if page and page.get("imageinfo") and name.casefold()==canonical(row["file"]).casefold():
                    by_id[row["id"]]=page["imageinfo"][0]
        except Exception as e:
            print("metadata batch failed:",str(e),flush=True)
        time.sleep(1.3)
    return by_id
def import_photo(row,info):
    if not info: raise ValueError("exact file unavailable")
    ext=info.get("extmetadata",{})
    artist=ext.get("Artist",{}).get("value","")
    license=license_norm(ext.get("LicenseShortName",{}).get("value",""))
    if not normalized(row["authorMatch"]) or normalized(row["authorMatch"]) not in normalized(artist):
        raise ValueError("artist does not match approved author")
    if license not in row["licenses"]: raise ValueError("license does not match approved license: "+license)
    original=strip_tracking(info["url"])
    target=strip_tracking(info.get("thumburl") or info["url"])
    if info.get("mime") not in ("image/jpeg","image/png","image/webp"): raise ValueError("unsupported original MIME")
    binary=request(target)
    with Image.open(io.BytesIO(binary)) as source:
        if source.format not in ("JPEG","PNG","WEBP") or getattr(source,"is_animated",False): raise ValueError("unsupported or animated image")
        source.load()
        img=ImageOps.exif_transpose(source).convert("RGB")
        # A fresh RGB image discards all source metadata (EXIF/GPS/XMP/ICC).
        clean=Image.new("RGB",img.size)
        clean.paste(img)
    variants={}
    for label,pixels,quality in (("card",640,86),("zoom",1280,89)):
        work=clean.copy()
        work.thumbnail((pixels,pixels),Image.Resampling.LANCZOS)
        buf=io.BytesIO()
        work.save(buf,"WEBP",quality=quality,method=6,exif=b"",xmp=b"",icc_profile=b"")
        blob=buf.getvalue()
        if len(blob)>1_500_000: raise ValueError("WebP exceeds size budget")
        with Image.open(io.BytesIO(blob)) as check:
            check.load()
            if check.format!="WEBP" or check.getexif() or any(k in check.info and check.info[k] for k in ("exif","xmp","icc_profile")):
                raise ValueError("WebP did not pass metadata validation")
        variants[label]=(blob,work.size)
    result={"status":"licensed-reference","kind":row["kind"],"subject":row["subject"],"file":row["file"],"author":row["author"],"license":license,"licenseUrl":license_url(license),"source":"https://commons.wikimedia.org/wiki/File:"+quote(row["file"],safe=""),"originalUrl":original,"width":info["width"],"height":info["height"],"checked":MANIFEST["reviewed"],"verification":"local-webp","changes":"WebP変換・表示用縮小・メタデータ除去"+("。"+row["priorChanges"] if row.get("priorChanges") else ""),"local":True,"variants":{}}
    for label,(blob,size) in variants.items():
        filename=row["id"]+"-"+label+".webp"
        (OUT/filename).write_bytes(blob)
        result["variants"][label]={"path":"./assets/photos/"+filename,"width":size[0],"height":size[1],"bytes":len(blob),"sha256":hashlib.sha256(blob).hexdigest()}
    result["url"]=result["variants"]["card"]["path"]
    result["zoomUrl"]=result["variants"]["zoom"]["path"]
    return result
def main():
    rows=MANIFEST["photos"]
    ids=[r["id"] for r in rows]
    if len(ids)!=len(set(ids)) or any(not re.fullmatch(r"[a-z0-9-]+",i) for i in ids): raise ValueError("invalid approved ids")
    previous=json.loads((ROOT/"assets/photo-index.json").read_text(encoding="utf-8"))
    def reusable(row):
        m=previous.get(row["id"],{})
        return (m.get("file")==row["file"] and m.get("author")==row["author"] and
                m.get("license") in row["licenses"] and m.get("kind")==row["kind"] and
                m.get("subject")==row["subject"] and m.get("verification")=="local-webp" and
                set(m.get("variants",{}))=={"card","zoom"})
    todo=[r for r in rows if not reusable(r)]
    info=metadata(todo)
    result={r["id"]:previous[r["id"]] for r in rows if reusable(r)}
    failures={}
    for row in todo:
        try:
            result[row["id"]]=import_photo(row,info.get(row["id"]))
            print(row["id"]+": converted",flush=True)
        except Exception as e:
            failures[row["id"]]=str(e)
            print(row["id"]+": skipped / "+str(e),flush=True)
        time.sleep(0.9)
    for k in list(result):
        if k not in ids: raise ValueError("unapproved cached photo "+k)
    paths=[v["path"] for m in result.values() for v in m["variants"].values()]
    if len(paths)!=len(set(paths)): raise ValueError("duplicate output path")
    for m in result.values():
        for v in m["variants"].values():
            path=ROOT/v["path"].removeprefix("./")
            if hashlib.sha256(path.read_bytes()).hexdigest()!=v["sha256"]: raise ValueError("local file digest mismatch")
    total=sum(v["bytes"] for m in result.values() for v in m["variants"].values())
    card_total=sum(m["variants"]["card"]["bytes"] for m in result.values())
    zoom_total=sum(m["variants"]["zoom"]["bytes"] for m in result.values())
    if card_total>12*1024*1024 or zoom_total>64*1024*1024: raise ValueError("image budget exceeded")
    index=json.dumps(result,ensure_ascii=False,indent=2,sort_keys=True)+"\n"
    (ROOT/"assets/photo-index.json").write_text(index,encoding="utf-8")
    (ROOT/"local-media.mjs").write_text("// Generated by tools/import-photos.py; keep asset rights and hashes.\nexport const localMedia = "+index.strip()+";\n",encoding="utf-8")
    sw=ROOT/"sw.js"
    js=sw.read_text(encoding="utf-8")
    shell_version=re.search(r'const CACHE="inochi-no-chizu-shell-(v\d+)-[a-f0-9]{12}";',js)
    if not shell_version: raise ValueError("missing shell version")
    version="inochi-no-chizu-shell-"+shell_version.group(1)+"-"+hashlib.sha256(index.encode()).hexdigest()[:12]
    js=re.sub(r'const CACHE="inochi-no-chizu-shell-[^"]+";',lambda _: 'const CACHE="'+version+'";',js,count=1)
    js=re.sub(r'const PHOTO_SHELL=\[[^\n]*?\];',lambda _: "const PHOTO_SHELL="+json.dumps(paths,separators=(",",":"))+";",js,count=1)
    sw.write_text(js,encoding="utf-8")
    # Derivatives remain individually licensed; rights labels do not relicense the application.
    ledger=["# ローカル写真の出典・ライセンス台帳","",f"WebP登録 {len(result)}項目 / {len(paths)}ファイル / {total:,} bytes。","","写真は各作品のライセンスに従います。AI生成画像ではありません。","","|ID|被写体|作者・出典|ライセンス|加工|","|---|---|---|---|---|"]
    for id,m in sorted(result.items()):
        ledger.append("|"+id+"|"+m["subject"]+"|["+m["author"]+"]("+m["source"]+")|["+m["license"]+"]("+m["licenseUrl"]+")|"+m["changes"]+"|")
    (ROOT/"docs/local-photo-credits.md").write_text("\n".join(ledger)+"\n",encoding="utf-8")
    (ROOT/"photo-import-report.json").write_text(json.dumps({"approved":len(rows),"localized":len(result),"files":len(paths),"bytes":total,"cardBytes":card_total,"zoomBytes":zoom_total,"skipped":failures,"note":"実バイト・ライセンス・作者・デコード・メタデータ検証。目視同定と端末検証は別。"},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"RESULT approved={len(rows)} localized={len(result)} files={len(paths)} bytes={total} skipped={len(failures)}",flush=True)
    if not result: raise SystemExit("No photos passed; no asset commit.")
if __name__=="__main__": main()
