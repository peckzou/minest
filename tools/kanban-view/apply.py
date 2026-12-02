#!/usr/bin/env python3
"""Minest · 看板显示模式 (2026-12-01, the user: "让看板数据默认为纯净模式，加一个按钮在 setting 里点一下进入原始初始设计版本，即带所有数据的").

    python3 tools/kanban-view/apply.py      # patch the main pages (then rebuild iPhoneDuo70: python3 tools/duo-70/build.py)

One choice per device (localStorage minest.kanban.view.v1):
  · pure (default) — every board in Pure Mode: card covers, labels, checklist progress, links and priority badges are put away
  · original       — the original design: everything on the cards is shown
A board's own display tweaks (Board settings rows) are remembered per device; the mode switch clears them so every
board follows the choice. Applied when boards load and to any board that arrives otherwise (built-ins, cloud merges);
the display switches saved inside board data no longer decide. MinestAI.setKanbanView(mode) switches every board. Board settings → "Pure Mode & Display Controls":
the Pure Mode button and a new "进入原始设计 · 显示全部数据" button both set this one choice. Idempotent."""
import os, sys
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGES = ['iPhoneDuo.html', 'iPhoneDuo69.html', 'iphone.html', 'iPhone53.8241.html', 'index.html', 'ipad.html',
         'ios/Minest/Minest/iPhoneDuo.html', 'ios/Minest/Minest/index.html', 'ios/Minest/Minest/ipad.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/MinestProject/MyApp/iphone.html']
