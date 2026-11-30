/* Minest · 我的物质世界 — the island, walked like the Philosophers' Island but drawn in the Marble manner: a round disc
   of sea, a soft low-poly island, a target pin over every thing. You walk it (W A S D / arrows, a joystick on touch
   screens, drag to look round); eight brand houses stand in a ring, open to the sea, each brand's things inside; the
   other things stand along the coast in the order life brings them. Walk up to a thing and press E, or tap its pin
   from afar to go there. The map lists everything by stage of life and by house. */
(function () {
  'use strict';
  var M = window.MaterialWorld, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var reduced = false; try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var canvas = $('gl'), renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { document.body.classList.add('no-gl'); listAll(); return; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 1, 900);
  scene.add(new THREE.HemisphereLight(0xdfeaf5, 0x9c8f7a, 0.42));
  var sun = new THREE.DirectionalLight(0xfff1dc, 0.95); sun.position.set(60, 110, 50); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3;
  var sc = sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 260; sc.updateProjectionMatrix(); sun.shadow.bias = -0.0008; scene.add(sun);
  var world = new THREE.Group(); scene.add(world);
  function mat(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.78, metalness: 0, flatShading: false }, o || {})); }
  function mesh(g, m, x, y, z, parent) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; (parent || world).add(o); return o; }
  function rnd(seed) { var a = seed | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---- the disc: sea on top, a sand-coloured rim
  var R = 62;
  mesh(new THREE.CylinderGeometry(R, R, 2.2, 96), mat(0xe9d9b6, { flatShading: false }), 0, -1.3, 0).castShadow = false;
  var sea = mesh(new THREE.CylinderGeometry(R - 0.5, R - 0.5, 0.5, 96), mat(0x2f7f96, { roughness: 0.25, metalness: 0.1 }), 0, -0.05, 0); sea.castShadow = false;
  // ---- the island: a soft outline, sand under grass, a mountain in the middle
  function blob(r, wob, seed, n) { var s = new THREE.Shape(), q = rnd(seed), ph = [q() * 6, q() * 6, q() * 6]; for (var i = 0; i <= (n || 72); i++) { var a = i / (n || 72) * Math.PI * 2, rr = r + Math.sin(a * 3 + ph[0]) * wob + Math.sin(a * 5 + ph[1]) * wob * 0.6 + Math.sin(a * 9 + ph[2]) * wob * 0.3; if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return s; }
  function slab(shape, h, colour, y) { var g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelThickness: h * 0.45, bevelSize: h * 0.9, bevelSegments: 3, curveSegments: 12 }); g.rotateX(-Math.PI / 2); return mesh(g, mat(colour, { flatShading: false }), 0, y, 0); }
  slab(blob(52, 2.2, 7), 0.5, 0xd9c9a3, 0.2); slab(blob(49, 2.4, 7), 0.7, 0x8fa878, 0.55); slab(blob(20, 2.2, 11), 0.8, 0x7f9a6c, 1.1);
  var mq = rnd(3);
  [[0, 0, 9, 17, 0x9a8f84], [5, 3, 6, 10, 0xa59a8e], [-5, 2, 5, 8, 0x8f857a], [1, -5, 5, 7, 0xa0958a]].forEach(function (p) { var c = mesh(new THREE.ConeGeometry(p[2], p[3], 9, 4), mat(p[4], { flatShading: true }), p[0], 1.8 + p[3] / 2, p[1]); var pos = c.geometry.attributes.position; for (var i = 0; i < pos.count; i++) if (pos.getY(i) < p[3] / 2 - 0.1) { pos.setX(i, pos.getX(i) * (0.85 + mq() * 0.35)); pos.setZ(i, pos.getZ(i) * (0.85 + mq() * 0.35)); } c.geometry.computeVertexNormals(); });
  mesh(new THREE.ConeGeometry(2.6, 4.6, 9), mat(0xf3f1ec, { flatShading: true }), 0, 17.2, 0);
  function tree(x, z, s, kind) { var g = new THREE.Group(); g.position.set(x, 1.5, z); g.scale.setScalar(s); world.add(g); mesh(new THREE.CylinderGeometry(0.08, 0.13, 2.2, 8), mat(0x6f5a47), 0, 1.1, 0, g); if (kind === 1) { [[0.9, 2.6, 1.9], [0.7, 2.2, 3.2], [0.45, 1.8, 4.3]].forEach(function (q) { mesh(new THREE.ConeGeometry(q[0], q[1], 12), mat(0x3f6a4f), 0, q[2], 0, g); }); } else { var cg0 = kind ? 0x9aa86a : 0x587f4f; [[0, 3.1, 0, 1.25], [0.7, 2.7, 0.3, 0.85], [-0.6, 2.8, -0.4, 0.9], [0.1, 3.9, 0.2, 0.8]].forEach(function (q) { var b0 = mesh(new THREE.SphereGeometry(q[3], 14, 10), mat(cg0, { roughness: 1 }), q[0], q[1], q[2], g); b0.scale.y = 0.82; }); } }
  var L = M.layout(), tq = rnd(21);
  for (var ti = 0; ti < 150; ti++) { var ta = tq() * Math.PI * 2, tr = 11 + tq() * 25, tx = Math.cos(ta) * tr, tz = Math.sin(ta) * tr, ok = true; Object.keys(L.things).forEach(function (k) { if (Math.hypot(L.things[k].x - tx, L.things[k].z - tz) < 3) ok = false; }); Object.keys(L.houses).forEach(function (k) { var hh = L.houses[k]; if (Math.hypot(hh.x - tx, hh.z - tz) < 12 || Math.hypot(hh.x + Math.cos(hh.a) * 12 - tx, hh.z + Math.sin(hh.a) * 12 - tz) < 11) ok = false; }); /* nothing grows in front of a house: its front is seen from the sea */ if (ok) tree(tx, tz, 0.8 + tq() * 0.6, tq() < 0.3 ? 1 : tq() < 0.9 ? 0 : 2); }

  // ---- the island is lived in: a promenade round the coast in six colours (one for each stage of life), a ring road
  // past the houses, flowers, rocks, bushes, a lighthouse, sailing boats, clouds
  var STAGE_COL = [0xe6dccb, 0xe2d8c5, 0xe6dccb, 0xe2d8c5, 0xe6dccb, 0xe2d8c5], STAGE_EDGE = [0xc98a94, 0xc9a04a, 0x6f9a78, 0x6c8fb8, 0xb08862, 0x8d7bb0];   // stone paving; each stage's own colour only on its kerb and sign
  function flat(geo, colour, y) { geo.rotateX(-Math.PI / 2); var o = mesh(geo, mat(colour, { flatShading: false, roughness: 0.95 }), 0, y, 0); o.castShadow = false; return o; }
  flat(new THREE.RingGeometry(31.5, 34.5, 96), 0xdcd2bf, 1.56);
  M.BRANDS.forEach(function (b) { var h = L.houses[b.id], pg = new THREE.PlaneGeometry(3, 6); var o = flat(pg, 0xdcd2bf, 1.57); o.position.set(h.x + Math.cos(h.a) * 6, 1.57, h.z + Math.sin(h.a) * 6); o.rotation.y = -h.a + Math.PI / 2; });
  var stageArc = {}; M.THINGS.forEach(function (t) { var q = L.things[t.id]; if (q.house) return; var a = q.k / q.n * Math.PI * 2 - Math.PI / 2, sa = stageArc[t.stage] || (stageArc[t.stage] = [a, a]); sa[0] = Math.min(sa[0], a); sa[1] = Math.max(sa[1], a); });
  function board(text, sub, colour) { var c = document.createElement('canvas'); c.width = 512; c.height = 200; var x = c.getContext('2d'); x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 512, 200); x.fillStyle = '#' + new THREE.Color(colour).getHexString(); x.fillRect(0, 0, 512, 26); x.fillStyle = '#1c1c1e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 92px Georgia,"Songti SC",serif'; x.fillText(text, 256, 98); x.fillStyle = '#6b6558'; x.font = '500 34px "PingFang SC",system-ui,sans-serif'; x.fillText(sub, 256, 168); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }); }
  Object.keys(stageArc).forEach(function (k) {
    var sa = stageArc[k], pad = Math.PI / 33, st = M.STAGES[k], dk = new THREE.Color(STAGE_EDGE[k]);
    flat(new THREE.RingGeometry(37.2, 49.2, 48, 1, -(sa[1] + pad), sa[1] - sa[0] + pad * 2), STAGE_COL[k], 1.57); flat(new THREE.RingGeometry(36.6, 37.2, 48, 1, -(sa[1] + pad), sa[1] - sa[0] + pad * 2), dk, 1.58);
    var a0 = sa[0] - pad * 0.5, g = new THREE.Group(); g.position.set(Math.cos(a0) * 36, 1.5, Math.sin(a0) * 36); g.rotation.y = -a0 - Math.PI / 2; world.add(g);   // the stage's sign, by the road
    [-1, 1].forEach(function (sd) { mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 8), mat(0x8a5a3a), sd * 1.5, 1.3, 0, g); }); mesh(new THREE.BoxGeometry(3.5, 1.5, 0.12), mat(dk), 0, 2.3, 0, g); var f = mesh(new THREE.PlaneGeometry(3.3, 1.3), board(st.name, st.age, dk), 0, 2.3, 0.07, g); f.castShadow = false; var f2 = mesh(new THREE.PlaneGeometry(3.3, 1.3), f.material, 0, 2.3, -0.07, g); f2.rotation.y = Math.PI; f2.castShadow = false;
  });
  (function scatter() {
    var q = rnd(77), dummy = new THREE.Object3D();
    function many(geo, m, n, place) { var im = new THREE.InstancedMesh(geo, m, n); im.castShadow = true; im.receiveShadow = true; for (var i = 0; i < n; i++) { place(dummy, i); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); } world.add(im); }
    function spot(lo, hi) { var a = q() * Math.PI * 2, r = lo + q() * (hi - lo); return [Math.cos(a) * r, Math.sin(a) * r]; }
    many(new THREE.IcosahedronGeometry(0.55, 1), mat(0x9d968c, { flatShading: true }), 30, function (d) { var s = spot(12, 31); d.position.set(s[0], 1.62, s[1]); d.scale.set(0.6 + q() * 1.1, 0.4 + q() * 0.6, 0.6 + q() * 1.1); d.rotation.set(q() * 3, q() * 3, q() * 3); });
    many(new THREE.SphereGeometry(0.7, 12, 8), mat(0x5f8556, { roughness: 1 }), 50, function (d) { var s = spot(13, 31); d.position.set(s[0], 1.9, s[1]); d.scale.set(0.8 + q() * 0.8, 0.6 + q() * 0.4, 0.8 + q() * 0.8); });
    many(new THREE.IcosahedronGeometry(0.5, 0), mat(0xe8dcc0), 40, function (d) { var a = q() * 6.28, r = 50.5 + q() * 2; d.position.set(Math.cos(a) * r, 0.9, Math.sin(a) * r); d.scale.set(1 + q(), 0.5, 1 + q()); d.rotation.y = q() * 6; });
    for (var i = 0; i < 9; i++) { var cl = new THREE.Group(), a = q() * 6.28, r = 20 + q() * 70; cl.position.set(Math.cos(a) * r, 26 + q() * 14, Math.sin(a) * r); cl.scale.setScalar(1.4 + q() * 1.6); world.add(cl); for (var j = 0; j < 4; j++) { var b = mesh(new THREE.IcosahedronGeometry(1.6 - j * 0.25, 1), mat(0xffffff, { flatShading: false }), (j - 1.5) * 1.9, (j % 2) * 0.5, (j % 2) * 0.6, cl); b.castShadow = false; b.scale.y = 0.62; } }
    [[56, 10, 0.5], [-54, -22, 2.2], [14, -57, 4]].forEach(function (bt) { var g = new THREE.Group(); g.position.set(bt[0], 0.3, bt[1]); g.rotation.y = bt[2]; world.add(g); mesh(new THREE.BoxGeometry(3, 0.7, 1.2), mat(0xf1ede4), 0, 0.2, 0, g); mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6), mat(0x8a5a3a), 0, 2, 0, g); var sl = mesh(new THREE.ConeGeometry(1.3, 2.8, 3), mat(0xffffff), 0.5, 2.1, 0, g); sl.scale.z = 0.08; });
    var lh = new THREE.Group(); lh.position.set(-36, 1.5, -33); world.add(lh); mesh(new THREE.CylinderGeometry(0.9, 1.3, 5, 14), mat(0xffffff, { flatShading: false }), 0, 2.5, 0, lh); [1.4, 3.4].forEach(function (y) { mesh(new THREE.CylinderGeometry(1.08 - y * 0.06, 1.16 - y * 0.06, 0.9, 14), mat(0xa8473d), 0, y, 0, lh); }); mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.9, 10), mat(0xffe9a8, { emissive: 0xffd060 }), 0, 5.45, 0, lh); mesh(new THREE.ConeGeometry(1, 0.9, 16), mat(0x4a4f57), 0, 6.35, 0, lh);
  })();
  scene.fog = new THREE.Fog(0xdfe9ee, 80, 240);

  // ---- the things, small and whole: a few simple solids each
  function thingModel(t) {
    var g = new THREE.Group(), c = new THREE.Color(t.color).lerp(new THREE.Color(0x8a8780), 0.28), m = mat(c), dark = mat(0x2b2f38), white = mat(0xfaf8f2), s = t.shape;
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
    var h = L.houses[b.id], g = new THREE.Group(), w = Math.max(6.4, h.n * 2.6 + 2), c = new THREE.Color(b.color), wall = mat(0xebe6dc, { roughness: 0.9 }), cm = mat(0xf2efe8, { roughness: 0.6 }), accent = mat(c, { roughness: 0.5 });
    g.position.set(h.x, 1.55, h.z); g.scale.setScalar(1.5); g.rotation.y = -h.a - Math.PI / 2; world.add(g); houseGroups[b.id] = g;   // local −z is the open front: it looks out to sea, the back wall is towards the mountain
    mesh(new THREE.BoxGeometry(w, 0.3, 5), wall, 0, 0.15, 0, g); mesh(new THREE.BoxGeometry(w - 0.6, 0.08, 4.4), mat(0xcfc6b6, { roughness: 0.6 }), 0, 0.33, 0, g); mesh(new THREE.BoxGeometry(w + 0.9, 0.07, 0.1), accent, 0, 3.26, -2.86, g); for (var sl = 0; sl < Math.floor(w / 0.5); sl++) mesh(new THREE.BoxGeometry(0.07, 2.9, 0.12), mat(0xb89a72, { roughness: 0.7 }), -w / 2 + 0.3 + sl * 0.5, 1.8, 2.18, g);   /* a brand-coloured line on the roof edge; timber slats on the back wall */
    mesh(new THREE.BoxGeometry(w, 3, 0.2), wall, 0, 1.8, 2.3, g);   // the back wall, towards the mountain
    [[-1, -1], [1, -1]].forEach(function (q) { mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 12), mat(0x3a3d42, { metalness: 0.5, roughness: 0.4 }), q[0] * (w / 2 - 0.3), 1.8, q[1] * 2.2, g); });
    var y = 3.3;
    if (b.roof === 'glass') { mesh(new THREE.BoxGeometry(w + 0.8, 0.12, 5.8), mat(0xf4f6f8, { flatShading: false, roughness: 0.3 }), 0, y, 0, g); mesh(new THREE.BoxGeometry(w - 0.4, 2.9, 0.06), new THREE.MeshStandardMaterial({ color: 0xcfeaf6, transparent: true, opacity: 0.25, roughness: 0.1 }), 0, 1.8, -2.2, g).castShadow = false; }
    else if (b.roof === 'wing') { var wg = mesh(new THREE.BoxGeometry(w + 1.2, 0.16, 5.8), cm, 0, y + 0.3, 0, g); wg.rotation.x = 0.16; }
    else if (b.roof === 'round') { var rf = mesh(new THREE.CylinderGeometry(2.9, 2.9, w + 0.6, 28), cm, 0, y + 0.5, 0, g); rf.rotation.z = Math.PI / 2; rf.scale.set(0.3, 1, 1); } /* a low barrel vault */
    else if (b.roof === 'block') { mesh(new THREE.BoxGeometry(w + 0.8, 0.5, 5.8), cm, 0, y + 0.25, 0, g); }
    else { var sh = new THREE.Shape(); sh.moveTo(-3.1, 0); sh.lineTo(0, 1.9); sh.lineTo(3.1, 0); sh.lineTo(-3.1, 0); var gg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.8, bevelEnabled: false }); gg.translate(0, 0, -(w + 0.8) / 2); gg.rotateY(Math.PI / 2); mesh(gg, cm, 0, y, 0, g); }
    // the three flagship houses are fitted out: what the things stand on, and what makes the room that brand's
    var n = h.n, span = n * 2.6;
    if (b.id === 'apple') {
      var oak = mat(0xd9b98a, { flatShading: false }); mesh(new THREE.BoxGeometry(span + 0.6, 0.14, 1.7), oak, 0, 1.23, -1.2, g); [-1, 1].forEach(function (sd) { mesh(new THREE.BoxGeometry(0.16, 0.86, 1.5), oak, sd * (span / 2 + 0.1), 0.73, -1.2, g); });
      mesh(new THREE.BoxGeometry(w - 1.6, 1.5, 0.06), mat(0xffffff, { emissive: 0xdfe9f2, flatShading: false }), 0, 1.9, 2.17, g);
      [-1, 1].forEach(function (sd) { var px = sd * (w / 2 - 0.9); mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.6, 14), mat(0xe9e4d6, { flatShading: false }), px, 0.6, 1.3, g); mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 6), mat(0x8a5a3a), px, 1.4, 1.3, g); mesh(new THREE.IcosahedronGeometry(0.7, 1), mat(0x5fae5a), px, 2.2, 1.3, g); });
    } else if (b.id === 'tesla') {
      mesh(new THREE.BoxGeometry(w - 0.6, 0.09, 4.4), mat(0x24262b, { flatShading: false, roughness: 0.35 }), 0, 0.335, 0, g);
      
      for (var si = 0; si < 3; si++) mesh(new THREE.BoxGeometry(0.1, 2.4, 0.05), mat(0xffffff, { emissive: 0xffffff }), -w / 2 + 1.2 + si * (w - 2.4) / 2, 1.8, 2.14, g).castShadow = false;
    } else if (b.id === 'cocacola') {
      mesh(new THREE.BoxGeometry(span + 0.8, 0.9, 1.5), mat(0xa8322f, { roughness: 0.5 }), 0, 0.75, -1.2, g); mesh(new THREE.BoxGeometry(span + 1, 0.1, 1.7), mat(0xffffff, { flatShading: false, roughness: 0.3 }), 0, 1.25, -1.2, g);
      mesh(new THREE.BoxGeometry(w - 1.4, 0.1, 0.5), mat(0x8a5a3a), 0, 1.6, 1.95, g); mesh(new THREE.BoxGeometry(w - 1.4, 0.1, 0.5), mat(0x8a5a3a), 0, 2.4, 1.95, g);
      for (var bi = 0; bi < 9; bi++) [1.65, 2.45].forEach(function (sy, r) { var bx = -w / 2 + 1.2 + bi * (w - 2.4) / 8; mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.4, 10), mat(r ? 0x2a120a : 0x7fb9a5, { flatShading: false, roughness: 0.2 }), bx, sy + 0.2, 1.95, g); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), mat(0xe0222b), bx, sy + 0.47, 1.95, g); });
    }
    // the name on the fascia
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; var x = cv.getContext('2d'); x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#1c1c1e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '500 44px "Avenir Next","Helvetica Neue","PingFang SC",sans-serif'; x.fillText(b.name.toUpperCase().split('').join(' '), 256, 50);
    var tex = new THREE.CanvasTexture(cv); var sg = mesh(new THREE.PlaneGeometry(3.1, 0.58), new THREE.MeshBasicMaterial({ map: tex }), 0, 3.02, -2.5, g);   /* on the roof's edge, clear of what is shown inside */ sg.rotation.y = Math.PI; sg.castShadow = false;
    var hit = new THREE.Mesh(new THREE.BoxGeometry((w + 1) * 1.5, 7.5, 9), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(h.x, 5, h.z); hit.rotation.y = g.rotation.y; hit.userData = { brand: b.id }; world.add(hit); picks.push(hit);
  }
  M.BRANDS.forEach(house);

  // ---- every thing on its plinth, a target pin over it
  function pinTex(sel) { var c = document.createElement('canvas'); c.width = c.height = 96; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(48, 48, 40, 0, 7); x.fill(); x.lineWidth = 9; x.strokeStyle = sel ? '#e2231a' : '#111'; x.stroke(); x.fillStyle = sel ? '#e2231a' : '#111'; x.beginPath(); x.arc(48, 48, 13, 0, 7); x.fill(); var t = new THREE.CanvasTexture(c); return t; }
  var PIN = pinTex(false), PIN_ON = pinTex(true), pins = {}, models = {}, labels = {};
  M.THINGS.forEach(function (t) {
    var p = L.things[t.id], base = p.house ? 2.15 : 1.5, g = new THREE.Group(); g.position.set(p.x, base, p.z); g.rotation.y = -p.a + Math.PI / 2 + (p.house ? Math.PI : 0); g.scale.setScalar(p.house ? 1.5 : 1.6); world.add(g); models[t.id] = g; var fine = p.house === 'apple' || p.house === 'tesla' || p.house === 'cocacola';
    if (!fine) { mesh(new THREE.CylinderGeometry(0.62, 0.62, p.house ? 0.9 : 0.3, 40), mat(0xe4dfd4, { roughness: 0.55 }), 0, p.house ? 0.45 : 0.15, 0, g); if (!p.house) mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 40), mat(0xcfc6b6), 0, 0.025, 0, g); }
    var m = thingModel(t); m.position.y = p.house === 'tesla' ? 0.07 : p.house ? 0.9 : 0.3; m.scale.setScalar(p.house === 'tesla' ? 1.45 : fine ? 1.25 : p.house ? 1.05 : 1.25); if (t.id === 'model3') m.rotation.y = 0.5; g.add(m);
    var top = base + (p.house ? 7 : 4.6), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: PIN, depthTest: false, sizeAttenuation: false })); sp.scale.set(0.024, 0.024, 1); sp.position.set(p.x, top, p.z);
    var lc = document.createElement('canvas'); lc.width = 384; lc.height = 96; var lx = lc.getContext('2d'); lx.fillStyle = 'rgba(28,28,30,.78)'; lx.beginPath(); lx.moveTo(48, 6); lx.arcTo(378, 6, 378, 90, 42); lx.arcTo(378, 90, 6, 90, 42); lx.arcTo(6, 90, 6, 6, 42); lx.arcTo(6, 6, 378, 6, 42); lx.fill(); lx.fillStyle = '#fff'; lx.textAlign = 'center'; lx.textBaseline = 'middle'; var lt = t.name, lf = 44; lx.font = '500 ' + lf + 'px "Avenir Next","PingFang SC",sans-serif'; while (lx.measureText(lt).width > 340 && lf > 22) { lf -= 3; lx.font = '500 ' + lf + 'px "Avenir Next","PingFang SC",sans-serif'; } lx.fillText(lt, 192, 50);
    var lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false })); lab.scale.set(2.0, 0.5, 1); lab.position.set(p.x, base + (p.house ? 4.1 : 3.3), p.z); lab.visible = false; world.add(lab); labels[t.id] = lab;   /* its name, shown when you are near */
    sp.visible = false; sp.position.y = base + 1.6; sp.userData = { thing: t.id }; world.add(sp); pins[t.id] = sp;   /* no target rings on the island: this is only where a tap is aimed */
    var hit = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.scale.setScalar(1.6); hit.position.set(p.x, base + 1.6, p.z); hit.userData = { thing: t.id }; world.add(hit); picks.push(hit);
  });

  // ---- you: a small rounded figure, seen from behind
  var me = new THREE.Group(); world.add(me);
  mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.95, 14), mat(0x3d4654), 0, 0.82, 0, me); mesh(new THREE.SphereGeometry(0.36, 16, 12), mat(0xf2c9a0, { flatShading: false }), 0, 1.62, 0, me); mesh(new THREE.SphereGeometry(0.38, 16, 8, 0, 7, 0, 1.5), mat(0x5b3c22, { flatShading: false }), 0, 1.66, 0, me);
  [-1, 1].forEach(function (sd) { mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.5, 8), mat(0x2b2f38, { flatShading: false }), sd * 0.17, 0.25, 0, me); });
  var GY = 1.5, P = { x: 0, z: 35.5, yaw: 0, pitch: 0.3, dist: 15 }, keys = {}, joy = { x: 0, y: 0 }, bob = 0;
  camera.fov = 55; camera.near = 0.2; camera.updateProjectionMatrix();
  var solids = [{ x: 0, z: 0, r: 11.5 }]; M.THINGS.forEach(function (t) { var q = L.things[t.id]; solids.push({ x: q.x, z: q.z, r: t.id === 'model3' ? 2.6 : q.house ? 1.3 : 1.7 }); });
  M.BRANDS.forEach(function (b) { var h = L.houses[b.id], w = Math.max(6.4, h.n * 2.6 + 2) * 1.5; for (var k = -2; k <= 2; k++) solids.push({ x: h.x - Math.cos(h.a) * 3.4 - Math.sin(h.a) * k * w / 5, z: h.z - Math.sin(h.a) * 3.4 + Math.cos(h.a) * k * w / 5, r: w / 10 + 0.5 }); });   // the back wall of each house
  function step(dt) {
    var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y, sd = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x, turn = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
    P.yaw -= turn * 2 * dt; var n = Math.hypot(f, sd); if (n > 1) { f /= n; sd /= n; }
    if (n > 0.05) {
      var sp = (keys.shift ? 11 : 6.5) * dt, dx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * sd) * sp, dz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * sd) * sp, nx = P.x + dx, nz = P.z + dz;
      solids.forEach(function (o) { var d = Math.hypot(nx - o.x, nz - o.z), r = o.r + 0.45; if (d < r && d > 0.001) { nx = o.x + (nx - o.x) / d * r; nz = o.z + (nz - o.z) / d * r; } });
      var rr = Math.hypot(nx, nz); if (rr > 47.5) { nx *= 47.5 / rr; nz *= 47.5 / rr; }
      P.x = nx; P.z = nz; me.rotation.y = Math.atan2(dx, dz); bob += dt * 11;
    }
    me.scale.setScalar(1.25); me.position.set(P.x, GY + (n > 0.05 && !reduced ? Math.abs(Math.sin(bob)) * 0.12 : 0), P.z);
  }
  function standAt(x, z, a, back, side) { side = side || 0; P.x = x + Math.cos(a) * back - Math.sin(a) * side; P.z = z + Math.sin(a) * back + Math.cos(a) * side;   /* a step to one side, so you do not stand between the camera and the thing */ var r = Math.hypot(P.x, P.z); if (r > 47) { P.x *= 47 / r; P.z *= 47 / r; } P.yaw = Math.atan2(Math.cos(a), Math.sin(a)); P.pitch = 0.22; me.rotation.y = P.yaw + Math.PI; }
  function goThing(id) { var q = L.things[id], t = M.thing(id); standAt(q.x, q.z, q.a, q.house ? 4.4 : 4.2, q.house ? 0.9 : 1.7); P.dist = 8.5;   /* in a house the things stand close together: a small side step keeps you nearest the one you came for */ say(t.icon + ' ' + t.name); }
  function goHouse(id) { var h = L.houses[id]; standAt(h.x, h.z, h.a, 7.5); P.dist = Math.max(9.5, h.n * 2.2 + 5); P.pitch = 0.16; say(M.brand(id).name + ' 馆'); }

  // ---- what is near, what is open
  var cur = null, near = null, seenHouse = null;
  function findNear() {
    var best = null, bd = 5.4; M.THINGS.forEach(function (t) { var q = L.things[t.id], d = Math.hypot(P.x - q.x, P.z - q.z); labels[t.id].visible = false && Math.hypot(camera.position.x - q.x, camera.position.z - q.z) > 7;   /* not the one right in front of the lens */ if (d < bd) { bd = d; best = t; } });
    if ((best && best.id) !== (near && near.id)) { near = best; var b = $('prompt'); if (near) { b.innerHTML = '<span aria-hidden="true">' + near.icon + '</span> 看看「' + esc(near.name) + '」<kbd>E</kbd>'; b.hidden = false; } else b.hidden = true; paint(); }
    var hb = null; M.BRANDS.forEach(function (b2) { var h = L.houses[b2.id]; if (Math.hypot(P.x - h.x - Math.cos(h.a) * 6, P.z - h.z - Math.sin(h.a) * 6) < 9) hb = b2; });
    if ((hb && hb.id) !== seenHouse) { seenHouse = hb && hb.id; if (hb) say(hb.name + ' 馆 · ' + hb.about); }
  }
  function paint() { var on = cur && cur.thing ? cur.thing : near && near.id; Object.keys(pins).forEach(function (id) { pins[id].material.map = id === on ? PIN_ON : PIN; }); }
  function ideaRow(id) { var n = M.node(id), sj = M.subject(n.subject); return '<li><i style="background:' + sj.color + '"></i><small>' + esc(sj.name) + '</small><b>' + esc(n.name) + '</b><span>' + esc(n.about) + '</span></li>'; }
  function thingRow(t) { return '<button type="button" class="thing" data-thing="' + t.id + '"><span aria-hidden="true">' + t.icon + '</span><b>' + esc(t.name) + '</b><small>' + esc(M.STAGES[t.stage].name) + (t.brand ? ' · ' + esc(M.brand(t.brand).name) : '') + '</small></button>'; }
  function open(u) {
    cur = u; var el = $('card'), h = '';
    if (u.thing) { var t = M.thing(u.thing), b = t.brand && M.brand(t.brand); h = '<p class="k">第 ' + t.num + ' 件 · ' + esc(M.STAGES[t.stage].name) + ' ' + esc(M.STAGES[t.stage].age) + '</p><h2><span aria-hidden="true">' + t.icon + '</span> ' + esc(t.name) + '</h2><p class="en">' + esc(t.en) + (b ? ' · <button type="button" class="link" data-brand="' + b.id + '">' + esc(b.name) + ' 馆</button>' : '') + '</p><p class="about">' + esc(t.about) + '</p><p class="k">从它能学到</p><ul class="paths">' + t.ideas.map(ideaRow).join('') + '</ul>'; }
    else if (u.brand) { var br = M.brand(u.brand), ts = M.THINGS.filter(function (x) { return x.brand === br.id; }); h = '<p class="k">品牌馆</p><h2>' + esc(br.name) + ' <small>' + esc(br.zh) + '</small></h2><p class="about">' + esc(br.about) + '</p><p class="k">馆里陈列的 ' + ts.length + ' 件</p><div class="things">' + ts.map(thingRow).join('') + '</div>'; }
    else if (u.stage != null) { var st = M.STAGES[u.stage], ss = M.THINGS.filter(function (x) { return x.stage === st.id; }); h = '<p class="k">人生阶段</p><h2>' + esc(st.name) + ' <small>' + esc(st.age) + '</small></h2><p class="k">这个阶段的 ' + ss.length + ' 件 · 点一件就走到它跟前</p><div class="things">' + ss.map(thingRow).join('') + '</div>'; }
    el.innerHTML = '<button type="button" class="x" data-x aria-label="关上">✕</button>' + h; el.hidden = false; document.body.classList.add('reading'); paint();
  }
  function close() { cur = null; $('card').hidden = true; document.body.classList.remove('reading'); [].forEach.call(document.querySelectorAll('#stages button, #brands button'), function (b) { b.setAttribute('aria-pressed', 'false'); }); paint(); }
  $('card').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-x')) return close(); if (b.hasAttribute('data-thing')) { var id = b.getAttribute('data-thing'); goThing(id); return open({ thing: id }); } if (b.hasAttribute('data-brand')) { var bid = b.getAttribute('data-brand'); goHouse(bid); open({ brand: bid }); } });
  $('prompt').addEventListener('click', function () { if (near) open({ thing: near.id }); });
  var sayT = 0; function say(t) { var el = $('say'); el.textContent = t; el.hidden = false; clearTimeout(sayT); sayT = setTimeout(function () { el.hidden = true; }, 3200); }
  $('stages').innerHTML = M.STAGES.map(function (st) { return '<button type="button" data-stage="' + st.id + '" aria-pressed="false"><b>' + esc(st.name) + '</b><small>' + esc(st.age) + ' · ' + M.THINGS.filter(function (t) { return t.stage === st.id; }).length + '</small></button>'; }).join('');
  $('brands').innerHTML = M.BRANDS.map(function (b) { return '<button type="button" data-brand="' + b.id + '" aria-pressed="false"><i style="background:' + b.color + '"></i>' + esc(b.name) + '</button>'; }).join('');
  $('stages').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; close(); b.setAttribute('aria-pressed', 'true'); open({ stage: +b.getAttribute('data-stage') }); });
  $('brands').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var id = b.getAttribute('data-brand'); close(); b.setAttribute('aria-pressed', 'true'); goHouse(id); open({ brand: id }); canvas.focus(); });
  function listAll() { $('boot').innerHTML = '<p>这台设备打不开 3D 画面。五十件物品：</p>' + M.THINGS.map(function (t) { return '<p>' + t.icon + ' <b>' + esc(t.name) + '</b> — ' + esc(t.about) + '</p>'; }).join(''); }

  // ---- keys, looking round, tapping, the joystick
  window.addEventListener('keydown', function (e) { var k = e.key.toLowerCase(); if (k === 'escape') return close(); if (k === 'e' || k === 'enter') { if (near && !(e.target && e.target.closest && e.target.closest('#card'))) { open({ thing: near.id }); e.preventDefault(); } return; } keys[k] = true; if (k.indexOf('arrow') === 0) e.preventDefault(); });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; }); window.addEventListener('blur', function () { keys = {}; });
  var drag = null, ray = new THREE.Raycaster();
  function pickAt(x, y) {
    var r = canvas.getBoundingClientRect(), best = null, bd = 34, v = new THREE.Vector3();
    Object.keys(pins).forEach(function (id) { v.copy(pins[id].position).project(camera); if (v.z > 1) return; var d = Math.hypot(r.left + (v.x + 1) / 2 * r.width - x, r.top + (1 - v.y) / 2 * r.height - y); if (d < bd) { bd = d; best = id; } });
    if (best) return { thing: best };
    ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera); var hs = ray.intersectObjects(picks, false), first = null; for (var i = 0; i < hs.length; i++) { var u = hs[i].object.userData; if (u.thing) return u; if (!first) first = u; } return first;
  }
  canvas.addEventListener('pointerdown', function (e) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
  canvas.addEventListener('pointermove', function (e) { if (!drag || drag.id !== e.pointerId) return; P.yaw -= (e.clientX - drag.x) * 0.006; P.pitch = Math.max(0.02, Math.min(1.2, P.pitch + (e.clientY - drag.y) * 0.004)); drag.x = e.clientX; drag.y = e.clientY; });
  function up(e) { if (!drag || drag.id !== e.pointerId) return; var moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0); drag = null; if (moved > 7 || e.type !== 'pointerup') return; var u = pickAt(e.clientX, e.clientY); if (!u) return close(); if (u.thing) { var q = L.things[u.thing]; if (Math.hypot(P.x - q.x, P.z - q.z) > 8) goThing(u.thing); open({ thing: u.thing }); } else if (u.brand) { goHouse(u.brand); open({ brand: u.brand }); } }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', function (e) { e.preventDefault(); P.dist = Math.max(3.5, Math.min(60, P.dist * (e.deltaY > 0 ? 1.1 : 0.91))); }, { passive: false });
  var pad = $('pad'), knob = $('knob'), padId = null;
  function padMove(e) { var r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } joy.x = x; joy.y = y; knob.style.transform = 'translate(' + x * 30 + 'px,' + y * 30 + 'px)'; }
  pad.addEventListener('pointerdown', function (e) { padId = e.pointerId; try { pad.setPointerCapture(padId); } catch (x) {} padMove(e); e.preventDefault(); });
  pad.addEventListener('pointermove', function (e) { if (e.pointerId === padId) padMove(e); });
  function padEnd(e) { if (e.pointerId !== padId) return; padId = null; joy.x = joy.y = 0; knob.style.transform = ''; }
  pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);

  function size() { var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } }
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now; size(); step(dt); findNear();
    var cp = Math.cos(P.pitch), tx = P.x, ty = GY + 1.7, tz = P.z; camera.position.set(tx + Math.sin(P.yaw) * cp * P.dist, ty + Math.sin(P.pitch) * P.dist, tz + Math.cos(P.yaw) * cp * P.dist); camera.lookAt(tx, ty, tz);
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  $('boot').hidden = true; step(0); canvas.tabIndex = 0; requestAnimationFrame(frame);
  if (/[?&]thing=([\w-]+)/.test(location.search) && M.thing(RegExp.$1)) { goThing(RegExp.$1); open({ thing: RegExp.$1 }); }
  window.MinestMaterial = { open: open, close: close, goThing: goThing, goHouse: goHouse, player: P, near: function () { return near && near.id; }, current: function () { return cur; }, counts: function () { return { pins: Object.keys(pins).length, houses: Object.keys(houseGroups).length, lines: world.children.filter(function (o) { return o.isLine; }).length }; }, screenOf: function (id) { var v = pins[id].position.clone().project(camera), r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; } };
})();
