#!/usr/bin/env python3
"""Minest dynamic card views (Helix · Prism · Archive · Blueprint · Globes · Popbook · Rack).

Since 2026-11-28 these live in 动态卡片 2.0 (cards-2/index.html loads the files of this folder directly and
cards-2/v2-cards3.js puts them on its mode deck) — the user wanted them there, not in the board's Views fan or in
Card FX's cycle. So they are no longer injected into the Minest pages: this script only takes out a copy that an
older run of it put in (the <style id="mn-helix-cards-css"> / <script id="mn-helix-cards-js"> block).

    python3 tools/helix-cards/patch.py           # remove the old block from the pages that still have it
    python3 tools/helix-cards/patch.py --check   # exit 1 if a page still has it
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILES = [
    "iphone.html", "index.html", "ipad.html", "iPhoneDuo.html", "iPhone53.8241.html",
    "ios/Minest/Minest/iphone.html", "ios/Minest/Minest/index.html", "ios/Minest/Minest/ipad.html",
    "ios/Minest/Minest/iPhoneDuo.html", "ios/Minest/Minest/iphone18.0.html", "ios/MinestProject/MyApp/iphone.html",
]
OLD_BLOCK = re.compile(r'<style id="mn-helix-cards-css">[\s\S]*?</style>\s*<script id="mn-helix-cards-js">[\s\S]*?</script>\s*')
OLD_HOOK = re.compile(r"    if\(window\.Minest(Helix|Prism|Archive|Blueprint|Globes|Popbook|Eurorack)Cards&&Minest\1Cards\.isOpen\(\)\)\{Minest\1Cards\.close\(\);return true;\}\n")


def main():
    check = '--check' in sys.argv
    left = []
    for name in FILES:
        p = ROOT / name
        if not p.exists():
            continue
        s = p.read_text(encoding='utf-8')
        t = OLD_HOOK.sub('', OLD_BLOCK.sub('', s))
        if t == s:
            continue
        if check:
            left.append(name)
            continue
        p.write_text(t, encoding='utf-8')
        print('helix-cards: removed the old block from ' + name)
    if left:
        print('helix-cards: still injected in ' + ', '.join(left))
        sys.exit(1)


if __name__ == '__main__':
    main()