MARK = 'MINEST_KANBAN_VIEW_KEY'
HELPERS = """/* 看板显示模式 (tools/kanban-view, 2026-12-01): 默认「纯净」——卡片封面、标签、清单进度、外链与优先级角标都收起；
   「原始设计」显示全部数据。一台设备一个选择；在看板设置里单独调过的项目按设备记住（minest.displayPrefs.v1.*），
   切换模式时这些单独设置清空，所有看板一起换。保存在看板数据里的旧开关不再决定显示。 */
var MINEST_KANBAN_VIEW_KEY = 'minest.kanban.view.v1';
var MINEST_KANBAN_VIEW_FLAGS = ['pureMode', 'hideCovers', 'hideLabels', 'hideChecklists', 'hideLinks', 'hideBadges'];
function minestKanbanView() { try { return localStorage.getItem(MINEST_KANBAN_VIEW_KEY) === 'original' ? 'original' : 'pure'; } catch (e) { return 'pure'; } }
function minestKanbanViewOf(b) {
  var lp = (b && typeof getBoardDisplayPrefs === 'function') ? getBoardDisplayPrefs(b.id) : {}, on = minestKanbanView() === 'pure', o = {};
  MINEST_KANBAN_VIEW_FLAGS.forEach(function(k) { o[k] = lp[k] !== undefined ? !!lp[k] : on; });
  return o;
}
function minestApplyKanbanView(b) { return Object.assign({}, b, minestKanbanViewOf(b)); }
function minestKanbanViewDiffers(b) { var o = minestKanbanViewOf(b); return MINEST_KANBAN_VIEW_FLAGS.some(function(k) { return !!b[k] !== o[k] || b[k] === undefined; }); }
function minestSetKanbanView(mode) {   // the one switch: store it, drop every board's own display tweaks on this device
  mode = mode === 'original' ? 'original' : 'pure';
  try {
    localStorage.setItem(MINEST_KANBAN_VIEW_KEY, mode);
    for (var i = localStorage.length - 1; i >= 0; i--) {
      var key = localStorage.key(i); if (!key || key.indexOf(PREFS_KEY_PREFIX) !== 0) continue;
      var v = JSON.parse(localStorage.getItem(key) || '{}') || {}; MINEST_KANBAN_VIEW_FLAGS.forEach(function(k) { delete v[k]; }); localStorage.setItem(key, JSON.stringify(v));
    }
  } catch (e) {}
  return mode;
}
"""
F = lambda k: "        %s: minestKanbanViewOf(b).%s,%s\n" % (k, k, '   // 看板显示模式 (minestKanbanViewOf): this device\'s tweak, else the mode' if k == 'pureMode' else '')
REPL = [
  ('function sanitizeLoadedBoards(list) {', HELPERS + 'function sanitizeLoadedBoards(list) {'),
  ("        pureMode: lp.pureMode !== undefined ? !!lp.pureMode : !!b.pureMode,\n", F('pureMode')),
  ("        hideCovers: lp.hideCovers !== undefined ? !!lp.hideCovers : (b.hideCovers !== undefined ? !!b.hideCovers : false),\n", F('hideCovers')),
  ("        hideLabels: lp.hideLabels !== undefined ? !!lp.hideLabels : !!b.hideLabels,\n", F('hideLabels')),
  ("        hideChecklists: lp.hideChecklists !== undefined ? !!lp.hideChecklists : !!b.hideChecklists,\n", F('hideChecklists')),
  ("        hideLinks: lp.hideLinks !== undefined ? !!lp.hideLinks : !!b.hideLinks,\n", F('hideLinks')),
  ("        hideBadges: lp.hideBadges !== undefined ? !!lp.hideBadges : !!b.hideBadges,\n", F('hideBadges')),
  ("var isPure = board.pureMode !== undefined ? !!board.pureMode : !!lp.pureMode;", "var isPure = board.pureMode !== undefined ? !!board.pureMode : minestKanbanViewOf(board).pureMode;"),
  ("      viewMode: function() { return viewMode; }\n    });\n  }, [activeBoard, boards, selectedColFilter, viewMode]);",
   """      viewMode: function() { return viewMode; },
      // 看板显示模式: 'pure' (default) or 'original' (all data on the cards) — every board at once
      kanbanView: function() { return minestKanbanView(); },
      setKanbanView: function(mode) {
        mode = minestSetKanbanView(mode);
        if (mode === 'original' && window.MinestCovers821) boards.forEach(function(b) { try { if (!window.MinestCovers821.anyVisible(b)) window.MinestCovers821.toggleBoard(b); } catch (e) {} });
        setBoards(function(list) { return list.map(minestApplyKanbanView); });
      }
    });
  }, [activeBoard, boards, selectedColFilter, viewMode]);
  // every board, however it arrived (built-in defaults, cloud merges, a new board), shows the device's choice
  (0, _.useEffect)(function() {
    if (boards.some(minestKanbanViewDiffers)) setBoards(function(list) { return list.map(minestApplyKanbanView); });
  }, [boards]);"""),
  ("  var applyBoardDisplayUpdate = function(patch) {\n    if (onUpdateBoard) {",
   "  var applyBoardDisplayUpdate = function(patch) {\n    if (typeof setBoardDisplayPrefs === 'function') { var dp = {}; ['pureMode', 'hideCovers', 'hideLabels', 'hideChecklists', 'hideLinks', 'hideBadges'].forEach(function(k) { if (patch[k] !== undefined) dp[k] = !!patch[k]; }); setBoardDisplayPrefs(board.id, dp); }   // a tweak is this device's (tools/kanban-view)\n    if (onUpdateBoard) {"),
  ("  var togglePureMode = function() {\n    var nextVal = !pureMode;\n",
   "  var togglePureMode = function() {\n    var nextVal = !pureMode;\n    if (window.MinestAI && window.MinestAI.setKanbanView) window.MinestAI.setKanbanView(nextVal ? 'pure' : 'original');   // one choice for every board (tools/kanban-view)\n"),
  ('(0, P.jsx)(\'span\', { children: pureMode ? "✓ 纯净模式已开启" : "一键纯净模式 (Pure Mode)" })',
   '(0, P.jsx)(\'span\', { children: pureMode ? "✓ 纯净模式已开启" : "回到纯净模式 (Pure Mode)" })'),
  ('children: "纯净模式将一键隐藏所有卡片封面、标签、清单进度、外链与优先级指示灯，让看板极简专注。后续仍可在各个列表菜单或打开卡片查看全部细节。"',
   'children: ["看板默认是纯净模式：收起卡片封面、标签、清单进度、外链与优先级指示灯，让看板极简专注；打开卡片仍能看到全部细节。这两个按钮对本设备的所有看板生效。 ", '
   '(0, P.jsx)(\'button\', { type: "button", onClick: function() { if (pureMode) togglePureMode(); }, '
   'className: "mt-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-sm " + (pureMode ? (isDark ? "bg-white/10 hover:bg-white/15 text-white" : "bg-slate-200 hover:bg-slate-300 text-slate-800") : "text-white"), style: pureMode ? undefined : { background: "#6366f1" }, '
   'children: pureMode ? "进入原始设计 · 显示全部数据" : "✓ 原始设计 · 全部数据已显示" })]'),
]

def main():
    bad = 0
    for p in PAGES:
        f = os.path.join(R, p); s = open(f, encoding='utf-8').read()
        if MARK in s: print('kanban-view: %-40s already has it' % p); continue
        t = s
        for a, b in REPL:
            n = t.count(a)
            if n != 1: print('kanban-view: %s: anchor found %d times: %r' % (p, n, a[:70])); bad += 1; break
            t = t.replace(a, b)
        else:
            open(f, 'w', encoding='utf-8').write(t); print('kanban-view: patched', p)
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
