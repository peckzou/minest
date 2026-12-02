/* Minest · one button system (2026-12-02, the user: "整理整个 minest 里各个页面的按钮，确保没有多余的小按钮出现，
   目前的按钮全部统一在 dock 体系"). The small buttons that still floated outside the Dock now live in it. Each original
   is hidden (never removed) and its Dock key presses it, so what it does is exactly what it did:
     board   · 🔍 Search cards (title bar)            → Dock key 搜索本看板
             · the iPhone frame's control strip (desktop preview): rotate, light/dark → Dock keys; Fullscreen = the frame key
             · ＋ AI board builder (title bar)        → Dock key 新建看板
             · Show in the iPhone frame / full window → Dock key iPhone 外框 / 满窗口 (one key, it toggles; desktop browsers only)
     world   · 显示全部岛屿 (top of My World)          → Dock key
             · ✎ rename on the centre island          → Dock key 改名
     overlay · the philosophy models / Philosophers' Island (tools/toolkit/host.js .mn-phil): its own "✕ 返回 Minest"
               bar goes; the Dock's ✕ and ‹ close it.
   The keys are ordinary Dock app keys (.mn-bapp): they fold with the tools, give way in the room, and appear only on the
   screen they belong to and only while their original exists. window.MinestDockUnify = { refresh() }. */
(function () {
  'use strict';
  if (window.MinestDockUnify) return;
  var R = document.documentElement;
  var I = function (d) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  function byLabel(sel, re) { return [].filter.call(document.querySelectorAll(sel), function (b) { return re.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')); })[0] || null; }
  function frameBtn() { return byLabel('button[title^="Show in "]', /Show in (the iPhone frame|full window)/i) || byLabel('.simulator-desktop-controls button', /Fullscreen Real-phone/i); }
  function simBtn(re) { return [].filter.call(document.querySelectorAll('.simulator-desktop-controls button'), function (b) { return re.test((b.getAttribute('title') || '') + ' ' + b.textContent); })[0] || null; }
  var KEYS = [
    { id: 'search', ctx: 'board', label: '搜索本看板 · Search cards', icon: I('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
      find: function () { return byLabel('header button, [class*="sticky"] button', /^Search cards\b/); } },
    { id: 'new', ctx: 'board', label: '新建看板 · AI board builder', icon: I('<path d="M12 5v14M5 12h14"/>'),
      find: function () { return document.querySelector('.mn-nav-btn.mn-plus'); } },
    { id: 'frame', ctx: 'board', label: 'iPhone 外框 / 满窗口 · Phone frame',
      icon: I('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>'), find: frameBtn },
    // inside the iPhone frame (desktop preview): its control strip's keys
    { id: 'rotate', ctx: 'board', label: 'iPhone 外框 · 横竖切换', icon: I('<rect x="4" y="7" width="16" height="10" rx="2"/><path d="M8 3.5A9 9 0 0 1 20 6"/><path d="M20 2.5V6h-3.5"/>'),
      find: function () { return simBtn(/Rotate orientation/i); } },
    { id: 'simtheme', ctx: 'board', label: function (b) { return 'iPhone 外框 · ' + b.textContent.replace(/[^A-Za-z\u4e00-\u9fff ]/g, '').trim() + ' · 明暗'; }, icon: I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
      find: function () { return simBtn(/Light|Dark/i); } },
    { id: 'all', ctx: 'world', label: function (b) { return b.textContent.trim() || '显示全部岛屿'; }, icon: I('<circle cx="6" cy="8" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="12" cy="16" r="2.5"/><path d="M3 21h18"/>'),
      find: function () { return document.querySelector('.uv .mn-bi-all-btn'); } },
    { id: 'rename', ctx: 'world', label: '给 My World 改名', icon: I('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
      find: function () { return document.querySelector('.uv .uv-isle[data-center] .mn-tt-rename') || document.querySelector('.uv .mn-tt-rename'); } }
  ];
  var keys = KEYS.map(function (k) {
    var b = document.createElement('button'); b.type = 'button';
    // in My World the Dock shows only the page's own group of keys (.mn-page-key) — the world keys join it
    b.className = 'mn-bapp mn-du-key mn-du-none' + (k.ctx === 'world' ? ' mn-page-key' : ''); b.setAttribute('data-du', k.ctx); b.setAttribute('data-du-id', k.id);
    b.innerHTML = k.icon;
    b.addEventListener('click', function (e) { e.stopPropagation(); var t = k.find(); if (t) t.click(); setTimeout(refresh, 120); });
    k.el = b; return b;
  });
  function dock() { return document.querySelector('.mn-bdock'); }
  function refresh() {
    var d = dock();
    KEYS.forEach(function (k) {
      var t = k.find();
      if (t && !t.hasAttribute('data-mn-docked')) t.setAttribute('data-mn-docked', '');   // the original gives way (tools/system-bar/dock-unify.css)
      k.el.classList.toggle('mn-du-none', !t);
      var lab = t ? (typeof k.label === 'function' ? k.label(t) : k.label) : (typeof k.label === 'string' ? k.label : '');
      if (lab && k.el.getAttribute('aria-label') !== lab) { k.el.setAttribute('aria-label', lab); k.el.title = lab; }
    });
    if (!d) return;
    var anchor = d.querySelector('.mn-sk-world');   // right after the Dock's own search (My World input)
    var at = anchor ? anchor.nextElementSibling : null;
    keys.forEach(function (b) { if (b.parentNode !== d || (anchor && b.previousElementSibling !== (b === keys[0] ? anchor : keys[keys.indexOf(b) - 1]))) d.insertBefore(b, at); at = b.nextElementSibling; });
  }
  // the philosophy overlay closes from the Dock (chained in front of whatever already uses these hooks)
  function philClose() { var o = document.querySelector('.mn-phil'); if (!o) return false; var b = o.querySelector('[data-mn-phil-close]') || o.querySelector('button'); if (b) b.click(); else o.remove(); return true; }
  function hookIn() {
    var SB = window.MinestSystemBar; if (!SB || !SB.hooks || SB.hooks.__du) return !!(SB && SB.hooks && SB.hooks.__du);
    var pc = SB.hooks.close, pb = SB.hooks.back;
    SB.hooks.close = function (b, ctx) { return philClose() || (pc ? pc(b, ctx) : false); };
    SB.hooks.back = function (b, ctx) { return philClose() || (pb ? pb(b, ctx) : false); };
    SB.hooks.__du = true; return true;
  }
  // …and before anything else gets the press (the Dock asks the opening screen first): ✕ / ‹ while the overlay is open close it
  document.addEventListener('click', function (e) {
    var k = e.target && e.target.closest && e.target.closest('.mn-bdock .mn-sk-close, .mn-bdock .mn-sk-back');
    if (k && document.querySelector('.mn-phil') && philClose()) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  var t = 0;
  function tick() { if (t) return; t = setTimeout(function () { t = 0; refresh(); hookIn(); }, 80); }
  function start() { refresh(); hookIn(); if (window.MutationObserver) new MutationObserver(tick).observe(document.body, { childList: true, subtree: true }); setTimeout(hookIn, 1500); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.MinestDockUnify = { refresh: refresh };
})();
