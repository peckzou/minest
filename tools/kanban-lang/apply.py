#!/usr/bin/env python3
"""Minest · 看板内容语言 (2026-12-01, the user: "看板 setting 也加一个中英文切换功能，默认跟随系统").

    python3 tools/kanban-lang/apply.py      # after tools/kanban-view/apply.py (it builds on that patch)

One choice per device (localStorage minest.kanban.lang.v1): auto (default — Minest's interface language, tools/i18n
MinestLang, which itself follows the system: Chinese → 中文, anything else → English) · zh · en. Board, list and card titles show titleZh or title accordingly (falling back to the
other when one is missing); the data itself is not changed. Board Settings Studio → display controls: 跟随系统 · 中文 ·
English. MinestAI.kanbanLang() / setKanbanLang(mode). Idempotent."""
import os, re, sys
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGES = ['iPhoneDuo.html', 'iPhoneDuo69.html', 'iphone.html', 'iPhone53.8241.html', 'index.html', 'ipad.html',
         'ios/Minest/Minest/iPhoneDuo.html', 'ios/Minest/Minest/index.html', 'ios/Minest/Minest/ipad.html',
         'ios/Minest/Minest/iphone.html', 'ios/Minest/Minest/iphone18.0.html', 'ios/MinestProject/MyApp/iphone.html']
MARK = 'MINEST_KANBAN_LANG_KEY'
HELPERS = """/* 看板内容语言 (tools/kanban-lang, 2026-12-01): auto（跟随系统，默认）/ zh / en —— 看板、列表、卡片标题显示中文或英文。 */
var MINEST_KANBAN_LANG_KEY = 'minest.kanban.lang.v1';
function minestKanbanLangSetting() { try { var v = localStorage.getItem(MINEST_KANBAN_LANG_KEY); return v === 'zh' || v === 'en' ? v : 'auto'; } catch (e) { return 'auto'; } }
function minestKanbanLang() { var s = minestKanbanLangSetting(); if (s !== 'auto') return s;
  try { if (window.MinestLang && MinestLang.lang) return MinestLang.lang() === 'zh' ? 'zh' : 'en'; } catch (e) {}   // 跟随系统 = Minest's one interface language (tools/i18n), which itself follows the system
  return /^zh/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'zh' : 'en'; }
(function minestKanbanLangFollow() {   // the interface language changes (tools/i18n sends minest:lang) → the board (on 跟随系统) shows its titles in it
  if (typeof window === 'undefined' || !window.addEventListener) return;   // (a page's code run outside a browser, e.g. in tests)
  window.addEventListener('minest:lang', function () { try { if (minestKanbanLangSetting() === 'auto' && window.MinestAI && MinestAI.setKanbanLang) MinestAI.setKanbanLang('auto'); } catch (e) {} });
})();
function minestLT(o) {   // a board / list / card title in the chosen language, the other one when it is missing
  if (!o) return '';
  var zh = o.titleZh || (o.ec6 && o.ec6.title_zh) || '';
  return minestKanbanLang() === 'zh' ? (zh || o.title || '') : (o.title || zh || '');
}
"""
LANG_BTNS = (', (0, P.jsxs)(\'span\', { className: "mt-3 flex items-center gap-1.5 flex-wrap", children: ['
  '(0, P.jsx)(\'span\', { className: "text-[11px] font-bold opacity-80 mr-1", children: "🌐 看板语言 · Language" }), '
  + ', '.join('(0, P.jsx)(\'button\', { type: "button", onClick: function() { if (window.MinestAI && window.MinestAI.setKanbanLang) window.MinestAI.setKanbanLang("%s"); }, '
              'className: "px-2.5 py-1 rounded-lg text-xs font-bold transition-all " + (minestKanbanLangSetting() === "%s" ? "text-white" : (isDark ? "bg-white/10 hover:bg-white/15 text-white/80" : "bg-slate-200 hover:bg-slate-300 text-slate-700")), '
              'style: minestKanbanLangSetting() === "%s" ? { background: "#10b981" } : undefined, children: "%s" })' % (m, m, m, t)
              for m, t in (('auto', '跟随系统'), ('zh', '中文'), ('en', 'English')))
  + '] })')
