#!/usr/bin/env python3
"""Sync brand metadata to the three web shells."""
from pathlib import Path
import argparse
import json
import re

ROOT = Path(__file__).resolve().parents[2]
WEB_SHELLS = {'index.html': 'desktop', 'iphone.html': 'iphone', 'ipad.html': 'ipad'}
IDENTITY_PATH = '/assets/identity/'


def brand_colors():
    css = (ROOT / 'tools/design-baseline/tokens.css').read_text()
    glass = css.split('#mn-core-nav,\n.duo-desk[data-core-panel] {', 1)[1].split('}', 1)[0]
    return {
        'theme_color': re.search(r'--mn-material-surface:\s*(#[0-9a-f]{6});', glass)[1],
        'background_color': re.search(r'--mn-focus-edge:\s*(#[0-9a-f]{6});', css)[1],
    }


def web_metadata(theme_color, manifest_name):
    return (
        '    <meta name="apple-mobile-web-app-title" content="Minest" />\n'
        f'    <meta name="theme-color" content="{theme_color}" />\n'
        f'    <link rel="icon" type="image/png" sizes="192x192" href="{IDENTITY_PATH}icon-192.png" />\n'
        f'    <link rel="icon" type="image/svg+xml" sizes="any" href="{IDENTITY_PATH}minest.svg" />\n'
        f'    <link rel="apple-touch-icon" sizes="180x180" href="{IDENTITY_PATH}apple-touch-icon.png" />\n'
        f'    <link rel="manifest" href="{IDENTITY_PATH}{manifest_name}" />\n'
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    colors = brand_colors()
    manifest = {
        'name': 'Minest',
        'short_name': 'Minest',
        'scope': '/',
        'display': 'standalone',
        **colors,
        'icons': [
            {'src': f'icon-{size}.png', 'sizes': f'{size}x{size}', 'type': 'image/png'}
            for size in (192, 512)
        ],
    }
    updated = {}
    pattern = (
        r'^    <meta name="apple-mobile-web-app-title" [^\n]+\n'
        r'    <meta name="theme-color" [^\n]+\n'
        r'(?:    <link rel="(?:icon|apple-touch-icon|manifest)" [^\n]+\n)*'
    )
    for name, device in WEB_SHELLS.items():
        manifest_name = f'manifest-{device}.webmanifest'
        entry = {**manifest, 'start_url': f'/{name}'}
        updated[IDENTITY_PATH.lstrip('/') + manifest_name] = json.dumps(entry, indent=2) + '\n'
        source = (ROOT / name).read_bytes().decode('utf-8')
        updated[name], count = re.subn(pattern, web_metadata(colors['theme_color'], manifest_name), source, flags=re.M)
        if count != 1:
            raise SystemExit(f'{name}: expected one identity metadata block, found {count}')
    stale = []
    for name, content in updated.items():
        path = ROOT / name
        data = content.encode('utf-8')
        if path.exists() and path.read_bytes() == data:
            continue
        if check:
            stale.append(name)
        else:
            path.write_bytes(data)
    if stale:
        raise SystemExit('web identity: stale: ' + ', '.join(stale))
    print('web identity: ' + ('checked' if check else 'updated') + ' three shells and manifests')


if __name__ == '__main__':
    main()
