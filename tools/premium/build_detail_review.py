"""Build a private, read-only contact sheet from audited dedicated originals."""
import argparse,base64,html,json,zipfile
from pathlib import Path
from urllib.parse import urlsplit
from audit_detail_packs import audit,sha,expected_inventory,HERE

ROOT=HERE.parents[1]

# These are prompts for a reviewer, never an approval or publication state.
REVIEW_CHECKS = (
    ('morphology','形態：資料・実物との一致を確認したか'),
    ('coordinates','観察座標：指示された部位に対応するか'),
    ('evidence','根拠：資料名・版・該当箇所を記録したか'),
    ('rights','権利：原画・参照資料の利用条件を別途確認したか'),
    ('print','印刷：実寸・白黒・文字・細部を別途確認したか'),
)

def review_notes(row_id, e):
    fields=[]
    for key,label in REVIEW_CHECKS:
        fid='note-'+row_id+'-'+key
        fields.append('<label for="'+e(fid)+'"><input id="'+e(fid)+'" type="checkbox" autocomplete="off"> '+e(label)+'</label>')
    nid='memo-'+row_id
    return ('<section class="review-notes" aria-labelledby="heading-'+e(nid)+'"><h3 id="heading-'+e(nid)+'">確認メモ（承認ではありません）</h3>'
            '<p>確認作業の目安です。チェックしても審査状態は変わりません。入力は保存・送信されません。閉じる前に必要な内容を別途記録してください。</p>'
            '<fieldset><legend>確認作業のチェックリスト</legend>'+''.join(fields)+'</fieldset>'
            '<label class="memo-label" for="'+e(nid)+'">資料の該当箇所・気になる形態・修正案</label><textarea id="'+e(nid)+'" rows="4" autocomplete="off" spellcheck="false"></textarea>'
            '<p class="print-note">紙の確認用：画面の入力メモは印刷されません。資料名・該当箇所・修正案は下の欄に記録してください。</p><div class="paper-lines" aria-hidden="true"></div></section>')