REPL = [
  ('var MINEST_KANBAN_VIEW_KEY = ', HELPERS + 'var MINEST_KANBAN_VIEW_KEY = ', None),
  ('      kanbanView: function() { return minestKanbanView(); },\n',
   '      kanbanView: function() { return minestKanbanView(); },\n'
   '      // 看板内容语言: auto (the device\'s language) · zh · en — every title redraws\n'
   '      kanbanLang: function() { return minestKanbanLang(); },\n'
   '      setKanbanLang: function(mode) { try { if (mode === "zh" || mode === "en") localStorage.setItem(MINEST_KANBAN_LANG_KEY, mode); else localStorage.removeItem(MINEST_KANBAN_LANG_KEY); } catch (e) {} setBoards(function(list) { return list.map(function(b) { return Object.assign({}, b); }); }); },\n', None),
  ('children: pureMode ? "进入原始设计 · 显示全部数据" : "✓ 原始设计 · 全部数据已显示" })]',
   'children: pureMode ? "进入原始设计 · 显示全部数据" : "✓ 原始设计 · 全部数据已显示" })' + LANG_BTNS + ']', None),
  ('children: activeBoard.title }', 'children: minestLT(activeBoard) }', None),
  # list title, kanban card title (the line before each is unique), the 3D cover view's three card titles
  (r'(title: col\.titleBilingual \|\| \(col\.titleZh \? \(col\.title \+ " · " \+ col\.titleZh\) : "Click to rename list"\),\n\s*children: )col\.title', r'\1minestLT(col)', 're'),
  (r'(title: card\.titleBilingual \|\| card\.title_bilingual \|\| card\.term \|\| [^\n]*\n\s*children: )card\.title\b', r'\1minestLT(card)', 're'),
  (r'(style: \{ opacity: titleOpacity, transition: "opacity 0\.3s ease" \},\n\s*children: )card\.title\b', r'\1minestLT(card)', 're'),
  (r'(className: "text-xs md:text-sm font-bold tracking-tight line-clamp-2 leading-tight flex-1 " \+ \(card\.complete \? "line-through opacity-50" : ""\),\n\s*children: )card\.title\b', r'\1minestLT(card)', 're'),
  (r'(className: "coverflow-card-reflection [^\n]*\n(?:[^\n]*\n){0,40}?\s*children: )card\.title\b', r'\1minestLT(card)', 're1'),
]

OLD_FN = "function minestKanbanLang() { var s = minestKanbanLangSetting(); return s !== 'auto' ? s : (/^zh/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'zh' : 'en'); }\n"
NEW_FN = "function minestKanbanLang() { var s = minestKanbanLangSetting(); if (s !== 'auto') return s;\n  try { if (window.MinestLang && MinestLang.lang) return MinestLang.lang() === 'zh' ? 'zh' : 'en'; } catch (e) {}   // 跟随系统 = Minest's one interface language (tools/i18n), which itself follows the system\n  return /^zh/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'zh' : 'en'; }\n(function minestKanbanLangFollow() {   // the interface language changes (tools/i18n sends minest:lang) → the board (on 跟随系统) shows its titles in it\n  if (typeof window === 'undefined' || !window.addEventListener) return;   // (a page's code run outside a browser, e.g. in tests)\n  window.addEventListener('minest:lang', function () { try { if (minestKanbanLangSetting() === 'auto' && window.MinestAI && MinestAI.setKanbanLang) MinestAI.setKanbanLang('auto'); } catch (e) {} });\n})();\n"

def main():
    bad = 0
    for p in PAGES:
        f = os.path.join(R, p); s = open(f, encoding='utf-8').read()
        if MARK in s:
            if OLD_FN in s and 'minestKanbanLangFollow' not in s:
                open(f, 'w', encoding='utf-8').write(s.replace(OLD_FN, NEW_FN)); print('kanban-lang: %-40s 跟随系统 now follows the interface language' % p)
            else: print('kanban-lang: %-40s already has it' % p)
            continue
        if 'MINEST_KANBAN_VIEW_KEY' not in s: print('kanban-lang: %s: run tools/kanban-view/apply.py first' % p); bad += 1; continue
        t = s; ok = True
        for a, b, kind in REPL:
            if kind is None:
                n = t.count(a)
                if n != 1: print('kanban-lang: %s: anchor x%d: %r' % (p, n, a[:60])); ok = False; break
                t = t.replace(a, b)
            else:
                n = len(re.findall(a, t))
                if n != 1: print('kanban-lang: %s: pattern x%d: %r' % (p, n, a[:60])); ok = False; break
                t = re.sub(a, b, t)
        if ok: open(f, 'w', encoding='utf-8').write(t); print('kanban-lang: patched', p)
        else: bad += 1
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
