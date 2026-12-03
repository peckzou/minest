"""75 · the Santorini standard for the two worlds whose engine is a closed bundle (Giethoorn with its Hallstatt project, Lauterbrunnen with its Highclere
project); 76 · the same for the two pages whose engine is an inline script (Hobbiton, Staubbach). Safe to re-run: the second run changes nothing.

1. ui/voxel-closed.js = tools/myworld/voxel-shell/closed.js + exhibition.js + tour.js (generated, do not edit).
2. Each bundle gets ONE call where its world and player already exist:  window.__mnHook.scene({...live objects...}).  The call is a
   statement put before an anchor that must occur exactly once; a marker comment keeps a second run from adding it again.
3. The pages load ui/voxel-closed.js (data-world, in <head> before the bundle) and the bundle with ?v=77 so a cached old copy is not used;
   the title of giethoorn/index.html says Giethoorn.
4. 76: hobbiton.html and staubbach.html get the same kind of hook in their inline script (INLINE below: an anchor that occurs once, a marker
   comment against a second run), and load ui/voxel-perf.js + ui/voxel-closed.js in <head>. Staubbach's script also gets the pieces the editor needs:
   a rebuildable engine text, a frame counter and a pixel ratio the HUD can set.
Notes: DOCS/one-tap-worlds-closed-20261202.txt"""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SRC = HERE / 'voxel-shell'
MARK = '/*mn75*/'
MARK76 = '/*mn76*/'
VERSION = '77'

# bundle, anchor (occurs once), the hook statement put before it
BUNDLES = [
    ('giethoorn/assets/index-Bl3IAhUz.js',
     'let ue={id:`lake_boat`,type:`boat`,name:n?',
     'window.__mnHook&&window.__mnHook.scene({id:n?`giethoorn`:`hallstatt`,kind:`voxel`,scene:a,camera:s,controls:_,renderer:i,world:C,doors:w,player:P.group,setYaw:e=>{ie=e},look:{mode:()=>u.current,sun:y,hemi:v,rim:b,sky:o,water:N,win:E}});'),
    ('lauterbrunnen/assets/index-DpqtOipf.js',
     'o.current={teleportToPreset:e=>{T.isSeated=!1',
     'window.__mnHook&&window.__mnHook.scene({id:`lauterbrunnen`,kind:`mesh`,scene:p,camera:h,controls:g,renderer:a,world:x,state:T,root:w.root,rootGroup:S,handle:()=>o.current,palettes:bf,sky:C.skyGroup});'),
    ('lauterbrunnen/assets/index-DpqtOipf.js',
     's.current={teleportToPreset:e=>{M.isSeated=!1',
     'window.__mnHook&&window.__mnHook.scene({id:`highclere`,kind:`mesh`,scene:o,camera:y,controls:b,renderer:a,world:T,state:M,root:j.root,rootGroup:E.castleRoot,handle:()=>s.current});'),
]

# 77: hook statements of earlier versions, replaced in place by the current one (so a page patched before keeps ONE hook)
OLD_INLINE = [   # (page, an older replacement, as it may sit in the page)
    ('hobbiton.html', MARK76 + 'window.__mnHook&&window.__mnHook.scene({id:"hobbiton",kind:"blocks",scene:nn,camera:me,controls:null,renderer:Gi,world:qe,info:he,player:ge,B:O,inn:Le});'
     + 'window.__game={world:qe,info:he,player:ge,camera:me}'),
]
OLD_HOOKS = [
    'window.__mnHook&&window.__mnHook.scene({id:n?`giethoorn`:`hallstatt`,kind:`voxel`,scene:a,camera:s,controls:_,renderer:i,world:C,doors:w,player:P.group,setYaw:e=>{ie=e}});',
    'window.__mnHook&&window.__mnHook.scene({id:`lauterbrunnen`,kind:`mesh`,scene:p,camera:h,controls:g,renderer:a,world:x,state:T,root:w.root,rootGroup:S,handle:()=>o.current});',
]

