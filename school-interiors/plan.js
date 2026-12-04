/* School City interiors — the pure part: the scene data contract, the kit's footprints, the walking grid, A*, checks.
   No DOM, no three.js: the page (engine.js) and the tests (tests/school-city/school-interiors*.test.cjs) both use it.

   DATA CONTRACT (a scene file sets SchoolInteriorScenes[id] = scene)
   Units are metres. Every space has its own frame: origin at the middle of its floor, x east, z south, y up.
   Walls: N at z = -d/2, S at z = +d/2, W at x = -w/2, E at x = +w/2. "Along a wall" (at) runs west→east on N/S walls
   and north→south on E/W walls, measured from the wall's middle.

   scene  { id, name:{zh,en}, kind:'primary'|'high'|'university', spawn:{ space, x, z, face? },
            spaces:[space ×4–7], links:[['spaceId:doorId','spaceId:doorId'], …], pois:[poi], skillNames:{ skillId:{zh,en} } }
   space  { id, name:{zh,en}, outdoor:bool, representative:bool (a generic, made-up room: the card says so),
            w, d, height (wall height; outdoor: 0), floor: FLOORS key, ceiling: CEILINGS key, theme: THEMES key,
            levels:[{ x, z, w, d, y }] (raised walkable rectangles; items stage/platform/steps add their own),
            doors:[door], items:[item] }
   door   on a wall:  { id, wall:'N'|'E'|'S'|'W', at, w?=1.2, h?=2.4, style?: DOOR_STYLES, label?:{zh,en}, exit?, blocked? }
          outdoor portal: { id, x, z, face:'N'|'E'|'S'|'W' (where one stands, from the portal), r?=0.9, label?, exit?, blocked? }
          exit: leaves the school (never linked) · blocked: drawn only, never linked · any other door is linked once.
   item   floor:   { k, x, z, rot?|face?, y?, w?, d?, h?, color?, grid?:[nx, nz, dx, dz], …per-kind options }
          wall:    { k, wall, at, y? (centre height), w?, h?, … }   ceiling: { k, x, z, y?, … }
          face: 'S' = rot 0 (the item's front looks south), 'E' = 90, 'N' = 180, 'W' = 270. A desk's or seat's front is
          where the sitter looks. grid repeats the item nx times east (dx apart) and nz times south (dz apart); on a wall
          item, grid [n, 1, step, 0] repeats it n times along the wall (at, at + step, …).
          y (floor items) defaults to the walkable height under the item, so things on a stage stand on it.
          react?: a reactive prop, drawn on its own and moved when the hero comes near (any floor, wall or ceiling item):
            'bob' | 'spin' | 'wiggle' | 'swing' | 'pop' | 'glow'  or  { kind, r?=2.2 (metres from the item's x, z),
            amount?=1, speed?=1, say?:{zh,en} (a line shown once, the first time the hero comes near), fn? (kind 'custom':
            the name of a function in scene.reactors) }. At most MAX_REACT reactive items in one space (draw calls).
   poi    { id, space, x, z, y (height of the thing looked at), stand?:{x,z}, title:{zh,en}, text:{zh,en},
            src:['M1', …] (ids in DOCS/school-interiors-sources.md), skills:['skill-id', …] (keys of skillNames) }
   scene.sourceNames? { 'M1': {zh,en}, … }  short names of the sources, shown on the card instead of the bare ids
   scene.reactors? { name: function (o) } for react kind 'custom', called every frame while it matters with
            o = { group, pivot, item, near (0…1, eased), on (inside r), t (seconds), dt, calm (reduced motion) }:
            move o.pivot (a THREE.Object3D whose children are the item) and return true while still moving.

   WHICH SCHOOLS HAVE AN INSIDE: SCENE_FILES maps a school id to its scene file (loaded by the page on demand);
   INTERIORS lists the ids the School City may open. 'demo' is the engine's own test scene, never a school. */