def render(archives,spec,first,registry,out):
    out=Path(out).resolve()
    if out.exists() or out.is_relative_to(ROOT):
        raise ValueError('new private output required')
    report=audit(archives,spec,first,registry)
    expected,species,_=expected_inventory(spec,first,registry)
    verified={x['file']:x for x in report['items']}
    assets={}
    for archive in archives:
        with zipfile.ZipFile(archive) as z:
            for name in verified.keys() & set(z.namelist()):
                raw=z.read(name)
                if sha(raw)!=verified[name]['sha256']:
                    raise ValueError('original changed after audit: '+name)
                if name not in assets:
                    assets[name]=raw
    if set(assets)!=set(verified):
        raise ValueError('verified original missing after audit')
    e=lambda x:html.escape(str(x),quote=True)
    cards=[];available_nav=[];missing_nav=[]
    for name,row in expected.items():
        cfg=species[row['speciesId']]
        heading=e(cfg.get('name',row['speciesId']))+'｜'+e(row.get('title',row['id']))
        anchor='art-'+row['id']
        link='<a href="#'+e(anchor)+'">'+heading+'</a>'
        if name not in assets:
            missing_nav.append(link)
            cards.append('<article id="'+e(anchor)+'" class="missing"><h2>'+heading+'</h2><p>原本未取得：'+e(name)+'</p><p>登録候補・科学審査前。原画なしで目視審査を行わない。</p><a class="back-index" href="#review-index">原画一覧へ戻る</a></article>')
            continue
        available_nav.append(link)
        w,h=row['nativePixels'];parts={p['id']:p for p in cfg['parts']};sources={s['id']:s for s in cfg['sources']}
        points=row.get('points')
        if not isinstance(points,dict) or not points:raise ValueError('review points required')
        labels=[];markers=[];source_ids=[]
        for n,(pid,q) in enumerate(points.items(),1):
            p=parts.get(pid)
            if not p or not isinstance(q,list) or len(q)!=2 or any(type(x) is not int for x in q) or not 0<=q[0]<w or not 0<=q[1]<h:
                raise ValueError('invalid review point')
            label=e(p['label'])
            markers.append('<span class="marker" aria-hidden="true" style="left:'+str(q[0]/w*100)+'%;top:'+str(q[1]/h*100)+'%">'+str(n)+'</span>')
            labels.append('<li><strong>'+str(n)+'　'+label+'</strong>　'+e(p['observe'])+'<p>'+e(p['detail'])+'</p></li>')
            if p['source'] not in source_ids:source_ids.append(p['source'])
        if row['source'] not in source_ids:source_ids.append(row['source'])
        refs=[]
        for sid in source_ids:
            s=sources[sid];url=urlsplit(s['url'])
            if url.scheme!='https' or not url.hostname or url.username or url.password:raise ValueError('invalid review source')
            refs.append('<li><a href="'+e(s['url'])+'" target="_blank" rel="noopener noreferrer">'+e(s['label'])+'</a></li>')
        # Keep source PNG bytes unchanged; separate optional coordinate overlay.
        src='data:image/png;base64,'+base64.b64encode(assets[name]).decode('ascii')
        aid='markers-'+row['id']
        cards.append('<article id="'+e(anchor)+'" class="review"><h2>'+heading+'</h2><p class="state">原本ハッシュ一致／科学・権利審査前</p><input id="'+e(aid)+'" class="overlay-toggle" type="checkbox"><label for="'+e(aid)+'">観察座標を表示する</label><figure><img alt="'+heading+'" src="'+src+'" width="'+str(w)+'" height="'+str(h)+'" loading="lazy"><div class="overlay">'+''.join(markers)+'</div></figure><p class="meta">'+e(name)+'｜'+str(w)+' × '+str(h)+' px｜SHA-256 '+e(row['sha256'])+'</p><h3>この原画で確認すること</h3><p>'+e(row.get('note',''))+'</p><ol>'+''.join(labels)+'</ol><h3>参照資料（外部リンク）</h3><ul>'+''.join(refs)+'</ul><p class="notice">形態、部位座標、原画と資料の対応を別々に確認。ここでは承認・判定を保存しません。</p>'+review_notes(row['id'],e)+'<a class="back-index" href="#review-index">原画一覧へ戻る</a></article>')
    nav='<section class="review-nav" id="review-index"><h2>原画を選ぶ</h2><h3>原本検査済み</h3><nav aria-label="原本検査済み">'+(''.join(available_nav) or '<p>原本なし</p>')+'</nav><h3>原本未取得</h3><nav aria-label="原本未取得">'+(''.join(missing_nav) or '<p>未取得なし</p>')+'</nav></section>'
    summary='<p>登録候補 '+str(report['registeredDedicated'])+'点 ／ 原本検査済み '+str(report['verifiedDedicated'])+'点 ／ 未取得 '+str(len(report['missingDedicated']))+'点</p>'
    page='''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; object-src 'none'"><title>いのちの地図｜専用原画審査室</title><style>*{box-sizing:border-box}body{margin:0;background:#edf1ec;color:#193c34;font:16px/1.6 system-ui,sans-serif}header{background:#173c35;color:#fff9e8;padding:24px}main{max-width:1100px;margin:auto;padding:16px;display:grid;gap:16px}article{min-width:0;background:#fff;border:1px solid #abbcb0;border-radius:12px;padding:16px;overflow-wrap:anywhere}h1,h2,h3,p{margin:0 0 10px}.state,.notice{padding:8px;background:#fff1d7;border-radius:8px}.meta{font-size:.82rem;color:#38544a}figure{margin:12px 0;position:relative;overflow:hidden;background:#f8eed9}figure img{display:block;width:100%;height:auto}.overlay{position:absolute;inset:0;display:none;pointer-events:none}.marker{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;width:34px;height:34px;border:2px solid white;border-radius:50%;color:white;background:#28574a;font-weight:800}.overlay-toggle:checked~figure .overlay{display:block}.overlay-toggle{width:24px;height:24px;vertical-align:middle}.overlay-toggle+label{display:inline-block;min-height:48px;padding:10px;cursor:pointer}a{color:#245d4c;overflow-wrap:anywhere}a:focus-visible,input:focus-visible{outline:3px solid #b28336;outline-offset:3px}.missing{border-style:dashed}.review-nav{min-width:0;background:white;border:1px solid #abbcb0;border-radius:12px;padding:16px}.review-nav nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:8px;margin:0 0 14px}.review-nav nav a{display:flex;align-items:center;min-height:48px;background:#edf4ec;border:1px solid #a0b2a0;border-radius:8px;padding:10px;text-decoration:none;color:#214d3b;font-weight:650}.review-nav nav[aria-label="原本未取得"] a{background:#fff7e8;border-style:dashed}article:target{outline:3px solid #a37a36;outline-offset:3px} .review-notes{margin:16px 0;padding:14px;border:1px solid #a0b2a0;border-radius:8px;background:#f5f8f3}.review-notes fieldset{min-width:0;border:1px solid #a0b2a0;margin:12px 0;padding:8px}.review-notes fieldset label{display:flex;align-items:center;gap:10px;min-height:48px;padding:6px;cursor:pointer}.review-notes input{flex:0 0 24px;width:24px;height:24px}.memo-label{display:block;font-weight:650}.review-notes textarea{display:block;width:100%;max-width:100%;font:inherit;padding:8px;border:1px solid #637e6a;border-radius:6px;resize:vertical}.review-notes textarea:focus-visible{outline:3px solid #b28336;outline-offset:3px}.back-index{display:inline-flex;align-items:center;min-height:48px;padding:8px 12px;border:1px solid #a0b2a0;border-radius:8px}.print-note,.paper-lines{display:none}@media(max-width:480px){main{padding:10px}article{padding:10px}}@media print{body,header,article,.review-notes,.state,.notice{background:#fff;color:#111}header{padding:0}main{display:block;padding:0}.review-nav,.back-index,.overlay-toggle,.overlay-toggle+label,.review-notes textarea,.memo-label{display:none}.review-notes,.state,.notice{border:1px solid #777}.print-note,.paper-lines{display:block}.paper-lines{height:32mm;background:none;border:1px solid #888}.review-notes fieldset label{min-height:0;padding:2px}.review-notes input{width:16px;height:16px;flex-basis:16px}article{border:none;border-radius:0;padding:0;break-before:page}figure{break-inside:avoid}figure img{max-height:115mm;object-fit:contain}.overlay{display:none!important}.review-notes fieldset{break-inside:avoid}h2,h3{break-after:avoid}.meta{color:#111}}</style></head><body><header><h1>いのちの地図｜専用原画審査室</h1><p>内部制作確認用・公開販売不可</p>'''+summary+'''<p>ハッシュ一致は形態や権利の承認を意味しません。全体原画・実物・資料との照合は別途必要です。</p></header><main>'''+nav+''.join(cards)+'''</main></body></html>'''
    out.parent.mkdir(parents=True,exist_ok=True)
    with out.open('x',encoding='utf-8') as f:f.write(page)
    return {'mode':'draft-not-for-sale','releaseAllowed':False,'registeredDedicated':report['registeredDedicated'],'verifiedDedicated':report['verifiedDedicated'],'missingDedicated':report['missingDedicated'],'scienceReview':'pending','rightsReview':'pending','wholeOriginalsChecked':False,'completeCollectionBuildVerified':False,'bytes':out.stat().st_size,'sha256':sha(out.read_bytes())}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--pack',action='append',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--spec',type=Path,default=HERE/'detail-collection-phase70.json');p.add_argument('--first',type=Path,default=HERE/'detail-atlas.json');p.add_argument('--registry',type=Path,default=HERE/'editorial-review.json')
    a=p.parse_args();load=lambda x:json.loads(x.read_text(encoding='utf-8'))
    print(json.dumps(render(a.pack,load(a.spec),load(a.first),load(a.registry),a.out),ensure_ascii=False,indent=2))
