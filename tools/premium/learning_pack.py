#!/usr/bin/env python3
"""Assemble a local draft educational product. No sale, upload, publication or release mode."""
import argparse
import json
import re
import shutil
import tempfile
import zipfile
from pathlib import Path

import fitz
import inquiry
import classroom
from build import check_pdf, sha, LIMIT

ROOT=inquiry.ROOT
SPEC=Path(__file__).with_name("learning-pack-spec.json")
ZIP_NAME="inochi-inquiry-vol01-draft.zip"
PREFIX="制作試作・販売不可"

def spec():
    value=json.loads(SPEC.read_text(encoding="utf-8"))
    if value.get("schema")!=1 or value.get("productId")!="inochi-inquiry-vol01" or value.get("status")!="draft-not-for-sale":
        raise ValueError("unsupported draft pack specification")
    if value.get("inclusion")!={"studentPages":46,"teacherPages":26,"classroomPages":12,"worksheets":45,"species":20,"crossTopics":5,"artIncluded":False,"qrIncluded":False}:
        raise ValueError("pack page or scope mismatch")
    gates=value.get("approvals",[])
    ids={"science","print","classroom","value","rights","url","store","assets","publication"}
    if len(gates)!=len(ids) or {r.get("id") for r in gates}!=ids or any(r.get("status")!="pending" for r in gates):
        raise ValueError("draft pack must not claim completed review")
    return value

def verify_pdf(path,row):
    if not path.is_file() or path.is_symlink() or path.stat().st_size!=row["bytes"] or sha(path)!=row["sha256"]:
        raise ValueError("generated file hash or size mismatch: "+path.name)
    if path.stat().st_size>LIMIT:
        raise ValueError("PDF exceeds internal attachment budget: "+path.name)
    check_pdf(path,row["pages"],210,297)
    with fitz.open(path) as pdf:
        for pg in pdf:
            t=pg.get_text().replace(" ","").replace("\n","")
            if "制作試作" not in t or "販売不可" not in t:
                raise ValueError("missing draft notice: "+path.name)
            if pg.get_images(full=True):
                raise ValueError("image unexpectedly included in text-only inquiry pack")
    return row["pages"]

def assemble_files(directory,workbook,teaching):
    if workbook.get("mode")!="draft-not-for-sale" or teaching.get("mode")!="draft-not-for-sale":
        raise ValueError("draft reports required")
    if workbook.get("artIncluded") is not False or teaching.get("artIncluded") is not False or workbook.get("qrIncluded") is not False or teaching.get("qrIncluded") is not False:
        raise ValueError("unexpected art or QR")
    if workbook.get("worksheetLinks")!=45 or workbook.get("species")!=20 or workbook.get("crossCurricular")!=5 or teaching.get("lessons")!=5:
        raise ValueError("content counts differ")
    totals={"student":0,"teacher":0,"classroom":0}
    result=[]
    files=[("workbook",r) for r in workbook["files"]]+[("classroom",teaching)]
    seen=set()
    for folder,r in files:
        name=r["file"]
        if not isinstance(name,str) or not re.fullmatch(r"(?:student|teacher)(?:-\d+-\d+)?\.pdf|classroom-guide\.pdf",name) or name in seen:
            raise ValueError("invalid or duplicate PDF name")
        seen.add(name)
        group="classroom" if name=="classroom-guide.pdf" else name.split("-",1)[0].split(".",1)[0]
        if (folder=="classroom")!=(group=="classroom"): raise ValueError("unexpected PDF category")
        src=directory/folder/name
        totals[group]+=verify_pdf(src,r)
        result.append((name,src,r))
    if totals!={"student":46,"teacher":26,"classroom":12}:
        raise ValueError("actual PDF page count mismatch")
    return result,totals

