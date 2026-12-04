"""App Store polish for the app pages (2026-12-03). Small, exact fixes to what a new person sees first.
Safe to re-run: each fix is skipped where it is already in place.
    python3 tools/appstore/patch_store_polish.py
1. My World's title: with no name set in Settings -> Profile it read "Peck's World" (the developer's name) for everyone.
   It now reads "My World" until the person sets their own name.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILES = ['iphone.html', 'ipad.html', 'index.html', 'iPhoneDuo.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/Minest/Minest/ipad.html',
         'ios/Minest/Minest/index.html', 'ios/Minest/Minest/iPhoneDuo.html', 'ios/MinestProject/MyApp/iphone.html']
FIXES = [
    ("function profile() { return (KN() && KN().get('uv:profile')) || { name: 'Peck' }; }",
     "function profile() { return (KN() && KN().get('uv:profile')) || { name: '' }; }"),
]

for name in FILES:
    path = ROOT / name
    if not path.exists():
        continue
    text = path.read_text(encoding='utf-8')
    done = []
    for old, new in FIXES:
        if old in text:
            text = text.replace(old, new); done.append(old[:40])
        elif new not in text:
            raise SystemExit(f'{name}: neither the old nor the new text of a fix is here: {old[:60]}')
    if done:
        path.write_text(text, encoding='utf-8')
    print(f'{name}: {len(done)} fixed')
