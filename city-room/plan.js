/* City room — the pure part: how big a room is, where things can be shown, how one walks round them.
   Units are metres; x to the right, z toward the door (the front wall, +z), the middle of the floor at 0,0. */
(function (root, make) { var P = make(); if (typeof module === 'object' && module.exports) module.exports = P; else root.CityRoomPlan = P; })(typeof self === 'undefined' ? this : self, function () {
  'use strict';
  var SIZES = { s: { w: 8, d: 6.4, back: 3, side: 1, floor: [3] }, m: { w: 11, d: 8.4, back: 4, side: 2, floor: [2, 2] }, l: { w: 14, d: 10.4, back: 5, side: 3, floor: [4, 3] } };
  var WALL = ['frame', 'shelf', 'banner'], FLOOR = ['pedestal', 'case', 'easel'];
  var THEMES = {   // wall, its lower half, floor, floor line, rug, trim
    paper: ['#f7ecd6', '#e3cfae', '#d9b88a', '#b99265', '#c96f5c', '#7a5540'], mint: ['#e2f1e0', '#b9dcbd', '#e6d5b4', '#c7ae84', '#6fa58a', '#4c6b58'],
    sky: ['#e3eef8', '#b7d2ea', '#e8dcc6', '#c8b795', '#6f9bc9', '#4a5f7d'], rose: ['#fbe6e2', '#f0c1bd', '#e6cfae', '#c5a67d', '#b5667a', '#7b4a52'],
    night: ['#3d4460', '#2d3349', '#5b4a44', '#463731', '#8d6fb0', '#e0c67a'], lemon: ['#fff3c9', '#f3db8e', '#d8bb92', '#b7946a', '#d59a3c', '#7c5f35']
  };
  function size(columns) { return columns <= 2 ? 's' : columns <= 6 ? 'm' : 'l'; }
  function slots(sz) {
    var S = SIZES[sz] || SIZES.m, out = [], i, n, hw = S.w / 2, hd = S.d / 2;
    for (i = 0, n = S.back; i < n; i++) out.push({ id: 'b' + i, on: 'wall', x: -hw + S.w * (i + .5) / n, z: -hd, a: 0 });
    for (i = 0, n = S.side; i < n; i++) { var z = -hd + S.d * (i + .5) / n * .92 + .1; out.push({ id: 'l' + i, on: 'wall', x: -hw, z: z, a: Math.PI / 2 }); out.push({ id: 'r' + i, on: 'wall', x: hw, z: z, a: -Math.PI / 2 }); }
    S.floor.forEach(function (n, row) {
      var rows = S.floor.length, zz = rows === 1 ? -.2 : -hd + S.d * (.36 + .3 * row);
      for (var k = 0; k < n; k++) out.push({ id: 'f' + row + k, on: 'floor', x: -hw + S.w * (k + 1) / (n + 1), z: zz, a: 0 });
    });
    return out;
  }
  function kinds(slot) { return slot.on === 'wall' ? WALL : FLOOR; }
  function kindOf(slot, k) { var L = kinds(slot); return L.indexOf(k) >= 0 ? k : L[0]; }
  function nextKind(slot, k) { var L = kinds(slot); return L[(L.indexOf(kindOf(slot, k)) + 1) % L.length]; }
  function stand(slot) { var r = slot.on === 'wall' ? 1.35 : 1.25; return { x: slot.x + Math.sin(slot.a) * r, z: slot.z + Math.cos(slot.a) * r }; }   // where one stands to look at it
  function door(sz) { var S = SIZES[sz] || SIZES.m; return { x: 0, z: S.d / 2 - .5 }; }

  /* walking: a 25 cm grid, A* over eight neighbours, the corners then cut where the straight way is free */
  var G = .25;
  function grid(sz, blocks) {
    var S = SIZES[sz] || SIZES.m, nx = Math.round(S.w / G), nz = Math.round(S.d / G), free = new Uint8Array(nx * nz);
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var x = (i + .5) * G - S.w / 2, z = (j + .5) * G - S.d / 2, ok = Math.abs(x) < S.w / 2 - .4 && Math.abs(z) < S.d / 2 - .4;
      for (var b = 0; ok && b < blocks.length; b++) if (Math.hypot(x - blocks[b].x, z - blocks[b].z) < blocks[b].r) ok = false;
      free[j * nx + i] = ok ? 1 : 0;
    }
    return { nx: nx, nz: nz, w: S.w, d: S.d, free: free };
  }
  function cell(g, p) { return [Math.max(0, Math.min(g.nx - 1, Math.floor((p.x + g.w / 2) / G))), Math.max(0, Math.min(g.nz - 1, Math.floor((p.z + g.d / 2) / G)))]; }
  function at(g, i, j) { return { x: (i + .5) * G - g.w / 2, z: (j + .5) * G - g.d / 2 }; }
  function nearest(g, p) {   // the free cell nearest a point
    var c = cell(g, p), best = null, bd = 1e9;
    for (var j = 0; j < g.nz; j++) for (var i = 0; i < g.nx; i++) if (g.free[j * g.nx + i]) { var d = (i - c[0]) * (i - c[0]) + (j - c[1]) * (j - c[1]); if (d < bd) { bd = d; best = [i, j]; } }
    return best;
  }
  function clear(g, a, b) { var n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (G / 3)); for (var k = 0; k <= n; k++) { var c = cell(g, { x: a.x + (b.x - a.x) * k / (n || 1), z: a.z + (b.z - a.z) * k / (n || 1) }); if (!g.free[c[1] * g.nx + c[0]]) return false; } return true; }
  function path(g, from, to) {
    var s = nearest(g, from), e = nearest(g, to); if (!s || !e) return [];
    var N = g.nx * g.nz, cost = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), open = [], done = new Uint8Array(N), si = s[1] * g.nx + s[0], ei = e[1] * g.nx + e[0];
    cost[si] = 0; open.push([0, si]);
    while (open.length) {
      var bi = 0; for (var k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
      var cur = open.splice(bi, 1)[0][1]; if (done[cur]) continue; done[cur] = 1; if (cur === ei) break;
      var ci = cur % g.nx, cj = (cur - ci) / g.nx;
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
        if (!di && !dj) continue; var i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) continue;
        var n = j * g.nx + i; if (!g.free[n] || done[n]) continue;
        if (di && dj && (!g.free[cj * g.nx + i] || !g.free[j * g.nx + ci])) continue;   // not through a corner
        var c = cost[cur] + (di && dj ? 1.414 : 1); if (c >= cost[n]) continue;
        cost[n] = c; came[n] = cur; open.push([c + Math.hypot(i - e[0], j - e[1]), n]);
      }
    }
    if (!done[ei]) return [];
    var pts = []; for (var q = ei; q >= 0; q = came[q]) pts.unshift(at(g, q % g.nx, (q - q % g.nx) / g.nx));
    var out = [pts[0]], a = 0; while (a < pts.length - 1) { var b = pts.length - 1; while (b > a + 1 && !clear(g, pts[a], pts[b])) b--; out.push(pts[b]); a = b; }
    return out;
  }
  return { SIZES: SIZES, THEMES: THEMES, WALL: WALL, FLOOR: FLOOR, size: size, slots: slots, kinds: kinds, kindOf: kindOf, nextKind: nextKind, stand: stand, door: door, grid: grid, path: path, clear: clear };
});
