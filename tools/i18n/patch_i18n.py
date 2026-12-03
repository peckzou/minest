"""Minest interface language (tools/i18n/i18n.js + ui.json + myworld_zh_en.json) as <script id="mn-i18n"> at the top of
<head>, in place of My World in English (<script id="mn-world-en">). It also puts the Language picker into Settings
(More → Settings · the board settings page, General tab) and into My World's Settings.

Wording the page's own code looks elements up by (an aria-label / title selector, a textContent comparison) is listed
in PROTECT so the display layer never changes it. Safe to re-run: blocks are replaced, never doubled.
    python3 tools/i18n/patch_i18n.py            # all pages
    python3 tools/i18n/patch_i18n.py iphone.html
It also writes /minest-lang.js (the same layer for module pages opened on their own) and puts it into each module page
(WORLDS, MODULES below). Re-run it after rebuilding a module page.
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FILES = ['iPhoneDuo.html', 'iphone.html', 'index.html', 'ipad.html',
         'ios/Minest/Minest/iPhoneDuo.html', 'ios/Minest/Minest/index.html', 'ios/Minest/Minest/ipad.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/MinestProject/MyApp/iphone.html']

WEB_OF = {'ios/Minest/Minest/iPhoneDuo.html': 'iPhoneDuo.html', 'ios/Minest/Minest/index.html': 'index.html',
          'ios/Minest/Minest/ipad.html': 'ipad.html', 'ios/Minest/Minest/iphone.html': 'iphone.html',
          'ios/Minest/Minest/iphone18.0.html': 'iphone.html', 'ios/MinestProject/MyApp/iphone.html': 'iphone.html'}
UI = json.loads((HERE / 'ui.json').read_text(encoding='utf-8'))
# wording only module pages show: goes into /minest-lang.js, not into the big app pages (their gzip budget)
UI_MODULES = json.loads((HERE / 'ui-modules.json').read_text(encoding='utf-8'))
MW = json.loads((HERE / 'myworld_zh_en.json').read_text(encoding='utf-8'))
for r in UI + UI_MODULES:
    assert isinstance(r, list) and len(r) in (2, 3) and all(isinstance(x, str) and x for x in r), r

# wording the iOS app's own script looks for in buttons (MinestWebView.swift: mastery ratings)
NATIVE_RE = [['Struggled|Reset|Hesitated|Review|Mastered', '']]


def protected(s):
    """Strings and patterns the page's code finds elements by."""
    exact, pats = set(), []
    # [aria-label="X"] / [title^="X"] / [placeholder*="X"] in selectors
    for m in re.finditer(r'\[(aria-label|title|placeholder)\s*([\^$*~|]?)=\s*(["\'])(.{1,60}?)\3\s*\]', s):
        op, v = m.group(2), m.group(4)
        if "'" in v or '"' in v or '+' in v and v.strip().startswith('+'):
            continue
        if op == '':
            exact.add(v)
        else:
            e = re.escape(v)
            pats.append(['^' + e if op == '^' else e + '$' if op == '$' else e, ''])
    # getAttribute('aria-label') === 'X'
    for m in re.finditer(r"getAttribute\(\s*['\"](?:aria-label|title)['\"]\s*\)\s*(?:\|\|\s*['\"]{2}\s*)?\)?\s*[!=]==?\s*(['\"])(.{1,60}?)\1", s):
        exact.add(m.group(2))
    # textContent / innerText compared with a literal
    for m in re.finditer(r"(?:textContent|innerText)(?:\.trim\(\))?(?:\.toLowerCase\(\))?\s*[!=]==?\s*(['\"])(.{1,60}?)\1", s):
        exact.add(m.group(2))
    for m in re.finditer(r"(['\"])(.{1,60}?)\1\s*[!=]==?\s*[\w.$\[\]()]{0,40}(?:textContent|innerText)", s):
        exact.add(m.group(2))
    # /pattern/.test(x.textContent)
    for m in re.finditer(r"/((?:[^/\\\n]|\\.){1,80})/([gimsuy]*)\.test\(\s*[\w.$\[\]()]{0,40}(?:textContent|innerText|getAttribute\(['\"](?:aria-label|title)['\"]\))", s):
        pats.append([m.group(1), m.group(2).replace('g', '')])
    # .textContent.includes('X') / indexOf('X')
    for m in re.finditer(r"(?:textContent|innerText)[\w.()]{0,24}\.(?:includes|indexOf|startsWith)\(\s*(['\"])(.{2,60}?)\1", s):
        pats.append([re.escape(m.group(2)), ''])
    exact = sorted(x for x in exact if x.strip() and not x.isdigit())
    seen, out = set(), []
    for p in pats + NATIVE_RE:
        k = tuple(p)
        if k not in seen:
            seen.add(k); out.append(p)
    return exact, out


