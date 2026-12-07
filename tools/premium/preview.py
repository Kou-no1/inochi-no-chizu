#!/usr/bin/env python3
"""Create a PRIVATE, offline, draft-only specimen art viewer. Never uploads files."""
import argparse
import base64
import json
from pathlib import Path
from build import inspect, read_catalog, esc, sha

CSS = """
*{box-sizing:border-box}
:root{color-scheme:light;--paper:#fbf8ef;--ink:#213c38;--muted:#536861;--line:#d6cbb3;--accent:#234c44}
body{margin:0;background:#f0ede5;color:var(--ink);font:16px/1.65 "Noto Sans JP","BIZ UDPGothic",Meiryo,sans-serif}
button{font:inherit;cursor:pointer;min-height:44px;color:var(--ink);background:white;border:1px solid #a9b5ab;border-radius:8px;padding:8px 13px}
button:hover{background:#e9eee8}button:focus-visible,[tabindex]:focus-visible{outline:3px solid #9b682c;outline-offset:3px}
button[aria-pressed=true]{background:var(--accent);color:white;border-color:var(--accent);font-weight:700}
button:disabled{opacity:.48;cursor:default}
[hidden]{display:none!important}
header{background:#193a39;color:#fff8e5;padding:24px max(18px,calc((100% - 1160px)/2))}
.kicker{font-size:12px;letter-spacing:.16em;color:#e2c58f;font-weight:700}
h1{margin:5px 0;font:700 clamp(25px,5vw,40px)/1.3 "Noto Serif JP","Yu Mincho",serif}
h2,h3,p{margin:0}h2{font-size:clamp(22px,4vw,32px);line-height:1.4}
.warning{display:inline-block;background:#f4e3cf;color:#733f29;font-weight:700;padding:4px 10px;border-radius:6px;margin-top:8px;font-size:14px}
main{max-width:1196px;margin:auto;padding:18px}
.specimen-select{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 20px}
.panel{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:16px}
.meta{display:flex;gap:8px 20px;flex-wrap:wrap;align-items:baseline;margin:5px 0 12px}
.latin{font:italic 16px Georgia,serif;color:var(--muted)}
.tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:14px 0 8px}
.tools span{font-size:14px;color:var(--muted)}
.viewport{height:clamp(250px,56vh,620px);overflow:auto;position:relative;border:1px solid #b9af97;border-radius:10px;background:#e9e5dc;touch-action:pan-x pan-y;overscroll-behavior:contain}
.viewport.dragging{cursor:grabbing;user-select:none}
.canvas{min-width:100%;min-height:100%;width:max-content;display:grid;place-items:center}
.canvas img{display:block;max-width:none;width:100%;height:auto;user-select:none;-webkit-user-drag:none}
.hint,.caption{font-size:13px;color:var(--muted);margin:8px 0}
.details{display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,0.52fr);gap:18px;margin-top:16px}
.details h3{font-size:16px;margin:10px 0 5px}
.observations{display:grid;gap:7px}
.observations button{text-align:left;display:block;width:100%}
.observations button small{display:block;font-size:13px;color:inherit;font-weight:400}
.source{font-size:12px;overflow-wrap:anywhere;color:var(--muted)}
@media(max-width:650px){main{padding:10px}.panel{padding:12px}.details{grid-template-columns:1fr;gap:6px}.viewport{height:clamp(250px,49vh,430px)}.specimen-select button{flex:1 1 135px}.tools button{padding:6px 10px}}
"""
JS = """
'use strict';
const panels=[...document.querySelectorAll('.specimen')];
const choices=[...document.querySelectorAll('[data-specimen]')];
let active=0, zoom=1;
const zooms=[1,1.5,2,3,4];
function current(){const p=panels[active];return {p,stage:p.querySelector('.viewport'),img:p.querySelector('.canvas img')};}
function center(stage,img){
  const sr=stage.getBoundingClientRect(),ir=img.getBoundingClientRect();
  return [Math.max(0,Math.min(1,(sr.left+stage.clientLeft+stage.clientWidth/2-ir.left)/Math.max(1,ir.width))),
          Math.max(0,Math.min(1,(sr.top+stage.clientTop+stage.clientHeight/2-ir.top)/Math.max(1,ir.height)))];
}
function place(stage,img,point){
  const sr=stage.getBoundingClientRect(),ir=img.getBoundingClientRect();
  stage.scrollLeft+=ir.left+ir.width*point[0]-(sr.left+stage.clientLeft+stage.clientWidth/2);
  stage.scrollTop+=ir.top+ir.height*point[1]-(sr.top+stage.clientTop+stage.clientHeight/2);
}
function render(point=[0.5,0.5]){
  const {p,stage,img}=current();
  const w=Number(img.dataset.width),h=Number(img.dataset.height);
  // Keep the fit baseline stable when zooming introduces scrollbars.
  const fit=Math.max(1,Math.min((stage.offsetWidth-2*stage.clientLeft)/w,(stage.offsetHeight-2*stage.clientTop)/h,1)*w);
  img.style.width=(fit*zoom)+'px';
  p.querySelectorAll('[data-zoom]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.zoom)===zoom)));
  p.querySelector('.zoom-status').textContent=zoom+'倍（全体表示基準）';
  place(stage,img,point);
}
function select(i){
  if(!Number.isInteger(i)||i<0||i>=panels.length)return;
  active=i;zoom=1;
  panels.forEach((p,j)=>p.hidden=j!==i);
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  render();
}
choices.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
for(const p of panels){
  const stage=p.querySelector('.viewport'),img=p.querySelector('.canvas img');
  p.querySelectorAll('[data-zoom]').forEach(b=>b.addEventListener('click',()=>{
    if(p.hidden)return;
    const point=center(stage,img);zoom=Number(b.dataset.zoom);render(zoom===1?[0.5,0.5]:point);
  }));
  p.querySelectorAll('[data-crop]').forEach(b=>b.addEventListener('click',()=>{
    if(p.hidden)return;
    const [x,y,w,h]=b.dataset.crop.split(',').map(Number);
    const iw=Number(img.dataset.width),ih=Number(img.dataset.height);
    const cropZoom=Math.min(iw/w,ih/h);
    zoom=zooms.filter(z=>z<=cropZoom+0.001).at(-1)||1;
    render([(x+w/2)/iw,(y+h/2)/ih]);
    stage.focus({preventScroll:true});
  }));
  stage.addEventListener('keydown',e=>{
    if(p.hidden)return;
    const shifts={ArrowLeft:[-70,0],ArrowRight:[70,0],ArrowUp:[0,-70],ArrowDown:[0,70]};
    if(shifts[e.key]){e.preventDefault();stage.scrollBy(...shifts[e.key]);}
    else if(['+','=','-','0','Home'].includes(e.key)){
      e.preventDefault();
      const point=center(stage,img),i=zooms.indexOf(zoom);
      zoom=e.key==='0'||e.key==='Home'?1:zooms[Math.max(0,Math.min(zooms.length-1,i+(e.key==='-'?-1:1)))];
      render(zoom===1?[0.5,0.5]:point);
    }
  });
  let drag=null;
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0||e.target!==img)return;
    if(stage.scrollWidth<=stage.clientWidth&&stage.scrollHeight<=stage.clientHeight)return;
    drag={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop,id:e.pointerId};
    stage.setPointerCapture(e.pointerId);stage.classList.add('dragging');e.preventDefault();
  });
  stage.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId){stage.scrollLeft=drag.left+drag.x-e.clientX;stage.scrollTop=drag.top+drag.y-e.clientY;}});
  const stop=()=>{drag=null;stage.classList.remove('dragging');};
  stage.addEventListener('pointerup',stop);stage.addEventListener('pointercancel',stop);stage.addEventListener('lostpointercapture',stop);
  img.addEventListener('load',()=>{if(!p.hidden)render();});
}
window.addEventListener('resize',()=>{const {stage,img}=current();render(center(stage,img));});
select(0);
"""

