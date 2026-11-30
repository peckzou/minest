/* Minest · 魔法阶梯塔 — walking the tower and talking to the portraits.
   W A S D / arrows / joystick, drag to look. The staircases turn on their own clock; one that turns carries you and
   will not let you off over the well. A living portrait watches you, greets you, mutters; walk up and press E: it asks
   for the password (a question from the cards) and seals it when you are right. Nine seals light the stars. */
(function () {
  'use strict';
  var PL = window.MagicStairsPlan, PT = window.MagicPortraits, CAST = window.MagicCast, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var q = new URLSearchParams(location.search), embed = q.get('embed') === '1', reduced = false; try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var canvas = $('gl'), renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('boot').innerHTML = '<div><b>魔法阶梯塔</b><p>这台设备打不开 3D 画面。</p></div>'; return; }
  var coarse = false; try { coarse = matchMedia('(pointer: coarse)').matches; } catch (e) {}
  renderer.setPixelRatio(Math.min(coarse ? 1.5 : 2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  var scene = new THREE.Scene(); scene.background = new THREE.Color(0x140d08); scene.fog = new THREE.FogExp2(0x160e08, 0.024);
  var camera = new THREE.PerspectiveCamera(62, 1, 0.08, 120);
  scene.add(new THREE.AmbientLight(0xffd29a, 0.22)); scene.add(new THREE.HemisphereLight(0xaab8e6, 0x3a2410, 0.17));
  var moon = new THREE.DirectionalLight(0xc8d4ff, 0.24); moon.position.set(5, 60, 8); scene.add(moon);
  var lantern = new THREE.PointLight(0xffb870, 1.7, 26, 1.25); scene.add(lantern);
  var LOCAL = window.MagicLocal || {}, NAME = LOCAL.title || '魔法阶梯塔';
  var W = window.MagicStairsBuild.build(THREE, scene, CAST);
  $('title').querySelector('b').textContent = NAME; document.title = 'Minest · ' + NAME; $('boot').querySelector('b').textContent = NAME;

  /* ---- time, the walker, the keys ---- */
  var t0 = performance.now() / 1000, tOff = +(q.get('t') || 0), frozen = null;
  function now() { return frozen != null ? frozen : performance.now() / 1000 - t0 + tOff; }
  var st = { on: 'floor', k: 0, x: 0.5, z: 2.5 }, yaw = 0.35, pitch = 1.05, intro = (!q.get('floor') && !q.get('from') && !reduced) ? 0 : -1, camY = PL.EYE, keys = {}, joy = { x: 0, y: 0 }, lastAng = {};
  function place(k, wall, back) { var w = PL.WALLS[wall], c = PL.inward(wall), d = back == null ? 2.2 : back; st = { on: 'floor', k: k, x: w.x + Math.cos(c) * d, z: w.z + Math.sin(c) * d }; yaw = Math.atan2(st.x - w.x, st.z - w.z); camY = k * PL.H + PL.EYE; }
  if (q.get('floor')) place(Math.max(0, Math.min(PL.FLOORS - 1, +q.get('floor'))), 0, 2.2);
  if (q.get('from') === 'potions') { st = { on: 'floor', k: 0, x: -9.8, z: 0 }; yaw = -Math.PI / 2; pitch = 0.08; }
  if (q.get('from') === 'hall') { st = { on: 'floor', k: 0, x: 0, z: 9.8 }; yaw = 0; pitch = 0.08; }
  function enterPotions() {
    location.href = '../magic-potions/index.html?' + (embed ? 'embed=1&' : '') + (q.get('plain') === '1' ? 'plain=1&' : '') + (soundOn ? '' : 'mute=1');
  }
  function enterHall() {
    location.href = '../magic-hall/index.html?' + (embed ? 'embed=1&' : '') + (q.get('plain') === '1' ? 'plain=1&' : '') + (soundOn ? '' : 'mute=1');
  }
  function step(dt, time) {
    if (talking) return;
    var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y, sd = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x, turn = (keys.arrowright || keys.e2 ? 1 : 0) - (keys.arrowleft || keys.q ? 1 : 0);
    yaw -= turn * 1.9 * dt; var n = Math.hypot(f, sd); if (n > 1) { f /= n; sd /= n; }
    if (st.on === 'stair') { var s = PL.STAIRS[st.i], a = PL.pose(s, time).angle; if (lastAng.i === st.i) yaw -= a - lastAng.a; lastAng = { i: st.i, a: a }; } else lastAng = {};
    if (intro >= 0 && (n > 0.04 || drag)) intro = -1;
    if (intro >= 0) { intro += dt; if (intro > 2.2) { var u = Math.min(1, (intro - 2.2) / 3.2); pitch = 1.05 + (0.14 - 1.05) * (u * u * (3 - 2 * u)); yaw = 0.35 + u * 0.25; if (u >= 1) intro = -1; } }
    if (n < 0.04) return;
    var sp = (keys.shift ? 6.2 : 3.9) * dt, dx = (-Math.sin(yaw) * f + Math.cos(yaw) * sd) * sp, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * sd) * sp, parts = Math.ceil(Math.hypot(dx, dz) / 0.08) || 1;
    for (var i = 0; i < parts; i++) PL.move(st, dx / parts, dz / parts, time);
  }

  /* ---- the cards the passwords come from ---- */
  var deck = [], deckName = '水循环词卡', qi = 0;
  (function () {
    var cards = null;
    try { var host = window.parent && window.parent !== window ? window.parent : null, T = host && (host.SpatialTSQ || (host.parent && host.parent.SpatialTSQ)); if (T && T.snapshot) { var snap = T.snapshot(), cs = (snap.charts || []).filter(function (c) { return c.title && c.text; }).map(function (c) { return { term: c.title, meaning: c.text }; }); if (cs.length >= 4) { cards = cs; deckName = '今天的 Anchor Charts'; } } } catch (e) {}
    deck = PL.questions(cards || PL.waterCards(), 20261130);
    if (!deck.length) { deck = PL.questions(PL.waterCards(), 20261130); deckName = '水循环词卡'; }
  })();
  function nextQ() { var x = deck[qi % deck.length]; qi++; return x; }

  /* ---- seals ---- */
  var KEY = 'minest.magicstairs.v1', seals = {}; try { seals = JSON.parse(localStorage.getItem(KEY) || '{}').seals || {}; } catch (e) {}
  if (q.get('fresh')) seals = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ seals: seals })); } catch (e) {} }
  function sealCount() { return CAST.filter(function (c) { return seals[c.id]; }).length; }
  var STARC = [[1, 0.85, 0.5], [0.6, 0.8, 1], [1, 0.6, 0.6], [0.7, 1, 0.75], [0.9, 0.7, 1], [1, 0.95, 0.7], [0.6, 1, 1], [1, 0.75, 0.5], [0.8, 0.85, 1]];
  function paintSeals() {
    var n = sealCount(); $('seals').innerHTML = CAST.map(function (c) { return '<i class="' + (seals[c.id] ? 'on' : '') + '" title="' + esc(c.name) + '"></i>'; }).join('') + '<span>' + n + ' / ' + CAST.length + '</span>';
    var col = W.stars.geometry.attributes.color; CAST.forEach(function (c, i) { var on = seals[c.id] ? 1 : 0, k = STARC[i]; for (var j = 0; j < 40; j++) col.setXYZ(i * 40 + j, k[0] * on, k[1] * on, k[2] * on); }); col.needsUpdate = true;
    W.living.forEach(function (l) { l.seal.material.color.setHex(seals[l.cast.id] ? 0xb8161e : 0x2a1012); });
    W.rose.material.color.setScalar(0.55 + 0.45 * n / CAST.length);
  }

  /* ---- sound: the portraits' voices (the device's own speech), stone turning, a chime ---- */
  var soundOn = q.get('mute') !== '1', AC = null, rumble = null, speakingUntil = 0, speaker = null;
  function audio() {
    if (AC || !soundOn) return; var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { AC = new C(); var len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0), b = 0; for (var i = 0; i < len; i++) { b = (b + (Math.random() * 2 - 1) * 0.06) * 0.985; d[i] = b * 3; }
      var src = AC.createBufferSource(); src.buffer = buf; src.loop = true; var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 170; rumble = AC.createGain(); rumble.gain.value = 0; src.connect(lp); lp.connect(rumble); rumble.connect(AC.destination); src.start(); } catch (e) { AC = null; }
  }
  function chime(n) { if (!AC || !soundOn) return; [0, 4, 7, 12].slice(0, n || 4).forEach(function (semi, i) { var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.11; o.type = 'sine'; o.frequency.value = 660 * Math.pow(2, semi / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 1.2); }); }
  function say(l, text, quiet) {
    speaker = l; speakingUntil = now() + Math.max(1.2, text.length * 0.2);
    if (quiet || !soundOn || !window.speechSynthesis) return;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text.replace(/[（(][^）)]*[）)]/g, '')); u.lang = 'zh-CN'; u.pitch = l.cast.pitch || 1; u.rate = l.cast.rate || 1;
      var vs = speechSynthesis.getVoices().filter(function (v) { return /^zh/i.test(v.lang); }); if (vs.length) u.voice = vs[0];
      u.onstart = function () { speakingUntil = now() + 30; }; u.onend = u.onerror = function () { if (speaker === l) speakingUntil = now() + 0.15; }; speechSynthesis.speak(u); } catch (e) {}
  }
  $('sound').addEventListener('click', function () { soundOn = !soundOn; this.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); this.textContent = soundOn ? '🔊' : '🔇'; if (!soundOn) { try { speechSynthesis.cancel(); } catch (e) {} if (rumble) rumble.gain.value = 0; } else audio(); });
  if (!soundOn) { $('sound').setAttribute('aria-pressed', 'false'); $('sound').textContent = '🔇'; }

  /* ---- talking ---- */
  var talking = null, near = null, cur = null;
  W.living.forEach(function (l) { var b = document.createElement('div'); b.className = 'bubble'; document.body.appendChild(b); l.bubble = b; l.bubbleUntil = 0; l.greeted = false; l.nextIdle = 6 + Math.random() * 8; l.awake = !l.cast.sleepy; });
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function bubble(l, text, secs) { l.bubble.innerHTML = '<b>' + esc(l.cast.name) + '</b>' + esc(text); l.bubbleUntil = now() + (secs || 3.2); }
  function stairNews(k) {
    var best = null, time = now(); PL.STAIRS.forEach(function (s) { if (!s.turns) return; var p = PL.pose(s, time); if (!best || Math.abs(s.k - k) < Math.abs(best.s.k - k)) best = { s: s, p: p }; });
    var s = best.s, p = best.p, from = PL.WALLS[s.from].zh, name = s.k === 0 ? '底层' : '第 ' + s.k + ' 层';
    if (p.moving) return name + from + '边那架转梯正在转。等它停稳了再上。';
    var at = PL.WALLS[p.at].zh, to = PL.WALLS[p.at === s.a ? s.b : s.a].zh;
    return name + from + '边的转梯现在搭在' + at + '边，再过 ' + Math.ceil(p.next) + ' 秒就转去' + to + '边。固定的楼梯在' + PL.WALLS[PL.STAIRS.filter(function (x) { return x.k === s.k && !x.turns; })[0].from].zh + '边，不会动。';
  }
  function render() {
    var l = talking, c = l.cast, h = '<button type="button" class="x" data-x aria-label="结束">✕</button><p class="who"><b>' + esc(c.name) + '</b><small>' + esc(c.en) + ' · ' + esc(c.role) + '</small></p><p class="line">' + esc(cur.line) + '</p>';
    if (cur.q) h += '<p class="q">' + esc(cur.q.ask) + '</p><div class="opts">' + cur.q.options.map(function (o, i) { return '<button type="button" data-o="' + i + '" class="' + (cur.tried[i] ? 'no' : '') + (cur.solved && o === cur.q.right ? ' yes' : '') + '"' + (cur.tried[i] || cur.solved ? ' disabled' : '') + '>' + esc(o) + '</button>'; }).join('') + '</div>';
    h += '<div class="acts">' + (cur.q && !cur.solved ? '' : '<button type="button" data-again>' + (seals[c.id] ? '再考我一题' : '答口令') + '</button>') + (c.guide ? '<button type="button" data-stairs>楼梯什么时候转？</button>' : '') + '<button type="button" class="soft" data-x>再见</button></div>';
    $('talk').innerHTML = h; $('talk').hidden = false;
  }
  function ask(l) { cur = { line: pick(l.cast.ask), q: nextQ(), tried: {}, solved: false }; say(l, cur.line + cur.q.ask); render(); }
  function talk(l) {
    audio(); talking = l; l.awake = true; document.body.classList.add('talking'); $('prompt').hidden = true; l.bubbleUntil = 0;
    var n = sealCount();
    if (seals[l.cast.id]) { cur = { line: l.cast.finale && n === CAST.length ? '九枚印都齐了。抬头看——整片星空，都是你点亮的。' : pick(l.cast.done), q: null, tried: {} }; say(l, cur.line); render(); }
    else if (!l.greeted) { l.greeted = true; cur = { line: pick(l.cast.greet), q: null, tried: {} }; say(l, cur.line); render(); }
    else ask(l);
    var w = PL.where(st, now()), d = l.pos; yaw = Math.atan2(w.x - d.x, w.z - d.z); pitch = Math.atan2(d.y - (w.y + PL.EYE), Math.hypot(d.x - w.x, d.z - w.z)) - (canvas.clientWidth < 700 ? 0.42 : 0.3);
  }
  function endTalk() { if (!talking) return; talking = null; cur = null; $('talk').hidden = true; document.body.classList.remove('talking'); try { speechSynthesis.cancel(); } catch (e) {} speakingUntil = 0; }
  $('talk').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !talking) return; var l = talking, c = l.cast;
    if (b.hasAttribute('data-x')) return endTalk();
    if (b.hasAttribute('data-again')) return ask(l);
    if (b.hasAttribute('data-stairs')) { cur = { line: stairNews(Math.min(PL.FLOORS - 2, c.k)), q: null, tried: {} }; say(l, cur.line); return render(); }
    if (b.hasAttribute('data-o')) {
      var i = +b.getAttribute('data-o'), o = cur.q.options[i];
      if (o === cur.q.right) { cur.solved = true; l.openTo = 1.8; l.openUntil = now() + 9; var first = !seals[c.id]; if (first) { seals[c.id] = 1; save(); paintSeals(); chime(sealCount() === CAST.length ? 4 : 3); }
        cur.line = pick(c.right) + (c.through ? ' ' + c.through : '') + (first ? (sealCount() === CAST.length ? ' 九枚印齐了——去塔顶，抬头看！' : ' 这是你的第 ' + sealCount() + ' 枚印。') : ''); l.state.brow = 1; }
      else { cur.tried[i] = 1; cur.line = pick(c.wrong); l.state.frown = 1; }
      say(l, cur.line); render();
    }
  });
  var nearPotions = false, nearHall = false;
  $('prompt').addEventListener('click', function () { if (nearHall) enterHall(); else if (nearPotions) enterPotions(); else if (near) talk(near); });
  if ($('toPotions')) $('toPotions').addEventListener('click', enterPotions);
  if ($('toHall')) $('toHall').addEventListener('click', enterHall);
  if (embed) $('leave').hidden = true; else { $('leave').hidden = false; $('leave').addEventListener('click', function () { location.href = '../spatial-home/'; }); }

  /* ---- keys, pointer, joystick ---- */
  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase(); if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; audio();
    if (k === 'escape') { if (talking) endTalk(); else if (embed) try { parent.postMessage({ type: 'minest-interior-exit' }, location.origin); } catch (x) {} return; }
    if (k === 'e' || k === 'enter') {
      if (!talking && !(e.target.closest && e.target.closest('button'))) {
        if (nearHall) { enterHall(); e.preventDefault(); }
        else if (nearPotions) { enterPotions(); e.preventDefault(); }
        else if (near) { talk(near); e.preventDefault(); }
      }
      return;
    }
    if (talking && /^[1-4]$/.test(k)) { var b = $('talk').querySelector('[data-o="' + (+k - 1) + '"]'); if (b && !b.disabled) b.click(); return; }
    keys[k] = true; if (k.indexOf('arrow') === 0 || k === ' ') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; }); window.addEventListener('blur', function () { keys = {}; });
  var drag = null, ray = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', function (e) { audio(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
  canvas.addEventListener('pointermove', function (e) { if (!drag || drag.id !== e.pointerId) return; yaw -= (e.clientX - drag.x) * 0.0046; pitch = Math.max(-1.25, Math.min(1.4, pitch - (e.clientY - drag.y) * 0.004)); drag.x = e.clientX; drag.y = e.clientY; });
  function up(e) {
    if (!drag || drag.id !== e.pointerId) return; var moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0); drag = null; if (moved > 7 || e.type !== 'pointerup') return;
    var r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    var targets = W.living.map(function (l) { return l.mesh; })
      .concat(W.potionsDoor ? [W.potionsDoor.hit] : [])
      .concat(W.hallDoor ? [W.hallDoor.hit] : []);
    var hit = ray.intersectObjects(targets, false)[0];
    if (!hit) { if (talking) endTalk(); return; }
    if (hit.object.userData.hallDoor) {
      if (hit.distance < 8.5) enterHall(); else status('走到一楼南侧双扇大门前，即可推门进入大礼堂。', 2.8);
      return;
    }
    if (hit.object.userData.potionsDoor) {
      if (hit.distance < 8.5) enterPotions(); else status('走到一楼西侧石拱门前，即可下楼进入地下魔药课教室。', 2.8);
      return;
    }
    var l = W.living.filter(function (x) { return x.mesh === hit.object; })[0];
    if (hit.distance < 7.5) talk(l); else status('走近些，「' + l.cast.name + '」才听得见你。', 2.6);
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  var pad = $('pad'), knob = $('knob'), padId = null;
  function padMove(e) { var r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } joy.x = x; joy.y = y; knob.style.transform = 'translate(' + x * 32 + 'px,' + y * 32 + 'px)'; }
  pad.addEventListener('pointerdown', function (e) { audio(); padId = e.pointerId; try { pad.setPointerCapture(padId); } catch (x) {} padMove(e); e.preventDefault(); });
  pad.addEventListener('pointermove', function (e) { if (e.pointerId === padId) padMove(e); });
  function padEnd(e) { if (e.pointerId !== padId) return; padId = null; joy.x = joy.y = 0; knob.style.transform = ''; }
  pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);

  var statusUntil = 0; function status(t, secs) { var el = $('status'); el.textContent = t; el.hidden = false; statusUntil = now() + (secs || 3); }
  function size() { var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix(); } }

  /* ---- every frame ---- */
  var last = performance.now(), dummy = new THREE.Object3D(), v = new THREE.Vector3(), lastFloor = -1, lastWarn = 0, frames = 0;
  function frame(nowMs) {
    var dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs; var time = now(); size(); frames++;
    /* the staircases */
    var loud = 0;
    W.stairs.forEach(function (g) { var s = g.userData.stair, p = PL.pose(s, time); g.rotation.y = -p.angle; if (p.moving) { var d = Math.abs(s.k * PL.H + 2.5 - camY); loud = Math.max(loud, Math.max(0, 1 - d / 16)); } });
    if (rumble) rumble.gain.value += ((soundOn ? loud * 0.5 : 0) - rumble.gain.value) * 0.1;
    step(dt, time);
    var w = PL.where(st, time), ty = w.y + PL.EYE; camY += (ty - camY) * Math.min(1, dt * 12);
    camera.position.set(w.x, camY, w.z); var cp = Math.cos(pitch); camera.lookAt(w.x - Math.sin(yaw) * cp, camY + Math.sin(pitch), w.z - Math.cos(yaw) * cp);
    lantern.position.set(w.x, camY + 0.3, w.z);
    /* where you are, and what the staircase here is about to do */
    var fk = Math.round((camY - PL.EYE) / PL.H);
    if (fk !== lastFloor) { lastFloor = fk; $('floor').textContent = (fk === 0 ? '底层' : fk === PL.FLOORS - 1 ? '塔顶 · 第 ' + fk + ' 层' : '第 ' + fk + ' 层') + ' · 口令来自' + deckName; }
    if (st.on === 'stair') { var ss = PL.STAIRS[st.i], pp = PL.pose(ss, time); if (ss.turns && pp.moving) status('楼梯在转——抓稳，停稳了才能下去。', 0.6); else if (ss.turns && pp.next < 4 && time - lastWarn > 6) { lastWarn = time; status('脚下这架楼梯 ' + Math.ceil(pp.next) + ' 秒后要转了。', 2.5); } }
    if (statusUntil && time > statusUntil) { $('status').hidden = true; statusUntil = 0; }
    /* candles */
    var fp = W.flames.geometry.attributes.position, cd = W.candles.data, off = W.candles.off / 3;
    if (!reduced || frames < 3) { for (var i = 0; i < cd.length; i++) { var c = cd[i], y = c.y + Math.sin(time * c.sp + c.ph) * 0.35; dummy.position.set(c.x, y, c.z); dummy.updateMatrix(); W.candles.mesh.setMatrixAt(i, dummy.matrix); fp.setXYZ(off + i, c.x, y + 0.24, c.z); } W.candles.mesh.instanceMatrix.needsUpdate = true; fp.needsUpdate = true; }
    W.flames.material.size = 0.56 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23) * 0.02;
    if (!reduced) W.banners.forEach(function (b, i) { b.rotation.z = Math.sin(time * 0.7 + i) * 0.03; });
    W.stars.material.opacity = 0.75 + Math.sin(time * 1.3) * 0.2;
    /* the pictures that are a little alive: they watch you pass, blink, and now and then walk out of their frames */
    var drawn = 0;
    for (var ai = 0; ai < W.ambient.length; ai++) {
      var am = W.ambient[(ai + frames) % W.ambient.length], ax = w.x - am.pos.x, ay = camY - am.pos.y, az = w.z - am.pos.z, ad = Math.hypot(ax, az);
      if (ad > 17 || Math.abs(ay) > 8 || ax * am.normal.x + az * am.normal.z < 0) continue;
      var as = am.state, alx = ax * am.normal.z - az * am.normal.x;
      if (time > am.nextWalk) { am.away = am.away ? 0 : (Math.random() < 0.5 ? -1 : 1); am.nextWalk = time + (am.away ? 5 + Math.random() * 9 : 25 + Math.random() * 50); }
      as.gx += (Math.max(-1, Math.min(1, -alx / 4)) - as.gx) * 0.2; as.gy += (Math.max(-1, Math.min(1, -ay / 3.5)) - as.gy) * 0.2;
      as.sway += (am.away * 135 - as.sway) * 0.07; if (am.away) as.gx = am.away;
      if (time > am.nextBlink) { am.blinkT = time; am.nextBlink = time + 2 + Math.random() * 5; }
      as.blink = am.blinkT != null ? Math.max(0, 1 - Math.abs((time - am.blinkT) / 0.12 - 1)) : 0; as.tilt = Math.sin(time * 0.5 + am.pos.x * 3) * 0.025; as.time = time;
      if (drawn < 3 && (!am.last || time - am.last > 0.09)) { PT.paint(am.ctx, am.w, am.h, am.spec, { gx: as.gx, gy: as.gy, blink: as.blink, tilt: as.tilt, sway: Math.abs(as.sway) > 0.5 ? as.sway : as.gx * 1.2, mouth: 0, time: time }); am.tex.needsUpdate = true; am.last = time; drawn++; }
    }
    /* the living portraits */
    var best = null, bd = 4.4;
    W.living.forEach(function (l) {
      var dx = w.x - l.pos.x, dy = camY - l.pos.y, dz = w.z - l.pos.z, d = Math.hypot(dx, dz), sameFloor = Math.abs(dy) < 2.6, s = l.state, front = dx * l.normal.x + dz * l.normal.z;
      if (sameFloor && d < bd && front > 0.3) { bd = d; best = l; }
      var act = d < 20 && Math.abs(dy) < 9 && front > 0;
      if (act) {
        var lx = dx * l.normal.z - dz * l.normal.x, gx = Math.max(-1, Math.min(1, -lx / 3.2)), gy = Math.max(-1, Math.min(1, -dy / 3));
        var speaking = speaker === l && time < speakingUntil, sleeping = !l.awake;
        if (sleeping && sameFloor && d < 3.2) { l.awake = true; }
        s.gx += ((sleeping ? 0 : gx) - s.gx) * 0.15; s.gy += ((sleeping ? 0.4 : gy) - s.gy) * 0.15;
        if (time > l.nextBlink) { l.blinkT = time; l.nextBlink = time + 2 + Math.random() * 4; }
        var bl = l.blinkT != null ? Math.max(0, 1 - Math.abs((time - l.blinkT) / 0.09 - 1)) : 0; s.blink = sleeping ? 0.96 : bl;
        var mt = speaking ? 0.18 + 0.5 * Math.abs(Math.sin(time * 13 + Math.sin(time * 5.3) * 2)) * (0.6 + 0.4 * Math.sin(time * 3.1)) : (sleeping ? 0.18 + 0.12 * Math.sin(time * 1.2) : 0);
        s.mouth += (Math.max(0, mt) - s.mouth) * 0.45; s.tilt = Math.sin(time * 0.6 + l.pos.x) * 0.02 + (speaking ? Math.sin(time * 2.3) * 0.03 : 0) + s.gx * 0.04; s.sway = s.gx * 1.2;
        s.brow = (s.brow || 0) * 0.96; s.frown = (s.frown || 0) * 0.96; if (speaking) s.brow = Math.max(s.brow, 0.35 + 0.3 * Math.sin(time * 4)); s.time = time;
        if (!l.lastDraw || time - l.lastDraw > (d < 9 ? 0.05 : 0.14) || frozen != null) { PT.paint(l.ctx, 384, 512, l.cast.spec, s); l.tex.needsUpdate = true; l.lastDraw = time; }
        /* a word as you come near; a mutter now and then */
        if (!talking && sameFloor && d < 5.2 && front > 0.5 && !l.hailed) { l.hailed = true; l.awake = true; var line = pick(l.cast.greet); bubble(l, line, 4.5); say(l, line); }
        if (!talking && d < 11 && time > l.nextIdle && time > l.bubbleUntil) { l.nextIdle = time + 9 + Math.random() * 10; var m = pick(l.cast.idle); bubble(l, m, 2.8); say(l, m, true); }
      } else if (!l.lastDraw) { PT.paint(l.ctx, 384, 512, l.cast.spec, s); l.tex.needsUpdate = true; l.lastDraw = time; }
      if (l.openTo && (time > l.openUntil && talking !== l || d > 7)) l.openTo = 0;
      if (Math.abs(l.open - l.openTo) > 0.002) { l.open += (l.openTo - l.open) * Math.min(1, dt * 3.2); l.hinge.rotation.y = l.baseRy - l.open; }
      var show = time < l.bubbleUntil && !talking;
      if (show) { v.set(l.pos.x, l.pos.y + 1.25, l.pos.z).project(camera); show = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; if (show) l.bubble.style.transform = 'translate(' + Math.round((v.x + 1) / 2 * canvas.clientWidth + 14) + 'px,' + Math.round((1 - v.y) / 2 * canvas.clientHeight - 30) + 'px)'; }
      l.bubble.classList.toggle('on', !!show);
    });
    var atPotions = W.potionsDoor && Math.abs(camY - PL.EYE) < 2.0 && Math.hypot(w.x - W.potionsDoor.pos.x, w.z - W.potionsDoor.pos.z) < 3.4;
    var atHall = W.hallDoor && Math.abs(camY - PL.EYE) < 2.0 && Math.hypot(w.x - W.hallDoor.pos.x, w.z - W.hallDoor.pos.z) < 3.4;
    if (best !== near || atPotions !== nearPotions || atHall !== nearHall) {
      near = best; nearPotions = !!atPotions; nearHall = !!atHall;
      if (!talking) {
        if (nearHall) { $('prompt').innerHTML = '推开大门进入「大礼堂 Great Hall」<kbd>E</kbd>'; $('prompt').hidden = false; }
        else if (nearPotions) { $('prompt').innerHTML = '推门下楼进入「地下魔药课教室」<kbd>E</kbd>'; $('prompt').hidden = false; }
        else if (near) { $('prompt').innerHTML = '和「' + esc(near.cast.name) + '」说话<kbd>E</kbd>'; $('prompt').hidden = false; }
        else $('prompt').hidden = true;
      }
    }
    if (talking && Math.hypot(w.x - talking.pos.x, w.z - talking.pos.z) > 8) endTalk();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  paintSeals(); $('boot').hidden = true; canvas.tabIndex = 0; requestAnimationFrame(frame);
  if (window.speechSynthesis) try { speechSynthesis.getVoices(); } catch (e) {}

  window.MagicStairs = {
    plan: PL, state: function () { var w = PL.where(st, now()); return { on: st.on, k: st.on === 'floor' ? st.k : PL.STAIRS[st.i].k, i: st.i, t: st.t, x: w.x, y: w.y, z: w.z, yaw: yaw, pitch: pitch, near: near && near.cast.id, talking: talking && talking.cast.id, seals: sealCount() }; },
    place: place, teleport: function (k, x, z) { st = { on: 'floor', k: k, x: x, z: z }; camY = k * PL.H + PL.EYE; }, look: function (y, p) { yaw = y; pitch = p; }, onStair: function (i, t) { st = { on: 'stair', i: i, t: t, s: 0 }; }, standAt: function (id) { var l = W.living.filter(function (x) { return x.cast.id === id; })[0]; st = { on: 'floor', k: l.cast.k, x: l.stand.x, z: l.stand.z }; camY = l.cast.k * PL.H + PL.EYE; yaw = Math.atan2(st.x - l.pos.x, st.z - l.pos.z); pitch = 0.14; return l.cast.name; },
    talk: function (id) { talk(W.living.filter(function (x) { return x.cast.id === id; })[0]); }, end: endTalk, question: function () { return cur && cur.q; }, line: function () { return cur && cur.line; },
    open: function (id) { var l = W.living.filter(function (x) { return x.cast.id === id; })[0]; l.openTo = 1.8; l.openUntil = now() + 9; }, ambient: function () { return W.ambient.length; },
    time: now, freeze: function (t) { frozen = t; }, counts: function () { return { stairs: W.stairs.length, living: W.living.length, pictures: W.pictures, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, deck: deck.length, deckName: deckName }; }
  };
})();
