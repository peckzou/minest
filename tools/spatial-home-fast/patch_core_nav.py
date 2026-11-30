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


def main():
    source = (ROOT / 'spatial-home/js/core-nav.js').read_text()
    block = START + source + '</script>\n'
    check = '--check' in sys.argv
    stale = []
    for page in PAGES:
        path = ROOT / page
        text = path.read_text()
        if block in text:
            continue
        if check:
            stale.append(page)
            continue
        if START in text:
            text = re.sub(re.escape(START) + r'.*?</script>\n', lambda _: block, text, flags=re.S)
        else:
            at = text.rindex('</body>')
            text = text[:at] + block + text[at:]
        path.write_text(text)
    if stale:
        raise SystemExit('core-nav: stale bundle: ' + ', '.join(stale))
    print('core-nav: ' + ('checked' if check else 'updated') + ' six app bundles')


if __name__ == '__main__':
    main()
