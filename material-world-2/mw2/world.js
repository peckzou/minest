/* Minest · 我的物质世界博览会 2.0 — two islands joined by a bridge, in the look of Marble (withmarble.com): a deep
   blue sea with turquoise shallows, a snow mountain with a waterfall and a lake, lime grass, flowers, round trees,
   a striped lighthouse, 1.0's twenty houses and twenty-four market stalls, and a child who runs, climbs and swims.
   Reads 1.0's data, houses and models; changes nothing in 1.0. */
(function () {
  'use strict';
  var M = window.MaterialWorld, T = THREE;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('gl');
  var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(52, 1, 0.3, 4000);
  scene.add(new T.HemisphereLight(0xffffff, 0xcfe6c8, 0.7));
  var sun = new T.DirectionalLight(0xfff3dc, 0.36);
  sun.position.set(80, 140, 60);
  scene.add(sun);

  function ss(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function lam(c) { return new T.MeshLambertMaterial({ color: c }); }
  function add(geo, m, x, y, z, parent) { var o = new T.Mesh(geo, m); o.position.set(x, y, z); (parent || scene).add(o); return o; }

  var seaU = { time: { value: 0 }, tD: { value: null } };
  /* ---------- the ground ---------- */
  // borrowed from 1.0: a mountain with a snow cap off to the north-west, a lake at its foot, a pier in the south bay
  var MT = { x: -26, z: -20, r: 35, h: 52 }, MT2 = { x: -45, z: -5, r: 20, h: 28 };
  var LAKE = { x: 17, z: 11, r: 20, y: 1.75 };
  var SPIRE = MT;
  var LIGHT = { x: 187, z: 76 };
  var RING = 106, HS = 1.3;   // the sand path between the two rings of places; the size of 1.0's houses here
  function peak(x, z, m) {
    var dx = x - m.x, dz = z - m.z, a = Math.atan2(dz, dx);
    var t = 1 - Math.hypot(dx, dz) / (m.r * (1 + 0.14 * Math.sin(5 * a + 0.6) + 0.06 * Math.sin(11 * a + 2)));
    if (t <= 0) return 0;
    var h = Math.min(Math.pow(t, 1.15) * m.h * 1.2, m.h), st = m.h / 6, k = h / st;
    return (Math.floor(k) + ss(0.1, 0.9, k - Math.floor(k))) * st * 0.5 + h * 0.5;   // ledges, like strata
  }
  function rockH(x, z) { return Math.max(peak(x, z, MT), peak(x, z, MT2)); }
  function lakeD(x, z) { var dx = x - LAKE.x, dz = z - LAKE.z; return Math.hypot(dx, dz) / (LAKE.r * (1 + 0.13 * Math.sin(3 * Math.atan2(dz, dx) + 1))); }
  function waterY(x, z) { return lakeD(x, z) < 1.15 ? LAKE.y : 0; }
  function coastR(a) { return 166 + 19 * Math.sin(3 * a + 1) + 10 * Math.sin(5 * a + 2.3) + 6 * Math.sin(9 * a + 0.7); }
  // the round island of 1.0, off the west shore, joined by a plank bridge: the first three stages of life live there
  var OLD = { x: -272, z: 122, r: 82, ring: 42 }, BR = (function () {
    var a = Math.atan2(OLD.z, OLD.x), d = Math.hypot(OLD.x, OLD.z), cr = 166 + 19 * Math.sin(3 * a + 1) + 10 * Math.sin(5 * a + 2.3) + 6 * Math.sin(9 * a + 0.7);
    return { ax: Math.cos(a) * (cr - 10), az: Math.sin(a) * (cr - 10), bx: Math.cos(a) * (d - OLD.r + 9), bz: Math.sin(a) * (d - OLD.r + 9), ux: Math.cos(a), uz: Math.sin(a), len: d - OLD.r + 9 - cr + 10, a: a };
  })();
  function oldH(x, z) { var r = Math.hypot(x - OLD.x, z - OLD.z), d = OLD.r - r; return d < 0 ? Math.max(-10, d * 0.25) : 2.4 * ss(0, 14, d) + 15 * ss(21, 3, r); }
  function onBridge(x, z) { var dx = x - BR.ax, dz = z - BR.az, t = dx * BR.ux + dz * BR.uz; return t > 0 && t < BR.len && Math.abs(dx * BR.uz - dz * BR.ux) < 2.1; }
  function seaH(x, z) { return Math.max(baseH(x, z), oldH(x, z)); }
  function height(x, z) { var h = seaH(x, z); return onBridge(x, z) ? Math.max(h, 1.15) : h; }
  function baseH(x, z) {
    var r = Math.hypot(x, z), a = Math.atan2(z, x), d = coastR(a) - r, h;
    if (d < 0) h = Math.max(-10, d * 0.17);
    else h = 2.4 * ss(0, 20, d) + 1.2 * ss(22, 60, d) * (0.5 + 0.5 * Math.sin(x * 0.05 + 1) * Math.cos(z * 0.045));
    var lk = lakeD(x, z);
    if (lk < 1.3) h += (0.45 - h) * ss(1.3, 0.82, lk);
    h += rockH(x, z);
    var dl = Math.hypot(x - LIGHT.x, z - LIGHT.z);
    if (dl < 16) h = Math.max(h, -10 + 12.6 * ss(16, 5, dl));
    return h;
  }
  function slopeAt(x, z) { return Math.hypot(height(x + 0.6, z) - height(x - 0.6, z), height(x, z + 0.6) - height(x, z - 0.6)) / 1.2; }

  (function ground() {
    var N = 340, S = 540, geo = new T.PlaneGeometry(S, S, N, N);
    geo.rotateX(-Math.PI / 2);
    var p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color();
    var sandWet = new T.Color(0xe6d49c), sand = new T.Color(0xf5e3ae), grassA = new T.Color(0x9cdc52), grassB = new T.Color(0x7fcb45),
      rock = new T.Color(0xa7aaa8), rockD = new T.Color(0x8d918f), path = new T.Color(0xf1e2b4);
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), z = p.getZ(i), h = baseH(x, z), r = Math.hypot(x, z);
      var rk = rockH(x, z);
      p.setY(i, rk > 0.4 ? h - rk - 1.5 : h);
      var sl = rk > 0.4 ? 0 : slopeAt(x, z);
      if (lakeD(x, z) < 1.3 && h < 2.2) { h = 1.2; }
      if (h < 0.35) c.copy(sandWet);
      else if (h < 1.7) c.copy(sandWet).lerp(sand, ss(0.35, 1.0, h));
      else {
        c.copy(grassA).lerp(grassB, 0.5 + 0.5 * Math.sin(x * 0.11) * Math.sin(z * 0.13 + 2));
        if (h < 2.3) c.lerp(sand, 1 - ss(1.7, 2.3, h));
        var onPath = (1 - ss(3.0, 4.6, Math.abs(r - RING))) * (h < 6 ? 1 : 0);
        var spoke = (1 - ss(2.6, 4.0, Math.abs(x))) * (z > RING - 2 && z < 170 ? 1 : 0);
        c.lerp(path, Math.max(onPath, spoke) * 0.92);
      }
      if (Math.hypot(x - LIGHT.x, z - LIGHT.z) < 16 && h > -3) c.copy(rockD).lerp(rock, ss(-2, 2.5, h));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    scene.add(new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true })));
  })();

  /* ---------- the mountain: flat facets, warm rock, blue shade, grass on the ledges, snow on top ---------- */
  (function mountain() {
    var RN = 60, SN = 112, R = 68, pos = [], col = [], c = new T.Color(), sunD = new T.Vector3(80, 140, 60).normalize();
    var rockW = new T.Color(0xcdb492), rockC = new T.Color(0x8f9bb0), snow = new T.Color(0xffffff), snowS = new T.Color(0xcfe2f7), grs = new T.Color(0x93d64c), grsD = new T.Color(0x6fbb45);
    var cx = (MT.x * 2 + MT2.x) / 3, cz = (MT.z * 2 + MT2.z) / 3, R2 = rnd(91);
    function pt(i, j) {
      var rr = Math.pow(i / RN, 1.15) * R, a = (j + (i % 2) * 0.5) / SN * Math.PI * 2, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      var rk = rockH(x, z);
      return [x, rk > 0.05 ? height(x, z) + 0.12 : height(x, z) - 1.2, z, rk];
    }
    var grid = [];
    for (var i = 0; i <= RN; i++) { grid.push([]); for (var j = 0; j <= SN; j++) grid[i].push(pt(i, j % SN)); }
    var va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), n = new T.Vector3();
    function tri(A, B, C) {
      if (A[3] + B[3] + C[3] < 0.05) return;
      va.set(A[0], A[1], A[2]); vb.set(B[0], B[1], B[2]); vc.set(C[0], C[1], C[2]);
      n.copy(vc).sub(vb).cross(va.clone().sub(vb)).normalize();
      if (n.y < 0) { var t = B; B = C; C = t; n.negate(); }
      var hh = (A[3] + B[3] + C[3]) / 3, lit = n.dot(sunD), j2 = R2();
      if (hh > MT.h * (0.66 + j2 * 0.1)) c.copy(lit > 0.45 ? snow : snowS);
      else if (n.y > 0.8 && hh > 1.5) c.copy(j2 < 0.5 ? grs : grsD);
      else if (hh < 5 + j2 * 3) c.copy(grsD).lerp(rockW, ss(1, 8, hh) * 0.6);
      else c.copy(rockC).lerp(rockW, ss(0.2, 0.75, lit)).offsetHSL(0, 0, (j2 - 0.5) * 0.05);
      pos.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]);
      for (var k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    }
    for (var i2 = 0; i2 < RN; i2++) for (var j3 = 0; j3 < SN; j3++) {
      var a = grid[i2][j3], b = grid[i2][j3 + 1], d = grid[i2 + 1][j3], e = grid[i2 + 1][j3 + 1];
      if (i2 % 2) { tri(a, b, e); tri(a, e, d); } else { tri(a, b, d); tri(b, e, d); }
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    scene.add(new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide })));

    // the waterfall down the face that looks at the lake, and the brook that carries it there
    var dx = LAKE.x - MT.x, dz = LAKE.z - MT.z, dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl, wp = [], wc = [];
    var fall = new T.Color(0xf2fbff), brook = new T.Color(0x6fe0d6);
    for (var s2 = 0; s2 <= 40; s2++) {
      var q = 10 + (dl - LAKE.r * 0.8 - 10) * s2 / 40, x = MT.x + ux * q, z = MT.z + uz * q, w = rockH(x, z) > 0.3 ? 1.6 : 2.2, y = height(x, z) + (rockH(x, z) > 0.3 ? 0.4 : 0.14);
      wp.push([x - uz * w, y, z + ux * w], [x + uz * w, y, z - ux * w]); wc.push(rockH(x, z) > 0.3 ? fall : brook);
    }
    var fp = [], fc = [];
    for (var s3 = 0; s3 < 40; s3++) {
      [wp[s3 * 2], wp[s3 * 2 + 1], wp[s3 * 2 + 2], wp[s3 * 2 + 1], wp[s3 * 2 + 3], wp[s3 * 2 + 2]].forEach(function (v, k) { fp.push(v[0], v[1], v[2]); var cc = wc[s3 + (k === 2 || k === 4 || k === 5 ? 1 : 0)]; fc.push(cc.r, cc.g, cc.b); });
    }
    var fg = new T.BufferGeometry();
    fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new T.Float32BufferAttribute(fc, 3));
    scene.add(new T.Mesh(fg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));

    // the lake
    var lm = new T.ShaderMaterial({
      uniforms: seaU,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float time; varying vec2 vU; void main(){ float d = length(vU - 0.5) * 2.0; vec3 c = mix(vec3(0.10,0.66,0.84), vec3(0.47,0.93,0.84), smoothstep(0.25, 0.8, d)); c += 0.012 * sin(d * 18.0 - time * 1.2); gl_FragColor = vec4(c, 1.0); }'
    });
    var lake = new T.Mesh(new T.CircleGeometry(LAKE.r * 1.4, 48), lm);
    lake.rotation.x = -Math.PI / 2; lake.position.set(LAKE.x, LAKE.y, LAKE.z); scene.add(lake);
  })();

  /* ---------- the sea: deep blue, turquoise where it is shallow, a white line where it meets the sand ---------- */
  (function sea() {
    var n = 1024, data = new Uint8Array(n * n * 4);
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var h = seaH((i / (n - 1) - 0.5) * 1024, (j / (n - 1) - 0.5) * 1024);
      data[(j * n + i) * 4] = Math.max(0, Math.min(255, (h + 10) / 13 * 255));
      data[(j * n + i) * 4 + 3] = 255;
    }
    var tex = new T.DataTexture(data, n, n, T.RGBAFormat);
    tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
    seaU.tD.value = tex;
    var m = new T.ShaderMaterial({
      uniforms: seaU,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: [
        'uniform float time; uniform sampler2D tD; varying vec3 vW;',
        'void main(){',
        '  vec2 uv = clamp(vW.xz / 1024.0 + 0.5, 0.0, 1.0);',
        '  float h = texture2D(tD, uv).r * 13.0 - 10.0;',
        '  float depth = clamp(-h / 9.5, 0.0, 1.0);',
        '  vec3 c = mix(vec3(0.42,0.93,0.82), vec3(0.10,0.72,0.80), smoothstep(0.0, 0.3, depth));',
        '  c = mix(c, vec3(0.07,0.42,0.80), smoothstep(0.22, 0.62, depth));',
        '  c = mix(c, vec3(0.04,0.24,0.62), smoothstep(0.55, 1.0, depth));',
        '  float w = sin(vW.x*0.045 + time*0.5 + sin(vW.z*0.06)*2.0) * sin(vW.z*0.04 - time*0.35 + sin(vW.x*0.03)*1.5);',
        '  c += 0.035 * smoothstep(0.55, 1.0, w) - 0.02 * smoothstep(0.5, 1.0, -w);',
        '  float f = smoothstep(-0.75, -0.12, h + 0.22*sin(time*1.2 + vW.x*0.25 + vW.z*0.19));',
        '  c = mix(c, vec3(1.0), f * 0.8);',
        '  float far = smoothstep(500.0, 2200.0, length(vW.xz - cameraPosition.xz));',
        '  c = mix(c, vec3(0.05,0.27,0.66), far);',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'].join('\n')
    });
    var o = new T.Mesh(new T.PlaneGeometry(8000, 8000), m);
    o.rotation.x = -Math.PI / 2;
    scene.add(o);
  })();

  /* ---------- the sky and its flat white clouds ---------- */
  (function sky() {
    var m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vP; void main(){ float t = clamp(normalize(vP).y, 0.0, 1.0); vec3 c = mix(vec3(0.42,0.72,0.96), vec3(0.09,0.40,0.84), pow(t, 0.55)); gl_FragColor = vec4(c,1.0); }'
    });
    var s = new T.Mesh(new T.SphereGeometry(3000, 24, 12), m);
    scene.add(s);
    function cloudTex(seed) {
      var R = rnd(seed), c = document.createElement('canvas'); c.width = 512; c.height = 256;
      var g = c.getContext('2d');
      function puffs(color, dy) {
        g.fillStyle = color;
        var r2 = rnd(seed);
        for (var i = 0; i < 16; i++) {
          var x = 70 + r2() * 372, rr = 26 + r2() * 46 * (1 - Math.abs(x - 256) / 300), y = 178 - rr * 0.75 - r2() * 46 * (1 - Math.abs(x - 256) / 256);
          g.beginPath(); g.arc(x, y + dy, rr, 0, 7); g.fill();
        }
        g.beginPath(); g.ellipse(256, 176 + dy, 210, 24, 0, 0, 7); g.fill();
      }
      puffs('#bcdcf6', 9); puffs('#ffffff', 0);
      g.clearRect(0, 198, 512, 60);
      R();
      return new T.CanvasTexture(c);
    }
    var texs = [cloudTex(3), cloudTex(11), cloudTex(29), cloudTex(57)], R = rnd(7);
    for (var i = 0; i < 26; i++) {
      var a = i / 26 * Math.PI * 2 + R() * 0.2, d = 1500 + R() * 700, w = 420 + R() * 620;
      var sp = new T.Sprite(new T.SpriteMaterial({ map: texs[i % 4], depthWrite: false, fog: false }));
      sp.scale.set(w, w * 0.5, 1);
      sp.position.set(Math.cos(a) * d, 60 + R() * 420, Math.sin(a) * d);
      scene.add(sp);
    }
  })();

  /* ---------- the places: 1.0's building for each of the 20 houses, a market stall for each of the 24 racks ---------- */
  var STAGE_COLORS = ['#35b6e6', '#ffb020', '#3ccf6a', '#f0483e', '#8d5be8', '#1f6fe0'];
  var places = [];
  (function plan() {
    var list = [];
    for (var s = 0; s < 6; s++) {
      M.RACKS.forEach(function (rk) { if (rk.stage === s) list.push({ kind: 'rack', id: rk.id, name: rk.name.replace(/(分类)?(展架|展廊|架|廊)$/, ''), en: rk.en.replace(/ (Rack|Gallery)$/, ''), color: rk.color, stage: s, about: '' }); });
      M.BRANDS.forEach(function (b) {
        var n = [0, 0, 0, 0, 0, 0];
        M.THINGS.forEach(function (t) { if (t.brand === b.id) n[t.stage]++; });
        if (n.indexOf(Math.max.apply(null, n)) === s) list.push({ kind: 'brand', id: b.id, name: b.zh, en: b.name, color: b.color, stage: s, about: b.about });
      });
    }
    var onOld = list.filter(function (p) { return p.stage <= 2; }), onMain = list.filter(function (p) { return p.stage > 2; });
    var slots = [], NI = Math.round(onMain.length * 0.41), NO = onMain.length - NI, gap = 0.2, a0 = Math.PI / 2 + gap / 2, span = Math.PI * 2 - gap;
    for (var i = 0; i < NO; i++) slots.push({ a: a0 + (i + 0.5) / NO * span, r: RING + 15, out: true });
    for (var k = 0; k < NI; k++) slots.push({ a: a0 + (k + 0.5) / NI * span, r: RING - 15, out: false });
    slots.sort(function (p, q) { return p.a - q.a; });
    function put(p, cx, cz, a, r, inward) {
      p.x = cx + Math.cos(a) * r; p.z = cz + Math.sin(a) * r; p.y = height(p.x, p.z);
      // the open front (+z in the place's own frame) looks at the path
      var fx = inward ? -Math.cos(a) : Math.cos(a), fz = inward ? -Math.sin(a) : Math.sin(a);
      p.rot = Math.atan2(fx, fz); p.fx = fx; p.fz = fz;
      p.things = M.THINGS.filter(function (t) { return p.kind === 'brand' ? t.brand === p.id : (!t.brand && t.rack === p.id); });
      places.push(p);
    }
    // the old island: one ring of places looking in at its round path; the gap is where the bridge lands
    var og = 0.5, o0 = Math.atan2(-BR.uz, -BR.ux) + og / 2, os = Math.PI * 2 - og;
    onOld.forEach(function (p, i2) { p.island = 'old'; put(p, OLD.x, OLD.z, o0 + (i2 + 0.5) / onOld.length * os, OLD.ring + 13, true); });
    onMain.forEach(function (p, i3) { p.island = 'main'; put(p, 0, 0, slots[i3].a, slots[i3].r, slots[i3].out); });
  })();

  function labelTexture(text, dot) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), font = 'italic 900 54px "Arial Black", "Noto Sans CJK SC", "PingFang SC", "Heiti SC", sans-serif';
    g.font = font;
    var w = Math.ceil(g.measureText(text).width) + 56;
    c.width = w; c.height = 112;
    g.font = font; g.textBaseline = 'middle';
    g.fillStyle = '#0c0c0e'; g.fillRect(0, 22, w, 84);
    g.fillStyle = '#fff'; g.fillText(text, 28, 66);
    if (dot) { g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, 20, 19, 0, 7); g.fill(); g.fillStyle = dot; g.beginPath(); g.arc(w / 2, 20, 13, 0, 7); g.fill(); }
    var t = new T.CanvasTexture(c); t.userData = { ratio: w / 112 };
    return t;
  }
  function fascia(text, ink, sub) {
    var c = document.createElement('canvas'); c.width = 768; c.height = 144;
    var g = c.getContext('2d');
    g.fillStyle = ink || '#1e2024'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 54px "Avenir Next", "Helvetica Neue", system-ui, sans-serif';
    g.fillText(text.toUpperCase().split('').join(' '), 384, 56);
    g.font = '500 26px "PingFang SC", "Noto Sans CJK SC", "Avenir Next", sans-serif'; g.globalAlpha = 0.72;
    g.fillText(sub, 384, 108);
    return new T.CanvasTexture(c);
  }
  function stripes(color) {
    var c = document.createElement('canvas'); c.width = 128; c.height = 8;
    var g = c.getContext('2d');
    for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : color; g.fillRect(i * 16, 0, 16, 8); }
    var t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter;
    return t;
  }

  var wood = lam(0xc99a5b), woodD = lam(0x9a6b3c), white = lam(0xfbf7ee), thatch = lam(0xd9b65c), thatchD = lam(0xc49f48), dark = lam(0x3a2c22);
  var G = {
    counter: new T.BoxGeometry(7.2, 0.16, 1.5), step: new T.BoxGeometry(7.2, 0.16, 1.1), leg: new T.BoxGeometry(0.2, 1, 0.2),
    post: new T.CylinderGeometry(0.11, 0.11, 3.6, 6), awning: new T.BoxGeometry(8.2, 0.1, 3.4),
    wall: new T.CylinderGeometry(3.3, 3.5, 3.1, 20), roof: new T.ConeGeometry(4.7, 3.4, 20), roof2: new T.ConeGeometry(3.2, 2.2, 20),
    door: new T.BoxGeometry(1.3, 2.2, 0.2), crate: new T.BoxGeometry(1.1, 0.8, 1.1), back: new T.BoxGeometry(7.6, 2.4, 0.14)
  };
  var labels = [];
  places.forEach(function (p) {
    var g = new T.Group();
    g.position.set(p.x, p.y, p.z); g.rotation.y = p.rot;
    scene.add(g); p.group = g;
    p.hw = 4.1; p.zb = -5.2; p.zf = 4.3;
    if (p.kind === 'brand') {
      // 1.0's own building (material-world/mw/houses.js), turned so its open front (-z there) looks at the path
      var cols = Math.min(5, p.things.length), w = Math.max(7.2, cols * 2.68 + 2.6), hg = new T.Group();
      var info = window.MaterialHouses.build(T, p.id, w, cols * 2.55, hg);
      hg.children.forEach(function (o) {
        var ca = o.geometry.attributes.color.array;
        for (var ci = 0; ci < ca.length; ci++) ca[ci] = Math.pow(ca[ci], 1 / 2.2);   // 1.0 stores linear colour; this page draws colours as written
        var glass = o.name === 'house-glass';
        if (o.name !== 'house-glow') o.material = new T.MeshLambertMaterial({ vertexColors: true, transparent: glass, opacity: glass ? 0.34 : 1, depthWrite: !glass, side: glass ? T.DoubleSide : T.FrontSide });
      });
      add(new T.BoxGeometry(cols * 2.55 + 1.0, 0.07, 0.72), wood, 0, 1.66, -0.48, hg);
      if (info && info.plate != null) add(new T.BoxGeometry((info.w || 3.2) + 0.2, info.h || 0.52, 0.08), lam(info.plate), 0, info.y, info.z, hg);
      if (info) {
        var sw = info.w || 3.2, sg = add(new T.PlaneGeometry(sw, sw * 0.175), new T.MeshBasicMaterial({ map: fascia(p.en, info.ink, p.name), transparent: true, depthWrite: false }), 0, info.y, info.z - 0.05, hg);
        sg.rotation.y = Math.PI;
      }
      hg.scale.setScalar(HS); hg.rotation.y = Math.PI; hg.position.z = -3.4;
      g.add(hg);
      p.hw = w * HS / 2 + 2.6; p.zb = -3.4 - 2.6 * HS - 0.8; p.zf = -3.4 + 2.6 * HS + 0.4;
      p.slots = [];
      for (var hi = 0; hi < 10; hi++) p.slots.push({ x: -((hi % 5) - (cols - 1) / 2) * 2.55 * HS, y: (hi < 5 ? 0.96 : 1.7) * HS, z: -3.4 + (hi < 5 ? 1.12 : 0.48) * HS });
      p.size = 1.75;
      if (p.id === 'camp' || p.id === 'nasa') {
        var tz = p.zf + 2.4;
        add(G.counter, wood, 0, 0.95, tz, g); add(G.step, wood, 0, 1.55, tz - 1.1, g);
        [[-3.3, 0.6], [3.3, 0.6], [-3.3, -0.6], [3.3, -0.6]].forEach(function (q) { add(G.leg, woodD, q[0], 0.45, tz + q[1], g); });
        [[-3.4, -1.5], [3.4, -1.5]].forEach(function (q) { var l = add(G.leg, woodD, q[0], 0.75, tz + q[1], g); l.scale.y = 1.5; });
        p.slots = [];
        for (var ti = 0; ti < 10; ti++) p.slots.push({ x: -2.9 + (ti % 5) * 1.45, y: ti < 5 ? 1.03 : 1.63, z: ti < 5 ? tz : tz - 1.1 });
        p.size = 1.3; p.zf = tz + 0.9;
      }
    } else {
    add(G.counter, wood, 0, 0.95, 3.3, g);
    add(G.step, wood, 0, 1.55, 2.2, g);
    }
    if (p.kind !== 'brand') {
    [[-3.3, 3.9], [3.3, 3.9], [-3.3, 2.7], [3.3, 2.7]].forEach(function (q) { add(G.leg, woodD, q[0], 0.45, q[1], g); });
    [[-3.4, 1.8], [3.4, 1.8]].forEach(function (q) { var l = add(G.leg, woodD, q[0], 0.75, q[1], g); l.scale.y = 1.5; });
    var aw = add(G.awning, new T.MeshLambertMaterial({ map: stripes(p.kind === 'brand' ? p.color : p.color) }), 0, 3.55, 3.1, g);
    aw.rotation.x = 0.2;
    add(G.post, woodD, -3.9, 1.6, 4.5, g); add(G.post, woodD, 3.9, 1.6, 4.5, g);

      add(G.back, woodD, 0, 2.2, 1.5, g);
      add(G.post, woodD, -3.9, 1.8, 1.5, g); add(G.post, woodD, 3.9, 1.8, 1.5, g);
      add(G.crate, wood, -4.9, 0.4, 2.6, g).rotation.y = 0.3; add(G.crate, woodD, 4.9, 0.4, 3.2, g).rotation.y = -0.4;
    }
    var tex = labelTexture(p.name, STAGE_COLORS[p.stage]);
    var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false }));
    sp.scale.set(1.35 * tex.userData.ratio, 1.35, 1);
    sp.position.set(p.x + p.fx * 3, p.y + (p.kind === 'brand' ? 12.5 : 5.3), p.z + p.fz * 3);
    sp.renderOrder = 5; scene.add(sp); p.label = sp; labels.push(sp);
    if (!p.slots) { p.slots = []; for (var i = 0; i < 10; i++) p.slots.push({ x: -2.9 + (i % 5) * 1.45, y: i < 5 ? 1.03 : 1.63, z: i < 5 ? 3.35 : 2.2 }); }
  });

  /* ---------- trees, grass, the lighthouse, the nest, a red kayak ---------- */
  function offPath(x, z) { return Math.min(Math.abs(Math.hypot(x, z) - RING), Math.abs(Math.hypot(x - OLD.x, z - OLD.z) - OLD.ring)); }
  function clearOfPlaces(x, z, d) { for (var i = 0; i < places.length; i++) if (Math.hypot(places[i].x - x, places[i].z - z) < d) return false; return true; }
  var boats = [];
  (function nature() {
    var R = rnd(42), spots = [], pines = [];
    for (var n = 0; n < 12000 && spots.length < 480; n++) {
      var x = (R() - 0.5) * 400, z = (R() - 0.5) * 400;
      if (n % 5 === 0) { x = OLD.x + (R() - 0.5) * 170; z = OLD.z + (R() - 0.5) * 170; }
      var h = height(x, z);
      if (h < 2.2 || h > 9 || slopeAt(x, z) > 0.5 || offPath(x, z) < 7 || onBridge(x, z) || !clearOfPlaces(x, z, 17) || (Math.abs(x) < 7 && z > 90)) continue;
      if (rockH(x, z) > 0.05) continue;
      if (Math.hypot(x - MT.x, z - MT.z) < 56 && R() < 0.6) pines.push([x, h, z, 0.8 + R() * 0.9]); else spots.push([x, h, z, 0.8 + R() * 0.7]);
    }
    var trunks = new T.InstancedMesh(new T.CylinderGeometry(0.22, 0.34, 2.4, 6), lam(0x8b5e3c), spots.length + pines.length);
    var blobs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: 0xffffff }), spots.length * 3);
    var cones = new T.InstancedMesh(new T.ConeGeometry(1.5, 4.2, 7), new T.MeshLambertMaterial({ color: 0xffffff }), pines.length * 2);
    var d = new T.Object3D(), c = new T.Color(), leaf = [0x8fd13e, 0x6fbf3a, 0xc4d73a, 0xf2c230, 0x58ad3c, 0xa6dc48], bi = 0;
    spots.forEach(function (s, i) {
      d.position.set(s[0], s[1] + 1.2 * s[3], s[2]); d.scale.setScalar(s[3]); d.rotation.set(0, 0, 0); d.updateMatrix(); trunks.setMatrixAt(i, d.matrix);
      var tone = leaf[Math.floor(R() * leaf.length)];
      for (var k = 0; k < 3; k++) {
        d.position.set(s[0] + (k - 1) * 0.9 * s[3], s[1] + (2.9 + (k === 1 ? 0.9 : 0)) * s[3], s[2] + (R() - 0.5) * 1.2);
        d.scale.setScalar(s[3] * (1.25 + R() * 0.45)); d.rotation.set(R() * 3, R() * 3, 0); d.updateMatrix();
        blobs.setMatrixAt(bi, d.matrix); blobs.setColorAt(bi++, c.set(tone).offsetHSL(0, 0, (R() - 0.5) * 0.06));
      }
    });
    pines.forEach(function (s, i) {
      d.rotation.set(0, 0, 0);
      d.position.set(s[0], s[1] + 1.0 * s[3], s[2]); d.scale.setScalar(s[3]); d.updateMatrix(); trunks.setMatrixAt(spots.length + i, d.matrix);
      for (var k = 0; k < 2; k++) {
        d.position.set(s[0], s[1] + (3.4 + k * 2.3) * s[3], s[2]); d.scale.setScalar(s[3] * (1 - k * 0.3)); d.updateMatrix();
        cones.setMatrixAt(i * 2 + k, d.matrix); cones.setColorAt(i * 2 + k, c.set(k ? 0x2f8f58 : 0x237a4b));
      }
    });
    scene.add(trunks, blobs, cones);

    var blades = [];
    for (var m = 0; m < 160000 && blades.length < 14000; m++) {
      var gx = (R() - 0.5) * 390, gz = (R() - 0.5) * 390;
      if (m % 5 === 0) { gx = OLD.x + (R() - 0.5) * 170; gz = OLD.z + (R() - 0.5) * 170; }
      var gh = height(gx, gz);
      if (gh < 2.25 || rockH(gx, gz) > 0.05 || slopeAt(gx, gz) > 0.6 || gh > 6 || offPath(gx, gz) < 4.6 || !clearOfPlaces(gx, gz, 13)) continue;
      blades.push([gx, gh, gz]);
    }
    var grass = new T.InstancedMesh(new T.ConeGeometry(0.11, 0.62, 3), new T.MeshBasicMaterial({ color: 0xffffff }), blades.length);
    blades.forEach(function (b, i) {
      d.position.set(b[0], b[1] + 0.25, b[2]); d.rotation.set((R() - 0.5) * 0.5, R() * 6, (R() - 0.5) * 0.5); d.scale.set(1, 0.7 + R() * 1.1, 1); d.updateMatrix();
      grass.setMatrixAt(i, d.matrix); grass.setColorAt(i, c.set(R() < 0.5 ? 0xa9e85a : 0x86d246));
    });
    scene.add(grass);

    // flowers in drifts, thickest round the lake
    var fl = [], tones = [0xffffff, 0xffd43a, 0xff7fb0, 0xf2483e, 0xb07cf0, 0xff9a3a];
    for (var f = 0; f < 260000 && fl.length < 7000; f++) {
      var fx = (R() - 0.5) * 390, fz = (R() - 0.5) * 390;
      if (f % 5 === 0) { fx = OLD.x + (R() - 0.5) * 170; fz = OLD.z + (R() - 0.5) * 170; }
      var fh = height(fx, fz);
      if (fh < 2.25 || rockH(fx, fz) > 0.05 || slopeAt(fx, fz) > 0.6 || fh > 6 || offPath(fx, fz) < 4.4 || !clearOfPlaces(fx, fz, 12)) continue;
      var drift = 0.5 + 0.5 * Math.sin(fx * 0.1 + 1.3) * Math.sin(fz * 0.12 + 0.4), nearLake = lakeD(fx, fz) < 1.9;
      if (R() > (nearLake ? 0.9 : drift * drift * 0.8)) continue;
      fl.push([fx, fh, fz, Math.floor((Math.sin(fx * 0.05) * Math.cos(fz * 0.06) * 0.5 + 0.5) * 3 + R() * 3.2) % 6]);
    }
    var stems = new T.InstancedMesh(new T.CylinderGeometry(0.03, 0.03, 0.55, 4), new T.MeshBasicMaterial({ color: 0x5fae3c }), fl.length);
    var heads = new T.InstancedMesh(new T.IcosahedronGeometry(0.19, 0), new T.MeshBasicMaterial({ color: 0xffffff }), fl.length);
    fl.forEach(function (b, i) {
      var sc = 0.8 + R() * 0.7;
      d.rotation.set(0, R() * 6, 0); d.scale.setScalar(sc);
      d.position.set(b[0], b[1] + 0.27 * sc, b[2]); d.updateMatrix(); stems.setMatrixAt(i, d.matrix);
      d.position.set(b[0], b[1] + 0.6 * sc, b[2]); d.updateMatrix(); heads.setMatrixAt(i, d.matrix); heads.setColorAt(i, c.set(tones[b[3]]));
    });
    scene.add(stems, heads);

    // reeds and lily pads on the lake
    var pad = lam(0x58b947), reed = lam(0x4f9a3a);
    for (var lp = 0; lp < 30; lp++) {
      var la = R() * 6.28, lr = (0.35 + R() * 0.5) * LAKE.r, lx = LAKE.x + Math.cos(la) * lr, lz = LAKE.z + Math.sin(la) * lr;
      if (height(lx, lz) > LAKE.y - 0.2) continue;
      var o = add(new T.CircleGeometry(0.5 + R() * 0.4, 9, 0.4, 5.6), pad, lx, LAKE.y + 0.03, lz); o.rotation.x = -Math.PI / 2; o.rotation.z = R() * 6;
      if (lp % 3 === 0) add(new T.IcosahedronGeometry(0.2, 0), lam(lp % 2 ? 0xff8fbd : 0xffffff), lx, LAKE.y + 0.18, lz);
    }
    for (var rd = 0; rd < 110; rd++) {
      var ra = R() * 6.28, rx = LAKE.x + Math.cos(ra) * LAKE.r * (0.98 + R() * 0.2), rz = LAKE.z + Math.sin(ra) * LAKE.r * (0.98 + R() * 0.2), rh = height(rx, rz);
      if (rh < LAKE.y - 0.6 || rh > 2.6 || rockH(rx, rz) > 0) continue;
      add(new T.ConeGeometry(0.09, 1.5 + R(), 4), reed, rx, rh + 0.7, rz).rotation.z = (R() - 0.5) * 0.3;
    }

    // palms on the sand
    var frond = lam(0x4fb24a), ptrunk = lam(0xa9814f);
    for (var pm = 0; pm < 30; pm++) {
      var pa = pm / 30 * 6.28 + R() * 0.15, pr = coastR(pa) - 6 - R() * 7, px = Math.cos(pa) * pr, pz = Math.sin(pa) * pr;
      if (Math.abs(px) < 22 && pz > 100) continue;
      var pg = new T.Group(); pg.position.set(px, height(px, pz), pz); pg.rotation.set((R() - 0.5) * 0.3, R() * 6, (R() - 0.5) * 0.3); scene.add(pg);
      add(new T.CylinderGeometry(0.18, 0.3, 5.4, 6), ptrunk, 0, 2.7, 0, pg);
      for (var lf = 0; lf < 7; lf++) {
        var leaf2 = add(new T.ConeGeometry(0.55, 3.4, 4), frond, 0, 5.3, 0, pg);
        leaf2.scale.z = 0.25; leaf2.rotation.order = 'YXZ'; leaf2.rotation.y = lf / 7 * 6.28; leaf2.rotation.x = 1.25; leaf2.translateY(1.5);
      }
    }

    // boulders at the foot of the mountain
    var st1 = new T.MeshLambertMaterial({ color: 0xc3ae90, flatShading: true }), st2 = new T.MeshLambertMaterial({ color: 0x9aa3b2, flatShading: true });
    for (var bo = 0; bo < 80; bo++) {
      var ba = R() * 6.28, m2 = R() < 0.7 ? MT : MT2, br = m2.r * (0.96 + R() * 0.22), bx = m2.x + Math.cos(ba) * br, bz = m2.z + Math.sin(ba) * br;
      if (lakeD(bx, bz) < 1.3 || rockH(bx, bz) > 1.2 || !clearOfPlaces(bx, bz, 16)) continue;
      var bs = 1.0 + R() * 2.2, bm = add(new T.IcosahedronGeometry(1, 0), R() < 0.5 ? st1 : st2, bx, height(bx, bz) + bs * 0.3, bz);
      bm.scale.set(bs, bs * 0.75, bs * (0.8 + R() * 0.4)); bm.rotation.set(R() * 3, R() * 3, R() * 3);
    }

    // the pier in the south bay, and two sailing boats
    var pz0 = coastR(Math.PI / 2) - 2, plank = lam(0xc99a5b), pile = lam(0x8b5e3c);
    add(new T.BoxGeometry(3.2, 0.25, 30), plank, -24, 1.0, pz0 + 13);
    for (var pl = 0; pl < 6; pl++) { add(new T.CylinderGeometry(0.2, 0.2, 4, 6), pile, -25.5, -0.6, pz0 + 2 + pl * 5.2); add(new T.CylinderGeometry(0.2, 0.2, 4, 6), pile, -22.5, -0.6, pz0 + 2 + pl * 5.2); }
    [[-46, pz0 + 34, 0.5, 0xe8322c], [38, pz0 + 44, -0.7, 0x2d6fd6], [70, pz0 + 20, 0.9, 0xf2b01e]].forEach(function (b) {
      var bg = new T.Group(); bg.position.set(b[0], 0.1, b[1]); bg.rotation.y = b[2]; scene.add(bg);
      var hl = add(new T.SphereGeometry(1, 12, 8), lam(0xffffff), 0, 0.2, 0, bg); hl.scale.set(1.3, 0.7, 3.4);
      add(new T.BoxGeometry(2.3, 0.2, 5.6), lam(b[3]), 0, 0.55, 0, bg);
      add(new T.CylinderGeometry(0.08, 0.08, 7, 6), pile, 0, 4, 0.4, bg);
      var sail = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 7.2, 0.3, 0, 1.2, 0.3, 0, 1.2, -3.2, 0, 6.6, 0.6, 0, 1.2, 0.6, 0, 1.2, 2.6], 3)), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }));
      bg.add(sail); boats.push(bg);
    });

    var ly = height(LIGHT.x, LIGHT.z), lh = new T.Group();
    lh.position.set(LIGHT.x, ly, LIGHT.z); scene.add(lh);
    var red = lam(0xe2352f), wh = lam(0xffffff);
    for (var k2 = 0; k2 < 5; k2++) {
      var r0 = 2.0 - k2 * 0.22;
      add(new T.CylinderGeometry(r0 - 0.22, r0, 2.4, 16), k2 % 2 ? red : wh, 0, 1.2 + k2 * 2.4, 0, lh);
    }
    add(new T.CylinderGeometry(1.5, 1.5, 0.3, 16), red, 0, 12.15, 0, lh);
    add(new T.CylinderGeometry(0.8, 0.8, 1.5, 12), lam(0xfff3b0), 0, 13.0, 0, lh);
    add(new T.ConeGeometry(1.15, 1.3, 12), red, 0, 14.4, 0, lh);

    add(new T.TorusGeometry(2.6, 0.75, 6, 14), lam(0x7a5a36), SPIRE.x, height(SPIRE.x, SPIRE.z) + 0.5, SPIRE.z).rotation.x = Math.PI / 2;

    var kayak = new T.Group(), kx = 12, kz = coastR(Math.PI / 2) - 3;
    var hull = add(new T.SphereGeometry(1, 12, 8), lam(0xe8322c), 0, 0, 0, kayak); hull.scale.set(0.62, 0.34, 2.5);
    var seat = add(new T.SphereGeometry(1, 10, 6), lam(0x8e1512), 0, 0.2, 0, kayak); seat.scale.set(0.36, 0.12, 0.62);
    kayak.position.set(kx, height(kx, kz) + 0.3, kz); kayak.rotation.y = 0.6; scene.add(kayak);
  })();

  /* ---------- the old island's ground, the gate and the bridge ---------- */
  (function oldIsland() {
    var geo = new T.PlaneGeometry(210, 210, 120, 120); geo.rotateX(-Math.PI / 2); geo.translate(OLD.x, 0, OLD.z);
    var q = geo.attributes.position, col = new Float32Array(q.count * 3), c = new T.Color(), sand = new T.Color(0xf5e3ae), wet = new T.Color(0xe6d49c),
      grA = new T.Color(0x9cdc52), grB = new T.Color(0x7fcb45), path = new T.Color(0xf1e2b4), rock = new T.Color(0xa7aaa8), snow = new T.Color(0xffffff);
    for (var i = 0; i < q.count; i++) {
      var x = q.getX(i), z = q.getZ(i), h = oldH(x, z), r = Math.hypot(x - OLD.x, z - OLD.z);
      q.setY(i, h <= -9.9 ? -30 : h + 0.02);
      c.copy(wet).lerp(sand, ss(0.35, 1, h));
      if (h > 1.7) {
        c.lerp(grA, ss(1.7, 2.3, h)).lerp(grB, (0.5 + 0.5 * Math.sin(x * 0.11) * Math.sin(z * 0.13 + 2)) * ss(2.2, 2.4, h));
        var dx = x - BR.bx, dz = z - BR.bz, along = dx * BR.ux + dz * BR.uz, side = Math.abs(dx * BR.uz - dz * BR.ux);
        var onP = Math.max(1 - ss(3.0, 4.6, Math.abs(r - OLD.ring)), (1 - ss(2.6, 4, side)) * (along > -2 && r > OLD.ring ? 1 : 0));
        c.lerp(path, onP * 0.92 * (h < 4 ? 1 : 0));
        if (h > 5) c.lerp(rock, ss(5, 9, h)).lerp(snow, ss(12.5, 14, h));
      }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
    scene.add(new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true })));
    [[BR.bx + BR.ux * 7, BR.bz + BR.uz * 7], [BR.ax - BR.ux * 5, BR.az - BR.uz * 5]].forEach(function (gp) {
      var gate = new T.Group(); gate.position.set(gp[0], height(gp[0], gp[1]), gp[1]); gate.rotation.y = Math.atan2(BR.ux, BR.uz); scene.add(gate);
      add(new T.BoxGeometry(0.5, 5.4, 0.5), lam(0x9a6b3c), -3.2, 2.7, 0, gate); add(new T.BoxGeometry(0.5, 5.4, 0.5), lam(0x9a6b3c), 3.2, 2.7, 0, gate);
      add(new T.BoxGeometry(7.6, 0.4, 0.6), lam(0xe2352f), 0, 5.6, 0, gate);
    });
    var plank = lam(0xc99a5b), pile = lam(0x8b5e3c), mid = BR.len / 2, deck = add(new T.BoxGeometry(4.2, 0.25, BR.len + 8), plank, BR.ax + BR.ux * mid, 1.05, BR.az + BR.uz * mid);
    deck.rotation.y = Math.atan2(BR.ux, BR.uz);
    for (var s2 = 0; s2 <= BR.len; s2 += 7) for (var sd = -1; sd <= 1; sd += 2) {
      add(new T.CylinderGeometry(0.22, 0.22, 5, 6), pile, BR.ax + BR.ux * s2 - BR.uz * 2 * sd, -0.6, BR.az + BR.uz * s2 + BR.ux * 2 * sd);
      add(new T.BoxGeometry(0.16, 1.1, 0.16), pile, BR.ax + BR.ux * s2 - BR.uz * 2 * sd, 1.7, BR.az + BR.uz * s2 + BR.ux * 2 * sd);
    }
  })();

  /* ---------- the child ---------- */
  var kid = new T.Group(), parts = {};
  (function child() {
    var skin = lam(0xe8b48c), teal = lam(0x3f8f86), khaki = lam(0xd8c79a), hair = lam(0x1b1718);
    var body = new T.Group(); kid.add(body); parts.body = body;
    add(new T.CylinderGeometry(0.3, 0.34, 0.62, 10), teal, 0, 1.02, 0, body);
    add(new T.CylinderGeometry(0.35, 0.33, 0.3, 10), khaki, 0, 0.62, 0, body);
    add(new T.SphereGeometry(0.3, 14, 10), skin, 0, 1.6, 0, body);
    var h1 = add(new T.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 1.63, -0.03, body);
    h1.scale.set(1.05, 1.02, 1.08);
    var h2 = add(new T.CylinderGeometry(0.355, 0.37, 0.3, 14, 1, true, Math.PI * 0.62, Math.PI * 1.76), hair, 0, 1.5, -0.03, body);
    h2.material.side = T.DoubleSide;
    function limb(m, len, x, y, name) {
      var piv = new T.Group(); piv.position.set(x, y, 0); body.add(piv);
      add(new T.CylinderGeometry(0.085, 0.075, len, 8), m, 0, -len / 2, 0, piv);
      parts[name] = piv;
    }
    limb(skin, 0.5, -0.4, 1.27, 'armL'); limb(skin, 0.5, 0.4, 1.27, 'armR');
    limb(skin, 0.52, -0.15, 0.5, 'legL'); limb(skin, 0.52, 0.15, 0.5, 'legR');
    var sh = new T.Mesh(new T.CircleGeometry(0.5, 16), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04; kid.add(sh); parts.shadow = sh;
    kid.scale.setScalar(1.15);
    scene.add(kid);
  })();

  var P = { x: 0, z: coastR(Math.PI / 2) - 6, y: 0, face: Math.PI, yaw: 0, pitch: 0.2, dist: 11, swim: false, moving: 0, auto: null };
  var keys = {}, joy = { x: 0, y: 0 }, tAnim = 0;
  var api = {
    M: M, T: T, scene: scene, camera: camera, renderer: renderer, canvas: canvas, places: places, P: P, keys: keys, joy: joy,
    height: height, old: OLD, bridge: BR, RING: RING, start: { x: 0, z: coastR(Math.PI / 2) - 6 }, top: MT, lake: LAKE, labels: labels, STAGE_COLORS: STAGE_COLORS, onFrame: [], paused: false, labelTexture: labelTexture
  };

  function step(dt) {
    var mx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + joy.x;
    var mz = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y;
    var len = Math.hypot(mx, mz), dx = 0, dz = 0;
    if (len > 0.08) {
      P.auto = null;
      if (len > 1) { mx /= len; mz /= len; }
      var sn = Math.sin(P.yaw), cs = Math.cos(P.yaw);
      dx = mx * cs - mz * sn; dz = -mx * sn - mz * cs;
    } else if (P.auto) {
      var ax = P.auto.x - P.x, az = P.auto.z - P.z, ad = Math.hypot(ax, az);
      if (ad < 0.6) { var done = P.auto.done; P.auto = null; if (done) done(); } else { dx = ax / ad; dz = az / ad; }
    }
    var sp = Math.hypot(dx, dz);
    P.moving = sp;
    if (sp > 0) {
      var sl = slopeAt(P.x, P.z), v = (P.swim ? 8 : 13) / (1 + Math.max(0, sl - 0.5) * 1.1) * (P.auto ? 1.6 : 1);
      var nx = P.x + dx * v * dt, nz = P.z + dz * v * dt;
      if (Math.hypot(nx, nz) < 520) {
        var hit = false;
        for (var i = 0; i < places.length; i++) {
          var p = places[i], lx = nx - p.x, lz = nz - p.z;
          if (Math.abs(lx) < 20 && Math.abs(lz) < 20) {
            var c = Math.cos(p.rot), s = Math.sin(p.rot), qx = lx * c - lz * s, qz = lx * s + lz * c;
            if (Math.abs(qx) < p.hw && qz > p.zb && qz < p.zf) { hit = true; break; }
          }
        }
        if (!hit) { P.x = nx; P.z = nz; }
        else if (P.auto) {
          // step sideways round the footprint, on the side that brings the goal closer
          var ox = P.x - p.x, oz = P.z - p.z, ol = Math.hypot(ox, oz) || 1, sx = -oz / ol, sz = ox / ol;
          if (sx * (P.auto.x - P.x) + sz * (P.auto.z - P.z) < 0) { sx = -sx; sz = -sz; }
          P.x += (sx + ox / ol * 0.35) * v * dt; P.z += (sz + oz / ol * 0.35) * v * dt;
        }
      }
      var want = Math.atan2(dx, dz), df = Math.atan2(Math.sin(want - P.face), Math.cos(want - P.face));
      P.face += df * Math.min(1, dt * 12);
    }
    var h = height(P.x, P.z);
    var wy = waterY(P.x, P.z);
    P.swim = h < wy - 0.85;
    var ty = P.swim ? wy - 0.95 : h;
    P.y += (ty - P.y) * Math.min(1, dt * 14);
    kid.position.set(P.x, P.y, P.z); kid.rotation.y = P.face;
    tAnim += dt * (sp > 0 ? 11 : 2.2);
    var sw = sp > 0 ? Math.sin(tAnim) : 0, climb = !P.swim && slopeAt(P.x, P.z) > 1.1;
    parts.body.rotation.x = P.swim ? 1.35 : (climb ? -0.45 : sp * 0.14);
    parts.body.position.y = P.swim ? 0.55 : (sp > 0 ? Math.abs(Math.sin(tAnim)) * 0.07 : Math.sin(tAnim) * 0.012);
    parts.shadow.visible = !P.swim;
    if (P.swim || climb) {
      parts.armL.rotation.x = -2.6 + sw * 0.9; parts.armR.rotation.x = -2.6 - sw * 0.9;
      parts.legL.rotation.x = sw * 0.5; parts.legR.rotation.x = -sw * 0.5;
    } else {
      parts.armL.rotation.x = sw * 0.95; parts.armR.rotation.x = -sw * 0.95;
      parts.legL.rotation.x = -sw * 0.85; parts.legR.rotation.x = sw * 0.85;
    }
    parts.armL.rotation.z = -0.12; parts.armR.rotation.z = 0.12;
  }

  var camPos = new T.Vector3(), look = new T.Vector3(), camInit = false;
  function placeCamera(dt) {
    var cp = Math.cos(P.pitch), d = P.dist, cx = P.bird ? P.bird.x : P.x, cz = P.bird ? P.bird.z : P.z, cy = P.bird ? 0 : P.y;
    var tx = cx + Math.sin(P.yaw) * cp * d, tz = cz + Math.cos(P.yaw) * cp * d, ty = cy + 1.9 + Math.sin(P.pitch) * d;
    var g = height(tx, tz) + 1.0;
    if (ty < g) ty = g; if (ty < 0.7) ty = 0.7;
    if (!camInit) { camPos.set(tx, ty, tz); camInit = true; } else camPos.lerp(look.set(tx, ty, tz), Math.min(1, dt * 9));
    camera.position.copy(camPos);
    camera.lookAt(cx, cy + 1.9, cz);
  }

  function size() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w < h ? 62 : 52; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', size); size();

  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (!api.paused) step(dt);
    placeCamera(dt);
    seaU.time.value = now / 1000;
    for (var b = 0; b < boats.length; b++) { boats[b].position.y = 0.1 + Math.sin(now / 900 + b * 2) * 0.12; boats[b].rotation.z = Math.sin(now / 1300 + b) * 0.05; }
    for (var i = 0; i < labels.length; i++) {
      var sp = labels[i], dd = Math.hypot(sp.position.x - P.x, sp.position.z - P.z);
      sp.visible = dd < 95 && P.y < 12;
    }
    for (var k = 0; k < api.onFrame.length; k++) api.onFrame[k](dt, now);
    renderer.render(scene, camera);
  }
  api.size = size;
  window.MW2 = api;
  requestAnimationFrame(frame);
  var boot = $('boot'); if (boot) boot.hidden = true;
})();
