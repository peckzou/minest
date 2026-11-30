#!/usr/bin/env python3
"""Minest Games 20 in the entry pages (2026-11-29). Run again any time: every step skips what is already there.

  1 loads live-games/games20/ (engine, water-cycle pack, ten learning games, ten teaching games) after the shared
    Live runtime, so the ten learning games join MinestLive.levels on teacher and student pages alike
  2 the board a Live game sends to students keeps each card's pinyin, English and example sentence
    (Build a Bridge, Listen & Order, Unlock and the new games were getting titles and backs only)
  3 the level picker gives the ten learning games their own heading
  4 the teacher's Live panel gets 🎓 课堂教学游戏: the ten whole-class games on the chosen lists

    python3 tools/live-games/patch_games20.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
# the live pages only: version snapshots (desktop-v2.x, mobile-v2.x …) and the old web31 pages stay as they were
PAGES = ['iphone.html', 'index.html', 'ipad.html', 'iPhoneDuo.html', 'ios/Minest/Minest/ipad.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html']
V = '1'
RUNTIME_OLD = '<script src="live-games/extra-runtime.js?v=13-1"></script>'
RUNTIME = '<script src="live-games/extra-runtime.js?v=13-2"></script>'
TAGS = ('\n<!-- Minest Games 20: ten learning games (Live levels) and ten teaching games (tools/live-games/patch_games20.py). -->\n'
        '<link rel="stylesheet" href="live-games/games20/games20.css?v=%s">\n' % V +
        ''.join('<script src="live-games/games20/%s.js?v=%s"></script>\n' % (f, V) for f in ('core', 'pack-water', 'learn', 'teach'))).rstrip('\n')

STEPS = [
    ('snapshot keeps pinyin / English / sentences',
     "var o = { id: String(k.id), title: k.title, desc: k.desc || k.description || '' };",
     "var o = { id: String(k.id), title: k.title, desc: k.desc || k.description || '' };\n"
     "        ['pinyin', 'en', 'sent', 'sentEn'].forEach(function (f) { if (k[f]) o[f] = String(k[f]).slice(0, 240); });   /* games20: the games read these */"),
    ('level picker heading',
     "return (l.teach && !LEVELS[i - 1].teach ? '<span class=\"mlv-chip-sep\">🎓 教学游戏 · 点亮就放进学生端</span>' : '')",
     "return (l.group === 'g20' && LEVELS[i - 1].group !== 'g20' ? '<span class=\"mlv-chip-sep\">💧 学习游戏 · 新十款，点亮就进学生的闯关地图</span>' : l.teach && !LEVELS[i - 1].teach ? '<span class=\"mlv-chip-sep\">🎓 教学游戏 · 点亮就放进学生端</span>' : '')"),
    ('teacher button',
     "no students needed\">🕹 Solo play</button></div>",
     "no students needed\">🕹 Solo play</button><button class=\"mlv-btn alt\" type=\"button\" data-g20' + (ok ? '' : ' disabled') + ' title=\"十款全班一起玩的教学游戏：投到大屏幕，分队抢答\">🎓 课堂教学游戏</button></div>"),
    ('teacher button opens the games',
     "var sb = $(o.body, '[data-solo]'); if (sb) sb.onclick = function () { solo(snap); };",
     "var sb = $(o.body, '[data-solo]'); if (sb) sb.onclick = function () { solo(snap); };\n"
     "      var g20b = $(o.body, '[data-g20]'); if (g20b) { if (!window.MinestGames20) g20b.hidden = true; g20b.onclick = function () { MinestGames20.hub(snap, { role: 'teacher' }); }; }"),
    ('teacher button in the Teaching launch panel',
     "$(panel,'[data-set-game-actions]').append(originalSolo,originalHost);",
     "$(panel,'[data-set-game-actions]').append(originalSolo,originalHost);var g20move=$(o.body,'[data-g20]');if(g20move)$(panel,'[data-set-game-actions]').appendChild(g20move);"),
]


def patch(path):
    s = path.read_text(encoding='utf-8')
    has_runtime = (RUNTIME_OLD in s or RUNTIME in s)
    log = []
    if has_runtime:
        if 'live-games/games20/core.js' not in s:
            s = s.replace(RUNTIME_OLD, RUNTIME, 1).replace(RUNTIME, RUNTIME + TAGS, 1); log.append('tags')
        s = s.replace(RUNTIME_OLD, RUNTIME)
        s = s.replace('live-games/extra-games.css?v=13-1', 'live-games/extra-games.css?v=13-2')
    for name, old, new in STEPS:
        if new in s:
            continue
        n = s.count(old)
        if n != 1:
            log.append('SKIPPED %s (found %d×)' % (name, n)); continue
        s = s.replace(old, new); log.append(name)
    path.write_text(s, encoding='utf-8')
    return log


if __name__ == '__main__':
    for name in PAGES:
        log = patch(ROOT / name)
        print(name, '·', 'does not load the shared Live runtime' if log is None else ', '.join(log) or 'already done')