# page, [(anchor (occurs once), replacement)]; the replacement starts with MARK76 and holds the anchor again
ST_ENGINE = "const engine=['projection','models','streetFigures','data','landmarks','city','foliage','painter'].map(id=>$(id).textContent).join('\\n');"
INLINE = [
    ('hobbiton.html', [
        ('window.__game={world:qe,info:he,player:ge,camera:me}',
         MARK76 + 'window.__mnHook&&window.__mnHook.scene({id:"hobbiton",kind:"blocks",scene:nn,camera:me,controls:null,renderer:Gi,world:qe,info:he,player:ge,B:O,inn:Le,look:{sun:Fa,clouds:sr,sunDir:o_,chunks:ml}});'
         + 'window.__game={world:qe,info:he,player:ge,camera:me}'),
    ]),
    ('staubbach.html', [
        (ST_ENGINE,
         MARK76 + "let dataText=null;const buildEngine=()=>['projection','models','streetFigures','data','landmarks','city','foliage','painter'].map(id=>id==='data'&&dataText!=null?dataText:$(id).textContent).join('\\n');let engine=buildEngine();"),
        ('shown=frame.seq;const img=frame.bitmap;', 'shown=frame.seq;window.__mnFrame&&window.__mnFrame();const img=frame.bitmap;'),
        ('dpr:Math.min(devicePixelRatio||1,phone?1.6:2)', 'dpr:window.__mnDpr||Math.min(devicePixelRatio||1,phone?1.5:2)'),
        ('selectSeason(season);setPlay(playing);requestAnimationFrame(tick);',
         'selectSeason(season);setPlay(playing);requestAnimationFrame(tick);'
         + "window.__mnHook&&window.__mnHook.scene({id:'staubbach',kind:'pocket',stage,canvas,dataText:()=>$('data').textContent,"
         + "rebuild:text=>{dataText=text;engine=buildEngine();for(const slot of workers)slot.worker.terminate();workers=[];extraWorker=null;mainRenderer=null;attemptedFallback=false;lastKey='';generation++;$('loading').hidden=false;startWorkers();redraw()},"
         + "view:()=>camera,iso:()=>iso,go:g=>{freeView();goal={...goal,...g};focus=null;markFocus();redraw()},redraw,phone:()=>phone,dpr:()=>Math.min(devicePixelRatio||1,phone?1.5:2),"
         + "threads:()=>workers.length||1,seasonLabel:()=>{const s=SEASONS.find(x=>x.id===season);return s?s.label:season}});"),
    ]),
]
# 77 · visual v2 for Staubbach, in its engine text (the workers paint it): every filled colour gets a golden-hour split tone (lit tones
# warm, shade tones cool violet, a little more saturation and contrast), and each frame gets aerial depth (far = upper part of the
# picture fades to a blue haze), a warm wash from the sun side and spray mist at the foot of the fall. Night seasons keep their own grade.
NIGHT_WRAP = 'if(SEASON.night)for(const op of ops){if(op.fill)op.fill=nightCol(op.fill);if(op.stroke)op.stroke=nightCol(op.stroke)}return ops}}'
ST_LOOK = r"""
/*mn77*/const GOLDC=new Map();
// an alpine valley, not a sand-coloured board: meadow ground, rich grass, warm paths, a deep glacier-blue stream, warm limestone
Object.assign(PAL,{ground:'#8aa762',grass:'#6a9c46',walk:'#d2ad7c',pavement:'#d5c09c',road:'#a39689',water:'#3f9cbc',slab:'#b59c7c',sand:'#cdb489'});
if(typeof ROCK==='object')ROCK.splice(0,ROCK.length,'#c4ad8f','#ad9a83','#d0ba96','#a29180','#baa385');
if(typeof setGroundColours==='function')setGroundColours();
const MN_REMAP={'#dccfb6':'#7d9f55','#cdbfa4':'#a48a6c','#a6cf78':'#7ea653'};   // the cut top of the wall: the meadow above the cliff; its sides: rock
function goldCol(c){
  if(SEASON.night||typeof c!=='string'||c[0]!=='#')return c;const sn=!!SEASON.snow,key=(sn?'s':'')+c;let o=GOLDC.get(key);if(o)return o;
  let h=c.slice(1);if(h.length===3||h.length===4)h=h.slice(0,3).split('').map(x=>x+x).join('');if(h.length<6)return c;
  h=h.slice(0,6).toLowerCase();if(!sn&&MN_REMAP['#'+h])h=MN_REMAP['#'+h].slice(1);
  const n=parseInt(h,16);let r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255;
  const Y=.299*r+.587*g+.114*b,w=Math.min(1,Math.max(0,(Y-.3)/.55)),S=sn?1.12:1.28;
  r=Y+(r-Y)*S;g=Y+(g-Y)*S;b=Y+(b-Y)*S;
  if(sn){r*=.9+.12*w;g*=.94+.07*w;b*=1.08-.04*w}   // snow: blue shade, a faint warm light, white stays white
  else{r*=.84+.18*w;g*=.9+.09*w;b*=1.1-.17*w}   // shade: cool violet, light: warm afternoon sun
  const sc=x=>{x=Math.min(1,Math.max(0,x));return x+(x*x*(3-2*x)-x)*(sn?.45:.42)};
  o='#'+[sc(r),sc(g),sc(b)].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');GOLDC.set(key,o);return o;
}
if(typeof compileInk==='function'){const inkGold=compileInk;compileInk=function(markup){const ops=inkGold(markup);
  if(!SEASON.night)for(const op of ops){if(op.fill)op.fill=goldCol(op.fill);if(op.stroke)op.stroke=goldCol(op.stroke)}return ops}}
function mnAtmos(g,W,H,m){
  if(SEASON.night)return;
  g.save();g.globalCompositeOperation='source-atop';
  const a=g.createLinearGradient(0,0,0,H);   // aerial depth: the far side of the model sits higher in the picture
  a.addColorStop(0,'rgba(120,156,214,.2)');a.addColorStop(.38,'rgba(170,190,226,.04)');a.addColorStop(.7,'rgba(255,214,160,0)');a.addColorStop(1,'rgba(255,170,100,.06)');
  g.fillStyle=a;g.fillRect(0,0,W,H);
  const s=g.createRadialGradient(W*.12,-H*.1,0,W*.12,-H*.1,Math.max(W,H)*.9);   // warm wash from the sun side
  s.addColorStop(0,'rgba(255,196,120,.2)');s.addColorStop(.5,'rgba(255,190,130,.08)');s.addColorStop(1,'rgba(255,190,130,0)');
  g.fillStyle=s;g.fillRect(0,0,W,H);
  const sn=!!SEASON.snow,t0=(m&&m.time)||0;
  const cs=g.createLinearGradient(W,0,W*.45,H*.25);   // the cliff's cool shadow over the valley floor at its foot
  cs.addColorStop(0,sn?'rgba(70,100,170,.24)':'rgba(40,50,96,.22)');cs.addColorStop(1,'rgba(40,50,96,0)');
  g.fillStyle=cs;g.fillRect(0,0,W,H);
  if(!(typeof PHONE!=='undefined'&&PHONE)){   // drifting cloud shadows: big soft patches that break the meadow (desktop)
    for(let k=0;k<3;k++){const x=W*((.2+k*.33+t0*.004*(1+k*.3))%1.2-.1),y=H*(.45+.18*Math.sin(k*2.1)),r=Math.max(W,H)*(.22+.06*k);
      const c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,sn?'rgba(80,110,170,.13)':'rgba(24,44,40,.2)');c.addColorStop(1,'rgba(30,50,40,0)');
      g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r);}
  }
  const v=g.createRadialGradient(W*.42,H*.38,Math.min(W,H)*.3,W*.42,H*.38,Math.max(W,H)*.8);   // a soft edge darkening for depth
  v.addColorStop(0,'rgba(20,24,50,0)');v.addColorStop(1,sn?'rgba(40,60,110,.22)':'rgba(20,24,50,.2)');
  g.fillStyle=v;g.fillRect(0,0,W,H);
  if(typeof WALL==='object'){   // spray mist where the fall lands
    const q0=P(0,100,0),q1=P(0,100,20),u=Math.hypot(q1[0]-q0[0],q1[1]-q0[1]),fl=typeof fallFlow==='function'?fallFlow():1,t=(m&&m.time)||0;
    for(let k=0;k<5;k++){const z=2+k*4,[x,y]=P((k-2)*4.5*fl,100,z),r=u*(.55+.18*k)*(.7+.3*fl)*(1+.06*Math.sin(t*.8+k));
      const c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,'rgba(248,252,255,'+(.34-k*.04)+')');c.addColorStop(1,'rgba(248,252,255,0)');
      g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r);}
  }
  g.restore();
}
"""
ST_ATMOS = '  const north=Dv(...NORTH);'
# 77 · the first impression is a green summer (golden autumn in the autumn months), not the month's snow; ?season=<id> picks one
ST_FIRST = "let season=months[localMonth-1], ordinary=season,"
INLINE[1][1].extend([
    (ST_FIRST, "/*mn77*/let season=new URLSearchParams(location.search).get('season')||(months[localMonth-1]==='autumn'?'autumn':'summer'), ordinary=season,"),
    (NIGHT_WRAP, NIGHT_WRAP + ST_LOOK),
    (ST_ATMOS, "  if(typeof mnAtmos==='function')mnAtmos(g,vbW,vbH,m);/*mn77*/\n" + ST_ATMOS),
])

