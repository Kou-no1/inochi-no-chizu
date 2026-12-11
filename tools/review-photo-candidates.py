"""Fetch reference-photo candidates into an isolated review directory, never publish."""
import argparse,importlib.util,json,hashlib,re
from pathlib import Path
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
PLAN=ROOT/"tools/photo-candidates-phase87.json"
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def prepare_rows(plan,index,catalog):
    if plan.get("schema")!=1 or plan.get("mode")!="candidate-review-only" or plan.get("releaseAllowed") is not False:
        raise ValueError("review-only plan required")
    rows=plan["photos"];seen=set()
    for r in rows:
        id=r["id"]
        if not re.fullmatch(r"[a-z0-9-]+",id) or id in seen or id in index or catalog.get(id)!=r["scientific"]:
            raise ValueError("existing, duplicate, or mismatched species")
        if r.get("status")!="pending-visual-review" or r.get("priority") not in ("museum","captive","review-only"):
            raise ValueError("invalid candidate status")
        if not r["source"].startswith("https://commons.wikimedia.org/wiki/File:") or not r["author"] or not r["licenses"]:
            raise ValueError("missing rights record")
        seen.add(id)
    return rows
def build(out,importer=None):
    out=Path(out).resolve()
    if out.exists() or out.is_relative_to(ROOT):raise ValueError("new output outside repository required")
    plan=json.loads(PLAN.read_text(encoding="utf-8"))
    index=json.loads((ROOT/"assets/photo-index.json").read_text(encoding="utf-8"))
    source=(ROOT/"data.mjs").read_text(encoding="utf-8")
    entries=json.loads(source[source.index("["):source.index("\n];")+2])
    rows=prepare_rows(plan,index,{e["id"]:e["scientific"] for e in entries})
    if importer is None:
        spec=importlib.util.spec_from_file_location("photo_importer",ROOT/"tools/import-photos.py")
        importer=importlib.util.module_from_spec(spec);spec.loader.exec_module(importer)
    out.mkdir(parents=True,exist_ok=False)
    assets=out/"assets"/"photos";assets.mkdir(parents=True)
    importer.OUT=assets;importer.MANIFEST=plan
    fetchable=[r for r in rows if r["priority"] in ("museum","captive")]
    info=importer.metadata(fetchable);results=[];failures={}
    for row in rows:
        id=row["id"]
        if row["priority"]=="review-only":
            failures[id]="context and location review pending";continue
        try:
            m=importer.import_photo(row,info.get(id))
            for kind,v in m["variants"].items():
                f=assets/(id+"-"+kind+".webp")
                if f.stat().st_size!=v["bytes"] or digest(f)!=v["sha256"]:raise ValueError("candidate hash mismatch")
                with Image.open(f) as im:
                    if im.format!="WEBP" or im.size!=(v["width"],v["height"]):raise ValueError("candidate dimensions")
                    im.load()
            m["status"]="candidate-pending-visual-review";m["releaseAllowed"]=False
            results.append({"id":id,"media":m,"reviewContext":row["reviewContext"]})
        except Exception as e:
            failures[id]=str(e)
            for kind in ("card","zoom"):(assets/(id+"-"+kind+".webp")).unlink(missing_ok=True)
    report={"schema":1,"mode":"candidate-review-only","releaseAllowed":False,"candidates":len(rows),"downloadEligible":len(fetchable),"downloaded":len(results),"items":results,"pending":failures,"hold":plan["hold"],"reviews":{"subject":"pending","rights":"pending","location":"pending","visual":"pending"}}
    (out/"candidate-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    credits=["# Candidate reference photographs - NOT FOR RELEASE",""]
    for r in results:
        m=r["media"];credits.append(f'- {m["subject"]}: {m["author"]} / {m["source"]} / {m["license"]} ({m["licenseUrl"]}) / {m["changes"]}.')
    (out/"CREDITS.md").write_text("\n".join(credits)+"\n",encoding="utf-8")
    if results:
        sheet=Image.new("RGB",(960,430*((len(results)+1)//2)),"white");d=ImageDraw.Draw(sheet)
        for i,r in enumerate(results):
            x=10+(i%2)*480;y=10+(i//2)*430;m=r["media"]
            with Image.open(assets/(r["id"]+"-zoom.webp")) as im:
                preview=im.convert("RGB");preview.thumbnail((450,365),Image.Resampling.LANCZOS);sheet.paste(preview,(x+(450-preview.width)//2,y))
            d.text((x,y+372),r["id"],fill="#222")
            d.text((x,y+392),"REVIEW ONLY / "+m["author"]+" / "+m["license"],fill="#333")
        sheet.save(out/"contact-sheet.png")
    print(json.dumps({"candidates":len(rows),"downloaded":len(results),"pending":list(failures),"releaseAllowed":False},ensure_ascii=False))
    return report
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True);a=p.parse_args();build(a.out)
