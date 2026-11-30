#!/usr/bin/env python3
"""Duo fold console 2.0 into the Duo pages (2026-11-29). Safe to run again.

    python3 tools/duo-fold/patch_fold_console.py              # iPhoneDuo.html and the app's copy
    python3 tools/duo-fold/patch_fold_console.py iphone.html  # another page that has My World's levels console

Puts tools/duo-fold/fold-console.css and fold-console.js in as <style id="mn-fold-console-css"> and
<script id="mn-fold-console"> just before </body> (replaced when already there). Nothing else in the page is changed:
the module only measures and marks the console the page already draws. One line of the page changes: the island's
fit() no longer keeps room for the map's top bar while the console has taken that bar over (see FIT_OLD).
"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
PAGES = ['iPhoneDuo.html', 'ios/Minest/Minest/iPhoneDuo.html']
# fit() left 64 px (× zoom) above the island for the map's top bar. With the console on (html.wf81) that bar is hidden
# and its keys are in the console, so the island was pushed down under the console's edge.
FIT_OLD = "V.cam.y = r.height / 2 - c[1] * V.cam.z + 64 * V.cam.z; V.fitZ = V.cam.z; camera();"
FIT_NEW = "V.cam.y = r.height / 2 - c[1] * V.cam.z + (document.documentElement.classList.contains('wf81') ? 12 : 64) * V.cam.z; V.fitZ = V.cam.z; camera();   /* fold console 2.0 */"


def main(argv):
    css = (HERE / 'fold-console.css').read_text(encoding='utf-8').strip()
    js = (HERE / 'fold-console.js').read_text(encoding='utf-8').strip()
    assert '</script>' not in js and '</style>' not in css
    block = '<style id="mn-fold-console-css">\n' + css + '\n</style>\n<script id="mn-fold-console">\n' + js + '\n</script>\n'
    for name in argv or PAGES:
        p = ROOT / name
        s = p.read_text(encoding='utf-8')
        if 'aside' not in s or 'wf-acts' not in s:
            print(name, '· no levels console in this page, left alone'); continue
        note = ''
        if FIT_NEW not in s:   # the island's own fit: no room kept for a top bar that the console has taken over
            if s.count(FIT_OLD) == 1:
                s = s.replace(FIT_OLD, FIT_NEW); note = ' · fit keeps the island in the scene half'
            else:
                note = ' · (fit not changed: its line was found %d times)' % s.count(FIT_OLD)
        old = re.search(r'<style id="mn-fold-console-css">.*?</script>\n', s, re.S)
        if old:
            if old.group(0) == block:
                if note: p.write_text(s, encoding='utf-8')
                print(name, '· already done' + note); continue
            s = s[:old.start()] + block + s[old.end():]; what = 'updated'
        else:
            i = s.rfind('</body>'); assert i > 0, name
            s = s[:i] + block + s[i:]; what = 'added'
        p.write_text(s, encoding='utf-8'); print(name, '·', what + note)


if __name__ == '__main__':
    main(sys.argv[1:])
