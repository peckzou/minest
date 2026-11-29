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
  var W = 160, D = 160, H = 48, CX = 80, CZ = 80, RADIUS = 70, BASE = 12, WATER_Y = 10.6;
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash3(x, y, z) { var h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  /* where each district's houses stand: [x, z] in order, and which way their doors face (towards their street) */
  var PLAN = {
    classics: { street: 'ns', sites: [[66, 60], [94, 60], [66, 50], [94, 50], [66, 40], [94, 40], [66, 30], [94, 30], [66, 20], [94, 20]] },
    film: { street: 'ew', sites: [[102, 70], [102, 90], [114, 70], [114, 90], [126, 70], [126, 90]] },
    animation: { street: 'ew', sites: [[58, 70], [58, 90], [46, 70], [46, 90], [34, 70], [34, 90]] },
    picture: { street: 'ns', sites: [[70, 102], [90, 102], [70, 114], [90, 114], [70, 126], [90, 126]] }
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
    for (var pz = CZ - 13; pz <= CZ + 13; pz++) for (var px = CX - 13; px <= CX + 13; px++) { var pr = Math.hypot(px - CX, pz - CZ); if (pr <= 13) pave(px, pz, pr > 11.5 ? B.PATH : (px + pz) % 2 ? B.FLAGS : B.LIMES); }
    for (var s = 12; s <= 62; s++) for (var o = -1; o <= 1; o++) { pave(CX + o, CZ - s, B.PATH); pave(CX + o, CZ + Math.min(s, 54), B.GRAVEL); pave(CX + Math.min(s, 54), CZ + o, B.LANE); pave(CX - Math.min(s, 54), CZ + o, B.PLANKS); }
    // the open book in the middle of the square
    var g0 = G(CX, CZ);
    box(CX - 4, g0, CZ - 2, CX + 4, g0, CZ + 2, B.LIMES);
    for (var bx = 1; bx <= 4; bx++) { var by = g0 + 1 + Math.floor(bx / 2); box(CX - bx, g0 + 1, CZ - 2, CX - bx, by, CZ + 2, B.MARBLE); box(CX + bx, g0 + 1, CZ - 2, CX + bx, by, CZ + 2, B.MARBLE); }
    box(CX, g0 + 1, CZ - 2, CX, g0 + 1, CZ + 2, B.GOLD);
    reserve(CX - 5, CZ - 3, CX + 5, CZ + 3);

    // ---- a house for every work
    var houses = [], count = {};
    function lampPost(x, z) { var g = G(x, z); if (g < 0) return; box(x, g, z, x, g + 2, z, B.IRON); set(x, g + 3, z, B.LAMP); taken[x + W * z] = 1; }
    function tree(x, z, kind) {
      var g = G(x, z); if (g < 0) return; var h = 4 + Math.floor(rnd() * 3), leaf = kind === 'pine' ? B.PINE : B.BEECH;
      box(x, g, z, x, g + h - 1, z, B.BARK);
      for (var dy = -1; dy <= 2; dy++) { var r = dy === 2 ? 1 : 2; for (var dz2 = -r; dz2 <= r; dz2++) for (var dx2 = -r; dx2 <= r; dx2++) if (Math.abs(dx2) + Math.abs(dz2) < r * 2 && !get(x + dx2, g + h + dy, z + dz2)) set(x + dx2, g + h + dy, z + dz2, leaf); }
    }
    function house(w, cx, cz, face) {
      var g = G(cx, cz), x0 = cx - 3, x1 = cx + 3, z0 = cz - 3, z1 = cz + 3, tint = pal(w.color), dst = w.district, y, i;
      var wall = dst === 'classics' ? B.BATH : dst === 'film' ? B.BRICK : dst === 'animation' ? B.PLANKS : B.PLASTER;
      var floor = dst === 'classics' ? B.PARQ : dst === 'film' ? B.CARPET : dst === 'animation' ? B.OAK : B.RUG;
      box(x0 - 1, g - 4, z0 - 1, x1 + 1, g - 1, z1 + 1, B.RUBBLE);   // footing: level ground on the hill
      box(x0, g - 1, z0, x1, g - 1, z1, floor, dst === 'film' || dst === 'picture' ? tint : 0);
      for (y = g; y <= g + 3; y++) for (var zz = z0; zz <= z1; zz++) for (var xx = x0; xx <= x1; xx++) {
        var onEdge = xx === x0 || xx === x1 || zz === z0 || zz === z1; if (!onEdge) { set(xx, y, zz, 0); continue; }
        var corner = (xx === x0 || xx === x1) && (zz === z0 || zz === z1);
        set(xx, y, zz, corner && dst !== 'picture' ? (dst === 'animation' ? B.BARK : B.LIMES) : wall, dst === 'picture' ? tint : 0);
      }
      // the doorway (open, two high) and windows either side of it and on the side walls
      var dxF = face[0], dzF = face[1], doorX = cx + dxF * 3, doorZ = cz + dzF * 3, sx = dzF ? 1 : 0, sz = dxF ? 1 : 0;
      set(doorX, g, doorZ, 0); set(doorX, g + 1, doorZ, 0); set(doorX, g + 2, doorZ, dst === 'film' ? B.GOLD : B.OAKC);
      [-2, 2].forEach(function (k) { set(doorX + sx * k, g + 1, doorZ + sz * k, B.GLASS); set(doorX + sx * k, g + 2, doorZ + sz * k, B.GLASS); });
      [-1, 0, 1].forEach(function (k) { var ax = cx + sx * 3 + dxF * k, az = cz + sz * 3 + dzF * k, bx2 = cx - sx * 3 + dxF * k, bz2 = cz - sz * 3 + dzF * k; if (k) { set(ax, g + 1, az, B.CASE); set(bx2, g + 1, bz2, B.CASE); } });
      // inside: the back wall says what kind of place this is; a lit stand in the middle holds the work
      var backX = cx - dxF * 2, backZ = cz - dzF * 2;
      for (i = -2; i <= 2; i++) for (y = g; y <= g + 2; y++) set(backX + sx * i, y, backZ + sz * i, dst === 'classics' ? B.BOOKS : dst === 'film' ? B.CURTAIN : dst === 'animation' ? B.DRESSER : B.BOOKS, dst === 'film' ? tint : 0);
      var stX = cx - dxF, stZ = cz - dzF;   // the stand: towards the back, so the room is seen from the door
      set(stX, g, stZ, B.TABLE); set(stX, g + 1, stZ, B.PORTAL, tint); set(cx, g + 3, cz, B.LAMP);
      // the roof
      if (dst === 'film') {   // a flat roof, a lit marquee over the door, a tall sign in the work's colour
        box(x0 - 1, g + 4, z0 - 1, x1 + 1, g + 4, z1 + 1, B.LEAD);
        for (i = -2; i <= 2; i++) { set(doorX + dxF + sx * i, g + 3, doorZ + dzF + sz * i, B.GOLD); set(doorX + dxF + sx * i, g + 4, doorZ + dzF + sz * i, i % 2 ? B.LAMP : B.GOLD); }
        box(cx - sx, g + 5, cz - sz, cx + sx, g + 8, cz + sz, B.CURTAIN, tint); set(cx, g + 9, cz, B.LAMP);
      } else {
        var roof = dst === 'classics' ? B.SLATE : B.CURTAIN, step = dst === 'animation' ? 2 : 1, top = 0;
        for (i = 0; i <= 4; i++) for (var hh = 0; hh < step; hh++) { if (x0 - 1 + i > x1 + 1 - i) break; box(x0 - 1 + i, g + 4 + top, z0 - 1 + i, x1 + 1 - i, g + 4 + top, z1 + 1 - i, roof, dst === 'classics' ? 0 : tint); top++; }
        if (dst === 'classics') { box(x1 - 1, g + 5, z0 + 1, x1 - 1, g + 8, z0 + 1, B.BRICK); }   // a chimney
      }
      // the path from the door to the street, and a lamp beside it
      for (i = 1; i <= 9; i++) { var qx = doorX + dxF * i, qz = doorZ + dzF * i; if (taken[qx + W * qz] && i > 1) break; pave(qx, qz, dst === 'picture' ? B.GRAVEL : B.FLAGS); if (get(qx, G(qx, qz), qz)) set(qx, G(qx, qz), qz, 0); }
      reserve(x0 - 2, z0 - 2, x1 + 2, z1 + 2);
      lampPost(doorX + dxF * 2 + sx * 3, doorZ + dzF * 2 + sz * 3);
      if (dst === 'picture') for (i = -3; i <= 3; i++) if (Math.abs(i) > 1) { var hx = doorX + dxF * 2 + sx * i, hz = doorZ + dzF * 2 + sz * i; if (!get(hx, G(hx, hz), hz)) set(hx, G(hx, hz), hz, B.HEDGE); taken[hx + W * hz] = 1; }
      houses.push({ id: w.id, district: dst, x: cx + 0.5, z: cz + 0.5, g: g, top: g + (dst === 'film' ? 11 : dst === 'animation' ? 14 : 10), door: { x: doorX + 0.5, z: doorZ + 0.5 }, entry: { x: doorX + dxF * 6 + 0.5, z: doorZ + dzF * 6 + 0.5, y: G(doorX + dxF * 6, doorZ + dzF * 6), yaw: Math.atan2(dxF, dzF) }, stand: { x: stX + 0.5, y: g + 1.5, z: stZ + 0.5 } });
    }
    (works || []).forEach(function (w) {
      var p = PLAN[w.district]; if (!p) return; var n = count[w.district] || 0, site = p.sites[n]; count[w.district] = n + 1; if (!site) return;
      var face = p.street === 'ns' ? [site[0] < CX ? 1 : -1, 0] : [0, site[1] < CZ ? 1 : -1];
      house(w, site[0], site[1], face);
    });

    // ---- what grows: a forest round the cabins, a few trees elsewhere, lamps along the streets
    for (var t = 0; t < 420; t++) {
      var tx = 6 + Math.floor(rnd() * (W - 12)), tz = 6 + Math.floor(rnd() * (D - 12)), tg = G(tx, tz); if (tg < 0 || get(tx, tg - 1, tz) === B.BATH) continue;
      var dd = districtAt(tx, tz), want = dd === 'animation' ? 1 : dd === 'classics' ? 0.22 : dd === 'picture' ? 0.16 : 0.05; if (rnd() > want) continue;
      var free = true; for (var a = -2; a <= 2 && free; a++) for (var b2 = -2; b2 <= 2; b2++) if (taken[clamp(tx + a, 0, W - 1) + W * clamp(tz + b2, 0, D - 1)]) { free = false; break; }
      if (!free) continue; tree(tx, tz, dd === 'animation' && rnd() < 0.5 ? 'pine' : 'leaf'); reserve(tx - 1, tz - 1, tx + 1, tz + 1);
    }
    for (var L = 20; L <= 56; L += 12) { lampPost(CX + 3, CZ - L); lampPost(CX - 3, CZ + L); lampPost(CX + L, CZ + 3); lampPost(CX - L, CZ - 3); }

    var sg = G(CX, CZ + 10);
    return { W: W, D: D, H: H, BASE: BASE, WATER_Y: WATER_Y, blocks: blocks, cols: cols, palette: palette, B: B, BI: BI, T: T, hm: hm, get: get, inb: inb, idx: idx, houses: houses, ground: G,
      spawn: { x: CX + 0.5, y: sg, z: CZ + 10.5, yaw: 0 }   /* on the square, looking over the open book up the classics' hill */, centre: { x: CX, z: CZ } };
  }

  var api = { W: W, D: D, H: H, WATER_Y: WATER_Y, B: B, BI: BI, T: T, PLAN: PLAN, create: create, hash3: hash3, mulberry32: mulberry32, districtAt: districtAt, groundAt: groundAt };
  root.LitWorld = api;
  root.PIWorld = root.PIWorld || { W: W, D: D, H: H, WATER_Y: WATER_Y, B: B, BI: BI, T: T, hash3: hash3, mulberry32: mulberry32 };   // what the island's textures.js and mesher.js read
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
