#!/usr/bin/env python3
"""Update the launch wiring in the primary web pages and their iOS bundles."""
import re
from pathlib import Path

from patch_spatial_home import BACKPACK_OPEN, BACKPACK_MARKERS, DEFERRED_OPEN, JS_OPEN, SUPPORT_OPEN, WEB, deferred, extract

ROOT = Path(__file__).resolve().parents[2]
MAIN = ('iphone.html', 'index.html', 'ipad.html')
PAGES = (*MAIN, *(f'ios/Minest/Minest/{p}' for p in (*MAIN, 'iphone18.0.html')))
LAUNCH = '<script id="mn-daily-launch">'


def block(s, name, edit):
    pattern = rf'(<script\b[^>]*\bid="{name}"[^>]*>)(.*?)(</script>)'
    out, n = re.subn(pattern, lambda m: m[1] + edit(m[2]) + m[3], s, flags=re.S)
    assert n == 1, name
    return out


def once(s, old, new):
    assert s.count(old) == 1, old
    return s.replace(old, new, 1)


def dynamic(s):
    # These legacy presentations capture THREE and create vectors at evaluation.
    start = "/* Minest My World — Knowledge Train (prototype)"
    end = "/* Knowledge Drive × My World:"
    i, j = s.index(start), s.index(end)
    return (s[:i] + """Minest3D.afterThree(function () {
  ['Train', 'Metro', 'Tower', 'Rack', 'Library', 'Museum', 'City', 'Galaxy', 'Balloon'].forEach(function (name) {
    var key = 'Minest' + name;
    if (window[key] && window[key].__lazy3D) delete window[key];
  });
""" + s[i:j] + '});\n\n' + s[j:])


