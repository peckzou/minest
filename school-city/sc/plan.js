/* Minest · 学校之城 (School City) — the world, the block rules and the preset town.
   Pure logic, no DOM or WebGL: loads in node for the tests (node --test tests/school-city/*.cjs).

   The rules follow Little City (github.com/yaoderek/littlecity.io, MIT): every block is the same
   block, and what it becomes is read from where it stands and what it touches.

   Pass 1 · the kind of each block (first match wins, like Little City's src/resolve/kinds.ts):
     K1 dock        on the first layer over water (sea, river or lake)
     K2 arch        floating, in a run of at most 3 along x or z with a block at both ends
     K3 lighthouse  a free column of 4+ (no block beside any of it), nothing on top, the sea within 2
     K4 tower       a free column of 3+
     K5 house       anything else
   Pass 2 · blocks of one kind that touch make one structure, and each structure gets a role
   (the school it is) from what it is like and what it touches: see ROLE_RULES below. */
(function (root) {
  'use strict';

  var N = 28;          // columns along x and z
  var H = 14;          // layers
  var G = { GRASS: 0, SEA: 1, RIVER: 2, LAKE: 3, PATH: 4 };
  var AUTO = { lighthouseRun: 4, lighthouseWater: 2, towerRun: 3, spanMax: 3 };
  var SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function key(x, y, z) { return (y * N + z) * N + x; }
  function kx(k) { return k % N; }
  function kz(k) { return Math.floor(k / N) % N; }
  function ky(k) { return Math.floor(k / (N * N)); }
  function col(x, z) { return z * N + x; }
  function inCols(x, z) { return x >= 0 && z >= 0 && x < N && z < N; }

  // ---------------------------------------------------------------- the world

  function emptyWorld() {
    var ground = [];
    for (var z = 0; z < N; z++) for (var x = 0; x < N; x++) ground.push(isCoast(x, z) ? G.SEA : G.GRASS);
    return { v: 1, ground: ground, trees: {}, blocks: {} };
  }

  // The island: two columns of sea all round, rounded corners and a bay in the south-east.
  function isCoast(x, z) {
    if (x < 2 || z < 2 || x > N - 3 || z > N - 3) return true;
    var cx = Math.min(x - 2, N - 3 - x), cz = Math.min(z - 2, N - 3 - z);
    if (cx + cz < 2) return true;
    if (x >= 20 && z >= 22) return true;
    return false;
  }

  function groundAt(w, x, z) { return inCols(x, z) ? w.ground[col(x, z)] : G.SEA; }
  function isWater(g) { return g === G.SEA || g === G.RIVER || g === G.LAKE; }
  function has(w, x, y, z) { return inCols(x, z) && y >= 0 && y < H && w.blocks[key(x, y, z)] === 1; }
  function hasTree(w, x, z) { return inCols(x, z) && w.trees[col(x, z)] === 1; }

  function clone(w) {
    return { v: 1, ground: w.ground.slice(), trees: Object.assign({}, w.trees), blocks: Object.assign({}, w.blocks) };
  }

  /** A block can go where nothing is, on the ground (or water), on a block, or beside one (an overhang). */
  function canPlace(w, x, y, z) {
    if (!inCols(x, z) || y < 0 || y >= H || has(w, x, y, z)) return false;
    if (y === 0) return true;
    if (has(w, x, y - 1, z)) return true;
    for (var i = 0; i < 4; i++) if (has(w, x + SIDES[i][0], y, z + SIDES[i][1])) return true;
    return false;
  }

  function place(w, x, y, z) {
    if (!canPlace(w, x, y, z)) return false;
    w.blocks[key(x, y, z)] = 1;
    if (y === 0) delete w.trees[col(x, z)];
    return true;
  }

  /** Taking a block away also takes away what hangs from it and nothing holds any more. */
  function remove(w, x, y, z) {
    if (!has(w, x, y, z)) return false;
    delete w.blocks[key(x, y, z)];
    dropUnheld(w);
    return true;
  }

  function dropUnheld(w) {
    var held = {}, stack = [];
    for (var k in w.blocks) if (ky(+k) === 0) { held[k] = 1; stack.push(+k); }
    while (stack.length) {
      var c = stack.pop(), x = kx(c), y = ky(c), z = kz(c);
      var next = [[x, y + 1, z], [x, y - 1, z]];
      for (var i = 0; i < 4; i++) next.push([x + SIDES[i][0], y, z + SIDES[i][1]]);
      for (var j = 0; j < next.length; j++) {
        var n = next[j];
        if (!has(w, n[0], n[1], n[2])) continue;
        var nk = key(n[0], n[1], n[2]);
        if (!held[nk]) { held[nk] = 1; stack.push(nk); }
      }
    }
    for (var b in w.blocks) if (!held[b]) delete w.blocks[b];
  }

  /** Ground tools: path, lake, grass, tree. Water under a block turns its first layer into a dock. */
  function setGround(w, x, z, g) {
    if (!inCols(x, z) || isCoast(x, z)) return false;
    if (w.ground[col(x, z)] === g) return false;
    w.ground[col(x, z)] = g;
    if (g !== G.GRASS) delete w.trees[col(x, z)];
    return true;
  }

  function plantTree(w, x, z) {
    if (!inCols(x, z) || groundAt(w, x, z) !== G.GRASS || has(w, x, 0, z) || hasTree(w, x, z)) return false;
    w.trees[col(x, z)] = 1;
    return true;
  }

  function removeTree(w, x, z) {
    if (!hasTree(w, x, z)) return false;
    delete w.trees[col(x, z)];
    return true;
  }

  // ---------------------------------------------------------------- pass 1: kinds

  function isFree(w, x, y, z) {
    if (!has(w, x, y, z)) return false;
    for (var i = 0; i < 4; i++) if (has(w, x + SIDES[i][0], y, z + SIDES[i][1])) return false;
    return true;
  }

  function freeRun(w, x, y, z) {
    if (!isFree(w, x, y, z)) return null;
    var bottom = y, top = y;
    while (bottom > 0 && isFree(w, x, bottom - 1, z)) bottom--;
    while (top < H - 1 && isFree(w, x, top + 1, z)) top++;
    return { bottom: bottom, top: top, length: top - bottom + 1 };
  }

  function spanCandidate(w, x, y, z) { return y > 0 && has(w, x, y, z) && !has(w, x, y - 1, z); }

  function spanAlong(w, x, y, z, dx, dz) {
    if (!spanCandidate(w, x, y, z)) return null;
    var a = 0, b = 0;
    while (spanCandidate(w, x - (a + 1) * dx, y, z - (a + 1) * dz)) a++;
    while (spanCandidate(w, x + (b + 1) * dx, y, z + (b + 1) * dz)) b++;
    var length = a + b + 1;
    var startAnchored = has(w, x - (a + 1) * dx, y, z - (a + 1) * dz);
    var endAnchored = has(w, x + (b + 1) * dx, y, z + (b + 1) * dz);
    return { length: length, valid: length <= AUTO.spanMax && startAnchored && endAnchored };
  }

  function seaNear(w, x, z, r) {
    for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) if (groundAt(w, x + dx, z + dz) === G.SEA) return true;
    return false;
  }

  function kindOf(w, x, y, z) {
    if (y === 0 && isWater(groundAt(w, x, z))) return { kind: 'dock', rule: 'K1' };
    var sx = spanAlong(w, x, y, z, 1, 0), sz = spanAlong(w, x, y, z, 0, 1);
    if ((sx && sx.valid) || (sz && sz.valid)) return { kind: 'arch', rule: 'K2' };
    var run = freeRun(w, x, y, z);
    if (run) {
      if (run.length >= AUTO.lighthouseRun && !has(w, x, run.top + 1, z) && seaNear(w, x, z, AUTO.lighthouseWater)) {
        return { kind: 'lighthouse', rule: 'K3' };
      }
      if (run.length >= AUTO.towerRun) return { kind: 'tower', rule: 'K4' };
    }
    return { kind: 'house', rule: 'K5' };
  }

  // ---------------------------------------------------------------- pass 2: structures

  function buildStructures(w, kinds) {
    var keys = Object.keys(kinds).map(Number).sort(function (a, b) { return a - b; });
    var at = {}, list = [];
    keys.forEach(function (k) {
      if (at[k] !== undefined) return;
      var kind = kinds[k], s = { id: list.length, kind: kind, cells: [] }, stack = [k];
      at[k] = s.id;
      while (stack.length) {
        var c = stack.pop(), x = kx(c), y = ky(c), z = kz(c);
        s.cells.push(c);
        var next = [[x, y + 1, z], [x, y - 1, z]];
        for (var i = 0; i < 4; i++) next.push([x + SIDES[i][0], y, z + SIDES[i][1]]);
        for (var j = 0; j < next.length; j++) {
          var n = next[j];
          if (!has(w, n[0], n[1], n[2])) continue;
          var nk = key(n[0], n[1], n[2]);
          if (at[nk] === undefined && kinds[nk] === kind) { at[nk] = s.id; stack.push(nk); }
        }
      }
      s.cells.sort(function (a, b) { return a - b; });
      list.push(s);
    });
    list.forEach(function (s) { describe(w, s, at); });
    return { list: list, at: at };
  }

  function describe(w, s, at) {
    var foot = {}, layers = {}, minY = H, maxY = -1, minX = N, maxX = -1, minZ = N, maxZ = -1, touches = {};
    s.cells.forEach(function (c) {
      var x = kx(c), y = ky(c), z = kz(c);
      foot[col(x, z)] = 1;
      layers[y] = (layers[y] || 0) + 1;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      var around = [[x, y + 1, z, 'v'], [x, y - 1, z, 'v']];
      for (var i = 0; i < 4; i++) around.push([x + SIDES[i][0], y, z + SIDES[i][1], 's']);
      around.forEach(function (n) {
        if (!has(w, n[0], n[1], n[2])) return;
        var o = at[key(n[0], n[1], n[2])];
        if (o === undefined || o === s.id) return;
        var t = touches[o] || (touches[o] = { side: false, vertical: false });
        if (n[3] === 's') t.side = true; else t.vertical = true;
      });
    });
    s.foot = Object.keys(foot).map(Number);
    s.footprint = s.foot.length;
    s.layers = layers;
    s.minY = minY; s.maxY = maxY; s.storeys = maxY - minY + 1;
    s.box = { minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ, w: maxX - minX + 1, d: maxZ - minZ + 1 };
    s.touches = touches;
  }

  /** The free grass round a house's ground floor (8 neighbours): no block, no tree, not a path or water. */
  function yardOf(w, s) {
    var mine = {}, yard = {};
    s.cells.forEach(function (c) { if (ky(c) === 0) mine[col(kx(c), kz(c))] = 1; });
    Object.keys(mine).forEach(function (m) {
      var x = +m % N, z = Math.floor(+m / N);
      for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
        var nx = x + dx, nz = z + dz;
        if (!inCols(nx, nz) || mine[col(nx, nz)]) continue;
        if (groundAt(w, nx, nz) !== G.GRASS || hasTree(w, nx, nz) || has(w, nx, 0, nz)) continue;
        yard[col(nx, nz)] = 1;
      }
    });
    var cells = Object.keys(yard).map(Number).sort(function (a, b) { return a - b; });
    var street = cells.some(function (c) {
      var x = c % N, z = Math.floor(c / N);
      return SIDES.some(function (d) { return groundAt(w, x + d[0], z + d[1]) === G.PATH; });
    });
    return { cells: cells, street: street };
  }

  function treesAround(w, s) {
    var seen = {}, n = 0;
    s.cells.forEach(function (c) {
      if (ky(c) !== 0) return;
      var x = kx(c), z = kz(c);
      for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
        var t = col(x + dx, z + dz);
        if ((dx || dz) && !seen[t] && hasTree(w, x + dx, z + dz)) { seen[t] = 1; n++; }
      }
    });
    return n;
  }

  function waterWithin(w, s, r) {
    return s.foot.some(function (c) {
      var x = c % N, z = Math.floor(c / N);
      for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) {
        if ((dx || dz) && isWater(groundAt(w, x + dx, z + dz))) return true;
      }
      return false;
    });
  }

  function lakeWithin(w, s, r) {
    return s.foot.some(function (c) {
      var x = c % N, z = Math.floor(c / N);
      for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) if (groundAt(w, x + dx, z + dz) === G.LAKE) return true;
      return false;
    });
  }

  /** A ground cell with no block, whose four sides on the first layer are all this house: a quad. */
  function courtyardOf(w, s, at) {
    var out = [];
    for (var z = s.box.minZ; z <= s.box.maxZ; z++) for (var x = s.box.minX; x <= s.box.maxX; x++) {
      if (has(w, x, 0, z) || isWater(groundAt(w, x, z))) continue;
      var closed = SIDES.every(function (d) {
        return has(w, x + d[0], 0, z + d[1]) && at[key(x + d[0], 0, z + d[1])] === s.id;
      });
      if (closed) out.push(col(x, z));
    }
    return out;
  }

  function chebyshev(a, b) {
    var best = Infinity;
    a.foot.forEach(function (p) {
      b.foot.forEach(function (q) {
        var d = Math.max(Math.abs(p % N - q % N), Math.abs(Math.floor(p / N) - Math.floor(q / N)));
        if (d < best) best = d;
      });
    });
    return best;
  }

  // ---------------------------------------------------------------- roles

  /** Bigger first, then the lower id: the same town always resolves the same way. */
  function biggest(list) {
    return list.slice().sort(function (a, b) { return b.cells.length - a.cells.length || a.id - b.id; })[0] || null;
  }

  function resolve(w) {
    var kinds = {}, rules = {};
    Object.keys(w.blocks).forEach(function (k) {
      var c = +k, r = kindOf(w, kx(c), ky(c), kz(c));
      kinds[c] = r.kind; rules[c] = r.rule;
    });
    var st = buildStructures(w, kinds), S = st.list, roles = {};
    function free(s) { return !roles[s.id]; }
    function set(s, role, why, extra) { roles[s.id] = Object.assign({ role: role, why: why }, extra || {}); }
    function towersTouching(s, min) {
      return Object.keys(s.touches).map(function (id) { return S[+id]; }).filter(function (t) {
        return t.kind === 'tower' && t.storeys >= min && free(t);
      });
    }
    var houses = function () { return S.filter(function (s) { return s.kind === 'house' && free(s); }); };

    // Docks and lighthouses come straight from pass 1.
    S.forEach(function (s) {
      if (s.kind === 'dock') set(s, 'dock', '方块放在水面那一层 → 码头（K1）');
      if (s.kind === 'lighthouse') set(s, 'sea', s.storeys + ' 块竖着叠，四周不挨别的楼，离海 2 格以内 → 灯塔（K3）。灯塔里是航海学堂。', { school: 'sea' });
    });

    // Arches, and the one-block columns they stand on.
    S.forEach(function (s) { if (s.kind === 'arch') set(s, 'arch', '悬空的方块，两头各搭在一块方块上（最长 3 块）→ 拱（K2）'); });
    S.forEach(function (s) {
      if (s.kind !== 'house' || !free(s) || s.footprint !== 1) return;
      var onArch = Object.keys(s.touches).some(function (id) { return S[+id].kind === 'arch' && s.touches[id].side; });
      if (onArch) set(s, 'pillar', '只占 1 格、旁边搭着一座拱 → 拱下的柱子');
    });

    // 北大: the tallest free tower with the lake within 2 columns (博雅塔 by 未名湖).
    var pagoda = biggest(S.filter(function (s) { return s.kind === 'tower' && free(s) && lakeWithin(w, s, 2); }));
    if (pagoda) set(pagoda, 'pku', '一座塔（竖着叠 ' + pagoda.storeys + ' 块，四周不挨楼），旁边 2 格内有湖 → 湖边宝塔：未名湖畔的博雅塔。', { school: 'pku' });

    var unis = [
      { school: 'mit', find: function () {
        return houses().filter(function (s) {
          return s.storeys >= 2 && s.layers[s.maxY] === 1 && (s.layers[s.maxY - 1] || 0) >= 4;
        });
      }, why: function (s) {
        return '一栋楼，楼顶那层只剩 1 块，下面一层有 ' + s.layers[s.maxY - 1] + ' 块 → 楼顶长出圆顶：MIT 的大圆顶。';
      } },
      { school: 'harvard', find: function () {
        return houses().filter(function (s) { return courtyardOf(w, s, st.at).length > 0; });
      }, why: function (s) {
        return '一栋楼把一格空地四面围住 → 中间成了庭院：哈佛园（Harvard Yard）。';
      } },
      { school: 'oxford', find: function () {
        return houses().filter(function (s) { return s.cells.length >= 2 && towersTouching(s, 3).length >= 2; });
      }, why: function (s) {
        return '一栋楼挨着 ' + towersTouching(s, 3).length + ' 座塔 → 塔顶都成了尖塔：牛津的“梦幻尖塔”。';
      }, claim: function (s) { towersTouching(s, 3).forEach(function (t) { set(t, 'spire', '挨着牛津的塔 → 尖塔', { partOf: s.id }); }); } },
      { school: 'stanford', find: function () {
        return houses().filter(function (s) { return s.storeys === 1 && s.footprint >= 4 && towersTouching(s, 5).length >= 1; });
      }, why: function (s) {
        return '一层的矮楼占 ' + s.footprint + ' 格，挨着一座 5 块以上的高塔 → 低矮的方庭 + 胡佛塔：斯坦福。';
      }, claim: function (s) { var t = biggest(towersTouching(s, 5)); set(t, 'hoover', '一座 5 块以上的塔挨着一层的矮楼 → 胡佛塔', { partOf: s.id }); } },
      { school: 'tsinghua', find: function () {
        return houses().filter(function (s) {
          return s.footprint >= 4 && s.storeys >= 2 && S.some(function (a) { return a.kind === 'arch' && chebyshev(s, a) <= 2; });
        });
      }, why: function (s) {
        return '一栋占 ' + s.footprint + ' 格、' + s.storeys + ' 层的楼，前面 2 格内有一座拱 → 拱成了校门：清华的二校门。';
      }, claim: function (s) {
        S.forEach(function (a) { if (a.kind === 'arch' && chebyshev(s, a) <= 2) set(a, 'gate', '离清华的楼 2 格以内的拱 → 二校门', { partOf: s.id }); });
      } },
      { school: 'cambridge', find: function () {
        return houses().filter(function (s) {
          return s.storeys >= 2 && Math.max(s.box.w, s.box.d) >= 4 && Math.min(s.box.w, s.box.d) <= 2 && waterWithin(w, s, 1);
        });
      }, why: function (s) {
        return '一栋 ' + Math.max(s.box.w, s.box.d) + ' × ' + Math.min(s.box.w, s.box.d) + ' 的长楼，' + s.storeys + ' 层，紧挨着水 → 河边的长礼拜堂：剑桥国王学院。';
      } }
    ];
    unis.forEach(function (u) {
      var s = biggest(u.find());
      if (!s) return;
      var why = u.why(s);
      if (u.claim) u.claim(s);
      set(s, u.school, why, { school: u.school });
    });

    // Schools there can be many of.
    houses().forEach(function (s) {
      var bell = biggest(towersTouching(s, 3));
      if (s.cells.length >= 2 && bell) {
        set(bell, 'bell', '挨着音乐学院的塔 → 钟楼', { partOf: s.id });
        set(s, 'music', '一栋楼挨着一座 ' + bell.storeys + ' 块高的塔 → 塔里挂上钟：音乐学院（Little City 里这样是教堂）。', { school: 'music' });
      }
    });
    houses().forEach(function (s) {
      var yard = yardOf(w, s);
      if (s.footprint >= 4 && s.storeys >= 2 && s.storeys <= 3 && yard.cells.length >= 3 && yard.street) {
        set(s, 'middle', '占 ' + s.footprint + ' 格、' + s.storeys + ' 层的楼，旁边有 ' + yard.cells.length + ' 格空草地，挨着路 → 空地成了跑道：中学。', { school: 'middle', yard: yard.cells });
      } else if (s.storeys === 1 && s.footprint >= 2 && s.footprint <= 4 && yard.cells.length >= 4 && yard.street) {
        set(s, 'primary', '一层、占 ' + s.footprint + ' 格的小楼，旁边有 ' + yard.cells.length + ' 格空草地，挨着路 → 空地成了操场：小学。', { school: 'primary', yard: yard.cells });
      }
    });
    houses().forEach(function (s) {
      var trees = treesAround(w, s);
      if (s.storeys === 1 && s.footprint <= 2 && trees >= 2) {
        set(s, 'kinder', '一层的小房子，身边有 ' + trees + ' 棵树 → 树下的幼儿园。', { school: 'kinder' });
      }
    });
    houses().forEach(function (s) { set(s, 'home', '没有特别的邻居 → 住家。学生和老师住在这里。'); });
    S.forEach(function (s) {
      if (s.kind === 'tower' && free(s)) set(s, 'clock', '竖着叠 ' + s.storeys + ' 块、四周不挨楼 → 塔（K4）。挨着楼、湖或海会变成别的。');
    });

    var schools = S.filter(function (s) { return roles[s.id].school; }).map(function (s) {
      return { structure: s.id, school: roles[s.id].school, why: roles[s.id].why };
    });
    return { kinds: kinds, rules: rules, structures: S, at: st.at, roles: roles, schools: schools };
  }

  // ---------------------------------------------------------------- the preset town

  function box(w, x0, x1, z0, z1, y0, y1) {
    for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) w.blocks[key(x, y, z)] = 1;
  }
  function column(w, x, z, y0, y1) { box(w, x, x, z, z, y0, y1); }

  /** The town the page opens with: every school built, so its rules can be read off it. */
  function presetWorld() {
    var w = emptyWorld(), x, z;
    // Streets: a cross, a southern street and the lane to the lake.
    for (x = 2; x <= 25; x++) if (!isCoast(x, 10)) w.ground[col(x, 10)] = G.PATH;
    for (z = 2; z <= 25; z++) if (!isCoast(14, z)) w.ground[col(14, z)] = G.PATH;
    for (x = 15; x <= 25; x++) if (!isCoast(x, 17)) w.ground[col(x, 17)] = G.PATH;
    for (x = 2; x <= 13; x++) if (!isCoast(x, 22)) w.ground[col(x, 22)] = G.PATH;
    // The river (the Cam) from the west sea, and the lake (未名湖).
    for (x = 2; x <= 9; x++) w.ground[col(x, 14)] = G.RIVER;
    for (z = 18; z <= 20; z++) for (x = 4; x <= 6; x++) w.ground[col(x, z)] = G.LAKE;

    // MIT: a 3 × 3 two-storey block, one block on its middle → the dome.
    box(w, 3, 5, 3, 5, 0, 1); column(w, 4, 4, 2, 2);
    // Harvard: a ring round one cell of grass → the Yard.
    box(w, 8, 10, 3, 5, 0, 1); delete w.blocks[key(9, 0, 4)]; delete w.blocks[key(9, 1, 4)];
    // Kindergarten: one small house under trees.
    column(w, 12, 7, 0, 0); w.trees[col(13, 7)] = 1; w.trees[col(12, 6)] = 1; w.trees[col(11, 8)] = 1;
    // Oxford: a 3 × 2 hall, two columns rising out of it → two spires.
    box(w, 17, 19, 3, 4, 0, 1); column(w, 17, 3, 2, 4); column(w, 19, 4, 2, 4);
    // Stanford: a long one-storey quad and a tall tower out of it → Hoover Tower.
    box(w, 21, 24, 6, 7, 0, 0); column(w, 22, 6, 1, 5);
    // Music school: a small hall and a tower of three over it.
    box(w, 16, 17, 7, 8, 0, 0); column(w, 16, 7, 1, 3);
    // Cambridge: a long 5 × 2 chapel on the river bank.
    box(w, 3, 7, 12, 13, 0, 1);
    // Tsinghua: the gate (two pillars and an arch) before a hall.
    column(w, 10, 16, 0, 1); column(w, 12, 16, 0, 1); column(w, 11, 16, 1, 1);
    box(w, 10, 12, 18, 19, 0, 1);
    // Peking University: the pagoda beside the lake.
    column(w, 7, 19, 0, 4);
    // Middle school: three storeys, a sports ground by the street.
    box(w, 16, 18, 12, 13, 0, 2);
    // Primary school: one storey, a playground by the street.
    box(w, 21, 22, 12, 13, 0, 0);
    // The lighthouse at the east shore, and a dock in the bay.
    column(w, 24, 20, 0, 4);
    column(w, 20, 23, 0, 0); column(w, 21, 23, 0, 0);
    // Homes for the students and teachers.
    [[16, 19, 1], [18, 19, 1], [21, 19, 0], [16, 21, 1], [18, 21, 0], [3, 24, 1], [5, 24, 0], [9, 24, 1], [11, 24, 1], [3, 7, 1], [6, 7, 1], [9, 7, 0], [24, 13, 1]]
      .forEach(function (h) { column(w, h[0], h[1], 0, h[2]); });
    box(w, 16, 17, 23, 23, 0, 1);
    // Trees: Harvard Yard, the river bank, round the lake and the shore.
    [[9, 4], [3, 15], [5, 15], [7, 15], [8, 17], [3, 17], [3, 20], [7, 21], [13, 24], [7, 24], [2, 9], [12, 2], [22, 3], [24, 4], [20, 2],
     [24, 9], [19, 15], [25, 15], [20, 21], [24, 17], [12, 13], [8, 12]]
      .forEach(function (t) { if (groundAt(w, t[0], t[1]) === G.GRASS && !has(w, t[0], 0, t[1])) w.trees[col(t[0], t[1])] = 1; });
    return w;
  }

  // ---------------------------------------------------------------- saving

  function serialize(w) {
    return JSON.stringify({ v: 1, ground: w.ground.join(''), trees: Object.keys(w.trees).map(Number), blocks: Object.keys(w.blocks).map(Number) });
  }

  function deserialize(text) {
    try {
      var o = JSON.parse(text);
      if (!o || o.v !== 1 || typeof o.ground !== 'string' || o.ground.length !== N * N) return null;
      var w = emptyWorld();
      for (var i = 0; i < N * N; i++) {
        var g = +o.ground[i];
        w.ground[i] = isCoast(i % N, Math.floor(i / N)) ? G.SEA : (g >= 0 && g <= 4 && g !== G.SEA ? g : G.GRASS);
      }
      (o.trees || []).forEach(function (t) { if (t >= 0 && t < N * N && w.ground[t] === G.GRASS) w.trees[t] = 1; });
      (o.blocks || []).forEach(function (b) { if (b >= 0 && b < N * N * H) w.blocks[b] = 1; });
      dropUnheld(w);
      return w;
    } catch (e) { return null; }
  }

  var api = {
    N: N, H: H, G: G, AUTO: AUTO,
    key: key, kx: kx, ky: ky, kz: kz, col: col, inCols: inCols, isCoast: isCoast, isWater: isWater,
    emptyWorld: emptyWorld, presetWorld: presetWorld, clone: clone,
    has: has, hasTree: hasTree, groundAt: groundAt,
    canPlace: canPlace, place: place, remove: remove, setGround: setGround, plantTree: plantTree, removeTree: removeTree,
    kindOf: kindOf, resolve: resolve, yardOf: yardOf,
    serialize: serialize, deserialize: deserialize
  };
  root.SchoolCityPlan = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
