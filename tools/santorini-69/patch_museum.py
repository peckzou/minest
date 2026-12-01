#!/usr/bin/env python3
"""卡片博物馆 (Card Museum) 1.0 + machines 4.1 (sound and feel) + exhibition engine 70.1 into the pages (2026-11-29).

    python3 tools/santorini-69/patch_museum.py                 # index.html (the desktop line: it has the 11 machines)
    python3 tools/santorini-69/patch_museum.py iphone.html …   # other pages, by name
    python3 tools/santorini-69/patch_museum.py --check [pages] # only say what each page holds

For each page: the inline copies of ui/world-displays.js (<script id="minest-voxel-displays">) and
ui/world-machines.js (<script id="minest-machines">) are replaced by the files, and ui/world-museum.js goes in as
<script id="minest-museum"> right after the machines (replaced when already there). Safe to run again.
The phone, iPad and Duo pages still hold machines 2.0 (four machines); naming one of them here brings it to 4.1 too.
"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PARTS = [('minest-voxel-displays', 'ui/world-displays.js'), ('minest-machines', 'ui/world-machines.js')]
MUSEUM = ('minest-museum', 'ui/world-museum.js')


def block(s, sid):
    m = re.search(r'<script id="%s">\n?' % re.escape(sid), s)
    if not m:
        return None
    end = s.index('</script>', m.end())
    return m.start(), m.end(), end


def version(body):
    m = re.search(r"var VERSION = '([0-9.]+)'", body)
    return m.group(1) if m else '?'


def main(argv):
    check = '--check' in argv
    pages = [a for a in argv if not a.startswith('--')] or ['index.html']
    for name in pages:
        p = ROOT / name
        s = p.read_text(encoding='utf-8')
        log = []
        for sid, src in PARTS:
            b = block(s, sid)
            if not b:
                log.append('%s: not in this page' % sid); continue
            body = (ROOT / src).read_text(encoding='utf-8')
            assert '</script>' not in body, src
            old = s[b[1]:b[2]]
            if old.strip() == body.strip():
                log.append('%s %s ✓' % (sid, version(body))); continue
            log.append('%s %s → %s' % (sid, version(old), version(body)))
            if not check:
                s = s[:b[1]] + body.rstrip('\n') + '\n' + s[b[2]:]
        body = (ROOT / MUSEUM[1]).read_text(encoding='utf-8')
        assert '</script>' not in body
        b = block(s, MUSEUM[0])
        if b:
            same = s[b[1]:b[2]].strip() == body.strip()
            log.append('museum ' + ('✓' if same else 'updated'))
            if not same and not check:
                s = s[:b[1]] + body.rstrip('\n') + '\n' + s[b[2]:]
        else:
            m = block(s, 'minest-machines')
            if not m:
                log.append('museum: no machines in this page, left out')
            else:
                log.append('museum added')
                if not check:
                    at = m[2] + len('</script>')
                    s = s[:at] + '\n<script id="%s">\n' % MUSEUM[0] + body.rstrip('\n') + '\n</script>' + s[at:]
        if not check:
            p.write_text(s, encoding='utf-8')
        print(name, '·', ' · '.join(log))


if __name__ == '__main__':
    main(sys.argv[1:])
