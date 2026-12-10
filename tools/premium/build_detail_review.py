"""Build a private, read-only contact sheet from audited dedicated originals."""
import argparse,base64,html,json,zipfile
from pathlib import Path
from urllib.parse import urlsplit
from audit_detail_packs import audit,sha,expected_inventory,HERE

ROOT=HERE.parents[1]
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
            cards.append('<article id="'+e(anchor)+'" class="missing"><h2>'+heading+'</h2><p>原本未取得：'+e(name)+'</p><p>登録候補・科学審査前。原画なしで目視審査を行わない。</p></article>')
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
        cards.append('<article id="'+e(anchor)+'" class="review"><h2>'+heading+'</h2><p class="state">原本ハッシュ一致／科学・権利審査前</p><input id="'+e(aid)+'" class="overlay-toggle" type="checkbox"><label for="'+e(aid)+'">観察座標を表示する</label><figure><img alt="'+heading+'" src="'+src+'" width="'+str(w)+'" height="'+str(h)+'" loading="lazy"><div class="overlay">'+''.join(markers)+'</div></figure><p class="meta">'+e(name)+'｜'+str(w)+' × '+str(h)+' px｜SHA-256 '+e(row['sha256'])+'</p><h3>この原画で確認すること</h3><p>'+e(row.get('note',''))+'</p><ol>'+''.join(labels)+'</ol><h3>参照資料（外部リンク）</h3><ul>'+''.join(refs)+'</ul><p class="notice">形態、部位座標、原画と資料の対応を別々に確認。ここでは承認・判定を保存しません。</p></article>')
    nav='<section class="review-nav" id="review-index"><h2>原画を選ぶ</h2><h3>原本検査済み</h3><nav aria-label="原本検査済み">'+(''.join(available_nav) or '<p>原本なし</p>')+'</nav><h3>原本未取得</h3><nav aria-label="原本未取得">'+(''.join(missing_nav) or '<p>未取得なし</p>')+'</nav></section>'
    summary='<p>登録候補 '+str(report['registeredDedicated'])+'点 ／ 原本検査済み '+str(report['verifiedDedicated'])+'点 ／ 未取得 '+str(len(report['missingDedicated']))+'点</p>'
    page='''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; object-src 'none'"><title>いのちの地図｜専用原画審査室</title><style>*{box-sizing:border-box}body{margin:0;background:#edf1ec;color:#193c34;font:16px/1.6 system-ui,sans-serif}header{background:#173c35;color:#fff9e8;padding:24px}main{max-width:1100px;margin:auto;padding:16px;display:grid;gap:16px}article{min-width:0;background:#fff;border:1px solid #abbcb0;border-radius:12px;padding:16px;overflow-wrap:anywhere}h1,h2,h3,p{margin:0 0 10px}.state,.notice{padding:8px;background:#fff1d7;border-radius:8px}.meta{font-size:.82rem;color:#38544a}figure{margin:12px 0;position:relative;overflow:hidden;background:#f8eed9}figure img{display:block;width:100%;height:auto}.overlay{position:absolute;inset:0;display:none;pointer-events:none}.marker{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;width:34px;height:34px;border:2px solid white;border-radius:50%;color:white;background:#28574a;font-weight:800}.overlay-toggle:checked~figure .overlay{display:block}.overlay-toggle{width:24px;height:24px;vertical-align:middle}.overlay-toggle+label{display:inline-block;min-height:48px;padding:10px;cursor:pointer}a{color:#245d4c;overflow-wrap:anywhere}a:focus-visible,input:focus-visible{outline:3px solid #b28336;outline-offset:3px}.missing{border-style:dashed}.review-nav{min-width:0;background:white;border:1px solid #abbcb0;border-radius:12px;padding:16px}.review-nav nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:8px;margin:0 0 14px}.review-nav nav a{display:flex;align-items:center;min-height:48px;background:#edf4ec;border:1px solid #a0b2a0;border-radius:8px;padding:10px;text-decoration:none;color:#214d3b;font-weight:650}.review-nav nav[aria-label="原本未取得"] a{background:#fff7e8;border-style:dashed}article:target{outline:3px solid #a37a36;outline-offset:3px}@media(max-width:480px){main{padding:10px}article{padding:10px}}</style></head><body><header><h1>いのちの地図｜専用原画審査室</h1><p>内部制作確認用・公開販売不可</p>'''+summary+'''<p>ハッシュ一致は形態や権利の承認を意味しません。全体原画・実物・資料との照合は別途必要です。</p></header><main>'''+nav+''.join(cards)+'''</main></body></html>'''
    out.parent.mkdir(parents=True,exist_ok=True)
    with out.open('x',encoding='utf-8') as f:f.write(page)
    return {'mode':'draft-not-for-sale','releaseAllowed':False,'registeredDedicated':report['registeredDedicated'],'verifiedDedicated':report['verifiedDedicated'],'missingDedicated':report['missingDedicated'],'scienceReview':'pending','rightsReview':'pending','wholeOriginalsChecked':False,'completeCollectionBuildVerified':False,'bytes':out.stat().st_size,'sha256':sha(out.read_bytes())}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--pack',action='append',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--spec',type=Path,default=HERE/'detail-collection-phase70.json');p.add_argument('--first',type=Path,default=HERE/'detail-atlas.json');p.add_argument('--registry',type=Path,default=HERE/'editorial-review.json')
    a=p.parse_args();load=lambda x:json.loads(x.read_text(encoding='utf-8'))
    print(json.dumps(render(a.pack,load(a.spec),load(a.first),load(a.registry),a.out),ensure_ascii=False,indent=2))