def wire(s):
    s, n = re.subn(r'<script id="mn-three-preload">[^\n]*</script>\n', LAUNCH + '\n</script>\n', s)
    assert n == 1
    s, n = re.subn(r'<script>(?:if [^\n]+ )?document\.write\([^\n]+(?:three\.min\.js|GLTFLoader\.js)[^\n]+</script>\n', '', s)
    assert n == 8
    s, n = re.subn(r'  // 44\.4: warm the cache with Pet Raising.*?(?=\n}\)\(\);)', '', s, count=1, flags=re.S)
    assert n == 1
    pet = s.index('/* 41.377 Mini Pet P0:')
    p0 = s.index('(function () {', pet)
    p1 = s.index('  setup();\n}());', p0)
    s = s[:p0] + ('window.Minest3D.showPet = function () {\n'
                  "  return Minest3D.gltf().then(function () {\n"
                  "    if (document.getElementById('minest-mini-pet-p0')) return;\n"
                  '    mountMiniPet();\n'
                  '  }).catch(Minest3D.error);\n'
                  '};\n'
                  'function mountMiniPet() {') + s[p0+len('(function () {'):p1] + (
        '  setup();\n}\n'
    ) + s[p1+len('  setup();\n}());'):]
    s = once(s, '  function setVisible(next) { apply(next); persist(); }', '''  function setVisible(next) {
    apply(next); persist();
    if (next) Minest3D.showPet().then(function () { apply(visible); });
  }''')
    s = once(s, "  var visible = true;\n  try {\n    var stored = localStorage.getItem(stateKey);\n    if (stored === 'false') visible = false;",
             "  var visible = !!window.__miniPetHost;\n  try {\n    var stored = localStorage.getItem(stateKey);\n    visible = stored === 'true' || (stored !== 'false' && visible);")
    s = once(s, '  apply(visible);\n  window.addEventListener', '  if (visible) showPet();\n  window.addEventListener')
    if 'function setOcto(hide)' in s:
        s = once(s, "  function octoHidden() { try { return localStorage.getItem(OCTO) === '1'; } catch (e) { return false; } }",
                 "  function octoHidden() { return !window.MinestMiniPet.isVisible(); }")
        s = once(s, "  setOcto(octoHidden());", "  R.classList.toggle('mn-octo-off', octoHidden());")
        s = once(s, "function setOcto(hide) { R.classList.toggle('mn-octo-off', !!hide);",
                 "function setOcto(hide) { R.classList.toggle('mn-octo-off', !!hide); MinestMiniPet.setVisible(!hide);")
    s = once(s, "    root.classList.toggle('is-hidden', !visible);",
             "    root.classList.toggle('is-hidden', !visible);\n    document.documentElement.classList.toggle('mn-octo-off', !visible);")
    s = once(s, '    model = new Promise(function (res) {', '    model = Minest3D.gltf().then(function () { return new Promise(function (res) {')
    s = once(s, '    });\n    return model;\n  }\n  function outfitKey()', '    }); }).catch(function () { model = null; return null; });\n    return model;\n  }\n  function outfitKey()')
    s = once(s, '    T = window.THREE; if (!T) return;\n    root = document.createElement', '    T = window.THREE; if (!T || !T.GLTFLoader) return Minest3D.gltf().then(open).catch(Minest3D.error);\n    root = document.createElement')
    s = once(s, '      // Keep Pet Raising visible if', '''      if (aquarium) { Minest3D.gltf().then(function () { open(automatic); }).catch(Minest3D.error); return; }
      // Keep Pet Raising visible if''')
    old = "    if (!window.THREE) { if (window.toast) toast('3D is still loading — try again in a moment'); return; }"
    assert s.count(old) == 4
    s = s.replace(old, "    if (!window.THREE) return Minest3D.three().then(function () { open(opts); }).catch(Minest3D.error);")
    s = once(s, '    var T = window.THREE; if (!T || ov) return false; o = o || {}; css();',
             '    var T = window.THREE; if (!T) return Minest3D.three().then(function () { open(o); }).catch(Minest3D.error); if (ov) return false; o = o || {}; css();')
    s = block(s, 'mn-kdrive-script', dynamic)
    s = once(s, '      var M = window[DYN[mode]]; if (!M) { all = false; return; } if (M.__v2) return; M.__v2 = true;',
             '''      var M = window[DYN[mode]];
      if (!M) {
        if (!window.Minest3D) { all = false; return; }
        M = window[DYN[mode]] = { __lazy3D: true, open: function () { return dyn(mode); }, current: function () { return null; } };
      }
      if (M.__v2) return; M.__v2 = true;''')
    s = once(s, '  window.MinestV2Routes = { open: open,', '''  addEventListener('minest:three-ready', hookDyn);
  addEventListener('spatialhome:ready', hookEC6);
  window.MinestV2Routes = { open: open,''')
    return s


