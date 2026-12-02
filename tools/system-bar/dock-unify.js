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
    if (!k || !document.querySelector('.mn-phil')) return;
    // ‹ first steps back inside the page when it has its own way back (a Lab model → the Lab's index)
    var o = k.classList.contains('mn-sk-back') ? subOpen() : null;
    if (o && o.s.back && o.s.back(o.d)) { e.stopImmediatePropagation(); e.preventDefault(); setTimeout(subSync, 300); return; }
    if (philClose()) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  /* full-screen sub-apps (a same-origin frame over everything): while one is open the Dock holds its keys and nothing
     else — its own top buttons and mode bar give way (a style put into the frame), each Dock key presses the original
     inside the frame, and the Dock's ✕ / ‹ leave it the way its own 返回 did. */
  function svgUse(p) { return I(p); }
  var MODE_ICON = {
    panels: svgUse('<rect x="3" y="5" width="8" height="6" rx="1.5"/><rect x="13" y="5" width="8" height="6" rx="1.5"/><rect x="8" y="14" width="8" height="6" rx="1.5"/>'),
    dis: svgUse('<path d="M4 12h5M15 12h5"/><rect x="9" y="8" width="6" height="8" rx="1.5"/><path d="M6 8l-2 4 2 4M18 8l2 4-2 4"/>'),
    stars: svgUse('<circle cx="12" cy="12" r="2.2"/><circle cx="5" cy="6" r="1.4"/><circle cx="19" cy="7" r="1.4"/><circle cx="6" cy="18" r="1.4"/><circle cx="18" cy="17" r="1.4"/><path d="M6.2 7l4.3 3.6M17.8 8l-4.2 2.8M7.2 17l3.3-3.4M16.8 16l-3.2-2.6"/>'),
    rings: svgUse('<ellipse cx="12" cy="12" rx="9" ry="4"/><ellipse cx="12" cy="12" rx="4" ry="9"/>'),
    forge: svgUse('<path d="M12 3 4 6v6c0 4.5 3.4 7.8 8 9 4.6-1.2 8-4.5 8-9V6z"/><path d="M9 12h6M12 9v6"/>')
  };
  var GEAR = svgUse('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>');
  var HAND = svgUse('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M11 11V4a1.5 1.5 0 0 1 3 0v7"/><path d="M14 11V5.5a1.5 1.5 0 0 1 3 0V14"/><path d="M8 13l-1.6-1.6a1.6 1.6 0 0 0-2.3 2.3L8 18c1.3 1.6 3 3 5.5 3H14a5 5 0 0 0 5-5v-6a1.5 1.5 0 0 0-3 0"/>');
  function frameDoc(h) { var f = h.querySelector('iframe'); try { return f && f.contentDocument && f.contentDocument.body ? f.contentDocument : null; } catch (e) { return null; } }
  function txt(b) { return (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim(); }
  var SUBS = [{
    id: 'holo', host: '#mn-holo-lab',
    hide: '#back, #gear, #v2help, #modes',
    lift: [['#dock', 0], ['.wb-zones', 58]],
    keys: function (d) {
      var out = [].map.call(d.querySelectorAll('#modes button'), function (b) {
        var t = b.textContent.replace(/\s+/g, ' ').trim().replace(/^(\S+?)([A-Z].*)$/, '$1 · $2');
        return { id: 'mode-' + b.dataset.id, label: '模式 · ' + t, icon: MODE_ICON[b.dataset.id] || MODE_ICON.panels, el: b, on: b.classList.contains('on') };
      });
      var h = d.getElementById('v2help'), g = d.getElementById('gear');
      if (h) out.push({ id: 'help', label: '手势说明 · Gestures', icon: HAND, el: h });
      if (g) out.push({ id: 'gear', label: '设置 · Settings', icon: GEAR, el: g, on: !!(d.getElementById('settings') && d.getElementById('settings').classList.contains('on')) });
      return out;
    },
    exit: function (d) { var b = d.getElementById('back'); if (b) { b.click(); return true; } return false; }
  }, {
    // Magic Type Workshop (type3d/workshop.html): its top row (Lists · Inventory · Gallery, View, ?, ◐) — the mode and
    // colour steppers stay in the scene, they are the workbench's own dials
    id: 'mtw', host: '.mn-mtw',
    hide: '#tabs, #hudKeys, #viewBtn',
    keys: function (d) {
      var out = [], add = function (id, el, label, icon, on) { if (el) out.push({ id: id, el: el, label: label, icon: icon, on: on === undefined ? el.classList.contains('on') : on }); };
      add('lists', d.getElementById('tabLists'), '单词列表 · Lists', svgUse('<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'));
      add('inv', d.getElementById('tabInv'), '物品栏 · Inventory', svgUse('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>'));
      add('gal', d.getElementById('tabGal'), '作品廊 · Gallery', svgUse('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'));
      var v = d.getElementById('viewBtn');
      add('view', v, function () { return '视角 · ' + (v ? v.textContent.trim() : 'View'); }, svgUse('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'));
      var h = d.getElementById('hintKey'); add('hints', h, '提示 · Hints', svgUse('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01"/>'), h && h.getAttribute('aria-pressed') === 'true');
      var c = d.getElementById('hudKey'); add('hud', c, '隐藏 / 显示控件 · Controls', svgUse('<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'), c && c.getAttribute('aria-pressed') === 'true');
      out.forEach(function (k) { if (typeof k.label === 'function') k.label = k.label(); });
      return out;
    },
    exit: function () { var T = window.MinestTypeWorkshop; if (T && T.close) { T.close(); return true; } return false; }
  }, {
    // Philosophers' Island (philosophers-island/philosophers.html in the philosophy overlay): 罗盘, and the folds of its
    // quest card and its bottom-right panel (the cinematic's 跳过 and the first-run guide stay: they pass)
    id: 'island', host: '.mn-phil', match: function (h) { var f = h.querySelector('iframe'); return !!(f && /philosophers-island\//.test(f.src)); },
    hide: '#compass-top-btn, #zs-fold, .q-fold',
    keys: function (d) {
      var out = [], add = function (id, el, label, icon) { if (el) out.push({ id: id, el: el, label: label, icon: icon }); };
      var c = d.getElementById('compass-top-btn');
      add('compass', c, c ? '罗盘 · ' + c.textContent.replace(/[^0-9/ ]/g, '').trim() : '罗盘', svgUse('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>'));
      add('quest', d.querySelector('.q-fold'), '任务卡 · 收起 / 展开', svgUse('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h5"/>'));
      add('panel', d.getElementById('zs-fold'), '面板 · 收起 / 展开', svgUse('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 14h18"/>'));
      return out;
    },
    exit: function () { return philClose(); }
  }, {
    // the Thinking Lab's models (philosophy/models/*.html in the philosophy overlay): a model's ← 总目录 is the Dock's ‹,
    // 收起 / 展开原文 and ↺ 重置本关 are Dock keys (its stage tabs stay: they are the model)
    id: 'lab', host: '.mn-phil', match: function (h) { var f = h.querySelector('iframe'); return !!(f && /philosophy\/models\//.test(f.src)); },
    hide: '[data-mn-du-hide]',
    keys: function (d) {
      var out = [];
      [].forEach.call(d.querySelectorAll('button'), function (b) {
        var t = b.textContent.replace(/\s+/g, ' ').trim(), id = null, label, icon;
        if (/^←\s*总目录/.test(t)) { b.setAttribute('data-mn-du-hide', ''); return; }
        if (/^(收起|展开)原文/.test(t)) { id = 'src'; label = t.replace(/\s*\(.*\)\s*$/, '') + ' · Sources'; icon = svgUse('<path d="M4 5h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-5a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h5z"/>'); }
        else if (/^↺\s*重置/.test(t)) { id = 'reset'; label = '重置本关 · Reset'; icon = svgUse('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'); }
        if (!id) return;
        b.setAttribute('data-mn-du-hide', ''); out.push({ id: id, el: b, label: label, icon: icon });
      });
      return out;
    },
    back: function (d) { var b = [].filter.call(d.querySelectorAll('button'), function (x) { return /^←\s*总目录/.test(x.textContent.trim()); })[0]; if (b) { b.click(); return true; } return false; },
    exit: function () { return philClose(); }
  }, {
    // Study Arcade (drawn in this page): its top-right row — Teacher · Join · Locker, background, End — and its ✕
    id: 'arcade', host: 'body > .arcade', inline: true,
    hide: 'html.mn-sysbar:not(.student-mode) body > .arcade .ar-top .ar-btn',
    keys: function (a) {
      var out = [], add = function (id, el, label, icon) { if (el && !el.closest('[hidden]')) out.push({ id: id, el: el, label: label, icon: icon }); };
      add('teach', a.querySelector('.ar-top .mn-ar-te'), '老师开一局 · Host a live game', svgUse('<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/><path d="M17.5 4.5 20 3"/>'));
      add('join', a.querySelector('.ar-top .mn-ar-jo'), '加入实时游戏 · Join a live game', svgUse('<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5M15 12H3"/>'));
      add('locker', a.querySelector('.ar-top .mn-ar-lk'), '储物柜 · Locker', svgUse('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 3v18M9 10v2M15 10v2"/>'));
      add('bg', a.querySelector('.ar-top .ar-bgbtn'), '游戏背景 · Background', svgUse('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 9"/>'));
      var end = a.querySelector('.ar-top .ar-end'); if (end && end.offsetParent !== null || end && a.querySelector('.ar-top:not(.ar-top-idle)')) add('end', end, '结束本轮 · End the session', svgUse('<rect x="6" y="6" width="12" height="12" rx="2"/>'));
      return out;
    },
    exit: function (a) { var x = a.querySelector('.ar-x'); if (x) { x.click(); return true; } return false; }
  }];
  var sub = null, subG = null, subSig = '', subT = 0;
  function subOpen() {
    for (var i = 0; i < SUBS.length; i++) { var h = document.querySelector(SUBS[i].host); if (h && h.isConnected && (!SUBS[i].inline || getComputedStyle(h).display !== 'none') && (!SUBS[i].match || SUBS[i].match(h))) { var d = SUBS[i].inline ? h : frameDoc(h); if (d) return { s: SUBS[i], h: h, d: d }; } }
    return null;
  }
  function subStyle(o) {
    // a frame gets the style inside it; a sub-app drawn in this page gets one here (its selectors are scoped to it)
    var doc = o.s.inline ? document : o.d, sid = 'mn-du-sub-css' + (o.s.inline ? '-' + o.s.id : '');
    var st = doc.getElementById(sid);
    if (!st) { st = doc.createElement('style'); st.id = sid; (doc.head || doc.body).appendChild(st); }
    // the Dock lying along the bottom: the frame's own bottom rows sit just above it
    var dk = dock(), lift = '';
    if (dk && o.s.lift) { var r = dk.getBoundingClientRect(); if (r.width > r.height && r.top > innerHeight * .6) lift = o.s.lift.map(function (l) { return l[0] + ' { bottom: ' + Math.round(innerHeight - r.top + 8 + l[1]) + 'px !important; }'; }).join('\n'); }
    var css = o.s.hide + ' { display: none !important; }\n' + lift;
    if (st.textContent !== css) st.textContent = css;
  }
  function subSync() {
    var o = subOpen();
    R.classList.toggle('mn-du-subopen', !!o);
    if (!o) { if (subG) { subG.remove(); subG = null; subSig = ''; } sub = null; if (subT) { clearInterval(subT); subT = 0; } return; }
    sub = o; if (!subT) subT = setInterval(subSync, 500);
    subStyle(o);
    var ks = o.s.keys(o.d), sig = o.s.id + ':' + ks.map(function (k) { return k.id; }).join(',');
    if (sig !== subSig || !subG) {
      if (subG) subG.remove();
      subG = document.createElement('div'); subG.className = 'mn-du-sub'; subSig = sig;
      ks.forEach(function (k) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'mn-bapp mn-du-subkey';
        b.setAttribute('data-spatial-home-dock', ''); b.setAttribute('data-du-sub', k.id);
        b.setAttribute('aria-label', k.label); b.title = k.label; b.innerHTML = k.icon;
        b.addEventListener('click', function (e) {
          e.stopPropagation(); e.preventDefault();
          var cur = sub && sub.s.keys(sub.d).filter(function (x) { return x.id === k.id; })[0];
          if (cur && cur.el) cur.el.click(); setTimeout(subSync, 60);
        }, true);
        subG.appendChild(b);
      });
    }
    ks.forEach(function (k) {
      var b = subG.querySelector('[data-du-sub="' + k.id + '"]'); if (!b) return;
      b.classList.toggle('on', !!k.on); b.setAttribute('aria-pressed', k.on ? 'true' : 'false');
      if (b.getAttribute('aria-label') !== k.label) { b.setAttribute('aria-label', k.label); b.title = k.label; }
    });
    var d = dock();
    if (d) { var w = d.querySelector('.mn-sk-world'); if (subG.parentNode !== d) d.insertBefore(subG, w ? w.nextElementSibling : null); }
  }
  /* every other full-screen layer (学习地图, 时间线, 技能, 发现, 框架, 无尽卡片, 3D Type …): its own small ✕ Close and
     ‹ Back give way to the Dock's ✕ and ‹, which press them. Only the topmost layer, only plainly named close / back
     keys, and never where there is no Dock to take over (student pages). */
  var CLOSE_RE = /^(✕|×|✖|╳|close|关闭|close\s*·.*|关闭\s*·.*)$/i, BACK_RE = /^(‹|←|⟵|back|返回|back\s*·.*|返回\s*·.*|⟵\s*返回)$/i;
  function nameOf(b) { return (b.getAttribute('aria-label') || b.title || b.textContent || '').replace(/\s+/g, ' ').trim(); }
  function topLayer() {
    if (!document.body) return null;
    var W = innerWidth, H = innerHeight, best = null, bz = -1;
    [].forEach.call(document.body.children, function (e) {
      if (e.matches('.mn-bdock, script, style, link, #root, #mn-clun-splash, #mn-sh, .uv, .mn-phil, #mn-holo-lab, .mn-mtw, .mo-root, .arcade')) return;
      var cs = getComputedStyle(e); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .1) return;
      var r = e.getBoundingClientRect(); if (r.width < W * .85 || r.height < H * .85) return;
      var z = parseInt(cs.zIndex, 10) || 0; if (z >= bz) { bz = z; best = e; }
    });
    return best;
  }
  var ovl = null;
  function ovlKeys(layer) {
    var c = null, b = null, roots = [layer];
    [].forEach.call(layer.querySelectorAll('iframe'), function (f) { try { if (f.contentDocument && f.contentDocument.body) roots.push(f.contentDocument.body); } catch (e) {} });
    roots.forEach(function (rt) {
      [].forEach.call(rt.querySelectorAll('button, [role=button]'), function (x) {
        var r = x.getBoundingClientRect(); if (!x.hasAttribute('data-mn-docked') && (!r.width || r.width > 120 || r.height > 70)) return;
        var n = nameOf(x);
        if (!c && CLOSE_RE.test(n)) c = x; else if (!b && BACK_RE.test(n)) b = x;
      });
    });
    return { close: c, back: b };
  }
  function ovlSync() {
    var student = R.classList.contains('student-mode'), L = student || !dock() ? null : topLayer();
    if (ovl && ovl.layer !== L) { [ovl.close, ovl.back].forEach(function (x) { if (x) x.removeAttribute('data-mn-docked'); }); ovl = null; }
    if (L) {
      var k = ovlKeys(L);
      if (k.close || k.back) {
        [k.close, k.back].forEach(function (x) { if (x && !x.hasAttribute('data-mn-docked')) { x.setAttribute('data-mn-docked', ''); x.style.setProperty('display', 'none', 'important'); } });
        ovl = { layer: L, close: k.close, back: k.back };
      }
    }
    R.classList.toggle('mn-du-ovl', !!ovl);
  }
  // ✕ / ‹ in the Dock leave the sub-app / layer the way its own 返回 / ✕ did (before the Dock asks anything else)
  document.addEventListener('click', function (e) {
    var k = e.target && e.target.closest && e.target.closest('.mn-bdock .mn-sk-close, .mn-bdock .mn-sk-back');
    if (!k) return;
    // the My World input (⌘K, tools/toolkit/omni.js): ‹ folds the open card away (then closes), ✕ closes
    var O = window.MinestOmni, mo = document.querySelector('.mo-root');
    if (O && O.isOpen && O.isOpen() && mo) {
      e.stopImmediatePropagation(); e.preventDefault();
      var pc = mo.querySelector('.mo-pclose');
      if (k.classList.contains('mn-sk-back') && mo.classList.contains('has-panel') && pc) pc.click(); else O.close();
      return;
    }
    var o = subOpen();
    if (o && o.s.exit(o.d)) { e.stopImmediatePropagation(); e.preventDefault(); setTimeout(subSync, 400); return; }
    ovlSync();
    if (ovl && ovl.layer.isConnected) {
      var isBack = k.classList.contains('mn-sk-back'), t = isBack ? (ovl.back || ovl.close) : (ovl.close || ovl.back);
      if (t) { e.stopImmediatePropagation(); e.preventDefault(); t.click(); setTimeout(ovlSync, 400); }
    }
  }, true);
  var t = 0;
  function tick() { if (t) return; t = setTimeout(function () { t = 0; refresh(); hookIn(); subSync(); ovlSync(); }, 80); }
  function start() { refresh(); hookIn(); if (window.MutationObserver) new MutationObserver(tick).observe(document.body, { childList: true, subtree: true }); setTimeout(hookIn, 1500); setInterval(ovlSync, 1200); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.MinestDockUnify = { refresh: function () { refresh(); subSync(); } };
})();
