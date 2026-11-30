/* Minest · 我的物质世界 — the island. A round disc of sea with a soft low-poly island on it, in the manner of the
   Marble island: a target pin over every thing, and under the disc a thread from each thing down to every idea it
   can teach, coloured by subject; ideas are shared, so the threads make a web. Eight brand houses stand in a ring
   (open pavilions, each brand's things on plinths inside); the other things stand along the coast in the order life
   brings them. Tap a pin, a house or a dot; drag to turn; pinch or wheel to zoom. */
(function () {
  'use strict';
  var M = window.MaterialWorld, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var reduced = false; try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var canvas = $('gl'), renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { document.body.classList.add('no-gl'); listAll(); return; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 1, 900);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe9dcc4, 0.86));
  var sun = new THREE.DirectionalLight(0xfff4e0, 0.72); sun.position.set(60, 110, 50); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  var sc = sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 260; sc.updateProjectionMatrix(); sun.shadow.bias = -0.0008; scene.add(sun);
  var world = new THREE.Group(); scene.add(world);
  function mat(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.82, metalness: 0, flatShading: true }, o || {})); }
  function mesh(g, m, x, y, z, parent) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; (parent || world).add(o); return o; }
  function rnd(seed) { var a = seed | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---- the disc: sea on top, a sand-coloured rim
  var R = 62;
  mesh(new THREE.CylinderGeometry(R, R, 2.2, 96), mat(0xe9d9b6, { flatShading: false }), 0, -1.3, 0).castShadow = false;
  var sea = mesh(new THREE.CylinderGeometry(R - 0.5, R - 0.5, 0.5, 96), mat(0x3f9db8, { flatShading: false, roughness: 0.45 }), 0, -0.05, 0); sea.castShadow = false;
  // ---- the island: a soft outline, sand under grass, a mountain in the middle
  function blob(r, wob, seed, n) { var s = new THREE.Shape(), q = rnd(seed), ph = [q() * 6, q() * 6, q() * 6]; for (var i = 0; i <= (n || 72); i++) { var a = i / (n || 72) * Math.PI * 2, rr = r + Math.sin(a * 3 + ph[0]) * wob + Math.sin(a * 5 + ph[1]) * wob * 0.6 + Math.sin(a * 9 + ph[2]) * wob * 0.3; if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return s; }
  function slab(shape, h, colour, y) { var g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelThickness: h * 0.45, bevelSize: h * 0.9, bevelSegments: 3, curveSegments: 12 }); g.rotateX(-Math.PI / 2); return mesh(g, mat(colour, { flatShading: false }), 0, y, 0); }
  slab(blob(52, 2.2, 7), 0.5, 0xf3e6bf, 0.2); slab(blob(49, 2.4, 7), 0.7, 0xb9dd8a, 0.55); slab(blob(20, 2.2, 11), 0.8, 0x9fd07a, 1.1);
  var mq = rnd(3);
  [[0, 0, 9, 17, 0xcdbfae], [5, 3, 6, 10, 0xd8cbb9], [-5, 2, 5, 8, 0xc4b6a4], [1, -5, 5, 7, 0xd2c5b3]].forEach(function (p) { var c = mesh(new THREE.ConeGeometry(p[2], p[3], 7, 3), mat(p[4]), p[0], 1.8 + p[3] / 2, p[1]); var pos = c.geometry.attributes.position; for (var i = 0; i < pos.count; i++) if (pos.getY(i) < p[3] / 2 - 0.1) { pos.setX(i, pos.getX(i) * (0.85 + mq() * 0.35)); pos.setZ(i, pos.getZ(i) * (0.85 + mq() * 0.35)); } c.geometry.computeVertexNormals(); });
  mesh(new THREE.ConeGeometry(2.6, 4.6, 7), mat(0xffffff), 0, 17.2, 0);
  function tree(x, z, s, kind) { var g = new THREE.Group(); g.position.set(x, 1.5, z); g.scale.setScalar(s); world.add(g); mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.1, 6), mat(0x9b6b43), 0, 0.55, 0, g); if (kind) { mesh(new THREE.ConeGeometry(0.95, 1.6, 7), mat(0x4f9d5b), 0, 1.7, 0, g); mesh(new THREE.ConeGeometry(0.7, 1.2, 7), mat(0x5fb06a), 0, 2.5, 0, g); } else mesh(new THREE.IcosahedronGeometry(1, 0), mat(kind === 0 ? 0x6fbf5f : 0xf2a65a), 0, 1.75, 0, g); }
  var L = M.layout(), tq = rnd(21);
  for (var ti = 0; ti < 150; ti++) { var ta = tq() * Math.PI * 2, tr = 11 + tq() * 37, tx = Math.cos(ta) * tr, tz = Math.sin(ta) * tr, ok = true; Object.keys(L.things).forEach(function (k) { if (Math.hypot(L.things[k].x - tx, L.things[k].z - tz) < 3) ok = false; }); Object.keys(L.houses).forEach(function (k) { var hh = L.houses[k]; if (Math.hypot(hh.x - tx, hh.z - tz) < 7.5 || Math.hypot(hh.x + Math.cos(hh.a) * 9 - tx, hh.z + Math.sin(hh.a) * 9 - tz) < 9) ok = false; }); /* nothing grows in front of a house: its front is seen from the sea */ if (ok) tree(tx, tz, 0.7 + tq() * 0.7, tq() < 0.3 ? 1 : tq() < 0.9 ? 0 : 2); }

  // ---- the things, small and whole: a few simple solids each
  function thingModel(t) {
    var g = new THREE.Group(), c = new THREE.Color(t.color), m = mat(c), dark = mat(0x2b2f38), white = mat(0xfaf8f2), s = t.shape;
    function b(w, h, d, x, y, z, mm) { return mesh(new THREE.BoxGeometry(w, h, d), mm || m, x, y, z, g); }
    function cy(r0, r1, h, x, y, z, mm, seg) { return mesh(new THREE.CylinderGeometry(r0, r1, h, seg || 16), mm || m, x, y, z, g); }
    function wheel(x, y, z, r) { var w = cy(r, r, 0.14, x, y, z, dark, 14); w.rotation.x = Math.PI / 2; return w; }
    function lathe(pts, mm, seg) { return mesh(new THREE.LatheGeometry(pts.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), seg || 28), mm, 0, 0, 0, g); }
    function screen(w, h, draw) { var cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w); var x = cv.getContext('2d'); draw(x, cv.width, cv.height); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }); }
    function icons(x, W, H, cols, rows) { var gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#5aa9ff'); gr.addColorStop(1, '#b06cf0'); x.fillStyle = gr; x.fillRect(0, 0, W, H); var cs = ['#ff5a5f', '#ffd23f', '#3ddc97', '#fff', '#ff9f1c', '#2ec4b6'], sz = W / (cols * 1.6); for (var r = 0; r < rows; r++) for (var c2 = 0; c2 < cols; c2++) { x.fillStyle = cs[(r * 3 + c2) % cs.length]; x.fillRect((c2 + 0.5) * W / cols - sz / 2, H * 0.1 + r * sz * 1.6, sz, sz); } }
    var alu = mat(0xd5d8dd, { metalness: 0.75, roughness: 0.28, flatShading: false }), gloss = function (col) { return mat(col, { roughness: 0.25, metalness: 0.1, flatShading: false }); };
    if (t.id === 'iphone') { var ip = new THREE.Group(); g.add(ip); ip.position.y = 0.55; ip.rotation.x = -0.22; mesh(new THREE.BoxGeometry(0.5, 1, 0.06), gloss(0x1c1c1e), 0, 0, 0, ip); mesh(new THREE.PlaneGeometry(0.45, 0.95), screen(0.45, 0.95, function (x, W, H) { icons(x, W, H, 4, 5); }), 0, 0, 0.032, ip).castShadow = false; b(0.3, 0.05, 0.2, 0, 0.03, -0.12, white); return g; }
    if (t.id === 'macbook') { b(1.2, 0.045, 0.8, 0, 0.025, 0, alu); b(0.4, 0.004, 0.24, 0, 0.05, 0.22, mat(0xc4c8ce, { flatShading: false })); b(1.02, 0.004, 0.36, 0, 0.05, -0.12, dark); var lg = new THREE.Group(); lg.position.set(0, 0.05, -0.4); lg.rotation.x = -0.24; g.add(lg); mesh(new THREE.BoxGeometry(1.2, 0.78, 0.03), alu, 0, 0.39, 0, lg); mesh(new THREE.PlaneGeometry(1.12, 0.7), screen(1.12, 0.7, function (x, W, H) { var gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#ff9a5a'); gr.addColorStop(0.5, '#d94f7a'); gr.addColorStop(1, '#4b3fb3'); x.fillStyle = gr; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(W * 0.16, H * 0.14, W * 0.46, H * 0.5); x.fillStyle = '#d9dde3'; x.fillRect(W * 0.16, H * 0.14, W * 0.46, H * 0.07); }), 0, 0.39, 0.017, lg).castShadow = false; return g; }
    if (t.id === 'airpods') { mesh(new THREE.BoxGeometry(0.62, 0.5, 0.26), gloss(0xffffff), 0, 0.26, 0, g); b(0.62, 0.012, 0.262, 0, 0.36, 0, mat(0xd8dade, { flatShading: false })); [-0.5, 0.5].forEach(function (sx) { var bud = new THREE.Group(); bud.position.set(sx * 1.1, 0.02, 0.1); bud.rotation.z = sx * 0.5; g.add(bud); mesh(new THREE.SphereGeometry(0.11, 14, 10), gloss(0xffffff), 0, 0.34, 0, bud); mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 10), gloss(0xffffff), 0, 0.16, 0, bud); }); return g; }
    if (t.id === 'applewatch') { var band = mesh(new THREE.TorusGeometry(0.34, 0.09, 8, 28), mat(0xf2762e, { flatShading: false }), 0, 0.44, 0, g); band.scale.set(1, 1.15, 1.7); band.rotation.y = Math.PI / 2; mesh(new THREE.BoxGeometry(0.44, 0.52, 0.14), gloss(0x2b2f38), 0, 0.46, 0.36, g); mesh(new THREE.PlaneGeometry(0.36, 0.44), screen(0.36, 0.44, function (x, W, H) { x.fillStyle = '#05070b'; x.fillRect(0, 0, W, H); [['#ff375f', 0.42], ['#a3f000', 0.31], ['#00e5ff', 0.2]].forEach(function (q) { x.strokeStyle = q[0]; x.lineWidth = W * 0.085; x.lineCap = 'round'; x.beginPath(); x.arc(W / 2, H / 2, W * q[1], -1.57, 3.3); x.stroke(); }); }), 0, 0.46, 0.432, g).castShadow = false; return g; }
    if (t.id === 'coke') { lathe([[0, 0.04], [0.2, 0.04], [0.23, 0.1], [0.22, 0.3], [0.17, 0.46], [0.22, 0.62], [0.23, 0.78], [0.15, 0.98], [0.08, 1.12], [0.075, 1.18], [0, 1.18]], mat(0x2a120a, { flatShading: false, roughness: 0.3 })); lathe([[0, 0], [0.25, 0], [0.28, 0.08], [0.26, 0.3], [0.2, 0.46], [0.26, 0.62], [0.27, 0.8], [0.18, 1.02], [0.105, 1.2], [0.1, 1.4], [0.12, 1.41]], new THREE.MeshStandardMaterial({ color: 0xbfe6d8, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1 })).castShadow = false; cy(0.275, 0.262, 0.17, 0, 0.71, 0, gloss(0xe0222b), 28); cy(0.125, 0.125, 0.07, 0, 1.44, 0, gloss(0xe0222b), 18); return g; }
    if (t.id === 'can') { lathe([[0, 0], [0.2, 0], [0.26, 0.05], [0.26, 0.78], [0.21, 0.86], [0.21, 0.88], [0, 0.88]], gloss(0xe0222b)); cy(0.262, 0.262, 0.2, 0, 0.42, 0, gloss(0xffffff), 28); cy(0.2, 0.2, 0.01, 0, 0.885, 0, alu, 20); b(0.1, 0.012, 0.05, 0, 0.895, 0.06, alu); return g; }
    if (t.id === 'model3') {
      var body = new THREE.Shape(); [[-1.05, 0.2], [-1.06, 0.42], [-0.96, 0.52], [-0.62, 0.58], [-0.3, 0.84], [0.28, 0.86], [0.66, 0.66], [1.0, 0.56], [1.06, 0.4], [1.04, 0.2]].forEach(function (q, i) { if (i) body.lineTo(q[0], q[1]); else body.moveTo(q[0], q[1]); });
      var bg = new THREE.ExtrudeGeometry(body, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3 }); bg.translate(0, 0, -0.4); mesh(bg, gloss(t.color), 0, 0, 0, g);
      var cab = new THREE.Shape(); [[-0.56, 0.6], [-0.28, 0.82], [0.26, 0.84], [0.6, 0.66]].forEach(function (q, i) { if (i) cab.lineTo(q[0], q[1]); else cab.moveTo(q[0], q[1]); }); var cg = new THREE.ExtrudeGeometry(cab, { depth: 0.94, bevelEnabled: false }); cg.translate(0, 0.005, -0.47); mesh(cg, mat(0x18222c, { roughness: 0.15, flatShading: false }), 0, 0, 0, g);
      [[-0.66, 1], [0.66, 1], [-0.66, -1], [0.66, -1]].forEach(function (q) { var w = cy(0.22, 0.22, 0.16, q[0], 0.22, q[1] * 0.44, mat(0x17181b, { flatShading: false }), 20); w.rotation.x = Math.PI / 2; var hb = cy(0.12, 0.12, 0.17, q[0], 0.22, q[1] * 0.445, alu, 12); hb.rotation.x = Math.PI / 2; });
      [-1, 1].forEach(function (sd) { b(0.03, 0.06, 0.2, 1.07, 0.46, sd * 0.28, mat(0xffffff, { emissive: 0xfff2c0 })); b(0.03, 0.05, 0.3, -1.08, 0.48, sd * 0.24, mat(0xff2a2a, { emissive: 0x7a0000 })); });
      return g; }
    if (t.id === 'charger') { mesh(new THREE.BoxGeometry(0.42, 1.7, 0.24), gloss(0xffffff), 0, 0.85, 0, g); b(0.2, 1.1, 0.02, 0, 1.0, 0.125, gloss(0xd6303a)); b(0.44, 0.1, 0.26, 0, 0.05, 0, dark); b(0.07, 0.5, 0.07, 0.3, 0.75, 0.06, dark); return g; }
    if (s === 'box') b(0.9, 0.7, 0.7, 0, 0.35, 0);
    else if (s === 'bottle') { cy(0.26, 0.3, 0.8, 0, 0.4, 0); cy(0.12, 0.26, 0.3, 0, 0.95, 0); cy(0.13, 0.13, 0.14, 0, 1.17, 0, t.id === 'coke' ? mat(0xd6303a) : white); }
    else if (s === 'can') { cy(0.26, 0.26, 0.8, 0, 0.4, 0); cy(0.22, 0.26, 0.06, 0, 0.83, 0, mat(0xcfd4da)); }
    else if (s === 'ball') mesh(new THREE.IcosahedronGeometry(0.42, 1), m, 0, 0.42, 0, g);
    else if (s === 'bed') { b(1.3, 0.22, 0.8, 0, 0.3, 0, white); b(1.4, 0.16, 0.9, 0, 0.12, 0); b(0.1, 0.7, 0.9, -0.68, 0.35, 0); b(0.34, 0.12, 0.5, -0.4, 0.47, 0, mat(0xdfe9f2)); }
    else if (s === 'cart') { b(0.9, 0.34, 0.5, 0, 0.5, 0); b(0.08, 0.5, 0.08, -0.4, 0.85, 0, dark); wheel(-0.32, 0.18, 0.28, 0.18); wheel(0.32, 0.18, 0.28, 0.18); wheel(-0.32, 0.18, -0.28, 0.18); wheel(0.32, 0.18, -0.28, 0.18); }
    else if (s === 'chair') { b(0.6, 0.1, 0.6, 0, 0.45, 0); b(0.6, 0.6, 0.1, 0, 0.8, -0.25); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b(0.08, 0.45, 0.08, q[0] * 0.24, 0.22, q[1] * 0.24); }); }
    else if (s === 'brick') { b(1, 0.42, 0.5, 0, 0.21, 0); for (var i = 0; i < 4; i++) cy(0.09, 0.09, 0.1, -0.36 + i * 0.24, 0.47, 0.12 * (i % 2 ? 1 : -1), m, 10); b(0.5, 0.42, 0.5, 0.2, 0.63, 0, mat(0xf6c81e)); }
    else if (s === 'book') { b(0.75, 0.16, 1, 0, 0.1, 0); b(0.7, 0.1, 0.94, 0.02, 0.1, 0, white); b(0.75, 0.04, 1, 0, 0.19, 0); }
    else if (s === 'stick') { var st = cy(0.07, 0.07, 1.3, 0, 0.5, 0, m, 8); st.rotation.z = 0.5; var tip = cy(0.0, 0.07, 0.2, -0.36, 1.16, 0, dark, 8); tip.rotation.z = 0.5; }
    else if (s === 'cup') { cy(0.3, 0.24, 0.6, 0, 0.3, 0); var hd = mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 12), m, 0.32, 0.32, 0, g); }
    else if (s === 'shoe') { b(1, 0.14, 0.4, 0, 0.07, 0, white); b(0.9, 0.26, 0.38, -0.03, 0.26, 0); b(0.42, 0.26, 0.36, -0.26, 0.5, 0); }
    else if (s === 'watch') { b(0.2, 0.06, 1.1, 0, 0.05, 0, dark); b(0.42, 0.14, 0.46, 0, 0.1, 0); b(0.34, 0.02, 0.38, 0, 0.18, 0, mat(0x7fd0ff, { emissive: 0x1b4a66 })); }
    else if (s === 'console') { b(0.9, 0.5, 0.08, 0, 0.5, 0, dark); b(0.2, 0.5, 0.1, -0.56, 0.5, 0, mat(0x21b6e0)); b(0.2, 0.5, 0.1, 0.56, 0.5, 0); b(0.5, 0.2, 0.3, 0, 0.1, 0, dark); }
    else if (s === 'phone') { var ph = b(0.46, 0.9, 0.06, 0, 0.5, 0); ph.rotation.x = -0.25; var scn = b(0.4, 0.82, 0.02, 0, 0.5, 0.04, mat(0x7fd0ff, { emissive: 0x1b4a66 })); scn.rotation.x = -0.25; }
    else if (s === 'laptop') { b(1, 0.05, 0.7, 0, 0.03, 0); var lid = b(1, 0.66, 0.04, 0, 0.36, -0.36); lid.rotation.x = -0.2; var ls = b(0.9, 0.56, 0.02, 0, 0.36, -0.33, mat(0x7fd0ff, { emissive: 0x1b4a66 })); ls.rotation.x = -0.2; }
    else if (s === 'shelf') { b(0.9, 1.5, 0.3, 0, 0.75, 0); [0.3, 0.7, 1.1].forEach(function (y, i) { b(0.76, 0.26, 0.2, 0, y, 0.07, mat([0xd94f7a, 0x3f7fd9, 0xe0a81f][i])); }); }
    else if (s === 'tower') { b(0.7, 1.4, 0.6, 0, 0.7, 0); b(0.04, 0.5, 0.04, 0.26, 0.9, 0.32, dark); if (t.id === 'washer') { var dr = cy(0.22, 0.22, 0.05, 0, 0.55, 0.31, mat(0x9fd8ff), 16); dr.rotation.x = Math.PI / 2; } }
    else if (s === 'car') { b(2, 0.42, 0.9, 0, 0.42, 0); b(1.1, 0.36, 0.8, -0.1, 0.8, 0, mat(0x1f2a36)); wheel(-0.62, 0.22, 0.46, 0.22); wheel(0.62, 0.22, 0.46, 0.22); wheel(-0.62, 0.22, -0.46, 0.22); wheel(0.62, 0.22, -0.46, 0.22); }
    return g;
  }

  // ---- brand houses: an open pavilion (a floor, slim columns, a roof in the brand's own shape), its things on plinths
  var picks = [], houseGroups = {};
  function house(b) {
    var h = L.houses[b.id], g = new THREE.Group(), w = Math.max(6.4, h.n * 2.6 + 2), c = new THREE.Color(b.color), wall = mat(0xfaf6ec), cm = mat(c, { flatShading: false });
    g.position.set(h.x, 1.55, h.z); g.rotation.y = -h.a - Math.PI / 2; world.add(g); houseGroups[b.id] = g;   // local −z is the open front: it looks out to sea, the back wall is towards the mountain
    mesh(new THREE.BoxGeometry(w, 0.3, 5), wall, 0, 0.15, 0, g); mesh(new THREE.BoxGeometry(w - 0.6, 0.08, 4.4), cm, 0, 0.33, 0, g);
    mesh(new THREE.BoxGeometry(w, 3, 0.2), wall, 0, 1.8, 2.3, g);   // the back wall, towards the mountain
    [[-1, -1], [1, -1]].forEach(function (q) { mesh(new THREE.CylinderGeometry(0.11, 0.11, 3, 10), b.roof === 'glass' ? mat(0xc9ced6, { metalness: 0.6, roughness: 0.3, flatShading: false }) : wall, q[0] * (w / 2 - 0.3), 1.8, q[1] * 2.2, g); });
    var y = 3.3;
    if (b.roof === 'glass') { mesh(new THREE.BoxGeometry(w + 0.8, 0.12, 5.8), mat(0xf4f6f8, { flatShading: false, roughness: 0.3 }), 0, y, 0, g); mesh(new THREE.BoxGeometry(w - 0.4, 2.9, 0.06), new THREE.MeshStandardMaterial({ color: 0xcfeaf6, transparent: true, opacity: 0.25, roughness: 0.1 }), 0, 1.8, -2.2, g).castShadow = false; }
    else if (b.roof === 'wing') { var wg = mesh(new THREE.BoxGeometry(w + 1.2, 0.16, 5.8), cm, 0, y + 0.3, 0, g); wg.rotation.x = 0.16; }
    else if (b.roof === 'round') { var rf = mesh(new THREE.CylinderGeometry(2.9, 2.9, w + 0.6, 28), cm, 0, y + 0.5, 0, g); rf.rotation.z = Math.PI / 2; rf.scale.set(0.3, 1, 1); } /* a low barrel vault */
    else if (b.roof === 'block') { mesh(new THREE.BoxGeometry(w + 0.4, 0.9, 5.4), cm, 0, y + 0.45, 0, g); for (var i = 0; i < Math.floor(w / 1.6); i++) [-1, 1].forEach(function (s) { mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14), cm, -w / 2 + 1 + i * 1.6, y + 1.05, s * 1.3, g); }); }
    else { var sh = new THREE.Shape(); sh.moveTo(-3.1, 0); sh.lineTo(0, 1.9); sh.lineTo(3.1, 0); sh.lineTo(-3.1, 0); var gg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.8, bevelEnabled: false }); gg.translate(0, 0, -(w + 0.8) / 2); gg.rotateY(Math.PI / 2); mesh(gg, cm, 0, y, 0, g); }
    // the three flagship houses are fitted out: what the things stand on, and what makes the room that brand's
    var n = h.n, span = n * 2.6;
    if (b.id === 'apple') {
      var oak = mat(0xd9b98a, { flatShading: false }); mesh(new THREE.BoxGeometry(span + 0.6, 0.14, 1.7), oak, 0, 1.23, -1.2, g); [-1, 1].forEach(function (sd) { mesh(new THREE.BoxGeometry(0.16, 0.86, 1.5), oak, sd * (span / 2 + 0.1), 0.73, -1.2, g); });
      mesh(new THREE.BoxGeometry(w - 1.6, 1.5, 0.06), mat(0xffffff, { emissive: 0xdfe9f2, flatShading: false }), 0, 1.9, 2.17, g);
      [-1, 1].forEach(function (sd) { var px = sd * (w / 2 - 0.9); mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.6, 14), mat(0xe9e4d6, { flatShading: false }), px, 0.6, 1.3, g); mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 6), mat(0x8a5a3a), px, 1.4, 1.3, g); mesh(new THREE.IcosahedronGeometry(0.7, 1), mat(0x5fae5a), px, 2.2, 1.3, g); });
    } else if (b.id === 'tesla') {
      mesh(new THREE.BoxGeometry(w - 0.6, 0.09, 4.4), mat(0x24262b, { flatShading: false, roughness: 0.35 }), 0, 0.335, 0, g);
      mesh(new THREE.BoxGeometry(w - 0.2, 0.34, 0.06), mat(0xd6303a, { flatShading: false }), 0, 1.5, 2.17, g);
      for (var si = 0; si < 3; si++) mesh(new THREE.BoxGeometry(0.1, 2.4, 0.05), mat(0xffffff, { emissive: 0xffffff }), -w / 2 + 1.2 + si * (w - 2.4) / 2, 1.8, 2.14, g).castShadow = false;
    } else if (b.id === 'cocacola') {
      mesh(new THREE.BoxGeometry(span + 0.8, 0.9, 1.5), mat(0xd6222b, { flatShading: false }), 0, 0.75, -1.2, g); mesh(new THREE.BoxGeometry(span + 1, 0.1, 1.7), mat(0xffffff, { flatShading: false, roughness: 0.3 }), 0, 1.25, -1.2, g);
      mesh(new THREE.BoxGeometry(w - 1.4, 0.1, 0.5), mat(0x8a5a3a), 0, 1.6, 1.95, g); mesh(new THREE.BoxGeometry(w - 1.4, 0.1, 0.5), mat(0x8a5a3a), 0, 2.4, 1.95, g);
      for (var bi = 0; bi < 9; bi++) [1.65, 2.45].forEach(function (sy, r) { var bx = -w / 2 + 1.2 + bi * (w - 2.4) / 8; mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.4, 10), mat(r ? 0x2a120a : 0x7fb9a5, { flatShading: false, roughness: 0.2 }), bx, sy + 0.2, 1.95, g); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), mat(0xe0222b), bx, sy + 0.47, 1.95, g); });
    }
    // the name on the fascia
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; var x = cv.getContext('2d'); x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#1c1c1e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 54px Georgia,"Songti SC",serif'; x.fillText(b.name, 256, 50);
    var tex = new THREE.CanvasTexture(cv); var sg = mesh(new THREE.PlaneGeometry(3.1, 0.58), new THREE.MeshBasicMaterial({ map: tex }), 0, 3.02, -2.5, g);   /* on the roof's edge, clear of what is shown inside */ sg.rotation.y = Math.PI; sg.castShadow = false;
    var hit = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 5, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(h.x, 4, h.z); hit.rotation.y = g.rotation.y; hit.userData = { brand: b.id }; world.add(hit); picks.push(hit);
  }
  M.BRANDS.forEach(house);

  // ---- every thing on its plinth, a target pin over it
  function pinTex(sel) { var c = document.createElement('canvas'); c.width = c.height = 96; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(48, 48, 40, 0, 7); x.fill(); x.lineWidth = 9; x.strokeStyle = sel ? '#e2231a' : '#111'; x.stroke(); x.fillStyle = sel ? '#e2231a' : '#111'; x.beginPath(); x.arc(48, 48, 13, 0, 7); x.fill(); var t = new THREE.CanvasTexture(c); return t; }
  var PIN = pinTex(false), PIN_ON = pinTex(true), pins = {}, models = {}, stemMat = new THREE.LineBasicMaterial({ color: 0x111111 });
  M.THINGS.forEach(function (t) {
    var p = L.things[t.id], base = p.house ? 1.95 : 1.5, g = new THREE.Group(); g.position.set(p.x, base, p.z); g.rotation.y = -p.a + Math.PI / 2 + (p.house ? Math.PI : 0); world.add(g); models[t.id] = g; var fine = p.house === 'apple' || p.house === 'tesla' || p.house === 'cocacola';
    if (!fine) mesh(new THREE.CylinderGeometry(0.85, 0.95, p.house ? 0.9 : 0.3, 20), mat(p.house ? 0xfaf6ec : 0xf3ead2, { flatShading: false }), 0, p.house ? 0.45 : 0.15, 0, g);
    var m = thingModel(t); m.position.y = p.house === 'tesla' ? 0.07 : p.house ? 0.9 : 0.3; m.scale.setScalar(p.house === 'tesla' ? 1.45 : fine ? 1.25 : p.house ? 1.05 : 1.25); if (t.id === 'model3') m.rotation.y = 0.5; g.add(m);
    var top = base + (p.house ? 6.2 : 3.2), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: PIN, depthTest: false, sizeAttenuation: false })); sp.scale.set(0.024, 0.024, 1); sp.position.set(p.x, top, p.z); sp.renderOrder = 5; sp.userData = { thing: t.id }; world.add(sp); pins[t.id] = sp; picks.push(sp);
    if (!p.house) world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(p.x, base + 1.6, p.z), new THREE.Vector3(p.x, top, p.z)]), stemMat));
    var hit = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(p.x, base + 1, p.z); hit.userData = { thing: t.id }; world.add(hit); picks.push(hit);
  });

  // ---- under the disc: a thread from every thing to every idea it teaches, and the ideas as dots
  var threads = [], dots = {};
  M.NODES.forEach(function (n) { var p = L.nodes[n.id], s = M.subject(n.subject), d = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), new THREE.MeshBasicMaterial({ color: s.color })); d.position.set(p.x, p.y, p.z); d.userData = { node: n.id }; world.add(d); dots[n.id] = d; var hit = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.copy(d.position); hit.userData = { node: n.id }; world.add(hit); picks.push(hit); });
  M.THINGS.forEach(function (t) {
    var p = L.things[t.id];
    t.ideas.forEach(function (id, k) {
      var n = L.nodes[id], s = M.subject(M.node(id).subject), a = new THREE.Vector3(p.x, -2.4, p.z), e = new THREE.Vector3(n.x, n.y, n.z);
      var c1 = new THREE.Vector3(p.x + (k - 1) * 0.5, n.y * 0.42, p.z), c2 = new THREE.Vector3(p.x * 0.35 + n.x * 0.65, n.y * 0.86, p.z * 0.35 + n.z * 0.65);
      var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3([a, c1, c2, e]).getPoints(26)), new THREE.LineBasicMaterial({ color: s.color, transparent: true, opacity: 0.9 }));
      line.userData = { thing: t.id, node: id }; world.add(line); threads.push(line);
    });
  });

  // ---- looking: turn, tilt a little, zoom
  var V = { yaw: 0.5, pitch: 0.2, dist: 205, tx: 0, ty: -15, tz: 0 }, HOME = { pitch: 0.2, dist: 205, tx: 0, ty: -15, tz: 0 }, goal = null, inside = null, auto = !reduced, drag = null, pinch = null, ptrs = {};
  function size() { var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); V.fit = w < h ? 1.5 : 1; } }
  canvas.addEventListener('pointerdown', function (e) { ptrs[e.pointerId] = e; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} var k = Object.keys(ptrs); if (k.length === 2) { pinch = { d: Math.hypot(ptrs[k[0]].clientX - ptrs[k[1]].clientX, ptrs[k[0]].clientY - ptrs[k[1]].clientY), dist: V.dist }; drag = null; } else drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; auto = false; });
  canvas.addEventListener('pointermove', function (e) {
    if (ptrs[e.pointerId]) ptrs[e.pointerId] = e; var k = Object.keys(ptrs);
    if (pinch && k.length === 2) { var d = Math.hypot(ptrs[k[0]].clientX - ptrs[k[1]].clientX, ptrs[k[0]].clientY - ptrs[k[1]].clientY); goal = null; V.dist = Math.max(inside ? 12 : 90, Math.min(420, pinch.dist * pinch.d / Math.max(20, d))); return; }
    if (!drag) { canvas.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : 'grab'; return; }
    if (goal) { goal.yaw = null; goal.pitch = null; } V.yaw -= (e.clientX - drag.x) * 0.006; V.pitch = Math.max(-0.5, Math.min(1.1, V.pitch + (e.clientY - drag.y) * 0.004)); drag.x = e.clientX; drag.y = e.clientY;
  });
  function up(e) { delete ptrs[e.pointerId]; pinch = null; if (!drag) return; var moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0); drag = null; if (moved < 7 && e.type === 'pointerup') { var p = pickAt(e.clientX, e.clientY); if (p) open(p); else close(); } }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', function (e) { e.preventDefault(); if (goal) goal.dist = null; V.dist = Math.max(inside ? 12 : 90, Math.min(420, V.dist * (e.deltaY > 0 ? 1.08 : 0.93))); auto = false; }, { passive: false });
  var ray = new THREE.Raycaster();
  function pickAt(x, y) {
    var r = canvas.getBoundingClientRect(), best = null, bd = 16, v = new THREE.Vector3();   // a pin first: the one nearest the finger on the screen (pins overlap; a ray would take whichever is in front)
    Object.keys(pins).forEach(function (id) { v.copy(pins[id].position).project(camera); if (v.z > 1) return; var d = Math.hypot(r.left + (v.x + 1) / 2 * r.width - x, r.top + (1 - v.y) / 2 * r.height - y); if (d < bd) { bd = d; best = id; } });
    if (best) return { thing: best }; ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera); var hs = ray.intersectObjects(picks, false), first = null; for (var i = 0; i < hs.length; i++) { var u = hs[i].object.userData; if (u.thing) return u; if (!first) first = u; } return first; }

  /* walking up to a house: the camera comes down to its open front; ← 回到全岛 goes back up */
  function enter(id) {
    var h = L.houses[id]; if (!h) return; inside = id; auto = false;
    var yaw = Math.PI / 2 - h.a; while (yaw - V.yaw > Math.PI) yaw -= Math.PI * 2; while (yaw - V.yaw < -Math.PI) yaw += Math.PI * 2;
    goal = { tx: h.x, ty: 3.2, tz: h.z, dist: Math.max(15, h.n * 2.8 + 9.5) * (canvas.clientWidth < canvas.clientHeight ? 1.7 : 1), pitch: 0.17, yaw: yaw }; $('back').hidden = false; document.body.classList.add('inside'); filter = { brand: id }; open({ brand: id });
  }
  function leave() { inside = null; goal = { tx: HOME.tx, ty: HOME.ty, tz: HOME.tz, dist: HOME.dist, pitch: HOME.pitch, yaw: null }; $('back').hidden = true; document.body.classList.remove('inside'); setFilter(null); }
  $('back').addEventListener('click', leave);

  // ---- what is chosen: its pin turns red, its threads stay, the rest fade; the card says what it teaches
  var cur = null, filter = null;
  function related(u) { var set = {}; if (!u) return null; if (u.thing) set[u.thing] = 1; if (u.brand) M.THINGS.forEach(function (t) { if (t.brand === u.brand) set[t.id] = 1; }); if (u.node) M.THINGS.forEach(function (t) { if (t.ideas.indexOf(u.node) >= 0) set[t.id] = 1; }); if (u.stage != null) M.THINGS.forEach(function (t) { if (t.stage === u.stage) set[t.id] = 1; }); return set; }
  function paint() {
    var u = cur || filter, set = related(u);
    threads.forEach(function (l) { var on = !set || (set[l.userData.thing] && (!u.node || l.userData.node === u.node)); l.material.opacity = on ? (set ? 0.95 : 0.8) : 0.07; });
    Object.keys(pins).forEach(function (id) { var on = !!(set && set[id] && (u.thing || u.brand)); pins[id].material.map = on ? PIN_ON : PIN; pins[id].material.opacity = !set || set[id] ? 1 : 0.28; pins[id].material.transparent = true; });
    Object.keys(dots).forEach(function (id) { var on = !set || (u.node ? u.node === id : M.THINGS.some(function (t) { return set[t.id] && t.ideas.indexOf(id) >= 0; })); dots[id].material.opacity = on ? 1 : 0.15; dots[id].material.transparent = true; dots[id].scale.setScalar(u && u.node === id ? 1.9 : 1); });
  }
  function ideaRow(id) { var n = M.node(id), s = M.subject(n.subject); return '<li><i style="background:' + s.color + '"></i><small>' + esc(s.name) + '</small><button type="button" data-node="' + n.id + '">' + esc(n.name) + '</button><span>' + esc(n.about) + '</span></li>'; }
  function thingRow(t) { return '<button type="button" class="thing" data-thing="' + t.id + '"><span aria-hidden="true">' + t.icon + '</span><b>' + esc(t.name) + '</b><small>' + esc(M.STAGES[t.stage].name) + (t.brand ? ' · ' + esc(M.brand(t.brand).name) : '') + '</small></button>'; }
  function open(u) {
    cur = u; var el = $('card'), h = '';
    if (u.thing) { var t = M.thing(u.thing), b = t.brand && M.brand(t.brand); h = '<p class="k">第 ' + t.num + ' 件 · ' + esc(M.STAGES[t.stage].name) + ' ' + esc(M.STAGES[t.stage].age) + '</p><h2><span aria-hidden="true">' + t.icon + '</span> ' + esc(t.name) + '</h2><p class="en">' + esc(t.en) + (b ? ' · <button type="button" class="link" data-brand="' + b.id + '">' + esc(b.name) + ' 馆</button>' : '') + '</p><p class="about">' + esc(t.about) + '</p><p class="k">' + t.ideas.length + ' 条学习线</p><ul class="paths">' + t.ideas.map(ideaRow).join('') + '</ul>'; }
    else if (u.brand) { var br = M.brand(u.brand), ts = M.THINGS.filter(function (x) { return x.brand === br.id; }); h = '<p class="k">品牌馆</p><h2>' + esc(br.name) + ' <small>' + esc(br.zh) + '</small></h2><p class="about">' + esc(br.about) + '</p>' + (inside === br.id ? '' : '<button type="button" class="go" data-enter="' + br.id + '">走近 ' + esc(br.name) + ' 馆</button>') + '<p class="k">馆里陈列的 ' + ts.length + ' 件</p><div class="things">' + ts.map(thingRow).join('') + '</div>'; }
    else if (u.node) { var n = M.node(u.node), s = M.subject(n.subject), us = M.THINGS.filter(function (x) { return x.ideas.indexOf(n.id) >= 0; }); h = '<p class="k"><i style="background:' + s.color + '"></i> ' + esc(s.name) + '</p><h2>' + esc(n.name) + '</h2><p class="about">' + esc(n.about) + '</p><p class="k">' + us.length + ' 件东西都通到这里</p><div class="things">' + us.map(thingRow).join('') + '</div>'; }
    el.innerHTML = '<button type="button" class="x" data-x aria-label="关上">✕</button>' + h; el.hidden = false; auto = false; paint();
  }
  function close() { cur = null; $('card').hidden = true; paint(); }
  $('card').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-x')) return close(); if (b.hasAttribute('data-enter')) return enter(b.getAttribute('data-enter')); ['thing', 'brand', 'node'].forEach(function (k) { if (b.hasAttribute('data-' + k)) { var u = {}; u[k] = b.getAttribute('data-' + k); open(u); } }); });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (cur) close(); else if (inside) leave(); else setFilter(null); } });

  // ---- the strip of life (stages) and of houses; the numbers; the legend
  function setFilter(f) { filter = f; cur = null; $('card').hidden = true; [].forEach.call(document.querySelectorAll('#stages button, #brands button'), function (b) { var on = !!f && ((f.stage != null && b.getAttribute('data-stage') === String(f.stage)) || (f.brand && b.getAttribute('data-brand') === f.brand)); b.setAttribute('aria-pressed', on); }); paint(); }
  $('stages').innerHTML = M.STAGES.map(function (s) { return '<button type="button" data-stage="' + s.id + '" aria-pressed="false"><b>' + esc(s.name) + '</b><small>' + esc(s.age) + ' · ' + M.THINGS.filter(function (t) { return t.stage === s.id; }).length + '</small></button>'; }).join('');
  $('brands').innerHTML = M.BRANDS.map(function (b) { return '<button type="button" data-brand="' + b.id + '" aria-pressed="false"><i style="background:' + b.color + '"></i>' + esc(b.name) + '</button>'; }).join('');
  $('stages').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var s = +b.getAttribute('data-stage'); setFilter(filter && filter.stage === s ? null : { stage: s }); });
  $('brands').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var id = b.getAttribute('data-brand'); if (inside === id) return leave(); enter(id); [].forEach.call(document.querySelectorAll('#brands button'), function (x) { x.setAttribute('aria-pressed', x === b); }); });
  $('stats').innerHTML = '<span><b>' + M.threads() + '</b> 条学习线</span><span><b>' + M.THINGS.length + '</b> 件物品</span><span><b>' + M.BRANDS.length + '</b> 座品牌馆</span><span><b>' + M.NODES.length + '</b> 个道理</span>';
  $('legend').innerHTML = M.SUBJECTS.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>'; }).join('');
  function listAll() { $('boot').innerHTML = '<p>这台设备打不开 3D 画面。五十件物品：</p>' + M.THINGS.map(function (t) { return '<p>' + t.icon + ' <b>' + esc(t.name) + '</b> — ' + esc(t.about) + '</p>'; }).join(''); }

  function frame(now) {
    size(); if (auto) V.yaw += 0.0012;
    if (goal) { var k = reduced ? 1 : 0.09, far = 0; ['tx', 'ty', 'tz', 'dist', 'pitch', 'yaw'].forEach(function (f) { if (goal[f] == null) return; V[f] += (goal[f] - V[f]) * k; far = Math.max(far, Math.abs(goal[f] - V[f]) / (f === 'dist' ? 40 : 1)); }); if (far < 0.004) goal = null; }
    var d = V.dist * (inside ? 1 : (V.fit || 1)), cp = Math.cos(V.pitch); camera.position.set(V.tx + Math.sin(V.yaw) * cp * d, V.ty + Math.sin(V.pitch) * d, V.tz + Math.cos(V.yaw) * cp * d); camera.lookAt(V.tx, V.ty, V.tz);
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  $('boot').hidden = true; paint(); requestAnimationFrame(frame);
  if (/[?&]thing=([\w-]+)/.test(location.search) && M.thing(RegExp.$1)) open({ thing: RegExp.$1 });
  window.MinestMaterial = { open: open, close: close, enter: enter, leave: leave, inside: function () { return inside; }, filter: setFilter, view: V, current: function () { return cur; }, counts: function () { return { pins: Object.keys(pins).length, threads: threads.length, dots: Object.keys(dots).length, houses: Object.keys(houseGroups).length }; }, screenOf: function (id) { var v = pins[id].position.clone().project(camera), r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; } };
})();