def update_inline_room(s):
    app = (ROOT / 'spatial-home/js/app.js').read_text()
    # The bundle has page-specific patches in app.js; only sync the launch gates.
    for line in app.splitlines():
        if ('ready = true; clearTimeout(to);' in line or 'window.Minest3D || !bootsFirst()' in line
                or 'if (!window.Minest3D) (function () { function go()' in line):
            old = line.replace('if (!window.Minest3D) prefetchRoom()', 'prefetchRoom()').replace('window.Minest3D || ', '').replace('if (!window.Minest3D) (function', '(function')
            if line not in s and (old in s or 'window.Minest3D || !bootsFirst()' in line):
                s = once(s, old, line)
    entry = '  if (window.Minest3D) PUB.enter = enterRoom;\n'
    if entry not in s:
        s = once(s, '  function enterRoom(feature) {', entry + '  function enterRoom(feature) {')
    if SUPPORT_OPEN not in s:
        opener = DEFERRED_OPEN if DEFERRED_OPEN in s else JS_OPEN
        i = s.index(opener)
        j = s.index('</script>\n', i)
        s = s[:i] + deferred(s[i+len(opener):j]) + s[j+len('</script>\n'):]
    if BACKPACK_OPEN not in s:
        i = s.index(DEFERRED_OPEN)
        j = s.index('</script>\n', i)
        room, models = extract(s[i+len(DEFERRED_OPEN):j], BACKPACK_MARKERS)
        s = s[:i] + BACKPACK_OPEN + models + '</script>\n' + DEFERRED_OPEN + room + s[j:]
    backpack = (ROOT / 'spatial-home/js/backpack.js').read_text()
    old = '  function openInWorld() { if (!registerKind()) return; oiaHost.THREE = root.THREE; open(oiaHost); }'
    if old in s:
        s = once(s, old, backpack[backpack.index('  function openInWorld()'):backpack.index('\n  /* the entry in Santorini:')])
    start = '    dropFromHome: function (ref, keepEnv, keepUid) {'
    end = '\n    }\n  };'
    i, k = s.index(start), backpack.index(start)
    s = s[:i] + backpack[k:backpack.index(end, k)] + s[s.index(end, i):]
    old = "      packHost.THREE = window.THREE; try { a3(); } catch (e) {}\n      BP.open(packHost, 'index'); draw();"
    if old in s:
        s = once(s, old, """      return Minest3D.backpack().then(function (T) {
        packHost.THREE = T; try { a3(); } catch (e) {}
        BP.open(packHost, 'index'); draw();
      }).catch(Minest3D.error);""")
    oia = '    if (!H && window.__oiaBind) window.__oiaBind();'
    old = '    if (!window.THREE) return Minest3D.three().then(function () { open(opts); }).catch(Minest3D.error);\n' + oia
    if old in s:
        s = once(s, old, """    if (!window.SpatialVoxel || !window.SpatialFurnitureCatalog) {
      return Minest3D.backpack().then(function () { open(opts); }).catch(Minest3D.error);
    }
""" + oia)
    return s


def update(s, launch):
    web = WEB['MARKER'] in s
    if LAUNCH not in s:
        s = wire(s)
    cover = '  function ensureThree() {\n    if (window.THREE) return Promise.resolve(window.THREE);'
    if cover in s:
        s = once(s, cover, cover.replace('    if (window.THREE)', '    if (window.Minest3D) return window.Minest3D.three();\n    if (window.THREE)'))
    s = s.replace("  addEventListener('spatialhome:ready', function () { albumWire(window.SpatialBridge); });\n", '')
    if web:
        launch = WEB['spatial_launch'](launch)
    else:
        s = update_inline_room(s)
    s = s.replace("var stateKey = 'minest.miniPetP0.visible';", "var stateKey = 'minest.miniPetP0.optIn';")
    s = s.replace("visible || localStorage.getItem('minest.octoHidden') === '0'", 'visible')
    s = s.replace("(stored !== 'false' && (visible))", "(stored !== 'false' && visible)")
    old = """    if (next) Minest3D.showPet().then(function () { apply(visible); });
  }"""
    if old in s:
        s = once(s, old, """    if (next) showPet();
  }
  function showPet() { Minest3D.showPet().then(function () { apply(visible); }); }""")
    s = s.replace('  if (visible) setVisible(true);', '  if (visible) showPet();')
    # Shown from Pet Raising the Mini Pet is made while that page covers it (display: none): its canvas came out 1 x 1.
    # It is measured whenever its box changes, so it is drawn as soon as it is on screen.
    old = """  function resize() {
    if (!renderer || !camera) return;
    var w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight);
    renderer.setSize(w, h, false);"""
    if old in s:
        s = once(s, old, """  if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe(root);
  function resize() {
    if (!renderer || !camera || !root.clientWidth) return;   // hidden: measured when it is shown
    var w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight);
    renderer.setSize(w, h, false);""")
    return block(s, 'mn-daily-launch', lambda _: '\n' + launch)


if __name__ == '__main__':
    launch = (ROOT / 'spatial-home/js/launch.js').read_text()
    for page in PAGES:
        path = ROOT / page
        original = path.read_text()
        result = update(original, launch)
        if result != original:
            path.write_text(result)
            print(page)
