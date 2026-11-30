/* Minest · 魔法阶梯塔 (the Grand Staircase) — the plan of the tower, with nothing drawn: ten floors round a square
   well, a landing at the middle of each wall, a gallery along the walls, and the staircases between landings. Nine of
   the staircases turn: each is pinned to the landing at its foot and swings its head between the two neighbouring
   walls one floor up. Also here: where you may stand, how a step moves you (on a floor, onto a stair, carried by a
   stair that turns), and the questions the portraits ask. Loads in node for tests. */
(function (root) {
  'use strict';
  var H = 5, FLOORS = 10, HALF = 13, RL = 3.2, GAL = 1.5, EDGE = 12.6, SW = 0.85, EYE = 1.68;
  var WALLS = [{ id: 'N', zh: '北', x: 0, z: -HALF }, { id: 'E', zh: '东', x: HALF, z: 0 }, { id: 'S', zh: '南', x: 0, z: HALF }, { id: 'W', zh: '西', x: -HALF, z: 0 }];
  var CHORD = Math.hypot(HALF, HALF), LEN = CHORD - 2 * RL, DOCK = 13, TURN = 7, CYCLE = 2 * (DOCK + TURN);
  function inward(i) { return Math.atan2(-WALLS[i].z, -WALLS[i].x); }
  function toward(a, b) { return Math.atan2(WALLS[b].z - WALLS[a].z, WALLS[b].x - WALLS[a].x); }
  /* the staircases. Rule (checked in the tests): on every landing each of its two sides is used by one staircase at
     most, so no two staircases meet in the same place. The turning ones are pinned to the north wall for three floors, then the south for three, and so on. */
  var STAIRS = [];
  (function () {
    for (var k = 0; k < FLOORS - 1; k++) {
      var p = Math.floor(k / 3) % 2 ? 2 : 0, both = !(k % 3 === 2 && k + 1 < FLOORS - 1) && !(k % 3 === 0 && k > 0);
      STAIRS.push({ k: k, from: p, a: (p + 1) % 4, b: (p + 3) % 4, turns: true, phase: (k * 9.5 + 3) % CYCLE });
      STAIRS.push({ k: k, from: (p + 2) % 4, a: (p + 1) % 4, b: -1, turns: false });
      if (both) STAIRS.push({ k: k, from: (p + 3) % 4, a: (p + 2) % 4, b: -1, turns: false });
    }
    STAIRS.forEach(function (s, i) { s.i = i; });
  })();
  function ease(u) { return u * u * (3 - 2 * u); }
  /** where a staircase points at a time: its angle, whether it is turning, the wall its head is at (or -1), seconds until it next starts to turn */
  function pose(s, time) {
    if (!s.turns) return { angle: toward(s.from, s.a), moving: false, at: s.a, next: Infinity };
    var c = inward(s.from), a0 = c - Math.PI / 4, a1 = c + Math.PI / 4, u = ((time + s.phase) % CYCLE + CYCLE) % CYCLE;
    if (u < DOCK) return { angle: a0, moving: false, at: s.a, next: DOCK - u };
    if (u < DOCK + TURN) return { angle: a0 + (a1 - a0) * ease((u - DOCK) / TURN), moving: true, at: -1, next: 0 };
    if (u < 2 * DOCK + TURN) return { angle: a1, moving: false, at: s.b, next: 2 * DOCK + TURN - u };
    return { angle: a1 + (a0 - a1) * ease((u - 2 * DOCK - TURN) / TURN), moving: true, at: -1, next: 0 };
  }
  function local(s, ang, x, z) { var P = WALLS[s.from], dx = x - P.x, dz = z - P.z, c = Math.cos(ang), n = Math.sin(ang); return { t: (dx * c + dz * n - RL) / LEN, s: -dx * n + dz * c }; }
  function world(s, ang, t, lat) { var P = WALLS[s.from], c = Math.cos(ang), n = Math.sin(ang), r = RL + t * LEN; return { x: P.x + c * r - n * lat, z: P.z + n * r + c * lat, y: s.k * H + t * H }; }
  /* bays: half-round balconies let into the gallery where a living portrait hangs, so you can stand back from it */
  var BAYS = [], BR = 2.7;
  function setBays(list) { BAYS.length = 0; (list || []).forEach(function (b) { BAYS.push(b); }); }
  /** may you stand here on floor k? the ground floor is the whole well; above it, the gallery, the four landings and the bays */
  function inside(k, x, z) {
    var m = Math.max(Math.abs(x), Math.abs(z)); if (m > EDGE) return false;
    if (k === 0 || m >= HALF - GAL) return true;
    for (var i = 0; i < 4; i++) if (Math.hypot(x - WALLS[i].x, z - WALLS[i].z) <= RL) return true;
    for (i = 0; i < BAYS.length; i++) if (BAYS[i].k === k && Math.hypot(x - BAYS[i].x, z - BAYS[i].z) <= BR) return true;
    return false;
  }
  /** one step. st is { on: 'floor', k, x, z } or { on: 'stair', i, t, s }; it is changed and returned */
  function move(st, dx, dz, time) {
    var i, s, P, L, nx, nz;
    if (st.on === 'floor') {
      nx = st.x + dx; nz = st.z + dz;
      for (i = 0; i < STAIRS.length; i++) {
        s = STAIRS[i]; if (s.k !== st.k && s.k + 1 !== st.k) continue;
        P = pose(s, time); L = local(s, P.angle, nx, nz); if (Math.abs(L.s) > SW) continue;
        if (s.k === st.k && L.t >= 0 && L.t < (st.k === 0 ? 0.45 : 0.14)) { st.on = 'stair'; st.i = i; st.t = L.t; st.s = L.s; return st; }
        if (s.k + 1 === st.k && !P.moving && L.t <= 1 && L.t > 0.86) { st.on = 'stair'; st.i = i; st.t = L.t; st.s = L.s; return st; }
      }
      if (inside(st.k, nx, nz)) { st.x = nx; st.z = nz; } else if (inside(st.k, nx, st.z)) st.x = nx; else if (inside(st.k, st.x, nz)) st.z = nz;
      return st;
    }
    s = STAIRS[st.i]; P = pose(s, time);
    var c = Math.cos(P.angle), n = Math.sin(P.angle), t = st.t + (dx * c + dz * n) / LEN, lat = Math.max(-SW, Math.min(SW, st.s - dx * n + dz * c)), w;
    if (t < 0) { w = world(s, P.angle, Math.min(t, -0.02), lat); if (inside(s.k, w.x, w.z)) { st.on = 'floor'; st.k = s.k; st.x = w.x; st.z = w.z; return st; } t = 0; }
    if (t > 1) { w = world(s, P.angle, Math.max(t, 1.02), lat); if (!P.moving && inside(s.k + 1, w.x, w.z)) { st.on = 'floor'; st.k = s.k + 1; st.x = w.x; st.z = w.z; return st; } t = 1; }
    st.t = t; st.s = lat; return st;
  }
  function where(st, time) { if (st.on === 'floor') return { x: st.x, y: st.k * H, z: st.z, k: st.k }; var s = STAIRS[st.i], w = world(s, pose(s, time).angle, st.t, st.s); w.k = s.k + (st.t > 0.5 ? 1 : 0); return w; }

  /* ---- what the portraits ask. The water cycle is the deck that is always there; a board's own cards can be given instead ---- */
  var WATER = [['蒸发', 'evaporation', '水受热变成水蒸气，升到空中'], ['凝结', 'condensation', '水蒸气遇冷变回小水滴，聚成云'], ['降水', 'precipitation', '云里的水落回地面：雨、雪或冰雹'],
    ['汇集', 'collection', '水流进河流、湖泊和大海，聚在一起'], ['太阳', 'sun', '给水的旅行提供热和能量'], ['云朵', 'cloud', '无数小水滴聚在空中'],
    ['河流', 'river', '把水带向大海的路'], ['大海', 'ocean', '地球上最大的水的家'], ['水循环', 'water cycle', '水在天空、陆地和海洋之间不停地旅行']];
  function rng(seed) { var a = seed | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pickOthers(all, right, n, r) { var pool = all.filter(function (x, i, a) { return x && x !== right && a.indexOf(x) === i; }), out = []; while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; }
  function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /** questions from cards [{ term, meaning, en? }]: each has one right answer among three or four, never repeated */
  function questions(cards, seed) {
    var r = rng(seed || 7), out = [];
    cards = (cards || []).filter(function (c) { return c && c.term && (c.meaning || c.en); });
    if (cards.length < 3) return out;
    cards.forEach(function (c, i) {
      var kinds = []; if (c.en) kinds.push('en', 'zh'); if (c.meaning) kinds.push('def', 'term');
      var kind = kinds[i % kinds.length], ask, right, pool;
      if (kind === 'en') { ask = '“' + c.term + '”用英语怎么说？'; right = c.en; pool = cards.map(function (x) { return x.en; }); }
      else if (kind === 'zh') { ask = '“' + c.en + '”是什么意思？'; right = c.term; pool = cards.map(function (x) { return x.term; }); }
      else if (kind === 'def') { ask = '哪一个说的是“' + c.term + '”？'; right = c.meaning; pool = cards.map(function (x) { return x.meaning; }); }
      else { ask = c.meaning + ' —— 这说的是什么？'; right = c.term; pool = cards.map(function (x) { return x.term; }); }
      var wrong = pickOthers(pool, right, 3, r); if (wrong.length < 2) return;
      out.push({ ask: ask, right: right, options: shuffle(wrong.concat([right]), r), term: c.term });
    });
    return shuffle(out, r);
  }
  var api = { H: H, FLOORS: FLOORS, HALF: HALF, RL: RL, GAL: GAL, EDGE: EDGE, SW: SW, EYE: EYE, LEN: LEN, DOCK: DOCK, TURN: TURN, CYCLE: CYCLE, WALLS: WALLS, STAIRS: STAIRS,
    BR: BR, BAYS: BAYS, setBays: setBays, inward: inward, toward: toward, pose: pose, local: local, world: world, inside: inside, move: move, where: where, questions: questions, rng: rng,
    waterCards: function () { return WATER.map(function (w) { return { term: w[0], en: w[1], meaning: w[2] }; }); } };
  root.MagicStairsPlan = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
