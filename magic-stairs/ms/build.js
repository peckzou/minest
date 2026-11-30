/* Minest · 魔法阶梯塔 — the tower, built: stone walls seven floors high, a gallery and four landings on every floor,
   doors, sixteen marble staircases with red runners (six of them on pivots), some five hundred pictures in gilt frames,
   nine living portraits, wall candles and the light they throw, candles floating in the well, banners, a rose window.
   Parts are merged by surface (colour per vertex), so the whole tower is a few dozen draw calls. */
(function (root) {
  'use strict';
  var PL = root.MagicStairsPlan, PT = root.MagicPortraits, PI = Math.PI, H = PL.H, HALF = PL.HALF, RL = PL.RL, GAL = PL.GAL, LEN = PL.LEN;
  var TOP = (PL.FLOORS - 1) * H + 9;
  var SURF = { matte: { roughness: 0.9 }, satin: { roughness: 0.55 }, gloss: { roughness: 0.25, metalness: 0.1 }, metal: { roughness: 0.35, metalness: 0.85 } };
  function Kit(T) {
    var B = {}, st = [new T.Matrix4()], e = new T.Euler(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color();
    function M(x, y, z, rx, ry, rz, sx, sy, sz) { e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); p.set(x || 0, y || 0, z || 0); s.set(sx || 1, sy || 1, sz || 1); return new T.Matrix4().compose(p, q, s); }
    var K = {
      geo: function (cls, col, g, x, y, z, rx, ry, rz, sx, sy, sz) {
        if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals();
        g.applyMatrix4(new T.Matrix4().multiplyMatrices(st[st.length - 1], M(x, y, z, rx, ry, rz, sx, sy, sz)));
        var b = B[cls] || (B[cls] = { p: [], n: [], c: [] }), P = g.attributes.position.array, N = g.attributes.normal.array, i;
        c.set(col); c.convertSRGBToLinear();
        for (i = 0; i < P.length; i++) { b.p.push(P[i]); b.n.push(N[i]); } for (i = 0; i < P.length / 3; i++) b.c.push(c.r, c.g, c.b);
      },
      box: function (cls, col, w, h, d, x, y, z, rx, ry, rz) { K.geo(cls, col, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); },
      cyl: function (cls, col, rt, rb, h, seg, x, y, z, rx, ry, rz) { K.geo(cls, col, new T.CylinderGeometry(rt, rb, h, seg || 10), x, y, z, rx, ry, rz); },
      sph: function (cls, col, r, x, y, z, sx, sy, sz) { K.geo(cls, col, new T.SphereGeometry(r, 10, 8), x, y, z, 0, 0, 0, sx, sy, sz); },
      push: function (x, y, z, ry) { st.push(new T.Matrix4().multiplyMatrices(st[st.length - 1], M(x, y, z, 0, ry, 0))); }, pop: function () { st.pop(); },
      top: function () { return st[st.length - 1]; },
      finish: function (group) {
        Object.keys(B).forEach(function (cls) {
          var b = B[cls], g = new T.BufferGeometry(), m;
          g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
          if (cls === 'glow') m = new T.MeshBasicMaterial({ vertexColors: true, fog: false }); else { m = new T.MeshStandardMaterial(SURF[cls]); m.vertexColors = true; }
          var o = new T.Mesh(g, m); o.name = 'ms-' + cls; group.add(o);
        });
        B = {};
      }
    };
    return K;
  }
  /* a wall to work on: x runs along it (left to right as you face it), y up, z out of the wall into the well */
  var WALL_RY = [0, -PI / 2, PI, PI / 2];
  function onWall(K, i, fn) { var w = PL.WALLS[i]; K.push(w.x, 0, w.z, WALL_RY[i]); fn(); K.pop(); }
  function wallToWorld(T, i, u, y, d) { var w = PL.WALLS[i], ry = WALL_RY[i]; return new T.Vector3(w.x + Math.cos(ry) * u + Math.sin(ry) * d, y, w.z - Math.sin(ry) * u + Math.cos(ry) * d); }

  function canvasTex(T, w, h, draw, rep) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); var t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
  function stoneTex(T, rep) {
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(11), y, x, row = 0; c.fillStyle = '#5c5146'; c.fillRect(0, 0, 512, 512);
      for (y = 0; y < 512; y += 64, row++) for (x = (row % 2) * -64; x < 512; x += 128) { var v = 0.82 + r() * 0.3, w = 128; c.fillStyle = 'rgb(' + Math.round(150 * v) + ',' + Math.round(134 * v) + ',' + Math.round(116 * v) + ')'; c.fillRect(x + 2, y + 2, w - 4, 60); var g = c.createLinearGradient(0, y, 0, y + 64); g.addColorStop(0, 'rgba(255,240,215,.10)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); c.fillStyle = g; c.fillRect(x + 2, y + 2, w - 4, 60); }
      for (var i = 0; i < 2600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.06)' : 'rgba(255,240,220,.05)'; c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 2); }
    }, rep);
  }
  function floorTex(T) {
    return canvasTex(T, 512, 512, function (c) {
      var r = PL.rng(5), i, j; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) { var dark = (i + j) % 2; c.fillStyle = dark ? '#3c332c' : '#cdbfa6'; c.fillRect(i * 128, j * 128, 128, 128); c.strokeStyle = dark ? 'rgba(255,240,220,.07)' : 'rgba(90,60,30,.12)'; c.lineWidth = 1.2; for (var k = 0; k < 5; k++) { c.beginPath(); var x = i * 128 + r() * 128, y = j * 128 + r() * 128; c.moveTo(x, y); c.bezierCurveTo(x + r() * 60 - 30, y + r() * 60 - 30, x + r() * 80 - 40, y + r() * 80 - 40, x + r() * 100 - 50, y + r() * 100 - 50); c.stroke(); } c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.strokeRect(i * 128 + 1, j * 128 + 1, 126, 126); }
    }, [HALF * 2 / 4, HALF * 2 / 4]);
  }
  function glowTex(T) { return canvasTex(T, 128, 128, function (c) { var g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(0.25, 'rgba(255,170,80,.55)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }); }
  function roseTex(T) {
    return canvasTex(T, 512, 512, function (c) {
      c.fillStyle = '#0a0806'; c.fillRect(0, 0, 512, 512); c.translate(256, 256); var cols = ['#3a6ad9', '#d94a3a', '#e0b23a', '#3aa56a', '#8a4ad9', '#3ab0c9'], i, ring;
      for (ring = 3; ring >= 1; ring--) for (i = 0; i < ring * 8; i++) { var a = i / (ring * 8) * PI * 2, r0 = ring * 70 - 52, r1 = ring * 70 + 8; c.fillStyle = cols[(i + ring) % 6]; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.quadraticCurveTo(Math.cos(a + 0.2 / ring) * r1 * 1.05, Math.sin(a + 0.2 / ring) * r1 * 1.05, Math.cos(a + PI / (ring * 8)) * r1, Math.sin(a + PI / (ring * 8)) * r1); c.quadraticCurveTo(Math.cos(a + PI / (ring * 4) - 0.2 / ring) * r1 * 1.05, Math.sin(a + PI / (ring * 4) - 0.2 / ring) * r1 * 1.05, Math.cos(a + PI / (ring * 4)) * r0, Math.sin(a + PI / (ring * 4)) * r0); c.fill(); c.strokeStyle = '#0a0806'; c.lineWidth = 5; c.stroke(); }
      c.fillStyle = '#ffe9a6'; c.beginPath(); c.arc(0, 0, 16, 0, PI * 2); c.fill(); c.strokeStyle = '#0a0806'; c.lineWidth = 9; [70 - 52, 78, 148, 218].forEach(function (r) { c.beginPath(); c.arc(0, 0, r, 0, PI * 2); c.stroke(); });
    });
  }
  function bannerTex(T, a, b, emblem) {
    return canvasTex(T, 128, 512, function (c) {
      c.fillStyle = a; c.fillRect(0, 0, 128, 512); c.fillStyle = b; c.fillRect(0, 0, 14, 512); c.fillRect(114, 0, 14, 512); c.fillRect(0, 0, 128, 18);
      c.translate(64, 200); c.fillStyle = b; c.strokeStyle = b; c.lineWidth = 7; c.lineCap = 'round'; var i;
      if (emblem === 'star') { c.beginPath(); for (i = 0; i < 10; i++) { var r = i % 2 ? 16 : 40, an = i * PI / 5 - PI / 2; c.lineTo(Math.cos(an) * r, Math.sin(an) * r); } c.fill(); }
      else if (emblem === 'moon') { c.beginPath(); c.arc(0, 0, 38, 0, PI * 2); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(16, -8, 32, 0, PI * 2); c.fill(); }
      else if (emblem === 'leaf') { c.beginPath(); c.moveTo(0, -42); c.bezierCurveTo(44, -20, 40, 30, 0, 44); c.bezierCurveTo(-40, 30, -44, -20, 0, -42); c.fill(); c.strokeStyle = a; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, 40); c.stroke(); }
      else if (emblem === 'key') { c.beginPath(); c.arc(0, -22, 18, 0, PI * 2); c.stroke(); c.beginPath(); c.moveTo(0, -4); c.lineTo(0, 44); c.moveTo(0, 28); c.lineTo(16, 28); c.moveTo(0, 42); c.lineTo(12, 42); c.stroke(); }
      else { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 92px Georgia, "Times New Roman", serif'; c.fillText(emblem, 0, 6); c.lineWidth = 4; c.strokeRect(-42, -52, 84, 112); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0000'; c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(0, 512); c.lineTo(64, 462); c.lineTo(128, 512); c.fill();
    });
  }

  /* which sides of a landing have a staircase at some time (so the rail is left open there) */
  function ports() {
    var out = {};
    PL.STAIRS.forEach(function (s) {
      function add(k, wall, ang) { (out[k + ':' + wall] = out[k + ':' + wall] || []).push(ang); }
      if (s.turns) { (out[s.k + ':' + s.from] = out[s.k + ':' + s.from] || []).pivot = true; add(s.k + 1, s.a, PL.toward(s.a, s.from)); add(s.k + 1, s.b, PL.toward(s.b, s.from)); }
      else { add(s.k, s.from, PL.toward(s.from, s.a)); add(s.k + 1, s.a, PL.toward(s.a, s.from)); }
    });
    return out;
  }
  function baluster(K, x, y, z, h, col) {
    var T2 = window.THREE;
    K.box('matte', col, 0.11, 0.08, 0.11, x, y + 0.04, z);
    K.cyl('satin', col, 0.042, 0.058, h * 0.42, 8, x, y + h * 0.24, z);
    K.geo('satin', col, new T2.TorusGeometry(0.085, 0.022, 6, 12), x, y + h * 0.5, z);
    K.cyl('satin', col, 0.055, 0.04, h * 0.42, 8, x, y + h * 0.76, z);
    K.box('matte', col, 0.11, 0.08, 0.11, x, y + h - 0.04, z);
  }
  function knightArmor(K, T, x, y, z, ry) {
    var steel = 0x8f97a2, darkSteel = 0x4e545e, gold = 0xc8a24b, stone = 0x7d7160;
    K.push(x, y, z, ry);
    K.box('matte', stone, 0.86, 0.48, 0.86, 0, 0.24, 0);
    K.box('satin', 0x9c907c, 0.74, 0.1, 0.74, 0, 0.52, 0);
    [-0.17, 0.17].forEach(function (lx) {
      K.box('metal', darkSteel, 0.16, 0.1, 0.34, lx, 0.62, 0.06);
      K.cyl('metal', steel, 0.085, 0.07, 0.58, 10, lx, 0.94, 0);
      K.sph('metal', gold, 0.095, lx, 1.25, 0.03);
      K.cyl('metal', steel, 0.1, 0.085, 0.48, 10, lx, 1.52, 0);
    });
    K.cyl('metal', darkSteel, 0.24, 0.3, 0.28, 12, 0, 1.84, 0);
    K.cyl('metal', steel, 0.28, 0.22, 0.56, 12, 0, 2.22, 0);
    K.box('metal', gold, 0.06, 0.46, 0.04, 0, 2.22, 0.26);
    [-0.34, 0.34].forEach(function (sx) {
      K.sph('metal', steel, 0.17, sx, 2.42, 0, 1.1, 0.9, 1.1);
      K.cyl('metal', darkSteel, 0.07, 0.065, 0.54, 8, sx * 0.92, 2.04, 0.12, -0.38, 0, sx > 0 ? -0.28 : 0.28);
    });
    K.cyl('metal', steel, 0.14, 0.15, 0.28, 12, 0, 2.68, 0);
    K.sph('metal', steel, 0.16, 0, 2.82, 0);
    K.box('metal', darkSteel, 0.22, 0.12, 0.18, 0, 2.72, 0.1, 0.15, 0, 0);
    K.box('matte', 0x8a1e24, 0.06, 0.18, 0.28, 0, 2.98, -0.04);
    K.cyl('metal', steel, 0.018, 0.035, 1.48, 6, 0, 1.32, 0.30);
    K.box('metal', gold, 0.44, 0.05, 0.06, 0, 2.06, 0.30);
    K.cyl('satin', 0x4a2c18, 0.026, 0.026, 0.26, 8, 0, 2.21, 0.30);
    K.sph('metal', gold, 0.055, 0, 2.36, 0.30);
    K.pop();
  }
  var STONE = 0x9c907c, STONE2 = 0x7d7160, MARBLE = 0xb6ab95, RAILC = 0x8a7e6a, WORN = 0xa39884, GOLD = 0xb8944a;

  function staircase(T, s) {
    var K = Kit(T), g = new T.Group(), n = 24, run = LEN / n, rise = H / n, i, slope = Math.atan2(H, LEN), L = Math.hypot(H, LEN);
    for (i = 0; i < n; i++) {
      var x = RL + (i + 0.5) * run, top = (i + 1) * rise;
      K.box('satin', MARBLE, run + 0.03, rise + 0.3, 2.3, x, top - (rise + 0.3) / 2, 0);
      K.box('satin', WORN, run * 0.7, 0.012, 1.2, x + run * 0.1, top + 0.006, 0); K.box('satin', 0xc6bca6, 0.07, 0.05, 2.34, x - run / 2 + 0.02, top - 0.02, 0);
      [-1, 1].forEach(function (sd) { baluster(K, x, top, sd * 1.06, 0.92, MARBLE); });
    }
    K.box('satin', STONE2, L + 0.25, 0.38, 2.28, RL + LEN / 2 + 0.1, H / 2 - 0.38, 0, 0, 0, slope);
    K.box('matte', 0x675c4d, L + 0.2, 0.18, 1.72, RL + LEN / 2 + 0.1, H / 2 - 0.62, 0, 0, 0, slope);
    [-1, 1].forEach(function (sd) {
      K.box('satin', RAILC, L + 0.1, 0.14, 0.24, RL + LEN / 2 + run / 2, H / 2 + rise / 2 + 0.96, sd * 1.06, 0, 0, slope); K.box('satin', STONE2, L, 0.16, 0.14, RL + LEN / 2, H / 2 - 0.06, sd * 1.1, 0, 0, slope);
      [[RL + 0.12, rise], [RL + LEN - 0.12, H]].forEach(function (e) {
        K.box('satin', MARBLE, 0.32, 1.34, 0.32, e[0], e[1] + 0.67, sd * 1.06);
        K.box('satin', STONE2, 0.40, 0.10, 0.40, e[0], e[1] + 1.35, sd * 1.06);
        K.cyl('metal', 0x2a2420, 0.18, 0.11, 0.22, 8, e[0], e[1] + 1.48, sd * 1.06);
        K.sph('glow', 0xffd284, 0.14, e[0], e[1] + 1.54, sd * 1.06);
      });
    });
    for (i = 0; i < 6; i++) {
      var ux = RL + LEN * (i + 0.5) / 6, uy = H * (i + 0.5) / 6;
      K.box('satin', STONE2, 0.32, 0.56, 2.08, ux, uy - 0.78, 0, 0, 0, slope);
      K.cyl('matte', 0x675c4d, 0.16, 0.16, 2.12, 8, ux, uy - 1.02, 0, PI / 2, 0, 0);
    }
    if (s.turns) {
      K.cyl('metal', GOLD, RL - 0.08, RL - 0.08, 0.04, 40, 0, 0.015, 0);
      K.cyl('satin', MARBLE, RL - 0.3, RL - 0.3, 0.045, 40, 0, 0.018, 0);
      K.cyl('metal', 0x3b352e, 1.35, 1.55, 0.48, 20, 0, -0.58, 0);
      for (i = 0; i < 16; i++) {
        var ga = i * PI / 8;
        K.box('metal', GOLD, 0.18, 0.16, 0.28, Math.cos(ga) * 1.52, -0.52, Math.sin(ga) * 1.52, 0, -ga, 0);
      }
      for (i = 0; i < 8; i++) K.box('metal', GOLD, RL - 0.5, 0.04, 0.06, (RL - 0.5) / 2 + 0.3, 0.024, 0, 0, i * PI / 4, 0);
    }
    K.finish(g);
    var P = PL.WALLS[s.from]; g.position.set(P.x, s.k * H, P.z); g.userData.stair = s;
    return g;
  }

  function build(T, scene, cast) {
    var K = Kit(T), tower = new T.Group(), r = PL.rng(20261130), i, k, out = { stairs: [], living: [], candles: null, flames: null, banners: [], stars: null };
    scene.add(tower);
    /* walls, floor, ceiling */
    var stone = stoneTex(T, [HALF * 2 / 4, TOP / 4]);
    for (i = 0; i < 4; i++) { var wm = new T.Mesh(new T.PlaneGeometry(HALF * 2, TOP), new T.MeshStandardMaterial({ map: stone, roughness: 0.95, color: 0xb9a88e })); var wp = PL.WALLS[i]; wm.position.set(wp.x, TOP / 2, wp.z); wm.rotation.y = WALL_RY[i]; tower.add(wm); }
    var fl = new T.Mesh(new T.PlaneGeometry(HALF * 2, HALF * 2), new T.MeshStandardMaterial({ map: floorTex(T), roughness: 0.4, metalness: 0.05 })); fl.rotation.x = -PI / 2; tower.add(fl);
    var ceil = new T.Mesh(new T.PlaneGeometry(HALF * 2, HALF * 2), new T.MeshBasicMaterial({ color: 0x0c0907, fog: false })); ceil.rotation.x = PI / 2; ceil.position.y = TOP; tower.add(ceil);
    var rose = new T.Mesh(new T.CircleGeometry(8.5, 48), new T.MeshBasicMaterial({ map: roseTex(T), fog: false })); rose.rotation.x = PI / 2; rose.position.y = TOP - 0.05; tower.add(rose); out.rose = rose;
    var shaft = new T.Mesh(new T.CylinderGeometry(7.5, 10, TOP - 4, 32, 1, true), new T.MeshBasicMaterial({ color: 0x9fb8ff, transparent: true, opacity: 0.035, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); shaft.position.y = (TOP + 4) / 2; tower.add(shaft);
    for (i = 0; i < 8; i++) K.box('satin', STONE2, 0.5, 0.7, HALF * 2.9, 0, TOP - 0.4, 0, 0, i * PI / 8, 0);
    K.geo('satin', STONE2, new T.TorusGeometry(8.7, 0.35, 8, 48), 0, TOP - 0.3, 0, PI / 2);
    /* corners: a round shaft in each, floor to ceiling */
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { K.cyl('matte', STONE, 0.55, 0.6, TOP, 12, c[0] * (HALF - 0.35), TOP / 2, c[1] * (HALF - 0.35)); for (k = 1; k < PL.FLOORS; k++) K.cyl('matte', STONE2, 0.7, 0.7, 0.3, 12, c[0] * (HALF - 0.35), k * H - 0.15, c[1] * (HALF - 0.35)); });
    /* skirting on the ground floor */
    for (i = 0; i < 4; i++) onWall(K, i, function () { K.box('matte', STONE2, HALF * 2, 0.5, 0.2, 0, 0.25, 0.1); });

    var SPOT = 7.5, BR = PL.BR;
    PL.setBays(cast.filter(function (c) { return c.k > 0; }).map(function (c) { var w = wallToWorld(T, c.wall, c.side * SPOT, 0, 0); return { k: c.k, x: w.x, z: w.z, wall: c.wall, u: c.side * SPOT }; }));
    var PORTS = ports();
    for (k = 1; k < PL.FLOORS; k++) {
      var y = k * H;
      for (i = 0; i < 4; i++) (function (i) {
        var key = PORTS[k + ':' + i] || [], cA = PL.inward(i), W = PL.WALLS[i];
        onWall(K, i, function () {
          K.box('satin', STONE, HALF * 2, 0.34, GAL, 0, y - 0.17, GAL / 2); K.box('matte', STONE2, HALF * 2, 0.16, GAL + 0.12, 0, y - 0.42, GAL / 2 + 0.03);
          for (var u = -12; u <= 12; u += 2.4) K.box('matte', STONE2, 0.3, 0.55, 0.9, u, y - 0.72, 0.45, -0.45, 0, 0);
          K.box('satin', WORN, HALF * 2 - 1.4, 0.012, 0.7, 0, y + 0.008, GAL / 2 - 0.05);
          /* the rail along the gallery, either side of the landing */
          var edge = Math.sqrt(RL * RL - GAL * GAL) + 0.02;
          var segs = [[-HALF + GAL, -edge], [edge, HALF - GAL]], cut = Math.sqrt(BR * BR - GAL * GAL) + 0.02;
          PL.BAYS.forEach(function (b) {
            if (b.k !== k || b.wall !== i) return;
            segs = segs.reduce(function (o, sg) { var a0 = b.u - cut, a1 = b.u + cut; if (a1 <= sg[0] || a0 >= sg[1]) o.push(sg); else { if (a0 > sg[0] + 0.3) o.push([sg[0], a0]); if (a1 < sg[1] - 0.3) o.push([a1, sg[1]]); } return o; }, []);
            K.cyl('satin', STONE, BR, BR, 0.34, 36, b.u, y - 0.17, 0); K.cyl('matte', STONE2, BR + 0.08, BR + 0.08, 0.12, 36, b.u, y - 0.4, 0); K.cyl('matte', STONE2, BR - 0.2, 0.8, 1.2, 20, b.u, y - 1.05, 0); K.cyl('satin', WORN, BR - 0.45, BR - 0.45, 0.012, 28, b.u, y + 0.01, 0);
            var lim = Math.acos(GAL / BR) - 0.05, prev = null;
            for (var a = -lim; a <= lim + 0.001; a += 0.12) { var bx = b.u + Math.sin(a) * (BR - 0.1), bz = Math.cos(a) * (BR - 0.1); baluster(K, bx, y + 0.08, bz, 0.9, MARBLE); if (prev) { K.box('satin', RAILC, 0.38, 0.14, 0.24, (bx + prev[0]) / 2, y + 1.0, (bz + prev[1]) / 2, 0, a - 0.06, 0); K.box('satin', STONE2, 0.36, 0.1, 0.16, (bx + prev[0]) / 2, y + 0.05, (bz + prev[1]) / 2, 0, a - 0.06, 0); } prev = [bx, bz]; }
          });
          segs.forEach(function (seg) {
            var L = seg[1] - seg[0], n = Math.max(1, Math.round(L / 0.32)), j; K.box('satin', RAILC, L, 0.14, 0.24, (seg[0] + seg[1]) / 2, y + 1.0, GAL - 0.08); K.box('satin', STONE2, L, 0.1, 0.16, (seg[0] + seg[1]) / 2, y + 0.05, GAL - 0.08);
            for (j = 0; j <= n; j++) baluster(K, seg[0] + j * L / n, y + 0.08, GAL - 0.08, 0.9, MARBLE);
          });
        });
        /* the landing: a round stone platform on a corbel */
        K.cyl('satin', STONE, RL, RL, 0.34, 40, W.x, y - 0.17, W.z); K.cyl('matte', STONE2, RL + 0.08, RL + 0.08, 0.12, 40, W.x, y - 0.4, W.z); K.cyl('matte', STONE2, RL - 0.2, 1.0, 1.3, 24, W.x, y - 1.1, W.z);
        K.cyl('satin', WORN, RL - 0.5, RL - 0.5, 0.012, 32, W.x, y + 0.008, W.z);
        /* its rail, open where a staircase comes; a landing with a pivot has none */
        if (!key.pivot) {
          var lim = Math.acos(GAL / RL) - 0.04, step = 0.1, prev = null;
          for (var a = -lim; a <= lim + 0.001; a += step) {
            var ang = cA + a, open = key.some(function (pa) { var d = Math.atan2(Math.sin(ang - pa), Math.cos(ang - pa)); return Math.abs(d) < 0.4; });
            if (open) { prev = null; continue; }
            var bx = W.x + Math.cos(ang) * (RL - 0.1), bz = W.z + Math.sin(ang) * (RL - 0.1); baluster(K, bx, y + 0.08, bz, 0.9, MARBLE);
            if (prev) { K.box('satin', RAILC, 0.36, 0.14, 0.24, (bx + prev[0]) / 2, y + 1.0, (bz + prev[1]) / 2, 0, -(ang - step / 2) - PI / 2, 0); K.box('satin', STONE2, 0.34, 0.1, 0.16, (bx + prev[0]) / 2, y + 0.05, (bz + prev[1]) / 2, 0, -(ang - step / 2) - PI / 2, 0); }
            prev = [bx, bz];
          }
        }
      })(i);
    }
    /* doors: a pointed arch behind every landing, and four on the ground floor */
    function lancet(a) { var sh = new T.Shape(); sh.moveTo(-a, 0); sh.absarc(a, 0, 2 * a, PI, PI * 2 / 3, true); sh.absarc(-a, 0, 2 * a, PI / 3, 0, true); sh.lineTo(-a, 0); return sh; }
    for (k = 0; k < PL.FLOORS; k++) for (i = 0; i < 4; i++) onWall(K, i, function () {
      var y = k * H, dw = 2.0, dh = 1.75, j, ring = lancet(dw / 2 + 0.42), hole = new T.Path(lancet(dw / 2).getPoints(14)); ring.holes.push(hole);
      K.box('matte', STONE2, 0.42, dh, 0.36, -dw / 2 - 0.21, y + dh / 2, 0.18); K.box('matte', STONE2, 0.42, dh, 0.36, dw / 2 + 0.21, y + dh / 2, 0.18);
      K.box('matte', STONE, 0.52, 0.14, 0.44, -dw / 2 - 0.21, y + dh, 0.2); K.box('matte', STONE, 0.52, 0.14, 0.44, dw / 2 + 0.21, y + dh, 0.2);
      K.geo('matte', STONE2, new T.ExtrudeGeometry(ring, { depth: 0.36, bevelEnabled: false, curveSegments: 14 }), 0, y + dh, 0);
      K.geo('satin', 0x4a2f1c, new T.ExtrudeGeometry(lancet(dw / 2), { depth: 0.1, bevelEnabled: false, curveSegments: 14 }), 0, y + dh, 0.01);
      for (j = 0; j < 5; j++) K.box('satin', j % 2 ? 0x4a2f1c : 0x553822, dw / 5 - 0.012, dh, 0.1, -dw / 2 + (j + 0.5) * dw / 5, y + dh / 2, 0.06);
      [0.4, 1.45].forEach(function (yy) { K.box('metal', 0x2a2420, dw, 0.12, 0.03, 0, y + yy, 0.125); for (j = 0; j < 6; j++) K.sph('metal', 0x3a322c, 0.035, -dw / 2 + 0.17 + j * (dw - 0.34) / 5, y + yy, 0.14); });
      K.box('metal', 0x2a2420, 0.05, 1.5, 0.03, 0, y + dh + 0.75, 0.125);
      K.geo('metal', 0xb8944a, new T.TorusGeometry(0.11, 0.02, 6, 14), 0.62, y + 1.0, 0.14);
    });
    /* a stone course round the well under every floor, and thin shafts up the walls */
    for (k = 1; k < PL.FLOORS; k++) for (i = 0; i < 4; i++) onWall(K, i, function () { K.box('matte', STONE2, HALF * 2, 0.22, 0.14, 0, k * H - 0.62, 0.07); });
    for (i = 0; i < 4; i++) onWall(K, i, function () { [-8.9, 8.9].forEach(function (u) { K.cyl('matte', STONE2, 0.16, 0.16, TOP, 8, u, TOP / 2, 0.1); }); });

    /* Ground-floor Standing Suits of Gothic Knight Plate Armor & Grand Great Hall Double Doors (South wall i=2, clear of k=0 North pivot!) */
    [[-5.2, 11.8, PI], [5.2, 11.8, PI], [-11.8, -5.2, PI / 2], [-11.8, 5.2, PI / 2], [11.8, -5.2, -PI / 2], [-5.2, -11.8, 0], [5.2, -11.8, 0]].forEach(function (kp) {
      knightArmor(K, T, kp[0], 0, kp[1], kp[2]);
    });

    /* Ground-floor South Double Oak Doors (k=0, i=2): Warm golden braziers & heraldic plaque leading straight into the Great Hall! */
    onWall(K, 2, function () {
      [-1.75, 1.75].forEach(function (ux) {
        K.box('metal', 0x24201c, 0.12, 0.42, 0.14, ux, 2.05, 0.14);
        K.cyl('metal', GOLD, 0.16, 0.07, 0.16, 10, ux, 2.28, 0.28);
        K.sph('glow', 0xffcf70, 0.13, ux, 2.44, 0.28, 0.9, 1.35, 0.9);
      });
    });
    var hSign = new T.Mesh(new T.PlaneGeometry(1.95, 0.32), new T.MeshBasicMaterial({
      map: canvasTex(T, 512, 88, function (x) {
        x.fillStyle = '#24140d'; x.fillRect(0, 0, 512, 88);
        x.strokeStyle = '#e0b458'; x.lineWidth = 5; x.strokeRect(4, 4, 504, 80);
        x.fillStyle = '#fbe6b2'; x.font = '600 36px "Songti SC", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('✦ 推门进入大礼堂 Great Hall', 256, 46);
      })
    }));
    hSign.position.copy(wallToWorld(T, 2, 0, 2.75, 0.38));
    hSign.rotation.y = WALL_RY[2];
    tower.add(hSign);
    var hHit = new T.Mesh(new T.BoxGeometry(2.6, 3.3, 0.9), new T.MeshBasicMaterial({ visible: false }));
    hHit.position.copy(wallToWorld(T, 2, 0, 1.65, 0.3));
    hHit.rotation.y = WALL_RY[2];
    hHit.userData = { hallDoor: true };
    tower.add(hHit);
    out.hallDoor = { hit: hHit, pos: wallToWorld(T, 2, 0, 0, 0.4) };

    /* Ground-floor West Archway Door (k=0, i=3): Emerald torch sconces & brass sign leading down to Potions Dungeon! */
    onWall(K, 3, function () {
      [-1.55, 1.55].forEach(function (ux) {
        K.box('metal', 0x222624, 0.09, 0.34, 0.1, ux, 1.95, 0.12);
        K.cyl('glow', 0x4ef5a8, 0.09, 0.04, 0.24, 10, ux, 2.22, 0.24);
      });
    });
    var dSign = new T.Mesh(new T.PlaneGeometry(1.75, 0.3), new T.MeshBasicMaterial({
      map: canvasTex(T, 512, 88, function (x) {
        x.fillStyle = '#14241d'; x.fillRect(0, 0, 512, 88);
        x.strokeStyle = '#6ad8a2'; x.lineWidth = 5; x.strokeRect(4, 4, 504, 80);
        x.fillStyle = '#c8fae0'; x.font = '600 36px "Songti SC", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('↓ 地下魔药课教室', 256, 46);
      })
    }));
    dSign.position.copy(wallToWorld(T, 3, 0, 2.75, 0.38));
    dSign.rotation.y = WALL_RY[3];
    tower.add(dSign);
    var dHit = new T.Mesh(new T.BoxGeometry(2.4, 3.2, 0.9), new T.MeshBasicMaterial({ visible: false }));
    dHit.position.copy(wallToWorld(T, 3, 0, 1.6, 0.3));
    dHit.rotation.y = WALL_RY[3];
    dHit.userData = { potionsDoor: true };
    tower.add(dHit);
    out.potionsDoor = { hit: dHit, pos: wallToWorld(T, 3, 0, 0, 0.4) };
    K.finish(tower);

    /* staircases */
    PL.STAIRS.forEach(function (s) { var g = staircase(T, s); scene.add(g); out.stairs.push(g); });

    /* pictures: the still ones from one sheet of 48 paintings, the living ones each on its own canvas */
    var CW = 256, CH = 320, COLS = 8, ROWS = 6, atlas = document.createElement('canvas'); atlas.width = CW * COLS; atlas.height = CH * ROWS; var actx = atlas.getContext('2d'), pr = PL.rng(77);
    for (i = 0; i < COLS * ROWS; i++) PT.paint(actx, CW, CH, PT.randomSpec(pr), { gx: pr() * 1.2 - 0.6, gy: pr() * 0.6 - 0.3, blink: pr() < 0.08 ? 0.8 : 0.05, tilt: (pr() - 0.5) * 0.12 }, (i % COLS) * CW, Math.floor(i / COLS) * CH);
    var atex = new T.CanvasTexture(atlas); atex.encoding = T.sRGBEncoding; atex.anisotropy = 4;
    var qp = [], qu = [], qn = [], v = new T.Vector3(), FK = Kit(T), GK = Kit(T), FR = [0xc9a14a, 0xb08a3c, 0x8a6a2c, 0x4a2f1c, 0xd8b765, 0x6a4a22];
    function frame(Kx, u, y, w, h, t, col, depth) { Kx.box('metal', col, w + 2 * t, t, depth, u, y + h / 2 + t / 2, depth / 2); Kx.box('metal', col, w + 2 * t, t, depth, u, y - h / 2 - t / 2, depth / 2); Kx.box('metal', col, t, h, depth, u - w / 2 - t / 2, y, depth / 2); Kx.box('metal', col, t, h, depth, u + w / 2 + t / 2, y, depth / 2); }
    function quad(m, u, y, w, h, d, cell) {
      var a = w / h, cu = (cell % COLS) / COLS, cv = 1 - Math.floor(cell / COLS) / ROWS, fw = 1 / COLS, fh = 1 / ROWS, uw = fw, vh = fh, vo = 0;
      if (a > CW / CH) { vh = fh * (CW / CH) / a; vo = (fh - vh) * 0.3; } else uw = fw * a / (CW / CH);
      var u0 = cu + (fw - uw) / 2, u1 = u0 + uw, v1 = cv - vo, v0 = v1 - vh, pts = [[u - w / 2, y - h / 2, u0, v0], [u + w / 2, y - h / 2, u1, v0], [u + w / 2, y + h / 2, u1, v1], [u - w / 2, y - h / 2, u0, v0], [u + w / 2, y + h / 2, u1, v1], [u - w / 2, y + h / 2, u0, v1]];
      var nrm = new T.Vector3(0, 0, 1).transformDirection(m);
      pts.forEach(function (p) { v.set(p[0], p[1], d).applyMatrix4(m); qp.push(v.x, v.y, v.z); qu.push(p[2], p[3]); qn.push(nrm.x, nrm.y, nrm.z); });
    }
    var poolP = [], poolU = [], flameP = [];
    function sconce(m, u, y) {
      FK.box('metal', 0x221d19, 0.12, 0.42, 0.08, u, y - 0.12, 0.04);
      FK.box('metal', 0x221d19, 0.05, 0.05, 0.34, u, y - 0.24, 0.20);
      FK.cyl('metal', 0x2a241e, 0.04, 0.025, 0.36, 8, u, y - 0.06, 0.36);
      FK.cyl('metal', 0x3b322a, 0.16, 0.06, 0.18, 8, u, y + 0.14, 0.36);
      FK.sph('glow', 0xffbe6b, 0.085, u, y + 0.20, 0.36, 0.9, 1.35, 0.9);
      v.set(u, y + 0.30, 0.36).applyMatrix4(m); flameP.push(v.x, v.y, v.z);
      [[-2.8, -2.8, 0, 0], [2.8, -2.8, 1, 0], [2.8, 2.8, 1, 1], [-2.8, -2.8, 0, 0], [2.8, 2.8, 1, 1], [-2.8, 2.8, 0, 1]].forEach(function (p) { v.set(u + p[0], y + 0.35 + p[1], 0.02).applyMatrix4(m); poolP.push(v.x, v.y, v.z); poolU.push(p[2], p[3]); });
    }
    out.ambient = [];
    function picture(m, i, cx, cy, pw, ph, t, col, dep, k) {
      frame(FK, cx, cy, pw, ph, t, col, dep); FK.box('metal', shadeHex(col, 0.7), pw + 0.03, ph + 0.03, 0.02, cx, cy, dep * 0.3);
      var a = pw / ph, wants = a > 0.66 && a < 0.86 && ph > 1.0 && ph < 2.3 && out.ambient.filter(function (x) { return x.k === k; }).length < 4 && r() < 0.34;
      if (!wants) return quad(m, cx, cy, pw, ph, dep * 0.5, Math.floor(r() * 48));
      /* one of the pictures that is a little alive: its own small canvas, painted again when you are near */
      var spec = PT.randomSpec(pr); while (spec.kind !== 'human' && spec.kind !== 'cat') spec = PT.randomSpec(pr);
      var cv = document.createElement('canvas'); cv.width = 192; cv.height = Math.round(192 / a); var tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
      var mesh = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshStandardMaterial({ map: tex, roughness: 0.6 })); v.set(cx, cy, dep * 0.5).applyMatrix4(m); mesh.position.copy(v); mesh.rotation.y = WALL_RY[i]; tower.add(mesh);
      var st0 = { gx: 0, gy: 0, blink: 0, mouth: 0, tilt: 0, sway: 0, time: 0 }; PT.paint(cv.getContext('2d'), cv.width, cv.height, spec, st0);
      out.ambient.push({ k: k, mesh: mesh, ctx: cv.getContext('2d'), tex: tex, w: cv.width, h: cv.height, spec: spec, state: st0, pos: mesh.position.clone(), normal: wallToWorld(T, i, 0, 0, 1).sub(wallToWorld(T, i, 0, 0, 0)), nextBlink: r() * 4, nextWalk: 12 + r() * 40, away: 0 });
    }
    for (k = 0; k < PL.FLOORS; k++) for (i = 0; i < 4; i++) (function (k, i) {
      var y0 = k * H + 0.62, avail = 3.5, blocked = [[-1.75, 1.75], [-4.85, -3.95], [3.95, 4.85], [-9.15, -8.65], [8.65, 9.15], [-11.35, -10.45], [10.45, 11.35]];
      cast.forEach(function (c) { if (c.k === k && c.wall === i) blocked.push([c.side * SPOT - 1.25, c.side * SPOT + 1.25]); });
      onWall(FK, i, function () {
        var m = FK.top().clone(), u = -12.25;
        [-10.9, -4.4, 4.4, 10.9].forEach(function (su) { sconce(m, su, k * H + 2.7); });
        while (u < 12.25) {
          var cw = 0.7 + r() * r() * 1.9, hit = null; blocked.forEach(function (b) { if (u < b[1] + 0.06 && u + cw > b[0] - 0.06) hit = b; });
          if (hit) { if (hit[0] - u > 0.62) cw = hit[0] - u - 0.07; else { u = hit[1] + 0.08; continue; } } if (u + cw > 12.25) break;
          var t = 0.05 + r() * 0.07, dep = 0.07 + r() * 0.06, cx = u + cw / 2, pw = cw - 2 * t, rows = cw < 0.95 ? 3 : (cw < 1.6 && r() < 0.6 ? 2 : 1), yy = y0, left = avail, n;
          for (n = rows; n >= 1; n--) { var h = n === 1 ? (rows === 1 ? Math.min(left, pw * (1.15 + r() * 0.35) + 2 * t) : left) : left / n * (0.75 + r() * 0.5), col = FR[Math.floor(r() * FR.length)], off = rows === 1 ? r() * (left - h) : 0; picture(m, i, cx, yy + off + h / 2, pw, h - 2 * t, t, col, dep, k); yy += h + 0.09; left -= h + 0.09; }
          u += cw + 0.07 + r() * 0.08;
        }
        /* small pictures over the doors and the wall candles, so no stone is left bare */
        [[0, 4.52, 1.5, 0.5], [-4.4, 3.95, 0.78, 0.62], [4.4, 3.95, 0.78, 0.62], [-10.9, 3.95, 0.78, 0.62], [10.9, 3.95, 0.78, 0.62], [-4.4, 1.25, 0.78, 1.1], [4.4, 1.25, 0.78, 1.1], [-10.9, 1.25, 0.78, 1.1], [10.9, 1.25, 0.78, 1.1]].forEach(function (q) { frame(FK, q[0], k * H + q[1], q[2], q[3], 0.06, FR[Math.floor(r() * FR.length)], 0.08); quad(m, q[0], k * H + q[1], q[2], q[3], 0.04, Math.floor(r() * 48)); });
      });
    })(k, i);
    FK.finish(tower);
    var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(qp, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(qu, 2)); pg.setAttribute('normal', new T.Float32BufferAttribute(qn, 3));
    var pics = new T.Mesh(pg, new T.MeshStandardMaterial({ map: atex, roughness: 0.6 })); pics.name = 'ms-pictures'; tower.add(pics); out.pictures = qp.length / 18;
    var gt = glowTex(T), poolG = new T.BufferGeometry(); poolG.setAttribute('position', new T.Float32BufferAttribute(poolP, 3)); poolG.setAttribute('uv', new T.Float32BufferAttribute(poolU, 2));
    tower.add(new T.Mesh(poolG, new T.MeshBasicMaterial({ map: gt, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false, fog: true })));

    /* the living portraits: each hangs on a hinge, and behind it is a way through */
    var holeTex = canvasTex(T, 256, 256, function (x) { var g = x.createRadialGradient(128, 150, 6, 128, 128, 128); g.addColorStop(0, '#ffd98a'); g.addColorStop(0.35, '#c9641e'); g.addColorStop(0.72, '#3a1608'); g.addColorStop(0.74, '#6a5c4a'); g.addColorStop(0.92, '#8a7a64'); g.addColorStop(0.93, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(30,20,12,.6)'; x.lineWidth = 3; for (var j = 0; j < 12; j++) { var an = j * PI / 6; x.beginPath(); x.moveTo(128 + Math.cos(an) * 94, 128 + Math.sin(an) * 94); x.lineTo(128 + Math.cos(an) * 118, 128 + Math.sin(an) * 118); x.stroke(); } x.fillStyle = 'rgba(20,10,4,.55)'; for (j = 0; j < 4; j++) x.fillRect(84 - j * 6, 178 + j * 9, 88 + j * 12, 5); });
    cast.forEach(function (c) {
      var w = 1.5, h = 2.0, u = c.side * SPOT, y = c.k * H + 2.05, cv = document.createElement('canvas'); cv.width = 384; cv.height = 512;
      var tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
      var hinge = new T.Group(), hp = wallToWorld(T, c.wall, u - w / 2 - 0.2, y, 0.02); hinge.position.copy(hp); hinge.rotation.y = WALL_RY[c.wall]; tower.add(hinge);
      var mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.2 })); mesh.position.set(w / 2 + 0.2, 0, 0.08); mesh.userData.cast = c; hinge.add(mesh);
      var HK = Kit(T), ox = w / 2 + 0.2;
      frame(HK, ox, 0, w, h, 0.16, 0xd8b765, 0.16); frame(HK, ox, 0, w + 0.32, h + 0.32, 0.05, 0x8a6a2c, 0.2); frame(HK, ox, 0, w - 0.02, h - 0.02, 0.03, 0x6a4a22, 0.11);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { HK.sph('metal', 0xe6c574, 0.11, ox + q[0] * (w / 2 + 0.1), q[1] * (h / 2 + 0.1), 0.17); });
      HK.sph('metal', 0xe6c574, 0.16, ox, h / 2 + 0.2, 0.17, 1.6, 0.8, 0.6); HK.box('satin', 0x3a2414, w + 0.4, h + 0.4, 0.03, ox, 0, 0.0);
      HK.finish(hinge);
      var pos = wallToWorld(T, c.wall, u, y, 0.1);
      var hole = new T.Mesh(new T.CircleGeometry(0.86, 32), new T.MeshBasicMaterial({ map: holeTex, transparent: true })); hole.position.copy(wallToWorld(T, c.wall, u, y - 0.12, 0.012)); hole.rotation.y = WALL_RY[c.wall]; tower.add(hole);
      onWall(GK, c.wall, function () { GK.box('metal', 0xb8944a, 1.0, 0.24, 0.05, u, y - h / 2 - 0.42, 0.04); });
      var plate = new T.Mesh(new T.PlaneGeometry(0.94, 0.2), new T.MeshBasicMaterial({ map: canvasTex(T, 376, 80, function (x) { x.fillStyle = '#2a1c0e'; x.fillRect(0, 0, 376, 80); x.fillStyle = '#f2d99a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 ' + (c.name.length > 7 ? 26 : 38) + 'px "Songti SC","Noto Serif SC",Georgia,serif'; x.fillText(c.name, 188, 42); }) }));
      plate.position.copy(wallToWorld(T, c.wall, u, y - h / 2 - 0.42, 0.07)); plate.rotation.y = WALL_RY[c.wall]; tower.add(plate);
      var seal = new T.Mesh(new T.CircleGeometry(0.1, 20), new T.MeshBasicMaterial({ color: 0x3a1418, toneMapped: false, fog: false })); seal.position.copy(wallToWorld(T, c.wall, u + 0.66, y - h / 2 - 0.42, 0.075)); seal.rotation.y = WALL_RY[c.wall]; tower.add(seal);
      var stand = wallToWorld(T, c.wall, u, c.k * H, 2.35);
      out.living.push({ cast: c, mesh: mesh, hinge: hinge, baseRy: WALL_RY[c.wall], open: 0, openTo: 0, canvas: cv, ctx: cv.getContext('2d'), tex: tex, pos: pos, seal: seal, stand: stand, normal: wallToWorld(T, c.wall, 0, 0, 1).sub(wallToWorld(T, c.wall, 0, 0, 0)), state: { gx: 0, gy: 0, blink: 0, mouth: 0, tilt: 0, brow: 0, time: 0 }, nextBlink: 1 + Math.random() * 3, dirty: true });
    });
    GK.finish(tower);

    /* flames on the wall candles, and the candles that float in the well */
    var NC = 150, cg = new T.CylinderGeometry(0.035, 0.04, 0.3, 6), cm = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ color: 0xf2ead6, roughness: 0.6, emissive: 0x5a3a14, emissiveIntensity: 0.6 }), NC), cd = [], fpos = new Float32Array(flameP.length + NC * 3);
    fpos.set(flameP, 0);
    for (i = 0; i < NC; i++) { var ca = r() * PI * 2, cr = Math.sqrt(r()) * 9.5; cd.push({ x: Math.cos(ca) * cr, z: Math.sin(ca) * cr, y: 3.2 + r() * (TOP - 9), ph: r() * 6.28, sp: 0.4 + r() * 0.6 }); }
    tower.add(cm); out.candles = { mesh: cm, data: cd, off: flameP.length };
    var fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fpos, 3));
    out.flames = new T.Points(fg, new T.PointsMaterial({ map: gt, size: 0.6, transparent: true, blending: T.AdditiveBlending, depthWrite: false, color: 0xffd9a0, sizeAttenuation: true, fog: false })); out.flames.frustumCulled = false; tower.add(out.flames);

    /* banners in the corners, at three heights */
    var BN = (root.MagicLocal && root.MagicLocal.banners) || [['#7a1f28', '#e0b23a', 'star'], ['#1f3a6a', '#c8cdd6', 'moon'], ['#1f5a3a', '#e6dcc4', 'leaf'], ['#3a2a4a', '#d9b45a', 'key']];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (cn, j) {
      var b = BN[j % BN.length], tx = bannerTex(T, b[0], b[1], b[2]);
      for (var lv = 0; lv < 3; lv++) { var m = new T.Mesh(new T.PlaneGeometry(1.5, 6), new T.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.9 })); m.position.set(cn[0] * (HALF - 1.5), 12.5 + lv * 15, cn[1] * (HALF - 1.5)); m.rotation.y = Math.atan2(-cn[0], -cn[1]); tower.add(m); out.banners.push(m); }
    });

    /* the stars that the nine seals light, under the rose window */
    var sp = new Float32Array(9 * 40 * 3), sc = new Float32Array(9 * 40 * 3); for (i = 0; i < 360; i++) { var sa = r() * PI * 2, sr = 2 + Math.sqrt(r()) * 10.5; sp[i * 3] = Math.cos(sa) * sr; sp[i * 3 + 1] = TOP - 1.2 - r() * 2.5; sp[i * 3 + 2] = Math.sin(sa) * sr; }
    var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('color', new T.BufferAttribute(sc, 3));
    out.stars = new T.Points(sg, new T.PointsMaterial({ map: gt, size: 0.9, transparent: true, blending: T.AdditiveBlending, depthWrite: false, vertexColors: true, fog: false })); out.stars.frustumCulled = false; tower.add(out.stars);
    out.top = TOP; out.tower = tower;
    return out;
  }
  function shadeHex(h, k) { return ((Math.round((h >> 16) * k) & 255) << 16) | ((Math.round((h >> 8 & 255) * k) & 255) << 8) | (Math.round((h & 255) * k) & 255); }
  root.MagicStairsBuild = { build: build, TOP: TOP };
})(window);
