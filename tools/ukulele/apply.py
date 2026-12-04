#!/usr/bin/env python3
"""Minest · 课堂尤克里里歌本 (2026-12-04): the host (host.js) goes before </body> of the phone pages, the same pages as
tools/system-bar/apply.py. The songbook itself is ukulele-classroom/ (served by the site, opened in an iframe).

    python3 tools/ukulele/apply.py           # adds it, or replaces an older copy
    python3 tools/ukulele/apply.py --check   # exit 1 if a page lacks the current block
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PAGES = ['iphone.html', 'index.html', 'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html']
ID = 'mn-ukulele-js'


def block():
    src = (HERE / 'host.js').read_text(encoding='utf-8').strip('\n')
    if '</script' in src.lower():
        raise SystemExit('ukulele: host.js must not contain </script')
    return '<script id="%s">\n%s\n</script>\n' % (ID, src)


def main():
    check = '--check' in sys.argv
    add, bad = block(), []
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            print('skip (missing)', rel)
            continue
        s = p.read_text(encoding='utf-8')
        old = re.compile(r'<script id="%s">\n.*?\n</script>\n' % re.escape(ID), re.S)
        if check:
            if add not in s:
                bad.append(rel)
            continue
        if old.search(s):
            s2 = old.sub(lambda m: add, s, count=1)
        else:
            i = s.lower().rfind('</body>')
            if i < 0:
                raise SystemExit('ukulele: no </body> in ' + rel)
            s2 = s[:i] + add + s[i:]
        if s2 != s:
            p.write_text(s2, encoding='utf-8')
            print('updated', rel)
        else:
            print('ok', rel)
    if check and bad:
        print('missing current ukulele block:', ', '.join(bad))
        sys.exit(1)


if __name__ == '__main__':
    main()
