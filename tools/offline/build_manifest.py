#!/usr/bin/env python3
"""Minest offline · Phase 2: the manifest of what the app needs offline (2026-11-29, DOCS/offline-v1.md).

Follows every reference from the app's pages (as tools/offline/audit.py does, but recording the URL path the page asks
for, which is what the app's offline store is keyed by) and writes offline-manifest.json at the repository root:
every file with its size, sorted into packs. The app's "离线内容" sheet (tools/offline/offline-ui.js) downloads packs
from it, and the build copies the "core" pack into the app (ios/Minest/copy_offline_core.sh).

    python3 tools/offline/build_manifest.py            # writes offline-manifest.json
    python3 tools/offline/build_manifest.py --check    # exit 1 if offline-manifest.json is out of date

Not followed: other whole versions of the app the version switcher links to (they are pages to open online, not part of
this one), the iOS project's own copies, and api/ (always the network).
"""
import hashlib
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'offline-manifest.json'
CORE_LIST = ROOT / 'ios/Minest/offline-core.txt'     # url path <TAB> repository file, for ios/Minest/copy_offline_core.sh
STARTS = ['ios/Minest/Minest/iphone18.0.html', 'ios/Minest/Minest/ipad.html']
HOST = 'https://minest-app.vercel.app/'
TEXT = {'.html', '.htm', '.js', '.mjs', '.css', '.json', '.svg'}
EXT = ['html', 'htm', 'js', 'mjs', 'css', 'json', 'svg', 'txt', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'glb', 'gltf',
       'bin', 'ktx2', 'hdr', 'mp3', 'wav', 'ogg', 'm4a', 'mp4', 'webm', 'wasm', 'woff', 'woff2', 'ttf', 'otf', 'usdz',
       'csv', 'pdf', 'ico']
QUOTED = re.compile(r'''["'`(]((?:https://minest-app\.vercel\.app/|\.{0,2}/)?[A-Za-z0-9_][A-Za-z0-9_./@%%+-]*\.(?:%s))(?:[?#][^"'`)\s]*)?["'`)]'''
                    % '|'.join(EXT), re.I)
# whole app versions: linked from the version switcher, opened online — never followed
APP_VERSION = re.compile(r'^(iphone|iPhone|iPad|ipad|index|desktop-v|mobile-v|iPad-v|web\d|wallet|headsup|gestures|awards|badge5|badge-studio)[^/]*\.html$')
SKIP_TOP = {'ios', 'api', 'node_modules', '.git', 'tests', 'DOCS', 'macos', 'src'}

# packs, by the first folder of the URL path (anything not listed is core)
PACKS = {
    'philosophers': {'title': '哲学家岛', 'tops': ['philosophers-island']},
    'worlds': {'title': '世界与岛屿', 'tops': ['rv-world', 'scenic', 'scenic-environments', 'hallstatt',
               'giethoorn', 'lauterbrunnen', 'neuschwanstein', 'bibury', 'downton', 'admont', 'trinity', 'cathedrals-island',
               'theme-park-island', 'alpine-world', 'venice-world', 'great-barrier-reef', 'pocket-city', 'hobbiton.html',
               'venice.html', 'staubbach.html', 'alpine.html', 'times-square', 'voxel-factory']},
    'models': {'title': '3D 室内与模型', 'tops': ['interiors-glb', 'my-world-interiors', 'models', 'public/models', 'wasm', 'public/wasm', 'avatar_web_rigged_v23.glb']},
    'charts': {'title': '知识图（大图）', 'tops': ['public/anchor-charts/full']},
}
CORE_TITLE = '核心（打包在 App 里）'


def pack_of(url_path):
    for name, p in PACKS.items():
        for t in p['tops']:
            if url_path == t or url_path.startswith(t + '/'):
                return name
    return 'core'


def candidates(ref, base_dir):
    """the URL path a reference asks for, and the repository file that answers it"""
    if ref.startswith(HOST):
        rel = ref[len(HOST):]
        yield rel
        return
    if ref.startswith('/'):
        yield ref.lstrip('/')
        return
    d = base_dir
    while True:                                   # relative to the file, then to each folder above it
        yield os.path.normpath(os.path.relpath(d / ref, ROOT))
        if d == ROOT:
            break
        d = d.parent


def file_for(url_path):
    if url_path.startswith('..') or url_path.startswith('api/'):
        return None
    f = ROOT / url_path
    # only what the site serves at that path: it does NOT serve public/ at the root (no framework) — a /models/x.glb
    # that only exists as public/models/x.glb is a 404 there, and listing it left 3D 室内与模型 never finishing
    return f if f.is_file() else None


def crawl():
    files = {}                                    # url path -> file
    # the app serves its bundled pages at the site root (minest://app/iphone18.0.html): resolve from there
    queue = [(os.path.basename(s), ROOT / s) for s in STARTS if (ROOT / s).is_file()]
    seen_files = set()
    while queue:
        url_path, f = queue.pop()
        if url_path in files:
            continue
        files[url_path] = f
        if f in seen_files or f.suffix.lower() not in TEXT or f.stat().st_size > 40_000_000:
            continue
        seen_files.add(f)
        s = f.read_text(encoding='utf-8', errors='ignore')
        for m in QUOTED.finditer(s):
            for cand in candidates(m.group(1), (ROOT / url_path).parent):   # relative to where the page is served
                if cand.startswith('..'):
                    continue
                first = cand.split('/')[0]
                if first in SKIP_TOP or ('/' not in cand and APP_VERSION.match(cand)):
                    break
                got = file_for(cand)
                if got:
                    if cand not in files:
                        queue.append((cand, got))
                    break
    return files


def build():
    files = crawl()
    packs = {'core': {'title': CORE_TITLE, 'files': []}}
    for name, p in PACKS.items():
        packs[name] = {'title': p['title'], 'files': []}
    core = []
    for url_path, f in sorted(files.items()):
        if url_path.startswith('ios/') or url_path in {os.path.basename(x) for x in STARTS}:
            continue                              # the app's own pages are in the app already
        pk = pack_of(url_path)
        packs[pk]['files'].append([url_path, f.stat().st_size])
        if pk == 'core':
            core.append('%s\t%s' % (url_path, os.path.relpath(f, ROOT)))
    core.append('offline-manifest.json\toffline-manifest.json')   # the 离线内容 sheet reads it with no network
    for p in packs.values():
        p['bytes'] = sum(s for _, s in p['files'])
    digest = hashlib.sha256(json.dumps(packs, sort_keys=True).encode()).hexdigest()[:12]
    return {'version': digest, 'note': 'tools/offline/build_manifest.py — do not edit by hand', 'packs': packs}, '\n'.join(core) + '\n'


def main():
    m, core_list = build()
    text = json.dumps(m, ensure_ascii=False, separators=(',', ':')) + '\n'
    if '--check' in sys.argv:
        ok = OUT.exists() and OUT.read_text(encoding='utf-8') == text and CORE_LIST.exists() and CORE_LIST.read_text(encoding='utf-8') == core_list
        print('offline-manifest.json is %s' % ('up to date' if ok else 'OUT OF DATE'))
        sys.exit(0 if ok else 1)
    OUT.write_text(text, encoding='utf-8')
    CORE_LIST.write_text(core_list, encoding='utf-8')
    total = 0
    for name, p in m['packs'].items():
        total += p['bytes']
        print('%-8s %-18s %5d files %8.1f MB' % (name, p['title'], len(p['files']), p['bytes'] / 1e6))
    print('total %.1f MB · manifest %s (%d KB)' % (total / 1e6, m['version'], len(text) // 1024))


if __name__ == '__main__':
    main()
