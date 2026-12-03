"""One list of the One-Tap worlds for the picker and the mega modal (tools/myworld/voxel-shell/world-series.json).

build_world_shells.py turns the list into ui/world-series.js (window.MinestWorldSeries) and the console's WORLDS. This script puts the same list into
the pages that carry My World, never by hand:
- <script id="mn-world-series"> (ui/world-series.js) in front of the console adapter (<script id="minest-world-controls-adapter">),
- the adapter's 一键世界 picker (chooseWorld, here and in ui/my-world-controls.js) reads MinestWorldSeries: every world of the list, then the interior
  rooms of MinestInteriors that are not in it,
- openMegaModal: the two 3D groups of WORLDS_DATA are written from the list (the four 2D templates of the first group are not touched), the title counts
  the worlds, and a card of type 3d_study opens the Study.
Run tools/myworld/build_world_shells.py first. Safe to re-run: the second run changes nothing."""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PAGES = ['iPhoneDuo.html', 'iPhoneDuo69.html', 'iPhoneDuo72.html', 'iphone.html', 'iPhone53.8241.html', 'index.html', 'ipad.html',
         'ios/Minest/Minest/iPhoneDuo.html', 'ios/Minest/Minest/index.html', 'ios/Minest/Minest/ipad.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html']
SERIES = json.loads((HERE / 'voxel-shell/world-series.json').read_text(encoding='utf-8'))['worlds']
SERIES_JS = (ROOT / 'ui/world-series.js').read_text(encoding='utf-8')
assert '</script' not in SERIES_JS.lower() and len(SERIES) == 14

FALLBACK = json.dumps([{k: w[k] for k in ('id', 'name', 'global', 'url') if w.get(k)} for w in SERIES if w['group'] == 'voxel' or w.get('global') or w.get('url')], ensure_ascii=False, separators=(',', ':'))

PICKER = (" var series=(window.MinestWorldSeries&&MinestWorldSeries.worlds)||" + FALLBACK + ",options=[];   /* the One-Tap list: tools/myworld/voxel-shell/world-series.json (the inline list is used when ui/world-series.js did not load) */\n"
          " series.forEach(function(x){var g=x.global&&window[x.global];\n"
          "  if(g)options.push({id:x.id,name:x.name,open:function(){if(window.MinestOia)MinestOia.close();if(window.MinestSceneCatalog)MinestSceneCatalog.open(x.id);else g.open();}});\n"
          "  else if(window.openWorldOverlay3D&&x.url)options.push({id:x.id,name:x.name,open:function(){if(window.MinestOia)MinestOia.close();openWorldOverlay3D(x.url,x.name);}});});\n"
          " if(window.MinestInteriors)MinestInteriors.kinds.forEach(function(k){if(options.some(function(o){return o.id===k[0];}))return;options.push({id:k[0],name:k[2].replace('一键进入',''),open:function(){if(window.MinestOia)MinestOia.close();MinestInteriors.open(k[0]);}});});\n")
PICKER_RE = re.compile(r" var native=\[\['santorini'.*?\n(?: var options=.*?\n)(?: if\(window\.MinestInteriors\).*?\n)?(?: else if\(window\.openWorldOverlay3D\).*?\n)?", re.S)
PICKER_NEW_RE = re.compile(r" var series=\(window\.MinestWorldSeries.*?\n if\(window\.MinestInteriors\)[^\n]*\n", re.S)


def picker(s):
    if PICKER_NEW_RE.search(s):
        return PICKER_NEW_RE.sub(lambda m: PICKER, s, count=1)
    m = PICKER_RE.search(s)
    assert m, 'picker'
    return s[:m.start()] + PICKER + s[m.end():]


def q(t):
    return "'" + t.replace("\\", "\\\\").replace("'", "\\'") + "'"


def group(cat, items):
    rows = []
    for w in items:
        f = ["id: " + q(w['id']), "icon: " + q(w['icon']), "name: " + q(w['name'] + ' ' + w['en']), "desc: " + q(w['desc']), "type: " + q(w['type'])]
        if w.get('url'):
            f.append("url: " + q(w['url']))
        rows.append("        { " + ", ".join(f) + " }")
    return "      { cat: " + q(cat) + ", items: [\n" + ",\n".join(rows) + "\n      ]}"


MODAL = (group('高拟真 3D 体素世界 (Kiro & AI Studio 最新精选)', [w for w in SERIES if w['group'] == 'voxel']) + ",\n"
         + group('3D 室内名胜与学术建筑', [w for w in SERIES if w['group'] == 'interior']))
MODAL_RE = re.compile(r"      \{ cat: '高拟真 3D 体素世界.*?\n      \]\}\n(?=    \];)", re.S)
COUNT_RE = re.compile(r"一键系列 \d+ 大世界")
TITLE_RE = re.compile(r"🎲 一键系列 · \d+ 大世界全景矩阵")
STUDY = "        } else if (mtype === '3d_study') {\n          if (window.MinestStudy) MinestStudy.open();\n          return;\n"
TRIN = "        } else if (mtype === '3d_trinity') {\n          if (window.MinestTrinity) MinestTrinity.open();\n          return;\n"


def modal(s):
    m = MODAL_RE.search(s)
    assert m, 'modal groups'
    s = s[:m.start()] + MODAL + "\n" + s[m.end():]
    s, n = TITLE_RE.subn('🎲 一键系列 · %d 大世界全景矩阵' % (4 + len(SERIES)), s)
    assert n >= 1, 'modal title'
    s = COUNT_RE.sub('一键系列 %d 大世界' % (4 + len(SERIES)), s)   # the button that opens it (and the i18n table's keys, which patch_i18n.py writes again)
    if "mtype === '3d_study'" not in s:
        assert s.count(TRIN) == 1, 'trinity branch'
        s = s.replace(TRIN, TRIN + STUDY)
    return s


def patch_text(s):
    if 'id="minest-world-controls-adapter"' in s:
        a = re.search(r'<script id="minest-world-controls-adapter"[^>]*>.*?</script>', s, flags=re.S)
        s = s[:a.start()] + picker(a.group(0)) + s[a.end():]
        s = re.sub(r'<script id="mn-world-series">.*?</script>\n', '', s, flags=re.S)
        i = s.index('<script id="minest-world-controls-adapter"')
        s = s[:i] + '<script id="mn-world-series">\n' + SERIES_JS + '</script>\n' + s[i:]
    if 'var WORLDS_DATA = [' in s:
        s = modal(s)
    return s


if __name__ == '__main__':
    p = ROOT / 'ui/my-world-controls.js'
    t = p.read_text(encoding='utf-8')
    n = picker(t)
    if n != t:
        p.write_text(n, encoding='utf-8')
    for f in PAGES:
        p = ROOT / f
        if not p.exists():
            continue
        t = p.read_text(encoding='utf-8')
        n = patch_text(t)
        if n != t:
            p.write_text(n, encoding='utf-8')
        print('patched' if n != t else 'unchanged', f)