(function (root, make) { var P = make(); if (typeof module === 'object' && module.exports) module.exports = P; else root.SchoolInteriorPlan = P; })(typeof self === 'undefined' ? this : self, function () {
  'use strict';
  var G = 0.25, R = 0.22, STEP = 0.45, APPROACH = 1.2;
  var WALLS = ['N', 'E', 'S', 'W'], FACE = { S: 0, E: 90, N: 180, W: 270 };
  var KINDS = ['primary', 'high', 'university'];
  var FLOORS = ['wood', 'parquet', 'tile', 'terrazzo', 'carpet', 'stone', 'marble', 'grass', 'brick', 'asphalt'];
  var CEILINGS = ['flat', 'tile', 'coffered', 'beams', 'hammerbeam', 'vault', 'none'];
  var DOOR_STYLES = ['plain', 'double', 'arch', 'glass', 'grand'];
  var BUILDING_STYLES = ['georgian', 'granite', 'gothic', 'victorian', 'classical', 'modern', 'station'];
  /* wall paint, wainscot, trim, accent, floor tint */
  var THEMES = {
    paper: ['#f7ecd6', '#e3cfae', '#7a5540', '#c96f5c', '#d9b88a'], mint: ['#e2f1e0', '#b9dcbd', '#4c6b58', '#6fa58a', '#e6d5b4'],
    sky: ['#e3eef8', '#b7d2ea', '#4a5f7d', '#6f9bc9', '#e8dcc6'], rose: ['#fbe6e2', '#f0c1bd', '#7b4a52', '#b5667a', '#e6cfae'],
    lemon: ['#fff3c9', '#f3db8e', '#7c5f35', '#d59a3c', '#d8bb92'], stone: ['#ece6da', '#d6cbb6', '#6b5f52', '#a0866a', '#d9d0c0'],
    oak: ['#efe2c8', '#a8774a', '#5b3d26', '#8a5a34', '#b88a5a'], hall: ['#e9dfd0', '#8c6446', '#4f3524', '#9c4a3a', '#a47a55'],
    green: ['#e4ecd9', '#9fb58e', '#44573a', '#6a8a52', '#cdb991'], outdoor: ['#cfe3b8', '#b5d39b', '#5f7d4a', '#d9c7a0', '#cbbf9f']
  };
  /* The kit. fp: footprint [w, d] in the item's own frame (before rot), or null (nothing to walk round).
     on: 'floor' | 'wall' | 'ceiling'. h: default height. lv: the item makes walkable ground ('top' = its top, 'steps'). */
  var KIT = {
    // classroom and school
    'desk': { on: 'floor', fp: [0.65, 0.95], h: 0.72 }, 'teacher-desk': { on: 'floor', fp: [1.5, 0.75], h: 0.76 },
    'chair': { on: 'floor', fp: [0.45, 0.45], h: 0.85 }, 'table': { on: 'floor', fp: [1.6, 0.9], h: 0.74 },
    'round-table': { on: 'floor', fp: [1.2, 1.2], h: 0.74 }, 'lunch-table': { on: 'floor', fp: [2.4, 1.5], h: 0.74 },
    'refectory-table': { on: 'floor', fp: [4, 1.7], h: 0.76 }, 'reading-table': { on: 'floor', fp: [3.2, 1.9], h: 0.78 },
    'bench': { on: 'floor', fp: [1.8, 0.45], h: 0.45 }, 'bookshelf': { on: 'floor', fp: [1, 0.4], h: 2 },
    'bookstack': { on: 'floor', fp: [3, 0.6], h: 2.3 }, 'card-catalog': { on: 'floor', fp: [1.2, 0.55], h: 1.3 },
    'globe': { on: 'floor', fp: [0.6, 0.6], h: 1.1 }, 'piano': { on: 'floor', fp: [1.55, 0.65], h: 1.25 },
    'lectern': { on: 'floor', fp: [0.6, 0.5], h: 1.15 }, 'lockers': { on: 'floor', fp: [3, 0.45], h: 1.85 },
    'trophy-case': { on: 'floor', fp: [1.8, 0.5], h: 1.9 }, 'display-case': { on: 'floor', fp: [1.2, 0.8], h: 1.2 },
    'drinking-fountain': { on: 'floor', fp: [0.5, 0.4], h: 0.9 }, 'plant': { on: 'floor', fp: [0.5, 0.5], h: 1.1 },
    'armchair': { on: 'floor', fp: [0.8, 0.8], h: 0.9 }, 'sofa': { on: 'floor', fp: [1.8, 0.8], h: 0.85 },
    'cubbies': { on: 'floor', fp: [1.6, 0.4], h: 1.2 }, 'easel': { on: 'floor', fp: [0.8, 0.6], h: 1.6 },
    'counter': { on: 'floor', fp: [3, 0.8], h: 1 }, 'column': { on: 'floor', fp: [0.5, 0.5], h: 0 },
    'seats': { on: 'floor', fp: [4, 0.85], h: 0.9 }, 'railing': { on: 'floor', fp: [2, 0.1], h: 1 },
    'rug': { on: 'floor', fp: null, h: 0.02 },
    'bee': { on: 'floor', fp: null, h: 0.25 },   // a little mascot that sits on top of things (give it y)
    // levels and stairs
    'stage': { on: 'floor', fp: [6, 3], h: 0.9, lv: 'top' }, 'platform': { on: 'floor', fp: [3, 2], h: 0.3, lv: 'top' },
    'steps': { on: 'floor', fp: [2, 1.2], h: 0.45, lv: 'steps' }, 'stairs': { on: 'floor', fp: [2, 4], h: 3 },
    'tiers': { on: 'floor', fp: [10, 5], h: 2.4, shape: 'ring' },
    // outdoors
    'tree': { on: 'floor', fp: [0.6, 0.6], h: 6 }, 'lamp-post': { on: 'floor', fp: [0.3, 0.3], h: 3.6 },
    'flagpole': { on: 'floor', fp: [0.4, 0.4], h: 9 }, 'statue': { on: 'floor', fp: [1.4, 1.4], h: 3 },
    'pool': { on: 'floor', fp: [6, 2], h: 0.35 }, 'hedge': { on: 'floor', fp: [3, 0.7], h: 1 },
    'fence': { on: 'floor', fp: [4, 0.12], h: 1.6 }, 'gate': { on: 'floor', fp: [5, 0.9], h: 4.5, shape: 'gate' },
    'building': { on: 'floor', fp: [16, 10], h: 9 }, 'path': { on: 'floor', fp: null, h: 0.02 },
    'lawn': { on: 'floor', fp: null, h: 0.02 }, 'gas-pump': { on: 'floor', fp: [0.6, 0.5], h: 1.7 },
    'bike-rack': { on: 'floor', fp: [2, 0.6], h: 0.8 }, 'signboard': { on: 'floor', fp: [1.4, 0.3], h: 1.8 },
    'marker': { on: 'floor', fp: [0.7, 0.3], h: 1.6 },
    // on a wall
    'blackboard': { on: 'wall', fp: null, h: 1.2 }, 'whiteboard': { on: 'wall', fp: null, h: 1.2 },
    'window': { on: 'wall', fp: null, h: 1.6 }, 'frame': { on: 'wall', fp: null, h: 0.9 },
    'mural': { on: 'wall', fp: null, h: 2.5 }, 'tablet': { on: 'wall', fp: null, h: 1.6 },
    'clock': { on: 'wall', fp: null, h: 0.4 }, 'flag': { on: 'wall', fp: null, h: 0.9 },
    'bulletin': { on: 'wall', fp: null, h: 1 }, 'map': { on: 'wall', fp: null, h: 1.1 },
    'sign': { on: 'wall', fp: null, h: 0.45 }, 'banner': { on: 'wall', fp: null, h: 2 },
    'curtain': { on: 'wall', fp: null, h: 4 }, 'radiator': { on: 'wall', fp: null, h: 0.6 },
    'pilaster': { on: 'wall', fp: null, h: 0 }, 'wall-shelf': { on: 'wall', fp: null, h: 0.3 },
    'hoop': { on: 'wall', fp: null, h: 1.1 }, 'alphabet': { on: 'wall', fp: null, h: 0.3 },
    'coat-hooks': { on: 'wall', fp: null, h: 0.5 },
    // from the ceiling
    'chandelier': { on: 'ceiling', fp: null, h: 1 }, 'pendant': { on: 'ceiling', fp: null, h: 0.6 },
    'hammerbeam': { on: 'ceiling', fp: null, h: 0 }
  };
  var KIT_NAMES = Object.keys(KIT);
  /* the schools with an inside, and the file of each scene (paths from school-interiors/index.html) */
  var SCENE_FILES = { mather: 'scenes/mather.js', demo: 'scenes/demo.js' };
  var INTERIORS = ['mather'];
  function sceneFile(id) { return Object.prototype.hasOwnProperty.call(SCENE_FILES, id) ? SCENE_FILES[id] : null; }
  var REACTS = ['bob', 'spin', 'wiggle', 'swing', 'pop', 'glow', 'custom'], MAX_REACT = 8;
  function reactOf(it) {   // the react of an item spelled out, or null
    var r = it && it.react; if (!r) return null; if (typeof r === 'string') r = { kind: r };
    return { kind: r.kind, r: num(r.r, 2.2), amount: num(r.amount, 1), speed: num(r.speed, 1), say: r.say || null, fn: r.fn || null };
  }
  var LIMITS = { titleZh: 16, titleEn: 44, textZh: 150, textEn: 380, nameZh: 14, nameEn: 40 };
  var CJK = /[㐀-鿿]/;
  /* Never in the data of an operating school (Mather, Little Rock Central): room numbers and security words. */
  var SAFETY = /\b(room|rm)\.?\s*#?\d+|\d+\s*号?(教室|房间)|房间\s*\d|security|surveillance|cctv|metal[- ]detector|lock-?down|keypad|badge[- ]reader|alarm|evacuation|安保|保安|监控|摄像头|安检|门禁|报警|疏散/i;

  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function rotOf(it) { return num(it.rot, FACE[it.face] != null ? FACE[it.face] : 0); }
  function size(it) { var k = KIT[it.k] || {}, fp = k.fp || [0, 0]; return { w: num(it.w, fp[0]), d: num(it.d, fp[1]), h: num(it.h, k.h || 0) }; }

  /* the items with their grids spelled out */
  function expand(space) {
    var out = [];
    (space.items || []).forEach(function (it, n) {
      var g = it.grid, nx = g ? Math.max(1, g[0] | 0) : 1, nz = g ? Math.max(1, g[1] | 0) : 1;
      for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
        var c = {}; for (var key in it) if (key !== 'grid') c[key] = it[key];
        if (g && KIT[it.k] && KIT[it.k].on === 'wall') c.at = num(it.at, 0) + i * num(g[2], 0);   // on a wall, grid runs along it
        else if (g) { c.x = num(it.x, 0) + i * num(g[2], 0); c.z = num(it.z, 0) + j * num(g[3], 0); }
        c.src = n; out.push(c);
      }
    });
    return out;
  }
  /* a point on a wall: where it is, the inward normal, the wall's length */
  function onWall(space, wall, at, inset) {
    var hw = space.w / 2, hd = space.d / 2, a = num(at, 0), i = num(inset, 0);
    if (wall === 'N') return { x: a, z: -hd + i, nx: 0, nz: 1, len: space.w, ry: 0 };
    if (wall === 'S') return { x: a, z: hd - i, nx: 0, nz: -1, len: space.w, ry: Math.PI };
    if (wall === 'W') return { x: -hw + i, z: a, nx: 1, nz: 0, len: space.d, ry: Math.PI / 2 };
    return { x: hw - i, z: a, nx: -1, nz: 0, len: space.d, ry: -Math.PI / 2 };
  }
  var FACEV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  /* where one stands to use a door, and which way one then looks into the space */
  function doorSpot(space, door) {
    if (door.wall) { var p = onWall(space, door.wall, door.at, 0.75); return { x: p.x, z: p.z, nx: p.nx, nz: p.nz, wall: door.wall }; }
    var f = FACEV[door.face] || [0, 1], r = num(door.r, 0.9);
    return { x: num(door.x, 0) + f[0] * r, z: num(door.z, 0) + f[1] * r, nx: f[0], nz: f[1], portal: true };
  }

  /* footprints: oriented boxes { x, z, hw, hd, c, s } (c, s: cos and sin of the turn), rings, and the gate's two piers */
  function footprints(space) {
    var out = [];
    expand(space).forEach(function (it) {
      var k = KIT[it.k]; if (!k || k.on !== 'floor' || !k.fp) return;
      var s = size(it), a = rotOf(it) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a), x = num(it.x, 0), z = num(it.z, 0);
      if (k.shape === 'ring') { out.push({ ring: true, x: x, z: z, r0: num(it.r0, 4), r1: num(it.r1, 9), a0: num(it.a0, -90), a1: num(it.a1, 90), rot: rotOf(it) }); return; }
      if (k.shape === 'gate') { var pw = num(it.pier, 0.9); [-1, 1].forEach(function (sg) { var lx = sg * (s.w / 2 - pw / 2); out.push({ x: x + lx * c, z: z - lx * sn, hw: pw / 2, hd: s.d / 2, c: c, s: sn }); }); return; }
      if (it.k === 'steps' || (k.lv === 'top' && !it.block)) return;   // ground one walks on, its edges stop one by height
      out.push({ x: x, z: z, hw: s.w / 2, hd: s.d / 2, c: c, s: sn });
    });
    return out;
  }
  /* what the camera must not pass through outdoors and among tall furniture: turned boxes with a height range
     { x, z, hw, hd, c, s, y0, y1 } (buildings are left out: the page fades them instead) */
  function occluders(space) {
    var out = [];
    expand(space).forEach(function (it) {
      var k = KIT[it.k]; if (!k || k.on !== 'floor' || !k.fp || k.lv || k.shape === 'ring' || it.k === 'building') return;
      var s = size(it), a = rotOf(it) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a), x = num(it.x, 0), z = num(it.z, 0), y0 = num(it.y, 0);
      if (it.k === 'tree') { var cr = s.h * 0.24; out.push({ x: x, z: z, hw: cr, hd: cr, c: 1, s: 0, y0: y0 + s.h * 0.38, y1: y0 + s.h * 0.86 }); return; }
      if (s.h < 1.4 || Math.max(s.w, s.d) < 0.45) return;
      out.push({ x: x, z: z, hw: s.w / 2, hd: s.d / 2, c: c, s: sn, y0: y0, y1: y0 + s.h + (it.k === 'statue' ? 2.4 : 0) });
    });
    return out;
  }
  /* the first point (0…1 along a→b, 3D) where the segment enters one of the boxes; 1 if none */
  function firstHit(boxes, a, b) {
    var best = 1;
    for (var i = 0; i < boxes.length; i++) {
      var o = boxes[i], ax = a.x - o.x, az = a.z - o.z, bx = b.x - o.x, bz = b.z - o.z;
      var p0 = [ax * o.c - az * o.s, a.y, ax * o.s + az * o.c], p1 = [bx * o.c - bz * o.s, b.y, bx * o.s + bz * o.c];
      var lo = [-o.hw, o.y0, -o.hd], hi = [o.hw, o.y1, o.hd], t0 = 0, t1 = 1, ok = true;
      for (var k = 0; k < 3 && ok; k++) { var d = p1[k] - p0[k];
        if (Math.abs(d) < 1e-9) { if (p0[k] < lo[k] || p0[k] > hi[k]) ok = false; }
        else { var u = (lo[k] - p0[k]) / d, v = (hi[k] - p0[k]) / d; if (u > v) { var w = u; u = v; v = w; } t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) ok = false; } }
      if (ok && t0 > 0 && t0 < best) best = t0;
    }
    return best;
  }
  function inBox(b, x, z, pad) {
    var dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;   // into the box's own frame (rotation.y)
    return Math.abs(lx) <= b.hw + pad && Math.abs(lz) <= b.hd + pad;
  }
  function inRing(b, x, z, pad) {
    var a = b.rot * Math.PI / 180, dx = x - b.x, dz = z - b.z, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
    var r = Math.hypot(lx, lz); if (r < b.r0 - pad || r > b.r1 + pad) return false;
    var ang = Math.atan2(lx, lz) * 180 / Math.PI;   // 0 = local south (the front), +90 = local east
    return ang >= b.a0 - 2 && ang <= b.a1 + 2;
  }
  /* walkable ground: explicit levels and what items make */
  function levels(space) {
    var out = (space.levels || []).map(function (l) { return { x: num(l.x, 0), z: num(l.z, 0), w: num(l.w, 1), d: num(l.d, 1), y: num(l.y, 0), c: 1, s: 0 }; });
    expand(space).forEach(function (it) {
      var k = KIT[it.k]; if (!k || !k.lv) return;
      var s = size(it), a = rotOf(it) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a), y0 = num(it.y, 0), x = num(it.x, 0), z = num(it.z, 0);
      if (k.lv === 'top') { out.push({ x: x, z: z, w: s.w, d: s.d, y: y0 + s.h, c: c, s: sn }); return; }
      var n = Math.max(1, Math.ceil(s.h / 0.18 - 1e-6)), t = s.d / n;   // steps: the front (local +z) is the bottom
      for (var i = 0; i < n; i++) { var lz = s.d / 2 - t * (i + 0.5); out.push({ x: x + lz * sn, z: z + lz * c, w: s.w, d: t, y: y0 + s.h * (i + 1) / n, c: c, s: sn }); }
    });
    return out;
  }
  function groundAt(lv, x, z) {
    var y = 0; for (var i = 0; i < lv.length; i++) { var l = lv[i]; if (inBox({ x: l.x, z: l.z, hw: l.w / 2, hd: l.d / 2, c: l.c, s: l.s }, x, z, 1e-6) && l.y > y) y = l.y; }
    return y;
  }

  /* the walking grid of one space */
  function grid(space) {
    var w = space.w, d = space.d, nx = Math.max(1, Math.round(w / G)), nz = Math.max(1, Math.round(d / G)), free = new Uint8Array(nx * nz), h = new Float32Array(nx * nz);
    var fps = footprints(space), lv = levels(space), edge = space.outdoor ? 0.3 : R + 0.1;
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var x = (i + 0.5) * G - w / 2, z = (j + 0.5) * G - d / 2, ok = Math.abs(x) <= w / 2 - edge && Math.abs(z) <= d / 2 - edge;
      for (var b = 0; ok && b < fps.length; b++) if (fps[b].ring ? inRing(fps[b], x, z, R) : inBox(fps[b], x, z, R)) ok = false;
      free[j * nx + i] = ok ? 1 : 0; h[j * nx + i] = groundAt(lv, x, z);
    }
    return { nx: nx, nz: nz, w: w, d: d, free: free, h: h };
  }
  function cell(g, p) { return [Math.max(0, Math.min(g.nx - 1, Math.floor((p.x + g.w / 2) / G))), Math.max(0, Math.min(g.nz - 1, Math.floor((p.z + g.d / 2) / G)))]; }
  function at(g, i, j) { return { x: (i + 0.5) * G - g.w / 2, z: (j + 0.5) * G - g.d / 2 }; }
  function inside(g, p) { return Math.abs(p.x) < g.w / 2 && Math.abs(p.z) < g.d / 2; }
  function freeAt(g, p) { if (!inside(g, p)) return false; var c = cell(g, p); return !!g.free[c[1] * g.nx + c[0]]; }
  function heightAt(g, p) { var c = cell(g, p); return g.h[c[1] * g.nx + c[0]]; }
  /* may one step from a to b (neighbouring points)? free, and no more than STEP up or down */
  function canStep(g, a, b) { return freeAt(g, b) && Math.abs(heightAt(g, b) - heightAt(g, a)) <= STEP + 1e-6; }
  function nearest(g, p, from) {   // the free cell nearest a point (and, given from, one reachable from it)
    var c = cell(g, p), best = null, bd = 1e9, reach = from ? reachMap(g, from) : null;
    for (var j = 0; j < g.nz; j++) for (var i = 0; i < g.nx; i++) { var n = j * g.nx + i; if (g.free[n] && (!reach || reach[n])) { var dd = (i - c[0]) * (i - c[0]) + (j - c[1]) * (j - c[1]); if (dd < bd) { bd = dd; best = [i, j]; } } }
    return best ? at(g, best[0], best[1]) : null;
  }
  function reachMap(g, from) {
    var s = cell(g, from), N = g.nx * g.nz, seen = new Uint8Array(N), q = [s[1] * g.nx + s[0]]; if (!g.free[q[0]]) return seen; seen[q[0]] = 1;
    while (q.length) { var cur = q.pop(), ci = cur % g.nx, cj = (cur - ci) / g.nx;
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) { var i = ci + di, j = cj + dj; if ((!di && !dj) || i < 0 || j < 0 || i >= g.nx || j >= g.nz) continue; var n = j * g.nx + i;
        if (seen[n] || !g.free[n] || Math.abs(g.h[n] - g.h[cur]) > STEP + 1e-6) continue; if (di && dj && (!g.free[cj * g.nx + i] || !g.free[j * g.nx + ci])) continue; seen[n] = 1; q.push(n); } }
    return seen;
  }
  /* the straight way from a to b: every point on it free, and no step on it higher than STEP */
  function clear(g, a, b) {
    var n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (G / 3))), prev = a;
    if (!freeAt(g, a)) return false;
    for (var k = 1; k <= n; k++) { var p = { x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }; if (!canStep(g, prev, p)) return false; prev = p; }
    return true;
  }
  /* A* over eight neighbours with a binary heap, then straightened with clear */
  function Heap() { this.k = []; this.v = []; }
  Heap.prototype.push = function (key, val) { var k = this.k, v = this.v, i = k.length; k.push(key); v.push(val); while (i > 0) { var p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; };
  Heap.prototype.pop = function () { var k = this.k, v = this.v, top = v[0], lk = k.pop(), lv = v.pop(), n = k.length; if (!n) return top; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, m = i, mk = lk; if (l < n && k[l] < mk) { m = l; mk = k[l]; } if (r < n && k[r] < mk) { m = r; mk = k[r]; } if (m === i) break; k[i] = k[m]; v[i] = v[m]; i = m; } k[i] = lk; v[i] = lv; return top; };
  Object.defineProperty(Heap.prototype, 'size', { get: function () { return this.k.length; } });
  function path(g, from, to) {
    var s = freeAt(g, from) ? from : nearest(g, from), e0 = nearest(g, to, s); if (!s || !e0) return [];
    var sc = cell(g, s), ec = cell(g, e0), N = g.nx * g.nz, cost = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), done = new Uint8Array(N), si = sc[1] * g.nx + sc[0], ei = ec[1] * g.nx + ec[0], open = new Heap();
    cost[si] = 0; open.push(0, si);
    while (open.size) {
      var cur = open.pop(); if (done[cur]) continue; done[cur] = 1; if (cur === ei) break;
      var ci = cur % g.nx, cj = (cur - ci) / g.nx;
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
        if (!di && !dj) continue; var i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) continue;
        var n = j * g.nx + i; if (!g.free[n] || done[n] || Math.abs(g.h[n] - g.h[cur]) > STEP + 1e-6) continue;
        if (di && dj && (!g.free[cj * g.nx + i] || !g.free[j * g.nx + ci])) continue;   // not through a corner
        var c = cost[cur] + (di && dj ? 1.4142 : 1); if (c >= cost[n]) continue;
        cost[n] = c; came[n] = cur; open.push(c + Math.hypot(i - ec[0], j - ec[1]), n);
      }
    }
    if (!done[ei]) return [];
    var pts = []; for (var q = ei; q >= 0; q = came[q]) pts.unshift(at(g, q % g.nx, (q - q % g.nx) / g.nx));
    pts[0] = { x: s.x, z: s.z };
    if (freeAt(g, to) && clear(g, pts[pts.length - 1], to)) pts.push({ x: to.x, z: to.z });
    var out = [pts[0]], a = 0; while (a < pts.length - 1) { var b = pts.length - 1; while (b > a + 1 && !clear(g, pts[a], pts[b])) b--; out.push(pts[b]); a = b; }
    return out;
  }
  /* one step of free walking: the whole move, or else sliding along one axis, or else none */
  function slide(g, p, dx, dz) {
    var t = { x: p.x + dx, z: p.z + dz }; if (canStep(g, p, t)) return t;
    var ax = { x: p.x + dx, z: p.z }, az = { x: p.x, z: p.z + dz };
    if (Math.abs(dx) >= Math.abs(dz)) { if (dx && canStep(g, p, ax)) return ax; if (dz && canStep(g, p, az)) return az; }
    else { if (dz && canStep(g, p, az)) return az; if (dx && canStep(g, p, ax)) return ax; }
    return { x: p.x, z: p.z };
  }
  /* where one stands to look at a point of interest */
  function standOf(g, poi) { if (poi.stand && freeAt(g, poi.stand)) return { x: poi.stand.x, z: poi.stand.z }; return nearest(g, poi.stand || poi); }

  function space(scene, id) { for (var i = 0; i < (scene.spaces || []).length; i++) if (scene.spaces[i].id === id) return scene.spaces[i]; return null; }
  function door(scene, ref) { var p = String(ref).split(':'), s = space(scene, p[0]); if (!s) return null; for (var i = 0; i < (s.doors || []).length; i++) if (s.doors[i].id === p[1]) return { space: s, door: s.doors[i] }; return null; }
  function linkOf(scene, ref) { for (var i = 0; i < (scene.links || []).length; i++) { var l = scene.links[i]; if (l[0] === ref) return l[1]; if (l[1] === ref) return l[0]; } return null; }

  /* every rule a scene must keep; returns a list of problems (empty: good). opts.strict: the 4–7 spaces of a real scene */
  function validate(scene, opts) {
    opts = opts || {}; var bad = [], say = function (m) { bad.push(m); };
    var bi = function (o, what, lz, le) { if (!o || typeof o.zh !== 'string' || typeof o.en !== 'string' || !o.zh.trim() || !o.en.trim()) return say(what + ': needs zh and en');
      if (!CJK.test(o.zh)) say(what + ': zh has no Chinese'); if (CJK.test(o.en)) say(what + ': en has Chinese');
      if (lz && [...o.zh].length > lz) say(what + ': zh longer than ' + lz); if (le && o.en.length > le) say(what + ': en longer than ' + le); };
    if (!scene || typeof scene.id !== 'string') return ['no scene'];
    bi(scene.name, 'scene name', LIMITS.nameZh, LIMITS.nameEn);
    if (KINDS.indexOf(scene.kind) < 0) say('kind ' + scene.kind);
    var sp = scene.spaces || [], ids = {};
    if (opts.strict && (sp.length < 4 || sp.length > 7)) say('a scene has 4–7 spaces, not ' + sp.length);
    if (!sp.length) say('no spaces');
    var grids = {};
    sp.forEach(function (s) {
      var w = 'space ' + s.id; if (ids[s.id]) say(w + ' twice'); ids[s.id] = 1; bi(s.name, w + ' name', LIMITS.nameZh, LIMITS.nameEn);
      if (!(s.w >= 3 && s.w <= 140 && s.d >= 3 && s.d <= 140)) say(w + ': size ' + s.w + '×' + s.d);
      if (!s.outdoor && !(s.height >= 2.4 && s.height <= 30)) say(w + ': height');
      if (typeof s.representative !== 'boolean') say(w + ': representative must be true or false');
      if (!THEMES[s.theme]) say(w + ': theme ' + s.theme); if (FLOORS.indexOf(s.floor) < 0) say(w + ': floor ' + s.floor);
      if (!s.outdoor && CEILINGS.indexOf(s.ceiling) < 0) say(w + ': ceiling ' + s.ceiling);
      var reacts = 0;
      expand(s).forEach(function (it) {
        var k = KIT[it.k], wi = w + ' item ' + it.src + ' (' + it.k + ')'; if (!k) return say(wi + ': not in the kit');
        if (k.on === 'wall') { if (WALLS.indexOf(it.wall) < 0) say(wi + ': wall'); else { var L = onWall(s, it.wall).len, half = num(it.w, 1) / 2; if (Math.abs(num(it.at, 0)) + half > L / 2 + 1e-6) say(wi + ': off its wall'); } if (s.outdoor) say(wi + ': a wall item outdoors'); }
        else { if (!(Math.abs(num(it.x, 1e9)) <= s.w / 2 && Math.abs(num(it.z, 1e9)) <= s.d / 2)) say(wi + ': outside the space'); }
        if (k.on === 'floor' && it.k === 'building' && BUILDING_STYLES.indexOf(it.style) < 0) say(wi + ': building style ' + it.style);
        var rc = reactOf(it); if (rc) { reacts++;
          if (REACTS.indexOf(rc.kind) < 0) say(wi + ': react ' + rc.kind);
          if (!(rc.r > 0 && rc.r <= 8)) say(wi + ': react r is 0–8 m');
          if (rc.say) bi(rc.say, wi + ' react say', 40, 100);
          if (rc.kind === 'custom' && !(rc.fn && scene.reactors && typeof scene.reactors[rc.fn] === 'function')) say(wi + ': custom react needs scene.reactors.' + rc.fn); }
      });
      if (reacts > MAX_REACT) say(w + ': more than ' + MAX_REACT + ' reactive items');
      (s.items || []).forEach(function (it, n) { if (it.grid && !(Array.isArray(it.grid) && it.grid.length === 4 && it.grid.every(function (v) { return typeof v === 'number' && isFinite(v); }))) say(w + ' item ' + n + ': grid is [nx, nz, dx, dz]'); });
      var di = {}; (s.doors || []).forEach(function (d) {
        var wd = w + ' door ' + d.id; if (di[d.id]) say(wd + ' twice'); di[d.id] = 1;
        if (d.style && DOOR_STYLES.indexOf(d.style) < 0) say(wd + ': style ' + d.style);
        if (d.label) bi(d.label, wd + ' label', LIMITS.nameZh, LIMITS.nameEn);
        if (d.wall) { if (WALLS.indexOf(d.wall) < 0) return say(wd + ': wall'); if (s.outdoor) say(wd + ': a wall door outdoors'); var L = onWall(s, d.wall).len; if (Math.abs(num(d.at, 0)) + num(d.w, 1.2) / 2 > L / 2 - 0.15) say(wd + ': off its wall'); }
        else if (!(FACEV[d.face] && Math.abs(num(d.x, 1e9)) < s.w / 2 && Math.abs(num(d.z, 1e9)) < s.d / 2)) say(wd + ': a portal needs x, z inside and a face');
      });
      (s.doors || []).forEach(function (a, i) { (s.doors || []).forEach(function (b, j) { if (j <= i || !a.wall || a.wall !== b.wall) return; if (Math.abs(num(a.at, 0) - num(b.at, 0)) < (num(a.w, 1.2) + num(b.w, 1.2)) / 2 + 0.2) say(w + ': doors ' + a.id + ' and ' + b.id + ' overlap'); }); });
      var g = grids[s.id] = grid(s);
      (s.doors || []).forEach(function (d) {   // nothing in the way of a door's 1.2 m approach
        if (d.blocked) return; var sp0 = doorSpot(s, d), base = d.wall ? onWall(s, d.wall, d.at, 0) : { x: num(d.x, 0), z: num(d.z, 0) }, tx = -sp0.nz, tz = sp0.nx;
        for (var r = d.wall ? 0.5 : num(d.r, 0.9); r <= APPROACH + 1e-6; r += G) for (var o = -0.25; o <= 0.25; o += 0.25) { var p = { x: base.x + sp0.nx * r + tx * o, z: base.z + sp0.nz * r + tz * o }; if (!freeAt(g, p)) { say(w + ' door ' + d.id + ': its approach is blocked at ' + p.x.toFixed(2) + ',' + p.z.toFixed(2)); return; } }
      });
    });
    // links and exits
    var used = {}, exits = 0;
    (scene.links || []).forEach(function (l, n) {
      if (!Array.isArray(l) || l.length !== 2) return say('link ' + n + ': two ends');
      l.forEach(function (ref) { var d = door(scene, ref); if (!d) return say('link ' + n + ': no door ' + ref); if (d.door.exit || d.door.blocked) say('link ' + n + ': ' + ref + ' is an exit or blocked'); if (used[ref]) say('door ' + ref + ' linked twice'); used[ref] = 1; });
      if (String(l[0]).split(':')[0] === String(l[1]).split(':')[0]) say('link ' + n + ': both ends in one space');
    });
    sp.forEach(function (s) { (s.doors || []).forEach(function (d) { var ref = s.id + ':' + d.id; if (d.exit) exits++; if (!d.exit && !d.blocked && !used[ref]) say('door ' + ref + ' leads nowhere (link it, or make it exit or blocked)'); }); });
    if (!exits) say('no exit');
    // spawn, and reaching everything
    var sp0 = scene.spawn && space(scene, scene.spawn.space);
    if (!sp0) say('spawn space'); else if (!freeAt(grids[sp0.id], scene.spawn)) say('spawn is not free');
    var reached = {}, entry = {};
    if (sp0) { reached[sp0.id] = 1; entry[sp0.id] = { x: scene.spawn.x, z: scene.spawn.z }; var q = [sp0.id];
      while (q.length) { var sid = q.shift(), s = space(scene, sid), g = grids[sid], e = entry[sid];
        (s.doors || []).forEach(function (d) {
          if (d.blocked) return; var spot = doorSpot(s, d), ref = sid + ':' + d.id, pth = path(g, e, spot), end = pth[pth.length - 1];
          if (!pth.length || Math.hypot(end.x - spot.x, end.z - spot.z) > 0.3) return say('door ' + ref + ' cannot be reached');
          for (var i = 1; i < pth.length; i++) if (!clear(g, pth[i - 1], pth[i])) say('door ' + ref + ': path not clean');
          var other = linkOf(scene, ref); if (!other) return; var od = door(scene, other); if (!od) return;
          if (!reached[od.space.id]) { reached[od.space.id] = 1; entry[od.space.id] = doorSpot(od.space, od.door); q.push(od.space.id); }
        });
      }
      sp.forEach(function (s) { if (!reached[s.id]) say('space ' + s.id + ' cannot be reached from the spawn'); });
    }
    // points of interest
    var pid = {}, names = scene.skillNames || {};
    Object.keys(names).forEach(function (k) { bi(names[k], 'skill ' + k, 24, 60); });
    var srcN = scene.sourceNames || {}; Object.keys(srcN).forEach(function (k) { bi(srcN[k], 'source name ' + k, 30, 80); });
    (scene.pois || []).forEach(function (p) {
      var w = 'poi ' + p.id; if (pid[p.id]) say(w + ' twice'); pid[p.id] = 1;
      bi(p.title, w + ' title', LIMITS.titleZh, LIMITS.titleEn); bi(p.text, w + ' text', LIMITS.textZh, LIMITS.textEn);
      if (!Array.isArray(p.src) || !p.src.length) say(w + ': no sources');
      (p.skills || []).forEach(function (k) { if (!names[k]) say(w + ': skill ' + k + ' has no name'); });
      var s = space(scene, p.space); if (!s) return say(w + ': space ' + p.space);
      if (!(Math.abs(num(p.x, 1e9)) <= s.w / 2 && Math.abs(num(p.z, 1e9)) <= s.d / 2 && num(p.y, -1) >= 0)) say(w + ': x, z, y');
      var g = grids[s.id], e = entry[s.id]; if (!g || !e) return;
      if (p.stand && !freeAt(g, p.stand)) say(w + ': its stand is not free');
      var st = standOf(g, p), pth = st ? path(g, e, st) : [], end = pth[pth.length - 1];
      if (!st || !pth.length || Math.hypot(end.x - st.x, end.z - st.z) > 0.3) say(w + ': its stand cannot be reached');
      else if (Math.hypot(st.x - p.x, st.z - p.z) > 4) say(w + ': its stand is more than 4 m away');
    });
    return bad;
  }

  return {
    G: G, R: R, STEP: STEP, APPROACH: APPROACH, WALLS: WALLS, FACE: FACE, KINDS: KINDS, FLOORS: FLOORS, CEILINGS: CEILINGS, DOOR_STYLES: DOOR_STYLES,
    BUILDING_STYLES: BUILDING_STYLES, THEMES: THEMES, KIT: KIT, KIT_NAMES: KIT_NAMES, LIMITS: LIMITS, SAFETY: SAFETY,
    SCENE_FILES: SCENE_FILES, INTERIORS: INTERIORS, sceneFile: sceneFile, REACTS: REACTS, MAX_REACT: MAX_REACT, reactOf: reactOf,
    num: num, rotOf: rotOf, size: size, expand: expand, onWall: onWall, doorSpot: doorSpot, footprints: footprints, levels: levels, groundAt: groundAt,
    grid: grid, cell: cell, freeAt: freeAt, heightAt: heightAt, canStep: canStep, nearest: nearest, reachMap: reachMap, clear: clear, path: path, slide: slide,
    standOf: standOf, occluders: occluders, firstHit: firstHit, space: space, door: door, linkOf: linkOf, validate: validate, Heap: Heap
  };
});
