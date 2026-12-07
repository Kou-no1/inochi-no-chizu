#!/usr/bin/env python3
"""Combine private premium art batches without modifying or publishing their masters."""
import argparse
import json
import shutil
from pathlib import Path
from build import inspect, read_catalog, sha

def read_plan(path):
    text=Path(path).read_text(encoding="utf-8").strip()
    prefix="export const premiumVolume = "
    if not text.startswith(prefix) or not text.endswith(";"):
        raise ValueError("unexpected premium plan format")
    plan=json.loads(text[len(prefix):-1])
    if plan.get("id")!="vol01" or len(plan.get("items",[]))!=20:
        raise ValueError("unexpected premium volume plan")
    ids=[row["id"] for row in plan["items"]]
    if len(set(ids))!=20:
        raise ValueError("duplicate editorial plan ID")
    return ids

def combine(manifests,out,catalog_path=None,plan_path=None):
    repo=Path(__file__).resolve().parents[2]
    out=Path(out).resolve()
    paths=[Path(p).resolve() for p in manifests]
    if not paths or len(paths)!=len(set(paths)):
        raise ValueError("distinct private batch manifests required")
    if (repo/"data.mjs").is_file():
        if out.is_relative_to(repo) or any(p.is_relative_to(repo) for p in paths):
            raise ValueError("private input and output must be outside the public repository")
        catalog_path=catalog_path or repo/"data.mjs"
        plan_path=plan_path or repo/"premium-data.mjs"
    if catalog_path is None or plan_path is None:
        raise ValueError("catalog and editorial plan required")
    catalog=read_catalog(catalog_path)
    plan=read_plan(plan_path)
    rows=[]
    ids=set()
    digests=set()
    for path in paths:
        m=json.loads(path.read_text(encoding="utf-8"))
        if m.get("volume","vol01")!="vol01":
            raise ValueError("only Vol.01 batches can be combined")
        for row in inspect(m,path.parent,False,catalog):
            sid=row["id"]
            if sid not in plan:
                raise ValueError("item outside Vol.01 editorial plan: "+sid)
            if sid in ids or row["sha256"] in digests:
                raise ValueError("duplicate item or master across batches: "+sid)
            if (repo/"data.mjs").is_file() and row["path"].is_relative_to(repo):
                raise ValueError("private masters must be outside the public repository")
            ids.add(sid)
            digests.add(row["sha256"])
            # Copy the source manifest row, not the inspect() runtime metadata.
            original=next(r for r in m["items"] if r["id"]==sid)
            rows.append((original,row["path"]))
    rows.sort(key=lambda pair:plan.index(pair[0]["id"]))
    # Output is exclusively created and only our newly created directory is cleaned on error.
    out.mkdir(parents=True,exist_ok=False)
    try:
        (out/"masters").mkdir()
        combined={"volume":"vol01","items":[],"publicationReview":{"status":"pending"}}
        for original,source in rows:
            rel="masters/"+original["id"]+".png"
            target=out/rel
            shutil.copyfile(source,target)
            if sha(target)!=original["sha256"]:
                raise ValueError("copied master digest mismatch")
            combined["items"].append({**original,"master":rel})
        inspect(combined,out,False,catalog)
        (out/"manifest.json").write_text(json.dumps(combined,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        report={"mode":"private-batch-not-for-sale","items":len(rows),"planned":len(plan),"missing":[sid for sid in plan if sid not in ids],"publicationReview":"pending","masters":[{"id":r["id"],"sha256":r["sha256"],"nativePixels":r["nativePixels"]} for r in combined["items"]]}
        (out/"batch-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    except BaseException:
        shutil.rmtree(out)
        raise
    return report

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest",type=Path,action="append",required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--catalog",type=Path)
    p.add_argument("--plan",type=Path)
    a=p.parse_args()
    print(json.dumps(combine(a.manifest,a.out,a.catalog,a.plan),ensure_ascii=False,indent=2))
