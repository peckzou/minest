#!/usr/bin/env python3
"""Minest · Light FX / Card FX open a strip of effects (2026-11-29, the user: "card fx和light fx的弹出和选择方式很不好").

Both Dock buttons used to step to the next effect on each tap: nine effects, none of them visible before it was on,
and the way back to off went through all of them. Now a tap opens a row of round effect icons that springs out of the
button (tools/fx-strip/strip.js, strip.css); picking one turns it on at once, with the board visible behind it.
The Dock buttons themselves are unchanged (look, place, label, colours); only what their tap does changes, and the
Dock's copies and the Looks fan reach them as before.

    python3 tools/fx-strip/apply.py           # patch the pages (a page that has it is brought up to date)
    python3 tools/fx-strip/apply.py --check   # exit 1 if a page lacks it or carries an older strip
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
# the app runs its own copies (the iPhone and the Duo: iphone18.0.html), so they carry the strip as well
PAGES = ['iphone.html', 'index.html', 'ipad.html', 'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/Minest/Minest/ipad.html']

# 1 · the Dock's Light FX: the strip first; without it (no FBFX yet) the old step
L_OLD = ("              onClick: function() {\n"
         "                if (!window.FBFX) return;\n"
         "                var M = ['none', 'lasers',")
L_NEW = ("              onClick: function(e) {\n"
         "                if (window.MinestFxStrip && window.MinestFxStrip.toggle('light', e && e.currentTarget)) return;   // tools/fx-strip\n"
         "                if (!window.FBFX) return;\n"
         "                var M = ['none', 'lasers',")
# 2 · the Dock's Card FX: the same
C_OLD = ("              onClick: function() {\n"
         "                var isCoverflow = !!document.querySelector('.perspective-stage');\n")
C_NEW = ("              onClick: function(e) {\n"
         "                if (window.MinestFxStrip && window.MinestFxStrip.toggle('card', e && e.currentTarget)) return;   // tools/fx-strip\n"
         "                var isCoverflow = !!document.querySelector('.perspective-stage');\n")
# 3 · the board's Card FX can be set to a mode, not only stepped; the step goes through the same code
B_OLD = ("  var cycleBoardCardMode = function() {\n"
         "    var CYCLE = ['none', 'liq', 'smash', 'ink', 'ripple', 'holo', 'float', 'wave', 'list-wallet'];\n"
         "    var next = CYCLE[(CYCLE.indexOf(boardCardMode) + 1) % CYCLE.length];\n")
B_V1 = ("  // FX strip (tools/fx-strip/apply.py): Card FX is set straight to a mode; the one-tap step goes through the same code\n"
        "  window.__setBoardCardMode = function(m) { setCardModeTo(m); };\n"
        "  window.__getBoardCardMode = function() { return boardCardMode; };\n"
        "  var cycleBoardCardMode = function() {\n"
        "    var CYCLE = ['none', 'liq', 'smash', 'ink', 'ripple', 'holo', 'float', 'wave', 'list-wallet'];\n"
        "    setCardModeTo(CYCLE[(CYCLE.indexOf(boardCardMode) + 1) % CYCLE.length]);\n"
        "  };\n"
        "  var setCardModeTo = function(next) {\n"
        "    if (next === boardCardMode) return;\n")
# the setter is marked as this board's, so another board view going away does not take it (unmount below);
# Card FX no longer offers List Wallet (2026-11-29, the user: "card fx去掉 wallet") — the CYCLE line stays as fx-71 wrote it
B_V2 = ("  // FX strip (tools/fx-strip/apply.py): Card FX is set straight to a mode; the one-tap step goes through the same code\n"
        "  var fxsOwn = (0, _.useRef)({}).current;\n"
        "  window.__setBoardCardMode = function(m) { setCardModeTo(m); };\n"
        "  window.__setBoardCardMode.own = fxsOwn;\n"
        "  window.__getBoardCardMode = function() { return boardCardMode; };\n"
        "  var cycleBoardCardMode = function() {\n"
        "    var CYCLE = ['none', 'liq', 'smash', 'ink', 'ripple', 'holo', 'float', 'wave', 'list-wallet'];\n"
        "    CYCLE = CYCLE.filter(function(m) { return m !== 'list-wallet'; });   // Card FX no longer has List Wallet\n"
        "    setCardModeTo(CYCLE[(CYCLE.indexOf(boardCardMode) + 1) % CYCLE.length]);\n"
        "  };\n"
        "  var setCardModeTo = function(next) {\n"
        "    if (next === boardCardMode) return;\n")
# fx-71 keeps its two lines (CYCLE and next) as it wrote them; the step skips List Wallet after them
B_NEW = ("  // FX strip (tools/fx-strip/apply.py): Card FX is set straight to a mode; the one-tap step goes through the same code\n"
         "  var fxsOwn = (0, _.useRef)({}).current;\n"
         "  window.__setBoardCardMode = function(m) { setCardModeTo(m); };\n"
         "  window.__setBoardCardMode.own = fxsOwn;\n"
         "  window.__getBoardCardMode = function() { return boardCardMode; };\n"
         "  var cycleBoardCardMode = function() {\n"
         "    var CYCLE = ['none', 'liq', 'smash', 'ink', 'ripple', 'holo', 'float', 'wave', 'list-wallet'];\n"
         "    var next = CYCLE[(CYCLE.indexOf(boardCardMode) + 1) % CYCLE.length];\n"
         "    if (next === 'list-wallet') next = 'none';   // Card FX no longer has List Wallet\n"
         "    setCardModeTo(next);\n"
         "  };\n"
         "  var setCardModeTo = function(next) {\n"
         "    if (next === boardCardMode) return;\n")
U_OLD = "    return function() { GlassLiquid.setBoardActive(false); CardGlassShatter.setBoardActive(false); };\n"
U_V1 = "    return function() { GlassLiquid.setBoardActive(false); CardGlassShatter.setBoardActive(false); window.__setBoardCardMode = null; window.__getBoardCardMode = null; };\n"
U_NEW = ("    return function() { GlassLiquid.setBoardActive(false); CardGlassShatter.setBoardActive(false);"
         " if (window.__setBoardCardMode && window.__setBoardCardMode.own === fxsOwn) { window.__setBoardCardMode = null; window.__getBoardCardMode = null; } };\n")
# 4 · 40.9 turns the effects off when another button is tapped: the strip's own icons are not "another button", nor is
#     the way to the strip on the iPhone (the Looks icon, its Light FX / Card FX, their copies in the Dock) — tapping
#     Looks used to switch the effect off before the strip (or the old step) could show it
R_OLD = ", .fb-composer, .card-gap-active-composer')) return;\n"
R_NEW = (", .fb-composer, .card-gap-active-composer, .mn-fxs, .mn-looks-btn, .mn-looks-fan .miv-fan-item[title^=\"Light FX\"], "
         ".mn-looks-fan .miv-fan-item[title^=\"Card FX\"], .mn-bapp[aria-label^=\"Light FX\"], .mn-bapp[aria-label^=\"Card FX\"]')) return;\n")
# the first versions put these at the front of the list, where fx-71 finds the line: taken back out there
R_FRONT = ("'.mn-fxs, .mn-looks-btn, .mn-looks-fan .miv-fan-item[title^=\"Light FX\"], .mn-looks-fan .miv-fan-item[title^=\"Card FX\"], "
           ".mn-bapp[aria-label^=\"Light FX\"], .mn-bapp[aria-label^=\"Card FX\"], .dock-fx-tab, ")

# 5 · fx-71's Light FX popover takes every Light FX tap first (capture): the Dock's button and its copies in the Dock
#     (which the Looks fan taps) open the strip; the other Light FX buttons (top bar, floating, game) keep the popover
P_OLD = ("    var btn = findLightFxTrigger(e.target);\n"
         "    if (!btn) return;\n")
P_NEW = ("    var btn = findLightFxTrigger(e.target);\n"
         "    if (!btn) return;\n"
         "    if (window.MinestFxStrip && btn.matches('.ios-tab-item.dock-fx-tab, .mn-bapp') && window.MinestFxStrip.toggle('light', btn)) { e.preventDefault(); e.stopImmediatePropagation(); return; }   // tools/fx-strip\n")

# an earlier version of an edit, brought up to date where a page still has it
PREV = {'board Card FX setter': [B_V1, B_V2], 'board unmount': [U_V1]}

EDITS = [('Light FX tap', L_OLD, L_NEW), ('Card FX tap', C_OLD, C_NEW), ('board Card FX setter', B_OLD, B_NEW),
         ('board unmount', U_OLD, U_NEW), ('40.9 reset', R_OLD, R_NEW), ('fx-71 popover', P_OLD, P_NEW)]
BLOCK = re.compile(r'<style id="mn-fx-strip-css">.*?</style>\n<script id="mn-fx-strip">.*?</script>\n', re.S)


def block():
    css = (HERE / 'strip.css').read_text(encoding='utf-8').strip()
    js = (HERE / 'strip.js').read_text(encoding='utf-8').strip()
    assert '</script' not in js and '</style' not in css
    return '<style id="mn-fx-strip-css">\n' + css + '\n</style>\n<script id="mn-fx-strip">\n' + js + '\n</script>\n'


def main():
    check = '--check' in sys.argv
    bad = []
    want = block()
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            continue
        s = t = p.read_text(encoding='utf-8')
        t = t.replace(R_FRONT, "'.dock-fx-tab, ").replace("'.mn-fxs, .dock-fx-tab, ", "'.dock-fx-tab, ")
        for name, old, new in EDITS:
            if t.count(new) == 1:
                continue
            prev = [v for v in PREV.get(name, []) if t.count(v) == 1]
            if prev:
                t = t.replace(prev[0], new)
                continue
            if t.count(old) != 1:
                raise SystemExit('fx-strip: %s matches %d times in %s (expected 1)' % (name, t.count(old), rel))
            t = t.replace(old, new)
        found = BLOCK.findall(t)
        if len(found) > 1:
            raise SystemExit('fx-strip: %s carries the strip %d times' % (rel, len(found)))
        if found:
            t = t.replace(found[0], want) if found[0] != want else t
        else:
            if t.count('</body>') != 1:
                raise SystemExit('fx-strip: </body> matches %d times in %s' % (t.count('</body>'), rel))
            t = t.replace('</body>', want + '</body>')
        if t == s:
            print('fx-strip: %s is up to date' % rel)
            continue
        if check:
            bad.append(rel)
            continue
        p.write_text(t, encoding='utf-8')
        print('fx-strip: patched %s' % rel)
    if bad:
        print('fx-strip: out of date in ' + ', '.join(bad))
        sys.exit(1)


if __name__ == '__main__':
    main()
