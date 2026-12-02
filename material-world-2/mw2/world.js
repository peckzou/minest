/* Minest · 我的物质世界博览会 2.0 — the island, in the look of Marble (withmarble.com): a deep blue sea with
   turquoise shallows, a smooth grey spire, lime grass, round trees, a striped lighthouse, thatched huts and
   market stalls, and a child who runs, climbs and swims. Reads the 1.0 data and models; changes nothing in 1.0. */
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

  /* ---------- the ground ---------- */
  var SPIRE = { x: -6, z: -6, r: 34, h: 76 };
  var LIGHT = { x: 108, z: 44 };
  var RING = 63;
  function coastR(a) { return 96 + 11 * Math.sin(3 * a + 1) + 6 * Math.sin(5 * a + 2.3) + 3.5 * Math.sin(9 * a + 0.7); }
  function height(x, z) {
    var r = Math.hypot(x, z), a = Math.atan2(z, x), d = coastR(a) - r, h;
    if (d < 0) h = Math.max(-10, d * 0.17);
    else h = 2.4 * ss(0, 15, d) + 0.8 * ss(16, 40, d) * (0.5 + 0.5 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06));
    var t = 1 - Math.hypot(x - SPIRE.x, z - SPIRE.z) / SPIRE.r;
    if (t > 0) h += Math.min(Math.pow(t, 1.3) * 100, SPIRE.h);
    var dl = Math.hypot(x - LIGHT.x, z - LIGHT.z);
    if (dl < 13) h = Math.max(h, -10 + 12.6 * ss(13, 4, dl));
    return h;
  }
  function slopeAt(x, z) { return Math.hypot(height(x + 0.6, z) - height(x - 0.6, z), height(x, z + 0.6) - height(x, z - 0.6)) / 1.2; }

  (function ground() {
    var N = 240, S = 300, geo = new T.PlaneGeometry(S, S, N, N);
    geo.rotateX(-Math.PI / 2);
    var p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color();
    var sandWet = new T.Color(0xe6d49c), sand = new T.Color(0xf5e3ae), grassA = new T.Color(0x9cdc52), grassB = new T.Color(0x7fcb45),
      rock = new T.Color(0xa7aaa8), rockD = new T.Color(0x8d918f), path = new T.Color(0xf1e2b4);
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), z = p.getZ(i), h = height(x, z), r = Math.hypot(x, z);
      p.setY(i, h);
      var sl = slopeAt(x, z);
      if (h < 0.35) c.copy(sandWet);
      else if (h < 1.7) c.copy(sandWet).lerp(sand, ss(0.35, 1.0, h));
      else {
        c.copy(grassA).lerp(grassB, 0.5 + 0.5 * Math.sin(x * 0.11) * Math.sin(z * 0.13 + 2));
        if (h < 2.3) c.lerp(sand, 1 - ss(1.7, 2.3, h));
        var onPath = (1 - ss(2.2, 3.6, Math.abs(r - RING))) * (h < 6 ? 1 : 0);
        var spoke = (1 - ss(2.0, 3.2, Math.abs(x))) * (z > RING - 2 && z < 96 ? 1 : 0);
        c.lerp(path, Math.max(onPath, spoke) * 0.92);
      }
      if (sl > 0.75 && h > 2) c.lerp(h > 30 ? rock : rockD, ss(0.75, 1.3, sl)).lerp(rock, 0.4);
      if (Math.hypot(x - LIGHT.x, z - LIGHT.z) < 13 && h > -3) c.copy(rockD).lerp(rock, ss(-2, 2.5, h));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    scene.add(new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true })));
  })();

  /* ---------- the sea: deep blue, turquoise where it is shallow, a white line where it meets the sand ---------- */
  var seaU = { time: { value: 0 }, tD: { value: null } };
  (function sea() {
    var n = 512, data = new Uint8Array(n * n * 4);
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var h = height((i / (n - 1) - 0.5) * 512, (j / (n - 1) - 0.5) * 512);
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
        '  vec2 uv = clamp(vW.xz / 512.0 + 0.5, 0.0, 1.0);',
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

  /* ---------- the places: a thatched hut for each of the 20 houses, a market stall for each of the 24 racks ---------- */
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
    var slots = [], NO = 26, NI = 18, gap = 0.26, a0 = Math.PI / 2 + gap / 2, span = Math.PI * 2 - gap;
    for (var i = 0; i < NO; i++) slots.push({ a: a0 + (i + 0.5) / NO * span, r: RING + 11.5, out: true });
    for (var k = 0; k < NI; k++) slots.push({ a: a0 + (k + 0.5) / NI * span, r: RING - 11.5, out: false });
    slots.sort(function (p, q) { return p.a - q.a; });
    list.forEach(function (p, i2) {
      var sl = slots[i2];
      p.x = Math.cos(sl.a) * sl.r; p.z = Math.sin(sl.a) * sl.r; p.y = height(p.x, p.z);
      // the open front (+z in the place's own frame) looks at the path
      var fx = sl.out ? -Math.cos(sl.a) : Math.cos(sl.a), fz = sl.out ? -Math.sin(sl.a) : Math.sin(sl.a);
      p.rot = Math.atan2(fx, fz); p.fx = fx; p.fz = fz;
      p.things = M.THINGS.filter(function (t) { return p.kind === 'brand' ? t.brand === p.id : (!t.brand && t.rack === p.id); });
      places.push(p);
    });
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
    add(G.counter, wood, 0, 0.95, 3.3, g);
    add(G.step, wood, 0, 1.55, 2.2, g);
    [[-3.3, 3.9], [3.3, 3.9], [-3.3, 2.7], [3.3, 2.7]].forEach(function (q) { add(G.leg, woodD, q[0], 0.45, q[1], g); });
    [[-3.4, 1.8], [3.4, 1.8]].forEach(function (q) { var l = add(G.leg, woodD, q[0], 0.75, q[1], g); l.scale.y = 1.5; });
    var aw = add(G.awning, new T.MeshLambertMaterial({ map: stripes(p.kind === 'brand' ? p.color : p.color) }), 0, 3.55, 3.1, g);
    aw.rotation.x = 0.2;
    add(G.post, woodD, -3.9, 1.6, 4.5, g); add(G.post, woodD, 3.9, 1.6, 4.5, g);
    if (p.kind === 'brand') {
      add(G.wall, white, 0, 1.55, -1.6, g);
      add(G.roof, thatch, 0, 4.7, -1.6, g);
      add(G.roof2, thatchD, 0, 6.2, -1.6, g);
      add(G.door, dark, 0, 1.1, 1.75, g);
    } else {
      add(G.back, woodD, 0, 2.2, 1.5, g);
      add(G.post, woodD, -3.9, 1.8, 1.5, g); add(G.post, woodD, 3.9, 1.8, 1.5, g);
      add(G.crate, wood, -4.9, 0.4, 2.6, g).rotation.y = 0.3; add(G.crate, woodD, 4.9, 0.4, 3.2, g).rotation.y = -0.4;
    }
    var tex = labelTexture(p.name, STAGE_COLORS[p.stage]);
    var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false }));
    sp.scale.set(1.35 * tex.userData.ratio, 1.35, 1);
    sp.position.set(p.x + p.fx * 3, p.y + (p.kind === 'brand' ? 7.9 : 5.3), p.z + p.fz * 3);
    sp.renderOrder = 5; scene.add(sp); p.label = sp; labels.push(sp);
    p.slots = [];
    for (var i = 0; i < 10; i++) p.slots.push({ x: -2.9 + (i % 5) * 1.45, y: i < 5 ? 1.03 : 1.63, z: i < 5 ? 3.35 : 2.2 });
  });

  /* ---------- trees, grass, the lighthouse, the nest, a red kayak ---------- */
  function clearOfPlaces(x, z, d) { for (var i = 0; i < places.length; i++) if (Math.hypot(places[i].x - x, places[i].z - z) < d) return false; return true; }
  (function nature() {
    var R = rnd(42), spots = [], pines = [];
    for (var n = 0; n < 2600 && spots.length < 150; n++) {
      var x = (R() - 0.5) * 230, z = (R() - 0.5) * 230, h = height(x, z), r = Math.hypot(x, z);
      if (h < 2.2 || h > 9 || slopeAt(x, z) > 0.5 || Math.abs(r - RING) < 5.5 || !clearOfPlaces(x, z, 9.5) || (Math.abs(x) < 6 && z > 50)) continue;
      if (Math.hypot(x - SPIRE.x, z - SPIRE.z) < 44 && R() < 0.6) pines.push([x, h, z, 0.8 + R() * 0.9]); else spots.push([x, h, z, 0.8 + R() * 0.7]);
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
    for (var m = 0; m < 60000 && blades.length < 5200; m++) {
      var gx = (R() - 0.5) * 220, gz = (R() - 0.5) * 220, gh = height(gx, gz);
      if (gh < 2.25 || slopeAt(gx, gz) > 0.6 || Math.abs(Math.hypot(gx, gz) - RING) < 3.4 || !clearOfPlaces(gx, gz, 6)) continue;
      blades.push([gx, gh, gz]);
    }
    var grass = new T.InstancedMesh(new T.ConeGeometry(0.11, 0.62, 3), new T.MeshBasicMaterial({ color: 0xffffff }), blades.length);
    blades.forEach(function (b, i) {
      d.position.set(b[0], b[1] + 0.25, b[2]); d.rotation.set((R() - 0.5) * 0.5, R() * 6, (R() - 0.5) * 0.5); d.scale.set(1, 0.7 + R() * 1.1, 1); d.updateMatrix();
      grass.setMatrixAt(i, d.matrix); grass.setColorAt(i, c.set(R() < 0.5 ? 0xa9e85a : 0x86d246));
    });
    scene.add(grass);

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

    var kayak = new T.Group(), kx = 9, kz = coastR(Math.PI / 2) - 3;
    var hull = add(new T.SphereGeometry(1, 12, 8), lam(0xe8322c), 0, 0, 0, kayak); hull.scale.set(0.62, 0.34, 2.5);
    var seat = add(new T.SphereGeometry(1, 10, 6), lam(0x8e1512), 0, 0.2, 0, kayak); seat.scale.set(0.36, 0.12, 0.62);
    kayak.position.set(kx, height(kx, kz) + 0.3, kz); kayak.rotation.y = 0.6; scene.add(kayak);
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
    height: height, STAGE_COLORS: STAGE_COLORS, onFrame: [], paused: false, labelTexture: labelTexture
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
      var sl = slopeAt(P.x, P.z), v = (P.swim ? 6.5 : 10.5) / (1 + Math.max(0, sl - 0.5) * 1.1) * (P.auto ? 1.6 : 1);
      var nx = P.x + dx * v * dt, nz = P.z + dz * v * dt;
      if (Math.hypot(nx, nz) < 330) {
        var hit = false;
        for (var i = 0; i < places.length; i++) {
          var p = places[i], lx = nx - p.x, lz = nz - p.z;
          if (Math.abs(lx) < 6 && Math.abs(lz) < 6) {
            var c = Math.cos(p.rot), s = Math.sin(p.rot), qx = lx * c - lz * s, qz = lx * s + lz * c;
            if (Math.abs(qx) < 4.1 && qz > -5.2 && qz < 4.3) { hit = true; break; }
          }
        }
        if (!hit || P.auto) { P.x = nx; P.z = nz; }
      }
      var want = Math.atan2(dx, dz), df = Math.atan2(Math.sin(want - P.face), Math.cos(want - P.face));
      P.face += df * Math.min(1, dt * 12);
    }
    var h = height(P.x, P.z);
    P.swim = h < -0.85;
    var ty = P.swim ? -0.95 : h;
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
    var cp = Math.cos(P.pitch), d = P.dist;
    var tx = P.x + Math.sin(P.yaw) * cp * d, tz = P.z + Math.cos(P.yaw) * cp * d, ty = P.y + 1.9 + Math.sin(P.pitch) * d;
    var g = height(tx, tz) + 1.0;
    if (ty < g) ty = g; if (ty < 0.7) ty = 0.7;
    if (!camInit) { camPos.set(tx, ty, tz); camInit = true; } else camPos.lerp(look.set(tx, ty, tz), Math.min(1, dt * 9));
    camera.position.copy(camPos);
    camera.lookAt(P.x, P.y + 1.9, P.z);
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
    for (var i = 0; i < labels.length; i++) {
      var sp = labels[i], dd = Math.hypot(sp.position.x - P.x, sp.position.z - P.z);
      sp.visible = dd < 70 && P.y < 12;
    }
    for (var k = 0; k < api.onFrame.length; k++) api.onFrame[k](dt, now);
    renderer.render(scene, camera);
  }
  api.size = size;
  window.MW2 = api;
  requestAnimationFrame(frame);
  var boot = $('boot'); if (boot) boot.hidden = true;
})();
