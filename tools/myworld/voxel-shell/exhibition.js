/* 74 · exhibition for the engine worlds (as Santorini's ui/world-displays.js / world-museum.js): every registered building (world.buildings,
   see registry.js) with a door has one display slot beside it, a framed card board on the wall. A slot shows a card of My World's board
   (by reference "<list id>/<card id>", the cards are never copied); the console's 陈列 tool puts a card into a slot, takes it out, and
   shows what is on show.
   · The record { s: { <building id>: "<list id>/<card id>" } } is kept in localStorage `minest.world.<id>.disp.v1` (this device only),
     saved at once, replayed when the world is ready. A slot follows its building when the building editor moves, turns or deletes it.
   · The cards come from My World (window.MinestAI, or the parent page's when the world runs in an iframe); nothing in the world's blocks is changed.
   The pure part (slot geometry, record, card index) also loads in node: MinestWorldExhibit.pure. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  if (root.MinestWorldExhibit) return;
  var me = typeof document !== 'undefined' && document.currentScript ? document.currentScript : null;
  var ID = (me && me.getAttribute('data-world')) || '', eng = null, rec = { s: {} }, pane = null, msg = '', sel = null, group = null, shown = {}, sigAll = '', texCache = {};

  /* ---------------------------------------------------------------- pure */
  function key() { return 'minest.world.' + ID + '.disp.v1'; }
  function norm(r) {   // a record of "building id -> card reference" strings only
    var s = {};
    Object.keys((r && r.s) || {}).forEach(function (id) { var v = r.s[id]; if (typeof v === 'string' && v && v.length < 200) s[String(id).slice(0, 24)] = v; });
    return { s: s };
  }
  function slotBuildings(w) {   // the buildings that carry a slot: the enterable ones; a world with fewer than 6 of them gives every building one
    var all = ((w && w.buildings) || []).filter(function (b) { return !b.gone; });
    var doors = all.filter(function (b) { return b.enter && b.door; });
    return doors.length >= 6 ? doors : all;
  }
  function slotFor(b) {   // where the board hangs: beside the door, on the wall it is in; facing out. { x, y, z, ox, oz }
    var cx = (b.x0 + b.x1 + 1) / 2, cz = (b.z0 + b.z1 + 1) / 2, hw = (b.x1 - b.x0 + 1) / 2, hd = (b.z1 - b.z0 + 1) / 2;
    var d = b.door ? [b.door[0] + 0.5, b.door[2] + 0.5] : [cx, b.z1 + 1.5];
    var ex = (d[0] - cx) / Math.max(1, hw), ez = (d[1] - cz) / Math.max(1, hd), ox = 0, oz = 0;
    if (Math.abs(ex) > Math.abs(ez)) ox = ex >= 0 ? 1 : -1; else oz = ez >= 0 ? 1 : -1;
    var sx = oz ? 1 : 0, sz = ox ? 1 : 0;   // sideways along the wall
    var wall = ox ? (ox > 0 ? b.x1 + 1 : b.x0) : (oz > 0 ? b.z1 + 1 : b.z0);
    var along = ox ? d[1] : d[0], lo = ox ? b.z0 : b.x0, hi = ox ? b.z1 + 1 : b.x1 + 1;
    var side = along + 2.2 <= hi - 0.8 ? 2.2 : -2.2;   // right of the door, or left when the wall ends there
    var a = Math.max(lo + 1, Math.min(hi - 1, along + side));
    return { x: ox ? wall + ox * 0.08 : a, y: (b.door ? b.door[1] : b.y) + 2.2, z: oz ? wall + oz * 0.08 : a, ox: ox, oz: oz, sx: sx, sz: sz };
  }
  function cardsOf(board) {   // [{ ref, title, list, color, text }] of one board, as My World counts its lists
    var out = [], PAL = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];
    ((board && board.columns) || []).forEach(function (col, i) {
      if (!col || col.archived) return;
      var color = /^#[0-9a-f]{6}$/i.test(col.color || '') ? col.color : PAL[i % PAL.length];
      (col.cards || []).forEach(function (c) {
        if (!c || !c.id || c.archived) return;
        out.push({ ref: col.id + '/' + c.id, id: c.id, title: String(c.title || c.term || '卡片'), list: String(col.title || ''), color: color, text: String(c.meaning || c.desc || c.text || '') });
      });
    });
    return out;
  }
  function pending(r, w) {   // the record with only the slots whose building exists (a deleted building keeps its card for when it is restored)
    var ids = {}; ((w && w.buildings) || []).forEach(function (b) { ids[b.id] = 1; });
    var s = {}; Object.keys(r.s).forEach(function (id) { if (ids[id]) s[id] = r.s[id]; });
    return { s: s };
  }

  /* ---------------------------------------------------------------- storage and cards */
  function storage() { try { return root.localStorage || null; } catch (e) { return null; } }
  function save() { var ls = storage(); try { if (ls) ls.setItem(key(), JSON.stringify({ v: 1, s: rec.s })); } catch (e) {} }
  function load() {
    var ls = storage(), t = null; try { t = ls && ls.getItem(key()); } catch (e) {}
    rec = { s: {} }; if (!t) return;
    try { rec = norm(JSON.parse(t)); } catch (e) { rec = { s: {} }; }
  }
  function board() {
    var hosts = [root]; try { if (root.parent && root.parent !== root) hosts.push(root.parent); } catch (e) {}
    for (var i = 0; i < hosts.length; i++) {
      try { var A = hosts[i].MinestAI; if (A) { var b = (A.board && A.board()) || (A.boards && A.boards()[0]); if (b) return b; } } catch (e) {}
    }
    return null;
  }
  function cards() { return cardsOf(board()); }
  function cardOf(ref) { var l = cards(); for (var i = 0; i < l.length; i++) if (l[i].ref === ref || l[i].id === String(ref).split('/').pop()) return l[i]; return null; }
  function world() { return eng && eng.world; }
  function find(id) { var w = world(); return (w && w.buildings && w.buildings.filter(function (b) { return b.id === id; })[0]) || null; }

  /* ---------------------------------------------------------------- the boards in the world */
  function wrap(g, text, x, y, maxW, lh, maxLines) {
    var line = '', n = 0, chars = Array.from(String(text || ''));
    for (var i = 0; i < chars.length && n < maxLines; i++) {
      if (g.measureText(line + chars[i]).width > maxW) { g.fillText(line, x, y + n * lh); n++; line = ''; }
      line += chars[i];
    }
    if (line && n < maxLines) g.fillText(line, x, y + n * lh);
  }
  function texture(T, c) {
    var k = c.ref + '|' + c.title + '|' + c.color + '|' + c.text.slice(0, 60);
    if (texCache[k]) return texCache[k];
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; var g = cv.getContext('2d');
    g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, 256, 192); g.fillStyle = c.color; g.fillRect(0, 0, 256, 28);
    g.fillStyle = '#fff'; g.font = 'bold 15px system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText(c.list.slice(0, 22), 10, 15);
    g.fillStyle = '#1d2433'; g.textBaseline = 'alphabetic'; g.font = 'bold 20px system-ui, sans-serif'; wrap(g, c.title, 10, 58, 236, 24, 2);
    g.fillStyle = '#4a5568'; g.font = '14px system-ui, sans-serif'; wrap(g, c.text, 10, 116, 236, 19, 3);
    var t = new T.CanvasTexture(cv); texCache[k] = t; return t;
  }
  function frame(T, id, b, c) {
    var s = slotFor(b), g = new T.Group();
    var back = new T.Mesh(new T.BoxGeometry(1.9, 1.45, 0.08), new T.MeshLambertMaterial({ color: 0x6b4a2b })); g.add(back);
    var face = new T.Mesh(new T.PlaneGeometry(1.7, 1.275), new T.MeshBasicMaterial({ map: texture(T, c) })); face.position.z = 0.05; g.add(face);
    g.position.set(s.x, s.y, s.z); g.rotation.y = Math.atan2(s.ox, s.oz); g.userData = { id: id, ref: c.ref, sig: [s.x, s.y, s.z].join(',') };
    return g;
  }
  function sync() {
    var T = root.THREE, w = world(), flat = !!(eng && eng.pocket && eng.pocket.show);   // a flat drawing (Staubbach) pins its cards in the page instead
    if ((!T && !flat) || !eng || (!eng.scene && !flat) || !w || typeof document === 'undefined') return;
    if (!group && !flat) { group = new T.Group(); group.name = 'minest-exhibit'; eng.scene.add(group); }
    var live = {}, list = cards();
    var sig = JSON.stringify(rec.s) + '|' + w.buildings.map(function (b) { return b.id + ':' + b.x0 + ',' + b.z0 + ',' + b.y + (b.gone ? 'x' : ''); }).join(';') + '|' + list.length;
    if (sig === sigAll) return; sigAll = sig;
    if (flat) {
      var pins = [];
      slotBuildings(w).forEach(function (b) { var ref = rec.s[b.id], cd = ref && cardOf(ref); if (!cd) return; var sl = slotFor(b); pins.push({ id: b.id, x: sl.x, y: sl.y, z: sl.z, card: cd }); });
      eng.pocket.show(pins); return;
    }
    slotBuildings(w).forEach(function (b) {
      var ref = rec.s[b.id], c = ref && cardOf(ref); if (!c) return;
      live[b.id] = 1;
      var cur = shown[b.id], s = slotFor(b);
      if (cur && cur.userData.ref === c.ref && cur.userData.sig === [s.x, s.y, s.z].join(',') && cur.userData.t === c.title + c.text) return;
      if (cur) { group.remove(cur); }
      var g = frame(T, b.id, b, c); g.userData.t = c.title + c.text; shown[b.id] = g; group.add(g);
    });
    Object.keys(shown).forEach(function (id) { if (!live[id]) { group.remove(shown[id]); delete shown[id]; } });
  }

  /* ---------------------------------------------------------------- api */
  function say(t) { msg = t || ''; paint(); }
  var api = {
    pure: { norm: norm, slotFor: slotFor, slotBuildings: slotBuildings, cardsOf: cardsOf, pending: pending },
    slots: function () {   // [{ id, name, ref, card }] of every building that carries a slot
      var w = world(); return slotBuildings(w).map(function (b) { var ref = rec.s[b.id] || null; return { id: b.id, name: b.name, ref: ref, card: ref ? cardOf(ref) : null }; });
    },
    cards: cards,
    select: function (id) { sel = id && find(id) ? id : null; paint(); return sel; },
    selected: function () { return sel; },
    put: function (ref, id) {   // a card onto a slot (the selected one by default)
      id = id || sel; var b = id && find(id); if (!b) { say('先选一栋建筑的展位'); return false; }
      if (!slotBuildings(world()).some(function (x) { return x.id === b.id; })) { say('这栋建筑没有展位'); return false; }
      var c = cardOf(ref); if (!c) { say('找不到这张卡片'); return false; }
      rec.s[b.id] = c.ref; save(); sync(); say('「' + c.title + '」陈列在「' + b.name + '」'); return true;
    },
    clear: function (id) {
      id = id || sel; if (!id || !rec.s[id]) { say('这个展位是空的'); return false; }
      delete rec.s[id]; save(); sync(); say('已撤下'); return true;
    },
    clearAll: function () { if (!Object.keys(rec.s).length) { say('没有陈列'); return false; } rec = { s: {} }; save(); sync(); say('已全部撤下'); return true; },
    state: function () { return JSON.parse(JSON.stringify(rec)); },
    count: function () { return Object.keys(pending(rec, world())).length; },
    message: function () { return msg; },
    bind: function (engine, id) { if (group && group.parent && group.parent.remove) group.parent.remove(group); eng = engine; if (id) ID = id; group = null; shown = {}; sigAll = ''; sel = null; load(); try { sync(); } catch (e) {} return api; },
    refresh: function () { try { sync(); } catch (e) {} },   // the closed worlds call it after the building editor changed something
    version: '74.1'
  };

  /* ---------------------------------------------------------------- UI (the 陈列 tool of the console) */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function paint() {
    if (!pane) return;
    var sl = api.slots(), list = cards(), b = sel && find(sel), html;
    var m = pane.querySelector('#oia-exh-msg'); if (m) m.textContent = msg;
    var h = pane.querySelector('#oia-exh-sel'); if (h) h.textContent = b ? '展位：' + b.name + (rec.s[b.id] ? ' · 陈列中' : ' · 空') : (sl.length + ' 个展位 · 先选一个');
    var rows = pane.querySelector('#oia-exh-slots');
    if (rows) {
      html = sl.slice(0, 40).map(function (s) { return '<button data-exh-slot="' + esc(s.id) + '"' + (s.id === sel ? ' class="on"' : '') + '>' + esc(s.name) + (s.card ? ' · ' + esc(s.card.title.slice(0, 8)) : '') + '</button>'; }).join('');
      if (rows.__html !== html) { rows.innerHTML = html; rows.__html = html; }
    }
    var cl = pane.querySelector('#oia-exh-cards');
    if (cl) {
      html = list.length ? list.slice(0, 60).map(function (c) { return '<button data-exh-card="' + esc(c.ref) + '" title="' + esc(c.list) + '">' + esc(c.title.slice(0, 14)) + '</button>'; }).join('') : '<p class="camera-help">My World 里还没有卡片 · 先在看板里建几张</p>';
      if (cl.__html !== html) { cl.innerHTML = html; cl.__html = html; }
    }
    pane.querySelectorAll('[data-exh]').forEach(function (e) { var a = e.getAttribute('data-exh'); if (a === 'clear') e.disabled = !(b && rec.s[b.id]); else if (a === 'clearAll') e.disabled = !Object.keys(rec.s).length; });
  }
  api.markup = function () {
    return '<h3>陈列</h3><p id="oia-exh-sel" role="status"></p><p class="camera-help">每栋可进入的建筑门边有一个展位 · 选展位，再点一张卡片放上去</p>' +
      '<div id="oia-exh-slots" class="o71-places"></div><div id="oia-exh-cards" class="o71-places"></div>' +
      '<div class="camera-actions"><button data-exh="clear">撤下</button><button data-exh="clearAll">全部撤下</button></div><p class="camera-help" id="oia-exh-msg"></p>';
  };
  api.mount = function (el) {
    pane = el; if (!el.querySelector('#oia-exh-sel')) el.innerHTML = api.markup();
    if (!el.__exh) {
      el.__exh = 1;
      el.addEventListener('click', function (e) {
        var s = e.target.closest('[data-exh-slot]'); if (s) { e.stopPropagation(); api.select(s.getAttribute('data-exh-slot')); return; }
        var c = e.target.closest('[data-exh-card]'); if (c) { e.stopPropagation(); api.put(c.getAttribute('data-exh-card')); return; }
        var b = e.target.closest('[data-exh]'); if (!b || b.disabled) return; e.stopPropagation();
        var a = b.getAttribute('data-exh'); if (a === 'clear') api.clear(); else if (a === 'clearAll') api.clearAll();
      });
    }
    paint();
  };

  if (typeof document !== 'undefined' && document.body && !root.__bldManual) {
    var tries = 0, iv = setInterval(function () {
      var s = root.__voxel;
      if (s && s.world && s.world.buildings && s.world.buildings.length) {
        clearInterval(iv); api.bind(s, ID);
        setInterval(function () { if (document.hidden || root.__voxelPaused) return; try { sync(); } catch (e) {} }, 800);   // follows the building editor and the board
      } else if (++tries > 600) clearInterval(iv);
    }, 250);
  }
  root.MinestWorldExhibit = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})();
