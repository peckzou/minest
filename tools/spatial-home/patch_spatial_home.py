#!/usr/bin/env python3
"""Minest · Spatial Home V1.0 into the Duo pages.

    python3 tools/spatial-home/patch_spatial_home.py            # patch index.html, then copy it to its mirrors
    python3 tools/spatial-home/patch_spatial_home.py --check    # only say what state the pages are in
    python3 tools/spatial-home/patch_spatial_home.py --remove   # take the blocks out again (and copy to the mirrors)
    python3 tools/spatial-home/patch_spatial_home.py --pages main --boot-default off
        # the main line: its pages are different variants, not mirrors — each one is patched on its own
        # (the same list tools/hermes/patch_hermes.py patches); the room does not open at start unless the user asks

What it does to index.html (the same convention as tools/santorini-69/patch_displays70.py, so either can run after
the other without undoing it):
1. puts spatial-home/home.css in as <style id="mn-spatial-home-css"> and spatial-home/js/{voxel,room,env-manhattan,env-alpine,env-train,objects,entries,backpack,media,bridge,app}.js
   in as one <script id="mn-spatial-home"> just before </body> (replaced when already there);
2. the script sets window.__SPATIAL_HOME_EMBEDDED__ first: the room then runs inside this page (no second copy of
   the app), is built only when first opened, adds a 🏛 房间 item to the Dock, and opens at start only when the user
   ticked "打开 Minest 时先进入这间房间" (or the address has ?home=1);
3. copies index.html over the mirrors that were byte-identical to it before the patch (the Duo pages and the iOS
   bundle). A mirror that differs is reported and left alone.
Nothing else in the page is changed."""
import hashlib, sys
from runpy import run_path
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
V2_ROUTES = ROOT / 'tools/v2-routes/patch_v2_routes.py'
WEB = run_path(str(ROOT / 'tools/web-launch/patch_payload.py'))
PAGE = ROOT / 'index.html'
MIRRORS = ['iPhoneDuo.html', 'iPhoneDuo69.html', 'iphone.html', 'ios/Minest/Minest/iPhoneDuo.html',
           'ios/Minest/Minest/index.html', 'ios/Minest/Minest/ipad.html', 'ios/Minest/Minest/iphone.html',
           'ios/Minest/Minest/iphone18.0.html']
# main: different pages, each patched by itself (as tools/hermes/patch_hermes.py does)
MAIN_PAGES = ['iPhoneDuo.html', 'iPhoneDuo69.html', 'iPhoneDuo70.html', 'iphone.html', 'iPhone53.8241.html', 'index.html', 'ipad.html',
              'ios/Minest/Minest/iPhoneDuo.html', 'ios/Minest/Minest/index.html', 'ios/Minest/Minest/ipad.html',
              'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/MinestProject/MyApp/iphone.html']
SRC = ROOT / 'spatial-home'
JS = ['voxel.js', 'runtime.js', 'room.js', 'env-manhattan.js', 'env-alpine.js', 'env-train.js', 'env-af1.js', 'study/world.js', 'study/textures.js', 'study/scene.js', 'env-study.js', 'env-glb.js', 'pixicons.js', 'furniture.js', 'laptop.js', 'realistic.js', 'scenic-window.js', 'objects.js', 'entries.js', 'board-ec6.js', 'mochi-day.js', 'backpack.js', 'media.js', 'portal-tsq.js', 'views.js', 'holo-lab.js', 'fold.js', 'study-dress.js', 'home-store.js', 'home-defaults.js', 'bridge.js', 'app.js']
CSS_OPEN, JS_OPEN = '<style id="mn-spatial-home-css">\n', '<script id="mn-spatial-home">\n'
DEFERRED_OPEN = '<script type="text/plain" id="mn-spatial-home">\n'
SUPPORT_OPEN = '<script id="mn-spatial-home-support">\n'
BACKPACK_OPEN = '<script type="text/plain" id="mn-backpack-models">\n'
SUPPORT_MARKERS = [
    '/* Minest · Magical Backpack V1.0',
    '/* Minest · Spatial Home — where the room keeps what you set',
]
BACKPACK_MARKERS = [
    '/* Minest · Spatial Home — voxel kit.',
    '/* Minest · Spatial Home — block-style pixel icons',
    "/* Minest · Spatial Home — period furniture for the King's Hall showroom",
]


def md5(b): return hashlib.md5(b).hexdigest()


def cut(s, opener, closer):
    """remove the block that starts with opener (and the newline after it); returns (s, found)"""
    i = s.find(opener)
    if i < 0: return s, False
    j = s.index(closer, i) + len(closer)
    if s[j:j + 1] == '\n': j += 1
    return s[:i] + s[j:], True


def extract(js, markers):
    parts = []
    for marker in markers:
        i = js.index(marker)
        end = '})(window);\n'
        j = js.index(end, i) + len(end)
        parts.append(js[i:j])
        js = js[:i] + js[j:]
    return js, '\n'.join(parts)


