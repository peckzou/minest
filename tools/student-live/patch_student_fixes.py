#!/usr/bin/env python3
"""Minest Live · students (2026-12-01, the user: "students often get stuck on the first level's flash cards and can
only refresh; let them get back to the level map, not to the code screen"):

  1 Card Flinger: a card sliced in mid-air while it was still flying in stayed 'flying_in' for good (decide() refuses
    that phase, the throw-in had already stopped) — the level froze. The slice now lands the card first; and a card
    still 'flying_in' after 2.5 s is set down whatever happened (a lost frame, a tab that slept).
  2 Card Flinger, lighter: no blur filter changed on every frame (the card's motion blur, the shadow's blur) — on a
    Chromebook those repaints were the stutter.
  3 In a level: a 「← 关卡」 key on the floating bar takes the student back to the level map.
  4 A refresh (or a reopened /iphone?play) goes straight back to this tab's game — same player, same progress — instead
    of the code screen; 「换课堂码」 still starts afresh.

Exact replacements on the Live pages and on tools/web31/minest-live.js; a file that has a step already skips it.

    python3 tools/student-live/patch_student_fixes.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILES = ['tools/web31/minest-live.js', 'iphone.html', 'index.html', 'ipad.html', 'iPhoneDuo.html', 'ios/Minest/Minest/iphone18.0.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/ipad.html', 'ios/Minest/Minest/iPhoneDuo.html', 'ios/Minest/Minest/index.html']

ARCADE = [
    ('mid-air slice lands first',
     "            var isMastered = (dx - dy) > 0;\n            decide(isMastered ? 'mastered' : 'again', true, { vx: dx * 4, vy: dy * 4, speed: speed });",
     "            var isMastered = (dx - dy) > 0;\n            c.phase = 'front'; c.shownAt = c.shownAt || performance.now();   /* sliced in mid-air: it is in play now (it used to stay 'flying_in' and the level froze) */\n            decide(isMastered ? 'mastered' : 'again', true, { vx: dx * 4, vy: dy * 4, speed: speed });"),
    ('no per-frame card blur',
     "        c.el.style.filter = blur > 0.2 ? ('blur(' + blur.toFixed(1) + 'px)') : '';\n",
     "        /* (no motion blur: a filter changed every frame made Chromebooks stutter) */\n"),
    ('no per-frame shadow blur',
     "          shadow.style.filter = 'blur(' + shadowBlur.toFixed(1) + 'px)';\n",
     "          if (!shadow.__blur) { shadow.__blur = 1; shadow.style.filter = 'blur(8px)'; }   /* one blur, not a new one every frame */\n"),
    ('remember when the card was thrown in',
     "        phase: 'flying_in',\n        shownAt: 0,",
     "        phase: 'flying_in', inAt: performance.now(),\n        shownAt: 0,"),
    ('a card stuck flying in is set down',
     "      tick: function(dt, now) {\n        var c = cur;\n        if (c && c.tDur && c.phase !== 'flying_in') {",
     "      tick: function(dt, now) {\n        var c = cur;\n"
     "        if (c && c.phase === 'flying_in' && c.inAt && now - c.inAt > 2500) {   /* a lost frame or a sleeping tab: set it down rather than freeze */\n"
     "          c.el.classList.remove('ar-flying-in'); c.el.style.transformOrigin = ''; c.el.style.transform = 'translate3d(0,0,0) scale(1,1)'; c.el.style.filter = ''; c.el.style.opacity = '1';\n"
     "          c.phase = 'front'; c.shownAt = now; armTimer(); bindDrag(c);\n        }\n"
     "        if (c && c.tDur && c.phase !== 'flying_in') {"),
]
LIVE = [
    ('the level map key on the floating bar',
     "      floatEl = document.createElement('div'); floatEl.className = 'mlv-float';\n",
     "      floatEl = document.createElement('div'); floatEl.className = 'mlv-float';\n"
     "      /* 「← 关卡」: back to the level map from any level (2026-12-01) */\n"
     "      floatEl.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-tomap]')) { e.preventDefault(); e.stopPropagation(); onClosed(); } }, true);\n"
     "      if (!document.getElementById('mlv-tomap-css')) { var tcs = document.createElement('style'); tcs.id = 'mlv-tomap-css'; tcs.textContent = '.mlv-float .mlv-tomap{border:0;border-radius:10px;padding:4px 10px;margin-right:4px;background:#fff;color:#5b21b6;font:800 13px Nunito,system-ui,sans-serif;cursor:pointer;pointer-events:auto;box-shadow:inset 0 -3px 0 rgba(0,0,0,.12)}.mlv-float .mlv-tomap:focus-visible{outline:3px solid #fde047}'; document.head.appendChild(tcs); }\n"),
    ('the key in the bar',
     "      floatEl.innerHTML = '<span>' + L.icon + '</span>",
     "      floatEl.innerHTML = '<button type=\"button\" class=\"mlv-tomap\" data-tomap title=\"回到关卡地图 (Esc)\">← 关卡</button><span>' + L.icon + '</span>"),
    ('back to the game after a refresh',
     "    waitPanel(o.body, null, null);\n    nameIn.onkeydown = codeIn.onkeydown = function (e) { if (e.key === 'Enter') go(); };\n  }\n",
     "    waitPanel(o.body, null, null);\n    nameIn.onkeydown = codeIn.onkeydown = function (e) { if (e.key === 'Enter') go(); };\n"
     "    /* back where they were (2026-12-01): a refresh must not drop a student at the code screen — this tab's last game comes\n"
     "       back on its own (same player id, same progress); 换课堂码 starts afresh */\n"
     "    if (saved.code && saved.pid && saved.name && (!code || code === saved.code)) {\n"
     "      var fresh = false; err.innerHTML = '正在回到你的关卡… <button type=\"button\" class=\"mlv-link-btn\" data-fresh>换课堂码</button>';\n"
     "      $(err, '[data-fresh]').onclick = function () { fresh = true; try { sessionStorage.removeItem('minest.live.me'); } catch (e) {} err.textContent = ''; codeIn.value = ''; codeIn.focus(); };\n"
     "      db(saved.code + '/host').then(function (h) {\n"
     "        if (fresh || (o.el && !o.el.isConnected)) return;\n"
     "        if (!h || !h.board || h.state === 'ended' || h.kind === 'vocab3d') { err.textContent = ''; return; }\n"
     "        play(o, h, saved);\n"
     "      }).catch(function () { if (!fresh) err.textContent = ''; });\n"
     "    }\n  }\n"),
]


def run(rel):
    p = ROOT / rel
    if not p.exists():
        return 'missing'
    s = p.read_text(encoding='utf-8'); out = []
    for name, old, new in ARCADE + LIVE:
        if new in s:
            out.append(name + ': had'); continue
        n = s.count(old)
        if n != 1:
            out.append(name + ': %d×' % n); continue
        s = s.replace(old, new); out.append(name + ': ok')
    p.write_text(s, encoding='utf-8')
    return '; '.join(x for x in out if not x.endswith(': ok')) or 'all ok'


if __name__ == '__main__':
    for rel in FILES:
        print(rel, '·', run(rel))