PAGES = [  # page, world id, bundle file name
    ('giethoorn/index.html', 'giethoorn', 'index-Bl3IAhUz.js'),
    ('lauterbrunnen/index.html', 'lauterbrunnen', 'index-DpqtOipf.js'),
]


def build_closed_js():
    parts = [(SRC / n).read_text(encoding='utf-8') for n in ('closed.js', 'exhibition.js', 'tour.js', 'closed-look.js')]
    out = ('/* generated by tools/myworld/patch_closed_worlds.py from tools/myworld/voxel-shell/closed.js, exhibition.js, tour.js and closed-look.js: do not edit */\n'
           + '\n'.join(parts))
    p = ROOT / 'ui/voxel-closed.js'
    if not p.exists() or p.read_text(encoding='utf-8') != out:
        p.write_text(out, encoding='utf-8')
        print('wrote ui/voxel-closed.js')


def patch_bundles():
    for rel, anchor, stmt in BUNDLES:
        p = ROOT / rel
        s = p.read_text(encoding='utf-8')
        hook = MARK + stmt
        if hook in s:
            continue
        old = [o for o in OLD_HOOKS if (MARK + o + anchor) in s]
        if old:
            s = s.replace(MARK + old[0] + anchor, hook + anchor, 1)
            p.write_text(s, encoding='utf-8')
            print('re-hooked', rel, anchor[:30])
            continue
        assert s.count(anchor) == 1, (rel, anchor, s.count(anchor))
        s = s.replace(anchor, hook + anchor, 1)
        p.write_text(s, encoding='utf-8')
        print('hooked', rel, anchor[:30])