def specimen_panel(row, i):
    native = base64.b64encode(row["path"].read_bytes()).decode("ascii")
    w, h = row["width"], row["height"]
    zbuttons = "".join(f'<button type="button" data-zoom="{z}" aria-pressed="{"true" if z==1 else "false"}">{z}倍</button>' for z in (1,1.5,2,3,4))
    observations=[]
    for ob in row.get("observations",[]):
        crop=",".join(map(str,ob["box"]))
        observations.append(f'<button type="button" data-crop="{crop}">{esc(ob["title"])}<small>{esc(ob["text"])}</small></button>')
    hints="".join(observations) or '<p class="hint">観察点はまだ登録されていません。</p>'
    hidden=" hidden" if i else ""
    return (f'<article class="panel specimen" id="specimen-{i}"{hidden}><h2>{esc(row["name"])}</h2>'
            f'<div class="meta"><span class="latin">{esc(row["scientific"])}</span><span>{esc(row["rank"])}（{esc(row["year"])}年）</span></div>'
            f'<div class="tools" role="group" aria-label="拡大率">{zbuttons}<span class="zoom-status" aria-live="polite">1倍（全体表示基準）</span></div>'
            f'<div class="viewport" tabindex="0" role="region" aria-label="{esc(row["name"])}の拡大観察。矢印キーで移動、プラスとマイナスで拡大縮小、ホームで全体表示。">'
            f'<div class="canvas"><img alt="{esc(row["name"])}の監修前の生成画" data-width="{w}" data-height="{h}" width="{w}" height="{h}" draggable="false" src="data:image/png;base64,{native}"></div></div>'
            f'<p class="hint">タッチ・スクロール・マウスドラッグで移動。倍率は画面内の全体表示を基準とし、原画以上の細部は増えません。</p>'
            f'<p class="caption">GPT Imagesによる生成画・実物写真ではありません｜原画 {w}×{h}px｜監修前・販売不可</p>'
            f'<div class="details"><div><h3>どんな生き物？</h3><p>{esc(row["description"])}</p><h3>すみか</h3><p>{esc(row["habitat"])}</p><h3>いのちを守るために</h3><p>{esc(row["protection"])}</p><h3>参考資料</h3><p class="source">{esc(row["source"])}</p></div>'
            f'<div><h3>精密観察ポイント</h3><div class="observations">{hints}</div><p class="hint">絵だけで種を同定せず、採取・捕獲しないでください。</p></div></div></article>')

