#!/usr/bin/env python3
"""Minest · Card FX leaves List Wallet behind it (2026-11-28, the user: "card fx 按钮点了也不行").

The board's Card FX key cycles none → liq → smash → ink → ripple → holo → float → wave → List Wallet → none.
List Wallet opens a full-screen overlay, and the next tap moved the mode on without closing it: the overlay
stayed over the board, so every later tap changed an effect nobody could see. Leaving List Wallet now closes its
session first — by its own way out, the board-name key (.list-wallet-exit): its close is local to
window.openListWallet, and the window.__closeListWalletSession the page calls elsewhere is defined nowhere.

    python3 tools/card-fx/apply.py           # patch the live pages (a page that has it is skipped)
    python3 tools/card-fx/apply.py --check   # exit 1 if a page still lacks it
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ['iphone.html', 'index.html', 'ipad.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/Minest/Minest/index.html', 'ios/Minest/Minest/ipad.html']
ANCHOR = "    if (boardCardMode === 'ink' && next !== 'ink' && onUpdateBoard) {\n"
FIX = ("    // Card FX leaving List Wallet closes it (tools/card-fx/apply.py): it stayed over the board\n"
       "    if (boardCardMode === 'list-wallet' && next !== 'list-wallet') { var lwx = document.querySelector('.apple-wallet-overlay.list-wallet .list-wallet-exit'); if (lwx) lwx.click(); }\n")
# the first version called window.__closeListWalletSession, which nothing defines: replaced where a page has it
OLD = ("    // Card FX leaving List Wallet closes it (tools/card-fx/apply.py): it stayed over the board\n"
       "    if (boardCardMode === 'list-wallet' && next !== 'list-wallet' && window.__closeListWalletSession) { try { window.__closeListWalletSession(true); } catch (e) {} }\n")


def main():
    check = '--check' in sys.argv
    missing = []
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            continue
        s = p.read_text(encoding='utf-8')
        if OLD in s and not check:
            s = s.replace(OLD, '')
        if FIX in s:
            print('card-fx: %s has it' % rel)
            continue
        if s.count(ANCHOR) != 1:
            raise SystemExit('card-fx: the Card FX cycle matches %d times in %s (expected 1)' % (s.count(ANCHOR), rel))
        if check:
            missing.append(rel)
            continue
        p.write_text(s.replace(ANCHOR, FIX + ANCHOR), encoding='utf-8')
        print('card-fx: patched %s' % rel)
    if missing:
        print('card-fx: missing in ' + ', '.join(missing))
        sys.exit(1)


if __name__ == '__main__':
    main()