def patch_pages():
    for rel, wid, bundle in PAGES:
        p = ROOT / rel
        h = p.read_text(encoding='utf-8')
        h = re.sub(r'<script src="\.\./ui/voxel-closed\.js[^"]*"[^>]*></script>\n', '', h)
        tag = '<script src="../ui/voxel-closed.js?v=' + VERSION + '" data-world="' + wid + '" data-closed="' + VERSION + '"></script>\n'
        perf = re.search(r'<script src="\.\./ui/voxel-perf\.js[^"]*" data-shell="71"></script>\n', h)
        assert perf, rel
        h = h[:perf.end()] + tag + h[perf.end():]
        h = re.sub(r'(src="\./assets/' + re.escape(bundle) + r')(\?v=\d+)?"', r'\1?v=77"', h)
        if wid == 'giethoorn':
            h = re.sub(r'<title>[^<]*</title>', '<title>Giethoorn 3D Voxel World · 羊角村体素水乡</title>', h)
            h = re.sub(r'(<meta property="og:title" content=")[^"]*"', r'\1Giethoorn 3D Voxel World · 羊角村体素水乡"', h)
        p.write_text(h, encoding='utf-8')


def patch_inline():
    for rel, edits in INLINE:
        p = ROOT / rel
        s = p.read_text(encoding='utf-8')
        wid = 'hobbiton' if 'hobbiton' in rel else 'staubbach'
        done = False
        if wid == 'staubbach' and ST_LOOK not in s:   # an earlier version of the look: take it out, the edit below puts the current one in
            s = re.sub(r'\n/\*mn77\*/const GOLDC=new Map\(\);[\s\S]*?\n  g\.restore\(\);\n\}\n', '', s)
        for anchor, new in edits:
            if new in s:
                continue
            olds = [o for r, o in OLD_INLINE if r == rel and o in s and anchor in o and o.split(anchor)[0][:12] == new[:12]]
            if olds:
                s = s.replace(olds[0], new, 1)
                done = True
                continue
            assert s.count(anchor) == 1, (rel, anchor[:50], s.count(anchor))
            s = s.replace(anchor, new, 1)
            done = True
        s = re.sub(r'<script src="ui/voxel-closed\.js[^"]*"[^>]*></script>', '', s)
        tag = '<script src="ui/voxel-closed.js?v=' + VERSION + '" data-world="' + wid + '" data-closed="' + VERSION + '"></script>'
        # build_world_shells.py adds its own perf tag when ours is not followed by a newline: keep only the first one
        perfs = list(re.finditer(r'<script src="ui/voxel-perf\.js[^"]*" data-shell="71"></script>\n?', s))
        for m in reversed(perfs[1:]):
            s = s[:m.start()] + s[m.end():]
        perf = re.search(r'<script src="ui/voxel-perf\.js[^"]*" data-shell="71"></script>', s)
        if perf:
            s = s[:perf.end()] + tag + s[perf.end():]
        else:
            head = s.index('<head>') + len('<head>')
            s = s[:head] + '<script src="ui/voxel-perf.js?v=71" data-shell="71"></script>' + tag + s[head:]
        if p.read_text(encoding='utf-8') != s:
            p.write_text(s, encoding='utf-8')
            print('patched', rel)


build_closed_js()
patch_bundles()
patch_pages()
patch_inline()
