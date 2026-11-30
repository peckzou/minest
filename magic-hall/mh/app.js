/* Minest · 魔法大礼堂 — Walking the Great Hall, Changing the Enchanted Ceiling & Earning House Cup Gems! */
(function () {
  'use strict';
  var PL = window.MagicHallPlan, BLD = window.MagicHallBuild, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var q = new URLSearchParams(location.search), embed = q.get('embed') === '1', reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var LOCAL = window.MagicHallLocal || {};
  var TITLE = LOCAL.title || '魔法大礼堂';
  var HOUSES = PL.DEFAULT_HOUSES.map(function (h, i) {
    var ov = LOCAL.houses && LOCAL.houses[i];
    return ov ? Object.assign({}, h, ov) : h;
  });

  $('title').querySelector('b').textContent = TITLE;
  $('boot').querySelector('b').textContent = TITLE;
  document.title = 'Minest · ' + TITLE;

  var canvas = $('gl'), renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    $('boot').innerHTML = '<div><b>' + esc(TITLE) + '</b><p>这台设备打不开 3D 画面。</p></div>';
    return;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0a10);
  scene.fog = new THREE.FogExp2(0x130e14, 0.014);
  var camera = new THREE.PerspectiveCamera(62, 1, 0.1, 140);

  // Warm banquet candlelight + enchanted night-sky blue-silver fill from above
  var amb = new THREE.AmbientLight(0xffdfb0, 0.36);
  scene.add(amb);
  var skyHemi = new THREE.HemisphereLight(0x8ab4ff, 0x4a2e16, 0.34);
  scene.add(skyHemi);
  var candleWarm1 = new THREE.PointLight(0xffc978, 1.1, 28, 1.3); candleWarm1.position.set(0, 5.5, 4); scene.add(candleWarm1);
  var candleWarm2 = new THREE.PointLight(0xffc978, 1.1, 28, 1.3); candleWarm2.position.set(0, 5.5, -10); scene.add(candleWarm2);
  var lantern = new THREE.PointLight(0xffc478, 0.95, 16, 1.4); scene.add(lantern);

  var deckName = '水循环词卡', cards = null;
  try {
    var host = window.parent && window.parent !== window ? window.parent : null;
    var T = host && (host.SpatialTSQ || (host.parent && host.parent.SpatialTSQ));
    if (T && T.snapshot) {
      var snap = T.snapshot();
      var cs = (snap.charts || []).filter(function (c) { return c.title && c.text; }).map(function (c) { return { term: c.title, meaning: c.text }; });
      if (cs.length >= 4) { cards = cs; deckName = '今日看板词卡'; }
    }
  } catch (e) {}
  var deck = PL.buildQuestions(cards || PL.waterCards(), 20261132), qi = 0;
  function nextQ() { var x = deck[qi % deck.length]; qi++; return x; }
  $('sub').textContent = (LOCAL.subtitle || '四院长桌 · 魔法天顶') + ' · 学院问答取自' + deckName;

  var W = BLD.build(THREE, scene, HOUSES);

  // House Points & Chosen House persistence
  var KEY = 'minest.magichall.v1';
  var store = { houseIdx: 0, pts: [120, 110, 115, 110] };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.pts) && saved.pts.length === 4) store = saved;
  } catch (e) {}
  if (q.get('fresh')) store = { houseIdx: 0, pts: [120, 110, 115, 110] };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }

  function refreshHourglasses() {
    $('points').innerHTML = HOUSES.map(function (h, i) {
      return '<span title="' + esc(h.name + ' (' + h.gem + ')') + '"><i style="background:' + h.gemHex + ';color:' + h.gemHex + '"></i>' + store.pts[i] + '</span>';
    }).join('');
    W.gemMeshes.forEach(function (gm, i) {
      var ratio = Math.max(0.18, Math.min(1.25, store.pts[i] / 200));
      gm.scale.y = ratio;
      gm.position.y = PL.HALL.daisY + 0.42 + 0.45 * ratio;
    });
  }

  // Enchanted Sky Weather Cycling
  var skyIdx = 0, lastSkyPaint = -1, flash = 0, nextBolt = 4;
  function cycleSky() {
    skyIdx = (skyIdx + 1) % PL.SKIES.length;
    var sk = PL.SKIES[skyIdx];
    $('skyBtn').textContent = (sk.id === 'storm' ? '⚡ ' : sk.id === 'aurora' ? '✨ ' : sk.id === 'dusk' ? '🌇 ' : '🌌 ') + sk.name;
    lastSkyPaint = -1;
    showStatus('魔法天顶已切换为「' + sk.name + '」');
  }
  $('skyBtn').addEventListener('click', cycleSky);

  // Sound synthesis (gem chime + thunder)
  var soundOn = q.get('mute') !== '1', AC = null;
  function audio() { if (AC || !soundOn) return; var C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { AC = new C(); } catch (e) { AC = null; } }
  function sfxGems(good) {
    if (!AC || !soundOn) return;
    var freqs = good ? [523.25, 659.25, 783.99, 1046.5] : [220, 174.6];
    freqs.forEach(function (f, i) {
      var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.09;
      o.type = good ? 'sine' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.8);
    });
  }
  $('sound').addEventListener('click', function () {
    soundOn = !soundOn; this.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); this.textContent = soundOn ? '🔊' : '🔇';
    if (soundOn) audio();
  });
  if (!soundOn) { $('sound').setAttribute('aria-pressed', 'false'); $('sound').textContent = '🔇'; }

  function goBackToStairs() {
    location.href = '../magic-stairs/index.html?from=hall' + (embed ? '&embed=1' : '') + (q.get('plain') === '1' ? '&plain=1' : '');
  }
  $('toStairs').addEventListener('click', goBackToStairs);

  // Walker & Owl Lectern House-Cup Quiz UI
  var st = { x: 0, z: 16.5 }, yaw = 0, pitch = 0.22; // Enter at South Double Doors gazing down the nave & floating candles!
  var keys = {}, joy = { x: 0, y: 0 };
  var nearTarget = null, active = null; // nearTarget: 'lectern' | 'hourglass' | 'exit'

  function renderPanel() {
    if (!active) return;
    var myHouse = HOUSES[store.houseIdx];
    var h = '<button type="button" class="x" data-x aria-label="收起">✕</button>';
    h += '<p class="head"><b>' + esc(LOCAL.lecternTitle || '金猫头鹰讲台 · 学院杯问答') + '</b><small>答对为本院沙漏赢得 +10 颗' + esc(myHouse.gem) + '</small></p>';
    h += '<div class="houses">' + HOUSES.map(function (hs, idx) {
      return '<button type="button" data-h="' + idx + '" class="' + (idx === store.houseIdx ? 'on' : '') + '">' + esc(hs.name) + ' · ' + store.pts[idx] + '分</button>';
    }).join('') + '</div>';
    if (active.msg) h += '<p class="msg">' + esc(active.msg) + '</p>';
    if (active.q) {
      h += '<p class="q">' + esc(active.q.ask) + '</p>';
      h += '<div class="opts">' + active.q.options.map(function (o, i) {
        var cls = active.tried[i] ? 'no' : (active.solved && o === active.q.right ? 'yes' : '');
        return '<button type="button" data-o="' + i + '" class="' + cls + '"' + (active.tried[i] || active.solved ? ' disabled' : '') + '>' + esc(o) + '</button>';
      }).join('') + '</div>';
    }
    h += '<div class="acts">' +
      (active.solved ? '<button type="button" data-next>再答一题赢宝石</button>' : '') +
      '<button type="button" class="soft" data-x>回到礼堂漫步</button></div>';
    $('panel').innerHTML = h;
    $('panel').hidden = false;
  }

  function openLectern() {
    audio();
    active = {
      q: nextQ(),
      tried: {},
      solved: false,
      msg: LOCAL.headmasterGreet || '站在猫头鹰讲台前，代表你的学院回答词卡提问——每一道正确答案都将化作十颗宝石落入学院沙漏。'
    };
    document.body.classList.add('talking');
    $('prompt').hidden = true;
    renderPanel();
  }

  function closePanel() {
    if (!active) return;
    active = null;
    $('panel').hidden = true;
    document.body.classList.remove('talking');
  }

  $('panel').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !active) return;
    if (b.hasAttribute('data-x')) return closePanel();
    if (b.hasAttribute('data-h')) {
      store.houseIdx = +b.getAttribute('data-h');
      save();
      return renderPanel();
    }
    if (b.hasAttribute('data-next')) {
      active.q = nextQ(); active.tried = {}; active.solved = false; active.msg = '';
      return renderPanel();
    }
    if (b.hasAttribute('data-o')) {
      var oi = +b.getAttribute('data-o'), chosen = active.q.options[oi], myHouse = HOUSES[store.houseIdx];
      if (chosen === active.q.right) {
        active.solved = true;
        store.pts[store.houseIdx] += 10;
        save();
        refreshHourglasses();
        sfxGems(true);
        active.msg = '✦ 回答精彩！' + myHouse.name + '加上十分！（十颗璀璨的' + myHouse.gem + '落入学院计分沙漏）';
      } else {
        active.tried[oi] = 1;
        sfxGems(false);
        active.msg = '答案有误，沙漏纹丝未动——再仔细斟酌。';
      }
      renderPanel();
    }
  });

  $('prompt').addEventListener('click', function () {
    if (nearTarget === 'exit') goBackToStairs();
    else if (nearTarget) openLectern();
  });

  var statusUntil = 0;
  function showStatus(t, secs) {
    var el = $('status'); el.textContent = t; el.hidden = false;
    statusUntil = performance.now() / 1000 + (secs || 2.8);
  }

  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    audio();
    if (k === 'escape') {
      if (active) closePanel();
      else if (embed) try { parent.postMessage({ type: 'minest-interior-exit' }, location.origin); } catch (x) {}
      return;
    }
    if (k === 'c' && !active) { cycleSky(); return; }
    if (k === 'e' || k === 'enter') {
      if (!active && !(e.target.closest && e.target.closest('button'))) {
        if (nearTarget === 'exit') { goBackToStairs(); e.preventDefault(); }
        else if (nearTarget) { openLectern(); e.preventDefault(); }
      }
      return;
    }
    if (active && !active.solved && /^[1-4]$/.test(k)) {
      var ob = $('panel').querySelector('[data-o="' + (+k - 1) + '"]');
      if (ob && !ob.disabled) ob.click();
      return;
    }
    keys[k] = true;
    if (k.indexOf('arrow') === 0 || k === ' ') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', function () { keys = {}; });

  var drag = null, ray = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', function (e) {
    audio();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    yaw -= (e.clientX - drag.x) * 0.0046;
    pitch = Math.max(-1.05, Math.min(1.38, pitch - (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  function up(e) {
    if (!drag || drag.id !== e.pointerId) return;
    var moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
    drag = null;
    if (moved > 7 || e.type !== 'pointerup') return;
    var r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    var hit = ray.intersectObjects(W.picks, false)[0];
    if (!hit) { if (active) closePanel(); return; }
    if (hit.object.userData.exitStairs) {
      if (hit.distance < 7.0) goBackToStairs(); else showStatus('走近南侧橡木大门即可返回大阶梯塔');
    } else {
      st.x = 0; st.z = -11.6; yaw = 0; pitch = 0.08;
      openLectern();
    }
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  var pad = $('pad'), knob = $('knob'), padId = null;
  function padMove(e) {
    var r = pad.getBoundingClientRect();
    var x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    var n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
    joy.x = x; joy.y = y; knob.style.transform = 'translate(' + x * 32 + 'px,' + y * 32 + 'px)';
  }
  pad.addEventListener('pointerdown', function (e) { audio(); padId = e.pointerId; try { pad.setPointerCapture(padId); } catch (x) {} padMove(e); e.preventDefault(); });
  pad.addEventListener('pointermove', function (e) { if (e.pointerId === padId) padMove(e); });
  function padEnd(e) { if (e.pointerId !== padId) return; padId = null; joy.x = joy.y = 0; knob.style.transform = ''; }
  pad.addEventListener('pointerup', padEnd);
  pad.addEventListener('pointercancel', padEnd);

  function size() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < h ? 72 : 62;
      camera.updateProjectionMatrix();
    }
  }

  var last = performance.now(), dummy = new THREE.Object3D(), camY = PL.HALL.eyeY;
  function frame(nowMs) {
    var dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
    var sec = nowMs * 0.001;
    size();

    if (!active) {
      var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y;
      var sd = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x;
      var turn = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
      yaw -= turn * 1.9 * dt;
      var n = Math.hypot(f, sd); if (n > 1) { f /= n; sd /= n; }
      if (n > 0.04) {
        var sp = (keys.shift ? 8.2 : 5.2) * dt;
        PL.move(st, (-Math.sin(yaw) * f + Math.cos(yaw) * sd) * sp, (-Math.cos(yaw) * f - Math.sin(yaw) * sd) * sp);
      }
    }

    var targetY = PL.floorY(st.z) + PL.HALL.eyeY;
    camY += (targetY - camY) * Math.min(1, dt * 12);
    camera.position.set(st.x, camY, st.z);
    var cp = Math.cos(pitch);
    camera.lookAt(st.x - Math.sin(yaw) * cp, camY + Math.sin(pitch), st.z - Math.cos(yaw) * cp);
    lantern.position.set(st.x, camY + 0.4, st.z);

    // Animate 280 Enchanted Floating Candles & Banners
    var fp = W.flames.geometry.attributes.position, cd = W.candles.data;
    if (!reduced || lastSkyPaint < 0) {
      for (var i = 0; i < cd.length; i++) {
        var c = cd[i], cy = c.y + Math.sin(sec * c.sp + c.ph) * 0.28;
        dummy.position.set(c.x, cy, c.z);
        dummy.updateMatrix();
        W.candles.mesh.setMatrixAt(i, dummy.matrix);
        fp.setXYZ(i, c.x, cy + 0.27, c.z);
      }
      W.candles.mesh.instanceMatrix.needsUpdate = true;
      fp.needsUpdate = true;
      W.banners.forEach(function (b, bi) { b.rotation.z = Math.sin(sec * 0.65 + bi) * 0.025; });
    }
    W.flames.material.size = 0.58 + Math.sin(sec * 9) * 0.035;

    // Animate Enchanted Sky Ceiling (~10Hz canvas refresh for silky performance)
    var sk = PL.SKIES[skyIdx];
    if (sk.storm) {
      if (sec > nextBolt) { flash = 1.0; nextBolt = sec + 3.5 + Math.random() * 5.0; }
      flash = Math.max(0, flash - dt * 3.2);
      skyHemi.intensity = 0.34 + flash * 1.1;
    } else {
      flash = 0; skyHemi.intensity = 0.34;
    }
    if (!reduced && (sec - lastSkyPaint > 0.10 || flash > 0.05)) {
      BLD.paintEnchantedSky(W.skyCtx, sk.id, sec, flash);
      W.skyTex.needsUpdate = true;
      lastSkyPaint = sec;
    }

    // Proximity prompts
    var dLectern = Math.hypot(st.x - PL.LECTERN.x, st.z - PL.LECTERN.z);
    var dHg = Math.hypot(st.x - PL.HOURGLASSES.x, st.z - PL.HOURGLASSES.z);
    var dExit = Math.hypot(st.x - PL.DOOR_STAIRS.x, st.z - PL.DOOR_STAIRS.z);
    var nxt = dExit < 2.8 ? 'exit' : (dLectern < 3.4 ? 'lectern' : (dHg < 3.4 ? 'hourglass' : null));
    if (nxt !== nearTarget) {
      nearTarget = nxt;
      if (!active) {
        if (nxt === 'exit') { $('prompt').innerHTML = '推开大门返回「大阶梯塔」<kbd>E</kbd>'; $('prompt').hidden = false; }
        else if (nxt === 'lectern') { $('prompt').innerHTML = '走上「金猫头鹰讲台」为学院答题赢宝石<kbd>E</kbd>'; $('prompt').hidden = false; }
        else if (nxt === 'hourglass') { $('prompt').innerHTML = '查看「四学院宝石计分沙漏」并答题加分<kbd>E</kbd>'; $('prompt').hidden = false; }
        else $('prompt').hidden = true;
      }
    }
    if (statusUntil && sec > statusUntil) { $('status').hidden = true; statusUntil = 0; }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  refreshHourglasses();
  $('boot').hidden = true;
  canvas.tabIndex = 0;
  requestAnimationFrame(frame);

  window.MagicHall = {
    plan: PL,
    state: function () { return { x: st.x, z: st.z, yaw: yaw, pitch: pitch, sky: PL.SKIES[skyIdx].id, pts: store.pts.slice(), near: nearTarget }; },
    teleport: function (x, z) { st.x = x; st.z = z; },
    look: function (y, p) { yaw = y; pitch = p; },
    cycleSky: cycleSky,
    openLectern: openLectern,
    question: function () { return active && active.q; },
    close: closePanel,
    counts: function () { return { candles: W.candles.data.length, houses: HOUSES.length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; }
  };
})();