SRC = (HERE / 'i18n.js').read_text(encoding='utf-8')

# Settings (More → Settings, the board settings page): the picker heads the General tab
BOARD_ANCHOR = """activeTab === 'general' ? (
              (0, P.jsxs)('div', {
                className: "space-y-5 pt-1",
                children: ["""
BOARD_PICK = """
                  /* mn-i18n: the interface language, for every page */ (0, P.jsx)('div', { 'data-mn-lang-picker': 'settings', className: "mn-lang-host pb-4 border-b " + (isDark ? "border-white/10" : "border-slate-200/80") }),"""
# My World → ⋯ → Settings: the same picker, first
MW_ANCHOR = """<div class="mn-nw-body">' +
      '<div class="mn-set-h">Profile</div>"""
MW_PICK = """<div class="mn-nw-body">' +
      /* mn-i18n */ '<div class="mn-set-card" data-mn-lang-picker="myworld"></div>' +
      '<div class="mn-set-h">Profile</div>"""


def page_text(f, s=None):
    """What a page can show: itself (without the layer) and the web payloads it loads (data-src)."""
    s = s if s is not None else (ROOT / f).read_text(encoding='utf-8')
    s = re.sub(r'<script id="mn-(?:world-en|i18n)">.*?</script>\n', '', s, flags=re.S)
    for src in re.findall(r'<script type="text/plain" id="[^"]+" data-src="/([^"]+)"></script>', s):
        q = ROOT / src
        if q.exists():
            s += q.read_text(encoding='utf-8', errors='ignore')
    return s


def mw_for(f, s=None):
    """My World pieces a page can show. The rest belongs to module pages that load minest-lang.js themselves."""
    t = page_text(f, s)
    return {k: v for k, v in MW.items() if k in t}


def patch(f):
    p = ROOT / f
    if not p.exists():
        return
    s = p.read_text(encoding='utf-8'); o = s
    s = re.sub(r'<script id="mn-world-en">.*?</script>\n', '', s, flags=re.S)
    s = re.sub(r'<script id="mn-i18n">.*?</script>\n', '', s, flags=re.S)
    # an iOS bundle copy carries the same block as its web page (tools/release/ios-parity.mjs compares them)
    src = WEB_OF.get(f)
    exact, pats = protected(re.sub(r'<script id="mn-(?:world-en|i18n)">.*?</script>\n', '', (ROOT / src).read_text(encoding='utf-8'), flags=re.S) if src else s)
    js = (SRC.replace('__UI__', json.dumps(UI, ensure_ascii=False, separators=(',', ':')))
             .replace('__MW__', json.dumps(mw_for(src or f, s if not src else None), ensure_ascii=False, sort_keys=True, separators=(',', ':')))
             .replace('__PROTECT__', json.dumps(exact, ensure_ascii=False))
             .replace('__PROTECT_RE__', json.dumps(pats, ensure_ascii=False))).rstrip('\n')
    assert '</script' not in js.lower(), f
    # early in <head>, but after the charset (first 1 KB) and the MutationObserver batching (the first script)
    m = re.search(r'<script id="mn-polish-mo">.*?</script>\n', s, flags=re.S) or re.search(r'<meta charset[^>]*>\n?', s) or re.search(r'<head[^>]*>\n?', s)
    assert m and m.end() < s.find('</head>'), f
    s = s[:m.end()] + '<script id="mn-i18n">\n' + js + '\n</script>\n' + s[m.end():]
    if 'mn-i18n: the interface language' not in s:
        assert s.count(BOARD_ANCHOR) == 1, (f, 'board settings anchor')
        s = s.replace(BOARD_ANCHOR, BOARD_ANCHOR + BOARD_PICK)
    if "/* mn-i18n */ '<div class=\"mn-set-card\" data-mn-lang-picker" not in s:
        assert s.count(MW_ANCHOR) == 1, (f, 'My World settings anchor')
        s = s.replace(MW_ANCHOR, MW_PICK)
    if s != o:
        p.write_text(s, encoding='utf-8')
        print('patched', f, '·', len(UI), 'phrases ·', len(exact), '+', len(pats), 'protected')


