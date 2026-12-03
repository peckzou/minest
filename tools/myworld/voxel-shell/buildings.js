/* 71 · the building standard for the engine worlds (Bibury, Downton, Neuschwanstein, Hallstatt, Venice), as in Santorini:
   world.buildings (registry, see registry.js) + a whole-building editor over it: select, move 1 block, rotate 90, delete, restore,
   undo / redo (60 steps), reset the original scene / restore the edits made before the reset, autosave.
   How it works (the pattern of tools/santorini-68/oiabld68.js; the engine and My World are not rewritten):
   · The generated world is deterministic. The record  { m: { <building id>: { dx, dz, rot, gone } }, n }  is kept in
     localStorage `minest.world.<id>.bld.v1` only (edits stay on this device; nothing is sent to My World).
   · Every change puts the world back to its generated state (every touched block is remembered), then replays the record:
     the building is cut out of its footprint (from its floor level up) and pasted at its new place, turned and moved with the
     lamps, seats, doors, chimneys and landmarks that belong to it. Building ids stay stable, so a record always finds its building.
   · Nothing is changed without a check first (inside the world, no water, no steep slope, not into another building or a landmark).
   Not moved: wall plants and murals, pots and flags (they are meshes the engine builds once at boot), the minimap colours. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  if (root.MinestWorldBld) return;
  var me = typeof document !== 'undefined' ? document.currentScript : null;
  var ID = (me && me.getAttribute('data-world')) || '', DEPTH = 60, EDGE = 3;
  var eng = null, rec = { m: {}, n: 0 }, stash = null, undo = [], redo = [], sel = null, msg = '';
  var bOrig = {}, B0 = null, G0 = null, E0 = null, I0 = null, lastSig = null, hl = null, pane = null;
  var LISTS = ['lamps', 'seats', 'chimneys', 'doors', 'interList', 'landmarks', 'flags'];
  var FACES = ['n', 'e', 's', 'w'];

  function key() { return 'minest.world.' + ID + '.bld.v1'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function norm(r) {   // a record without empty entries, so "nothing changed" is always the same record
    var m = {};
    Object.keys((r && r.m) || {}).forEach(function (id) {
      var s = r.m[id], o = { dx: s.dx | 0, dz: s.dz | 0, rot: (s.rot | 0) & 3 };
      if (s.gone) o.gone = 1;
      if (o.dx || o.dz || o.rot || o.gone) m[id] = o;
    });
    return { m: m, n: (r && r.n) | 0 };
  }
  function world() { return eng && eng.world; }
  function storage() { try { return root.localStorage || null; } catch (e) { return null; } }
  function save() {
    var ls = storage(), data = { v: 1, m: rec.m, n: rec.n, stash: stash };
    try { if (ls) ls.setItem(key(), JSON.stringify(data)); } catch (e) {}
  }
  function load() {
    var ls = storage(), t = null;
    try { t = ls && ls.getItem(key()); } catch (e) {}
    if (!t) return;
    try { var d = JSON.parse(t); rec = norm(d); stash = d.stash ? norm(d.stash) : null; } catch (e) { rec = { m: {}, n: 0 }; }
  }

  /* ---------------------------------------------------------------- the world: cut / paste */
  function top(w, x, z) { for (var y = w.H - 1; y >= 0; y--) { var b = w.blocks[w.idx(x, y, z)]; if (b !== 0 && b !== w.B.FLOWER) return y + 1; } return 0; }
  function setRec(w, x, y, z, id, c, cols) {
    if (!w.inb(x, y, z)) return;
    var i = w.idx(x, y, z);
    if (!(i in bOrig)) bOrig[i] = [w.blocks[i], w.cols[i]];
    w.blocks[i] = id; w.cols[i] = c || 0; cols[x + w.W * z] = 1;
  }
  function snapshot(w, b) {
    var cells = [], maxY = 0;
    for (var y = b.y; y < Math.min(w.H, b.y + 45); y++) for (var z = b.z0; z <= b.z1; z++) for (var x = b.x0; x <= b.x1; x++) {
      var i = w.idx(x, y, z), id = w.blocks[i]; if (id === 0) continue;
      cells.push([x - b.x0, y - b.y, z - b.z0, id, w.cols[i]]); if (y - b.y > maxY) maxY = y - b.y;
    }
    return { w: b.x1 - b.x0 + 1, d: b.z1 - b.z0 + 1, cells: cells, maxY: maxY };
  }
  function rotCell(rx, rz, sw, sd, r) { return r === 0 ? [rx, rz] : r === 1 ? [sd - 1 - rz, rx] : r === 2 ? [sw - 1 - rx, sd - 1 - rz] : [rz, sw - 1 - rx]; }
  function rotPt(u, v, sw, sd, r) { return r === 0 ? [u, v] : r === 1 ? [sd - v, u] : r === 2 ? [sw - u, sd - v] : [v, sw - u]; }
  function dims(sn, r) { return (r & 1) ? [sn.d, sn.w] : [sn.w, sn.d]; }

  function capture(w) {   // once: the generated state of everything an edit can touch
    if (B0) return;
    B0 = w.buildings.map(function (b) { return Object.assign({}, b, { door: b.door ? b.door.slice() : null }); });
    G0 = new Uint8Array(w.W * w.D);   // the generated ground height per column; under a movable building: its floor level
    for (var z = 0; z < w.D; z++) for (var x = 0; x < w.W; x++) G0[x + w.W * z] = Math.min(255, top(w, x, z));
    B0.forEach(function (b) { if (b.movable) for (var zz = b.z0; zz <= b.z1; zz++) for (var xx = b.x0; xx <= b.x1; xx++) G0[xx + w.W * zz] = b.y; });
    B0.forEach(function (b) {
      var cx = (b.x0 + b.x1) >> 1, cz = (b.z0 + b.z1) >> 1, i = w.idx(cx, b.y - 1, cz);
      b.plinth = w.inb(cx, b.y - 1, cz) && w.blocks[i] ? [w.blocks[i], w.cols[i]] : [w.B.STONE || w.B.RUBBLE || 1, 0];
    });
    E0 = [];
    LISTS.forEach(function (name) { (w[name] || []).forEach(function (el) { if (el && typeof el === 'object') E0.push({ el: el, o: clone(el) }); }); });
    I0 = w.inter && w.inter.forEach ? Array.from(w.inter.entries()) : null;
  }
  function putBack(el, o) {   // an element back to the copy of how it was generated, in place (the engine holds on to the object)
    var c = clone(o);
    if (Array.isArray(el)) { for (var i = 0; i < c.length; i++) el[i] = c[i]; return; }
    Object.keys(el).forEach(function (k) { if (!(k in c)) delete el[k]; });
    Object.keys(c).forEach(function (k) { el[k] = c[k]; });
  }
  function revert(w) {
    var cols = {};
    Object.keys(bOrig).forEach(function (k) { var i = +k, o = bOrig[k]; w.blocks[i] = o[0]; w.cols[i] = o[1]; cols[(i % w.W) + w.W * (Math.floor(i / w.W) % w.D)] = 1; });
    bOrig = {};
    E0.forEach(function (e) { putBack(e.el, e.o); });
    if (I0) { w.inter.clear(); I0.forEach(function (p) { w.inter.set(p[0], p[1]); }); }
    w.buildings.forEach(function (b, n) { var o = B0[n]; Object.keys(o).forEach(function (k) { if (k !== 'plinth') b[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; }); delete b.gone; });
    return cols;
  }
  function refreshTop(w, cols) {
    Object.keys(cols).forEach(function (k) {
      var i = +k, x = i % w.W, z = Math.floor(i / w.W), t = top(w, x, z);
      if (w.hm) w.hm[i] = Math.min(255, t);
      if (w.topH && t > 0) { w.topH[i] = t - 1; var j = w.idx(x, t - 1, z); if (w.topB) w.topB[i] = w.blocks[j]; if (w.topC) w.topC[i] = w.cols[j]; }
      if (eng.markDirty) eng.markDirty(x, z);
    });
  }

  function planFor(w, r) {   // dry run of the footprints a record gives (nothing is changed): id -> box or null
    var res = {};
    B0.forEach(function (b) {
      var s = r.m[b.id]; if (!s) { res[b.id] = { x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1 }; return; }
      if (s.gone && !s.dx && !s.dz && !(s.rot & 3)) { res[b.id] = null; return; }
      var sw = b.x1 - b.x0 + 1, sd = b.z1 - b.z0 + 1, d = (s.rot & 1) ? [sd, sw] : [sw, sd], x0 = b.x0 + (s.dx || 0), z0 = b.z0 + (s.dz || 0);
      res[b.id] = { x0: x0, z0: z0, x1: x0 + d[0] - 1, z1: z0 + d[1] - 1, gone: !!s.gone };
    });
    return res;
  }
  function validate(w, r, id) {   // true, or a short reason in Chinese
    var s = r.m[id]; if (!s || s.gone) return true;
    var plan = planFor(w, r), me = plan[id]; if (!me) return true;
    if (me.x0 < EDGE || me.z0 < EDGE || me.x1 > w.W - 1 - EDGE || me.z1 > w.D - 1 - EDGE) return '到边了';
    for (var oid in plan) {
      var o = plan[oid]; if (oid === id || !o || o.gone) continue;
      if (me.x0 <= o.x1 + 1 && me.x1 >= o.x0 - 1 && me.z0 <= o.z1 + 1 && me.z1 >= o.z0 - 1) return '和别的建筑太近';
    }
    var lo = 999, hi = 0, wet = w.WATER_Y == null ? -1 : w.WATER_Y + 1;
    for (var z = me.z0; z <= me.z1; z++) for (var x = me.x0; x <= me.x1; x++) {
      var t = G0[x + w.W * z]; lo = Math.min(lo, t); hi = Math.max(hi, t);
      if (t <= wet || (w.B.WATER && t > 0 && w.blocks[w.idx(x, t - 1, z)] === w.B.WATER)) return '那里是水';
    }
    if (hi - lo > 3) return '坡太陡';
    return true;
  }

  function movePoint(o, b, sn, tx, tz, r, dy) {   // a continuous point of the old place to the new place
    var p = rotPt(o[0] - b.x0, o[1] - b.z0, sn.w, sn.d, r);
    return [tx + p[0], tz + p[1], o[2] + dy];
  }
  function inside(b, x, y, z) { return x >= b.x0 && x < b.x1 + 1 && z >= b.z0 && z < b.z1 + 1 && y >= b.y - 1 && y < b.y + 45; }
  function turnEntity(w, el, b, sn, tx, tz, r, dy, owner) {
    var A = Array.isArray(el), x = A ? el[0] : el.x, y = A ? el[1] : el.y, z = A ? el[2] : el.z;
    if (typeof x !== 'number' || typeof z !== 'number') return;
    var p = movePoint([x, z, y == null ? b.y : y], b, sn, tx, tz, r, dy);
    if (A) { el[0] = p[0]; el[1] = p[2]; el[2] = p[1]; } else { el.x = p[0]; if (y != null) el.y = p[2]; el.z = p[1]; if (typeof el.yaw === 'number') el.yaw -= r * Math.PI / 2; if (typeof el.face === 'string' && FACES.indexOf(el.face) >= 0) el.face = FACES[(FACES.indexOf(el.face) + r) & 3]; else if ((r & 1) && (el.face === 'x' || el.face === 'z')) el.face = el.face === 'x' ? 'z' : 'x'; }
    if (!A && el.tp) {   // a landmark's teleport
      ['p', 't'].forEach(function (k) { var a = el.tp[k]; if (!a) return; var q = movePoint([a[0], a[2], a[1]], b, sn, tx, tz, r, dy); a[0] = q[0]; a[1] = q[2]; a[2] = q[1]; });
      if (typeof el.top === 'number') el.top += dy;
    }
    if (!A && el.cells) {   // a door with its blocks: Hallstatt
      var old = el.cells.map(function (c) { return c.slice(); });
      el.cells = old.map(function (c) { var q = rotCell(c[0] - b.x0, c[2] - b.z0, sn.w, sn.d, r); return [tx + q[0], c[1] + dy, tz + q[1]]; });
      if (w.inter && I0) { var moved = []; old.forEach(function (c, i) { var k = w.idx(c[0], c[1], c[2]), v = w.inter.get(k); w.inter.delete(k); if (v) moved.push([w.idx(el.cells[i][0], el.cells[i][1], el.cells[i][2]), v]); }); moved.forEach(function (q) { w.inter.set(q[0], q[1]); }); }
    }
  }
  function hide(el) {   // an element of a deleted building: far away, so nothing finds it (restored in place with the world)
    if (Array.isArray(el)) { el[1] = -1000; return; }
    if (typeof el.y === 'number') el.y = -1000; else { el.hide = true; el.name = ''; }
    if (el.cells) el.cells.forEach(function (c) { c[1] = -1000; });
  }

  function applyRec(force) {
    var w = world(); if (!w || !w.buildings) return;
    capture(w);
    var sig = JSON.stringify(rec.m); if (sig === lastSig && !force) return; lastSig = sig;
    var cols = revert(w), m = rec.m, ids = Object.keys(m).filter(function (id) { return B0.some(function (b) { return b.id === id; }); });
    var byId = {}; B0.forEach(function (b) { byId[b.id] = b; });
    var snaps = {}; ids.forEach(function (id) { snaps[id] = snapshot(w, byId[id]); });
    ids.forEach(function (id) {   // cut
      var b = byId[id], sn = snaps[id];
      for (var y = b.y; y <= b.y + sn.maxY; y++) for (var z = b.z0; z <= b.z1; z++) for (var x = b.x0; x <= b.x1; x++) setRec(w, x, y, z, 0, 0, cols);
    });
    var place = {};
    ids.forEach(function (id) {   // paste
      var s = m[id], b = byId[id], sn = snaps[id], r = (s.rot || 0) & 3;
      if (s.gone) { place[id] = { gone: true }; return; }
      var d = dims(sn, r), tx = b.x0 + (s.dx || 0), tz = b.z0 + (s.dz || 0), base = b.y;
      if (s.dx || s.dz) { base = 0; for (var z = tz; z < tz + d[1]; z++) for (var x = tx; x < tx + d[0]; x++) base = Math.max(base, top(w, x, z)); }
      for (var z2 = tz; z2 < tz + d[1]; z2++) for (var x2 = tx; x2 < tx + d[0]; x2++) {
        var t = top(w, x2, z2);
        for (var y = t; y < base; y++) setRec(w, x2, y, z2, b.plinth[0], b.plinth[1], cols);
        for (var y2 = base; y2 < Math.min(w.H, Math.max(t, base) + 1); y2++) setRec(w, x2, y2, z2, 0, 0, cols);
      }
      sn.cells.forEach(function (c) { var p = rotCell(c[0], c[2], sn.w, sn.d, r); setRec(w, tx + p[0], base + c[1], tz + p[1], c[3], c[4], cols); });
      place[id] = { tx: tx, tz: tz, r: r, dy: base - b.y, base: base, d: d };
    });
    // what belongs to a building goes with it (each element belongs to the first building whose old footprint holds it)
    E0.forEach(function (e) {
      var o = e.o, A = Array.isArray(o), x = A ? o[0] : o.x, y = A ? o[1] : o.y, z = A ? o[2] : o.z;
      for (var i = 0; i < ids.length; i++) {
        var id = ids[i], b = byId[id]; if (!inside(b, x, y == null ? b.y : y, z)) continue;
        var pl = place[id], sn = snaps[id];
        if (pl.gone) hide(e.el); else turnEntity(w, e.el, b, sn, pl.tx, pl.tz, pl.r, pl.dy, id);
        return;
      }
    });
    w.buildings.forEach(function (b, n) {   // the registry follows
      var pl = place[b.id]; if (!pl) return;
      if (pl.gone) { b.gone = true; return; }
      var o = B0[n];
      b.x0 = pl.tx; b.z0 = pl.tz; b.x1 = pl.tx + pl.d[0] - 1; b.z1 = pl.tz + pl.d[1] - 1; b.y = pl.base;
      if (o.door) { var q = rotCell(o.door[0] - o.x0, o.door[2] - o.z0, o.x1 - o.x0 + 1, o.z1 - o.z0 + 1, pl.r); b.door = [pl.tx + q[0], o.door[1] + pl.dy, pl.tz + q[1]]; }
    });
    refreshTop(w, cols);
  }

  /* ---------------------------------------------------------------- edits */
  function say(t) { msg = t || ''; paint(); }
  function commit(mut, id, ok) {   // change the record, check it, keep it or take it back
    var w = world(); if (!w) return false; capture(w);
    var before = JSON.stringify({ m: rec.m, n: rec.n }), next = norm(rec); mut(next); next = norm(next);
    if (JSON.stringify({ m: next.m, n: next.n }) === before) { say('没有变化'); return false; }
    var why = id ? validate(w, next, id) : true;
    if (why !== true) { say('不能这样改：' + why); return false; }
    undo.push(before); if (undo.length > DEPTH) undo.shift(); redo.length = 0;
    next.n = (rec.n | 0) + 1; rec = next; applyRec(); save(); say(ok || '已修改 · 自动保存'); return true;
  }
  function entry(r, id) { return (r.m[id] = r.m[id] || { dx: 0, dz: 0, rot: 0 }); }
  function find(id) { var w = world(); return (w && w.buildings.filter(function (b) { return b.id === id; })[0]) || null; }
  function label(b) { return b ? b.name + ' · ' + b.id + (b.gone ? '（已删除）' : '') : '（没有选中）'; }
  function need() { if (!sel) { say('先点选一栋建筑'); return null; } var b = find(sel); if (!b) { say('先点选一栋建筑'); return null; } return b; }
  var api = {
    select: function (id) { sel = id && find(id) ? id : null; paint(); return sel; },
    selected: function () { return sel; },
    list: function () { var w = world(); return w ? w.buildings.filter(function (b) { return !b.gone; }) : []; },
    move: function (dx, dz) {
      var b = need(); if (!b) return false; if (!b.movable) { say('「' + b.name + '」是地标，不能移动'); return false; }
      if (b.gone) { say('先恢复这栋建筑'); return false; }
      return commit(function (r) { var s = entry(r, b.id); s.dx += dx; s.dz += dz; }, b.id, '「' + b.name + '」移动了一格');
    },
    rotate: function () {
      var b = need(); if (!b) return false; if (!b.movable) { say('「' + b.name + '」是地标，不能旋转'); return false; }
      if (b.gone) { say('先恢复这栋建筑'); return false; }
      return commit(function (r) { var s = entry(r, b.id); s.rot = ((s.rot | 0) + 1) & 3; }, b.id, '「' + b.name + '」旋转了 90°');
    },
    remove: function () {
      var b = need(); if (!b) return false; if (!b.movable) { say('「' + b.name + '」是地标，不能删除'); return false; }
      if (b.gone) { say('已经删除了 · 点「还原」可以恢复'); return false; }
      return commit(function (r) { entry(r, b.id).gone = 1; }, null, '已删除「' + b.name + '」 · ♻ 还原可以恢复');
    },
    restoreOne: function () {   // a deleted building comes back where it was; a moved one goes back to its generated place
      var b = need(); if (!b) return false; var s = rec.m[b.id];
      if (!s) { say('「' + b.name + '」没有修改'); return false; }
      if (s.gone) return commit(function (r) { delete r.m[b.id].gone; }, b.id, '已恢复「' + b.name + '」');
      return commit(function (r) { delete r.m[b.id]; }, null, '「' + b.name + '」回到原位');
    },
    undo: function () {
      if (!undo.length) { say('没有可撤销的操作'); return false; }
      redo.push(JSON.stringify({ m: rec.m, n: rec.n })); rec = norm(JSON.parse(undo.pop())); applyRec(); save(); say('已撤销'); return true;
    },
    redo: function () {
      if (!redo.length) { say('没有可重做的操作'); return false; }
      undo.push(JSON.stringify({ m: rec.m, n: rec.n })); rec = norm(JSON.parse(redo.pop())); applyRec(); save(); say('已重做'); return true;
    },
    reset: function () {   // the original scene; the edits are kept to bring back with restore()
      if (!Object.keys(rec.m).length) { say('已经是原始场景'); return false; }
      var keep = norm(rec);
      if (!commit(function (r) { r.m = {}; }, null, '已重置为原始场景 · 点「恢复」找回之前的修改')) return false;
      stash = keep; save(); paint(); return true;
    },
    restore: function () {   // the edits made before the last reset
      if (!stash) { say('没有可恢复的修改'); return false; }
      var back = stash;
      if (!commit(function (r) { r.m = clone(back.m); }, null, '已恢复重置前的修改')) return false;
      stash = null; save(); paint(); return true;
    },
    state: function () { return clone({ m: rec.m, n: rec.n }); },
    canUndo: function () { return undo.length; }, canRedo: function () { return redo.length; }, hasStash: function () { return !!stash; },
    count: function () { return api.list().length; },
    message: function () { return msg; },
    bind: function (engine, id) {   // an engine page is ready: replay what was saved
      eng = engine; if (id) ID = id; B0 = null; lastSig = null; bOrig = {}; undo = []; redo = []; sel = null; rec = { m: {}, n: 0 }; stash = null;
      load(); try { applyRec(true); } catch (e) { rec = { m: {}, n: 0 }; try { applyRec(true); } catch (x) {} }
      return api;
    },
    at: function (x, y, z) {   // the building holding a block
      var w = world(), hit = null; if (!w) return null;
      w.buildings.forEach(function (b) { if (b.gone || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || y < b.y - 1 || y > b.y + 45) return; if (!hit || (b.x1 - b.x0) * (b.z1 - b.z0) < (hit.x1 - hit.x0) * (hit.z1 - hit.z0)) hit = b; });
      return hit;
    },
    near: function (x, y, z, r) {   // the building whose registered door is nearest, within r blocks (the 🚪 prompt)
      var w = world(), best = null, bd = r; if (!w) return null;
      w.buildings.forEach(function (b) {
        if (b.gone || !b.enter || !b.door) return; var d = Math.hypot(x - (b.door[0] + 0.5), z - (b.door[2] + 0.5)); if (d < bd && Math.abs(y - b.door[1]) < 3) { bd = d; best = b; }
      });
      return best;
    },
    version: '71.1'
  };

  /* ---------------------------------------------------------------- UI (the 建筑 tool of the console) */
  function $(s) { return pane && pane.querySelector(s); }
  function paint() {
    if (!pane) return;
    var b = sel && find(sel), has = !!b;
    $('#oia-bld-sel').textContent = has ? label(b) + (b.floors ? ' · ' + b.floors + ' 层' : '') + (b.movable ? '' : ' · 地标') : '点选一栋建筑，或从下面的列表里选';
    $('#oia-bld-msg').textContent = msg;
    pane.querySelectorAll('[data-bld]').forEach(function (e) {
      var a = e.getAttribute('data-bld');
      if (a === 'undo') e.disabled = !undo.length; else if (a === 'redo') e.disabled = !redo.length; else if (a === 'restore') e.disabled = !stash; else if (a === 'reset') e.disabled = !Object.keys(rec.m).length;
      else if (/^(move|rotate|remove|one)/.test(a)) e.disabled = !has;
    });
    var list = $('#oia-bld-list'); if (list && eng && eng.player && world()) {
      var p = eng.player.pos, rows = world().buildings.filter(function (q) { return q.movable || q.gone; }).map(function (q) { return [Math.hypot((q.x0 + q.x1) / 2 - p.x, (q.z0 + q.z1) / 2 - p.z), q]; }).sort(function (a, c) { return a[0] - c[0]; }).slice(0, 8);
      var html = rows.map(function (r) { return '<button data-bld-pick="' + r[1].id + '"' + (r[1].id === sel ? ' class="on"' : '') + '>' + r[1].name + (r[1].gone ? ' ✕' : '') + '</button>'; }).join('');
      if (list.__html !== html) { list.innerHTML = html; list.__html = html; }
    }
    var n = $('#oia-bld-count'); if (n) n.textContent = api.count() + ' 栋建筑 · 修改自动保存';
    paintBox();
  }
  function paintBox() {
    var T = root.THREE, w = world(); if (!T || !eng || !eng.scene || !w) return;
    var b = sel && find(sel);
    if (!b || b.gone) { if (hl) hl.visible = false; return; }
    if (!hl) { hl = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color: 0xffd34d, depthTest: false, transparent: true })); hl.renderOrder = 999; hl.frustumCulled = false; eng.scene.add(hl); }
    var h = Math.max(4, (b.floors || 1) * 5 + 2);
    hl.visible = true; hl.scale.set(b.x1 - b.x0 + 3, h, b.z1 - b.z0 + 3); hl.position.set((b.x0 + b.x1 + 1) / 2, b.y + h / 2 - 1, (b.z0 + b.z1 + 1) / 2);
  }
  api.markup = function () {
    return '<h3>建筑</h3><p id="oia-bld-sel" role="status"></p>' +
      '<div class="camera-actions"><button data-bld="move:0:-1">▲ 北</button><button data-bld="move:0:1">▼ 南</button><button data-bld="move:-1:0">◀ 西</button><button data-bld="move:1:0">东 ▶</button><button data-bld="rotate">⟳ 旋转 90°</button><button data-bld="remove">🗑 删除</button><button data-bld="one">♻ 还原此栋</button></div>' +
      '<div class="camera-actions"><button data-bld="undo">↶ 撤销</button><button data-bld="redo">↷ 重做</button><button data-bld="reset">⟲ 重置场景</button><button data-bld="restore">⤾ 恢复修改</button></div>' +
      '<div id="oia-bld-list" class="o71-places"></div><p class="camera-help" id="oia-bld-msg"></p><p class="camera-help"><span id="oia-bld-count"></span></p>';
  };
  api.mount = function (el) {
    pane = el; if (!el.querySelector('#oia-bld-sel')) el.innerHTML = api.markup();
    if (!el.__bld) {
      el.__bld = 1;
      el.addEventListener('click', function (e) {
        var p = e.target.closest('[data-bld-pick]'); if (p) { e.stopPropagation(); api.select(p.getAttribute('data-bld-pick')); return; }
        var b = e.target.closest('[data-bld]'); if (!b || b.disabled) return; e.stopPropagation();
        var a = b.getAttribute('data-bld').split(':');
        if (a[0] === 'move') api.move(+a[1], +a[2]); else if (a[0] === 'one') api.restoreOne(); else if (api[a[0]]) api[a[0]]();
      });
    }
    paint();
  };
  api.pick = function (cx, cy) {   // a tap on the canvas: the first block along the ray decides
    var cam = eng && eng.camera, cv = (eng && eng.canvas) || document.getElementById('gl'), w = world(); if (!cam || !cv || !w) return null;
    var r = cv.getBoundingClientRect(), o = cam.position, v = new o.constructor((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height * 2 - 1), 0.5).unproject(cam).sub(o).normalize();
    for (var t = 0; t < 900; t += 0.5) {
      var x = Math.floor(o.x + v.x * t), y = Math.floor(o.y + v.y * t), z = Math.floor(o.z + v.z * t);
      if (!w.inb(x, y, z)) { if (y < 0) break; continue; }
      if (w.blocks[w.idx(x, y, z)] !== 0) { var b = api.at(x, y, z); return b ? b.id : null; }
    }
    return null;
  };
  api.pickOn = false;   // a page without the console (Alpine) switches picking on with its own 建筑 button
  api.wire = function () {   // taps on the world pick a building while the tool is open
    var cv = (eng && eng.canvas) || document.getElementById('gl'); if (!cv || cv.__bld) return; cv.__bld = 1;
    var down = null;
    cv.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY, Date.now()]; });
    cv.addEventListener('pointerup', function (e) {
      if (!down || !(api.pickOn || (root.MinestOiaConsole && MinestOiaConsole.active() === 'bld'))) return;
      var moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]), dt = Date.now() - down[2]; down = null;
      if (moved > 6 || dt > 500) return;
      var id = api.pick(e.clientX, e.clientY); api.select(id); if (!id) say('没点到建筑');
    });
  };

  /* the engine page: replay what was saved as soon as the world exists */
  if (typeof document !== 'undefined' && document.body && !root.__bldManual) {
    var tries = 0, iv = setInterval(function () {
      var s = root.__voxel;
      if (s && s.world && s.world.buildings && s.world.buildings.length) { clearInterval(iv); api.bind(s, ID); api.wire(); paint(); }
      else if (++tries > 600) clearInterval(iv);
    }, 250);
  }
  root.MinestWorldBld = api;
})();
