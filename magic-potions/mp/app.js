/* Minest · 地下魔药课教室 — Walking the Dungeon & Brewing Card-Recipe Potions.
   Walk among 6 cast-iron cauldrons, press E (or click) to open the 3-step alchemical recipe card,
   add the matching vocabulary reagent phials, hear simmering bubbles & chimes, and step through
   the South iron-studded door straight back into the Grand Staircase! */
(function () {
  'use strict';
  var PL = window.MagicPotionsPlan, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var q = new URLSearchParams(location.search), embed = q.get('embed') === '1', reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var LOCAL = window.MagicPotionsLocal || {};
  var TITLE = LOCAL.title || '地下魔药课教室';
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
  renderer.toneMappingExposure = 1.15;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b120f);
  scene.fog = new THREE.FogExp2(0x0d1713, 0.036);
  var camera = new THREE.PerspectiveCamera(62, 1, 0.08, 90);

  // Sub-lake eerie emerald-teal ambient + warm brazier lantern light following the student
  scene.add(new THREE.AmbientLight(0x88d4b4, 0.34));
  scene.add(new THREE.HemisphereLight(0x64d8b4, 0x2a1d12, 0.36));
  var lantern = new THREE.PointLight(0xffbe76, 1.15, 16, 1.4);
  scene.add(lantern);

  // Build recipes from Spatial Home's live Anchor Charts if present, else the Water-Cycle deck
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
  var recipes = PL.buildRecipes(cards || PL.waterCards(), 20261130);
  if (LOCAL.potions) {
    recipes.forEach(function (r, idx) {
      if (LOCAL.potions[idx]) { r.name = LOCAL.potions[idx][0]; r.en = LOCAL.potions[idx][1]; }
    });
  }
  $('sub').textContent = (LOCAL.subtitle || '地窖石室') + ' · 配方取自' + deckName;

  var W = window.MagicPotionsBuild.build(THREE, scene, recipes, { boardTitle: LOCAL.boardTitle });

  // Persistence of brewed potions
  var KEY = 'minest.magicpotions.v1', brewed = {};
  try { brewed = JSON.parse(localStorage.getItem(KEY) || '{}').brewed || {}; } catch (e) {}
  if (q.get('fresh')) brewed = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ brewed: brewed })); } catch (e) {} }
  function brewedCount() { return recipes.filter(function (r) { return brewed[r.id]; }).length; }

  function refreshCauldronVisuals() {
    $('phials').innerHTML = recipes.map(function (r) {
      var on = !!brewed[r.id];
      return '<i class="' + (on ? 'on' : '') + '" style="' + (on ? 'background:' + r.liquid + ';color:' + r.glow : '') + '" title="' + esc(r.name) + '"></i>';
    }).join('') + '<span>' + brewedCount() + ' / ' + recipes.length + '</span>';

    W.cauldrons.forEach(function (c) {
      var done = !!brewed[c.recipe.id];
      c.liq.material.color.set(done ? c.recipe.liquid : '#354f46');
      c.liq.material.emissive.set(done ? c.recipe.glow : '#163028');
      c.liq.material.emissiveIntensity = done ? 0.92 : 0.45;
      c.light.color.set(done ? c.recipe.glow : '#4df5a8');
      c.light.intensity = done ? 1.15 : 0.45;
      c.bubbles.material.color.set(done ? c.recipe.glow : '#84e8c8');
    });
  }

  // Synthesised bubbling, splash & completion chime audio
  var soundOn = q.get('mute') !== '1', AC = null;
  function audio() {
    if (AC || !soundOn) return;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    try { AC = new C(); } catch (e) { AC = null; }
  }
  function sfxSplash(good) {
    if (!AC || !soundOn) return;
    var now = AC.currentTime;
    var freqs = good ? [392, 523.25, 659.25] : [185, 146.8];
    freqs.forEach(function (f, i) {
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = good ? 'sine' : 'sawtooth';
      o.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.001, now + i * 0.08);
      g.gain.linearRampToValueAtTime(good ? 0.13 : 0.09, now + i * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.45);
      o.connect(g); g.connect(AC.destination);
      o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.5);
    });
  }
  function sfxMasterpiece() {
    if (!AC || !soundOn) return;
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.1;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.15, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 1.15);
    });
  }
  $('sound').addEventListener('click', function () {
    soundOn = !soundOn;
    this.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    this.textContent = soundOn ? '🔊' : '🔇';
    if (soundOn) audio();
  });
  if (!soundOn) { $('sound').setAttribute('aria-pressed', 'false'); $('sound').textContent = '🔇'; }

  // Navigation back up to the Grand Staircase (works seamlessly both standalone and inside Spatial Home iframe!)
  function goUpToStairs() {
    var target = '../magic-stairs/index.html?from=potions' + (embed ? '&embed=1' : '') + (q.get('plain') === '1' ? '&plain=1' : '');
    location.href = target;
  }
  $('toStairs').addEventListener('click', goUpToStairs);

  // Player state & brewing UI
  var st = { x: 0, z: 8.6 }, yaw = 0, pitch = -0.02; // Arrive near South stairs door looking North into the dungeon!
  var keys = {}, joy = { x: 0, y: 0 };
  var near = null, nearExit = false, active = null; // active = { c, stepIdx, tried, msg, bad, done }

  function renderBrew() {
    if (!active) return;
    var c = active.c, rec = c.recipe, h = '<button type="button" class="x" data-x aria-label="收起">✕</button>';
    h += '<p class="head"><b>' + esc(rec.name) + '</b><small>' + esc(rec.en) + ' · ' + esc(c.station) + '</small></p>';
    h += '<p class="note">' + esc(rec.note) + '</p>';
    h += '<div class="steps">' + rec.steps.map(function (_, i) {
      var cls = active.done || i < active.stepIdx ? 'done' : i === active.stepIdx ? 'cur' : '';
      return '<span class="' + cls + '"></span>';
    }).join('') + '</div>';

    if (active.msg) h += '<p class="msg' + (active.bad ? ' bad' : '') + '">' + esc(active.msg) + '</p>';

    if (!active.done) {
      var curStep = rec.steps[active.stepIdx];
      h += '<p class="q">' + esc(curStep.prompt) + '</p>';
      h += '<div class="opts">' + curStep.options.map(function (opt, oi) {
        return '<button type="button" data-o="' + oi + '" class="' + (active.tried[oi] ? 'no' : '') + '"' + (active.tried[oi] ? ' disabled' : '') + '>🧪 ' + esc(opt) + '</button>';
      }).join('') + '</div>';
      h += '<div class="acts"><button type="button" class="soft" data-x>暂时离开坩埚</button></div>';
    } else {
      var total = brewedCount();
      h += '<div class="acts">' +
        '<button type="button" data-rebrew>重新熬制一锅</button>' +
        '<button type="button" class="soft" data-x>' + (total === recipes.length ? '六锅皆成 · 继续巡视地窖' : '去下一口坩埚 (' + total + '/' + recipes.length + ')') + '</button>' +
        '</div>';
    }
    $('brew').innerHTML = h;
    $('brew').hidden = false;
  }

  function openCauldron(c, forceRebrew) {
    audio();
    var already = !!brewed[c.recipe.id] && !forceRebrew;
    active = {
      c: c,
      stepIdx: 0,
      tried: {},
      done: already,
      bad: false,
      msg: already ? '这口坩埚已熬成「' + c.recipe.name + '」，药液正泛着晶莹光泽。' : (LOCAL.masterGreet || '按三步火候投入正确词卡药材，切勿投错。')
    };
    document.body.classList.add('brewing');
    $('prompt').hidden = true;
    // Face the cauldron
    yaw = Math.atan2(st.x - c.x, st.z - c.z);
    pitch = -0.18;
    renderBrew();
  }

  function closeBrew() {
    if (!active) return;
    active = null;
    $('brew').hidden = true;
    document.body.classList.remove('brewing');
  }

  $('brew').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !active) return;
    if (b.hasAttribute('data-x')) return closeBrew();
    if (b.hasAttribute('data-rebrew')) return openCauldron(active.c, true);
    if (b.hasAttribute('data-o')) {
      var oi = +b.getAttribute('data-o'), c = active.c, rec = c.recipe, curStep = rec.steps[active.stepIdx];
      var chosen = curStep.options[oi];
      if (chosen === curStep.right) {
        sfxSplash(true);
        active.stepIdx++;
        active.tried = {};
        active.bad = false;
        // Tint cauldron progressively!
        c.liq.material.color.set(rec.liquid);
        c.liq.material.emissive.set(rec.glow);
        c.liq.material.emissiveIntensity = 0.5 + active.stepIdx * 0.16;
        c.light.color.set(rec.glow);
        c.light.intensity = 0.65 + active.stepIdx * 0.2;
        if (active.stepIdx >= rec.steps.length) {
          active.done = true;
          var first = !brewed[rec.id];
          brewed[rec.id] = 1;
          save();
          refreshCauldronVisuals();
          sfxMasterpiece();
          active.msg = (LOCAL.masterPraise || '火候精准！') + '「' + rec.name + '」炼制成功' +
            (brewedCount() === recipes.length ? ' —— 六口坩埚全部炼成，你已获授魔药大师印记！' : '（已完成 ' + brewedCount() + ' / ' + recipes.length + ' 口坩埚）。');
        } else {
          active.msg = '药液泛起微光！第 ' + active.stepIdx + ' 味药材融合无误，请继续下一步。';
        }
      } else {
        sfxSplash(false);
        active.tried[oi] = 1;
        active.bad = true;
        c.liq.material.color.setHex(0x524235);
        active.msg = LOCAL.masterScold || '嘶——坩埚冒出一股黑烟！瓶签不对，看清词义再投！';
      }
      renderBrew();
    }
  });

  $('prompt').addEventListener('click', function () {
    if (nearExit) goUpToStairs();
    else if (near) openCauldron(near);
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
      if (active) closeBrew();
      else if (embed) try { parent.postMessage({ type: 'minest-interior-exit' }, location.origin); } catch (x) {}
      return;
    }
    if (k === 'e' || k === 'enter') {
      if (!active && !(e.target.closest && e.target.closest('button'))) {
        if (nearExit) { goUpToStairs(); e.preventDefault(); }
        else if (near) { openCauldron(near); e.preventDefault(); }
      }
      return;
    }
    if (active && !active.done && /^[1-4]$/.test(k)) {
      var ob = $('brew').querySelector('[data-o="' + (+k - 1) + '"]');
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
    pitch = Math.max(-1.05, Math.min(1.15, pitch - (e.clientY - drag.y) * 0.004));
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
    if (!hit) { if (active) closeBrew(); return; }
    if (hit.object.userData.exitStairs) {
      if (hit.distance < 5.5) goUpToStairs();
      else showStatus('走近南侧石拱门即可返回魔法阶梯塔');
      return;
    }
    var cid = hit.object.userData.cauldron;
    var c = W.cauldrons.filter(function (x) { return x.id === cid; })[0];
    if (c) {
      st.x = c.standX; st.z = c.standZ;
      openCauldron(c);
    }
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  var pad = $('pad'), knob = $('knob'), padId = null;
  function padMove(e) {
    var r = pad.getBoundingClientRect();
    var x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    var n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
    joy.x = x; joy.y = y;
    knob.style.transform = 'translate(' + x * 32 + 'px,' + y * 32 + 'px)';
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

  var last = performance.now();
  function frame(nowMs) {
    var dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
    var sec = nowMs * 0.001;
    size();

    if (!active) {
      var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y;
      var sd = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x;
      var turn = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
      yaw -= turn * 1.9 * dt;
      var n = Math.hypot(f, sd);
      if (n > 1) { f /= n; sd /= n; }
      if (n > 0.04) {
        var sp = (keys.shift ? 6.4 : 4.1) * dt;
        PL.move(st, (-Math.sin(yaw) * f + Math.cos(yaw) * sd) * sp, (-Math.cos(yaw) * f - Math.sin(yaw) * sd) * sp);
      }
    }

    camera.position.set(st.x, PL.ROOM.eyeY, st.z);
    var cp = Math.cos(pitch);
    camera.lookAt(st.x - Math.sin(yaw) * cp, PL.ROOM.eyeY + Math.sin(pitch), st.z - Math.cos(yaw) * cp);
    lantern.position.set(st.x, PL.ROOM.eyeY + 0.35, st.z);

    // Animate rising cauldron bubbles & simmering liquid pulse
    W.cauldrons.forEach(function (c, ci) {
      var attr = c.bubbles.geometry.attributes.position;
      for (var i = 0; i < c.bSeed.length; i++) {
        var bs = c.bSeed[i];
        var prog = reduced ? (i / c.bSeed.length) : ((sec * bs.sp + bs.ph) % 1);
        attr.setXYZ(i, c.x + bs.dx * (1 + prog * 0.3), 1.58 + prog * 1.05, c.z + bs.dz * (1 + prog * 0.3));
      }
      attr.needsUpdate = true;
      if (!reduced) {
        c.liq.position.y = 1.56 + Math.sin(sec * 3.5 + ci) * 0.012;
      }
    });
    if (!reduced && W.caustics && W.caustics.material.map) {
      W.caustics.material.map.offset.set((sec * 0.035) % 1, (sec * 0.022) % 1);
      W.caustics.material.opacity = 0.20 + Math.sin(sec * 1.4) * 0.05;
    }

    // Proximity prompt for cauldrons & South exit door
    var best = null, bd = 2.85;
    W.cauldrons.forEach(function (c) {
      var d = Math.hypot(st.x - c.x, st.z - c.z);
      if (d < bd) { bd = d; best = c; }
    });
    var atDoor = Math.hypot(st.x - PL.DOOR_STAIRS.x, st.z - PL.DOOR_STAIRS.z) < 2.25;
    if (atDoor !== nearExit || best !== near) {
      nearExit = atDoor; near = best;
      if (!active) {
        if (nearExit) {
          $('prompt').innerHTML = '推门返回「魔法阶梯塔」<kbd>E</kbd>';
          $('prompt').hidden = false;
        } else if (near) {
          $('prompt').innerHTML = '熬制「' + esc(near.recipe.name) + '」(' + esc(near.station) + ')<kbd>E</kbd>';
          $('prompt').hidden = false;
        } else {
          $('prompt').hidden = true;
        }
      }
    }
    if (statusUntil && sec > statusUntil) { $('status').hidden = true; statusUntil = 0; }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  refreshCauldronVisuals();
  $('boot').hidden = true;
  canvas.tabIndex = 0;
  requestAnimationFrame(frame);

  window.MagicPotions = {
    plan: PL,
    recipes: recipes,
    state: function () { return { x: st.x, z: st.z, yaw: yaw, pitch: pitch, near: near && near.id, nearExit: nearExit, brewing: active && active.c.id, brewed: brewedCount() }; },
    standAt: function (cid) {
      var c = W.cauldrons.filter(function (x) { return x.id === cid; })[0];
      if (!c) return;
      st.x = c.standX; st.z = c.standZ;
      yaw = Math.atan2(st.x - c.x, st.z - c.z); pitch = -0.14;
    },
    standAtDoor: function () { st.x = 0; st.z = 9.4; yaw = Math.PI; pitch = 0.02; },
    look: function (y, p) { yaw = y; pitch = p; },
    brew: function (cid) { var c = W.cauldrons.filter(function (x) { return x.id === cid; })[0]; if (c) openCauldron(c); },
    stepQuestion: function () { return active && !active.done ? active.c.recipe.steps[active.stepIdx] : null; },
    close: closeBrew,
    counts: function () { return { cauldrons: W.cauldrons.length, brewed: brewedCount(), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; }
  };
})();