def document(rows):
    choices="".join(f'<button type="button" data-specimen="{i}" aria-controls="specimen-{i}" aria-pressed="{"true" if i==0 else "false"}">{esc(row["name"])}</button>' for i,row in enumerate(rows))
    panels="".join(specimen_panel(row,i) for i,row in enumerate(rows))
    csp="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'"
    return ('<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<meta http-equiv="Content-Security-Policy" content="{csp}"><title>いのちの地図 PREMIUM｜制作確認用</title><style>{CSS}</style></head>'
            '<body><header><div class="kicker">MANABITANE / NATURAL HISTORY COLLECTION</div><h1>いのちの地図 PREMIUM</h1>'
            '<p>原画を拡大して、形・色・模様を観察する制作確認用ビューア</p><span class="warning">監修前・制作見本・販売不可・外部配布不可</span></header>'
            f'<main><h2>観察する生き物を選ぶ</h2><div class="specimen-select" role="group" aria-label="生き物の選択">{choices}</div>{panels}</main>'
            f'<script>{JS}</script></body></html>')

def export(manifest_path, out, catalog_path=None):
    manifest_path=Path(manifest_path).resolve()
    out=Path(out).resolve()
    repo=Path(__file__).resolve().parents[2]
    if out.suffix.lower()!=".html":
        raise ValueError("output must be an HTML file")
    if (repo/"data.mjs").is_file():
        if manifest_path.is_relative_to(repo) or out.is_relative_to(repo):
            raise ValueError("private input and output must be outside the public repository")
        catalog_path=catalog_path or repo/"data.mjs"
    manifest=json.loads(manifest_path.read_text(encoding="utf-8"))
    rows=inspect(manifest,manifest_path.parent,False,read_catalog(catalog_path) if catalog_path else None)
    if (repo/"data.mjs").is_file() and any(r["path"].is_relative_to(repo) for r in rows):
        raise ValueError("private masters must be outside the public repository")
    # No release switch, no remote requests, no automatic upload. Exclusive creation.
    result=document(rows)
    out.parent.mkdir(parents=True,exist_ok=True)
    with out.open("x",encoding="utf-8") as f:
        f.write(result)
    return {"mode":"draft-not-for-sale","file":out.name,"items":len(rows),"bytes":out.stat().st_size,"sha256":sha(out),"nativePixels":[{"id":r["id"],"pixels":[r["width"],r["height"]]} for r in rows]}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--catalog",type=Path)
    args=p.parse_args()
    print(json.dumps(export(args.manifest,args.out,args.catalog),ensure_ascii=False,indent=2))
