/* Minest · 文学世界 — walking the island. three.js scene from the island (lit/world.js) meshed by the Philosophers'
   Island's own mesher and textures; a name over every house and a breathing ring over every door (the way the
   Philosophers' Island marks its doors); walk in to the lit stand, or tap the ring, and the work opens: what it is,
   three threads, a question to carry, and the doors it leads to in the other districts. 🧭 lists all 28 and takes
   you to any of them. What you have read or seen is kept on this device (minest.literature.seen.v1). */
(function () {
  'use strict';
  var D = window.LitData, LW = window.LitWorld, $ = function (id) { return document.getElementById(id); };
  var KEY = 'minest.literature.seen.v1', seen = {};
  try { seen = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  function saveSeen() { try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var reduced = false; try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var world = LW.create(D.WORKS), houseOf = {}; world.houses.forEach(function (h) { houseOf[h.id] = h; });
  var canvas = $('gl'), renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true }); } catch (e) { $('boot').textContent = '这台设备打不开 3D 画面。可以在下面的名单里读每一部作品。'; document.body.classList.add('no-gl'); buildCompass(); toggleCompass(true); return; }
  var isTouch = false; try { isTouch = matchMedia('(pointer: coarse)').matches; } catch (e) {}
  renderer.setPixelRatio(Math.min(isTouch ? 1.5 : 2, window.devicePixelRatio || 1));
  var shadows = !isTouch && !/[?&]q=low/.test(location.search);
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xcfe6f7, 0.0052);
  var camera = new THREE.PerspectiveCamera(70, 1, 0.1, 900);
  // the sky: a dome that goes from a pale horizon to blue, and a soft sun
  var skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256; var sk = skyC.getContext('2d'), sg0 = sk.createLinearGradient(0, 0, 0, 256);
  sg0.addColorStop(0, '#3f86d8'); sg0.addColorStop(0.45, '#8fc3ee'); sg0.addColorStop(0.62, '#e6f1f8'); sg0.addColorStop(1, '#e6f1f8'); sk.fillStyle = sg0; sk.fillRect(0, 0, 4, 256);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyC), side: THREE.BackSide, fog: false, depthWrite: false })); scene.add(dome);
  scene.add(new THREE.HemisphereLight(0xd6e8ff, 0x7a6a55, 0.66));
  var sun = new THREE.DirectionalLight(0xfff0d2, 0.9); sun.position.set(LW.W / 2 + 70, 120, LW.D / 2 + 95); sun.target.position.set(LW.W / 2, 12, LW.D / 2); scene.add(sun, sun.target);
  if (shadows) { sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); var SH = 96; sun.shadow.camera.left = -SH; sun.shadow.camera.right = SH; sun.shadow.camera.top = SH; sun.shadow.camera.bottom = -SH; sun.shadow.camera.near = 1; sun.shadow.camera.far = 420; sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; }
  var sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshPhongMaterial({ color: 0x2f86c8, specular: 0xbfe6ff, shininess: 70, transparent: true, opacity: 0.88 })); sea.rotation.x = -Math.PI / 2; sea.position.set(LW.W / 2, LW.WATER_Y, LW.D / 2); scene.add(sea);

  // ---- the island's blocks
  var atlas = new THREE.CanvasTexture(PITex.buildCanvas()); atlas.magFilter = THREE.NearestFilter; atlas.minFilter = THREE.NearestFilter; atlas.generateMipmaps = false;
  var matWorld = new THREE.MeshLambertMaterial({ vertexColors: true, map: atlas }), matGlow = new THREE.MeshBasicMaterial({ vertexColors: true, map: atlas });
  var CH = 16;
  for (var cz = 0; cz < Math.ceil(LW.D / CH); cz++) for (var cx = 0; cx < Math.ceil(LW.W / CH); cx++) {
    var g = PIMesher.buildChunk(world, cx, cz, CH);
    if (g.opaque) { var mo = new THREE.Mesh(g.opaque, matWorld); mo.castShadow = mo.receiveShadow = shadows; scene.add(mo); } if (g.glow) scene.add(new THREE.Mesh(g.glow, matGlow)); if (g.lit) scene.add(new THREE.Mesh(g.lit, matGlow));
  }

  // the smooth roofs, chimney pots, grass and flowers: the Philosophers' Island's own props builder
  var props = null; try { props = PIProps.build(world, THREE, scene, { isTouch: isTouch }); } catch (e) { if (window.console) console.warn('props', e); }

  // ---- a name over every house, a ring over every door
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  var FONT = 'system-ui,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif', SERIF = '"Songti SC","Noto Serif CJK SC",Georgia,serif';
  function css(c, k) { k = k == null ? 1 : k; return 'rgb(' + c.map(function (v) { return Math.round(Math.min(1, v * k) * 255); }).join(',') + ')'; }
  function fitText(x, t, max, fs, font, min) { x.font = font.replace('%', fs); while (x.measureText(t).width > max && fs > (min || 14)) { fs -= 2; x.font = font.replace('%', fs); } return fs; }
  /* the sign over the door, in the district's own material: carved stone · a lit marquee · a wooden board · a painted board */
  function signTex(w) {
    var c = document.createElement('canvas'); c.width = 640; c.height = 144; var x = c.getContext('2d'), d = w.district;
    if (d === 'film') { x.fillStyle = '#16110f'; x.fillRect(0, 0, 640, 144); x.fillStyle = '#fff3c4'; for (var i = 0; i < 22; i++) { x.beginPath(); x.arc(16 + i * 29, 12, 5, 0, 7); x.arc(16 + i * 29, 132, 5, 0, 7); x.fill(); } x.fillStyle = '#fff8e6'; x.fillRect(22, 24, 596, 96); x.fillStyle = '#1b1414'; }
    else if (d === 'classics') { x.fillStyle = '#d9cdb0'; x.fillRect(0, 0, 640, 144); x.strokeStyle = '#8b7b58'; x.lineWidth = 6; x.strokeRect(9, 9, 622, 126); x.strokeStyle = '#f2ead6'; x.lineWidth = 2; x.strokeRect(16, 16, 608, 112); x.fillStyle = '#3d3222'; }
    else if (d === 'animation') { x.fillStyle = '#7a5433'; x.fillRect(0, 0, 640, 144); x.strokeStyle = 'rgba(40,24,10,.35)'; x.lineWidth = 2; for (var k = 0; k < 9; k++) { x.beginPath(); x.moveTo(0, 10 + k * 16); x.bezierCurveTo(200, 4 + k * 16, 420, 18 + k * 16, 640, 9 + k * 16); x.stroke(); } x.fillStyle = '#fff4dc'; }
    else { x.fillStyle = css(w.color, 0.92); rr(x, 4, 4, 632, 136, 34); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 8; rr(x, 12, 12, 616, 120, 28); x.stroke(); x.fillStyle = '#fff'; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; var f = d === 'classics' ? SERIF : FONT, fs = fitText(x, w.name, 560, 62, '800 %px ' + f, 30); x.fillText(w.name, 320, 60);
    x.globalAlpha = 0.78; fitText(x, w.en, 560, 26, (d === 'classics' ? 'italic ' : '') + '600 %px ' + (d === 'classics' ? 'Georgia,serif' : FONT), 14); x.fillText(w.en, 320, 108); x.globalAlpha = 1;
    return new THREE.CanvasTexture(c);
  }
  /* the poster on the back wall: drawn here for every work (its colour, its sign, its name) — not a real cover */
  function posterTex(w) {
    var c = document.createElement('canvas'); c.width = 384; c.height = 512; var x = c.getContext('2d'), d = w.district, g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, css(w.color, 1.12)); g.addColorStop(1, css(w.color, 0.55)); x.fillStyle = g; x.fillRect(0, 0, 384, 512);
    if (d === 'film') { x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, 384, 40); x.fillRect(0, 472, 384, 40); x.fillStyle = '#f6efdc'; for (var i = 0; i < 9; i++) { x.fillRect(14 + i * 42, 11, 22, 18); x.fillRect(14 + i * 42, 483, 22, 18); } }
    else if (d === 'classics') { x.strokeStyle = 'rgba(255,240,200,.85)'; x.lineWidth = 5; x.strokeRect(20, 20, 344, 472); x.lineWidth = 1.5; x.strokeRect(30, 30, 324, 452); }
    else if (d === 'animation') { x.fillStyle = 'rgba(255,255,255,.16)'; for (var k = 0; k < 14; k++) { x.beginPath(); x.arc((k * 97) % 384, (k * 151) % 512, 8 + (k % 4) * 9, 0, 7); x.fill(); } }
    else { x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 22, 22, 340, 468, 30); x.fill(); x.fillStyle = css(w.color, 0.9); rr(x, 34, 34, 316, 300, 22); x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '170px ' + FONT; x.fillText(w.icon, 192, d === 'picture' ? 188 : 200);
    var light = d !== 'picture'; x.fillStyle = light ? '#fff' : '#22283a'; x.shadowColor = light ? 'rgba(0,0,0,.45)' : 'transparent'; x.shadowBlur = 8;
    fitText(x, w.name, 320, 58, '900 %px ' + (d === 'classics' ? SERIF : FONT), 28); x.fillText(w.name, 192, d === 'picture' ? 380 : 352);
    x.shadowBlur = 0; x.globalAlpha = 0.86; fitText(x, w.en, 320, 24, 'italic 600 %px Georgia,serif', 13); x.fillText(w.en, 192, d === 'picture' ? 424 : 400);
    fitText(x, w.by.split(' · ')[0], 320, 22, '700 %px ' + FONT, 12); x.fillText(w.by.split(' · ')[0], 192, d === 'picture' ? 456 : 438); x.globalAlpha = 1;
    return new THREE.CanvasTexture(c);
  }
  function labelTex(w) {   // seen from far: which house is which
    var c = document.createElement('canvas'); c.width = 512; c.height = 112; var x = c.getContext('2d'), d = D.district(w.district);
    x.fillStyle = 'rgba(16,24,40,.78)'; rr(x, 4, 4, 504, 104, 52); x.fill(); x.strokeStyle = css(d.color); x.lineWidth = 6; rr(x, 4, 4, 504, 104, 52); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; var t = w.icon + ' ' + w.name; fitText(x, t, 460, 60, '800 %px ' + FONT, 28); x.fillText(t, 256, 58);
    return new THREE.CanvasTexture(c);
  }
  var rings = [], tick = [], labels = [], books = [];
  (function lamps() {   // slim street lamps: a stone foot, an iron post, a small lantern that glows
    var iron = new THREE.MeshLambertMaterial({ color: 0x2a2d33 }), stone = new THREE.MeshLambertMaterial({ color: 0xcfc8b6 }), glass = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
    var post = new THREE.CylinderGeometry(0.06, 0.08, 2.5, 8), foot = new THREE.BoxGeometry(0.36, 0.3, 0.36), lant = new THREE.BoxGeometry(0.3, 0.36, 0.3), cap = new THREE.ConeGeometry(0.3, 0.2, 4);
    (world.lampPosts || []).forEach(function (q) {
      var g = new THREE.Group(); g.position.set(q[0], q[1], q[2]);
      var a = new THREE.Mesh(foot, stone); a.position.y = 0.15; var b = new THREE.Mesh(post, iron); b.position.y = 1.5; b.castShadow = shadows; var c = new THREE.Mesh(lant, glass); c.position.y = 2.9; var d = new THREE.Mesh(cap, iron); d.position.y = 3.18; d.rotation.y = Math.PI / 4;
      g.add(a, b, c, d); scene.add(g);
    });
  })();
  (function title() {   // over the open book on the square
    var c = document.createElement('canvas'); c.width = 768; c.height = 224; var x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#10182b'; x.font = '900 104px ' + SERIF; x.fillText('文学世界', 384, 84); x.fillStyle = '#5b4a2a'; x.font = 'italic 600 34px Georgia,serif'; x.fillText('Literature World  ·  ' + D.WORKS.length + ' 部作品', 384, 178);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.set(world.centre.x + 0.5, world.spawn.y + 5.4, world.centre.z + 0.5); scene.add(m);
  })();
  var frameMat = { classics: new THREE.MeshLambertMaterial({ color: 0x5b3c22 }), film: new THREE.MeshLambertMaterial({ color: 0xc9a353 }), animation: new THREE.MeshLambertMaterial({ color: 0x4c3522 }), picture: new THREE.MeshLambertMaterial({ color: 0xffffff }) };
  var pageMat = new THREE.MeshLambertMaterial({ color: 0xfbf6e6 });
  world.houses.forEach(function (h) {
    var w = D.byId(h.id), d = D.district(w.district), col = new THREE.Color(d.color[0], d.color[1], d.color[2]), ry = Math.atan2(h.F[0], h.F[1]);
    // the sign over the door
    var sign = new THREE.Group(); sign.position.set(h.sign.x, h.sign.y + (w.district === 'film' ? 1.35 : 0), h.sign.z); sign.rotation.y = ry; scene.add(sign);
    var sw = 4.2, sh = 0.94, board = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.16, sh + 0.16, 0.1), frameMat[w.district]); board.castShadow = shadows; sign.add(board);
    var face = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: signTex(w) })); face.position.z = 0.056; sign.add(face);
    // the poster on the back wall, in a frame
    var po = new THREE.Group(); po.position.set(h.poster.x, h.poster.y, h.poster.z); po.rotation.y = ry; scene.add(po);
    po.add(new THREE.Mesh(new THREE.BoxGeometry(2.14, 2.82, 0.08), frameMat[w.district]));
    var pf = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 2.64), new THREE.MeshBasicMaterial({ map: posterTex(w) })); pf.position.z = 0.045; po.add(pf);
    // the book lying open on the lectern (it turns slowly towards whoever comes in)
    var bk = new THREE.Group(); bk.position.set(h.stand.x, h.stand.y + 0.12, h.stand.z); bk.rotation.y = ry; scene.add(bk); books.push(bk);
    var cover = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.62), new THREE.MeshLambertMaterial({ color: new THREE.Color(w.color[0] * 0.7, w.color[1] * 0.7, w.color[2] * 0.7) })); bk.add(cover);
    [-1, 1].forEach(function (sd) { var pg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.56), pageMat); pg.position.set(sd * 0.22, 0.06, 0); pg.rotation.z = -sd * 0.16; bk.add(pg); });
    var glow = new THREE.PointLight(0xffe6b0, 0.55, 7); glow.position.set(h.stand.x, h.stand.y + 1.4, h.stand.z); scene.add(glow);
    // far away: a small name floating over the roof; it fades as you come near
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(w), transparent: true, depthWrite: false })); sp.scale.set(5.5, 1.2, 1); sp.position.set(h.x, h.top + 1.2, h.z); scene.add(sp); labels.push(sp);
    // the ring over the path to the door
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 8, 44), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 })); ring.position.set(h.door.x + h.F[0] * 2.2, h.g + 0.14, h.door.z + h.F[1] * 2.2); ring.rotation.x = Math.PI / 2;   // a ring of light on the path, not in front of the sign ring.userData.id = h.id; scene.add(ring); rings.push(ring);
    var mark = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd84a })); mark.position.copy(ring.position); mark.visible = !!seen[h.id]; scene.add(mark); h.mark = mark;
    var hit = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.copy(ring.position); hit.userData.id = h.id; scene.add(hit); tick.push(hit);
    var hit2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 0.4), new THREE.MeshBasicMaterial({ visible: false })); hit2.position.copy(po.position); hit2.rotation.y = ry; hit2.userData.id = h.id; scene.add(hit2); tick.push(hit2);   // the poster can be tapped too
  });

  // ---- walking
  var P = { x: world.spawn.x, y: world.spawn.y, z: world.spawn.z, vy: 0, yaw: world.spawn.yaw, pitch: -0.08 }, keys = {}, joy = { x: 0, y: 0 };
  function solid(x, y, z) { return world.get(Math.floor(x), Math.floor(y), Math.floor(z)) !== 0; }
  function blocked(x, y, z) { var r = 0.28; for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) if (solid(x + a * r, y + 0.1, z + b * r) || solid(x + a * r, y + 1.5, z + b * r)) return true; return false; }
  function step(dt) {
    var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y, s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x, turn = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
    P.yaw -= turn * 1.9 * dt;
    var n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n; }
    var sp = (keys.shift ? 9 : 5.4) * dt, dx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * s) * sp, dz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * s) * sp;
    [[dx, 0], [0, dz]].forEach(function (m) {
      var nx = P.x + m[0], nz = P.z + m[1];
      if (!blocked(nx, P.y, nz)) { P.x = nx; P.z = nz; }
      else if (!blocked(nx, P.y + 1.05, nz) && !solid(P.x, P.y + 2.6, P.z)) { P.x = nx; P.z = nz; P.y += 1.05; }   // one block up: the hill, a doorstep
    });
    P.vy -= 22 * dt; var ny = P.y + P.vy * dt;
    if (P.vy <= 0 && solid(P.x, ny, P.z)) { P.y = Math.floor(ny) + 1; P.vy = 0; } else P.y = ny;
    if (P.y < LW.WATER_Y - 1.2) { P.x = world.spawn.x; P.y = world.spawn.y + 1; P.z = world.spawn.z; P.vy = 0; say('回到广场'); }   // walked into the sea
    P.x = Math.max(2, Math.min(LW.W - 2, P.x)); P.z = Math.max(2, Math.min(LW.D - 2, P.z));
  }
  function goTo(id) {
    var h = houseOf[id]; if (!h) return;
    P.x = h.entry.x; P.z = h.entry.z; P.y = h.entry.y + 0.05; P.vy = 0; P.yaw = Math.atan2(h.entry.x - h.door.x, h.entry.z - h.door.z); P.pitch = 0.1;
    var w = D.byId(id); say(w.icon + ' ' + w.name + ' · ' + D.district(w.district).name);
  }

  // ---- what is near, and opening a work
  var near = null, open = null;
  function findNear() {
    var best = null, bd = 4.2;
    world.houses.forEach(function (h) { var d = Math.min(Math.hypot(P.x - h.stand.x, P.z - h.stand.z), Math.hypot(P.x - h.door.x, P.z - h.door.z) + 0.8); if (d < bd && Math.abs(P.y - h.g) < 3) { bd = d; best = h; } });
    if ((best && best.id) !== (near && near.id)) { near = best; var b = $('prompt'); if (near) { var w = D.byId(near.id); b.innerHTML = '<span aria-hidden="true">' + w.icon + '</span> 打开《' + esc(w.name) + '》<kbd>E</kbd>'; b.hidden = false; } else b.hidden = true; }
  }
  function show(id) {
    var w = D.byId(id); if (!w) return; open = id; var d = D.district(w.district), el = $('card');
    el.style.setProperty('--tint', 'rgb(' + w.color.map(function (v) { return Math.round(v * 255); }).join(',') + ')');
    el.innerHTML = '<button type="button" class="x" data-x aria-label="关上">✕</button><p class="where">' + d.icon + ' ' + esc(d.name) + ' · 第 ' + w.num + ' 站</p><h2><span aria-hidden="true">' + w.icon + '</span> ' + esc(w.name) + '</h2><p class="en">' + esc(w.en) + '</p><p class="by">' + esc(w.by) + ' · ' + esc(w.year) + '</p>' +
      '<p class="about">' + esc(w.about) + '</p><ul class="threads" aria-label="三条线索">' + w.threads.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<div class="ask"><b>带着这个问题进去</b><p>' + esc(w.ask) + '</p></div>' +
      '<div class="next"><b>从这里通往</b>' + w.next.map(function (n) { var o = D.byId(n), od = D.district(o.district); return '<button type="button" data-go="' + o.id + '"><span aria-hidden="true">' + o.icon + '</span> ' + esc(o.name) + '<small>' + od.icon + ' ' + esc(od.name) + (seen[o.id] ? ' · ✓' : '') + '</small></button>'; }).join('') + '</div>' +
      '<button type="button" class="seen' + (seen[id] ? ' on' : '') + '" data-seen aria-pressed="' + !!seen[id] + '">' + (seen[id] ? '✓ ' + d.verb + '了 · 再点一下取消' : '我' + d.verb + '了') + '</button>';
    el.hidden = false; document.body.classList.add('reading'); el.querySelector('[data-x]').focus();
  }
  function hide() { open = null; $('card').hidden = true; document.body.classList.remove('reading'); canvas.focus(); }
  $('card').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-x')) return hide();
    if (b.hasAttribute('data-go')) { var id = b.getAttribute('data-go'); hide(); goTo(id); return; }
    if (b.hasAttribute('data-seen')) { if (seen[open]) delete seen[open]; else seen[open] = Date.now(); saveSeen(); houseOf[open].mark.visible = !!seen[open]; buildCompass(); show(open); }
  });
  $('prompt').addEventListener('click', function () { if (near) show(near.id); });
  var sayT = 0; function say(t) { var el = $('say'); el.textContent = t; el.hidden = false; clearTimeout(sayT); sayT = setTimeout(function () { el.hidden = true; }, 2600); }

  // ---- the compass: every work, by district
  function buildCompass() {
    var total = D.WORKS.filter(function (w) { return seen[w.id]; }).length;
    $('compassBtn').innerHTML = '🧭 文学地图 <small>' + total + ' / ' + D.WORKS.length + '</small>';
    $('compass').innerHTML = '<div class="head"><h2>文学世界</h2><button type="button" class="x" data-x aria-label="关上地图">✕</button></div><p class="note">' + esc(D.LIST_NOTE) + '</p>' + D.DISTRICTS.map(function (d) {
      var ws = D.WORKS.filter(function (w) { return w.district === d.id; }), n = ws.filter(function (w) { return seen[w.id]; }).length;
      return '<section style="--tint:rgb(' + d.color.map(function (v) { return Math.round(v * 255); }).join(',') + ')"><h3>' + d.icon + ' ' + esc(d.name) + ' <small>' + esc(d.en) + ' · ' + d.verb + ' ' + n + ' / ' + ws.length + '</small></h3><p>' + esc(d.blurb) + '</p><div class="list">' +
        ws.map(function (w) { return '<div class="row"><button type="button" class="go" data-go="' + w.id + '"><span aria-hidden="true">' + w.icon + '</span><b>' + esc(w.name) + '</b><small>' + esc(w.by) + '</small>' + (seen[w.id] ? '<i aria-label="' + d.verb + '了">✓</i>' : '') + '</button><button type="button" class="read" data-read="' + w.id + '" aria-label="打开《' + esc(w.name) + '》">读一读</button></div>'; }).join('') + '</div></section>';
    }).join('');
  }
  function toggleCompass(on) { var c = $('compass'); c.hidden = on === undefined ? !c.hidden : !on; document.body.classList.toggle('mapping', !c.hidden); if (!c.hidden) c.querySelector('[data-x]').focus(); }
  $('compassBtn').addEventListener('click', function () { toggleCompass(); });
  $('compass').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-x')) return toggleCompass(false);
    if (b.hasAttribute('data-go')) { toggleCompass(false); goTo(b.getAttribute('data-go')); }
    if (b.hasAttribute('data-read')) { toggleCompass(false); goTo(b.getAttribute('data-read')); show(b.getAttribute('data-read')); }
  });
  buildCompass();

  // ---- keys, mouse, touch
  window.addEventListener('keydown', function (e) {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; var k = e.key.toLowerCase();
    if (k === 'escape') { if (open) hide(); else if (!$('compass').hidden) toggleCompass(false); return; }
    if (open || !$('compass').hidden) return;
    if (k === 'e' || k === 'enter') { if (near) { show(near.id); e.preventDefault(); } return; }
    if (k === 'm') return toggleCompass(true);
    if (k === ' ' && P.vy === 0) { P.vy = 7.5; e.preventDefault(); return; }
    keys[k] = true; if (k.indexOf('arrow') === 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  var look = null, ray = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', function (e) { look = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
  canvas.addEventListener('pointermove', function (e) { if (!look || look.id !== e.pointerId) return; P.yaw -= (e.clientX - look.x) * 0.005; P.pitch = Math.max(-1.2, Math.min(1.2, P.pitch - (e.clientY - look.y) * 0.005)); look.x = e.clientX; look.y = e.clientY; });
  canvas.addEventListener('pointerup', function (e) {
    if (!look || look.id !== e.pointerId) return; var moved = Math.hypot(e.clientX - look.x0, e.clientY - look.y0); look = null; if (moved > 8) return;
    var r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    var hits = ray.intersectObjects(tick, false); if (hits.length && hits[0].distance < 40) { var id = hits[0].object.userData.id; if (hits[0].distance > 9) goTo(id); else show(id); }   // a far ring: go there · a near one: open it
  });
  canvas.addEventListener('pointercancel', function () { look = null; });
  var pad = $('pad'), knob = $('knob'), padId = null;
  function padMove(e) { var r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } joy.x = x; joy.y = y; knob.style.transform = 'translate(' + x * 30 + 'px,' + y * 30 + 'px)'; }
  pad.addEventListener('pointerdown', function (e) { padId = e.pointerId; try { pad.setPointerCapture(padId); } catch (x) {} padMove(e); e.preventDefault(); });
  pad.addEventListener('pointermove', function (e) { if (e.pointerId === padId) padMove(e); });
  function padEnd(e) { if (e.pointerId !== padId) return; padId = null; joy.x = joy.y = 0; knob.style.transform = ''; }
  pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);

  // ---- the frame
  function size() { var w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } }
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now; size();
    if (!open && $('compass').hidden) step(dt);
    findNear();
    camera.position.set(P.x, P.y + 1.62, P.z); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
    var k = reduced ? 1 : 1 + Math.sin(now / 520) * 0.12;
    for (var i = 0; i < rings.length; i++) { rings[i].scale.set(k, k, 1); var dl = Math.hypot(P.x - labels[i].position.x, P.z - labels[i].position.z); labels[i].material.opacity = Math.max(0, Math.min(1, (dl - 14) / 10, (64 - dl) / 12)); labels[i].visible = dl > 14 && dl < 64; }   // names float over roofs at middle distance only: near, the sign says it; far, they would pile up
    dome.position.set(P.x, 0, P.z); if (props) try { props.update(dt, now / 1000, camera.position, 0); } catch (e) { props = null; }
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  $('boot').hidden = true; canvas.tabIndex = 0; requestAnimationFrame(frame);
  if (/[?&]work=([\w-]+)/.test(location.search)) { var q = RegExp.$1; if (D.byId(q)) { goTo(q); show(q); } }
  window.MinestLiterature = { goTo: goTo, show: show, hide: hide, player: P, world: world, seen: function () { return seen; }, near: function () { return near && near.id; } };
})();
