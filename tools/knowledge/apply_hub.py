#!/usr/bin/env python3
"""Minest · the Knowledge page (tools/knowledge/hub.js) in every page that has one. It is replaced as a whole, so
活知识 Living Knowledge keeps its entry: the source had stayed at the version before it, and the Duo page with it.

    python3 tools/knowledge/apply_hub.py           # bring the pages up to date
    python3 tools/knowledge/apply_hub.py --check   # exit 1 if a page carries another version
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
APP = 'ios/Minest/Minest/'
PAGES = ['iphone.html', 'index.html', 'ipad.html', 'iPhoneDuo.html', APP + 'iphone.html', APP + 'iphone18.0.html', APP + 'ipad.html',
         APP + 'index.html', APP + 'iPhoneDuo.html']
HUB = re.compile(r"\(function \(\) \{\n  if \(window\.MinestKnowledgeHub\) return;.*?\n  window\.MinestKnowledgeHub = \{[^\n]*\n\}\)\(\);", re.S)


def main():
    want = HUB.search((HERE / 'hub.js').read_text(encoding='utf-8')).group(0)
    assert '</script' not in want
    bad = []
    for rel in PAGES:
        p = ROOT / rel
        s = p.read_text(encoding='utf-8') if p.exists() else ''
        found = HUB.findall(s)
        if not found:
            continue
        if len(found) != 1:
            raise SystemExit('hub: %d copies in %s' % (len(found), rel))
        if found[0] == want:
            continue
        bad.append(rel)
        if '--check' not in sys.argv:
            p.write_text(s.replace(found[0], want), encoding='utf-8')
            print('hub: patched ' + rel)
    if bad and '--check' in sys.argv:
        raise SystemExit('hub: out of date in ' + ', '.join(bad))
    print('hub: all pages up to date')


main()