def deferred(js):
    js, support = extract(js, SUPPORT_MARKERS)
    js, models = extract(js, BACKPACK_MARKERS)
    return (SUPPORT_OPEN + support + '</script>\n' + BACKPACK_OPEN + models + '</script>\n' +
            DEFERRED_OPEN + js + '</script>\n')


def blocks(boot_default=None, lazy=False):
    css = (SRC / 'home.css').read_text(encoding='utf-8')
    js = '\n'.join((SRC / 'js' / f).read_text(encoding='utf-8') for f in JS)
    for bad in ('</script', '</style'):
        assert bad not in js.lower() and bad not in css.lower(), 'a closing tag inside the code would end the block early'
    flags = 'window.__SPATIAL_HOME_EMBEDDED__ = true;\n'
    if boot_default is not None and not lazy:
        flags += 'window.__SPATIAL_HOME_BOOT_DEFAULT__ = %s;\n' % ('true' if boot_default else 'false')
    script = deferred(flags + js + '\n') if lazy else JS_OPEN + flags + js + '\n</script>\n'
    return CSS_OPEN + css + '</style>\n' + script


def opt(args, name):
    return args[args.index(name) + 1] if name in args and args.index(name) + 1 < len(args) else None


def patched(s, remove, boot_default):
    # already in: replaced where it stands (other blocks after it keep running after it); else put in before </body>
    i = s.find(CSS_OPEN)
    lazy = '<script id="mn-daily-launch">' in s
    web = WEB['MARKER'] in s
    s, _ = cut(s, CSS_OPEN, '</style>')
    s, _ = cut(s, JS_OPEN, '</script>')
    s, _ = cut(s, SUPPORT_OPEN, '</script>')
    s, _ = cut(s, BACKPACK_OPEN, '</script>')
    s, _ = cut(s, DEFERRED_OPEN, '</script>')
    if web:
        for id_ in WEB['SPATIAL']:
            s = s.replace(WEB['payload_ref'](id_) + '\n', '')
    if not remove:
        k = i if i >= 0 else s.rindex('</body>')
        built = blocks(boot_default, lazy=lazy)
        if '<script id="mn-v2-routes">' in s:
            built = run_path(str(V2_ROUTES))['swap_routes'](built)
        if web:
            bundles = {}
            built = WEB['split_spatial'](built, bundles)
            WEB['write_spatial'](bundles)
        s = s[:k] + built + s[k:]
    return s


def main():
    args = sys.argv[1:]
    remove = '--remove' in args
    bd = opt(args, '--boot-default'); boot_default = None if bd is None else bd == 'on'
    if opt(args, '--pages') == 'main':
        for f in MAIN_PAGES:
            p = ROOT / f
            if not p.exists(): print('  missing (skipped):', f); continue
            raw = p.read_bytes(); s = raw.decode('utf-8')
            if '--check' in args:
                print('%-40s %s' % (f, 'in' if has_room(s) else 'not in')); continue
            out = patched(s, remove, boot_default).encode('utf-8')
            if out == raw: print('  up to date:', f); continue
            p.write_bytes(out); print('  patched:', f, len(out))
        return
    raw = PAGE.read_bytes(); before = md5(raw); s = raw.decode('utf-8')
    same = [m for m in MIRRORS if (ROOT / m).exists() and md5((ROOT / m).read_bytes()) == before]
    differ = [m for m in MIRRORS if m not in same]
    has = CSS_OPEN in s, has_room(s)
    if '--check' in args:
        print('index.html: Spatial Home css %s, script %s' % ('in' if has[0] else 'not in', 'in' if has[1] else 'not in'))
        print('mirrors identical to index.html:', len(same), '/', len(MIRRORS))
        for m in differ: print('  differs:', m)
        return
    out = patched(s, remove, boot_default).encode('utf-8')
    if md5(out) == before:
        print('index.html already up to date'); return
    PAGE.write_bytes(out)
    for m in same: (ROOT / m).write_bytes(out)
    print('index.html %s Spatial Home (%d bytes); copied to %d mirrors' % ('without' if remove else 'with', len(out), len(same)))
    for m in differ: print('  left alone (it differed from index.html before):', m)


def has_room(s):
    return JS_OPEN in s or DEFERRED_OPEN in s or WEB['payload_ref']('mn-spatial-home') in s


def check_v2_routes():
    """the pages this script writes also carry the 2.0 routes (tools/v2-routes): say so when one lost them"""
    import subprocess
    chk = ROOT / 'tools/v2-routes/patch_v2_routes.py'
    if chk.exists() and subprocess.run([sys.executable, str(chk), '--check'], cwd=ROOT).returncode:
        print('!! 2.0 routes missing on some pages: run  python3 tools/v2-routes/patch_v2_routes.py')


if __name__ == '__main__':
    main()
    check_v2_routes()
