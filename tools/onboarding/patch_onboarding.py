#!/usr/bin/env python3
"""Inline the onboarding module in the current web and native app pages."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
NATIVE = 'ios/Minest/Minest/'
PAGES = ('index.html', 'iphone.html', 'ipad.html',
         NATIVE + 'iphone.html', NATIVE + 'iphone18.0.html', NATIVE + 'ipad.html')
START = '<script id="mn-onboarding-js">\n'
END = '</script>\n'
ANCHOR = '<style id="minest-sync-management-css">'


def main():
    block = START + Path(__file__).with_name('onboarding.js').read_text() + END
    check = '--check' in sys.argv
    stale = []
    for page in PAGES:
        path = ROOT / page
        text = path.read_text()
        if text.count(ANCHOR) != 1 or text.count(START) > 1:
            raise SystemExit(f'{page}: unexpected onboarding patch anchors')
        if START in text:
            begin = text.index(START)
            end = text.index(END, begin) + len(END)
            text_without = text[:begin] + text[end:]
        else:
            text_without = text
        updated = text_without.replace(ANCHOR, block + ANCHOR, 1)
        if updated != text:
            if check:
                stale.append(page)
            else:
                path.write_text(updated)
    if stale:
        raise SystemExit('onboarding: stale bundle: ' + ', '.join(stale))
    print('onboarding: ' + ('checked' if check else 'updated') + ' six app bundles')


if __name__ == '__main__':
    main()
