#!/usr/bin/env python3
"""Inline the core navigation in the web and current native app pages."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
NATIVE = 'ios/Minest/Minest/'
PAGES = ('index.html', 'iphone.html', 'ipad.html',
         NATIVE + 'iphone.html', NATIVE + 'iphone18.0.html', NATIVE + 'ipad.html')
START = '<script id="mn-core-nav-js">\n'
HANDOFF = (
    (r'  function onLib\(e\) \{\n', r'  function leaveForDiscover\(run\) \{.*?\n  function onLib\(e\) \{\n'),
    (r"    if \(t\.closest\('\[data-dexplore\]'\)\) \{[^\n]+\n", r"    if \(t\.closest\('\[data-dexplore\]'\)\) \{\n.*?\n    \}\n"),
    (r"      if \(item\.kind === 'discover'\) \{ closeLib\(\);[^\n]+\n", r"      if \(item\.kind === 'discover'\) \{ leaveForDiscover[^\n]+\n"),
    (r"    el\.addEventListener\('click', function \(e\) \{ var b = e\.target\.closest\('\[data-insdv\]'\);[^\n]+\n",
     r"    el\.addEventListener\('click', function \(e\) \{ var b = e\.target\.closest\('\[data-insdv\]'\);[^\n]+\n"),
)


def main():
    source = (ROOT / 'spatial-home/js/core-nav.js').read_text()
    discovery = (ROOT / 'tools/discovery/discovery.js').read_text()
    block = START + source + '</script>\n'
    check = '--check' in sys.argv
    stale = []
    for page in PAGES:
        path = ROOT / page
        text = path.read_text()
        updated = text
        if block not in text:
            if START in text:
                updated = re.sub(re.escape(START) + r'.*?</script>\n', lambda _: block, updated, flags=re.S)
            else:
                at = text.rindex('</body>')
                updated = text[:at] + block + text[at:]
        for old, current in HANDOFF:
            snippet = re.search(current, discovery, re.S).group()
            if snippet in updated:
                continue
            updated, count = re.subn(current, lambda _: snippet, updated, flags=re.S)
            if not count:
                updated, count = re.subn(old, lambda _: snippet, updated)
            if count != 1:
                raise SystemExit(f'{page}: expected one Journal–Discover handoff match, found {count}')
        if updated != text:
            if check:
                stale.append(page)
            else:
                path.write_text(updated)
    if stale:
        raise SystemExit('core-nav: stale bundle: ' + ', '.join(stale))
    print('core-nav: ' + ('checked' if check else 'updated') + ' six app bundles')


if __name__ == '__main__':
    main()
