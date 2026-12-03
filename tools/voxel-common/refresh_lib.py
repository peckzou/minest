"""Refresh a native world's layer in the pages in place (admont, trinity, study, alps).

Each of those worlds went into the pages once (patch_<world>.py src out). After that the engine sources, the runtime and the My World bridge
keep changing, so every patch script can also run over the pages that already carry the layer: its blocks are replaced where they are and
nothing else in the page changes. Running it again changes nothing."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGES = ['iPhone53.8241.html', 'iphone.html', 'index.html', 'ipad.html', 'iPhoneDuo.html', 'iPhoneDuo72.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/Minest/Minest/ipad.html']   # as tools/voxel-common/patch_lib.py FILES
BRIDGE_END = '\n    }); };\n'     # the last line of a world's My World bridge (other layers follow it)


def block(s, bid, html, anchor):
    """Replace the block with this id where it is, else insert it before the anchor (last occurrence)."""
    m = re.search(r'<(script|style)[^>]*id="%s"[^>]*>.*?</\1>\n' % re.escape(bid), s, flags=re.S)
    if m:
        return s[:m.start()] + html + s[m.end():]
    i = s.rindex(anchor)
    return s[:i] + html + s[i:]


def span(s, begin, text, end=BRIDGE_END):
    """Replace the text from `begin` to the first `end` after it (end included) with `text`."""
    a = s.index(begin)
    b = s.index(end, a) + len(end)
    return s[:a] + text + s[b:]


def run_all(refresh, marker, pages=None):
    """refresh(page text) -> new text, for every page that has `marker`."""
    for f in pages or PAGES:
        p = ROOT / f
        if not p.exists():
            print('skip (absent)', f); continue
        t = p.read_text(encoding='utf-8')
        if marker not in t:
            print('skip (not there yet)', f); continue
        n = refresh(t)
        if n != t:
            p.write_text(n, encoding='utf-8')
        print('refreshed' if n != t else 'unchanged', f)
