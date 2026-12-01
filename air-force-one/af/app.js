/* Minest · 空军一号总统办公区 — walking the cabin, looking at things, the President's chair and the daily brief.
   Two passes per frame: the sky and clouds (far camera), then the cabin and the wing (near camera). */
(function () {
  'use strict';
  var PL = window.AF1Plan, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var q = new URLSearchParams(location.search), embed = q.get('embed') === '1', reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var canvas = $('gl'), renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    $('boot').innerHTML = '<div><b>空军一号 · 总统办公区</b><p>这台设备打不开 3D 画面。</p></div>';
    return;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.autoClear = false;

  var scene = new THREE.Scene(), outScene = new THREE.Scene();
  outScene.fog = new THREE.FogExp2(0xe6eef5, 0.000085);
  var camera = new THREE.PerspectiveCamera(62, 1, 0.05, 120);
  var outCam = new THREE.PerspectiveCamera(62, 1, 20, 70000);

  scene.add(new THREE.AmbientLight(0xfff2df, 0.36));
  scene.add(new THREE.HemisphereLight(0xe3edff, 0x3a3328, 0.5));
  [[0.6, -4.5, 0.75], [0.7, 0.6, 0.7], [-2.3, -1.85, 0.18]].forEach(function (l) {
    var p = new THREE.PointLight(0xffe2b8, l[2], 6.5, 1.6); p.position.set(l[0], 2.12, l[1]); scene.add(p);
  });

  // The brief comes from today's board (Spatial Home's Anchor Charts) when there are four or more; else the aircraft deck.
  var deckName = '空军一号知识卡', cards = null;
  try {
    var host = window.parent && window.parent !== window ? window.parent : null;
    var TSQ = host && (host.SpatialTSQ || (host.parent && host.parent.SpatialTSQ));
    if (TSQ && TSQ.snapshot) {
      var cs = (TSQ.snapshot().charts || []).filter(function (c) { return c.title && c.text; }).map(function (c) { return { term: c.title, meaning: c.text }; });
      if (cs.length >= 4) { cards = cs; deckName = '今日看板词卡'; }
    }
  } catch (e) {}
  var today = new Date().toISOString().slice(0, 10);
  var brief = PL.buildBrief(cards || PL.af1Cards(), +today.replace(/-/g, ''));

  var W = window.AF1Build.build(THREE, scene, outScene, {});
  var sun = new THREE.DirectionalLight(0xfff1d8, 0.65); sun.position.copy(W.sunDir).multiplyScalar(10); scene.add(sun);

  var KEY = 'minest.af1.v1', saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  if (q.get('fresh')) saved = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }
  function briefChip() {
    var signed = saved.signed === today;
    $('briefChip').innerHTML = (signed ? '✅' : '📁') + ' <span>每日简报 ' + (signed ? '已阅' : '待阅') + '</span>';
  }

  // ---------- Sound: engine rumble, air rush, a faint fan whine ----------
  var soundOn = q.get('mute') !== '1', AC = null, master = null;
  function audio() {
    if (AC || !soundOn) return;
    var Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return;
    try { AC = new Ctor(); } catch (e) { AC = null; return; }
    master = AC.createGain(); master.gain.value = 0; master.connect(AC.destination);
    master.gain.linearRampToValueAtTime(1, AC.currentTime + 2.5);
    var len = AC.sampleRate * 4, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    function noise(type, f, Qv, g) {
      var src = AC.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = type === 'bandpass' ? 1.7 : 1;
      var bq = AC.createBiquadFilter(); bq.type = type; bq.frequency.value = f; bq.Q.value = Qv;
      var gn = AC.createGain(); gn.gain.value = g; src.connect(bq); bq.connect(gn); gn.connect(master); src.start();
    }
    noise('lowpass', 210, 0.7, 0.55);
    noise('bandpass', 700, 0.6, 0.16);
    var o = AC.createOscillator(), og = AC.createGain(); o.type = 'sine'; o.frequency.value = 2980; og.gain.value = 0.0035; o.connect(og); og.connect(master); o.start();
  }
  function chime(good) {
    if (!AC || !soundOn) return;
    var now = AC.currentTime, fs = good ? [659.25, 987.77] : [220, 174.6];
    fs.forEach(function (f, i) {
      var o = AC.createOscillator(), g = AC.createGain(), t = now + i * 0.16;
      o.type = good ? 'sine' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.95);
    });
  }
  function setSound(on) {
    soundOn = on;
    $('sound').setAttribute('aria-pressed', on ? 'true' : 'false'); $('sound').textContent = on ? '🔊' : '🔇';
    if (on) { audio(); if (AC && AC.state === 'suspended') AC.resume(); }
    else if (AC) AC.suspend();
  }
  $('sound').addEventListener('click', function () { setSound(!soundOn); });
  if (!soundOn) setSound(false);

  // ---------- Shades ----------
  var shadesDown = false;
  $('shadesBtn').addEventListener('click', function () {
    shadesDown = !shadesDown;
    W.shades.forEach(function (sh) { sh.target = shadesDown ? 0.9 : sh.def; });
    this.setAttribute('aria-pressed', shadesDown ? 'true' : 'false');
    this.textContent = shadesDown ? '升起遮光板' : '遮光板';
  });

  // ---------- Leave ----------
  if (embed) {
    $('leave').hidden = false;
    $('leave').addEventListener('click', function () { try { parent.postMessage({ type: 'minest-interior-exit' }, location.origin); } catch (x) {} });
  }

  // ---------- Walker ----------
  var START = { office: { x: -1.05, z: -2.75, yaw: -0.457, pitch: -0.05 }, conference: { x: -1.1, z: -0.75, yaw: -2.1, pitch: -0.1 }, corridor: { x: -2.25, z: 2.9, yaw: 0, pitch: 0 } };
  var s0 = START[q.get('at')] || START.office;
  var st = { x: s0.x, z: s0.z }, yaw = s0.yaw, pitch = s0.pitch;
  var keys = {}, joy = { x: 0, y: 0 }, seated = false, card = null, near = null, promptHtml = null;
  var HOT = {}; PL.HOTSPOTS.forEach(function (h) { HOT[h.id] = h; });

  function showStatus(t, secs) { var el = $('status'); el.textContent = t; el.hidden = false; statusUntil = performance.now() / 1000 + (secs || 2.8); }
  var statusUntil = 0;

  function sit() {
    seated = true; closeCard();
    yaw = Math.PI; pitch = -0.1;
    showStatus('您正坐在总统座椅上 · 按 E 或走动即可起身', 3.4);
  }
  function stand() {
    if (!seated) return;
    seated = false; st.x = PL.FURN.chair.x - 0.75; st.z = PL.FURN.chair.z + 0.15; yaw = -2.4; pitch = -0.05;
    if (!PL.inside(st.x, st.z)) { st.x = -0.8; st.z = -5.3; }
  }

  // ---------- Cards ----------
  function openCard(h) {
    audio();
    if (h.kind === 'sit') return sit();
    if (h.stand) { st.x = h.stand.x; st.z = h.stand.z; yaw = h.stand.yaw; pitch = h.stand.pitch; seated = false; }
    if (h.kind === 'brief') card = { h: h, i: 0, tried: {}, msg: '', bad: false, done: saved.signed === today, right: 0 };
    else card = { h: h };
    renderCard();
  }
  function closeCard() { if (!card) return; card = null; $('card').hidden = true; document.body.classList.remove('reading'); }
  function renderCard() {
    if (!card) return;
    var h = card.h, el = $('card'), out = '<button type="button" class="x" data-x aria-label="收起">✕</button>';
    el.className = h.kind === 'brief' ? 'brief' : '';
    out += '<p class="head"><b>' + esc(h.title) + '</b><small>' + esc(h.sub || '') + '</small></p>';
    if (h.kind === 'info') {
      out += h.text.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
      out += '<div class="acts"><button type="button" class="soft" data-x>继续参观</button></div>';
    } else if (h.kind === 'facts') {
      var labels = { type: '机型', tails: '机尾编号', base: '驻地', floor: '舱内面积', engines: '发动机', length: '机长', span: '翼展', height: '机高', speed: '最大速度', ceiling: '升限', range: '航程', crew: '机组与乘客', galleys: '厨房' };
      out += '<dl>' + Object.keys(labels).map(function (k) { return '<dt>' + labels[k] + '</dt><dd>' + esc(PL.FACTS[k]) + '</dd>'; }).join('') + '</dl>';
      out += '<p style="font-size:12.5px;color:#6b6250">数据来自美国空军 VC-25A 资料页。</p>';
      out += '<div class="acts"><button type="button" class="soft" data-x>继续参观</button></div>';
    } else if (h.kind === 'brief') {
      if (card.done) {
        out += '<p>今天的简报已经批阅完毕。</p><span class="stamp">已阅 · ' + esc(today) + '</span>';
        out += '<div class="acts"><button type="button" data-again>重读一遍</button><button type="button" class="soft" data-x>合上文件夹</button></div>';
      } else {
        var it = brief[card.i];
        out += '<p style="color:#a9b6cf;font-size:13px">绝密 · 仅限总统阅 · 题目取自' + esc(deckName) + '</p>';
        out += '<div class="steps">' + brief.map(function (_, i) { return '<span class="' + (i < card.i ? 'done' : i === card.i ? 'cur' : '') + '"></span>'; }).join('') + '</div>';
        if (card.msg) out += '<p class="msg' + (card.bad ? ' bad' : '') + '">' + esc(card.msg) + '</p>';
        out += '<p class="q">' + esc(it.head) + '：' + esc(it.prompt) + '</p>';
        out += '<div class="opts">' + it.options.map(function (o, oi) {
          var no = card.tried[oi]; return '<button type="button" data-o="' + oi + '"' + (no ? ' class="no" disabled' : '') + '>' + (oi + 1) + '. ' + esc(o) + '</button>';
        }).join('') + '</div>';
        out += '<div class="acts"><button type="button" class="soft" data-x>稍后再看</button></div>';
      }
    }
    el.innerHTML = out; el.hidden = false; document.body.classList.add('reading'); $('prompt').hidden = true;
  }
  $('card').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !card) return;
    if (b.hasAttribute('data-x')) return closeCard();
    if (b.hasAttribute('data-again')) { card.done = false; card.i = 0; card.tried = {}; card.msg = ''; return renderCard(); }
    if (b.hasAttribute('data-o')) {
      var it = brief[card.i], oi = +b.getAttribute('data-o');
      if (it.options[oi] === it.right) {
        chime(true); card.i++; card.tried = {}; card.bad = false; card.msg = '确认无误。';
        if (card.i >= brief.length) { card.done = true; saved.signed = today; save(); briefChip(); showStatus('简报已签阅', 2.4); }
      } else { chime(false); card.tried[oi] = 1; card.bad = true; card.msg = '不对，再核对一下。'; }
      renderCard();
    }
  });

  function act() {
    if (card) return;
    if (seated) return stand();
    if (near) openCard(near);
  }
  $('prompt').addEventListener('click', act);

  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    audio();
    if (k === 'escape') {
      if (card) closeCard();
      else if (seated) stand();
      else if (embed) try { parent.postMessage({ type: 'minest-interior-exit' }, location.origin); } catch (x) {}
      return;
    }
    if (k === 'e' || k === 'enter') {
      if (!(e.target.closest && e.target.closest('button'))) { act(); e.preventDefault(); }
      return;
    }
    if (card && card.h.kind === 'brief' && !card.done && /^[1-4]$/.test(k)) {
      var ob = $('card').querySelector('[data-o="' + (+k - 1) + '"]'); if (ob && !ob.disabled) ob.click(); return;
    }
    keys[k] = true;
    if (k.indexOf('arrow') === 0 || k === ' ') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', function () { keys = {}; });

  var drag = null, ray = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', function (e) {
    audio(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    yaw -= (e.clientX - drag.x) * 0.0046;
    pitch = Math.max(-1.1, Math.min(1.0, pitch - (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  function up(e) {
    if (!drag || drag.id !== e.pointerId) return;
    var moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0); drag = null;
    if (moved > 7 || e.type !== 'pointerup') return;
    var r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    var hit = ray.intersectObjects(W.picks, false)[0];
    if (!hit) { if (card) closeCard(); return; }
    var h = HOT[hit.object.userData.hot];
    if (!h) return;
    if (hit.distance > 3.6) { showStatus('走近一点再看「' + h.title + '」'); return; }
    openCard(h);
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  var pad = $('pad'), knob = $('knob'), padId = null;
  function padMove(e) {
    var r = pad.getBoundingClientRect();
    var x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), n = Math.hypot(x, y);
    if (n > 1) { x /= n; y /= n; }
    joy.x = x; joy.y = y; knob.style.transform = 'translate(' + x * 32 + 'px,' + y * 32 + 'px)';
  }
  pad.addEventListener('pointerdown', function (e) { audio(); padId = e.pointerId; try { pad.setPointerCapture(padId); } catch (x) {} padMove(e); e.preventDefault(); });
  pad.addEventListener('pointermove', function (e) { if (e.pointerId === padId) padMove(e); });
  function padEnd(e) { if (e.pointerId !== padId) return; padId = null; joy.x = joy.y = 0; knob.style.transform = ''; }
  pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);

  function size() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = outCam.aspect = w / h;
      camera.fov = outCam.fov = w < h ? 74 : 62;
      camera.updateProjectionMatrix(); outCam.updateProjectionMatrix();
    }
  }

  // Which hotspot the walker is facing: in the same room, within reach, closest to the middle of the view.
  function pickNear() {
    if (seated || card) return null;
    var room = PL.roomAt(st.x, st.z), fx = -Math.sin(yaw), fz = -Math.cos(yaw), best = null, bs = 0.5;
    PL.HOTSPOTS.forEach(function (h) {
      if (h.room !== room) return;
      var dx = h.x - st.x, dz = h.z - st.z, d = Math.hypot(dx, dz);
      if (d > h.r) return;
      var dot = d < 0.35 ? 1 : (dx * fx + dz * fz) / d, score = dot - d * 0.05 + (h.kind === 'sit' && d < 1.0 ? 0.3 : 0);
      if (dot > 0.5 && score > bs) { bs = score; best = h; }
    });
    return best;
  }

  var t0 = performance.now(), last = t0, nextSlow = 0, prog0 = 0.41;
  function slow(sec) {
    var fl = PL.flight(sec), now = new Date();
    $('flight').innerHTML = '<div><span>' + fl.fl + '</span> · ' + fl.gs + ' kt · M' + fl.mach.toFixed(2) + '</div><div>OAT ' + fl.oat + '°C · HDG ' + fl.hdg + '°</div>';
    W.clocks.forEach(function (ck) { W.drawClock(ck, now); });
    W.drawMap(Math.min(0.98, prog0 + sec / (9.5 * 3600)), fl);
  }
  var camPos = new THREE.Vector3(), look = new THREE.Vector3();

  function frame(nowMs) {
    var dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
    var sec = (nowMs - t0) / 1000;
    size();

    if (!card) {
      var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y;
      var sd = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x;
      var turn = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
      yaw -= turn * 1.9 * dt;
      var n = Math.hypot(f, sd);
      if (n > 1) { f /= n; sd /= n; }
      if (n > 0.04) {
        if (seated) stand();
        var sp = (keys.shift ? 2.6 : 1.7) * dt;
        PL.move(st, (-Math.sin(yaw) * f + Math.cos(yaw) * sd) * sp, (-Math.cos(yaw) * f - Math.sin(yaw) * sd) * sp);
      }
    }

    // Gentle cruise motion: a slow float and, now and then, light chop
    var bob = 0, roll = 0;
    if (!reduced) {
      var chop = Math.max(0, Math.sin(sec * 0.13) - 0.82) * 5;
      bob = Math.sin(sec * 0.9) * 0.004 + Math.sin(sec * 7.3) * 0.0025 * chop;
      roll = Math.sin(sec * 0.31) * 0.0035 + Math.sin(sec * 5.1) * 0.002 * chop;
    }
    if (seated) camPos.set(PL.FURN.chair.x, PL.CABIN.seatEyeY + bob, PL.FURN.chair.z - 0.05);
    else camPos.set(st.x, PL.CABIN.eyeY + bob, st.z);
    camera.position.copy(camPos);
    var cp = Math.cos(pitch);
    look.set(camPos.x - Math.sin(yaw) * cp, camPos.y + Math.sin(pitch), camPos.z - Math.cos(yaw) * cp);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(look);
    outCam.position.copy(camera.position); outCam.quaternion.copy(camera.quaternion);

    // Shades slide; sunlight on the floor follows them
    var moved = false;
    W.shades.forEach(function (sh) {
      if (Math.abs(sh.cur - sh.target) > 0.001) { sh.cur += Math.sign(sh.target - sh.cur) * Math.min(Math.abs(sh.target - sh.cur), dt * 0.9); moved = true; }
    });
    if (moved) W.placeShades();
    W.pools.forEach(function (p) { p.mesh.material.opacity = 0.3 * (1 - W.shades[p.shade].cur); });

    // Clouds slide aft at about 280 m/s
    if (!reduced) W.decks.forEach(function (d, i) { d.tex.offset.y = (d.tex.offset.y + dt * 280 * (i ? 1.0 : 0.85) / d.tile) % 1; });

    if (sec > nextSlow) { slow(sec); nextSlow = sec + 1; }

    near = pickNear();
    var want = card ? '' : seated ? '起身<kbd>E</kbd>' : near ? (near.kind === 'sit' ? '坐上' : near.kind === 'brief' ? '翻开' : '查看') + '「' + esc(near.title) + '」<kbd>E</kbd>' : '';
    if (want !== promptHtml) { promptHtml = want; $('prompt').innerHTML = want; $('prompt').hidden = !want; }
    if (statusUntil && performance.now() / 1000 > statusUntil) { $('status').hidden = true; statusUntil = 0; }

    renderer.clear();
    renderer.render(outScene, outCam);
    renderer.clearDepth();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  $('sub').textContent = 'VC-25A 主舱前段 · 简报取自' + deckName;
  briefChip();
  slow(0);
  $('boot').hidden = true;
  canvas.tabIndex = 0;
  requestAnimationFrame(frame);

  window.AF1 = {
    plan: PL, brief: brief,
    state: function () { return { x: st.x, z: st.z, yaw: yaw, pitch: pitch, room: PL.roomAt(st.x, st.z), seated: seated, near: near && near.id, card: card && card.h.id, signed: saved.signed === today }; },
    go: function (x, z, y, p) { seated = false; st.x = x; st.z = z; if (y != null) yaw = y; if (p != null) pitch = p; },
    look: function (y, p) { yaw = y; pitch = p; },
    open: function (id) { if (HOT[id]) openCard(HOT[id]); },
    close: closeCard,
    briefItem: function () { return card && card.h.kind === 'brief' && !card.done ? brief[card.i] : null; },
    shades: function (down) { if (!!down !== shadesDown) $('shadesBtn').click(); },
    counts: function () { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, pools: W.pools.length, windows: W.shades.length }; }
  };
})();
