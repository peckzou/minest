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
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  var scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9d8ff); scene.fog = new THREE.Fog(0xa9d8ff, 70, 210);
  var camera = new THREE.PerspectiveCamera(70, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 0.92));
  var sun = new THREE.DirectionalLight(0xfff2d6, 0.75); sun.position.set(60, 120, 40); scene.add(sun);
  var sea = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshLambertMaterial({ color: 0x3f8fd0, transparent: true, opacity: 0.86 })); sea.rotation.x = -Math.PI / 2; sea.position.set(LW.W / 2, LW.WATER_Y, LW.D / 2); scene.add(sea);

  // ---- the island's blocks
  var atlas = new THREE.CanvasTexture(PITex.buildCanvas()); atlas.magFilter = THREE.NearestFilter; atlas.minFilter = THREE.NearestFilter; atlas.generateMipmaps = false;
  var matWorld = new THREE.MeshLambertMaterial({ vertexColors: true, map: atlas }), matGlow = new THREE.MeshBasicMaterial({ vertexColors: true, map: atlas });
  var CH = 16;
  for (var cz = 0; cz < Math.ceil(LW.D / CH); cz++) for (var cx = 0; cx < Math.ceil(LW.W / CH); cx++) {
    var g = PIMesher.buildChunk(world, cx, cz, CH);
    if (g.opaque) scene.add(new THREE.Mesh(g.opaque, matWorld)); if (g.glow) scene.add(new THREE.Mesh(g.glow, matGlow)); if (g.lit) scene.add(new THREE.Mesh(g.lit, matGlow));
  }

  // ---- a name over every house, a ring over every door
  function labelTex(w) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 160; var x = c.getContext('2d'), d = D.district(w.district), col = 'rgb(' + d.color.map(function (v) { return Math.round(v * 255); }).join(',') + ')';
    x.fillStyle = 'rgba(16,24,40,.82)'; rr(x, 4, 4, 504, 152, 28); x.fill(); x.strokeStyle = col; x.lineWidth = 8; rr(x, 4, 4, 504, 152, 28); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; var t = w.icon + ' ' + w.name, fs = 68; x.font = '800 ' + fs + 'px system-ui,"PingFang SC",sans-serif';
    while (x.measureText(t).width > 470 && fs > 30) { fs -= 4; x.font = '800 ' + fs + 'px system-ui,"PingFang SC",sans-serif'; }
    x.fillText(t, 256, 66); x.fillStyle = '#cfd8e6'; fs = 30; x.font = '600 ' + fs + 'px system-ui,sans-serif'; while (x.measureText(w.en).width > 470 && fs > 16) { fs -= 2; x.font = '600 ' + fs + 'px system-ui,sans-serif'; } x.fillText(w.en, 256, 122);
    return new THREE.CanvasTexture(c);
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  var rings = [], tick = [];
  world.houses.forEach(function (h) {
    var w = D.byId(h.id), d = D.district(w.district), col = new THREE.Color(d.color[0], d.color[1], d.color[2]);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(w), depthTest: true, transparent: true })); sp.scale.set(9.6, 3, 1); sp.position.set(h.x, h.top + 1.5, h.z); scene.add(sp);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 10, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })); ring.position.set(h.door.x + (h.entry.x - h.door.x) * 0.34, h.g + 3.9, h.door.z + (h.entry.z - h.door.z) * 0.34); ring.rotation.x = Math.PI / 2; ring.userData.id = h.id; scene.add(ring); rings.push(ring);
    var mark = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd84a })); mark.position.copy(ring.position); mark.visible = !!seen[h.id]; scene.add(mark); h.mark = mark;
    var hit = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.copy(ring.position); hit.userData.id = h.id; scene.add(hit); tick.push(hit);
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
    P.x = h.entry.x; P.z = h.entry.z; P.y = h.entry.y + 0.05; P.vy = 0; P.yaw = Math.atan2(h.entry.x - h.door.x, h.entry.z - h.door.z); P.pitch = 0.16;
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
    for (var i = 0; i < rings.length; i++) { rings[i].scale.set(k, k, 1); if (!reduced) rings[i].rotation.z = now / 2400; }
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  $('boot').hidden = true; canvas.tabIndex = 0; requestAnimationFrame(frame);
  if (/[?&]work=([\w-]+)/.test(location.search)) { var q = RegExp.$1; if (D.byId(q)) { goTo(q); show(q); } }
  window.MinestLiterature = { goTo: goTo, show: show, hide: hide, player: P, world: world, seen: function () { return seen; }, near: function () { return near && near.id; } };
})();
