"""Build a private, self-contained review room from three pinned source archives."""
import argparse, base64, hashlib, io, json, zipfile, re
from pathlib import Path
from PIL import Image, ImageChops
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
SPECS={
94:("head","頭部・前胸","71c4d9982ed86122ccf4ed26a78a5b6fac50c6e55f8ce661ef25a1eab4259b09","48731ad05dfd37835e636652c139ae8833bc547d6cd6cdd9b6df59b881c3f833"),
95:("swim","後脚・遊泳毛","ae773b76d46edcb016de29122a0a7fdb5d6d1a21f74c50f92dc43edc5b9ce2c3","86ece63d8953c1d93602e128637c485d707820ccf25a72c74e19f914b65e473b"),
96:("elytra","上翅","2525d985e66024066da903b0a7d888732f4d072204c2897a1814f3f39b54ab8c","682349afec5ecb33b9452bf3a951d3c919d9c7ffe3028ebefefda8f07575866f")}
def sha(b): return hashlib.sha256(b).hexdigest()
def read_phase(path,phase):
    key,title,digest,report_digest=SPECS[phase]
    path=Path(path)
    if path.stat().st_size>40_000_000 or sha(path.read_bytes())!=digest: raise ValueError("archive mismatch: "+str(phase))
    with zipfile.ZipFile(path) as z:
        raw=z.read("review-report.json")
        if sha(raw)!=report_digest: raise ValueError("report mismatch")
        r=json.loads(raw)
        if r["phase"]!=phase or r["speciesId"]!="sharp-diving-beetle" or r["releaseAllowed"] is not False or r["mode"]!="draft-not-for-sale" or r["origin"]!="gpt-images" or r["upscaled"] is not False or r["replacesExistingHash"] is not False or any(r[k]!="pending" for k in ("scienceReview","rightsReview","publicationReview")): raise ValueError("candidate state")
        originals={phase:r["original"]}
        if phase==94: originals[93]=r["comparisonOriginal"]
        rows=list(originals.values())+r["crops"]
        expected={a["file"] for a in rows}|{"proof/"+r["proof"]["file"],"README.txt","review-report.json"}
        if len(z.namelist())!=len(expected) or set(z.namelist())!=expected or z.testzip() is not None: raise ValueError("archive inventory")
        images={}; blobs={}
        for a in rows:
            name=a["file"]
            if not re.fullmatch(r"[a-z0-9-]+\.png",name): raise ValueError("unsafe image path")
            b=z.read(name)
            if len(b)!=a["bytes"] or sha(b)!=a["sha256"]: raise ValueError("image hash")
            with Image.open(io.BytesIO(b)) as im:
                if im.format!="PNG" or im.mode!="RGB" or list(im.size)!=a["nativePixels"]: raise ValueError("image format")
                im.load(); images[name]=im.copy()
            blobs[name]=b
        for c in r["crops"]:
            im=images[originals[c.get("originalPhase",phase)]["file"]];x,y,w,h=c["box"]
            if min(x,y)<0 or min(w,h)<=0 or x+w>im.width or y+h>im.height or c["nativePixels"]!=[w,h] or ImageChops.difference(im.crop((x,y,x+w,y+h)),images[c["file"]]).getbbox(): raise ValueError("crop mismatch")
        pdf=z.read("proof/"+r["proof"]["file"])
        if len(pdf)!=r["proof"]["bytes"] or sha(pdf)!=r["proof"]["sha256"]: raise ValueError("proof hash")
    def view(a,vid,label,kind,question,box=None):
        return {"id":vid,"label":label,"kind":kind,"question":question,"box":box,"file":a["file"],"pixels":a["nativePixels"],"sha256":a["sha256"],"data":"data:image/png;base64,"+base64.b64encode(blobs[a["file"]]).decode()}
    views=[view(r["original"],"original","専用原画","独立生成原画","原画全体を確認する")]
    views += [view(c,c["id"],c["label"],"原画の切り出し",c["question"],c["box"]) for c in r["crops"] if c["id"]!="posterior"]
    comparison=[]
    if phase==94:
        comparison=[view(r["comparisonOriginal"],"old-original","旧頭部案","旧独立生成原画・修正待ち","旧案は採用不可")]
        comparison += [view(c,"posterior-"+str(c["originalPhase"]),c["label"],"比較用切り出し",c["question"],c["box"]) for c in r["crops"] if c["id"]=="posterior"]
        if len(comparison)!=3 or comparison[1]["box"]!=comparison[2]["box"]: raise ValueError("comparison bounds")
    if len(views)!=4: raise ValueError("view count")
    sources=r.get("sources",[{"label":"京都府レッドデータブック2015（亜種の記述を含む）","url":r.get("source")}])
    return {"id":key,"phase":phase,"title":title,"status":r["visualReview"]["status"],"review":r["visualReview"],"sources":sources,"views":views,"comparison":comparison,"archiveSha256":digest,"reportSha256":report_digest}
def build(inputs,out,template=None):
    out=Path(out).resolve()
    if out.exists() or out.is_relative_to(ROOT): raise ValueError("new private output outside repository required")
    rooms=[read_phase(inputs[p],p) for p in SPECS]
    views=[v for r in rooms for v in r["views"]+r["comparison"]]
    if len(views)!=15 or len({v["sha256"] for v in views})!=15: raise ValueError("view inventory")
    payload={"schema":1,"mode":"draft-not-for-sale","releaseAllowed":False,"species":"シャープゲンゴロウモドキ","rooms":rooms}
    t=Path(template or HERE/"phase97-room.html").read_text(encoding="utf-8")
    if t.count("__ROOM_DATA__")!=1: raise ValueError("template placeholder")
    content=t.replace("__ROOM_DATA__",json.dumps(payload,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c"))
    with out.open("x",encoding="utf-8") as f: f.write(content)
    return {"mode":payload["mode"],"releaseAllowed":False,"rooms":3,"views":15,"originals":4,"nativeCrops":11,"activeOriginalCandidates":3,"activeNativeCrops":9,"file":out.name,"bytes":out.stat().st_size,"sha256":sha(out.read_bytes()),"archives":[{"phase":r["phase"],"sha256":r["archiveSha256"],"reportSha256":r["reportSha256"]} for r in rooms]}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    for n in SPECS: p.add_argument("--phase"+str(n),required=True,type=Path)
    p.add_argument("--out",required=True,type=Path);p.add_argument("--template",type=Path)
    args=p.parse_args();print(json.dumps(build({n:getattr(args,"phase"+str(n)) for n in SPECS},args.out,args.template),ensure_ascii=False,indent=2))
