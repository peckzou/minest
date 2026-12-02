"""Minest interface language (tools/i18n/i18n.js + ui.json + myworld_zh_en.json) as <script id="mn-i18n"> at the top of
<head>, in place of My World in English (<script id="mn-world-en">). It also puts the Language picker into Settings
(More → Settings · the board settings page, General tab) and into My World's Settings.

Wording the page's own code looks elements up by (an aria-label / title selector, a textContent comparison) is listed
in PROTECT so the display layer never changes it. Safe to re-run: blocks are replaced, never doubled.
    python3 tools/i18n/patch_i18n.py            # all pages
    python3 tools/i18n/patch_i18n.py iphone.html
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
MW = json.loads((HERE / 'myworld_zh_en.json').read_text(encoding='utf-8'))
for r in UI:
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


if __name__ == '__main__':
    for f in (sys.argv[1:] or FILES):
        patch(f)
