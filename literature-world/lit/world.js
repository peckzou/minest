/* Minest · 文学世界 — the island. The tile and block tables are the Philosophers' Island's own (its textures.js and
   mesher.js are loaded as they are and read them as window.PIWorld), copied here by tools so the two cannot drift
   apart silently: tests/literature-world compares them. The island itself is new: a round island, a square with an
   open book in the middle, four districts on four sides, a street through each, one house per work. */
(function (root) {
  'use strict';
  const T = {
    grass: 0, grassSide: 1, dirt: 2, rock: 3, rubble: 4, slates: 5, path: 6, gravel: 7,
    pine: 8, bark: 9, trunkTop: 10, beech: 11, brook: 12, ashlar: 13, limeSmooth: 14, limeCarved: 15,
    brick: 16, slate: 17, glass: 18, door: 19, gold: 20, marble: 21, drystone: 22, coping: 23,
    oak: 24, oakCarved: 25, parquet: 26, plaster: 27, beams: 28, coffer: 29, carpet: 30, lamp: 31,
    wool: 32, planks: 33, curtain: 34, dresser: 35, moss: 36, iron: 37, balus: 38, meadow: 39,
    stove: 40, stained: 41, books: 42, fire: 43, flower: 44, fall: 45, tarmac: 46, flagstone: 47,
    bath: 48, wheat: 49, loom: 50, lead: 51, hedge: 52, silk: 53, cedar: 54, rug: 55,
    ivy: 56, casement: 57, yew: 58, willow: 59, sack: 60, millstone: 61, hood: 62, bottles: 63
  };

  const B = {
    AIR: 0, GRASS: 1, DIRT: 2, ROCK: 3, SNOW: 4, PATH: 5, GRAVEL: 6, PINE: 7, BARK: 8, BEECH: 9, BROOK: 10,
    LIME: 11, LIMES: 12, LIMEC: 13, BRICK: 14, SLATE: 15, GLASS: 16, DOOR: 17, GOLD: 18, MARBLE: 19,
    OAK: 22, OAKC: 23, PARQ: 24, PLASTER: 25, COFFER: 27, CARPET: 28, LAMP: 29, BED: 30, TABLE: 31, CHAIR: 32,
    BENCH: 33, CURTAIN: 34, MOSS: 36, IRON: 37, BALUS: 38, MEADOW: 39, STOVE: 40, BOOKS: 42, FIRE: 43,
    FLOWER: 44, PLANKS: 49, BATH: 50, WHEAT: 52, LEAD: 54, HEDGE: 55, SOFA: 59,
    ROOF: 61, RUBBLE: 62, DRYW: 63, LANE: 64, FLAGS: 65, BEAM: 66, DRESSER: 67, PORTAL: 69, CASE: 70,
    YEW: 71, WILLOW: 72, MILLST: 74, IVY: 75, HOOD: 76, RUG: 78
  };

  const BI = [];
  function def(id, name, top, side, bottom, glow, jit, lit) {
    BI[id] = { name, top, side, bottom: bottom == null ? side : bottom, glow: !!glow, lit: !!lit, jit: jit == null ? 0.06 : jit };
  }
  def(B.AIR, 'air', 0, 0);
  def(B.GRASS, 'grass', T.grass, T.grassSide, T.dirt, false, 0.1);
  def(B.MEADOW, 'meadow', T.meadow, T.grassSide, T.dirt, false, 0.1);
  def(B.DIRT, 'earth', T.dirt, T.dirt, T.dirt, false, 0.1);
  def(B.ROCK, 'rock', T.rock, T.rock, T.rock, false, 0.09);
  def(B.SNOW, 'snow', T.limeSmooth, T.limeSmooth, T.rock, false, 0.04);
  def(B.PATH, 'cobbles', T.path, T.rock, T.rock, false, 0.05);
  def(B.GRAVEL, 'gravel', T.gravel, T.gravel, T.gravel, false, 0.09);
  def(B.PINE, 'pine', T.pine, T.pine, T.pine, false, 0.14);
  def(B.BEECH, 'leaves', T.beech, T.beech, T.beech, false, 0.15);
  def(B.BARK, 'trunk', T.trunkTop, T.bark, T.trunkTop, false, 0.08);
  def(B.BROOK, 'water', T.brook, T.brook, T.brook, false, 0.06);
  def(B.LIME, 'ashlar', T.ashlar, T.ashlar, T.ashlar, false, 0.03);
  def(B.LIMES, 'smooth stone', T.limeSmooth, T.limeSmooth, T.limeSmooth, false, 0.025);
  def(B.LIMEC, 'fluted column', T.limeSmooth, T.limeCarved, T.limeSmooth, false, 0.025);
  def(B.BRICK, 'brick', T.brick, T.brick, T.brick, false, 0.04);
  def(B.SLATE, 'slate', T.slate, T.slate, T.beams, false, 0.04);
  def(B.GLASS, 'window', T.glass, T.glass, T.glass, true, 0);
  def(B.DOOR, 'door', T.door, T.door, T.door, false, 0.02);
  def(B.GOLD, 'gold / brass', T.gold, T.gold, T.gold, false, 0.04);
  def(B.MARBLE, 'marble', T.marble, T.marble, T.marble, false, 0.025);
  def(B.OAK, 'oak', T.oak, T.oak, T.oak, false, 0.04);
  def(B.OAKC, 'carved oak', T.oakCarved, T.oakCarved, T.oakCarved, false, 0.04);
  def(B.PARQ, 'checker floor', T.parquet, T.oak, T.oak, false, 0.02);
  def(B.PLASTER, 'plaster', T.plaster, T.plaster, T.plaster, false, 0.02);
  def(B.COFFER, 'coffer ceiling', T.coffer, T.oak, T.coffer, false, 0.02);
  def(B.CARPET, 'baize / carpet', T.carpet, T.oak, T.oak, false, 0.02);
  def(B.LAMP, 'lantern', T.lamp, T.lamp, T.lamp, true, 0);
  def(B.BED, 'bed', T.wool, T.oakCarved, T.oak, false, 0.02);
  def(B.TABLE, 'table', T.oak, T.oakCarved, T.oak, false, 0.03);
  def(B.CHAIR, 'chair', T.curtain, T.oakCarved, T.oak, false, 0.03);
  def(B.BENCH, 'bench', T.oak, T.oakCarved, T.oak, false, 0.03);
  def(B.CURTAIN, 'cloth', T.curtain, T.curtain, T.curtain, false, 0.03);
  def(B.MOSS, 'moss', T.moss, T.moss, T.moss, false, 0.14);
  def(B.IRON, 'iron', T.iron, T.iron, T.iron, false, 0.04);
  def(B.BALUS, 'balustrade', T.oak, T.balus, T.oak, false, 0.02);
  def(B.STOVE, 'hearth stove', T.stove, T.stove, T.stove, false, 0.02);
  def(B.BOOKS, 'bookshelf', T.oak, T.books, T.oak, false, 0.02);
  def(B.FIRE, 'fire', T.fire, T.fire, T.fire, false, 0, true);
  def(B.FLOWER, 'flowers', T.flower, T.flower, T.flower, false, 0.1);
  def(B.PLANKS, 'planks', T.planks, T.planks, T.planks, false, 0.05);
  def(B.BATH, 'honey stone', T.bath, T.bath, T.bath, false, 0.035);
  def(B.WHEAT, 'wheat', T.wheat, T.wheat, T.dirt, false, 0.08);
  def(B.LEAD, 'lead roof', T.lead, T.lead, T.lead, false, 0.04);
  def(B.HEDGE, 'hedge', T.hedge, T.hedge, T.hedge, false, 0.1);
  def(B.SOFA, 'sofa', T.curtain, T.curtain, T.oak, false, 0.03);
  def(B.ROOF, 'tile roof', T.slates, T.slates, T.beams, false, 0.05);
  def(B.RUBBLE, 'rubble', T.rubble, T.rubble, T.rubble, false, 0.035);
  def(B.DRYW, 'dry wall', T.coping, T.drystone, T.drystone, false, 0.06);
  def(B.LANE, 'lane', T.tarmac, T.rock, T.rock, false, 0.03);
  def(B.FLAGS, 'flagstones', T.flagstone, T.rubble, T.rubble, false, 0.03);
  def(B.BEAM, 'beams', T.planks, T.oak, T.beams, false, 0.02);
  def(B.DRESSER, 'cabinet', T.oak, T.dresser, T.oak, false, 0.02);
  def(B.PORTAL, 'interaction portal', T.stained, T.stained, T.stained, false, 0, true);
  def(B.CASE, 'casement', T.casement, T.casement, T.casement, true, 0);
  def(B.YEW, 'cypress / yew', T.yew, T.yew, T.yew, false, 0.14);
  def(B.WILLOW, 'bamboo / willow', T.willow, T.willow, T.willow, false, 0.14);
  def(B.MILLST, 'gear / stone', T.millstone, T.rock, T.millstone, false, 0.03);
  def(B.IVY, 'ivy', T.ivy, T.ivy, T.ivy, false, 0.12);
  def(B.HOOD, 'drip mould', T.limeSmooth, T.hood, T.limeSmooth, false, 0.02);
  def(B.RUG, 'rug', T.rug, T.oak, T.beams, false, 0.02);

  /* ---- the island ---------------------------------------------------------------------------------------------- */
  var W = 160, D = 160, H = 48, CX = 80, CZ = 80, RADIUS = 74, BASE = 12, WATER_Y = 10.6;
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash3(x, y, z) { var h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  /* where each district's houses stand: [x, z] in order, and which way their doors face (towards their street) */
  var PLAN = {
    classics: { street: 'ns', sites: [[68, 61], [92, 61], [68, 50], [92, 50], [68, 39], [92, 39], [68, 28], [92, 28], [68, 17], [92, 17]] },
    film: { street: 'ew', sites: [[104, 68], [104, 92], [116, 68], [116, 92], [128, 68], [128, 92]] },
    animation: { street: 'ew', sites: [[56, 68], [56, 92], [44, 68], [44, 92], [32, 68], [32, 92]] },
    picture: { street: 'ns', sites: [[68, 102], [92, 102], [68, 114], [92, 114], [68, 126], [92, 126]] }
  };
  function districtAt(x, z) { var dx = x - CX, dz = z - CZ; if (Math.abs(dx) >= Math.abs(dz)) return dx > 0 ? 'film' : 'animation'; return dz < 0 ? 'classics' : 'picture'; }
  /* the classics stand on a hill: the street climbs one block every nine */
  function groundAt(x, z) { var rise = clamp((62 - z) / 9, 0, 5), f = clamp(1 - (Math.abs(x - CX) - 30) / 12, 0, 1); return BASE + Math.round(rise * f); }

  function create(works, seed) {
    var rnd = mulberry32(seed || 2026), blocks = new Uint8Array(W * D * H), cols = new Uint8Array(W * D * H), palette = [[1, 1, 1]], palMap = { '100,100,100': 0 };
    function pal(c) { var k = Math.round(c[0] * 100) + ',' + Math.round(c[1] * 100) + ',' + Math.round(c[2] * 100); if (palMap[k] == null) { palMap[k] = palette.length; palette.push([c[0], c[1], c[2]]); } return palMap[k]; }
    function inb(x, y, z) { return x >= 0 && x < W && z >= 0 && z < D && y >= 0 && y < H; }
    function idx(x, y, z) { return x + W * z + W * D * y; }
    function set(x, y, z, id, c) { if (!inb(x, y, z)) return; var i = idx(x, y, z); blocks[i] = id; cols[i] = c || 0; }
    function get(x, y, z) { return inb(x, y, z) ? blocks[idx(x, y, z)] : 0; }
    function box(x0, y0, z0, x1, y1, z1, id, c) { for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) set(x, y, z, id, c); }
    var hm = new Int16Array(W * D), taken = new Uint8Array(W * D);   // ground height · 1 where a house, a street or the square is
    function reserve(x0, z0, x1, z1) { for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) if (x >= 0 && x < W && z >= 0 && z < D) taken[x + W * z] = 1; }

    // ---- land
    for (var z = 0; z < D; z++) for (var x = 0; x < W; x++) {
      var dx = x - CX, dz = z - CZ, d = Math.sqrt(dx * dx + dz * dz), edge = RADIUS + (hash3(Math.floor(x / 6), 1, Math.floor(z / 6)) - 0.5) * 5;
      if (d > edge) { box(x, 0, z, x, 7 - Math.min(4, Math.floor((d - edge) / 6)), z, B.ROCK); hm[x + W * z] = -1; continue; }
      var g = groundAt(x, z), shore = d > edge - 4; if (shore) g = BASE - 1;
      var dist = districtAt(x, z), top = shore ? B.BATH : dist === 'classics' ? B.GRASS : dist === 'film' ? B.FLAGS : dist === 'animation' ? B.MOSS : B.MEADOW;
      if (!shore && dist === 'picture' && hash3(x, 7, z) < 0.07) top = B.FLOWER;
      if (!shore && dist === 'animation' && hash3(x, 9, z) < 0.3) top = B.GRASS;
      box(x, 0, z, x, g - 4, z, B.ROCK); box(x, g - 3, z, x, g - 2, z, B.DIRT); set(x, g - 1, z, top);
      hm[x + W * z] = g;
    }
    function G(x, z) { return hm[clamp(x, 0, W - 1) + W * clamp(z, 0, D - 1)]; }
    function pave(x, z, id) { var g = G(x, z); if (g > 0) { set(x, g - 1, z, id); taken[x + W * z] = 1; } }

    // ---- the square and the four streets
    for (var pz = CZ - 13; pz <= CZ + 13; pz++) for (var px = CX - 13; px <= CX + 13; px++) { var pr = Math.hypot(px - CX, pz - CZ); if (pr <= 13) pave(px, pz, pr > 11.5 ? B.PATH : pr > 9.5 && pr <= 10.5 ? B.BATH : pr > 6.5 && pr <= 7.5 ? B.PATH : B.FLAGS); }
    [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(function (q) { var qg = G(CX + q[0], CZ + q[1]); set(CX + q[0], qg, CZ + q[1], B.HEDGE); set(CX + q[0], qg + 1, CZ + q[1], B.FLOWER); set(CX + q[0] + (q[0] > 0 ? -1 : 1), qg, CZ + q[1], B.BENCH); });   // four planters with a bench each
    for (var s = 12; s <= 62; s++) for (var o = -1; o <= 1; o++) { pave(CX + o, CZ - s, B.PATH); pave(CX + o, CZ + Math.min(s, 54), B.GRAVEL); pave(CX + Math.min(s, 54), CZ + o, B.LANE); pave(CX - Math.min(s, 54), CZ + o, B.PLANKS); }
    // the open book in the middle of the square: a stone plinth, two leaning pages, a gold spine, flowers round it
    var g0 = G(CX, CZ);
    box(CX - 5, g0, CZ - 2, CX + 5, g0, CZ + 2, B.LIMES); box(CX - 4, g0 + 1, CZ - 1, CX + 4, g0 + 1, CZ + 1, B.OAKC);
    for (var bx = 1; bx <= 4; bx++) { var by = g0 + 2 + (bx > 2 ? 1 : 0); box(CX - bx, g0 + 2, CZ - 1, CX - bx, by, CZ + 1, B.MARBLE); box(CX + bx, g0 + 2, CZ - 1, CX + bx, by, CZ + 1, B.MARBLE); }
    box(CX, g0 + 2, CZ - 1, CX, g0 + 2, CZ + 1, B.GOLD);
    for (var fb = -6; fb <= 6; fb++) [-3, 3].forEach(function (q) { if (Math.abs(fb) > 1) set(CX + fb, g0, CZ + q, fb % 2 ? B.FLOWER : B.HEDGE); });
    reserve(CX - 6, CZ - 3, CX + 6, CZ + 3);

    // ---- a house for every work: nine long, seven deep, the door in the middle of the long side that faces the street.
    // Local cells: u along the house (−4 … 4), v from the back wall (−3) to the front (3). What the blocks cannot say
    // (a smooth pitched roof, chimney pots, grass and flowers) goes to props, drawn by the Philosophers' Island's PIProps.
    var houses = [], count = {}, props = { roofs: [], pots: [], tufts: [] }, lampPosts = [];
    function lampPost(x, z) { var g = G(x, z); if (g < 0 || taken[x + W * z] === 2 || get(x, g, z)) return; lampPosts.push([x + 0.5, g, z + 0.5]); taken[x + W * z] = 2; }   // a slim post, drawn by the page (a block is too fat for a lamp)
    function leafBall(x, y, z, r, id, c) { for (var dy = -r; dy <= r; dy++) for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) { var d = Math.sqrt(dx * dx + dy * dy * 1.5 + dz * dz); if (d <= r + (hash3(x + dx, y + dy, z + dz) - 0.6) * 1.1 && !get(x + dx, y + dy, z + dz)) set(x + dx, y + dy, z + dz, id, c); } }
    function tree(x, z, kind) {
      var g = G(x, z); if (g < 0) return; var h, k;
      if (kind === 'pine') { h = 7 + Math.floor(rnd() * 4); box(x, g, z, x, g + h - 2, z, B.BARK); for (k = 2; k < h; k++) { var r = Math.max(0, Math.round((h - k) * 0.42 - (k % 2 ? 0.5 : 0))); for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dz) <= r + (r > 1 ? 1 : 0) && !get(x + dx, g + k, z + dz)) set(x + dx, g + k, z + dz, B.PINE); } set(x, g + h, z, B.PINE); }
      else if (kind === 'cypress') { h = 6 + Math.floor(rnd() * 3); set(x, g, z, B.BARK); for (k = 1; k <= h; k++) { var rr = k === 1 || k >= h - 1 ? 0 : 1; for (var dz2 = -rr; dz2 <= rr; dz2++) for (var dx2 = -rr; dx2 <= rr; dx2++) if (Math.abs(dx2) + Math.abs(dz2) <= 1 && !get(x + dx2, g + k, z + dz2)) set(x + dx2, g + k, z + dz2, B.YEW); } }
      else { h = 4 + Math.floor(rnd() * 2); box(x, g, z, x, g + h, z, B.BARK); var lc = kind === 'blossom' ? pal([1, 0.72, 0.8]) : 0; leafBall(x, g + h + 1, z, 3, B.BEECH, lc); leafBall(x + (rnd() < 0.5 ? 2 : -2), g + h, z + (rnd() < 0.5 ? 1 : -1), 2, B.BEECH, lc); }
    }
    function house(w, cx, cz, F) {
      var g = G(cx, cz), dst = w.district, tint = pal(w.color), U = [F[1] ? 1 : 0, F[0] ? 1 : 0], u, v, y;
      function X(u, v) { return cx + U[0] * u + F[0] * v; } function Z(u, v) { return cz + U[1] * u + F[1] * v; }
      function put(u, v, y, id, c) { set(X(u, v), y, Z(u, v), id, c); }
      var wall = dst === 'classics' ? B.BATH : dst === 'film' ? B.BRICK : dst === 'animation' ? B.PLANKS : B.PLASTER, wc = dst === 'picture' ? pal([0.55 + w.color[0] * 0.45, 0.55 + w.color[1] * 0.45, 0.55 + w.color[2] * 0.45]) : 0;
      var foot = dst === 'classics' ? B.RUBBLE : dst === 'film' ? B.LIMES : dst === 'animation' ? B.BARK : B.LIME, quoin = dst === 'classics' ? B.LIMES : dst === 'film' ? B.LIMES : dst === 'animation' ? B.BARK : B.LIMES;
      var floor = dst === 'classics' ? B.PARQ : dst === 'film' ? B.CARPET : dst === 'animation' ? B.PLANKS : B.RUG, top = g + (dst === 'film' ? 5 : 4);
      var x0 = Math.min(X(-4, -3), X(4, 3)), x1 = Math.max(X(-4, -3), X(4, 3)), z0 = Math.min(Z(-4, -3), Z(4, 3)), z1 = Math.max(Z(-4, -3), Z(4, 3));
      box(x0 - 1, g - 5, z0 - 1, x1 + 1, g - 2, z1 + 1, B.RUBBLE); box(x0 - 1, g - 1, z0 - 1, x1 + 1, g - 1, z1 + 1, dst === 'film' ? B.FLAGS : B.LIMES);   // footing and a step all round: level ground on the hill
      box(x0, g, z0, x1, g + 12, z1, 0);
      for (u = -4; u <= 4; u++) for (v = -3; v <= 3; v++) {
        put(u, v, g - 1, floor, dst === 'film' ? pal([0.5, 0.1, 0.12]) : dst === 'picture' ? tint : 0);
        var edge = Math.abs(u) === 4 || Math.abs(v) === 3, corner = Math.abs(u) === 4 && Math.abs(v) === 3; if (!edge) continue;
        for (y = g; y < top; y++) put(u, v, y, corner ? quoin : y === g ? foot : wall, corner || y === g ? 0 : wc);
      }
      // the doorway, two windows either side of it with a drip mould over each, windows in the ends and the back
      put(0, 3, g, 0); put(0, 3, g + 1, 0); put(0, 3, g + 2, dst === 'film' ? B.GOLD : B.HOOD); put(-1, 3, g, quoin); put(1, 3, g, quoin); put(-1, 3, g + 1, quoin); put(1, 3, g + 1, quoin);
      [-3, -2, 2, 3].forEach(function (a) { put(a, 3, g + 1, B.CASE); put(a, 3, g + 2, B.CASE); if (dst !== 'film') put(a, 3, g + 3, B.HOOD); });
      [-1, 1].forEach(function (a) { put(-4, a, g + 1, B.CASE); put(-4, a, g + 2, B.CASE); put(4, a, g + 1, B.CASE); put(4, a, g + 2, B.CASE); });
      [-3, 3].forEach(function (a) { put(a, -3, g + 2, B.GLASS); });
      // inside: shelves either side of the poster on the back wall, the lectern before it, and the room's own things
      [-3, -2, 2, 3].forEach(function (a) { put(a, -2, g, dst === 'film' ? B.DRESSER : B.BOOKS); put(a, -2, g + 1, dst === 'film' ? B.CURTAIN : B.BOOKS, dst === 'film' ? tint : 0); if (dst === 'classics') put(a, -2, g + 2, B.BOOKS); });
      put(0, -1, g, B.OAKC);
      if (dst === 'classics') { put(-3, 1, g, B.TABLE); put(-3, 0, g, B.CHAIR, pal([0.5, 0.16, 0.16])); put(-2, 1, g, B.CHAIR, pal([0.5, 0.16, 0.16])); put(3, 0, g, B.STOVE); put(3, 0, g + 1, B.FIRE); put(3, 1, g, B.BENCH); put(0, 1, g - 1, B.RUG); put(0, 0, g - 1, B.RUG); }
      else if (dst === 'film') { for (u = -3; u <= 3; u++) if (u) { put(u, 1, g, B.CHAIR, pal([0.6, 0.1, 0.12])); if (Math.abs(u) > 1) put(u, 0, g, B.CHAIR, pal([0.6, 0.1, 0.12])); } }
      else if (dst === 'animation') { put(-3, 0, g, B.TABLE); put(-3, 1, g, B.TABLE); put(-2, 1, g, B.BENCH); put(3, 1, g, B.DRESSER); put(3, 0, g, B.STOVE); put(3, 0, g + 1, B.FIRE); put(-3, 0, g + 1, B.LAMP); }
      else { put(-3, 1, g, B.SOFA, tint); put(-3, 0, g, B.SOFA, tint); put(3, 1, g, B.BED, 0); put(2, 1, g, B.TABLE); put(3, -1, g, B.FLOWER); }
      put(-2, 0, top - 1, B.LAMP); put(2, 0, top - 1, B.LAMP);
      // the roof
      var long = U[0] ? 'x' : 'z';
      if (dst === 'film') {   // a flat roof behind a parapet, a canopy of lights over the door, a tall blade sign in the work's colour
        box(x0, top, z0, x1, top, z1, B.LEAD);
        for (u = -4; u <= 4; u++) for (v = -3; v <= 3; v++) if (Math.abs(u) === 4 || Math.abs(v) === 3) put(u, v, top + 1, v === 3 ? B.LIMES : B.BRICK);
        for (u = -3; u <= 3; u++) { put(u, 4, g + 3, B.GOLD); put(u, 4, g + 4, Math.abs(u) % 2 ? B.LAMP : B.CURTAIN, tint); put(u, 5, g + 3, B.GOLD); }
        for (y = top + 2; y <= top + 5; y++) { put(-4, 3, y, B.CURTAIN, tint); put(-4, 4, y, B.CURTAIN, tint); } put(-4, 3, top + 6, B.LAMP); put(-4, 4, top + 6, B.LAMP);
      } else {
        var slope = dst === 'animation' ? 1.25 : dst === 'picture' ? 0.9 : 0.75, rc = dst === 'classics' ? [0.42, 0.44, 0.5] : [0.3 + w.color[0] * 0.6, 0.3 + w.color[1] * 0.6, 0.3 + w.color[2] * 0.6];
        for (u = -4; u <= 4; u++) for (v = -3; v <= 3; v++) { var dd = Math.min(v + 3, 3 - v), th = Math.floor(slope * dd + 1e-6); for (y = top; y < top + th; y++) put(u, v, y, Math.abs(u) === 4 ? wall : B.ROOF, Math.abs(u) === 4 ? wc : 0); }
        props.roofs.push({ x0: x0, z0: z0, x1: x1, z1: z1, axis: long, y0: top, s: slope, ov: 0.5, og: 0.35, e0: 0, e1: 0, g0: true, g1: true, c: rc, gc: dst === 'picture' ? palette[wc] : dst === 'classics' ? [0.86, 0.76, 0.56] : [0.62, 0.48, 0.34], gt: 'rubble' });
        if (dst !== 'animation') { var chy = top + Math.ceil(slope * 3) + 2; for (y = top; y < chy; y++) put(3, -1, y, dst === 'classics' ? B.RUBBLE : B.BRICK); put(3, -1, chy, B.LIMES); props.pots.push([X(3, -1) + 0.5, chy + 1, Z(3, -1) + 0.5]); }
      }
      // the front garden: a path from the door to the street, and what each district grows or builds beside it
      var reach = 0;
      for (v = 4; v <= 12; v++) { var qx = X(0, v), qz = Z(0, v); if (taken[qx + W * qz] === 1 && v > 4) break; reach = v; pave(qx, qz, dst === 'film' ? B.CARPET : dst === 'picture' ? B.GRAVEL : dst === 'animation' ? B.PLANKS : B.FLAGS); if (dst === 'film') cols[idx(qx, G(qx, qz) - 1, qz)] = pal([0.6, 0.1, 0.12]); }
      reserve(x0 - 2, z0 - 2, x1 + 2, z1 + 2); for (v = 4; v <= reach; v++) for (u = -4; u <= 4; u++) taken[X(u, v) + W * Z(u, v)] = taken[X(u, v) + W * Z(u, v)] || 3;
      function atG(u, v, id, c, up) { var ax = X(u, v), az = Z(u, v), ag = G(ax, az); if (ag < 0 || get(ax, ag, az)) return; set(ax, ag + (up || 0), az, id, c); taken[ax + W * az] = 2; }
      if (dst === 'classics') { for (u = -4; u <= 4; u++) if (Math.abs(u) > 1) atG(u, 6, B.DRYW); [-3, 3].forEach(function (a) { atG(a, 4, B.FLOWER); atG(a, 5, B.HEDGE); }); }
      else if (dst === 'picture') { for (u = -4; u <= 4; u++) if (Math.abs(u) > 1) atG(u, 6, B.HEDGE); [-3, -2, 2, 3].forEach(function (a) { atG(a, 4, B.FLOWER, pal(w.color)); atG(a, 5, B.FLOWER); }); }
      else if (dst === 'animation') { atG(-3, 5, B.BARK); atG(-2, 5, B.BARK); atG(3, 4, B.MOSS); atG(3, 5, B.FLOWER); }
      else { [-3, 3].forEach(function (a) { atG(a, 5, B.LIMES); atG(a, 5, B.LAMP, 0, 1); }); }
      lampPost(X(5, 5), Z(5, 5));
      var ex = X(0, 10), ez = Z(0, 10);   // arrive on the street side of the garden, far enough back to see the whole front
      houses.push({ id: w.id, district: dst, x: cx + 0.5, z: cz + 0.5, g: g, top: top + (dst === 'film' ? 7 : Math.ceil(slope * 3.5) + 1), F: F, U: U, door: { x: X(0, 3) + 0.5, z: Z(0, 3) + 0.5 }, entry: { x: ex + 0.5, z: ez + 0.5, y: G(ex, ez) }, stand: { x: X(0, -1) + 0.5, y: g + 1, z: Z(0, -1) + 0.5 },
        poster: { x: cx + 0.5 - F[0] * 2.46, y: g + 2.05, z: cz + 0.5 - F[1] * 2.46 }, sign: dst === 'film' ? { x: cx + 0.5 + F[0] * 5.56, y: g + 2.6, z: cz + 0.5 + F[1] * 5.56 } : { x: cx + 0.5 + F[0] * 3.56, y: g + 3.45, z: cz + 0.5 + F[1] * 3.56 } });   // a cinema's name is on the front of its canopy
    }
    (works || []).forEach(function (w) {
      var p = PLAN[w.district]; if (!p) return; var n = count[w.district] || 0, site = p.sites[n]; count[w.district] = n + 1; if (!site) return;
      house(w, site[0], site[1], p.street === 'ns' ? [site[0] < CX ? 1 : -1, 0] : [0, site[1] < CZ ? 1 : -1]);
    });

    // ---- what grows: cypresses up the classics' street, a forest round the cabins, blossom in the garden, grass and flowers everywhere
    for (var cy = 22; cy <= 60; cy += 11) { [[CX - 4, CZ - cy - 5], [CX + 4, CZ - cy - 5]].forEach(function (q) { if (!taken[q[0] + W * q[1]]) { tree(q[0], q[1], 'cypress'); reserve(q[0], q[1], q[0], q[1]); } }); }
    for (var t = 0; t < 900; t++) {
      var tx = 6 + Math.floor(rnd() * (W - 12)), tz = 6 + Math.floor(rnd() * (D - 12)), tg = G(tx, tz); if (tg < 0 || get(tx, tg - 1, tz) === B.BATH) continue;
      var dd = districtAt(tx, tz), want = dd === 'animation' ? 1 : dd === 'classics' ? 0.3 : dd === 'picture' ? 0.3 : 0.1; if (rnd() > want) continue;
      var free = true, gap = dd === 'animation' ? 2 : 3; for (var a = -gap; a <= gap && free; a++) for (var b2 = -gap; b2 <= gap; b2++) if (taken[clamp(tx + a, 0, W - 1) + W * clamp(tz + b2, 0, D - 1)]) { free = false; break; }
      if (!free) continue; tree(tx, tz, dd === 'animation' ? (rnd() < 0.65 ? 'pine' : 'oak') : dd === 'picture' ? (rnd() < 0.6 ? 'blossom' : 'oak') : 'oak'); reserve(tx - 2, tz - 2, tx + 2, tz + 2);
    }
    for (var L = 20; L <= 56; L += 12) { lampPost(CX + 3, CZ - L); lampPost(CX - 3, CZ + L); lampPost(CX + L, CZ + 3); lampPost(CX - L, CZ - 3); }
    for (var gz = 4; gz < D - 4; gz++) for (var gx = 4; gx < W - 4; gx++) {
      var gg = hm[gx + W * gz]; if (gg < 0 || taken[gx + W * gz] === 1 || taken[gx + W * gz] === 2 || get(gx, gg, gz)) continue; var tb = get(gx, gg - 1, gz); if (tb !== B.GRASS && tb !== B.MEADOW && tb !== B.MOSS) continue;
      var hv = hash3(gx, 5, gz), gd = districtAt(gx, gz), dens = gd === 'film' ? 0 : gd === 'animation' ? 0.2 : 0.16; if (hv > dens) continue;
      var kind = gd === 'picture' ? (hash3(gx, 6, gz) < 0.5 ? 2 : 0) : gd === 'animation' ? (hash3(gx, 6, gz) < 0.3 ? 3 : 0) : (hash3(gx, 6, gz) < 0.22 ? 2 : 0);
      props.tufts.push([gx + 0.2 + rnd() * 0.6, gg, gz + 0.2 + rnd() * 0.6, kind, 0.75 + rnd() * 0.5]);
    }

    var sg = G(CX, CZ + 10);
    return { W: W, D: D, H: H, BASE: BASE, WATER_Y: WATER_Y, blocks: blocks, cols: cols, palette: palette, B: B, BI: BI, T: T, hm: hm, get: get, inb: inb, idx: idx, houses: houses, lampPosts: lampPosts, ground: G, props: props, PHILOSOPHERS: [], topH: new Int16Array(W * D),
      spawn: { x: CX + 0.5, y: sg, z: CZ + 10.5, yaw: 0 }   /* on the square, looking over the open book up the classics' hill */, centre: { x: CX, z: CZ } };
  }

  var api = { W: W, D: D, H: H, WATER_Y: WATER_Y, B: B, BI: BI, T: T, PLAN: PLAN, create: create, hash3: hash3, mulberry32: mulberry32, districtAt: districtAt, groundAt: groundAt };
  root.LitWorld = api;
  root.PIWorld = root.PIWorld || { W: W, D: D, H: H, WATER_Y: WATER_Y, B: B, BI: BI, T: T, hash3: hash3, mulberry32: mulberry32 };   // what the island's textures.js and mesher.js read
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
