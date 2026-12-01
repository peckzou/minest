#!/usr/bin/env python3
"""Minest · the Looks fan lays out all its items together (2026-12-01, the user on the Duo: "look按钮弹出的还是有重叠").

The Looks key opens a fan of the bar's look keys (Light FX · Card FX · Light mode); the Pill Dock script then adds two
more (Pill Dock, 卡片风格), each 58px past the one before — clamped to the screen on its own. Near the bottom of the
Duo's inner screen both clamp to the same spot and sit on each other; the fan's own items, on a slight arc and tilt,
also look out of line in a vertical Dock.

Now, once the two are added, the whole fan is laid out again from the Looks key:
  · a vertical Dock (dir left / right): one straight, upright column beside the key, centred on it, moved as a whole
    to stay on screen, its spacing narrowed only if it would not fit at all;
  · a horizontal Dock (dir up): the same rise as before for every item, moved / narrowed as a whole the same way.
No two items can share a place.

    python3 tools/looks-fan/apply.py           # patch the live pages (a page that has it is skipped)
    python3 tools/looks-fan/apply.py --check   # exit 1 if a page still lacks it
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ['iphone.html', 'index.html', 'ipad.html', 'iPhoneDuo.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/Minest/Minest/index.html',
         'ios/Minest/Minest/ipad.html', 'ios/Minest/Minest/iPhoneDuo.html']
ANCHOR = "  function injectIntoLooksFan(fan) {\n"
FIX = r"""  /* the Looks fan laid out as one (tools/looks-fan/apply.py): the two items added here were clamped one by one and
     could land on each other near a screen edge */
  function injectIntoLooksFan(fan) { injectIntoLooksFan0(fan); try { relayoutLooksFan(fan); } catch (e) {} }
  function relayoutLooksFan(fan) {
    var a = document.querySelector('.mn-looks-btn'), r = a && a.getBoundingClientRect();
    var items = Array.prototype.slice.call(fan.querySelectorAll('.miv-fan-item')), n = items.length;
    if (!r || !r.width || !r.height || n < 2) return;
    var dir = fan.dataset.dir || 'up', S = 46, M = 8 + S / 2, GAP = 58, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var room = innerHeight - 2 * M, gap = Math.min(GAP, n > 1 ? room / (n - 1) : GAP), pts;
    if (dir === 'up') {
      pts = items.map(function (_, i) { return { x: cx + 2.6 * (i + 1) * (i + 1), y: cy - (r.height / 2 + 10 + S / 2 + i * gap), rot: 1.2 * (i + 1) }; });
    } else {
      var sx = dir === 'left' ? -1 : 1, x = cx + sx * (r.width / 2 + 14 + S / 2), mid = (n - 1) / 2;
      pts = items.map(function (_, i) { return { x: x, y: cy + (i - mid) * gap, rot: 0 }; });
    }
    var lo = Math.min.apply(null, pts.map(function (p) { return p.y; })), hi = Math.max.apply(null, pts.map(function (p) { return p.y; }));
    var dy = lo < M ? M - lo : hi > innerHeight - M ? innerHeight - M - hi : 0;
    var lx = Math.min.apply(null, pts.map(function (p) { return p.x; })), hx = Math.max.apply(null, pts.map(function (p) { return p.x; }));
    var dx = lx < M ? M - lx : hx > innerWidth - M ? innerWidth - M - hx : 0;
    items.forEach(function (it, i) {
      var p = pts[i], px = p.x + dx, py = p.y + dy;
      it.style.setProperty('--x', px + 'px'); it.style.setProperty('--y', py + 'px'); it.style.setProperty('--r', p.rot + 'deg');
      it.style.setProperty('--dx', (cx - px) + 'px'); it.style.setProperty('--dy', (cy - py) + 'px');
      it.style.setProperty('--d', (i * 38) + 'ms'); it.style.setProperty('--dc', ((n - 1 - i) * 22) + 'ms');
    });
  }
  function injectIntoLooksFan0(fan) {
"""


def main():
    check = '--check' in sys.argv
    missing = []
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            continue
        s = p.read_text(encoding='utf-8')
        if 'function relayoutLooksFan(fan)' in s:
            print('looks-fan: %s has it' % rel)
            continue
        if s.count(ANCHOR) != 1:
            print('looks-fan: %s has no Pill Dock Looks hook (%d) — skipped' % (rel, s.count(ANCHOR)))
            continue
        if check:
            missing.append(rel)
            continue
        p.write_text(s.replace(ANCHOR, FIX, 1), encoding='utf-8')
        print('looks-fan: patched %s' % rel)
    if missing:
        print('looks-fan: missing in ' + ', '.join(missing))
        sys.exit(1)


if __name__ == '__main__':
    main()