def text_files(s,totals):
    first=(
      PREFIX+"\n\n"+s["title"]+"\n商品ID："+s["productId"]+"\n版："+s["edition"]+"\n"
      +"このセットは編集・確認用で、公開・販売・再配布の許可を示すものではありません。\n\n"
      +"PDF構成：児童・生徒用46ページ、教師・保護者用26ページ、授業・家庭学習の手引き12ページ（計84ページ）。\n"
      +"原画、販売用QR、購入リンクは含みません。すべてA4縦。\n"
      +"45件の教材IDは学習室の「紙の教材とつなぐ」に対応します。正規公開URLは未確認。\n"
      +"教材内容・印刷・授業での使いやすさ・権利・兼業許可・販売条件の審査が必要です。\n"
      +"source/ は編集用データの抜粋であり、単独ではPDFビルダーを実行できません。\n"
      +"販売先の現行仕様、購入者の利用範囲、訂正方針は公開前に確定してください。\n")
    note=(
      "# 【公開・販売不可／確認用の下書き】"+s["title"]+"\n\n"
      +"## 無料記事部分の構成案\n"
      +"生き物について知るだけでなく、観察し、資料に根拠を求め、自分の考えを言葉にする学習パックの企画です。\n\n"
      +"対象の目安："+s["audience"]+"\n\n"
      +"まず無料アプリの観察室・比較・学習室と家庭・授業用進行メモを使う。商品紹介の実画面・無料見本は確認後に追加する。\n\n"
      +"## 有料部分の候補（未設定・購入不可）\n"
      +"| 内容 | ページ数 |\n|---|---:|\n| 児童・生徒用探究ワークブック | 46 |\n| 教師・保護者用ガイド | 26 |\n| 授業・家庭学習の手引き | 12 |\n| 合計 | 84 |\n\n"
      +"独自の価値："+s["distinction"]+"\n\n"
      +"無料でできること："+s["free"]+"\n\n"
      +"価格案：テーマ別探究パック "+str(s["proposedPriceYen"])+"円、教師向け拡張 "+str(s["teacherPackPriceHypothesisYen"])+"円。内容・価格・商品分割は需要検証後に決定する。実際の購入金額ではない。\n\n"
      +"想定環境："+s["environment"]+"\n\n"
      +"利用範囲の案："+s["useScopeProposal"]+"\n\n"
      +"訂正・更新："+s["correctionProposal"]+"\n\n"
      +"販売前の確認：学習効果や準備時間の短縮は未測定。教材・出典・PDF・画像・権利・価格・公開URL・販売条件を確かめ、ユーザーの承認があるまで記事を掲載しない。\n")
    return {"README-FIRST.txt":first,"note-draft.md":note}

def verify_archive(path,manifest):
    names={r["path"] for r in manifest["files"]}
    if len(names)!=len(manifest["files"]):raise ValueError("duplicate manifest file")
    with zipfile.ZipFile(path) as z:
        actual=z.namelist()
        if len(actual)!=len(set(actual)) or set(actual)!=names|{"pack-manifest.json"}:
            raise ValueError("archive inventory mismatch")
        if z.testzip() is not None:raise ValueError("archive CRC mismatch")
        if json.loads(z.read("pack-manifest.json"))!=manifest:raise ValueError("archive manifest mismatch")
        import hashlib
        for row in manifest["files"]:
            raw=z.read(row["path"])
            if len(raw)!=row["bytes"] or hashlib.sha256(raw).hexdigest()!=row["sha256"]:
                raise ValueError("archive member mismatch: "+row["path"])

def build_pack(out,browser_path=None):
    out=Path(out).resolve()
    if out.is_relative_to(ROOT) or out.exists():raise ValueError("private new output directory required")
    s=spec()
    with tempfile.TemporaryDirectory(prefix="inochi-learning-pack-") as td:
        temp=Path(td)
        workbook=inquiry.build(temp/"workbook",browser_path=browser_path)
        teaching=classroom.build(temp/"classroom",browser_path=browser_path)
        files,totals=assemble_files(temp,workbook,teaching)
        stage=temp/"package"
        stage.mkdir();(stage/"pdf").mkdir();(stage/"source").mkdir();(stage/"qa").mkdir()
        for name,src,r in files:shutil.copy2(src,stage/"pdf"/name)
        for name,txt in text_files(s,totals).items():(stage/name).write_text(txt,encoding="utf-8")
        for src in (SPEC,Path(__file__).with_name("inquiry-topics.json"),Path(__file__).with_name("classroom-plans.json"),ROOT/"worksheet-links.mjs",ROOT/"educator-data.mjs"):
            shutil.copy2(src,stage/"source"/src.name)
        for name,r in (("inquiry-report.json",workbook),("classroom-report.json",teaching),("review-checklist.json",{"status":"pending","releaseAllowed":False,"gates":s["approvals"]})):
            (stage/"qa"/name).write_text(json.dumps(r,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        manifest={"schema":1,"status":"draft-not-for-sale","releaseAllowed":False,"productId":s["productId"],"edition":s["edition"],"pages":sum(totals.values()),"pageGroups":totals,"artIncluded":False,"qrIncluded":False,"files":[{"path":p.relative_to(stage).as_posix(),"bytes":p.stat().st_size,"sha256":sha(p)} for p in sorted(stage.rglob("*")) if p.is_file()]}
        (stage/"pack-manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        archive=temp/ZIP_NAME
        with zipfile.ZipFile(archive,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for p in sorted(stage.rglob("*")):
                if p.is_file():z.write(p,p.relative_to(stage).as_posix())
        verify_archive(archive,manifest)
        out.mkdir(parents=True,exist_ok=False)
        try:
            shutil.copy2(archive,out/ZIP_NAME)
            shutil.copy2(stage/"pack-manifest.json",out/"pack-manifest.json")
            report={"mode":"draft-not-for-sale","releaseAllowed":False,"pages":84,"archive":ZIP_NAME,"bytes":archive.stat().st_size,"sha256":sha(archive),"memberCount":len(manifest["files"])+1}
            (out/"pack-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
            verify_archive(out/ZIP_NAME,manifest)
        except BaseException:
            shutil.rmtree(out)
            raise
    return report

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True);p.add_argument("--browser")
    a=p.parse_args();print(json.dumps(build_pack(a.out,a.browser),ensure_ascii=False,indent=2))
