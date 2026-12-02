#!/usr/bin/env python3
"""City mode into the main pages (2026-12-01). Safe to run again.

    python3 tools/city-mode/patch_city_mode.py            # every main page
    python3 tools/city-mode/patch_city_mode.py --check    # only report; exits 1 when a page is missing it or has an old one
    python3 tools/city-mode/patch_city_mode.py --remove

Puts tools/city-mode/city-mode.js in as <script id="mn-city-mode"> before </body>. Nothing else is changed.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGES = ['index.html', 'iphone.html', 'iPhoneDuo.html', 'ipad.html', 'ios/Minest/Minest/iPhoneDuo.html', 'ios/Minest/Minest/index.html',
         'ios/Minest/Minest/ipad.html', 'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html']
BLOCK = re.compile(r'<script id="mn-city-mode">.*?</script><!-- mn-city-mode:end -->\n', re.S)


def block():
    js = (ROOT / 'tools/city-mode/city-mode.js').read_text(encoding='utf-8')
    assert '</script' not in js
    return '<script id="mn-city-mode">\n' + js + '</script><!-- mn-city-mode:end -->\n'


def main(argv):
    new, bad = block(), 0
    for name in PAGES:
        p = ROOT / name
        if not p.exists():
            print('no page   ', name); continue
        s = p.read_text(encoding='utf-8')
        if '--check' in argv:
            ok = new in s; bad += not ok
            print('ok        ' if ok else 'MISSING   ', name); continue
        if 'wf-acts' not in s:
            print('no console', name); continue
        out = BLOCK.sub('', s)
        if '--remove' not in argv:
            i = out.rfind('</body>')
            assert i >= 0, name
            out = out[:i] + new + out[i:]
        if out != s:
            p.write_text(out, encoding='utf-8')
        print('unchanged ' if out == s else 'patched   ', name)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