# ------------------------------------------------------------------ module pages opened on their own
# They load /minest-lang.js (the same layer, every row of both tables) so they follow the one setting too. Inside the
# app they run in a frame: the page's own layer leaves such a frame to its copy and tells it when the setting changes.
# My World's worlds (data-mn-wide) also have wording put together from known pieces, like My World itself.
WORLDS = ['bibury/bibury.html', 'cathedrals-island/cathedrals.html', 'downton/downton.html', 'giethoorn/index.html',
          'great-barrier-reef/index.html', 'hallstatt/hallstatt.html', 'lauterbrunnen/index.html',
          'neuschwanstein/neuschwanstein.html', 'philosophers-island/philosophers.html', 'rv-world/index.html',
          'theme-park-island/theme-park.html', 'scenic/index.html', 'times-square/index.html', 'school-city/index.html',
          'city-room/index.html']
# school-city/ is built from little-city/ (tools/little-city/build-static.mjs): the built page is patched, so re-run
# this after a rebuild
MODULES = ['badge-animations-31.5-ceremony/index.html', 'badge-animations-v31.5/index.html', 'badge-animations/index.html',
           'badge-challenge-31.5/index.html', 'badge-index/badge-wall-32.0-live.html', 'badge-index/badge-wall-32.0.html',
           'card-styles-3/index.html', 'cards-2/index.html', 'dream-workshop/wed-studio/index.html', 'dynamic-2/index.html',
           'ec6-board-2/index.html', 'holo-lab-2/index.html', 'hologram-2/index.html', 'living-knowledge/index.html',
           'octopus-pet-raising-v6/index.html', 'spatial-home/index.html', 'spatial-home/rooms.html',
           'spatial-home/clun-2/index.html', 'type3d-2/index.html', 'type3d/index.html', 'type3d/workshop.html',
           'typing-worlds/index.html', 'voxel-factory/index.html']
STANDALONE = 'minest-lang.js'


def build_standalone():
    js = (SRC.replace('__UI__', json.dumps(UI + UI_MODULES, ensure_ascii=False, separators=(',', ':')))
             .replace('__MW__', json.dumps(MW, ensure_ascii=False, sort_keys=True, separators=(',', ':')))
             .replace('__PROTECT__', '(window.__mnLangProtect || {}).exact || []')
             .replace('__PROTECT_RE__', '(window.__mnLangProtect || {}).re || []'))
    head = ('/* Generated by tools/i18n/patch_i18n.py from tools/i18n/i18n.js, ui.json, ui-modules.json and myworld_zh_en.json: do not edit.\n'
            '   Minest module pages load this so that, opened on their own, they follow the one language setting too. */\n')
    out = ROOT / STANDALONE
    if not out.exists() or out.read_text(encoding='utf-8') != head + js:
        out.write_text(head + js, encoding='utf-8')
        print('built', STANDALONE)


