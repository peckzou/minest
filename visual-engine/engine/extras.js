/* Minest Visual Engine — what it borrows from Minest and does not carry itself, fetched when first asked for:
     fx          tools/fx-71/card-fx.js + fx.css — the board's Card FX (holo · float · wave), as they are
     coverflow   tools/cover-modes/cover-modes.js (+ rolodex.js, glass-widgets.js, explode.js) — the 3D Cover engine
                 and its thirteen modes, as they are. It reads MinestAI.board() and MinestImageViews, which Minest
                 itself provides; here they are stand-ins that hand it the engine's Items as a board
                 (the way cards-2/v2-data.js does it).
     views       tools/image-views/source/image-views.css — the look of Minest's Photos grid and Pins. (Its script is
                 a React view of the app and cannot run in a plain page; the two layouts are laid out by render.js.)
   MinestVisualEngine.extras = { has(kind), load(kind) → Promise<bool>, missing() → [kinds not here], coverBoard(items) }
   A kind that cannot be fetched (offline, not deployed) stays missing; the engine then falls back and says so. */
(function () {
  'use strict';
  var VE = window.MinestVisualEngine;
  if (!VE || VE.extras) return;
  var ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  var state = { fx: 0, coverflow: 0, views: 0 }, pending = {}, board = null, onPick = null;   /* 0 not asked · 1 here · -1 could not be fetched */

  function script(path) {
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = ROOT + path; s.onload = ok; s.onerror = function () { s.remove(); no(new Error(path)); }; document.head.appendChild(s); });
  }
  function sheet(path) {
    return new Promise(function (ok, no) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ROOT + path; l.onload = ok; l.onerror = function () { l.remove(); no(new Error(path)); }; document.head.appendChild(l); });
  }
  function chain(paths) { return paths.reduce(function (p, x) { return p.then(function () { return script(x); }); }, Promise.resolve()); }

  /* Items as the board the Cover Flow engine reads: one column per group, a card per Item */
  function coverBoard(items, name) {
    var cols = [], by = {};
    items.forEach(function (it) {
      var g = it.groupId || '未分组'; if (!by[g]) cols.push(by[g] = { id: 've-col-' + cols.length, title: g, cards: [] });
      by[g].cards.push({ id: it.id, title: it.title, desc: it.subtitle || '', labels: [], image: it.assets && it.assets[0] ? it.assets[0] : '' });
    });
    return { id: 've-board-' + items.length + '-' + (items[0] ? items[0].id : ''), title: name || 'Visual Engine', columns: cols };
  }
  function standIns() {
    if (!window.MinestAI) window.MinestAI = { board: function () { return board; }, boards: function () { return board ? [board] : []; } };
    if (!window.MinestImageViews) window.MinestImageViews = {
      cards: function (b) { var out = []; ((b && b.columns) || []).forEach(function (c) { (c.cards || []).forEach(function (k) { out.push(Object.assign({ columnTitle: c.title, columnId: c.id }, k)); }); }); return out; },
      image: function (c) { return { thumb: (c && c.image) || '', full: (c && c.image) || '' }; },
      select: function (boardId, cardId) { if (onPick) onPick(cardId); }
    };
    window.__cmStandalone = 1;   /* the engine draws 3D 封面 itself, as on cards-2 */
  }

  var LOAD = {
    fx: function () { return sheet('tools/fx-71/fx.css').then(function () { return script('tools/fx-71/card-fx.js'); }).then(function () { return !!window.MinestCardFX; }); },
    coverflow: function () {
      standIns();
      return chain(['tools/cover-modes/rolodex.js', 'tools/cover-modes/glass-widgets.js', 'tools/cover-modes/cover-modes.js', 'tools/cover-modes/explode.js']).then(function () { return !!window.MinestCoverModes; });
    },
    views: function () { return sheet('tools/image-views/source/image-views.css').then(function () { return true; }); }
  };

  VE.extras = {
    kinds: ['fx', 'coverflow', 'views'],
    has: function (kind) { return state[kind] === 1; },
    load: function (kind) {
      if (state[kind] === 1) return Promise.resolve(true);
      if (!LOAD[kind]) return Promise.resolve(false);
      return pending[kind] || (pending[kind] = LOAD[kind]().then(function (ok) { state[kind] = ok ? 1 : -1; return !!ok; }, function () { state[kind] = -1; return false; }).then(function (ok) { delete pending[kind]; return ok; }));
    },
    missing: function () { return this.kinds.filter(function (k) { return state[k] !== 1; }); },
    /* what a preset needs beyond the engine itself */
    needs: function (p) {
      var out = [], l = VE.find('layout', p.layout), m = VE.find('motion', p.motion);
      if (l && l.tier === 'engine') out.push('coverflow'); if (l && l.tier === 'view') out.push('views'); if (m && m.tier === 'fx') out.push('fx');
      return out;
    },
    coverBoard: coverBoard,
    setBoard: function (b, pick) { board = b; onPick = pick || null; }
  };
})();
