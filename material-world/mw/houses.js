/* Minest · 我的物质世界 — the eight brand houses, built as buildings: walls, storeys, windows with frames and
   sills, doors, tiled roofs laid in courses, dormers, chimneys, awnings, balconies, railings, and what stands
   outside them. Every house is drawn into a few merged meshes (one per kind of surface, colour per vertex), so a
   house of several hundred parts costs five or six draw calls. The front of the ground floor stays open: the
   things of the house stand there. Local frame: x across the front, y up, the front faces -z; floor at y = 0.34.
   No logos are drawn; the name over the door is text. */
(function (root) {
  'use strict';
  var PI = Math.PI, F = 0.34, CEIL = 3.4, ZF = -2.6, ZB = 2.6;
  var SURF = {
    matte: { roughness: 0.84 }, satin: { roughness: 0.5 }, gloss: { roughness: 0.16, metalness: 0.12 },
    metal: { roughness: 0.3, metalness: 0.8 }, glass: { roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.32, depthWrite: false }
  };
  function Kit(T) {
    var B = {}, st = [new T.Matrix4()], e = new T.Euler(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color();
    function M(x, y, z, rx, ry, rz, sx, sy, sz) { e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); p.set(x || 0, y || 0, z || 0); s.set(sx || 1, sy || 1, sz || 1); return new T.Matrix4().compose(p, q, s); }
    var K = {
      T: T,
      geo: function (cls, col, g, x, y, z, rx, ry, rz, sx, sy, sz) {
        if (g.index) g = g.toNonIndexed();
        if (!g.attributes.normal) g.computeVertexNormals();
        g.applyMatrix4(new T.Matrix4().multiplyMatrices(st[st.length - 1], M(x, y, z, rx, ry, rz, sx, sy, sz)));
        var b = B[cls] || (B[cls] = { p: [], n: [], c: [] }), P = g.attributes.position.array, N = g.attributes.normal.array, i;
        c.set(col); c.convertSRGBToLinear();
        for (i = 0; i < P.length; i++) { b.p.push(P[i]); b.n.push(N[i]); }
        for (i = 0; i < P.length / 3; i++) b.c.push(c.r, c.g, c.b);
      },
      box: function (cls, col, w, h, d, x, y, z, rx, ry, rz) { K.geo(cls, col, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); },
      cyl: function (cls, col, rt, rb, h, seg, x, y, z, rx, ry, rz) { K.geo(cls, col, new T.CylinderGeometry(rt, rb, h, seg || 12), x, y, z, rx, ry, rz); },
      sph: function (cls, col, r, x, y, z, sx, sy, sz) { K.geo(cls, col, new T.SphereGeometry(r, 12, 9), x, y, z, 0, 0, 0, sx, sy, sz); },
      push: function (x, y, z, ry) { st.push(new T.Matrix4().multiplyMatrices(st[st.length - 1], M(x, y, z, 0, ry, 0))); },
      pop: function () { st.pop(); },
      /* a wall to draw on: x runs along it, y up from `y`, outward is -z, the wall surface is z = 0 */
      face: function (name, w, d, y, fn) {
        if (name === 'front') K.push(0, y, -d / 2, 0); else if (name === 'back') K.push(0, y, d / 2, PI);
        else if (name === 'left') K.push(-w / 2, y, 0, PI / 2); else K.push(w / 2, y, 0, -PI / 2);
        fn(name === 'front' || name === 'back' ? w : d); K.pop();
      },
      finish: function (group) {
        Object.keys(B).forEach(function (cls) {
          var b = B[cls], g = new T.BufferGeometry(), m;
          g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
          if (cls === 'glow') m = new T.MeshBasicMaterial({ vertexColors: true });
          else { m = new T.MeshStandardMaterial(SURF[cls]); m.vertexColors = true; if (cls === 'glass') m.side = T.DoubleSide; }
          var o = new T.Mesh(g, m); o.castShadow = cls !== 'glass' && cls !== 'glow'; o.receiveShadow = cls !== 'glow'; o.name = 'house-' + cls; group.add(o);
        });
      }
    };
    return K;
  }

  /* ---- parts ---- */
  function roundRect(T, w, h, r) {
    var s = new T.Shape(), x = w / 2, y = h / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0, false); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2, false);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI, false); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5, false); return s;
  }
  function base(K, w, c1, c2, steps) {
    K.box('matte', c1, w + 1.5, 0.17, 6.7, 0, 0.085, 0); K.box('matte', c2, w + 0.8, 0.17, 6.0, 0, 0.255, 0);
    if (steps !== false) K.box('matte', c1, Math.min(w - 1, 5.2), 0.09, 0.6, 0, 0.045, -3.6);
  }
  function win(K, x, y, w, h, o) {
    o = o || {}; var fc = o.frame || 0xfdfcf8, t = o.t || 0.07, i, mc = o.cols || 2, mr = o.rows || 2, fcl = o.fcls || 'satin';
    K.box(o.lit ? 'glow' : 'gloss', o.glass || (o.lit ? 0xffe3ad : 0x5b7d99), w, h, 0.04, x, y, -0.025);
    if (o.arch) { K.cyl(o.lit ? 'glow' : 'gloss', o.glass || (o.lit ? 0xffe3ad : 0x5b7d99), w / 2, w / 2, 0.046, 20, x, y + h / 2, -0.026, PI / 2); K.geo(fcl, fc, new K.T.TorusGeometry(w / 2 + t / 2, t * 0.6, 6, 18, PI), x, y + h / 2, -0.06); }
    else K.box(fcl, fc, w + 2 * t, t, 0.12, x, y + h / 2 + t / 2, -0.06);
    K.box(fcl, fc, w + 2 * t, t, 0.12, x, y - h / 2 - t / 2, -0.06);
    K.box(fcl, fc, t, h, 0.12, x - w / 2 - t / 2, y, -0.06); K.box(fcl, fc, t, h, 0.12, x + w / 2 + t / 2, y, -0.06);
    for (i = 1; i < mc; i++) K.box(fcl, fc, 0.035, h + (o.arch ? w / 2 : 0), 0.08, x - w / 2 + i * w / mc, y + (o.arch ? w / 4 : 0), -0.05);
    for (i = 1; i < mr; i++) K.box(fcl, fc, w, 0.035, 0.08, x, y - h / 2 + i * h / mr, -0.05);
    if (o.sill !== false) K.box(fcl, o.sillCol || fc, w + 0.34, 0.07, 0.22, x, y - h / 2 - t - 0.035, -0.11);
    if (o.lintel) K.box('matte', o.lintel, w + 0.4, 0.17, 0.1, x, y + h / 2 + t + 0.085, -0.05);
    if (o.shut) [-1, 1].forEach(function (sd) {
      var sw = w * 0.46, sx = x + sd * (w / 2 + t + sw / 2 + 0.03);
      K.box('satin', o.shut, sw, h + 0.06, 0.05, sx, y, -0.03);
      for (var k = 0; k < 5; k++) K.box('satin', o.shut2 || o.shut, sw - 0.1, 0.035, 0.03, sx, y - h / 2 + 0.14 + k * (h - 0.2) / 4.4, -0.062);
    });
    if (o.box) planter(K, x, y - h / 2 - t - 0.26, -0.2, w + 0.2, 0.26, o.box, o.flowers);
  }
  function door(K, x, y0, w, h, o) {
    o = o || {}; var fc = o.frame || 0xfdfcf8;
    K.box('satin', o.col || 0x7a5536, w, h, 0.07, x, y0 + h / 2, -0.035);
    K.box('satin', fc, w + 0.2, 0.1, 0.14, x, y0 + h + 0.05, -0.07); K.box('satin', fc, 0.1, h, 0.14, x - w / 2 - 0.05, y0 + h / 2, -0.07); K.box('satin', fc, 0.1, h, 0.14, x + w / 2 + 0.05, y0 + h / 2, -0.07);
    [0.28, 0.72].forEach(function (f) { K.box('satin', o.panel || o.col || 0x6b4a30, w * 0.7, h * 0.32, 0.03, x, y0 + h * f, -0.085); });
    K.sph('metal', 0xd9b45a, 0.055, x + w * 0.36, y0 + h * 0.48, -0.13);
    if (o.glass) K.box('gloss', 0x5b7d99, w * 0.56, h * 0.26, 0.035, x, y0 + h * 0.74, -0.09);
  }
  function courses(K, x0, x1, y0, y1, step, col, cls, vertical) {
    var v;
    if (vertical) for (v = x0 + step / 2; v < x1; v += step) K.box(cls || 'matte', col, 0.05, y1 - y0, 0.03, v, (y0 + y1) / 2, -0.012);
    else for (v = y0 + step / 2; v < y1; v += step) K.box(cls || 'matte', col, x1 - x0, 0.028, 0.02, (x0 + x1) / 2, v, -0.008);
  }
  function column(K, x, z, y0, h, r, col, cls, cap) {
    K.cyl(cls || 'satin', col, r, r, h, 14, x, y0 + h / 2, z);
    if (cap) { K.box(cls || 'satin', cap, r * 3, 0.14, r * 3, x, y0 + 0.07, z); K.box(cls || 'satin', cap, r * 3, 0.14, r * 3, x, y0 + h - 0.07, z); }
  }
  function planter(K, x, y, z, w, d, col, flowers) {
    K.box('satin', col, w, 0.26, d, x, y + 0.13, z);
    var n = Math.max(2, Math.round(w / 0.3)), i;
    for (i = 0; i < n; i++) {
      var fx = x - w / 2 + (i + 0.5) * w / n;
      K.sph('matte', i % 2 ? 0x5fa64a : 0x74b857, 0.17, fx, y + 0.3, z, 1, 0.75, 1);
      if (flowers) K.sph('matte', flowers[i % flowers.length], 0.075, fx + (i % 2 ? 0.04 : -0.05), y + 0.44, z - 0.04 + (i % 3) * 0.04);
    }
  }
  function lamp(K, x, y, z, col) {
    K.box('metal', col || 0x2e3138, 0.05, 0.05, 0.3, x, y + 0.2, z - 0.15); K.cyl('metal', col || 0x2e3138, 0.02, 0.02, 0.18, 6, x, y + 0.1, z - 0.3);
    K.sph('glow', 0xffe6a6, 0.12, x, y - 0.04, z - 0.3); K.cyl('metal', col || 0x2e3138, 0.02, 0.16, 0.1, 10, x, y + 0.06, z - 0.3);
  }
  function tree(K, x, y, z, s, leaf, leaf2, pot) {
    if (pot) K.cyl('satin', pot, 0.42 * s, 0.34 * s, 0.5 * s, 14, x, y + 0.25 * s, z);
    var y0 = y + (pot ? 0.5 * s : 0);
    K.cyl('matte', 0x7a5c42, 0.06 * s, 0.09 * s, 1.3 * s, 8, x, y0 + 0.65 * s, z);
    K.sph('matte', leaf, 0.62 * s, x, y0 + 1.65 * s, z, 1, 0.85, 1); K.sph('matte', leaf2 || leaf, 0.44 * s, x + 0.36 * s, y0 + 1.4 * s, z + 0.16 * s, 1, 0.85, 1); K.sph('matte', leaf2 || leaf, 0.42 * s, x - 0.34 * s, y0 + 1.45 * s, z - 0.14 * s, 1, 0.85, 1); K.sph('matte', leaf, 0.4 * s, x + 0.05 * s, y0 + 2.1 * s, z - 0.05 * s, 1, 0.85, 1);
  }
  /* a gable roof, ridge along x, tiled in lapped courses, with bargeboards, ridge and eaves */
  function gable(K, y, L, span, rise, o) {
    var T = K.T, ov = o.ov == null ? 0.38 : o.ov, ox = o.ox == null ? 0.32 : o.ox, a = Math.atan2(rise, span / 2), s = span / 2 + ov, len = s / Math.cos(a), n = Math.max(3, Math.round(len / 0.36)), rl = len / n, i;
    var sh = new T.Shape(); sh.moveTo(-span / 2, 0); sh.lineTo(0, rise); sh.lineTo(span / 2, 0); sh.closePath();
    var g = new T.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }); g.translate(0, 0, -L / 2);
    K.geo('matte', o.wall, g, 0, y, 0, 0, PI / 2, 0);
    [-1, 1].forEach(function (sd) {
      for (i = 0; i < n; i++) { var t = (i + 0.5) * rl; K.box(o.cls || 'matte', i % 2 ? o.tile : o.tile2 || o.tile, L + 2 * ox, 0.075, rl + 0.07, 0, y + rise - Math.sin(a) * t + 0.07, sd * Math.cos(a) * t, sd * (a - 0.075), 0, 0); }
      [-1, 1].forEach(function (ex) { K.box('satin', o.trim || 0xfdfcf8, 0.07, 0.18, len + 0.05, ex * (L / 2 + ox), y + rise - Math.sin(a) * len / 2 - 0.02, sd * Math.cos(a) * len / 2, sd * a, 0, 0); });
      K.box('satin', o.trim || 0xfdfcf8, L + 2 * ox, 0.12, 0.07, 0, y + rise - Math.sin(a) * len - 0.01, sd * (s + 0.01));
    });
    K.cyl(o.cls || 'matte', o.ridge || o.tile, 0.1, 0.1, L + 2 * ox + 0.06, 8, 0, y + rise + 0.12, 0, 0, 0, PI / 2);
  }
  /* a hipped roof with flared eaves, in stepped courses (Japanese / pavilion roofs) */
  function pagoda(K, y, w, d, h, o) {
    var T = K.T, n = o.n || 6, top = o.top == null ? 0.3 : o.top, i;
    function r(t) { return top + (1 - top) * Math.pow(1 - t, o.curve || 1.7); }
    for (i = 0; i < n; i++) {
      var g = new T.CylinderGeometry(r((i + 1) / n) * 0.7071, r(i / n) * 0.7071 + 0.011, h / n, 4, 1); g.rotateY(PI / 4);
      K.geo('matte', i % 2 ? o.tile : o.tile2 || o.tile, g, 0, y + h * (i + 0.5) / n, 0, 0, 0, 0, w, 1, d);
    }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
      var g = new T.ConeGeometry(0.1, 0.8, 6); g.rotateZ(-1.0); g.rotateY(Math.atan2(-c[1], c[0]));
      K.geo('matte', o.tip || o.tile, g, c[0] * (w / 2 + 0.12), y + 0.16, c[1] * (d / 2 + 0.12));
    });
  }
  function awning(K, x, y, w, depth, drop, ca, cb, z0) {
    var n = Math.max(3, Math.round(w / 0.55)), sw = w / n, a = Math.atan2(drop, depth), len = Math.hypot(drop, depth), i;
    for (i = 0; i < n; i++) { var c = i % 2 ? ca : cb, ax = x - w / 2 + (i + 0.5) * sw; K.box('matte', c, sw + 0.005, 0.05, len, ax, y - drop / 2, z0 - depth / 2, -a, 0, 0); K.box('matte', c, sw + 0.005, 0.2, 0.04, ax, y - drop - 0.08, z0 - depth); K.cyl('matte', c, sw / 2, sw / 2, 0.04, 10, ax, y - drop - 0.18, z0 - depth, PI / 2); }
    [-1, 1].forEach(function (sd) { K.cyl('metal', 0x3a3d44, 0.025, 0.025, len, 6, x + sd * w / 2, y - drop / 2 - 0.04, z0 - depth / 2, PI / 2 - a, 0, 0); });
  }
  function railing(K, x0, x1, y, z, h, col, cls, gap) {
    var L = x1 - x0, n = Math.max(2, Math.round(L / (gap || 0.18))), i;
    K.box(cls || 'satin', col, L, 0.06, 0.07, (x0 + x1) / 2, y + h, z); K.box(cls || 'satin', col, L, 0.04, 0.05, (x0 + x1) / 2, y + 0.08, z);
    for (i = 0; i <= n; i++) K.box(cls || 'satin', col, 0.035, h, 0.035, x0 + i * L / n, y + h / 2, z);
  }
  function railingZ(K, z0, z1, y, x, h, col, cls, gap) { K.push(x, 0, 0, PI / 2); railing(K, -z1, -z0, y, 0, h, col, cls, gap); K.pop(); }
  function cafe(K, x, y, z, ca, cb) {
    K.cyl('satin', 0xfdfcf8, 0.5, 0.5, 0.05, 18, x, y + 0.78, z); K.cyl('metal', 0x3a3d44, 0.04, 0.04, 0.78, 8, x, y + 0.39, z); K.cyl('metal', 0x3a3d44, 0.26, 0.28, 0.04, 14, x, y + 0.02, z);
    K.cyl('metal', 0xd8dade, 0.03, 0.03, 2.5, 8, x, y + 1.25, z);
    var T = K.T, i; for (i = 0; i < 8; i++) K.geo('matte', i % 2 ? ca : cb, new T.CylinderGeometry(0.04, 1.25, 0.5, 8, 1, false, i * PI / 4, PI / 4), x, y + 2.35, z);
    [[0.75, 0.2], [-0.7, -0.3]].forEach(function (c) { K.cyl('satin', ca, 0.2, 0.2, 0.05, 12, x + c[0], y + 0.5, z + c[1]); K.cyl('metal', 0x3a3d44, 0.03, 0.03, 0.5, 6, x + c[0], y + 0.25, z + c[1]); });
  }
  function chimney(K, x, y, z, h, col, cap) { K.box('matte', col, 0.62, h, 0.62, x, y + h / 2, z); K.box('matte', cap || col, 0.78, 0.1, 0.78, x, y + h + 0.05, z); K.cyl('matte', 0x8a5a44, 0.13, 0.15, 0.3, 10, x - 0.13, y + h + 0.25, z); K.cyl('matte', 0x8a5a44, 0.13, 0.15, 0.22, 10, x + 0.15, y + h + 0.21, z); }
  function fence(K, x0, x1, y, z, col) {
    var L = x1 - x0, n = Math.max(2, Math.round(L / 0.2)), i;
    K.box('satin', col, L, 0.05, 0.04, (x0 + x1) / 2, y + 0.26, z); K.box('satin', col, L, 0.05, 0.04, (x0 + x1) / 2, y + 0.56, z);
    for (i = 0; i <= n; i++) { var px = x0 + i * L / n; K.box('satin', col, 0.1, 0.72, 0.035, px, y + 0.36, z - 0.03); K.geo('satin', col, new K.T.ConeGeometry(0.071, 0.1, 4), px, y + 0.77, z - 0.03, 0, PI / 4, 0); }
  }
  function stud(K, x, y, z, col, r) { K.cyl('gloss', col, r || 0.3, r || 0.3, 0.17, 18, x, y + 0.085, z); }
  function brick(K, x, y, z, nx, nz, col, u, ry) {
    K.push(x, y, z, ry || 0); K.box('gloss', col, nx * u, u * 0.62, nz * u, 0, u * 0.31, 0);
    for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) K.cyl('gloss', col, u * 0.3, u * 0.3, u * 0.18, 14, (i - (nx - 1) / 2) * u, u * 0.71, (j - (nz - 1) / 2) * u);
    K.pop();
  }

  /* ---- the eight houses: each returns where its name goes ---- */
  var H = {};

  /* Apple: a glass hall under a floating rounded roof, a stone wall behind, a glass lantern and a garden on the roof */
  H.apple = function (K, w, span) {
    var T = K.T, stone = 0xe9e4da, oak = 0xcfa572, white = 0xf7f8fa, steel = 0xc9ced6, i, j;
    base(K, w, 0xd9d2c4, 0xeeeae2);
    K.box('gloss', 0xf1eee8, w, 0.03, 5.2, 0, F + 0.015, 0);
    K.box('matte', stone, w + 0.3, 3.06, 0.36, 0, F + 1.53, 2.45);
    K.face('back', w, 5.26, F, function (L) { courses(K, -L / 2, L / 2, 0, 3.06, 0.95, 0xd6cfc2, 'matte', true); courses(K, -L / 2 - 0.15, L / 2 + 0.15, 0.6, 3.0, 0.82, 0xd6cfc2); });
    K.box('glow', 0xf6f9ff, w - 2.6, 1.75, 0.05, 0, 2.02, 2.24);
    for (i = -3; i <= 3; i++) K.box('satin', 0xdfe6ee, 0.03, 1.75, 0.06, i * (w - 2.6) / 7, 2.02, 2.22);
    [-1, 1].forEach(function (sd) {
      var x = sd * (w / 2 - 0.12);
      K.box('glass', 0xcfe9f5, 0.05, 3.0, 4.75, x, F + 1.53, -0.2);
      for (j = -2; j <= 2; j++) K.box('metal', steel, 0.06, 3.06, 0.07, x, F + 1.53, j * 1.17 - 0.2);
      K.box('metal', steel, 0.07, 0.07, 4.75, x, F + 0.04, -0.2);
      K.box('glass', 0xcfe9f5, 1.1, 3.0, 0.05, sd * (w / 2 - 0.7), F + 1.53, -2.5); K.box('metal', steel, 0.06, 3.06, 0.07, sd * (w / 2 - 1.25), F + 1.53, -2.5);
      tree(K, sd * (w / 2 - 0.95), F, 1.5, 0.92, 0x62a653, 0x74b65e, 0xe3ddd2);
    });
    [-0.345, -0.17, 0.17, 0.345].forEach(function (f) { K.cyl('metal', steel, 0.075, 0.075, 3.06, 14, f * w, F + 1.53, -2.45); });
    K.box('satin', oak, w + 1.6, 0.06, 6.9, 0, CEIL + 0.03, -0.3);
    for (i = -4; i <= 4; i++) for (j = -1; j <= 1; j++) K.cyl('glow', 0xfff3d6, 0.11, 0.11, 0.02, 10, i * w / 9.5, CEIL - 0.006, -0.3 + j * 1.9);
    K.geo('gloss', white, new T.ExtrudeGeometry(roundRect(T, w + 2.6, 7.8, 1.1), { depth: 0.3, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 3, curveSegments: 12 }), 0, CEIL + 0.43, -0.3, PI / 2, 0, 0);
    /* the lantern on the roof */
    var uw = w * 0.4, uy = CEIL + 0.5;
    K.box('glass', 0xcfe9f5, uw, 1.3, 3.0, 0, uy + 0.65, 0.4);
    for (i = -3; i <= 3; i++) { K.box('metal', steel, 0.05, 1.3, 0.05, i * uw / 6, uy + 0.65, -1.1); K.box('metal', steel, 0.05, 1.3, 0.05, i * uw / 6, uy + 0.65, 1.9); }
    K.box('glow', 0xfff0d2, uw - 0.8, 0.9, 0.3, 0, uy + 0.5, 0.4);
    K.geo('gloss', white, new T.ExtrudeGeometry(roundRect(T, uw + 1.3, 4.3, 0.6), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 10 }), 0, uy + 1.52, 0.4, PI / 2, 0, 0);
    [-1, 1].forEach(function (sd) {
      var gx = sd * (w / 2 - 1.5);
      K.box('satin', 0xe3ddd2, 2.6, 0.3, 3.2, gx, uy + 0.15, 0.3); K.box('matte', 0x6aa850, 2.4, 0.06, 3.0, gx, uy + 0.31, 0.3);
      tree(K, gx - 0.5, uy + 0.3, -0.4, 0.62, 0x62a653, 0x7cbd63); tree(K, gx + 0.55, uy + 0.3, 1.0, 0.7, 0x5c9d4c, 0x74b65e);
      K.sph('matte', 0x74b65e, 0.34, gx + 0.6, uy + 0.5, -0.7, 1, 0.7, 1); K.sph('matte', 0x62a653, 0.3, gx - 0.6, uy + 0.48, 1.2, 1, 0.7, 1);
      /* outside: a stone bench and a tree in a planter */
      K.box('matte', 0xe3ddd2, 2.0, 0.42, 0.62, sd * (w / 2 - 2.2), 0.21, -3.55); K.box('satin', oak, 2.0, 0.05, 0.62, sd * (w / 2 - 2.2), 0.445, -3.55);
      K.box('matte', 0xe3ddd2, 1.1, 0.5, 1.1, sd * (w / 2 + 0.1), 0.25, -3.5); tree(K, sd * (w / 2 + 0.1), 0.5, -3.5, 1.0, 0x62a653, 0x7cbd63);
    });
    K.box('satin', oak, span + 0.8, 0.11, 1.6, 0, 0.96, -1.12);
    [-1, 1].forEach(function (sd) { K.box('satin', oak, 0.13, 0.62, 1.46, sd * (span / 2 + 0.2), 0.62, -1.12); K.box('satin', oak, 0.13, 0.62, 1.46, sd * (span / 6), 0.62, -1.12); });
    return { y: CEIL + 0.29, z: -4.28, ink: '#1d1f23', plate: null };
  };

  /* Tesla: a dark two-storey block with a strip window, a white roof on V-columns, sun panels, wall batteries, a red pylon */
  H.tesla = function (K, w, span) {
    var T = K.T, dark = 0x2c3038, white = 0xf6f7f9, red = 0xd62834, steel = 0x9aa0a8, i, j, top = 6.25;
    base(K, w, 0xcfcfd2, 0xe4e4e6);
    K.box('gloss', 0x23272e, w, 0.04, 5.2, 0, F + 0.02, 0);
    K.box('satin', dark, w, top - F, 2.2, 0, (top + F) / 2, 1.5);
    K.cyl('gloss', 0xe6e8ec, 1.85, 1.92, 0.08, 40, -1.25, 0.41, -1.12); K.geo('glow', 0xffffff, new T.TorusGeometry(1.9, 0.025, 6, 40), -1.25, 0.39, -1.12, PI / 2);
    for (i = 0; i < 5; i++) K.box('glow', 0xf4f8ff, 0.09, 2.5, 0.05, -w / 2 + 0.9 + i * (w - 1.8) / 4, 1.9, 0.37);
    K.box('glow', red, w, 0.07, 0.04, 0, 3.82, 0.385);
    K.push(0, 0, 0.4, 0); win(K, 0, 4.6, w - 1.2, 0.8, { frame: 0x1c1f24, fcls: 'metal', cols: 8, rows: 1, sill: false, glass: 0x7fb4d8, t: 0.06 }); K.pop();
    K.face('back', w, 5.2, 0, function (L) { win(K, -1.6, 4.6, 1.5, 0.8, { frame: 0x1c1f24, fcls: 'metal', cols: 3, rows: 1, sill: false }); win(K, 1.6, 4.6, 1.5, 0.8, { frame: 0x1c1f24, fcls: 'metal', cols: 3, rows: 1, sill: false }); door(K, 0, F, 1.1, 2.3, { col: 0x3a3f48, frame: 0x1c1f24 }); courses(K, -L / 2, L / 2, 0.5, top, 1.05, 0x23262c, 'satin'); });
    ['left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, 0, function () { K.push(nm === 'left' ? -1.5 : 1.5, 0, 0, 0); win(K, 0, 4.6, 1.3, 0.8, { frame: 0x1c1f24, fcls: 'metal', cols: 2, rows: 1, sill: false }); courses(K, -1.1, 1.1, 0.5, top, 1.05, 0x23262c, 'satin'); K.pop(); }); });
    K.box('metal', 0x1c1f24, w + 0.12, 0.12, 2.32, 0, top + 0.06, 1.5);
    for (i = 0; i < 4; i++) for (j = 0; j < 2; j++) { var px = -w / 2 + 1.05 + i * (w - 2.1) / 3, pz = 1.0 + j * 1.0; K.box('gloss', 0x1c2f55, 1.5, 0.05, 0.82, px, top + 0.42, pz, -0.38, 0, 0); K.box('metal', steel, 1.56, 0.03, 0.88, px, top + 0.39, pz, -0.38, 0, 0); K.box('metal', steel, 0.04, 0.34, 0.04, px, top + 0.25, pz + 0.28); }
    /* the showroom in front: glass sides, a white roof on V-columns */
    K.geo('gloss', white, new T.ExtrudeGeometry(roundRect(T, w + 1.9, 4.5, 0.35), { depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 8 }), 0, CEIL + 0.3, -1.65, PI / 2, 0, 0);
    K.box('glow', red, w + 1.7, 0.05, 0.05, 0, CEIL + 0.03, -3.92);
    for (i = -3; i <= 3; i++) K.box('glow', 0xfff6e0, 0.7, 0.02, 0.1, i * w / 7.5, CEIL + 0.02, -1.2);
    [-1, 1].forEach(function (sd) {
      var x = sd * (w / 2 - 0.12);
      K.box('glass', 0xcfe9f5, 0.05, 3.0, 2.9, x, F + 1.53, -1.1);
      for (j = 0; j < 4; j++) K.box('metal', 0x1c1f24, 0.06, 3.06, 0.06, x, F + 1.53, -2.55 + j * 0.97);
      K.cyl('metal', 0x1c1f24, 0.07, 0.07, 3.3, 10, sd * (w / 2 + 0.2), F + 1.55, -3.2, 0.2, 0, 0); K.cyl('metal', 0x1c1f24, 0.07, 0.07, 3.3, 10, sd * (w / 2 + 0.2), F + 1.55, -3.2, -0.2, 0, 0);
      /* wall batteries on the sides of the block */
      for (i = 0; i < 2; i++) { K.geo('gloss', white, new T.ExtrudeGeometry(roundRect(T, 0.75, 1.2, 0.1), { depth: 0.14, bevelEnabled: false, curveSegments: 6 }), sd * (w / 2 + (sd > 0 ? 0.14 : 0)), 1.25, 1.0 + i * 0.95, 0, PI / 2, 0); K.box('glow', 0x7ce08a, 0.03, 0.5, 0.03, sd * (w / 2 + 0.15), 1.25, 0.68 + i * 0.95); }
      /* a parking bay painted on the ground */
      K.box('matte', 0xffffff, 0.09, 0.02, 2.4, sd * 1.7, 0.012, -4.9); 
    });
    K.box('gloss', red, 0.55, 4.4, 0.2, w / 2 + 1.2, 2.2, -3.0); K.box('glow', 0xffffff, 0.3, 1.5, 0.03, w / 2 + 1.2, 3.3, -3.11); K.box('matte', 0x23272e, 0.9, 0.12, 0.5, w / 2 + 1.2, 0.06, -3.0);
    tree(K, -w / 2 - 1.0, 0, -3.1, 0.95, 0x5c9d4c, 0x74b65e, 0x3a3f48);
    return { y: 5.62, z: 0.36, ink: '#ffffff', plate: null };
  };

  /* Coca-Cola: a 1950s brick soda fountain — striped awning, arched windows, a cornice with dentils, a pediment, a water tower */
  H.cocacola = function (K, w, span) {
    var T = K.T, brickc = 0xb9493d, brick2 = 0xa53f35, cream = 0xfaf4e8, red = 0xc8282f, i, j, up = 3.62, uh = 2.35;
    base(K, w, 0xd8cfc0, 0xefe8da);
    for (i = -4; i <= 4; i++) for (j = -2; j <= 2; j++) K.box('gloss', (i + j) % 2 ? red : 0xfbf8f0, 0.86, 0.03, 1.02, i * 0.86, F + 0.015, j * 1.02);
    K.box('matte', brickc, w, 3.06, 0.2, 0, F + 1.53, 2.5); K.box('matte', cream, w - 0.4, 3.0, 0.04, 0, F + 1.53, 2.38);
    [-1, 1].forEach(function (sd) {
      var x = sd * (w / 2 - 0.1);
      K.box('matte', brickc, 0.2, 3.06, 2.8, x, F + 1.53, 1.2); K.box('matte', brickc, 0.2, 0.85, 2.4, x, F + 0.425, -1.4); K.box('satin', cream, 0.3, 0.07, 2.5, x, F + 0.88, -1.4);
      K.box('glass', 0xcfe9f5, 0.05, 2.2, 2.3, x, F + 1.98, -1.4); K.box('satin', cream, 0.08, 2.2, 0.08, x, F + 1.98, -0.9); K.box('satin', cream, 0.08, 2.2, 0.08, x, F + 1.98, -1.9);
      K.box('matte', brickc, 0.55, 3.06, 0.55, sd * (w / 2 - 0.27), F + 1.53, -2.33); K.box('satin', cream, 0.65, 0.16, 0.65, sd * (w / 2 - 0.27), F + 0.08, -2.33); K.box('satin', cream, 0.65, 0.16, 0.65, sd * (w / 2 - 0.27), CEIL - 0.08, -2.33);
    });
    ['left', 'right', 'back'].forEach(function (nm) { K.face(nm, w, 5.2, F, function (L) { courses(K, nm === 'back' ? -L / 2 : (nm === 'left' ? -2.6 : -0.2), nm === 'back' ? L / 2 : (nm === 'left' ? 0.2 : 2.6), 0, 3.06, 0.24, brick2); if (nm === 'back') { door(K, -1.6, 0, 1.0, 2.2, { col: 0x2f5d50, frame: cream }); win(K, 1.4, 1.7, 1.3, 1.2, { frame: cream, lintel: cream }); } }); });
    /* the band between the floors, with dentils */
    K.box('satin', cream, w + 0.3, 0.22, 5.5, 0, CEIL + 0.11, 0);
    for (i = 0; i < 26; i++) K.box('satin', cream, 0.12, 0.1, 0.1, -w / 2 + 0.1 + i * (w - 0.2) / 25, CEIL - 0.05, -2.68);
    /* the upper floor */
    K.box('matte', brickc, w, uh, 5.2, 0, up + uh / 2, 0);
    K.face('front', w, 5.2, up, function (L) { courses(K, -L / 2, L / 2, 0, uh, 0.24, brick2); [-2.5, 0, 2.5].forEach(function (x) { win(K, x, 0.95, 1.15, 1.0, { arch: true, frame: cream, t: 0.09, cols: 2, rows: 2, lit: x === 0 }); }); [-1.25, 1.25].forEach(function (x) { K.box('satin', cream, 0.22, uh, 0.07, x, uh / 2, -0.035); }); lamp(K, -3.6, -0.75, 0, 0x2a2d33); lamp(K, 3.6, -0.75, 0, 0x2a2d33); });
    ['left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, up, function (L) { courses(K, -L / 2, L / 2, 0, uh, 0.24, brick2); [-1.3, 1.3].forEach(function (x) { win(K, x, 0.95, 1.05, 1.0, { arch: true, frame: cream, t: 0.09 }); }); }); });
    K.face('back', w, 5.2, up, function (L) { courses(K, -L / 2, L / 2, 0, uh, 0.24, brick2); [-2, 2].forEach(function (x) { win(K, x, 1.0, 1.1, 1.2, { frame: cream, lintel: cream }); }); });
    /* cornice, parapet, pediment */
    var ct = up + uh;
    K.box('satin', cream, w + 0.5, 0.2, 5.7, 0, ct + 0.1, 0); for (i = 0; i < 26; i++) K.box('satin', cream, 0.12, 0.1, 0.1, -w / 2 + 0.1 + i * (w - 0.2) / 25, ct - 0.05, -2.72);
    K.box('matte', brickc, w, 0.45, 0.22, 0, ct + 0.42, -2.48); K.box('matte', brickc, w, 0.45, 0.22, 0, ct + 0.42, 2.48); K.box('matte', brickc, 0.22, 0.45, 5.2, -w / 2 + 0.11, ct + 0.42, 0); K.box('matte', brickc, 0.22, 0.45, 5.2, w / 2 - 0.11, ct + 0.42, 0);
    K.box('satin', cream, w + 0.2, 0.08, 0.34, 0, ct + 0.68, -2.48); K.box('matte', 0x8f8a80, w - 0.4, 0.04, 4.8, 0, ct + 0.22, 0);
    K.box('matte', red, 4.0, 0.8, 0.26, 0, ct + 1.1, -2.5); K.box('satin', cream, 4.2, 0.1, 0.34, 0, ct + 1.55, -2.5); K.box('satin', cream, 4.2, 0.08, 0.34, 0, ct + 0.7, -2.5);
    K.cyl('satin', cream, 0.62, 0.62, 0.2, 28, 0, ct + 2.15, -2.5, PI / 2); K.geo('gloss', red, new T.TorusGeometry(0.62, 0.07, 8, 28), 0, ct + 2.15, -2.5);
    for (i = 0; i < 12; i++) K.box('satin', 0x2a2d33, 0.03, 0.1, 0.02, Math.sin(i * PI / 6) * 0.48, ct + 2.15 + Math.cos(i * PI / 6) * 0.48, -2.61, 0, 0, -i * PI / 6);
    K.box('satin', 0x2a2d33, 0.04, 0.34, 0.02, 0.1, ct + 2.26, -2.615, 0, 0, -0.75); K.box('satin', 0x2a2d33, 0.03, 0.44, 0.02, -0.07, ct + 2.34, -2.615, 0, 0, 0.35); K.sph('metal', 0xd9b45a, 0.04, 0, ct + 2.15, -2.62);
    /* the water tower on the roof */
    K.push(w / 2 - 1.5, ct + 0.24, 1.2, 0);
    [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(function (c) { K.box('metal', 0x4a4f57, 0.08, 1.2, 0.08, c[0], 0.6, c[1]); });
    K.box('metal', 0x4a4f57, 1.2, 0.06, 1.2, 0, 1.2, 0); K.cyl('matte', 0x9a6b45, 0.78, 0.72, 1.35, 16, 0, 1.9, 0);
    [1.45, 1.9, 2.35].forEach(function (y) { K.geo('metal', 0x4a4f57, new T.TorusGeometry(0.77, 0.025, 6, 20), 0, y, 0, PI / 2); });
    K.geo('matte', red, new T.ConeGeometry(0.92, 0.6, 16), 0, 2.88, 0);
    K.pop();
    /* the awning, the bar, the stools, the shelves */
    awning(K, 0, CEIL - 0.02, w + 0.6, 1.5, 0.62, red, 0xfbf8f0, -2.62);
    K.box('gloss', red, span + 1.1, 0.62, 1.38, 0, 0.66, -1.12); K.box('gloss', 0xfbf9f4, span + 1.24, 0.08, 1.52, 0, 0.99, -1.12); K.box('metal', 0xd8dade, span + 1.14, 0.05, 1.42, 0, 0.5, -1.12);
    for (i = 0; i < 5; i++) { var sx = -span / 2 - 0.3 + i * (span + 0.6) / 4; K.cyl('metal', 0xd8dade, 0.04, 0.04, 0.42, 8, sx, F + 0.21, -2.12); K.cyl('gloss', red, 0.2, 0.2, 0.09, 16, sx, F + 0.46, -2.12); K.cyl('metal', 0xd8dade, 0.16, 0.18, 0.03, 12, sx, F + 0.015, -2.12); }
    [1.58, 2.28].forEach(function (sy, r) { K.box('satin', 0xa87246, w - 1.5, 0.07, 0.36, 0, sy, 2.2); for (i = 0; i < 9; i++) K.cyl('gloss', r ? 0x2c120a : 0x84c4b0, 0.065, 0.08, 0.34, 10, -w / 2 + 1.1 + i * (w - 2.2) / 8, sy + 0.2, 2.2); });
    for (i = -1; i <= 1; i++) { K.cyl('metal', 0x2a2d33, 0.012, 0.012, 0.5, 5, i * 2.2, CEIL - 0.25, -1.1); K.sph('glow', 0xfff0c8, 0.2, i * 2.2, CEIL - 0.6, -1.1); }
    cafe(K, -w / 2 - 1.2, 0, -3.3, red, 0xfbf8f0); cafe(K, w / 2 + 1.2, 0, -3.3, red, 0xfbf8f0);
    K.box('gloss', red, 0.9, 1.0, 0.6, w / 2 + 0.75, 0.5 + 0.17, -1.0); K.box('gloss', 0xfbf8f0, 0.92, 0.12, 0.62, w / 2 + 0.75, 1.23, -1.0);
    return { y: ct + 1.12, z: -2.64, ink: '#ffffff', plate: null };
  };

  /* LEGO: a house of stacked coloured blocks with studs on every roof, thick white window frames, a terrace */
  H.lego = function (K, w, span) {
    var red = 0xd9322a, yel = 0xf4c21b, blue = 0x1e6fd9, green = 0x3fa64a, white = 0xf7f5ef, i, j;
    base(K, w, 0xd9d4c8, 0xefece4);
    K.box('satin', 0xf0ede6, w, 0.03, 5.2, 0, F + 0.015, 0);
    K.box('satin', white, w, 3.06, 0.24, 0, F + 1.53, 2.48);
    [-1, 1].forEach(function (sd) {
      K.box('satin', white, 0.24, 3.06, 2.9, sd * (w / 2 - 0.12), F + 1.53, 1.15);
      K.box('gloss', sd < 0 ? red : blue, 0.62, 3.06, 0.62, sd * (w / 2 - 0.31), F + 1.53, -2.29);
      K.box('glass', 0xcfe9f5, 0.05, 3.0, 2.0, sd * (w / 2 - 0.12), F + 1.53, -1.3);
    });
    ['left', 'right'].forEach(function (nm, k) { K.face(nm, w, 5.2, F, function () { win(K, nm === 'left' ? -1.3 : 1.3, 1.6, 1.2, 1.2, { frame: k ? yel : green, t: 0.14, cols: 2, rows: 2, fcls: 'gloss' }); }); });
    K.face('back', w, 5.2, F, function () { door(K, 0, 0, 1.2, 2.3, { col: yel, frame: white, panel: 0xe3b318 }); win(K, -2.4, 1.6, 1.2, 1.2, { frame: red, t: 0.14, fcls: 'gloss' }); win(K, 2.4, 1.6, 1.2, 1.2, { frame: blue, t: 0.14, fcls: 'gloss' }); });
    K.box('satin', white, w + 0.5, 0.24, 5.7, 0, CEIL + 0.12, 0);
    var y1 = CEIL + 0.24;
    function block(col, bw, bh, bd, x, y, z, nx, nz, wins) {
      K.box('gloss', col, bw, bh, bd, x, y + bh / 2, z);
      for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) stud(K, x + (i - (nx - 1) / 2) * bw / nx, y + bh, z + (j - (nz - 1) / 2) * bd / nz, col, Math.min(bw / nx, bd / nz) * 0.3);
      K.push(x, y, z, 0);
      K.face('front', bw, bd, 0, function (L) { for (var k = 0; k < wins; k++) win(K, (k - (wins - 1) / 2) * L / wins, bh * 0.52, Math.min(1.1, L / wins - 0.6), Math.min(1.1, bh - 0.8), { frame: white, t: 0.13, cols: 2, rows: 2, fcls: 'gloss', sill: false, lit: k === 0 }); });
      ['left', 'right', 'back'].forEach(function (nm) { K.face(nm, bw, bd, 0, function (L) { win(K, 0, bh * 0.52, Math.min(1.1, L - 1.2), Math.min(1.1, bh - 0.8), { frame: white, t: 0.13, cols: 2, rows: 2, fcls: 'gloss', sill: false }); }); });
      K.pop();
    }
    block(red, w * 0.56, 2.1, 4.3, -w * 0.2, y1, 0.3, 3, 3, 2);
    block(yel, w * 0.4, 2.9, 3.6, w * 0.28, y1, 0.6, 2, 2, 1);
    block(blue, w * 0.3, 1.5, 2.6, -w * 0.26, y1 + 2.1, 0.7, 2, 2, 1);
    block(green, w * 0.22, 1.0, 1.9, w * 0.3, y1 + 2.9, 0.8, 1, 1, 1);
    railing(K, -w / 2 - 0.15, w / 2 + 0.15, y1, -2.75, 0.75, white, 'gloss', 0.3);
    railingZ(K, -2.75, -1.3, y1, w / 2 + 0.15, 0.75, white, 'gloss', 0.3);
    planter(K, w * 0.05, y1, -2.3, 1.2, 0.4, yel, [0xe5484d, 0xffffff]);
    /* inside */
    K.box('satin', white, span + 1.1, 0.64, 1.42, 0, 0.66, -1.12); K.box('satin', 0xcfa572, span + 1.2, 0.06, 1.5, 0, 1.0, -1.12);
    var cols = [red, yel, blue, green, white];
    for (i = -4; i <= 4; i++) for (j = 0; j < 3; j++) { K.box('gloss', cols[(i + 4 + j * 2) % 5], 0.62, 0.62, 0.12, i * 0.7, 1.2 + j * 0.7, 2.3); K.cyl('gloss', cols[(i + 4 + j * 2) % 5], 0.16, 0.16, 0.08, 12, i * 0.7, 1.2 + j * 0.7, 2.22, PI / 2); }
    for (i = -2; i <= 2; i++) K.box('glow', 0xfff3d6, 0.9, 0.03, 0.14, i * 1.4, CEIL - 0.01, -1.1);
    /* outside: big bricks to climb on, a bench of bricks */
    brick(K, -w / 2 - 1.0, 0, -3.2, 2, 2, yel, 0.62, 0.3); brick(K, -w / 2 - 0.85, 0.385, -3.15, 2, 1, red, 0.62, 0.3); brick(K, -w / 2 - 1.9, 0, -2.4, 1, 1, blue, 0.62, -0.2);
    brick(K, w / 2 + 1.1, 0, -3.3, 4, 1, green, 0.52, -0.25); brick(K, w / 2 + 0.6, 0, -2.2, 2, 2, blue, 0.5, 0.5); brick(K, w / 2 + 0.6, 0.31, -2.2, 2, 2, yel, 0.5, 0.5); brick(K, w / 2 + 0.6, 0.62, -2.2, 1, 2, red, 0.5, 0.5);
    return { y: y1 + 0.42, z: -2.86, ink: '#1d1f23', plate: 0xfdfcf8, w: 3.0 };
  };

  /* Nike: a sports hall under a barrel vault, a glazed gable with steel bracing, a half court with a hoop, a floodlight */
  H.nike = function (K, w, span) {
    var T = K.T, conc = 0xe2ddd4, steel = 0x2a2e35, orange = 0xf26419, oak = 0xcfa572, i, j;
    base(K, w, 0xd3cec4, 0xe9e5dc);
    K.box('matte', 0xc85236, w, 0.035, 5.2, 0, F + 0.017, 0);
    [-1.6, -0.55, 0.55, 1.6].forEach(function (z) { K.box('matte', 0xfaf8f4, w, 0.04, 0.05, 0, F + 0.022, z + 0.3); });
    K.box('matte', conc, w, 3.06, 0.24, 0, F + 1.53, 2.48);
    for (i = 0; i < Math.floor(w / 0.42); i++) K.box('satin', oak, 0.07, 2.9, 0.1, -w / 2 + 0.3 + i * 0.42, F + 1.5, 2.3);
    for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) K.box('satin', (i + j) % 3 ? orange : 0x23262b, 0.62, 0.24, 0.4, -w / 2 + 0.75 + i * 0.66, F + 0.14 + j * 0.26, 2.05);
    [-1, 1].forEach(function (sd) {
      var x = sd * (w / 2 - 0.12);
      K.box('matte', conc, 0.24, 3.06, 2.6, x, F + 1.53, 1.3); K.box('glass', 0xcfe9f5, 0.05, 3.0, 2.5, x, F + 1.53, -1.3);
      for (j = 0; j < 3; j++) K.box('metal', steel, 0.07, 3.06, 0.07, x, F + 1.53, -2.5 + j * 1.2);
      K.cyl('metal', steel, 0.02, 0.02, 3.9, 6, x, F + 1.53, -1.9, 0.67, 0, 0); K.cyl('metal', steel, 0.02, 0.02, 3.9, 6, x, F + 1.53, -1.9, -0.67, 0, 0);
      K.cyl('metal', steel, 0.1, 0.12, 3.06, 14, sd * (w / 2 - 0.15), F + 1.53, -2.45);
    });
    ['left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, F, function () { win(K, nm === 'left' ? -1.5 : 1.5, 2.2, 1.6, 0.8, { frame: steel, fcls: 'metal', cols: 3, rows: 1, sill: false }); }); });
    K.face('back', w, 5.2, F, function () { door(K, 2.2, 0, 1.2, 2.3, { col: orange, frame: steel }); win(K, -1.2, 2.2, 3.0, 0.8, { frame: steel, fcls: 'metal', cols: 5, rows: 1, sill: false }); });
    K.box('metal', steel, w + 0.3, 0.24, 0.24, 0, CEIL + 0.02, -2.5); K.box('metal', steel, w + 0.3, 0.24, 0.24, 0, CEIL + 0.02, 2.5);
    /* the vault */
    var c = w + 1.5, rise = 2.3, R = (c * c / 4 + rise * rise) / (2 * rise), a0 = Math.asin(c / 2 / R), cy = CEIL + 0.14 + rise - R;
    function arc(r0, r1) { var s = new T.Shape(); s.absarc(0, 0, r1, PI / 2 - a0, PI / 2 + a0, false); s.absarc(0, 0, r0, PI / 2 + a0, PI / 2 - a0, true); s.closePath(); return s; }
    K.geo('satin', 0xfaf8f4, new T.ExtrudeGeometry(arc(R, R + 0.2), { depth: 6.3, bevelEnabled: false, curveSegments: 28 }), 0, cy, -3.4);
    K.geo('gloss', orange, new T.ExtrudeGeometry(arc(R - 0.06, R + 0.26), { depth: 0.16, bevelEnabled: false, curveSegments: 28 }), 0, cy, -3.5);
    for (i = 0; i < 6; i++) K.geo('metal', steel, new T.ExtrudeGeometry(arc(R - 0.16, R), { depth: 0.1, bevelEnabled: false, curveSegments: 20 }), 0, cy, -3.1 + i * 1.12);
    var seg = new T.Shape(); seg.absarc(0, 0, R - 0.02, PI / 2 - a0, PI / 2 + a0, false); seg.closePath();
    K.geo('glass', 0xcfe9f5, new T.ExtrudeGeometry(seg, { depth: 0.05, bevelEnabled: false, curveSegments: 24 }), 0, cy, -2.56);
    K.geo('matte', conc, new T.ExtrudeGeometry(seg, { depth: 0.2, bevelEnabled: false, curveSegments: 24 }), 0, cy, 2.42);
    for (i = -3; i <= 3; i++) { var bx = i * c / 8, bh = Math.sqrt(R * R - bx * bx) + cy - CEIL - 0.14; K.box('metal', steel, 0.06, bh, 0.07, bx, CEIL + 0.14 + bh / 2, -2.54); }
    K.cyl('metal', steel, 0.022, 0.022, c * 0.52, 6, -c / 4, CEIL + 0.14 + rise * 0.42, -2.54, 0, 0, 1.08); K.cyl('metal', steel, 0.022, 0.022, c * 0.52, 6, c / 4, CEIL + 0.14 + rise * 0.42, -2.54, 0, 0, -1.08);
    for (i = -1; i <= 1; i++) { K.cyl('metal', steel, 0.012, 0.012, 0.9, 5, i * 2.2, CEIL + 0.6, -1.0); K.cyl('metal', steel, 0.32, 0.12, 0.2, 14, i * 2.2, CEIL + 0.1, -1.0); K.cyl('glow', 0xfff3d6, 0.28, 0.28, 0.02, 14, i * 2.2, CEIL - 0.01, -1.0); }
    [-1.28, 1.28].forEach(function (px, k) { K.cyl('matte', 0xe3dac9, 0.72, 0.76, k ? 0.68 : 0.56, 28, px, 0.34 + (k ? 0.34 : 0.28), -1.12); K.geo('gloss', orange, new T.TorusGeometry(0.74, 0.03, 6, 28), px, 0.37, -1.12, PI / 2); });
    /* the half court and the hoop */
    K.push(-w / 2 - 2.0, 0, -0.6, 0);
    K.box('matte', 0x3f7fbf, 3.0, 0.04, 4.6, 0, 0.02, 0); K.box('matte', 0xc85236, 1.3, 0.045, 1.9, 0, 0.022, 1.3);
    [[3.0, 0.07, 0, -2.3], [3.0, 0.07, 0, 2.3], [0.07, 4.6, -1.5, 0], [0.07, 4.6, 1.5, 0]].forEach(function (l) { K.box('matte', 0xffffff, l[0], 0.05, l[1], l[2], 0.024, l[3]); });
    K.geo('matte', 0xffffff, new T.TorusGeometry(0.65, 0.035, 4, 24), 0, 0.045, 0.35, PI / 2);
    K.cyl('metal', steel, 0.08, 0.1, 3.3, 10, 0, 1.65, 2.6); K.box('metal', steel, 0.08, 0.08, 0.75, 0, 3.2, 2.25);
    K.box('satin', 0xffffff, 1.5, 1.0, 0.06, 0, 3.35, 1.88); K.box('gloss', orange, 0.5, 0.36, 0.02, 0, 3.18, 1.84); K.box('satin', 0xffffff, 0.42, 0.28, 0.025, 0, 3.18, 1.838);
    K.geo('gloss', orange, new T.TorusGeometry(0.24, 0.022, 6, 18), 0, 3.0, 1.6, PI / 2); K.geo('satin', 0xffffff, new T.CylinderGeometry(0.24, 0.15, 0.36, 10, 1, true), 0, 2.82, 1.6);
    K.sph('matte', 0xd86228, 0.22, 0.9, 0.24, -0.6);
    K.pop();
    /* the floodlight and the stands */
    K.cyl('metal', steel, 0.07, 0.11, 6.6, 10, w / 2 + 1.4, 3.3, 1.6); K.box('metal', steel, 1.5, 0.9, 0.14, w / 2 + 1.4, 6.9, 1.6, 0.35, -0.5, 0);
    K.push(w / 2 + 1.4, 6.9, 1.6, -0.5); for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) K.cyl('glow', 0xfffbe8, 0.17, 0.17, 0.05, 12, (i - 1) * 0.46, (j - 0.5) * 0.4, -0.1, PI / 2 + 0.35); K.pop();
    for (i = 0; i < 3; i++) { K.box('matte', conc, 2.4, 0.3 * (i + 1), 0.6, w / 2 + 1.7, 0.15 * (i + 1), -1.4 + i * 0.6); K.box('gloss', orange, 2.3, 0.04, 0.4, w / 2 + 1.7, 0.3 * (i + 1) + 0.02, -1.4 + i * 0.6); }
    return { y: CEIL + 0.02, z: -2.66, ink: '#ffffff', plate: 0x23262b, w: 3.0 };
  };

  /* IKEA: a Swedish timber house — blue boards and battens, yellow frames, a steep tiled roof with dormers and a chimney, a porch */
  H.ikea = function (K, w, span) {
    var blue = 0x1f5bb5, blue2 = 0x1a4f9f, yel = 0xf6c91e, tile = 0x3d4a5c, tile2 = 0x465469, white = 0xfdfcf8, oak = 0xd8b582, i, kw = 4.25;
    base(K, w, 0xcfc8ba, 0xe6e0d2);
    K.box('satin', 0xd9bd92, w, 0.03, 5.2, 0, F + 0.015, 0); for (i = -6; i <= 6; i++) K.box('satin', 0xcaa978, 0.02, 0.035, 5.2, i * w / 13, F + 0.016, 0);
    K.box('matte', 0xe4dac8, w - 1.4, 0.035, 3.6, 0, F + 0.03, -0.4); K.box('matte', 0xcbbfa8, w - 2.0, 0.04, 3.0, 0, F + 0.033, -0.4);
    K.box('matte', blue, w, 3.06, 0.22, 0, F + 1.53, 2.49); K.box('matte', 0xf3eee2, w - 0.4, 3.0, 0.03, 0, F + 1.53, 2.37);
    [-1, 1].forEach(function (sd) { K.box('matte', blue, 0.22, 3.06, 5.2, sd * (w / 2 - 0.11), F + 1.53, 0); K.box('matte', 0xf3eee2, 0.03, 3.0, 4.9, sd * (w / 2 - 0.235), F + 1.53, 0); K.box('satin', white, 0.26, 3.06, 0.26, sd * (w / 2 - 0.11), F + 1.53, -2.5); });
    ['left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, F, function (L) { courses(K, -L / 2, L / 2, 0, 3.06, 0.42, blue2, 'matte', true); [-1.25, 1.25].forEach(function (x) { win(K, x, 1.7, 1.15, 1.35, { frame: yel, t: 0.1, cols: 2, rows: 3, box: white, flowers: [0xe5484d, 0xffd84d, 0xffffff] }); }); K.box('satin', white, L + 0.1, 0.16, 0.05, 0, 0.08, -0.025); }); });
    K.face('back', w, 5.2, F, function (L) { courses(K, -L / 2, L / 2, 0, 3.06, 0.42, blue2, 'matte', true); door(K, 0, 0, 1.15, 2.3, { col: yel, frame: white, panel: 0xe3b318, glass: true }); [-3.1, 3.1].forEach(function (x) { win(K, x, 1.7, 1.2, 1.35, { frame: yel, t: 0.1, cols: 2, rows: 3 }); }); lamp(K, -0.95, 2.4, 0); });
    /* the knee wall and the roof */
    K.box('satin', white, w + 0.3, 0.18, 5.5, 0, CEIL + 0.09, 0);
    K.box('matte', blue, w, kw - CEIL - 0.18, 5.2, 0, (kw + CEIL + 0.18) / 2, 0);
    ['front', 'back', 'left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, CEIL + 0.18, function (L) { courses(K, -L / 2, L / 2, 0, kw - CEIL - 0.18, 0.42, blue2, 'matte', true); }); });
    gable(K, kw, w, 5.2, 2.7, { wall: blue, tile: tile, tile2: tile2, trim: white, ov: 0.5, ox: 0.45 });
    ['left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, kw, function () { courses(K, -1.9, 1.9, 0, 0.9, 0.42, blue2, 'matte', true); win(K, 0, 0.95, 1.0, 1.1, { frame: yel, t: 0.1, cols: 2, rows: 2, lit: nm === 'left' }); K.cyl('satin', yel, 0.2, 0.2, 0.06, 14, 0, 2.05, -0.03, PI / 2); }); });
    var a = Math.atan2(2.7, 2.6);
    [-w * 0.26, w * 0.26].forEach(function (dx) {
      var dz = -1.55, dy = kw + 2.7 - Math.tan(a) * 1.55;
      K.box('matte', blue, 1.5, 1.2, 1.6, dx, dy + 0.35, dz + 0.5);
      K.push(dx, dy - 0.25, dz - 0.3, 0); win(K, 0, 0.62, 0.9, 0.85, { frame: yel, t: 0.09, cols: 2, rows: 2, lit: dx > 0 }); K.pop();
      K.push(dx, dy + 0.95, dz + 0.55, PI / 2); gable(K, 0, 1.75, 1.5, 0.62, { wall: blue, tile: tile, tile2: tile2, trim: white, ov: 0.16, ox: 0.14 }); K.pop();
    });
    chimney(K, w * 0.05, kw + 1.5, 1.0, 1.9, 0xb5533f, 0xe6e0d2);
    /* the porch */
    K.box('satin', oak, w + 0.3, 0.1, 1.5, 0, F - 0.05 + 0.03, -3.3);
    [-0.5, -0.17, 0.17, 0.5].forEach(function (f) { K.box('satin', white, 0.16, 2.75, 0.16, f * (w - 0.3), F + 1.375, -3.9); K.box('satin', white, 0.5, 0.1, 0.1, f * (w - 0.3), F + 2.55, -3.9, 0, 0, 0); });
    K.box('satin', white, w + 0.3, 0.16, 0.14, 0, F + 2.82, -3.9);
    var pa = Math.atan2(0.5, 1.6), n = 5; for (i = 0; i < n; i++) K.box('matte', i % 2 ? tile : tile2, w + 0.9, 0.07, 1.7 / n + 0.07, 0, CEIL + 0.02 - (i + 0.5) * 0.5 / n + 0.06, -2.55 - (i + 0.5) * 1.6 / n, -(pa - 0.07), 0, 0);
    railing(K, -w / 2, -w * 0.19, F, -3.9, 0.7, white, 'satin', 0.22); railing(K, w * 0.19, w / 2, F, -3.9, 0.7, white, 'satin', 0.22);
    K.sph('glow', 0xfff0c8, 0.16, 0, F + 2.5, -3.2); K.cyl('metal', 0x2a2d33, 0.012, 0.012, 0.35, 5, 0, F + 2.82, -3.2);
    K.cyl('metal', 0x2a2d33, 0.02, 0.02, 0.85, 6, 0, 3.0, -0.5); K.sph('glow', 0xfff4dc, 0.36, 0, 2.65, -0.5);
    /* outside: flat packs, a bench, a pennant */
    [[0, 0, 1.5, 0.2, 0.9], [0.05, 0.2, 1.3, 0.16, 0.8], [-0.05, 0.36, 1.4, 0.14, 0.7], [0.1, 0.5, 0.9, 0.3, 0.6]].forEach(function (b) { K.box('matte', 0xc9a26b, b[2], b[3], b[4], w / 2 + 1.3 + b[0], b[1] + b[3] / 2, -2.6, 0, 0.2 + b[0] * 3, 0); K.box('matte', 0x2a2d33, 0.08, b[3] + 0.005, b[4] + 0.005, w / 2 + 1.3 + b[0], b[1] + b[3] / 2, -2.6, 0, 0.2 + b[0] * 3, 0); });
    K.box('gloss', yel, 1.7, 0.07, 0.5, -w / 2 - 1.2, 0.48, -2.8); K.box('gloss', yel, 1.7, 0.45, 0.06, -w / 2 - 1.2, 0.78, -2.58); [-0.7, 0.7].forEach(function (x) { K.box('satin', white, 0.08, 0.46, 0.46, -w / 2 - 1.2 + x, 0.23, -2.8); });
    K.cyl('satin', white, 0.035, 0.05, 5.6, 8, -w / 2 - 1.3, 2.8, -0.6); K.sph('metal', 0xd9b45a, 0.08, -w / 2 - 1.3, 5.64, -0.6);
    var T = K.T, pn = new T.Shape(); pn.moveTo(0, 0); pn.lineTo(1.5, -0.22); pn.lineTo(0, -0.5); pn.closePath();
    K.geo('matte', blue, new T.ExtrudeGeometry(pn, { depth: 0.02, bevelEnabled: false }), -w / 2 - 1.27, 5.5, -0.6); K.box('matte', yel, 0.9, 0.09, 0.03, -w / 2 - 0.82, 5.26, -0.59, 0, 0, -0.01);
    return { y: 3.94, z: -2.63, ink: '#1f4fa3', plate: yel, w: 3.0 };
  };

  /* Nintendo: a Kyoto townhouse — plaster and dark timber, a tiled skirt roof, a second storey under a flared hipped roof, noren, lanterns */
  H.nintendo = function (K, w, span) {
    var T = K.T, plaster = 0xf7f1e3, timber = 0x4a3628, verm = 0xc8242c, tile = 0x3b414b, tile2 = 0x474e59, gold = 0xd9b45a, i, uw = w - 1.4, ud = 3.7, uy = 4.05, uh = 1.75;
    base(K, w, 0xbfb8aa, 0xd9d2c4);
    K.box('satin', 0xb98a5c, w, 0.04, 5.2, 0, F + 0.02, 0); for (i = -5; i <= 5; i++) K.box('satin', 0xa87a4e, w, 0.045, 0.02, 0, F + 0.02, i * 0.47);
    K.box('matte', plaster, w, 3.06, 0.22, 0, F + 1.53, 2.49);
    K.cyl('glow', 0xfff1d0, 1.15, 1.15, 0.05, 36, 0, 2.05, 2.36, PI / 2); K.geo('satin', timber, new T.TorusGeometry(1.15, 0.07, 8, 36), 0, 2.05, 2.34);
    for (i = -2; i <= 2; i++) { K.box('satin', timber, 0.035, 2.3 * Math.sqrt(1 - i * i / 6.2), 0.03, i * 0.44, 2.05, 2.32); K.box('satin', timber, 2.3 * Math.sqrt(1 - i * i / 6.2), 0.035, 0.03, 0, 2.05 + i * 0.44, 2.32); }
    [-1, 1].forEach(function (sd) {
      var x = sd * (w / 2 - 0.11);
      K.box('matte', plaster, 0.22, 3.06, 2.8, x, F + 1.53, 1.2);
      K.box('satin', timber, 0.26, 0.9, 2.4, x, F + 0.45, -1.4);
      for (i = 0; i < 11; i++) K.box('satin', timber, 0.07, 1.85, 0.07, x, F + 1.95, -2.5 + i * 0.22);
      K.box('satin', timber, 0.12, 0.1, 2.4, x, F + 2.92, -1.4);
      K.cyl('satin', verm, 0.13, 0.14, 3.06, 14, sd * (w / 2 - 0.2), F + 1.53, -2.4); K.box('matte', 0xbfb8aa, 0.42, 0.14, 0.42, sd * (w / 2 - 0.2), F + 0.07, -2.4);
      K.cyl('satin', timber, 0.11, 0.11, 3.06, 12, sd * (w / 2 - 0.2), F + 1.53, 2.4);
    });
    ['left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, F, function () { var o = nm === 'left' ? -1.2 : 1.2; K.push(o, 0, 0, 0); [-1.4, 0, 1.4].forEach(function (x) { K.box('satin', timber, 0.12, 3.06, 0.05, x, 1.53, -0.025); }); [0.9, 2.2].forEach(function (y) { K.box('satin', timber, 2.8, 0.1, 0.05, 0, y, -0.025); }); win(K, -0.7, 1.55, 0.9, 1.0, { frame: timber, lit: true, glass: 0xfff1d0, cols: 3, rows: 3, t: 0.06, sill: false }); K.pop(); }); });
    K.face('back', w, 5.2, F, function (L) { [-L / 2 + 0.06, -L / 6, L / 6, L / 2 - 0.06].forEach(function (x) { K.box('satin', timber, 0.12, 3.06, 0.05, x, 1.53, -0.025); }); [0.9, 2.2, 3.0].forEach(function (y) { K.box('satin', timber, L, 0.1, 0.05, 0, y, -0.025); }); door(K, 0, 0, 1.1, 2.15, { col: 0x6b4a30, frame: timber }); });
    K.box('satin', timber, w + 0.2, 0.22, 0.26, 0, CEIL - 0.1, -2.45);
    /* noren over the way in */
    for (i = 0; i < 5; i++) { var nx = (i - 2) * 0.95; K.box('matte', verm, 0.9, 0.78, 0.03, nx, CEIL - 0.6, -2.5); K.cyl('matte', 0xfdfcf8, 0.2, 0.2, 0.035, 16, nx, CEIL - 0.62, -2.5, PI / 2); }
    K.cyl('satin', timber, 0.035, 0.035, w - 0.6, 6, 0, CEIL - 0.2, -2.52, 0, 0, PI / 2);
    /* the skirt roof */
    K.box('satin', timber, w + 0.6, 0.14, 5.8, 0, CEIL + 0.07, 0);
    pagoda(K, CEIL + 0.14, w + 2.2, 7.4, 0.62, { top: 0.74, n: 4, tile: tile, tile2: tile2, curve: 1.3, tip: gold });
    for (i = -7; i <= 7; i++) K.cyl('matte', tile2, 0.045, 0.045, 1.1, 5, i * (w + 0.4) / 15, CEIL + 0.47, -3.15, 1.02, 0, 0);
    /* the upper storey */
    K.box('matte', plaster, uw, uh, ud, 0, uy + uh / 2, 0.2);
    K.push(0, 0, 0.2, 0);
    ['front', 'back', 'left', 'right'].forEach(function (nm) { K.face(nm, uw, ud, uy, function (L) {
      [-L / 2 + 0.06, 0, L / 2 - 0.06].forEach(function (x) { K.box('satin', timber, 0.12, uh, 0.05, x, uh / 2, -0.025); }); [0.06, uh - 0.06].forEach(function (y) { K.box('satin', timber, L, 0.12, 0.05, 0, y, -0.025); });
      [-L / 4, L / 4].forEach(function (x) { win(K, x, 0.9, Math.min(1.5, L / 2 - 0.5), 0.9, { frame: timber, lit: true, glass: 0xfff1d0, cols: 4, rows: 3, t: 0.06, sill: false }); });
    }); });
    K.pop();
    railing(K, -uw / 2 - 0.25, uw / 2 + 0.25, uy - 0.05, -ud / 2 - 0.25, 0.55, verm, 'satin', 0.3);
    K.box('satin', timber, uw + 0.7, 0.08, 0.6, 0, uy - 0.04, -ud / 2 + 0.2 - 0.25);
    K.box('satin', timber, uw + 0.5, 0.14, ud + 0.5, 0, uy + uh + 0.07, 0.2);
    K.push(0, 0, 0.2, 0);
    pagoda(K, uy + uh + 0.14, uw + 2.4, ud + 2.4, 1.9, { top: 0.36, n: 8, tile: tile, tile2: tile2, curve: 1.9, tip: gold });
    var ry = uy + uh + 2.04, rl = (uw + 2.4) * 0.36 + 0.5;
    K.box('matte', tile2, rl, 0.22, 0.3, 0, ry + 0.1, 0); K.cyl('matte', tile, 0.13, 0.13, rl + 0.1, 8, 0, ry + 0.26, 0, 0, 0, PI / 2);
    [-1, 1].forEach(function (sd) { var g = new T.ConeGeometry(0.14, 0.75, 6); g.rotateZ(-sd * 0.5); K.geo('metal', gold, g, sd * (rl / 2 + 0.05), ry + 0.55, 0); K.sph('metal', gold, 0.13, sd * (rl / 2 - 0.05), ry + 0.3, 0); });
    K.pop();
    /* the stand inside, lanterns, a pine, stepping stones */
    K.box('gloss', verm, 2.6, 0.66, 1.36, 0, 0.67, -1.12); K.box('satin', 0xcfa572, 2.72, 0.06, 1.46, 0, 1.01, -1.12); K.box('satin', timber, 2.72, 0.06, 1.46, 0, 0.38, -1.12);
    [-1, 1].forEach(function (sd) {
      K.cyl('metal', 0x2a2d33, 0.012, 0.012, 0.5, 5, sd * (w / 2 + 0.55), CEIL - 0.1, -3.2); K.sph('glow', 0xff6a4d, 0.26, sd * (w / 2 + 0.55), CEIL - 0.62, -3.2, 1, 1.25, 1); K.cyl('satin', 0x23262b, 0.12, 0.12, 0.05, 10, sd * (w / 2 + 0.55), CEIL - 0.3, -3.2); K.cyl('satin', 0x23262b, 0.12, 0.12, 0.05, 10, sd * (w / 2 + 0.55), CEIL - 0.95, -3.2);
      var lx = sd * 2.3;
      K.cyl('matte', 0xb9b3a6, 0.26, 0.3, 0.16, 6, lx, 0.08, -3.9); K.cyl('matte', 0xb9b3a6, 0.1, 0.12, 0.8, 6, lx, 0.56, -3.9); K.cyl('matte', 0xb9b3a6, 0.28, 0.16, 0.14, 6, lx, 1.03, -3.9); K.box('glow', 0xffe6a6, 0.3, 0.3, 0.3, lx, 1.25, -3.9); K.box('matte', 0xb9b3a6, 0.36, 0.06, 0.36, lx, 1.25, -3.9, 0, 0, 0);
      [[0.15, 0.15], [-0.15, 0.15], [0.15, -0.15], [-0.15, -0.15]].forEach(function (c) { K.box('matte', 0xb9b3a6, 0.06, 0.32, 0.06, lx + c[0], 1.25, -3.9 + c[1]); });
      K.geo('matte', 0xb9b3a6, new T.ConeGeometry(0.42, 0.3, 6), lx, 1.56, -3.9); K.sph('matte', 0xb9b3a6, 0.07, lx, 1.74, -3.9);
    });
    K.push(-w / 2 - 1.3, 0, -2.0, 0);
    K.cyl('matte', 0x6a4c36, 0.09, 0.14, 1.5, 8, 0, 0.7, 0, 0, 0, 0.25); K.cyl('matte', 0x6a4c36, 0.06, 0.08, 0.9, 6, -0.45, 1.5, 0, 0, 0, 0.9);
    [[-0.3, 1.6, 0, 0.7], [-0.95, 1.85, 0.1, 0.55], [0.25, 2.0, -0.1, 0.5], [-0.5, 2.25, 0, 0.42]].forEach(function (c) { K.sph('matte', 0x3f7a45, c[3], c[0], c[1], c[2], 1.25, 0.42, 1.1); });
    K.sph('matte', 0x9a958a, 0.4, 0.8, 0.12, 0.5, 1.2, 0.6, 1); K.sph('matte', 0xaaa59a, 0.26, 1.2, 0.08, 0.1, 1, 0.6, 1.2);
    K.pop();
    for (i = 0; i < 6; i++) K.cyl('matte', 0x6f9e56, 0.035, 0.035, 2.3 + (i % 3) * 0.25, 6, w / 2 + 1.0 + (i % 2) * 0.22, 1.15 + (i % 3) * 0.12, -1.6 + i * 0.26);
    for (i = 0; i < 3; i++) K.cyl('matte', 0xbfb8aa, 0.42, 0.45, 0.07, 9, (i - 1) * 0.3, 0.035, -4.2 - i * 0.02 + (i === 1 ? -0.5 : 0));
    return { y: uy + 0.62, z: -ud / 2 + 0.2 - 0.3, ink: '#ffffff', plate: 0x3a2a1e, w: 2.6, back: 0.05 };
  };

  /* Pampers: a seaside nursery cottage — white boards, a teal shingle roof with a cross gable, shutters, a porch, a picket fence */
  H.pampers = function (K, w, span) {
    var T = K.T, white = 0xfdfcf8, board = 0xeeeae0, teal = 0x3ba69c, teal2 = 0x48b4a9, pink = 0xf3a6b6, i, top = CEIL + 0.18;
    base(K, w, 0xd3cdc0, 0xece7da);
    K.box('satin', 0xe3cfa8, w, 0.03, 5.2, 0, F + 0.015, 0); for (i = -5; i <= 5; i++) K.box('satin', 0xd4bd92, w, 0.035, 0.02, 0, F + 0.016, i * 0.47);
    K.box('matte', white, w, 3.06, 0.22, 0, F + 1.53, 2.49); K.box('matte', 0xdcebe6, w - 0.5, 2.9, 0.03, 0, F + 1.5, 2.37);
    for (i = 0; i < 5; i++) { K.sph('matte', [pink, 0xf6d98a, 0xa9d8cf, 0xffffff, 0xb9c8f0][i], 0.2, -1.8 + i * 0.9, 2.3 + (i % 2) * 0.25, 2.3, 1, 1.15, 0.3); K.box('satin', 0xcfc8ba, 0.012, 0.6, 0.012, -1.8 + i * 0.9, 2.85, 2.33); }
    [-1, 1].forEach(function (sd) { K.box('matte', white, 0.22, 3.06, 5.2, sd * (w / 2 - 0.11), F + 1.53, 0); K.box('matte', 0xdcebe6, 0.03, 2.9, 4.9, sd * (w / 2 - 0.235), F + 1.5, 0); K.box('satin', white, 0.3, 3.06, 0.3, sd * (w / 2 - 0.11), F + 1.53, -2.48); });
    ['left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, F, function (L) { courses(K, -L / 2, L / 2, 0, 3.06, 0.2, board); [-1.25, 1.25].forEach(function (x) { win(K, x, 1.6, 0.95, 1.1, { arch: true, frame: white, t: 0.09, shut: teal, shut2: teal2, box: teal, flowers: [pink, 0xffd84d, 0xffffff] }); }); }); });
    K.face('back', w, 5.2, F, function (L) { courses(K, -L / 2, L / 2, 0, 3.06, 0.2, board); door(K, 0, 0, 1.1, 2.2, { col: teal, frame: white, panel: teal2, glass: true }); [-2.3, 2.3].forEach(function (x) { win(K, x, 1.6, 0.95, 1.1, { arch: true, frame: white, t: 0.09, shut: teal, shut2: teal2 }); }); lamp(K, 0.95, 2.4, 0); });
    K.box('satin', white, w + 0.3, 0.18, 5.5, 0, CEIL + 0.09, 0);
    gable(K, top, w, 5.2, 2.5, { wall: white, tile: teal, tile2: teal2, trim: white, ov: 0.5, ox: 0.45 });
    ['left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, top, function () { courses(K, -2.0, 2.0, 0, 0.9, 0.2, board); K.cyl('gloss', 0x5b7d99, 0.42, 0.42, 0.05, 20, 0, 1.0, -0.03, PI / 2); K.geo('satin', white, new T.TorusGeometry(0.44, 0.06, 6, 20), 0, 1.0, -0.06); K.box('satin', white, 0.04, 0.84, 0.07, 0, 1.0, -0.05); K.box('satin', white, 0.84, 0.04, 0.07, 0, 1.0, -0.05); }); });
    /* the cross gable over the door */
    var a = Math.atan2(2.5, 2.6), dz = -1.4, dy = top + 2.5 - Math.tan(a) * 1.4;
    K.box('matte', white, 2.3, 1.5, 2.0, 0, dy + 0.35, dz + 0.4);
    K.push(0, dy - 0.4, dz - 0.6, 0); courses(K, -1.15, 1.15, 0, 1.5, 0.2, board); win(K, 0, 0.75, 0.9, 0.75, { arch: true, frame: white, t: 0.09, lit: true, box: teal, flowers: [pink, 0xffffff] }); K.pop();
    K.push(0, dy + 1.1, dz + 0.4, PI / 2); gable(K, 0, 2.4, 2.3, 1.0, { wall: white, tile: teal, tile2: teal2, trim: white, ov: 0.2, ox: 0.2 }); K.pop();
    chimney(K, -w * 0.3, top + 1.2, 1.1, 1.9, white, teal);
    /* the cupola and the weathervane */
    var ry = top + 2.5;
    K.box('satin', white, 0.8, 0.7, 0.8, w * 0.27, ry + 0.3, 0); K.box('gloss', 0x5b7d99, 0.4, 0.4, 0.82, w * 0.27, ry + 0.38, 0); K.box('gloss', 0x5b7d99, 0.82, 0.4, 0.4, w * 0.27, ry + 0.38, 0);
    var cg = new T.ConeGeometry(0.75, 0.6, 4); cg.rotateY(PI / 4); K.geo('matte', teal, cg, w * 0.27, ry + 0.95, 0);
    K.cyl('metal', 0x2a2d33, 0.015, 0.015, 0.8, 5, w * 0.27, ry + 1.6, 0); K.box('metal', 0x2a2d33, 0.6, 0.02, 0.02, w * 0.27, ry + 1.7, 0); K.geo('metal', 0xd9b45a, new T.ConeGeometry(0.08, 0.22, 4), w * 0.27 + 0.34, ry + 1.7, 0, 0, 0, -PI / 2); K.sph('metal', 0xd9b45a, 0.05, w * 0.27, ry + 2.02, 0);
    /* the porch */
    K.box('satin', 0xe3cfa8, w + 0.3, 0.1, 1.5, 0, F - 0.02, -3.3);
    [-0.5, -0.2, 0.2, 0.5].forEach(function (f) { K.cyl('satin', white, 0.085, 0.1, 2.75, 12, f * (w - 0.3), F + 1.375, -3.9); K.box('satin', white, 0.26, 0.1, 0.26, f * (w - 0.3), F + 0.05, -3.9); K.box('satin', white, 0.26, 0.1, 0.26, f * (w - 0.3), F + 2.7, -3.9); });
    K.box('satin', white, w + 0.3, 0.18, 0.16, 0, F + 2.84, -3.9);
    for (i = 0; i < 16; i++) K.cyl('satin', white, 0.11, 0.11, 0.03, 10, -w / 2 + 0.1 + i * (w - 0.2) / 15, F + 2.72, -3.9, PI / 2);
    var pa = Math.atan2(0.5, 1.6), n = 5; for (i = 0; i < n; i++) K.box('matte', i % 2 ? teal : teal2, w + 0.9, 0.07, 1.7 / n + 0.07, 0, CEIL + 0.04 - (i + 0.5) * 0.5 / n + 0.06, -2.55 - (i + 0.5) * 1.6 / n, -(pa - 0.07), 0, 0);
    railing(K, -w / 2, -w * 0.21, F, -3.9, 0.7, white, 'satin', 0.2); railing(K, w * 0.21, w / 2, F, -3.9, 0.7, white, 'satin', 0.2);
    railingZ(K, -3.9, -2.65, F, -w / 2, 0.7, white, 'satin', 0.2); railingZ(K, -3.9, -2.65, F, w / 2, 0.7, white, 'satin', 0.2);
    /* a rocking chair on the porch */
    K.push(w / 2 - 0.75, F + 0.03, -3.2, -0.5);
    K.box('satin', 0xcfa572, 0.6, 0.06, 0.55, 0, 0.42, 0); K.box('satin', 0xcfa572, 0.6, 0.75, 0.06, 0, 0.78, 0.27, 0.15, 0, 0); for (i = -2; i <= 2; i++) K.box('satin', white, 0.05, 0.6, 0.03, i * 0.11, 0.8, 0.24, 0.15, 0, 0);
    [-1, 1].forEach(function (sd) { K.box('satin', 0xcfa572, 0.05, 0.4, 0.05, sd * 0.27, 0.22, -0.2); K.box('satin', 0xcfa572, 0.05, 0.4, 0.05, sd * 0.27, 0.22, 0.2); K.box('satin', 0xcfa572, 0.05, 0.05, 0.8, sd * 0.27, 0.03, 0); });
    K.pop();
    K.cyl('satin', white, 1.22, 1.28, 0.64, 32, 0, 0.66, -1.12); K.cyl('satin', 0xcfa572, 1.28, 1.28, 0.06, 32, 0, 1.0, -1.12);
    K.cyl('metal', 0x2a2d33, 0.012, 0.012, 0.6, 5, 0, CEIL - 0.3, -1.1); K.sph('glow', 0xfff4dc, 0.3, 0, CEIL - 0.75, -1.1);
    /* outside: a picket fence, flower beds, a line of washing */
    fence(K, -w / 2 - 2.1, -w / 2 - 0.2, 0, -4.0, white); fence(K, w / 2 + 0.2, w / 2 + 2.1, 0, -4.0, white);
    [-1, 1].forEach(function (sd) { for (i = 0; i < 6; i++) { var fx = sd * (w / 2 + 0.4 + i * 0.3); K.sph('matte', i % 2 ? 0x5fa64a : 0x74b857, 0.2, fx, 0.14, -3.6, 1, 0.8, 1); K.sph('matte', [pink, 0xffd84d, 0xffffff][i % 3], 0.085, fx, 0.34, -3.62); } });
    K.push(-w / 2 - 1.3, 0, -1.0, 0);
    [-1.3, 1.3].forEach(function (z) { K.cyl('satin', white, 0.045, 0.055, 2.3, 8, 0, 1.15, z); K.box('satin', white, 0.5, 0.05, 0.05, 0, 2.2, z); });
    K.cyl('matte', 0xd8d2c4, 0.01, 0.01, 2.6, 4, 0, 2.2, 0, PI / 2);
    for (i = 0; i < 5; i++) K.box('matte', [0xffffff, 0xa9d8cf, 0xffffff, pink, 0xffffff][i], 0.03, 0.42, 0.36, 0, 1.97, -0.95 + i * 0.47, 0, 0, 0.06 * (i % 2 ? 1 : -1));
    K.pop();
    tree(K, w / 2 + 1.4, 0, -1.2, 0.9, 0xf3a6b6, 0xf8c3cf);
    return { y: F + 2.84, z: -4.0, ink: '#ffffff', plate: 0x2f9a90, w: 2.6, h: 0.44 };
  };

  root.MaterialHouses = {
    ids: Object.keys(H),
    build: function (T, id, w, span, group) { var K = Kit(T), info = H[id](K, w, span); K.finish(group); return info; }
  };
  if (typeof module !== 'undefined') module.exports = root.MaterialHouses;
})(typeof window !== 'undefined' ? window : globalThis);