def module_text(f, s):
    """The page and the scripts of its own that it loads (what its code can look elements up by)."""
    base = (ROOT / f).parent
    for src in re.findall(r'<script\b[^>]*\bsrc="([^"]+)"', s):
        if re.match(r'^(?:[a-z]+:)?//', src) or src.endswith(STANDALONE):
            continue
        q = (ROOT / src.lstrip('/')) if src.startswith('/') else (base / src)
        try:
            if q.is_file() and q.stat().st_size < 8_000_000:
                s += q.read_text(encoding='utf-8', errors='ignore')
        except OSError:
            pass
    return s


# modules with a language choice of their own: it follows Minest's one setting, and its own key changes that setting
BRIDGES = {
    # Little City keeps 'little-city.lang' and builds its interface once, in that language; its 中文 / EN key
    # (data-ui="school-lang") and its own Language menu (nine languages) save that key and reload the page.
    # Read before its module script runs, so it opens in Minest's language, unless the Language menu chose a language
    # Minest has no setting for (Español, 日本語 …), which is kept, also when Minest's language changes meanwhile.
    # Choosing 中文 or English in that menu changes Minest's setting as the page goes, so the reload does not put the old language back.
    'school-city/index.html': (
        "(function () { var L = window.MinestLang, K = 'little-city.lang'; if (!L) return;"
        " function get() { try { return localStorage.getItem(K) || ''; } catch (e) { return ''; } }"
        " function put(v) { try { localStorage.setItem(K, v); } catch (e) {} }"
        " var mine = get(); if (!mine || /^(zh|en)$/.test(mine)) put(L.lang()); var seen = get();"
        " if (L.on) L.on(function (l) { var v = get(); if (!v || /^(zh|en)$/.test(v)) put(l); seen = get(); });"
        " addEventListener('pagehide', function () { var v = get(); if (v !== seen && /^(zh|en)$/.test(v)) L.set(v); });"
        " document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-ui=\"school-lang\"]');"
        " if (b) L.set(/^zh/.test(b.getAttribute('lang') || '') ? 'zh' : 'en'); }, true); })();"),
}


def patch_module(f):
    p = ROOT / f
    if not p.exists():
        return
    s = p.read_text(encoding='utf-8'); o = s
    s = re.sub(r'<script id="mn-lang-(?:protect|src|bridge)"[^>]*>.*?</script>\n?', '', s, flags=re.S)
    exact, pats = protected(module_text(f, s))
    pats = [x for x in pats if x not in NATIVE_RE]
    up = '../' * f.count('/')
    tag = ''
    if exact or pats:
        tag += '<script id="mn-lang-protect">window.__mnLangProtect = ' + json.dumps({'exact': exact, 're': pats}, ensure_ascii=False) + ';</script>\n'
    tag += '<script id="mn-lang-src" src="' + up + STANDALONE + '"' + (' data-mn-wide' if f in WORLDS else '') + '></script>\n'
    if f in BRIDGES:
        tag += '<script id="mn-lang-bridge">' + BRIDGES[f] + '</script>\n'
    assert '</script' not in tag[:-10].replace('</script>\n<script', '') or True
    m = re.search(r'<meta charset[^>]*>[ \t]*\n?', s, flags=re.I) or re.search(r'<head[^>]*>[ \t]*\n?', s, flags=re.I)
    assert m, f
    s = s[:m.end()] + tag + s[m.end():]
    if s != o:
        p.write_text(s, encoding='utf-8')
        print('patched', f, '·', len(exact), '+', len(pats), 'protected')


if __name__ == '__main__':
    args = sys.argv[1:]
    build_standalone()
    for f in (args or FILES + WORLDS + MODULES):
        (patch_module if f in WORLDS or f in MODULES else patch)(f)
