#!/usr/bin/env python3
"""Minest · the shared look for the philosophy models (philosophy/models/theme/minest-theme.css + .js).

    python3 tools/phil-theme/apply.py           # add or refresh the theme in Boost's Canvas model pages
    python3 tools/phil-theme/apply.py --remove  # take it out again (the pages go back to exactly what was delivered)

Only Boost's single-file Canvas models get it (the pages with the original-text panel, id="side"); the
Philosopher's Lab pages (lab.min.js / lab.min.css) and the catalogue have their own design and are left alone.
Only two marked blocks are added — <!-- mn-theme:start --> … <!-- mn-theme:end --> before </head> (the stylesheet)
and before </body> (the script). Nothing else in Boost's pages changes, so a new delivery can be copied over and
this run again."""
import glob, hashlib, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); DIR = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'philosophy', 'models')
V = hashlib.sha1(b''.join(open(os.path.join(DIR, 'theme', f), 'rb').read() for f in ('minest-theme.css', 'minest-theme.js'))).hexdigest()[:10]   # cache-buster: changes only when the theme does
HEAD = '<!-- mn-theme:start --><link rel="stylesheet" href="theme/minest-theme.css?v=%s"><!-- mn-theme:end -->' % V
BODY = '<!-- mn-theme:start --><script src="theme/minest-theme.js?v=%s"></script><!-- mn-theme:end -->' % V
BLOCK = re.compile(r'<!-- mn-theme:start -->.*?<!-- mn-theme:end -->\n?', re.S)

def main():
    remove = '--remove' in sys.argv; n = 0
    for p in sorted(glob.glob(os.path.join(DIR, '*.html'))):
        s = open(p, encoding='utf-8').read(); t = BLOCK.sub('', s)
        if 'id="side"' not in t: continue
        if not remove:
            assert t.count('</head>') == 1 and t.count('</body>') == 1, p
            t = t.replace('</head>', HEAD + '\n</head>', 1).replace('</body>', BODY + '\n</body>', 1)
        if t != s: open(p, 'w', encoding='utf-8').write(t); n += 1
    print('phil-theme:', 'removed from' if remove else 'applied to', n, 'pages')

if __name__ == '__main__':
    main()
