#!/usr/bin/env python3
"""Minest · the live stage for frameworks and world templates, in every page that carries My World.

Three things are brought up to date in each page:
  fxstage.js     put in whole, just before the Golden Framework Library (replaced whole if it is already there)
  fxmodels.js    the same, between the stage and the library: the picture each framework has of its own
  frameworks.js  replaced whole (the pages carry it exactly as the source has it)
  myworld.js     NOT replaced: the pages carry a later My World than tools/knowledge/myworld.js (other patch scripts
                 have added to it), so only the stage's own lines are put in, each at a line that must be there.

    python3 tools/knowledge/apply_fx.py           # bring the pages up to date
    python3 tools/knowledge/apply_fx.py --check   # exit 1 if a page is behind
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
APP = 'ios/Minest/Minest/'
PAGES = ['iphone.html', 'index.html', 'ipad.html', 'iPhoneDuo.html', APP + 'iphone.html', APP + 'iphone18.0.html', APP + 'ipad.html',
         APP + 'index.html', APP + 'iPhoneDuo.html']
FX = re.compile(r"/\* Minest · the live stage for frameworks and world templates \(window\.MinestFxStage.*?\n  return \{ mount: mount, types:[^\n]*\n\}\);", re.S)
FM = re.compile(r"/\* Minest · a picture of its own for each framework \(window\.MinestFxModels.*?\n  // END MODELS\n  return \{ ids: ids, figure: figure \};\n\}\);", re.S)
FW = re.compile(r"/\* Minest · Golden Framework Library \(window\.MinestFrameworks\).*?\n  window\.MinestFrameworks = \{[^\n]*\n[^\n]*\n\}\)\(\);", re.S)
MW = re.compile(r"/\* Minest Knowledge · My World — UI V2 prototype \(window\.MinestMyWorld\).*?\n  window\.MinestMyWorld = \{[^\n]*\n\}\)\(\);", re.S)
HELP = re.compile(r"  /\* fxstage:begin \*/\n.*?  /\* fxstage:end \*/\n", re.S)
# (the line as My World has it, the line with the stage) — each must be found once, in one form or the other
LINES = [
    ("  function go(view, fn) { keepScroll(); closeMenu(); ui.view = view;",
     "  function go(view, fn) { if (view !== 'preview') dropStage(); keepScroll(); closeMenu(); ui.view = view;"),
    ("  function close() { if (!ui.open) return; keepScroll();",
     "  function close() { if (!ui.open) return; dropStage(); keepScroll();"),
    ("  function preview(t) {\n    ui.pv = {",
     "  function preview(t) {\n    dropStage();\n    ui.pv = {"),
    ("    ui.foot.insertAdjacentHTML('afterbegin', '');\n  }",
     "    ui.foot.insertAdjacentHTML('afterbegin', '');\n    heroStage(OFF, DEP);\n  }"),
    ("    '.mw-hero{margin:0 -16px 14px;height:150px}.mw-hero .mw-cv{height:100%;aspect-ratio:auto;border-radius:0}',",
     "    '.mw-hero{margin:0 -16px 14px;height:150px}.mw-hero .mw-cv{height:100%;aspect-ratio:auto;border-radius:0}',\n    '.mw-hero.live{height:auto;margin:0 0 14px}.mw-hero.live .fxs{height:min(46vh,380px);min-height:280px;margin:0}',"),
]
GO = "  function go(view, fn) {"


def one(rx, text, what):
    found = rx.findall(text)
    if len(found) != 1:
        raise SystemExit('fx: %d copies of %s' % (len(found), what))
    return found[0]


def my_world(block, helper, rel):
    """the page's own My World with the stage's lines in it"""
    out = block
    for old, new in LINES:
        if new in out:
            continue
        if out.count(old) != 1:
            raise SystemExit('fx: %s — My World has no line %r' % (rel, old[:60]))
        out = out.replace(old, new)
    if HELP.search(out):
        out = HELP.sub(lambda m: helper, out)
    else:
        if out.count(GO) != 1:
            raise SystemExit('fx: %s — My World has no go()' % rel)
        out = out.replace(GO, helper + GO)
    return out


def main():
    fx = one(FX, (HERE / 'fxstage.js').read_text(encoding='utf-8'), 'the stage in fxstage.js')
    fm = one(FM, (HERE / 'fxmodels.js').read_text(encoding='utf-8'), 'the pictures in fxmodels.js')
    fw = one(FW, (HERE / 'frameworks.js').read_text(encoding='utf-8'), 'the library in frameworks.js')
    src = (HERE / 'myworld.js').read_text(encoding='utf-8')
    helper = one(HELP, src, 'the stage lines in myworld.js')
    for _, new in LINES:
        assert new in src, new[:60]
    assert '</script' not in fx + fm + fw + helper
    bad = []
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            continue
        s = p.read_text(encoding='utf-8')
        if not FW.search(s):
            continue
        t = s
        got_fw = one(FW, t, 'the library in ' + rel)
        has = FX.findall(t)
        if len(has) > 1:
            raise SystemExit('fx: %d copies of the stage in %s' % (len(has), rel))
        if has:
            t = t.replace(has[0], fx)
        else:
            t = t.replace(got_fw, fx + '\n' + got_fw)
        has_m = FM.findall(t)
        if len(has_m) > 1:
            raise SystemExit('fx: %d copies of the pictures in %s' % (len(has_m), rel))
        if has_m:
            t = t.replace(has_m[0], fm)
        else:
            t = t.replace(got_fw, fm + '\n' + got_fw)
        t = t.replace(got_fw, fw)
        got_mw = one(MW, t, 'My World in ' + rel)
        t = t.replace(got_mw, my_world(got_mw, helper, rel))
        if t == s:
            continue
        bad.append(rel)
        if '--check' not in sys.argv:
            p.write_text(t, encoding='utf-8')
            print('fx: patched ' + rel)
    if bad and '--check' in sys.argv:
        raise SystemExit('fx: out of date in ' + ', '.join(bad))
    print('fx: all pages up to date')


main()
