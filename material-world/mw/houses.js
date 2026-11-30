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

  /* LEGO: Billund LEGO House — interlocking staggered giant bricks, roof playground terraces, pixel waterfall & Brick Architect statue */
  H.lego = function (K, w, span) {
    var T = K.T, red = 0xd9322a, yel = 0xf4c21b, blue = 0x1e6fd9, green = 0x3fa64a, orange = 0xf2741f, lime = 0x8cc63f, white = 0xf7f5ef, oak = 0xcfa572, i, j;
    base(K, w + 0.8, 0xd8d3c6, 0xf2efe7);
    // Colorful mosaic entrance plaza carpet
    var tileCols = [red, yel, blue, green, orange, white];
    for (i = -5; i <= 5; i++) for (j = -2; j <= 2; j++) {
      K.box('satin', (i + j) % 2 ? 0xf3f0e8 : 0xe9e4d8, w / 11, 0.03, 1.02, i * (w / 11), F + 0.015, j * 1.02);
    }
    for (i = -3; i <= 3; i++) K.box('gloss', tileCols[(i + 3) % 6], 0.65, 0.036, 0.65, i * 0.72, F + 0.02, -3.15);

    // Crisp architectural gallery walls with deeply recessed LEGO-frame windows & brick-stud pilasters
    K.box('satin', white, w, 3.06, 0.28, 0, F + 1.53, 2.46);
    [-1, 1].forEach(function (sd) {
      var sx = sd * (w / 2 - 0.14);
      K.box('satin', white, 0.28, 3.06, 2.9, sx, F + 1.53, 1.15);
      // Interlocking stacked brick corner column (alternating color courses + side studs!)
      for (var lv = 0; lv < 5; lv++) {
        var cCol = lv % 2 === 0 ? (sd < 0 ? red : blue) : (sd < 0 ? yel : green);
        K.box('gloss', cCol, 0.68, 0.61, 0.68, sd * (w / 2 - 0.32), F + 0.305 + lv * 0.612, -2.28);
        K.cyl('gloss', cCol, 0.14, 0.14, 0.1, 12, sd * (w / 2 - 0.32), F + 0.305 + lv * 0.612, -2.66, PI / 2);
      }
      K.box('glass', 0xcfe9f5, 0.05, 2.96, 2.05, sx, F + 1.53, -1.25);
      K.box('gloss', sd < 0 ? yel : orange, 0.1, 3.06, 0.1, sx, F + 1.53, -0.22);
    });
    ['left', 'right'].forEach(function (nm, k) {
      K.face(nm, w, 5.2, F, function () {
        win(K, nm === 'left' ? -1.25 : 1.25, 1.62, 1.35, 1.3, { frame: k ? yel : green, t: 0.15, cols: 2, rows: 2, fcls: 'gloss', lit: true });
      });
    });
    K.face('back', w, 5.2, F, function () {
      door(K, 0, 0, 1.25, 2.35, { col: red, frame: yel, panel: 0xb8241e, glass: true });
      win(K, -2.5, 1.62, 1.3, 1.3, { frame: blue, t: 0.15, cols: 2, rows: 2, fcls: 'gloss' });
      win(K, 2.5, 1.62, 1.3, 1.3, { frame: green, t: 0.15, cols: 2, rows: 2, fcls: 'gloss', lit: true });
    });

    // Cantilevered white gallery deck slab with exposed underside beam grid (like real Billund LEGO House!)
    K.box('satin', white, w + 1.1, 0.28, 6.1, 0, CEIL + 0.14, -0.15);
    for (i = -4; i <= 4; i++) K.box('satin', 0xe5e1d8, 0.12, 0.14, 5.8, i * (w / 8.5), CEIL - 0.04, -0.15);

    var y1 = CEIL + 0.28;
    function legoVolume(col, bw, bh, bd, x, y, z, nx, nz, wins, porthole) {
      K.box('gloss', col, bw, bh, bd, x, y + bh / 2, z);
      // Crisp shadow reveal seam at base of each giant brick
      K.box('satin', 0x22252a, bw - 0.08, 0.05, bd - 0.08, x, y + 0.025, z);
      for (var ix = 0; ix < nx; ix++) for (var iz = 0; iz < nz; iz++) {
        var stx = x + (ix - (nx - 1) / 2) * (bw / nx), stz = z + (iz - (nz - 1) / 2) * (bd / nz);
        var sr = Math.min(bw / nx, bd / nz) * 0.31;
        stud(K, stx, y + bh, stz, col, sr);
        // Skylight glass insert in center studs!
        if ((ix + iz) % 2 === 0) K.cyl('glow', 0xfff5d8, sr * 0.68, sr * 0.68, 0.03, 16, stx, y + bh + 0.175, stz);
      }
      K.push(x, y, z, 0);
      K.face('front', bw, bd, 0, function (L) {
        if (porthole) {
          K.cyl('glow', 0xffeab3, 0.52, 0.52, 0.06, 24, 0, bh * 0.52, -0.03, PI / 2);
          K.geo('gloss', white, new T.TorusGeometry(0.56, 0.09, 8, 24), 0, bh * 0.52, -0.07);
        } else {
          for (var k = 0; k < wins; k++) win(K, (k - (wins - 1) / 2) * L / wins, bh * 0.52, Math.min(1.15, L / wins - 0.55), Math.min(1.15, bh - 0.72), { frame: white, t: 0.13, cols: 2, rows: 2, fcls: 'gloss', sill: false, lit: k === 0 });
        }
      });
      ['left', 'right', 'back'].forEach(function (nm) {
        K.face(nm, bw, bd, 0, function (L) {
          if (L > 1.9) win(K, 0, bh * 0.52, Math.min(1.1, L - 1.1), Math.min(1.05, bh - 0.75), { frame: white, t: 0.12, cols: 2, rows: 2, fcls: 'gloss', sill: false });
        });
      });
      K.pop();
    }

    // Interlocking 3-tier Billund Brick Cluster + Top "Keystone" 2x4 Brick bridging two towers!
    legoVolume(red,    w * 0.52, 2.05, 4.1, -w * 0.21, y1,        0.25, 3, 2, 2, false);
    legoVolume(yel,    w * 0.44, 2.45, 3.8,  w * 0.24, y1,        0.45, 2, 2, 1, false);
    legoVolume(orange, w * 0.30, 1.35, 2.4,  0.02,     y1,       -1.25, 2, 1, 1, true);
    legoVolume(blue,   w * 0.34, 1.55, 2.9, -w * 0.23, y1 + 2.05, 0.55, 2, 2, 1, false);
    legoVolume(green,  w * 0.32, 1.25, 2.7,  w * 0.22, y1 + 2.45, 0.65, 2, 2, 1, true);
    // Iconic top Keystone white/lime bridge brick spanning across!
    legoVolume(lime,   w * 0.48, 0.96, 2.1, -0.02,     y1 + 3.62, 0.6,  4, 2, 2, false);

    // Exterior bright yellow steel staircase climbing up the left side to the rooftop terrace!
    for (i = 0; i < 9; i++) {
      K.box('gloss', yel, 0.72, 0.12, 0.34, -w / 2 - 0.42, F + 0.22 + i * 0.36, 1.65 - i * 0.42);
      K.box('metal', 0x2c3038, 0.06, 0.55, 0.06, -w / 2 - 0.76, F + 0.5 + i * 0.36, 1.65 - i * 0.42);
    }
    railing(K, -w / 2 - 0.45, w / 2 + 0.45, y1, -3.1, 0.78, white, 'gloss', 0.28);
    railingZ(K, -3.1, 2.7, y1, -w / 2 - 0.45, 0.78, white, 'gloss', 0.3);
    railingZ(K, -3.1, 2.7, y1,  w / 2 + 0.45, 0.78, white, 'gloss', 0.3);
    planter(K, -w * 0.32, y1, -2.65, 1.5, 0.45, red, [0xffd84d, 0xffffff]);
    planter(K,  w * 0.32, y1, -2.65, 1.5, 0.45, blue, [0xe5484d, 0xffd84d]);

    // Interior Creativity Studio: Masterpiece Tree of Creativity in center back + brick relief + oak build tables
    K.box('satin', white, span + 1.2, 0.64, 1.46, 0, 0.66, -1.12);
    K.box('satin', oak, span + 1.32, 0.07, 1.56, 0, 1.0, -1.12);
    // Stud trim along front of display counter
    for (i = -5; i <= 5; i++) K.cyl('gloss', tileCols[(i + 5) % 6], 0.11, 0.11, 0.06, 12, i * (span / 10), 0.68, -1.87, PI / 2);
    // Brick relief mural + Tree of Creativity sculpture against back wall
    for (i = -5; i <= 5; i++) for (j = 0; j < 4; j++) {
      var bc = tileCols[(i + 5 + j * 2) % 6];
      K.box('gloss', bc, 0.62, 0.56, 0.1, i * 0.66, 0.95 + j * 0.6, 2.28);
      K.cyl('gloss', bc, 0.15, 0.15, 0.07, 10, i * 0.66, 0.95 + j * 0.6, 2.2, PI / 2);
    }
    // Hanging ring pendant lights
    [-1.6, 0, 1.6].forEach(function (lx, li) {
      K.cyl('metal', 0x3a3d44, 0.015, 0.015, 0.55, 6, lx, CEIL - 0.28, -1.1);
      K.geo('gloss', [red, yel, blue][li], new T.TorusGeometry(0.34, 0.055, 8, 24), lx, CEIL - 0.56, -1.1, PI / 2);
      K.cyl('glow', 0xfff6dc, 0.28, 0.28, 0.03, 18, lx, CEIL - 0.57, -1.1);
    });

    // Forecourt sculptures: Giant Brick Architect Minifigure-inspired Greeter on right + Brick Archway & Stepping Bricks on left!
    K.push(w / 2 + 1.55, 0, -2.65, -0.35);
    K.box('gloss', 0xd8d3c6, 1.1, 0.16, 1.1, 0, 0.08, 0);
    [-0.22, 0.22].forEach(function (lx) { K.box('gloss', blue, 0.36, 0.78, 0.38, lx, 0.55, 0); });
    K.box('gloss', red, 0.86, 0.88, 0.46, 0, 1.38, 0);
    [-0.54, 0.54].forEach(function (ax, ai) {
      K.box('gloss', red, 0.22, 0.72, 0.26, ax, 1.42, ai ? -0.15 : 0.0, ai ? -0.55 : 0.1, 0, 0);
      K.cyl('gloss', yel, 0.11, 0.11, 0.16, 10, ax, ai ? 1.66 : 1.0, ai ? -0.38 : 0.0);
    });
    K.cyl('gloss', yel, 0.32, 0.32, 0.52, 18, 0, 2.12, 0);
    K.cyl('gloss', yel, 0.16, 0.16, 0.12, 14, 0, 2.44, 0);
    // Hard-hat cap on the builder statue
    K.sph('gloss', yel, 0.37, 0, 2.34, 0, 1.05, 0.55, 1.15);
    K.box('gloss', yel, 0.68, 0.06, 0.35, 0, 2.3, -0.28);
    K.pop();

    brick(K, -w / 2 - 1.35, 0, -3.1, 3, 2, yel, 0.56, 0.28);
    brick(K, -w / 2 - 1.2, 0.35, -3.05, 2, 2, red, 0.56, 0.28);
    brick(K, -w / 2 - 1.2, 0.70, -3.05, 1, 2, blue, 0.56, 0.28);
    brick(K, -w / 2 - 2.35, 0, -2.0, 2, 1, green, 0.56, -0.35);
    return { y: y1 + 0.68, z: -2.52, ink: '#1d1f23', plate: 0xfdfcf8, w: 3.1 };
  };

  /* Nike: Bowerman Track & Innovation Center — cantilevered diagrid stadium vault, 3-lane curved wrap-around track,
     backlit sneaker wall, digital scoreboard, starting blocks, hurdles, medal podium & basketball court */
  H.nike = function (K, w, span) {
    var T = K.T, conc = 0xe4dfd6, dark = 0x1e2127, steel = 0x2c3038, orange = 0xf26419, track = 0xc84b31, oak = 0xcfa572, i, j;
    base(K, w + 1.2, 0xd0cbc0, 0xe8e4db);

    // Wrap-around 3-lane terracotta Tartan running track sweeping out through the hall & forecourt!
    K.box('matte', track, w + 3.2, 0.035, 2.35, 0, F + 0.018, 0.25);
    [-1.12, -0.38, 0.38, 1.12].forEach(function (zo) {
      K.box('matte', 0xfaf8f4, w + 3.2, 0.042, 0.045, 0, F + 0.022, 0.25 + zo);
    });
    // Track lane numbers & starting blocks at right end
    [-0.75, 0, 0.75].forEach(function (zo) {
      K.box('metal', steel, 0.42, 0.04, 0.26, w / 2 + 1.1, F + 0.04, 0.25 + zo);
      K.box('gloss', orange, 0.14, 0.14, 0.22, w / 2 + 1.18, F + 0.1, 0.25 + zo, 0, 0, 0.55);
    });
    // Track hurdle on left extension
    [-0.75, 0.75].forEach(function (zo) {
      K.box('metal', steel, 0.05, 0.68, 0.05, -w / 2 - 0.95, F + 0.34, 0.25 + zo * 0.85);
    });
    K.box('satin', 0xfaf8f4, 0.08, 0.14, 1.45, -w / 2 - 0.95, F + 0.68, 0.25);
    K.box('gloss', orange, 0.085, 0.04, 1.46, -w / 2 - 0.95, F + 0.72, 0.25);

    // Acoustic timber-slatted rear wall + backlit Sneaker Heritage Wall + Digital Lap Timer
    K.box('matte', dark, w, 3.12, 0.28, 0, F + 1.56, 2.48);
    for (i = 0; i < Math.floor(w / 0.36); i++) {
      K.box('satin', oak, 0.065, 2.96, 0.1, -w / 2 + 0.26 + i * 0.36, F + 1.52, 2.32);
    }
    // Glowing recessed sneaker display niches & stacked orange shoeboxes
    K.box('satin', dark, 3.6, 1.85, 0.24, 0, F + 1.65, 2.18);
    for (var r = 0; r < 3; r++) {
      K.box('glow', 0xfff5e4, 3.3, 0.04, 0.22, 0, F + 0.95 + r * 0.58, 2.16);
      for (var sc = -2; sc <= 2; sc++) {
        // Miniature colorful runner silhouettes on illuminated shelves
        K.box('gloss', [orange, 0xfaf8f4, 0x1e6fd9, 0xe53935, 0x9ccc65][(sc + 2 + r) % 5], 0.38, 0.16, 0.16, sc * 0.62, F + 1.05 + r * 0.58, 2.14, 0, 0.25, -0.08);
      }
    }
    for (i = 0; i < 3; i++) for (j = 0; j < 4; j++) {
      K.box('satin', (i + j) % 3 === 0 ? dark : orange, 0.54, 0.22, 0.36, -w / 2 + 0.85 + i * 0.58, F + 0.13 + j * 0.23, 2.08);
      K.box('satin', 0xfaf8f4, 0.55, 0.035, 0.37, -w / 2 + 0.85 + i * 0.58, F + 0.22 + j * 0.23, 2.08);
    }
    // Digital stadium chrono scoreboard on upper right back wall
    K.box('satin', 0x111317, 2.1, 0.68, 0.1, w / 2 - 1.55, F + 2.38, 2.22);
    for (i = 0; i < 5; i++) K.box('glow', i === 2 ? 0xffffff : orange, i === 2 ? 0.06 : 0.24, i === 2 ? 0.28 : 0.38, 0.03, w / 2 - 2.15 + i * 0.3, F + 2.38, 2.16);

    // Side structural diagrid glass walls & slanted V-truss columns
    [-1, 1].forEach(function (sd) {
      var x = sd * (w / 2 - 0.12);
      K.box('matte', conc, 0.26, 3.12, 2.2, x, F + 1.56, 1.5);
      K.box('glass', 0xcfe9f5, 0.05, 3.04, 3.0, x, F + 1.54, -1.1);
      for (j = 0; j < 4; j++) {
        K.box('metal', steel, 0.07, 3.25, 0.07, x, F + 1.56, -2.55 + j * 0.98, 0.22 * (j % 2 ? 1 : -1), 0, 0);
      }
      // Cantilevered front steel V-struts
      K.cyl('metal', steel, 0.09, 0.11, 3.35, 12, sd * (w / 2 - 0.05), F + 1.6, -2.65, 0.18, 0, -sd * 0.08);
      K.cyl('metal', steel, 0.07, 0.09, 3.45, 12, sd * (w / 2 - 0.05), F + 1.6, -1.75, -0.22, 0, -sd * 0.08);
    });
    ['left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, F, function () { win(K, nm === 'left' ? -1.55 : 1.55, 2.15, 1.65, 0.85, { frame: steel, fcls: 'metal', cols: 3, rows: 1, sill: false, lit: true }); }); });
    K.face('back', w, 5.2, F, function () { door(K, 2.3, 0, 1.25, 2.35, { col: orange, frame: steel, glass: true }); win(K, -1.2, 2.15, 3.2, 0.9, { frame: steel, fcls: 'metal', cols: 5, rows: 1, sill: false }); });

    // Sculptural Sweeping Asymmetric Stadium Vault with Skylight Ribs & Dynamic Orange Leading Wing!
    var c = w + 2.1, rise = 2.55, R = (c * c / 4 + rise * rise) / (2 * rise), a0 = Math.asin(c / 2 / R), cy = CEIL + 0.18 + rise - R;
    function arc(r0, r1) { var s = new T.Shape(); s.absarc(0, 0, r1, PI / 2 - a0, PI / 2 + a0, false); s.absarc(0, 0, r0, PI / 2 + a0, PI / 2 - a0, true); s.closePath(); return s; }
    K.geo('satin', 0xfaf8f4, new T.ExtrudeGeometry(arc(R, R + 0.22), { depth: 6.9, bevelEnabled: false, curveSegments: 32 }), 0, cy, -3.95);
    // Bold dynamic orange leading airfoil edge + glowing soffit strip
    K.geo('gloss', orange, new T.ExtrudeGeometry(arc(R - 0.05, R + 0.28), { depth: 0.24, bevelEnabled: false, curveSegments: 32 }), 0, cy, -4.15);
    K.geo('glow', 0xfff4df, new T.ExtrudeGeometry(arc(R - 0.09, R - 0.03), { depth: 0.12, bevelEnabled: false, curveSegments: 28 }), 0, cy, -3.75);
    for (i = 0; i < 7; i++) {
      K.geo('metal', steel, new T.ExtrudeGeometry(arc(R - 0.18, R + 0.25), { depth: 0.11, bevelEnabled: false, curveSegments: 24 }), 0, cy, -3.6 + i * 1.05);
    }
    var seg = new T.Shape(); seg.absarc(0, 0, R - 0.02, PI / 2 - a0, PI / 2 + a0, false); seg.closePath();
    K.geo('glass', 0xcfe9f5, new T.ExtrudeGeometry(seg, { depth: 0.05, bevelEnabled: false, curveSegments: 28 }), 0, cy, -2.62);
    K.geo('matte', conc, new T.ExtrudeGeometry(seg, { depth: 0.22, bevelEnabled: false, curveSegments: 28 }), 0, cy, 2.42);
    for (i = -4; i <= 4; i++) {
      var bx = i * c / 10, bh = Math.sqrt(Math.max(0.1, R * R - bx * bx)) + cy - CEIL - 0.14;
      if (bh > 0.15) K.box('metal', steel, 0.055, bh, 0.07, bx, CEIL + 0.14 + bh / 2, -2.6);
    }

    // Center exhibit risers with illuminated orange halo rings
    [-1.28, 1.28].forEach(function (px, k) {
      K.cyl('satin', 0xebe6dc, 0.74, 0.8, k ? 0.68 : 0.56, 32, px, 0.34 + (k ? 0.34 : 0.28), -1.12);
      K.geo('glow', orange, new T.TorusGeometry(0.77, 0.028, 8, 32), px, 0.37, -1.12, PI / 2);
    });

    // Left Forecourt: Streetball Half-Court with Glass Backboard & Three-Point Arc
    K.push(-w / 2 - 2.35, 0, -0.5, 0);
    K.box('matte', 0x2b6cb0, 3.4, 0.04, 5.0, 0, 0.02, 0);
    K.box('matte', track, 1.4, 0.045, 2.0, 0, 0.022, 1.45);
    [[3.4, 0.07, 0, -2.5], [3.4, 0.07, 0, 2.5], [0.07, 5.0, -1.7, 0], [0.07, 5.0, 1.7, 0]].forEach(function (l) { K.box('matte', 0xffffff, l[0], 0.05, l[1], l[2], 0.025, l[3]); });
    K.geo('matte', 0xffffff, new T.TorusGeometry(1.35, 0.035, 4, 28, PI), 0, 0.048, 2.4, PI / 2, 0, PI);
    K.cyl('metal', steel, 0.09, 0.12, 3.4, 12, 0, 1.7, 2.75);
    K.box('metal', steel, 0.09, 0.09, 0.82, 0, 3.28, 2.36);
    K.box('glass', 0xdff2fc, 1.62, 1.06, 0.05, 0, 3.42, 1.94);
    K.box('metal', 0xfaf8f4, 1.66, 0.05, 0.07, 0, 3.95, 1.94); K.box('metal', 0xfaf8f4, 1.66, 0.05, 0.07, 0, 2.89, 1.94);
    K.box('gloss', orange, 0.52, 0.38, 0.03, 0, 3.24, 1.9);
    K.geo('gloss', orange, new T.TorusGeometry(0.25, 0.024, 6, 20), 0, 3.05, 1.64, PI / 2);
    K.geo('satin', 0xffffff, new T.CylinderGeometry(0.25, 0.16, 0.38, 12, 1, true), 0, 2.86, 1.64);
    K.sph('matte', 0xd86228, 0.22, 0.85, 0.24, -0.7);
    K.pop();

    // Right Forecourt: Stadium Floodlight Mast, Timber Bleacher Stands & 1-2-3 Champions Podium!
    K.cyl('metal', steel, 0.08, 0.13, 7.2, 12, w / 2 + 1.85, 3.6, 1.8);
    K.box('metal', steel, 1.7, 0.98, 0.16, w / 2 + 1.85, 7.45, 1.8, 0.35, -0.5, 0);
    K.push(w / 2 + 1.85, 7.45, 1.8, -0.5);
    for (i = 0; i < 4; i++) for (j = 0; j < 2; j++) K.cyl('glow', 0xfffbe8, 0.16, 0.16, 0.05, 12, (i - 1.5) * 0.4, (j - 0.5) * 0.42, -0.1, PI / 2 + 0.35);
    K.pop();
    for (i = 0; i < 4; i++) {
      K.box('matte', conc, 2.6, 0.28 * (i + 1), 0.58, w / 2 + 2.0, 0.14 * (i + 1), -1.4 + i * 0.58);
      K.box('satin', oak, 2.5, 0.05, 0.42, w / 2 + 2.0, 0.28 * (i + 1) + 0.025, -1.4 + i * 0.58);
    }
    // 1st-2nd-3rd Winners Podium in front right plaza
    [[-0.68, 0.38, 0xc8cdd4], [0, 0.56, 0xf4c21b], [0.68, 0.28, 0xc9834b]].forEach(function (pd) {
      K.box('satin', 0xfaf8f4, 0.66, pd[1], 0.66, w / 2 + 0.6 + pd[0], pd[1] / 2, -3.55);
      K.box('gloss', pd[2], 0.68, 0.06, 0.68, w / 2 + 0.6 + pd[0], pd[1] + 0.03, -3.55);
    });
    return { y: CEIL + 0.08, z: -2.72, ink: '#ffffff', plate: 0x1e2127, w: 3.1 };
  };

  /* IKEA: Älmhult Scandinavian Villa & Showroom — cobalt board-and-batten + glass atrium sunroom, yellow portal arch,
     birch pergola, furnished Scandinavian interior, flat-pack hand-truck, Dala horse sculpture & birch grove */
  H.ikea = function (K, w, span) {
    var T = K.T, blue = 0x1a56b0, blue2 = 0x154796, yel = 0xffcc00, tile = 0x364252, tile2 = 0x414f62, white = 0xfdfcf8, birch = 0xdcc094, i, j, kw = 4.35;
    base(K, w + 1.0, 0xcfc8ba, 0xe8e2d5);

    // Herringbone Scandinavian blonde-birch interior floor + layered woven rugs
    K.box('satin', birch, w, 0.035, 5.2, 0, F + 0.018, 0);
    for (i = -7; i <= 7; i++) K.box('satin', 0xc9ab7c, 0.025, 0.04, 5.2, i * (w / 15), F + 0.02, 0);
    K.box('matte', 0xe6dfd0, w - 1.2, 0.038, 3.8, 0, F + 0.032, -0.35);
    K.box('matte', 0xd2c7b2, w - 1.9, 0.042, 3.1, 0, F + 0.036, -0.35);

    // Interior showroom vignette: Warm sage accent wall, framed gallery prints, KALLAX side credenza, floor lamp & fiddle-leaf fig!
    K.box('matte', blue, w, 3.06, 0.24, 0, F + 1.53, 2.48);
    K.box('matte', 0xede7da, w - 0.36, 3.0, 0.04, 0, F + 1.53, 2.34);
    K.box('matte', 0xc8d4c6, 4.6, 2.96, 0.05, 0, F + 1.51, 2.31);
    // Framed Scandinavian botanical prints on rear showroom wall
    [[-2.6, 2.15, 0.78, 0.98, 0xd99b52], [-1.55, 2.25, 0.66, 0.82, 0x4a7c66], [1.65, 2.18, 0.82, 0.96, 0x2b5b84], [2.68, 2.22, 0.65, 0.78, 0xd46a4c]].forEach(function (fr) {
      K.box('satin', birch, fr[2] + 0.1, fr[3] + 0.1, 0.05, fr[0], fr[1], 2.27);
      K.box('matte', white, fr[2], fr[3], 0.055, fr[0], fr[1], 2.265);
      K.cyl('matte', fr[4], fr[2] * 0.28, fr[2] * 0.28, 0.06, 18, fr[0], fr[1], 2.262, PI / 2);
    });
    // Indoor potted fiddle-leaf plant + Nordic tripod floor lamp
    tree(K, -w / 2 + 0.88, F, 1.65, 0.78, 0x4f8f46, 0x64a658, 0xe2d9c8);
    [-0.14, 0, 0.14].forEach(function (ang, li) {
      K.cyl('satin', birch, 0.022, 0.028, 1.55, 8, w / 2 - 0.88 + Math.sin(ang * 2) * 0.12, F + 0.76, 1.68 + (li - 1) * 0.12, (li - 1) * 0.12, 0, ang);
    });
    K.cyl('glow', 0xfff2d2, 0.28, 0.34, 0.42, 18, w / 2 - 0.88, F + 1.68, 1.68);
    // Layered Nordic petal pendant chandelier in center
    K.cyl('metal', 0x2a2d33, 0.018, 0.018, 0.78, 6, 0, 3.05, -0.45);
    K.sph('glow', 0xfff5de, 0.34, 0, 2.65, -0.45);
    K.cyl('satin', white, 0.56, 0.32, 0.14, 24, 0, 2.72, -0.45);
    K.cyl('satin', birch, 0.44, 0.52, 0.1, 24, 0, 2.58, -0.45);

    // Side walls: Left board-and-batten with yellow shutters; Right glazed Nordic Sunroom Conservatory!
    [-1, 1].forEach(function (sd) {
      var sx = sd * (w / 2 - 0.12);
      if (sd < 0) {
        K.box('matte', blue, 0.24, 3.06, 5.2, sx, F + 1.53, 0);
        K.box('matte', 0xf3eee2, 0.03, 3.0, 4.9, sx + 0.13, F + 1.53, 0);
      } else {
        // Glazed birch-mullioned conservatory wall on the right!
        K.box('matte', blue, 0.24, 3.06, 1.8, sx, F + 1.53, 1.7);
        K.box('glass', 0xd4eef8, 0.05, 2.96, 3.4, sx, F + 1.53, -0.9);
        for (j = 0; j <= 4; j++) K.box('satin', birch, 0.1, 3.06, 0.09, sx, F + 1.53, -2.55 + j * 0.84);
      }
      K.box('satin', white, 0.3, 3.06, 0.3, sx, F + 1.53, -2.5);
    });
    K.face('left', w, 5.2, F, function (L) {
      courses(K, -L / 2, L / 2, 0, 3.06, 0.38, blue2, 'matte', true);
      [-1.3, 1.3].forEach(function (x) { win(K, x, 1.7, 1.18, 1.38, { frame: yel, t: 0.1, cols: 2, rows: 3, box: white, flowers: [0xe5484d, 0xffd84d, 0xffffff] }); });
      K.box('satin', white, L + 0.1, 0.18, 0.06, 0, 0.09, -0.025);
    });
    K.face('back', w, 5.2, F, function (L) {
      courses(K, -L / 2, L / 2, 0, 3.06, 0.38, blue2, 'matte', true);
      door(K, 0, 0, 1.2, 2.35, { col: yel, frame: white, panel: 0xe3b318, glass: true });
      [-3.1, 3.1].forEach(function (x) { win(K, x, 1.7, 1.22, 1.38, { frame: yel, t: 0.1, cols: 2, rows: 3, lit: x < 0 }); });
      lamp(K, -0.98, 2.42, 0);
    });

    // Upper storey, steep Nordic slate roof, 3 yellow-framed dormers + central cross-gable hayloft balcony!
    K.box('satin', white, w + 0.38, 0.2, 5.6, 0, CEIL + 0.1, 0);
    K.box('matte', blue, w, kw - CEIL - 0.2, 5.2, 0, (kw + CEIL + 0.2) / 2, 0);
    ['front', 'back', 'left', 'right'].forEach(function (nm) { K.face(nm, w, 5.2, CEIL + 0.2, function (L) { courses(K, -L / 2, L / 2, 0, kw - CEIL - 0.2, 0.38, blue2, 'matte', true); }); });
    gable(K, kw, w, 5.2, 2.85, { wall: blue, tile: tile, tile2: tile2, trim: white, ov: 0.54, ox: 0.48 });
    ['left', 'right'].forEach(function (nm) {
      K.face(nm, w, 5.2, kw, function () {
        courses(K, -2.0, 2.0, 0, 1.0, 0.38, blue2, 'matte', true);
        win(K, 0, 0.98, 1.08, 1.15, { frame: yel, t: 0.1, cols: 2, rows: 2, lit: true });
        K.cyl('gloss', yel, 0.24, 0.24, 0.06, 16, 0, 2.15, -0.03, PI / 2);
      });
    });
    var a = Math.atan2(2.85, 2.6);
    [-w * 0.29, 0, w * 0.29].forEach(function (dx, di) {
      var isMid = di === 1, dw = isMid ? 2.1 : 1.5, dz = -1.5, dy = kw + 2.85 - Math.tan(a) * 1.5;
      K.box('matte', blue, dw, isMid ? 1.45 : 1.2, 1.7, dx, dy + (isMid ? 0.42 : 0.35), dz + 0.5);
      K.push(dx, dy - 0.25, dz - 0.35, 0);
      win(K, 0, isMid ? 0.72 : 0.62, isMid ? 1.25 : 0.92, isMid ? 1.02 : 0.86, { frame: yel, t: 0.1, cols: isMid ? 3 : 2, rows: 2, lit: true, box: isMid ? yel : null, flowers: [0x1a56b0, 0xffffff] });
      K.pop();
      K.push(dx, dy + (isMid ? 1.14 : 0.95), dz + 0.55, PI / 2);
      gable(K, 0, 1.85, dw, isMid ? 0.82 : 0.62, { wall: blue, tile: tile, tile2: tile2, trim: white, ov: 0.18, ox: 0.16 });
      K.pop();
    });
    chimney(K, w * 0.16, kw + 1.65, 1.05, 2.0, 0xb8553f, 0xe8e2d5);

    // Signature IKEA Yellow Portal Entrance Frame + Open Birch Timber Pergola Veranda!
    K.box('satin', birch, w + 0.6, 0.11, 1.75, 0, F - 0.02, -3.42);
    // Iconic bold yellow portal arch framing center entry
    [-1.65, 1.65].forEach(function (px) { K.box('gloss', yel, 0.28, 3.05, 0.36, px, F + 1.52, -4.12); });
    K.box('gloss', yel, 3.58, 0.46, 0.38, 0, F + 3.12, -4.12);
    // Birch pergola rafters across the full veranda
    [-0.5, -0.24, 0.24, 0.5].forEach(function (f) {
      K.box('satin', white, 0.16, 2.85, 0.16, f * (w + 0.1), F + 1.42, -4.08);
    });
    K.box('satin', white, w + 0.5, 0.16, 0.16, 0, F + 2.9, -4.08);
    for (i = -9; i <= 9; i++) {
      if (Math.abs(i * (w / 18)) > 1.75) K.box('satin', birch, 0.08, 0.14, 1.85, i * (w / 18), F + 3.02, -3.42);
    }
    railing(K, -w / 2 - 0.1, -1.85, F, -4.08, 0.72, white, 'satin', 0.22);
    railing(K, 1.85, w / 2 + 0.1, F, -4.08, 0.72, white, 'satin', 0.22);

    // Forecourt: Classic Red Dala Horse Sculpture on left, Flat-Pack Warehouse Trolley on right, Flagpole & Birch Tree!
    K.push(-w / 2 - 1.55, 0, -2.95, 0.42);
    K.box('matte', 0xd8d2c5, 0.95, 0.16, 0.62, 0, 0.08, 0);
    var dRed = 0xd6362a;
    K.cyl('gloss', dRed, 0.22, 0.24, 0.72, 14, 0, 0.78, 0, PI / 2, 0, 0);
    [[-0.14, -0.22], [0.14, -0.22], [-0.14, 0.22], [0.14, 0.22]].forEach(function (lg) {
      K.cyl('gloss', dRed, 0.065, 0.05, 0.66, 10, lg[0], 0.46, lg[1], lg[1] * 0.25, 0, -lg[0] * 0.25);
    });
    K.cyl('gloss', dRed, 0.13, 0.2, 0.58, 12, 0, 1.18, -0.28, -0.35, 0, 0);
    K.sph('gloss', dRed, 0.16, 0, 1.44, -0.44, 0.85, 0.9, 1.35);
    [-0.08, 0.08].forEach(function (ex) { K.geo('gloss', dRed, new T.ConeGeometry(0.045, 0.14, 6), ex, 1.6, -0.36); });
    K.box('gloss', 0xfaf8f4, 0.46, 0.22, 0.3, 0, 0.92, 0.02);
    K.box('gloss', 0x2a6f4e, 0.47, 0.06, 0.28, 0, 0.98, 0.02);
    K.pop();

    // Yellow steel warehouse flatbed cart with strapped cardboard flat-packs on right
    K.push(w / 2 + 1.6, 0, -2.65, -0.28);
    K.box('metal', yel, 1.65, 0.08, 0.98, 0, 0.22, 0);
    K.box('metal', yel, 0.07, 0.95, 0.96, -0.78, 0.7, 0);
    [[-0.62, -0.38], [0.62, -0.38], [-0.62, 0.38], [0.62, 0.38]].forEach(function (wh) {
      K.cyl('matte', 0x22252a, 0.11, 0.11, 0.07, 12, wh[0], 0.11, wh[1], PI / 2, 0, 0);
    });
    [[0, 0.26, 1.42, 0.18, 0.82], [0.04, 0.44, 1.32, 0.16, 0.76], [-0.03, 0.6, 1.38, 0.15, 0.72]].forEach(function (b) {
      K.box('matte', 0xcba36b, b[2], b[3], b[4], b[0], b[1] + b[3] / 2, 0);
      K.box('satin', white, 0.32, b[3] + 0.01, 0.02, b[0] + 0.35, b[1] + b[3] / 2, -b[4] / 2 - 0.005);
    });
    K.pop();

    // Swedish/Nordic flagpole + silver birch tree
    K.cyl('satin', white, 0.035, 0.055, 6.4, 10, -w / 2 - 1.65, 3.2, -0.5);
    K.sph('metal', 0xd9b45a, 0.09, -w / 2 - 1.65, 6.45, -0.5);
    var pn = new T.Shape(); pn.moveTo(0, 0); pn.lineTo(1.75, -0.24); pn.lineTo(0, -0.56); pn.closePath();
    K.geo('matte', blue, new T.ExtrudeGeometry(pn, { depth: 0.02, bevelEnabled: false }), -w / 2 - 1.62, 6.3, -0.5);
    K.box('matte', yel, 1.05, 0.1, 0.03, -w / 2 - 1.1, 6.03, -0.49);
    tree(K, w / 2 + 1.65, 0, -0.4, 1.05, 0x72b656, 0x89c968);
    return { y: F + 3.12, z: -4.27, ink: '#154796', plate: null, w: 3.1 };
  };

  /* Nintendo: Kyoto Uji Machiya & Karamon Tea-Pavilion — kawara-tiled hip-and-gable roofs, cusped Karamon porch,
     engawa veranda, tatami & fusuma screen interior, vermilion torii-inspired gate, arched bridge & dry rock garden */
  H.nintendo = function (K, w, span) {
    var T = K.T, plaster = 0xf8f2e4, timber = 0x422f22, cedar = 0xa87446, verm = 0xc8222a, tile = 0x363c46, tile2 = 0x454c58, gold = 0xdcb658, i, j;
    var uw = w - 1.1, ud = 3.9, uy = 4.15, uh = 1.88;
    base(K, w + 1.0, 0xbdb5a5, 0xdad2c3);

    // Polished cypress engawa veranda + woven green igusa tatami mats inside
    K.box('satin', cedar, w + 0.6, 0.05, 5.8, 0, F + 0.02, -0.2);
    for (i = -2; i <= 2; i++) {
      K.box('matte', 0xa8b878, 1.38, 0.045, 2.55, i * 1.44, F + 0.032, 0.55);
      K.box('satin', 0x263828, 1.42, 0.042, 0.06, i * 1.44, F + 0.031, -0.72);
      K.box('satin', 0x263828, 1.42, 0.042, 0.06, i * 1.44, F + 0.031, 1.82);
    }

    // Rear Tokonoma Alcove: illuminated round Marumado moon window + gold-leaf pine screen + hanging scroll!
    K.box('matte', plaster, w, 3.08, 0.24, 0, F + 1.54, 2.48);
    // Gold-leaf Byobu folding screen panels flanking the moon window
    [-2.35, 2.35].forEach(function (bx) {
      K.box('satin', timber, 1.68, 2.18, 0.07, bx, F + 1.25, 2.32);
      K.box('metal', gold, 1.54, 2.04, 0.08, bx, F + 1.25, 2.31);
      K.sph('matte', 0x3b7a48, 0.34, bx - 0.2, F + 1.35, 2.27, 1.3, 0.65, 0.2);
      K.sph('matte', 0xc83a32, 0.14, bx + 0.35, F + 1.78, 2.27, 1, 1, 0.2);
    });
    K.cyl('glow', 0xfff2d2, 1.18, 1.18, 0.06, 40, 0, 2.08, 2.34, PI / 2);
    K.geo('satin', timber, new T.TorusGeometry(1.2, 0.08, 8, 40), 0, 2.08, 2.32);
    //Kumiko geometric lattice inside the moon window
    for (i = -2; i <= 2; i++) {
      var ch = 2.32 * Math.sqrt(Math.max(0.05, 1 - i * i / 6.2));
      K.box('satin', timber, 0.032, ch, 0.03, i * 0.44, 2.08, 2.3);
      K.box('satin', timber, ch, 0.032, 0.03, 0, 2.08 + i * 0.44, 2.3);
    }

    // Side Machiya Koushi lattice screens & vermilion lacquered columns with brass shoes (kanagu)
    [-1, 1].forEach(function (sd) {
      var x = sd * (w / 2 - 0.11);
      K.box('matte', plaster, 0.22, 3.08, 2.7, x, F + 1.54, 1.25);
      K.box('satin', timber, 0.26, 0.88, 2.5, x, F + 0.44, -1.35);
      for (i = 0; i < 13; i++) K.box('satin', cedar, 0.055, 1.9, 0.055, x, F + 1.94, -2.52 + i * 0.195);
      K.box('satin', timber, 0.14, 0.12, 2.55, x, F + 2.94, -1.35);
      // Main corner vermilion pillars with gold kanagu collars
      K.cyl('gloss', verm, 0.14, 0.15, 3.08, 16, sd * (w / 2 - 0.2), F + 1.54, -2.42);
      K.cyl('metal', gold, 0.158, 0.162, 0.18, 16, sd * (w / 2 - 0.2), F + 0.14, -2.42);
      K.cyl('metal', gold, 0.152, 0.152, 0.12, 16, sd * (w / 2 - 0.2), CEIL - 0.1, -2.42);
      K.box('matte', 0xb9b2a4, 0.44, 0.12, 0.44, sd * (w / 2 - 0.2), F + 0.04, -2.42);
      K.cyl('satin', timber, 0.12, 0.12, 3.08, 12, sd * (w / 2 - 0.2), F + 1.54, 2.4);
    });
    ['left', 'right'].forEach(function (nm) {
      K.face(nm, w, 5.2, F, function () {
        var o = nm === 'left' ? -1.2 : 1.2;
        K.push(o, 0, 0, 0);
        [-1.4, 0, 1.4].forEach(function (x) { K.box('satin', timber, 0.12, 3.08, 0.05, x, 1.54, -0.025); });
        [0.9, 2.2].forEach(function (y) { K.box('satin', timber, 2.8, 0.1, 0.05, 0, y, -0.025); });
        win(K, -0.7, 1.56, 0.95, 1.05, { frame: timber, lit: true, glass: 0xfff1d0, cols: 3, rows: 3, t: 0.06, sill: false });
        K.pop();
      });
    });
    K.face('back', w, 5.2, F, function (L) {
      [-L / 2 + 0.06, -L / 6, L / 6, L / 2 - 0.06].forEach(function (x) { K.box('satin', timber, 0.12, 3.08, 0.05, x, 1.54, -0.025); });
      [0.9, 2.2, 3.02].forEach(function (y) { K.box('satin', timber, L, 0.1, 0.05, 0, y, -0.025); });
      door(K, 0, 0, 1.2, 2.2, { col: cedar, frame: timber, panel: 0x8f5e34 });
    });

    // Carved Masugumi-inspired timber bracket beam + 5 vermilion Hanafuda Noren curtains!
    K.box('satin', timber, w + 0.4, 0.22, 0.28, 0, CEIL - 0.08, -2.45);
    [-w * 0.35, -w * 0.18, 0, w * 0.18, w * 0.35].forEach(function (bx) {
      K.box('satin', cedar, 0.38, 0.16, 0.44, bx, CEIL + 0.04, -2.45);
      K.box('satin', timber, 0.56, 0.1, 0.54, bx, CEIL + 0.14, -2.45);
    });
    for (i = 0; i < 5; i++) {
      var nx = (i - 2) * 0.96;
      K.box('matte', verm, 0.88, 0.78, 0.03, nx, CEIL - 0.58, -2.52);
      // Hanafuda moon/blossom/star motifs on noren panels
      K.cyl('matte', 0xfdfcf8, 0.21, 0.21, 0.036, 18, nx, CEIL - 0.58, -2.52, PI / 2);
      if (i % 2 === 1) K.cyl('matte', verm, 0.11, 0.11, 0.04, 14, nx + 0.06, CEIL - 0.55, -2.52, PI / 2);
    }

    // Lower Hisashi Skirt Roof + Central Curved Karamon Entrance Canopy!
    pagoda(K, CEIL + 0.18, w + 2.5, 7.6, 0.68, { top: 0.74, n: 5, tile: tile, tile2: tile2, curve: 1.35, tip: gold });
    for (i = -8; i <= 8; i++) K.cyl('satin', cedar, 0.042, 0.042, 1.25, 6, i * (w + 0.6) / 16, CEIL + 0.48, -3.22, 1.05, 0, 0);
    // Curved Karamon cusped gable arch over front entrance
    var kara = new T.Shape();
    kara.moveTo(-1.95, 0); kara.bezierCurveTo(-1.1, 0.05, -0.65, 0.78, 0, 0.82); kara.bezierCurveTo(0.65, 0.78, 1.1, 0.05, 1.95, 0);
    kara.lineTo(1.75, -0.14); kara.bezierCurveTo(0.95, -0.08, 0.55, 0.58, 0, 0.62); kara.bezierCurveTo(-0.55, 0.58, -0.95, -0.08, -1.75, -0.14); kara.closePath();
    K.geo('matte', tile, new T.ExtrudeGeometry(kara, { depth: 1.15, bevelEnabled: false, curveSegments: 20 }), 0, CEIL + 0.34, -3.95);
    K.sph('metal', gold, 0.14, 0, CEIL + 0.92, -3.92, 1.2, 0.9, 0.5);

    // Upper Machiya Storey with Warm Glowing Shoji Galleries, Vermilion Balcony & Grand Irimoya Roof with Golden Shachihoko!
    K.box('matte', plaster, uw, uh, ud, 0, uy + uh / 2, 0.2);
    K.push(0, 0, 0.2, 0);
    ['front', 'back', 'left', 'right'].forEach(function (nm) {
      K.face(nm, uw, ud, uy, function (L) {
        [-L / 2 + 0.06, 0, L / 2 - 0.06].forEach(function (x) { K.box('satin', timber, 0.12, uh, 0.05, x, uh / 2, -0.025); });
        [0.06, uh - 0.06].forEach(function (y) { K.box('satin', timber, L, 0.12, 0.05, 0, y, -0.025); });
        [-L / 4, L / 4].forEach(function (x) { win(K, x, 0.94, Math.min(1.55, L / 2 - 0.48), 0.96, { frame: timber, lit: true, glass: 0xffeec6, cols: 4, rows: 3, t: 0.06, sill: false }); });
      });
    });
    K.pop();
    railing(K, -uw / 2 - 0.3, uw / 2 + 0.3, uy - 0.05, -ud / 2 - 0.3, 0.58, verm, 'gloss', 0.28);
    K.box('satin', timber, uw + 0.8, 0.09, 0.65, 0, uy - 0.04, -ud / 2 - 0.05);
    K.push(0, 0, 0.2, 0);
    pagoda(K, uy + uh + 0.14, uw + 2.8, ud + 2.8, 2.08, { top: 0.35, n: 9, tile: tile, tile2: tile2, curve: 1.85, tip: gold });
    var ry = uy + uh + 2.22, rl = (uw + 2.8) * 0.35 + 0.6;
    K.box('matte', tile2, rl, 0.24, 0.32, 0, ry + 0.11, 0);
    K.cyl('matte', tile, 0.14, 0.14, rl + 0.2, 10, 0, ry + 0.28, 0, 0, 0, PI / 2);
    // Twin golden Shachihoko ridge finials
    [-1, 1].forEach(function (sd) {
      var g2 = new T.ConeGeometry(0.16, 0.82, 8); g2.rotateZ(-sd * 0.45);
      K.geo('metal', gold, g2, sd * (rl / 2 + 0.06), ry + 0.58, 0);
      K.sph('metal', gold, 0.15, sd * (rl / 2 - 0.04), ry + 0.32, 0);
    });
    K.pop();

    // Lacquered Vermilion & Gold Console Display Podium inside
    K.box('gloss', verm, 2.68, 0.66, 1.38, 0, 0.67, -1.12);
    K.box('satin', 0xd8b27c, 2.82, 0.07, 1.5, 0, 1.01, -1.12);
    K.box('metal', gold, 2.72, 0.04, 1.42, 0, 0.96, -1.12);
    K.box('satin', timber, 2.82, 0.07, 1.5, 0, 0.38, -1.12);

    // Forecourt Kyoto Garden: Vermilion Torii-Inspired Welcome Archway, Toro Stone Lanterns, Raked Kare-sansui Zen Garden, Bonsai Pine & Bamboo!
    // Hanging chochin lanterns + Toro stone lanterns
    [-1, 1].forEach(function (sd) {
      var cx = sd * (w / 2 + 0.6);
      K.cyl('metal', 0x2a2d33, 0.012, 0.012, 0.48, 5, cx, CEIL - 0.08, -3.25);
      K.sph('glow', 0xff6e4a, 0.28, cx, CEIL - 0.6, -3.25, 1, 1.28, 1);
      K.cyl('satin', 0x23262b, 0.13, 0.13, 0.05, 10, cx, CEIL - 0.26, -3.25);
      K.cyl('satin', 0x23262b, 0.13, 0.13, 0.05, 10, cx, CEIL - 0.95, -3.25);

      var lx = sd * 2.45;
      K.cyl('matte', 0xbab3a5, 0.28, 0.32, 0.16, 6, lx, 0.08, -4.05);
      K.cyl('matte', 0xbab3a5, 0.11, 0.13, 0.85, 6, lx, 0.58, -4.05);
      K.cyl('matte', 0xbab3a5, 0.3, 0.17, 0.14, 6, lx, 1.08, -4.05);
      K.box('glow', 0xffe6a6, 0.3, 0.32, 0.3, lx, 1.31, -4.05);
      [[0.15, 0.15], [-0.15, 0.15], [0.15, -0.15], [-0.15, -0.15]].forEach(function (c) { K.box('matte', 0xbab3a5, 0.06, 0.34, 0.06, lx + c[0], 1.31, -4.05 + c[1]); });
      K.geo('matte', 0xbab3a5, new T.ConeGeometry(0.45, 0.32, 6), lx, 1.64, -4.05);
      K.sph('matte', 0xbab3a5, 0.075, lx, 1.83, -4.05);
    });

    // Left garden: Raked white gravel Kare-sansui Zen garden + sculpted cloud-pruned Niwaki pine + Tsukubai water basin!
    K.push(-w / 2 - 1.75, 0, -1.6, 0);
    K.box('satin', timber, 2.35, 0.12, 3.2, 0, 0.06, 0);
    K.box('matte', 0xede9df, 2.15, 0.13, 3.0, 0, 0.065, 0);
    for (i = -4; i <= 4; i++) K.box('matte', 0xdad4c6, 1.95, 0.015, 0.05, 0, 0.135, i * 0.3);
    K.cyl('matte', 0x6a4c36, 0.09, 0.15, 1.65, 8, -0.2, 0.78, -0.3, 0, 0, 0.25);
    K.cyl('matte', 0x6a4c36, 0.06, 0.09, 0.95, 6, -0.68, 1.58, -0.3, 0, 0, 0.88);
    [[-0.35, 1.7, -0.3, 0.72], [-1.02, 1.95, -0.2, 0.56], [0.22, 2.12, -0.4, 0.52], [-0.52, 2.38, -0.3, 0.44]].forEach(function (c) {
      K.sph('matte', 0x3b7a44, c[3], c[0], c[1], c[2], 1.28, 0.4, 1.12);
    });
    K.sph('matte', 0x948e82, 0.42, 0.55, 0.22, 0.65, 1.2, 0.65, 1);
    K.cyl('matte', 0x8a8478, 0.26, 0.24, 0.34, 12, 0.45, 0.28, -0.85);
    K.cyl('gloss', 0x52b8c4, 0.19, 0.19, 0.04, 12, 0.45, 0.44, -0.85);
    K.pop();

    // Right garden: Lush emerald bamboo grove + Japanese red-maple tree (Momiji)!
    for (i = 0; i < 9; i++) {
      var bx2 = w / 2 + 1.05 + (i % 3) * 0.28, bz2 = -2.1 + Math.floor(i / 3) * 0.48, bh2 = 2.4 + (i % 3) * 0.35;
      K.cyl('satin', 0x689f4c, 0.04, 0.045, bh2, 8, bx2, bh2 / 2, bz2);
      K.sph('matte', 0x5fa448, 0.28, bx2, bh2 + 0.05, bz2, 1.2, 0.5, 1.1);
    }
    tree(K, w / 2 + 1.85, 0, 0.65, 0.95, 0xc83e32, 0xdf5646);
    return { y: uy + 0.64, z: -ud / 2 + 0.2 - 0.32, ink: '#ffffff', plate: 0x322218, w: 2.75 };
  };

  /* Pampers: New England Seaside Nursery Lighthouse Cottage — clapboard & bay window, octagonal corner turret,
     scalloped wrap-around veranda, porch swing, pastel nursery mural, garden gazebo/arch & flowering hydrangea beds */
  H.pampers = function (K, w, span) {
    var T = K.T, white = 0xfdfcf8, board = 0xf0ece2, teal = 0x35a49a, teal2 = 0x48b6ac, coral = 0xf29ca8, butter = 0xf7dc88, lav = 0xc2ccf2, oak = 0xd9b380, i, top = CEIL + 0.2;
    base(K, w + 1.1, 0xd4cec0, 0xeee9dc);

    // Honey-oak nursery floorboards + pastel scalloped round play rug
    K.box('satin', 0xe5d2ab, w, 0.035, 5.2, 0, F + 0.018, 0);
    for (i = -5; i <= 5; i++) K.box('satin', 0xd4be94, w, 0.038, 0.02, 0, F + 0.02, i * 0.47);
    K.cyl('matte', 0xf9f3e8, 2.05, 2.05, 0.032, 36, 0, F + 0.032, -0.95);
    K.geo('matte', teal2, new T.TorusGeometry(1.92, 0.07, 6, 36), 0, F + 0.04, -0.95, PI / 2);

    // Interior Pastel Cloud-and-Star Nursery Wall, Built-in Toy Cubbies & Hanging Cloud Mobile!
    K.box('matte', white, w, 3.06, 0.24, 0, F + 1.53, 2.48);
    K.box('matte', 0xdbf0ec, w - 0.44, 2.94, 0.04, 0, F + 1.51, 2.34);
    // Soft sculpted wall clouds, golden crescent moon & stars
    [[-2.1, 2.35, 0.42], [2.0, 2.25, 0.38], [0.1, 2.52, 0.34]].forEach(function (cl) {
      K.sph('matte', white, cl[2], cl[0], cl[1], 2.29, 1.35, 0.78, 0.25);
      K.sph('matte', white, cl[2] * 0.78, cl[0] - cl[2] * 0.85, cl[1] - 0.08, 2.29, 1.1, 0.75, 0.25);
      K.sph('matte', white, cl[2] * 0.75, cl[0] + cl[2] * 0.85, cl[1] - 0.08, 2.29, 1.1, 0.75, 0.25);
    });
    K.sph('glow', 0xffe89e, 0.28, -0.85, 2.48, 2.28, 1, 1, 0.22);
    for (i = 0; i < 6; i++) {
      K.sph('matte', [coral, butter, teal2, lav, coral, butter][i], 0.18, -2.2 + i * 0.88, 1.92 + (i % 2) * 0.22, 2.28, 1, 1.18, 0.28);
    }
    // Birch nursery cubby shelves on left & right rear corners
    [-1, 1].forEach(function (sd) {
      var cx = sd * (w / 2 - 1.15);
      K.box('satin', oak, 1.25, 1.45, 0.36, cx, F + 0.74, 2.12);
      K.box('satin', coral, 0.48, 0.44, 0.34, cx - 0.28, F + 0.42, 2.14);
      K.box('satin', butter, 0.48, 0.44, 0.34, cx + 0.28, F + 0.98, 2.14);
    });

    // Side clapboard walls with projecting Bay Window on right + Charming Octagonal Storybook Turret on front-left!
    [-1, 1].forEach(function (sd) {
      K.box('matte', white, 0.24, 3.06, 5.2, sd * (w / 2 - 0.12), F + 1.53, 0);
      K.box('matte', 0xdbf0ec, 0.03, 2.94, 4.9, sd * (w / 2 - 0.25), F + 1.51, 0);
    });
    ['left', 'right'].forEach(function (nm) {
      K.face(nm, w, 5.2, F, function (L) {
        courses(K, -L / 2, L / 2, 0, 3.06, 0.2, board);
        [-1.25, 1.25].forEach(function (x) {
          win(K, x, 1.62, 0.98, 1.14, { arch: true, frame: white, t: 0.09, shut: teal, shut2: teal2, box: teal, flowers: [coral, butter, white], lit: true });
        });
      });
    });
    K.face('back', w, 5.2, F, function (L) {
      courses(K, -L / 2, L / 2, 0, 3.06, 0.2, board);
      door(K, 0, 0, 1.15, 2.25, { col: teal, frame: white, panel: teal2, glass: true });
      [-2.35, 2.35].forEach(function (x) { win(K, x, 1.62, 0.98, 1.14, { arch: true, frame: white, t: 0.09, shut: teal, shut2: teal2 }); });
      lamp(K, 0.98, 2.42, 0);
    });

    // Octagonal Seaside Nursery Turret at left corner with Witch-Hat Shingle Roof & Golden Finial!
    var tx = -w / 2 - 0.35, tz = 1.65;
    K.cyl('matte', white, 1.18, 1.22, 4.85, 8, tx, F + 2.42, tz);
    for (i = 0; i < 4; i++) {
      var ta = -PI * 0.75 + i * PI * 0.35;
      K.push(tx + Math.sin(ta) * 1.14, F + 3.45, tz + Math.cos(ta) * 1.14, ta + PI);
      win(K, 0, 0, 0.56, 0.78, { arch: true, frame: white, t: 0.07, lit: true, sill: true });
      K.pop();
    }
    K.cyl('satin', white, 1.32, 1.26, 0.18, 8, tx, F + 4.9, tz);
    K.geo('matte', teal, new T.ConeGeometry(1.52, 2.15, 8), tx, F + 6.05, tz);
    K.geo('matte', teal2, new T.ConeGeometry(1.02, 1.45, 8), tx, F + 6.42, tz);
    K.sph('metal', 0xd9b45a, 0.12, tx, F + 7.22, tz);

    // Main Scalloped Teal-Shingle Gable Roof, Central Cross-Gable Dormer & Weathervane Cupola!
    K.box('satin', white, w + 0.36, 0.18, 5.55, 0, CEIL + 0.09, 0);
    gable(K, top, w, 5.2, 2.6, { wall: white, tile: teal, tile2: teal2, trim: white, ov: 0.52, ox: 0.48 });
    ['left', 'right'].forEach(function (nm) {
      K.face(nm, w, 5.2, top, function () {
        courses(K, -2.0, 2.0, 0, 0.95, 0.2, board);
        K.cyl('glow', 0xfff0c8, 0.44, 0.44, 0.05, 22, 0, 1.05, -0.03, PI / 2);
        K.geo('satin', white, new T.TorusGeometry(0.46, 0.065, 6, 22), 0, 1.05, -0.06);
        K.box('satin', white, 0.045, 0.88, 0.07, 0, 1.05, -0.05); K.box('satin', white, 0.88, 0.045, 0.07, 0, 1.05, -0.05);
      });
    });
    var a = Math.atan2(2.6, 2.6), dz = -1.42, dy = top + 2.6 - Math.tan(a) * 1.42;
    K.box('matte', white, 2.45, 1.58, 2.05, 0, dy + 0.38, dz + 0.4);
    K.push(0, dy - 0.4, dz - 0.62, 0);
    courses(K, -1.22, 1.22, 0, 1.58, 0.2, board);
    win(K, 0, 0.78, 0.98, 0.82, { arch: true, frame: white, t: 0.09, lit: true, shut: coral, box: teal, flowers: [coral, butter, white] });
    K.pop();
    K.push(0, dy + 1.16, dz + 0.4, PI / 2);
    gable(K, 0, 2.5, 2.45, 1.08, { wall: white, tile: teal, tile2: teal2, trim: white, ov: 0.22, ox: 0.22 });
    K.pop();
    chimney(K, w * 0.28, top + 1.25, 1.1, 1.95, white, teal);

    // Wrap-Around Gingerbread Trim Veranda + Hanging Porch Swing + Curved Nursery Counter!
    K.box('satin', 0xe5d2ab, w + 0.5, 0.11, 1.65, 0, F - 0.02, -3.38);
    [-0.5, -0.21, 0.21, 0.5].forEach(function (f) {
      var px = f * (w - 0.15);
      K.cyl('satin', white, 0.09, 0.105, 2.78, 12, px, F + 1.39, -4.02);
      K.box('satin', white, 0.28, 0.11, 0.28, px, F + 0.055, -4.02);
      K.box('satin', white, 0.28, 0.11, 0.28, px, F + 2.74, -4.02);
      // Decorative gingerbread corner brackets
      [-1, 1].forEach(function (bs) { K.box('satin', white, 0.24, 0.06, 0.06, px + bs * 0.18, F + 2.62, -4.02, 0, 0, bs * 0.65); });
    });
    K.box('satin', white, w + 0.5, 0.18, 0.16, 0, F + 2.86, -4.02);
    for (i = 0; i < 18; i++) K.cyl('satin', white, 0.11, 0.11, 0.035, 10, -w / 2 + 0.05 + i * (w - 0.1) / 17, F + 2.74, -4.02, PI / 2);
    var pa = Math.atan2(0.52, 1.7), n = 5;
    for (i = 0; i < n; i++) K.box('matte', i % 2 ? teal : teal2, w + 1.05, 0.075, 1.8 / n + 0.07, 0, CEIL + 0.05 - (i + 0.5) * 0.52 / n + 0.06, -2.55 - (i + 0.5) * 1.7 / n, -(pa - 0.07), 0, 0);
    railing(K, -w / 2 - 0.1, -w * 0.21, F, -4.02, 0.72, white, 'satin', 0.2);
    railing(K, w * 0.21, w / 2 + 0.1, F, -4.02, 0.72, white, 'satin', 0.2);
    railingZ(K, -4.02, -2.6, F, -w / 2 - 0.1, 0.72, white, 'satin', 0.2);
    railingZ(K, -4.02, -2.6, F,  w / 2 + 0.1, 0.72, white, 'satin', 0.2);

    // Suspended wooden porch swing with pastel cushions on right veranda!
    K.push(w * 0.34, F, -3.32, -0.18);
    [-0.48, 0.48].forEach(function (sx) { K.cyl('metal', 0xc9b486, 0.012, 0.012, 1.95, 5, sx, 1.62, 0); });
    K.box('satin', oak, 1.08, 0.07, 0.52, 0, 0.62, 0);
    K.box('satin', oak, 1.08, 0.52, 0.06, 0, 0.88, 0.24, 0.14, 0, 0);
    K.box('matte', coral, 0.34, 0.28, 0.12, -0.26, 0.82, 0.14, 0.2, 0.1, 0);
    K.box('matte', butter, 0.32, 0.26, 0.12, 0.24, 0.81, 0.14, 0.2, -0.1, 0);
    K.pop();

    // Soft curved nursery display pedestal inside
    K.cyl('satin', white, 1.24, 1.3, 0.64, 36, 0, 0.66, -1.12);
    K.cyl('satin', oak, 1.32, 1.32, 0.065, 36, 0, 1.0, -1.12);
    K.geo('gloss', teal2, new T.TorusGeometry(1.27, 0.025, 6, 36), 0, 0.82, -1.12, PI / 2);
    K.cyl('metal', 0x2a2d33, 0.012, 0.012, 0.58, 5, 0, CEIL - 0.28, -1.1);
    K.sph('glow', 0xfff5de, 0.32, 0, CEIL - 0.72, -1.1);

    // Forecourt Garden: White Picket Fence, Flowering Hydrangea Borders, Vintage Baby Pram Planter & Blossom Tree!
    fence(K, -w / 2 - 2.3, -w / 2 - 0.2, 0, -4.1, white);
    fence(K,  w / 2 + 0.2,  w / 2 + 2.3, 0, -4.1, white);
    [-1, 1].forEach(function (sd) {
      for (i = 0; i < 7; i++) {
        var fx = sd * (w / 2 + 0.35 + i * 0.3);
        K.sph('matte', i % 2 ? 0x5aa648 : 0x72b858, 0.22, fx, 0.16, -3.68, 1.1, 0.82, 1.1);
        K.sph('matte', [coral, butter, lav, white][i % 4], 0.12, fx, 0.36, -3.7);
      }
    });
    // White wooden garden arbor arch at right path + blooming cherry-pink tree
    K.push(w / 2 + 1.35, 0, -2.55, 0.2);
    [-0.58, 0.58].forEach(function (ax) {
      K.box('satin', white, 0.1, 2.15, 0.55, ax, 1.08, 0);
      K.sph('matte', coral, 0.22, ax * 1.1, 1.85, 0.15);
    });
    K.geo('satin', white, new T.TorusGeometry(0.58, 0.06, 6, 18, PI), 0, 2.15, 0);
    K.pop();
    tree(K, w / 2 + 1.75, 0, -0.45, 1.02, coral, 0xf9c6d0);
    return { y: F + 2.86, z: -4.12, ink: '#ffffff', plate: 0x2b968c, w: 2.75, h: 0.46 };
  };

  /* 9. Clun House (7 South Drive, Wokingham) — Edwardian Arts & Crafts Manor:
     Red-brick & limestone horizontal banding, twin canted front bays, 7-light central dormer, hung fishscale tiles,
     diagonal brick chimneys with terracotta pots, white horseshoe-arch timber porch & glazed SW conservatory! */
  H.clun = function (K, w, span) {
    var T = K.T, brick = 0xb8523d, brick2 = 0xa44633, band = 0xdfc188, roof = 0x6b473a, roof2 = 0x5c3c30, trim = 0xf7f3e8, doorTeal = 0x244853, i, up = 3.55, uh = 2.45;
    base(K, w + 1.4, 0xc8beac, 0xe6ded0);
    K.box('satin', 0xb98b5c, w, 0.035, 5.2, 0, F + 0.018, 0);
    // Alternating Edwardian red-brick & stone bands on rear & side walls
    K.box('matte', brick, w, 3.08, 0.24, 0, F + 1.54, 2.48);
    K.box('matte', 0xf2e6c2, w - 0.4, 3.0, 0.04, 0, F + 1.52, 2.34);
    [-1, 1].forEach(function (sd) {
      K.box('matte', brick, 0.24, 3.08, 5.2, sd * (w / 2 - 0.12), F + 1.54, 0);
      // Two-storey canted bay windows flanking the central horseshoe porch!
      var bx = sd * (w * 0.31);
      K.box('matte', brick, 2.15, 2.55, 0.95, bx, up + 1.25, -2.55);
      for (i = 0; i < 4; i++) K.box('matte', band, 2.2, 0.14, 1.0, bx, up + 0.25 + i * 0.68, -2.55);
      K.push(bx, up + 0.1, -3.03, 0);
      win(K, 0, 1.25, 1.45, 1.25, { frame: trim, t: 0.09, cols: 3, rows: 2, lit: true });
      K.pop();
      // Steep tile-hung twin front gables over the bays!
      K.push(bx, up + uh, -0.4, PI / 2);
      gable(K, 0, 4.6, 2.4, 1.75, { wall: brick2, tile: roof, tile2: roof2, trim: trim, ov: 0.28, ox: 0.26 });
      K.pop();
    });
    ['left', 'right', 'back'].forEach(function (nm) {
      K.face(nm, w, 5.2, F, function (L) {
        courses(K, -L / 2, L / 2, 0, 3.08, 0.56, band, 'matte');
        if (nm === 'back') {
          door(K, 0, 0, 1.2, 2.3, { col: doorTeal, frame: trim, glass: true });
          [-2.6, 2.6].forEach(function (x) { win(K, x, 1.65, 1.25, 1.35, { frame: trim, lintel: band, cols: 3, rows: 2 }); });
        } else {
          [-1.3, 1.3].forEach(function (x) { win(K, x, 1.65, 1.15, 1.35, { frame: trim, lintel: band, cols: 2, rows: 2, lit: true }); });
        }
      });
    });
    // Upper floor with stone band courses + 7-light central dormer + Steep Arts & Crafts hipped/gable roof
    K.box('matte', band, w + 0.36, 0.2, 5.5, 0, CEIL + 0.1, 0);
    K.box('matte', brick, w, uh, 5.2, 0, up + uh / 2, 0);
    ['front', 'back', 'left', 'right'].forEach(function (nm) {
      K.face(nm, w, 5.2, up, function (L) {
        courses(K, -L / 2, L / 2, 0, uh, 0.58, band, 'matte');
        if (nm === 'front') win(K, 0, 1.2, 2.1, 1.15, { frame: trim, t: 0.08, cols: 5, rows: 2, lit: true });
        else [-1.4, 1.4].forEach(function (x) { win(K, x, 1.2, 1.15, 1.15, { frame: trim, cols: 2, rows: 2 }); });
      });
    });
    gable(K, up + uh, w + 0.2, 5.2, 2.95, { wall: brick2, tile: roof, tile2: roof2, trim: trim, ov: 0.52, ox: 0.48 });
    // Central 7-light dormer on main roof slope + Twin tall Arts & Crafts brick chimneys (one set at 45 deg!)
    K.box('satin', trim, 2.6, 0.95, 1.4, 0, up + uh + 1.05, -1.65);
    K.push(0, up + uh + 0.58, -2.36, 0); win(K, 0, 0.48, 2.25, 0.68, { frame: trim, t: 0.06, cols: 7, rows: 1, lit: true, sill: false }); K.pop();
    K.push(-w * 0.34, up + uh + 1.4, 0.8, PI / 4); chimney(K, 0, 0, 0, 2.45, brick, band); K.pop();
    chimney(K, w * 0.36, up + uh + 1.5, -0.4, 2.35, brick, band);

    // Signature White Timber Horseshoe-Arch Porch at Front Center + Glazed SW Sunroom Wing on Right!
    K.box('matte', 0xb85842, 2.95, 0.12, 1.75, 0, F - 0.02, -3.45);
    [-1.32, 1.32].forEach(function (px) { K.box('satin', trim, 0.22, 2.65, 1.55, px, F + 1.32, -3.45); });
    K.geo('satin', trim, new T.TorusGeometry(1.12, 0.22, 8, 24, PI * 1.18), 0, F + 1.65, -4.22, 0, 0, -0.28);
    K.push(0, F + 2.65, -3.45, PI / 2); gable(K, 0, 1.85, 2.95, 1.05, { wall: trim, tile: roof, tile2: roof2, trim: trim, ov: 0.2, ox: 0.2 }); K.pop();

    // Glazed SW Sunroom Conservatory attached to the right flank!
    var sx = w / 2 + 1.55;
    K.box('matte', brick, 2.75, 0.68, 3.6, sx, F + 0.34, -0.4);
    K.box('glass', 0xa8d8ea, 2.65, 1.95, 3.5, sx, F + 1.65, -0.4);
    for (i = -1; i <= 1; i++) K.box('satin', trim, 2.72, 2.0, 0.07, sx, F + 1.65, -0.4 + i * 1.15);
    K.push(sx, F + 2.65, -0.4, PI / 2); gable(K, 0, 3.65, 2.75, 0.92, { wall: trim, tile: 0x9ec8dc, tile2: 0xb4dce8, trim: trim, cls: 'glass', ov: 0.15, ox: 0.15 }); K.pop();
    tree(K, -w / 2 - 1.75, 0, -1.6, 1.15, 0x5ca64c, 0x74b85e);
    return { y: F + 2.82, z: -4.38, ink: '#244853', plate: trim, w: 3.1 };
  };

  /* 10. Dream Garage — Supercar Paddock & Wind-Tunnel Concourse:
     Cantilevered carbon-and-silver aerodynamic airfoil roof, pit-lane kerbs, checkered telemetry gantry & glass paddock! */
  H.dreamcar = function (K, w, span) {
    var T = K.T, dark = 0x1c1f25, carbon = 0x282c34, raceRed = 0xd6222a, silver = 0xd8dde4, yel = 0xf4c21b, i;
    base(K, w + 1.6, 0xc8ccd2, 0x262a30);
    // Asphalt track apron with red-and-white FIA apex kerbs along the front!
    K.box('satin', 0x22262c, w + 1.2, 0.04, 5.8, 0, F + 0.02, -0.2);
    for (i = -8; i <= 8; i++) K.box('gloss', i % 2 ? raceRed : 0xf8f8fa, (w + 1.2) / 17, 0.05, 0.38, i * ((w + 1.2) / 17), F + 0.028, -3.15);
    // Illuminated circular turntables inside paddock + Pit-wall telemetry board & tire rack
    [-w * 0.26, w * 0.26].forEach(function (tx) {
      K.cyl('gloss', 0xe8ecf2, 1.85, 1.92, 0.07, 40, tx, F + 0.05, -1.1);
      K.geo('glow', raceRed, new T.TorusGeometry(1.9, 0.026, 6, 40), tx, F + 0.04, -1.1, PI / 2);
    });
    K.box('satin', dark, w, 3.2, 1.6, 0, F + 1.6, 1.95);
    K.box('glow', 0x162438, w - 2.4, 1.55, 0.06, 0, F + 1.95, 1.12);
    for (i = -3; i <= 3; i++) K.box('glow', i === 0 ? yel : raceRed, 0.55, 0.09, 0.08, i * 0.95, F + 2.45, 1.1);
    // Upper VIP Paddock Glass Lounge + Sweeping Dual-Element Rear-Wing Roof!
    K.box('glass', 0x9cd2eb, w - 0.8, 1.85, 3.8, 0, CEIL + 1.05, 0.4);
    for (i = -4; i <= 4; i++) K.box('metal', silver, 0.08, 1.9, 0.08, i * ((w - 0.8) / 8), CEIL + 1.05, -1.5);
    [-1, 1].forEach(function (sd) {
      K.cyl('metal', raceRed, 0.11, 0.14, 3.3, 14, sd * (w / 2 - 0.2), F + 1.62, -2.55, 0.16, 0, 0);
      K.box('glass', 0xbfe4f5, 0.05, 3.05, 3.6, sd * (w / 2 - 0.12), F + 1.55, -0.7);
    });
    K.geo('metal', silver, new T.ExtrudeGeometry(roundRect(T, w + 2.4, 6.8, 0.6), { depth: 0.22, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }), 0, CEIL + 0.25, -0.5, PI / 2, 0, 0);
    // Upper aerodynamic spoiler wing over VIP lounge
    var wing = K.T;
    K.box('gloss', raceRed, w + 1.6, 0.16, 2.4, 0, CEIL + 2.25, 0.5, -0.14, 0, 0);
    [-w * 0.42, w * 0.42].forEach(function (wx) { K.box('metal', carbon, 0.14, 0.65, 2.6, wx, CEIL + 2.15, 0.5); });
    // Starting-grid gantry lights at right
    K.cyl('metal', carbon, 0.1, 0.12, 4.8, 12, w / 2 + 1.4, 2.4, -2.8);
    K.box('satin', dark, 1.8, 0.52, 0.22, w / 2 + 0.6, 4.55, -2.8);
    for (i = -2; i <= 2; i++) K.sph('glow', raceRed, 0.11, w / 2 + 0.6 + i * 0.32, 4.55, -2.93);
    return { y: CEIL + 0.14, z: -3.95, ink: '#ffffff', plate: dark, w: 3.4 };
  };

  /* 11. Marina Club — Royal Yacht Club & Boathouse Pavilion:
     Nautical navy-and-white timber boathouse, teak boardwalk deck, signal mast with nautical flags, lifebuoys & lighthouse turret! */
  H.marina = function (K, w, span) {
    var T = K.T, navy = 0x183862, white = 0xf8f9fb, teak = 0xc6945e, brass = 0xd6b054, red = 0xd93832, i, up = 3.55;
    base(K, w + 1.4, 0xc8c2b4, teak);
    for (i = -6; i <= 6; i++) K.box('satin', 0xb07e4a, 0.025, 0.04, 6.0, i * (w / 12), F + 0.02, -0.3);
    K.box('matte', white, w, 3.08, 0.24, 0, F + 1.54, 2.48);
    [-1, 1].forEach(function (sd) {
      K.box('matte', navy, 0.26, 3.08, 4.8, sd * (w / 2 - 0.13), F + 1.54, 0.1);
      // Brass porthole windows along side walls!
      [-1.1, 0.6].forEach(function (pz) {
        K.cyl('glow', 0xffeab8, 0.42, 0.42, 0.3, 20, sd * (w / 2 - 0.13), F + 1.75, pz, 0, 0, PI / 2);
        K.geo('metal', brass, new T.TorusGeometry(0.45, 0.06, 8, 20), sd * (w / 2 + 0.02), F + 1.75, pz, 0, PI / 2, 0);
      });
      K.cyl('satin', white, 0.12, 0.14, 3.08, 14, sd * (w / 2 - 0.22), F + 1.54, -2.45);
      // Mooring bollards & orange-white lifebuoys at front corners
      K.cyl('metal', 0x262a30, 0.14, 0.18, 0.52, 12, sd * (w / 2 + 0.55), 0.42, -3.55);
      K.geo('gloss', red, new T.TorusGeometry(0.34, 0.09, 8, 20), sd * (w / 2 - 0.22), F + 1.85, -2.62);
    });
    // Upper Quarterdeck Bridge + Nautical Barrel-Gable Roof + Tall Signal Mast with Pennants!
    K.box('satin', white, w + 0.6, 0.2, 5.8, 0, CEIL + 0.1, -0.1);
    railing(K, -w / 2 - 0.2, w / 2 + 0.2, up, -2.95, 0.78, white, 'satin', 0.26);
    K.box('matte', navy, w * 0.68, 2.05, 3.4, 0, up + 1.02, 0.4);
    K.push(0, up, -1.3, 0);
    [-1.6, 0, 1.6].forEach(function (px) {
      K.cyl('glow', 0xffeec4, 0.44, 0.44, 0.08, 22, px, 1.08, -0.04, PI / 2);
      K.geo('metal', brass, new T.TorusGeometry(0.46, 0.06, 8, 22), px, 1.08, -0.06);
    });
    K.pop();
    gable(K, up + 2.05, w * 0.72, 3.6, 1.45, { wall: white, tile: navy, tile2: 0x22487a, trim: white, ov: 0.35, ox: 0.35 });
    // Tall nautical signal mast + yardarm + colorful signal flags
    K.cyl('satin', white, 0.04, 0.08, 4.2, 10, w * 0.38, up + 2.1, -0.8);
    K.cyl('satin', white, 0.03, 0.03, 2.2, 8, w * 0.38, up + 3.4, -0.8, 0, 0, PI / 2);
    [red, 0xf4c21b, navy].forEach(function (fc, fi) {
      K.box('matte', fc, 0.55, 0.34, 0.02, w * 0.38 + 0.35, up + 3.9 - fi * 0.48, -0.8);
    });
    awning(K, 0, CEIL - 0.02, w + 0.5, 1.45, 0.52, navy, white, -2.55);
    K.box('satin', teak, span + 1.1, 0.58, 1.42, 0, 0.64, -1.12);
    return { y: up + 0.42, z: -3.05, ink: '#ffffff', plate: navy, w: 3.2 };
  };

  /* 12. Leica Imaging Gallery — Bauhaus Matte-Black & Silver Rangefinder Camera Pavilion with Giant Glass Lens Oculus! */
  H.leica = function (K, w, span) {
    var T = K.T, black = 0x1e2024, alu = 0xd6dbe2, redDot = 0xd62428, warm = 0xf5f2ea, i, up = 3.55;
    base(K, w + 1.0, 0xc8ccd0, 0xe4e6ea);
    K.box('matte', warm, w, 3.08, 0.24, 0, F + 1.54, 2.48);
    // Framed black-and-white silver-gelatin photography exhibition prints on gallery wall
    for (i = -3; i <= 3; i++) {
      K.box('satin', black, 0.88, 1.12, 0.05, i * 1.05, F + 1.75, 2.33);
      K.box('matte', 0xfaf9f6, 0.76, 1.0, 0.055, i * 1.05, F + 1.75, 2.325);
      K.box('satin', i % 2 ? 0x464a52 : 0x767b84, 0.54, 0.72, 0.06, i * 1.05, F + 1.78, 2.32);
    }
    [-1, 1].forEach(function (sd) {
      K.box('satin', black, 0.28, 3.08, 5.2, sd * (w / 2 - 0.14), F + 1.54, 0);
      K.cyl('metal', alu, 0.09, 0.09, 3.08, 14, sd * (w / 2 - 0.22), F + 1.54, -2.45);
    });
    // Brushed silver top-plate upper storey + Giant Optical Camera-Lens Oculus Window & Red Dot!
    K.box('metal', alu, w + 0.4, 2.25, 5.0, 0, up + 1.12, 0.1);
    K.cyl('satin', black, 1.15, 1.22, 0.55, 36, 0, up + 1.12, -2.55, PI / 2);
    K.geo('metal', alu, new T.TorusGeometry(1.12, 0.08, 8, 36), 0, up + 1.12, -2.82);
    K.cyl('glass', 0x3878c8, 0.98, 0.98, 0.08, 32, 0, up + 1.12, -2.8, PI / 2);
    // Iconic red dot & shutter-dial cylinders on the roof!
    K.cyl('gloss', redDot, 0.28, 0.28, 0.12, 24, -w * 0.32, up + 1.48, -2.45, PI / 2);
    K.cyl('metal', alu, 0.62, 0.62, 0.36, 24, w * 0.32, up + 2.42, -1.2);
    K.cyl('metal', alu, 0.38, 0.38, 0.28, 20, w * 0.14, up + 2.38, -1.2);
    K.box('satin', black, span + 1.0, 0.62, 1.4, 0, 0.65, -1.12);
    return { y: CEIL + 0.05, z: -2.62, ink: '#ffffff', plate: black, w: 2.9 };
  };

  /* 13. Steinway Concert Hall — Ebony & Warm Spruce Acoustic Shell, Golden Pipe-Organ Backdrop & Piano-Key Promenade! */
  H.steinway = function (K, w, span) {
    var T = K.T, ebony = 0x181a1f, spruce = 0xd6a464, brass = 0xdcb454, velvet = 0x7e1922, ivory = 0xf8f6f0, i;
    base(K, w + 1.2, 0xc8c2b6, ebony);
    // Iconic Piano-Keyboard Forecourt Steps!
    for (i = -7; i <= 7; i++) {
      K.box('gloss', ivory, 0.44, 0.05, 1.15, i * 0.47, F + 0.025, -3.15);
      if (i < 7 && (i + 7) % 7 !== 2 && (i + 7) % 7 !== 6) K.box('gloss', ebony, 0.26, 0.09, 0.72, i * 0.47 + 0.235, F + 0.05, -2.92);
    }
    K.box('satin', ebony, w, 3.2, 0.28, 0, F + 1.6, 2.48);
    // Curved Acoustic Spruce Shell + Golden Concert Organ Pipes on rear stage wall!
    K.box('satin', spruce, w - 0.8, 3.05, 0.12, 0, F + 1.55, 2.28);
    for (i = -8; i <= 8; i++) {
      var ph = 2.45 - Math.abs(i) * 0.11;
      K.cyl('metal', brass, 0.085, 0.085, ph, 12, i * 0.36, F + 0.45 + ph / 2, 2.14);
    }
    [-1, 1].forEach(function (sd) {
      K.box('satin', ebony, 0.28, 3.2, 4.8, sd * (w / 2 - 0.14), F + 1.6, 0.1);
      K.box('matte', velvet, 0.65, 2.95, 0.18, sd * (w / 2 - 0.48), F + 1.52, -2.35);
      K.cyl('metal', brass, 0.09, 0.11, 3.2, 14, sd * (w / 2 - 0.2), F + 1.6, -2.45);
    });
    // Sweeping Curved Grand-Piano Lid Roof propped open over a Warm Clerestory!
    var c = w + 1.6, rise = 2.15, R = (c * c / 4 + rise * rise) / (2 * rise), a0 = Math.asin(c / 2 / R), cy = CEIL + 0.25 + rise - R;
    var arcS = new T.Shape(); arcS.absarc(0, 0, R + 0.22, PI / 2 - a0, PI / 2 + a0, false); arcS.absarc(0, 0, R, PI / 2 + a0, PI / 2 - a0, true); arcS.closePath();
    K.geo('gloss', ebony, new T.ExtrudeGeometry(arcS, { depth: 6.2, bevelEnabled: false, curveSegments: 28 }), 0, cy, -3.2);
    K.geo('metal', brass, new T.ExtrudeGeometry(arcS, { depth: 0.14, bevelEnabled: false, curveSegments: 28 }), 0, cy, -3.32);
    return { y: CEIL + 0.16, z: -2.72, ink: '#f4d992', plate: ebony, w: 3.1 };
  };

  /* 14. Swiss Horology Pavilion (Rolex) — Emerald Guilloché Salon, Fluted Gold Bezel Cupola & Working-Style Clock Tower! */
  H.rolex = function (K, w, span) {
    var T = K.T, emerald = 0x145236, cream = 0xf6f2e8, gold = 0xdcb454, trav = 0xe4dccb, i, up = 3.55;
    base(K, w + 1.0, 0xc8c0b0, trav);
    K.box('matte', emerald, w, 3.08, 0.26, 0, F + 1.54, 2.48);
    [-1, 1].forEach(function (sd) {
      K.box('matte', trav, 0.3, 3.08, 5.2, sd * (w / 2 - 0.15), F + 1.54, 0);
      column(K, sd * (w / 2 - 0.28), -2.45, F, 3.08, 0.14, trav, 'satin', gold);
      column(K, sd * (w * 0.22), -2.45, F, 3.08, 0.12, trav, 'satin', gold);
    });
    // Classical Entablature + Geneva Clock Tower with Fluted Gold Bezel & Roman Dial!
    K.box('satin', trav, w + 0.6, 0.32, 5.6, 0, CEIL + 0.16, 0);
    K.box('metal', gold, w + 0.64, 0.06, 5.64, 0, CEIL + 0.34, 0);
    gable(K, up + 0.1, w, 5.2, 1.85, { wall: trav, tile: emerald, tile2: 0x1b6644, trim: gold, ov: 0.4, ox: 0.4 });
    // Central Horological Clock Turret
    K.box('matte', trav, 2.35, 2.25, 2.1, 0, up + 1.45, -0.8);
    K.cyl('satin', cream, 0.78, 0.78, 0.14, 32, 0, up + 1.65, -1.88, PI / 2);
    K.geo('metal', gold, new T.TorusGeometry(0.82, 0.09, 10, 36), 0, up + 1.65, -1.94);
    for (i = 0; i < 12; i++) K.box('metal', emerald, 0.04, 0.14, 0.03, Math.sin(i * PI / 6) * 0.62, up + 1.65 + Math.cos(i * PI / 6) * 0.62, -1.96, 0, 0, -i * PI / 6);
    K.box('metal', gold, 0.05, 0.44, 0.03, -0.14, up + 1.78, -1.97, 0, 0, 0.65);
    K.box('metal', gold, 0.04, 0.58, 0.03, 0.18, up + 1.82, -1.97, 0, 0, -0.82);
    K.geo('matte', emerald, new T.ConeGeometry(1.65, 1.35, 4), 0, up + 3.25, -0.8, 0, PI / 4, 0);
    K.box('satin', emerald, span + 1.0, 0.64, 1.4, 0, 0.66, -1.12);
    K.box('metal', gold, span + 1.12, 0.06, 1.5, 0, 1.0, -1.12);
    return { y: CEIL + 0.16, z: -2.86, ink: '#145236', plate: cream, w: 3.0 };
  };

  /* 15. Dyson Wind-Tunnel Lab — Brushed Titanium & Violet Cyclone Cones, Air-Multiplier Archway & Glass Test Lab! */
  H.dyson = function (K, w, span) {
    var T = K.T, ti = 0x464b54, silver = 0xcfd4dc, violet = 0x7b3fa0, magenta = 0xd63478, i;
    base(K, w + 1.0, 0xc4c8d0, 0xe2e5ea);
    K.box('satin', ti, w, 3.12, 0.26, 0, F + 1.56, 2.48);
    // Row of 7 Multi-Cyclone Cones along rear engineering wall!
    for (i = -3; i <= 3; i++) {
      K.cyl('gloss', i % 2 ? violet : magenta, 0.34, 0.14, 1.45, 18, i * 0.88, F + 2.05, 2.12);
      K.cyl('metal', silver, 0.22, 0.22, 0.45, 16, i * 0.88, F + 2.92, 2.12);
    }
    [-1, 1].forEach(function (sd) {
      K.box('glass', 0xcfe9f5, 0.05, 3.05, 4.8, sd * (w / 2 - 0.12), F + 1.54, 0);
      for (i = -2; i <= 2; i++) K.cyl('metal', ti, 0.055, 0.055, 3.12, 10, sd * (w / 2 - 0.14), F + 1.56, i * 1.15);
    });
    // Giant Bladeless Air-Multiplier Ring Portal framing the pavilion front + Aerodynamic Ribbed Roof!
    K.geo('gloss', violet, new T.TorusGeometry(2.15, 0.22, 12, 40, PI), 0, F + 1.45, -2.75);
    K.geo('metal', silver, new T.TorusGeometry(1.94, 0.05, 8, 40, PI), 0, F + 1.45, -2.88);
    for (i = 0; i < 5; i++) {
      K.box('metal', i % 2 ? silver : ti, w + 1.2, 0.24, 1.15, 0, CEIL + 0.2 + (2 - Math.abs(i - 2)) * 0.18, -2.2 + i * 1.18);
    }
    // Rooftop glazed Wind-Tunnel Cyclone Observation Tower!
    K.box('glass', 0xcfe9f5, w * 0.56, 1.55, 2.8, 0, CEIL + 1.22, 0.35);
    K.box('metal', ti, w * 0.62, 0.18, 3.1, 0, CEIL + 2.08, 0.35);
    [-1.1, 0, 1.1].forEach(function (cx2, ci) {
      K.cyl('gloss', ci === 1 ? magenta : violet, 0.32, 0.16, 1.35, 18, cx2, CEIL + 1.22, 0.35);
    });
    K.box('satin', silver, span + 1.0, 0.62, 1.4, 0, 0.65, -1.12);
    return { y: CEIL + 0.32, z: -2.85, ink: '#ffffff', plate: violet, w: 2.9 };
  };

  /* 16. Sony Audio-Visual Studio — Tokyo Acoustic Soundstage, Glowing EQ Spectrum Wall & Brushed Aluminum Deck! */
  H.sony = function (K, w, span) {
    var T = K.T, dark = 0x1c2028, cobalt = 0x1f4fa8, amber = 0xf29c2b, silver = 0xd4d9e0, i, j;
    base(K, w + 1.0, 0xc4c8d0, 0x262b34);
    K.box('satin', dark, w, 3.15, 0.28, 0, F + 1.57, 2.48);
    // Glowing 11-Band Audio Equalizer Spectrum Bars on studio back wall!
    for (i = -5; i <= 5; i++) {
      var bars = 3 + ((Math.abs(i * 3) + 2) % 5);
      for (j = 0; j < bars; j++) {
        K.box('glow', j > 4 ? amber : (j > 2 ? 0x38bdf8 : cobalt), 0.48, 0.22, 0.06, i * 0.62, F + 0.75 + j * 0.32, 2.28);
      }
    }
    // Giant Studio Monitor Woofer Cones flanking the pavilion!
    [-1, 1].forEach(function (sd) {
      K.box('satin', dark, 1.35, 3.15, 4.8, sd * (w / 2 - 0.45), F + 1.57, 0);
      [1.25, 2.45].forEach(function (wy, wi) {
        var r0 = wi ? 0.34 : 0.48;
        K.geo('metal', silver, new T.TorusGeometry(r0, 0.045, 8, 24), sd * (w / 2 - 0.45), F + wy, -2.42);
        K.cyl('satin', 0x2c323d, r0 * 0.35, r0 * 0.92, 0.14, 24, sd * (w / 2 - 0.45), F + wy, -2.44, PI / 2);
      });
    });
    K.box('metal', silver, w + 1.2, 0.28, 5.9, 0, CEIL + 0.18, -0.1);
    K.box('satin', cobalt, w - 0.6, 1.45, 3.8, 0, CEIL + 1.02, 0.3);
    K.box('satin', silver, span + 1.0, 0.62, 1.4, 0, 0.65, -1.12);
    return { y: CEIL + 0.18, z: -3.08, ink: '#ffffff', plate: cobalt, w: 2.9 };
  };

  /* 17. MUJI Craft House — Warm Japanese Cedar Engawa Pavilion, Mujirushi Terracotta Header & Linen Louvers! */
  H.muji = function (K, w, span) {
    var cedar = 0xc89b68, lightOak = 0xdfbe92, linen = 0xf5f1e6, mujiRed = 0x8a2828, slate = 0x4a4e54, i;
    base(K, w + 1.2, 0xd4cec0, lightOak);
    K.box('matte', linen, w, 3.06, 0.24, 0, F + 1.53, 2.48);
    // Open modular oak shelving grid across the back wall
    for (i = -3; i <= 3; i++) K.box('satin', cedar, 0.06, 2.75, 0.36, i * 0.98, F + 1.45, 2.18);
    [0.85, 1.65, 2.45].forEach(function (sy) { K.box('satin', cedar, 6.1, 0.05, 0.36, 0, sy, 2.18); });
    // Vertical hinoki timber sun-louvers on both sides
    [-1, 1].forEach(function (sd) {
      for (i = 0; i < 10; i++) K.box('satin', cedar, 0.07, 3.06, 0.18, sd * (w / 2 - 0.15), F + 1.53, -2.25 + i * 0.48);
    });
    gable(K, CEIL + 0.08, w + 0.6, 5.6, 1.95, { wall: linen, tile: slate, tile2: 0x565b62, trim: cedar, ov: 0.62, ox: 0.55 });
    K.box('satin', lightOak, span + 1.1, 0.62, 1.42, 0, 0.65, -1.12);
    tree(K, -w / 2 - 1.35, 0, -2.2, 0.95, 0x6ba654, 0x82b868, 0xc97450);
    return { y: CEIL + 0.18, z: -2.85, ink: '#ffffff', plate: mujiRed, w: 2.8 };
  };

  /* 18. Atelier Hermès — Parisian Haussmann Limestone Townhouse, Mansard Zinc Roof, Wrought-Iron Balconies & Orange Awning! */
  H.hermes = function (K, w, span) {
    var stone = 0xebe3d3, stone2 = 0xd8cebc, zinc = 0x3e4652, orange = 0xd96824, iron = 0x22252a, gold = 0xdcb454, i, up = 3.6;
    base(K, w + 1.0, 0xcfc6b6, stone);
    K.box('matte', stone, w, 3.12, 0.26, 0, F + 1.56, 2.48);
    [-1, 1].forEach(function (sd) {
      K.box('matte', stone, 0.32, 3.12, 5.2, sd * (w / 2 - 0.16), F + 1.56, 0);
      K.box('matte', stone2, 0.62, 3.12, 0.62, sd * (w / 2 - 0.31), F + 1.56, -2.3);
      lamp(K, sd * (w / 2 - 0.31), F + 2.35, -2.62, iron);
    });
    // Haussmann Second Storey with French Windows, Wrought-Iron Juliet Balconies & Mansard Slate Roof!
    K.box('satin', stone2, w + 0.4, 0.24, 5.5, 0, CEIL + 0.12, 0);
    K.box('matte', stone, w, 2.45, 5.0, 0, up + 1.22, 0.1);
    K.face('front', w, 5.0, up, function () {
      [-2.4, 0, 2.4].forEach(function (wx) {
        win(K, wx, 1.18, 1.18, 1.65, { arch: true, frame: 0xfdfcf8, t: 0.08, cols: 2, rows: 3, lit: true });
        railing(K, wx - 0.72, wx + 0.72, 0.18, -0.22, 0.62, iron, 'metal', 0.14);
      });
    });
    pagoda(K, up + 2.45, w + 0.5, 5.4, 1.75, { top: 0.72, n: 5, tile: zinc, tile2: 0x4a5360, curve: 1.05, tip: gold });
    awning(K, 0, CEIL - 0.04, w - 0.8, 1.35, 0.52, orange, orange, -2.55);
    K.box('satin', orange, span + 1.0, 0.62, 1.4, 0, 0.65, -1.12);
    K.box('satin', stone, span + 1.12, 0.07, 1.5, 0, 0.99, -1.12);
    return { y: CEIL + 0.14, z: -2.78, ink: '#ffffff', plate: orange, w: 3.0 };
  };

  /* 19. Alpine Basecamp — Steep Cedar A-Frame Mountain Lodge, River-Stone Chimney, Pine Deck & Glowing Campfire! */
  H.camp = function (K, w, span) {
    var T = K.T, pine = 0xb87e48, darkPine = 0x6e4726, forest = 0x28583c, stone = 0x8e887e, ember = 0xff6e24, i;
    base(K, w + 1.4, stone, pine);
    // Soaring Steep A-Frame Timber Roof reaching all the way to the deck!
    gable(K, F, w + 0.4, 6.8, 6.2, { wall: pine, tile: forest, tile2: 0x326b4a, trim: darkPine, ov: 0.45, ox: 0.55 });
    // Recessed glazed A-frame gable wall at back + River-stone chimney on right
    chimney(K, w * 0.36, F + 2.2, 1.2, 3.8, stone, 0x5c5850);
    K.box('satin', pine, span + 1.0, 0.62, 1.4, 0, 0.65, -1.12);
    // Outdoor stone campfire ring + split-log benches on left forecourt!
    K.push(-w / 2 - 1.55, 0, -2.85, 0);
    for (i = 0; i < 10; i++) K.sph('matte', stone, 0.18, Math.cos(i * PI / 5) * 0.62, 0.14, Math.sin(i * PI / 5) * 0.62);
    K.geo('glow', ember, new T.ConeGeometry(0.32, 0.58, 8), 0, 0.36, 0);
    K.cyl('satin', darkPine, 0.16, 0.16, 1.45, 10, 0, 0.18, -1.25, 0, 0, PI / 2);
    K.pop();
    tree(K, w / 2 + 1.65, 0, -2.2, 1.2, 0x2f6b44, 0x3f8256);
    return { y: F + 3.65, z: -2.25, ink: '#ffffff', plate: forest, w: 3.0 };
  };

  /* 20. Starlight Observatory (NASA / Science) — White Rotunda, Slit Astronomical Dome, Radio Dish & Solar Array! */
  H.nasa = function (K, w, span) {
    var T = K.T, white = 0xf5f7fa, spaceBlue = 0x1d3b72, silver = 0xcfd5de, goldFoil = 0xdca832, i;
    base(K, w + 1.2, 0xc4cad2, white);
    // Cylindrical Observatory Rotunda + Open Front Colonnade
    K.cyl('matte', white, w * 0.48, w * 0.5, 3.2, 36, 0, F + 1.6, 0.55);
    [-1, 1].forEach(function (sd) {
      column(K, sd * (w * 0.42), -2.35, F, 3.15, 0.13, silver, 'metal', spaceBlue);
    });
    K.box('satin', spaceBlue, w + 0.4, 0.26, 5.4, 0, CEIL + 0.14, -0.1);
    // Giant Hemispherical Silver Observatory Dome with Open Viewing Slit & Brass Refractor Tube!
    K.geo('metal', silver, new T.SphereGeometry(2.85, 32, 20, 0, PI * 2, 0, PI * 0.5), 0, CEIL + 0.25, 0.35);
    K.box('satin', 0x141a28, 0.72, 2.45, 2.95, 0, CEIL + 1.65, -0.35, 0.35, 0, 0);
    K.cyl('metal', goldFoil, 0.18, 0.22, 2.1, 16, 0, CEIL + 2.15, -1.25, 0.95, 0, 0);
    // Deep-Space Parabolic Radio Dish Antenna on right forecourt!
    K.push(w / 2 + 1.65, 0, -2.35, -0.45);
    K.cyl('metal', silver, 0.16, 0.24, 1.85, 14, 0, 0.92, 0);
    K.geo('satin', white, new T.SphereGeometry(1.15, 24, 14, 0, PI * 2, 0, 0.95), 0, 2.35, 0.25, -2.2, 0, 0);
    K.pop();
    K.box('satin', spaceBlue, span + 1.0, 0.62, 1.4, 0, 0.65, -1.12);
    return { y: CEIL + 0.14, z: -2.85, ink: '#ffffff', plate: spaceBlue, w: 3.1 };
  };

  root.MaterialHouses = {
    ids: Object.keys(H),
    build: function (T, id, w, span, group) { var K = Kit(T), info = H[id](K, w, span); K.finish(group); return info; }
  };
  if (typeof module !== 'undefined') module.exports = root.MaterialHouses;
})(typeof window !== 'undefined' ? window : globalThis);
