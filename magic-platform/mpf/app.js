/* Minest · 魔法火车站台 — Trolley Run Through the Brick Barrier & Boarding the Scarlet Steam Express! */
(function () {
  'use strict';
  var PL = window.MagicPlatformPlan, BLD = window.MagicPlatformBuild, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var q = new URLSearchParams(location.search), embed = q.get('embed') === '1', reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var LOCAL = window.MagicPlatformLocal || {};
  var TITLE_MUGGLE = LOCAL.muggleTitle || '国王十字车站 · 9 与 10 号站台之间';
  var TITLE_MAGIC  = LOCAL.magicTitle  || '魔法特快站台';

  if (embed) {
    ['goStairs', 'goHall', 'goPotions'].forEach(function (id) {
      if ($(id)) $(id).href += '?embed=1';
    });
  }

  var canvas = $('gl'), renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    return;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ab0c4);
  scene.fog = new THREE.FogExp2(0x9ab0c4, 0.016);
  var camera = new THREE.PerspectiveCamera(64, 1, 0.1, 140);

  var amb = new THREE.AmbientLight(0xfff0d8, 0.62); scene.add(amb);
  var sun = new THREE.DirectionalLight(0xfff4dc, 0.92); sun.position.set(-12, 22, 14); scene.add(sun);
  var lampWarm = new THREE.PointLight(0xffcf82, 1.1, 24, 1.3); lampWarm.position.set(1.5, 4.2, -12); scene.add(lampWarm);

  var W = BLD.build(THREE, scene, {
    platformSign: LOCAL.platformSign || '9 ¾',
    expressTitle: LOCAL.expressTitle || '魔法特快专列 · 11:00 发车'
  });

  var deck = PL.buildTicketQuestions(PL.waterCards(), 20261134), qi = 0;
  function nextQ() { var x = deck[qi % deck.length]; qi++; return x; }

  // Sound synthesis: Magic Brick-Barrier Shimmer + Steam Train Whistle & Chug!
  var soundOn = q.get('mute') !== '1', AC = null;
  function audio() { if (AC || !soundOn) return; var C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { AC = new C(); } catch (e) { AC = null; } }
  function sfxWhoosh() {
    if (!AC || !soundOn) return;
    [392, 523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.055;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.15, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.7);
    });
  }
  function sfxWhistle() {
    if (!AC || !soundOn) return;
    [587.33, 739.99, 880].forEach(function (f) {
      var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.10, t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 1.15);
    });
  }
  $('sound').addEventListener('click', function () {
    soundOn = !soundOn; this.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); this.textContent = soundOn ? '🔊' : '🔇';
    if (soundOn) audio();
  });
  if (!soundOn) { $('sound').setAttribute('aria-pressed', 'false'); $('sound').textContent = '🔇'; }

  // Player state: start on Platform 9 side (x = -1.65, z = 6.2) angled diagonally so BOTH trains (Track 9 & Track 10),
  // the green cast-iron footbridge, and the central row of Victorian brick arch piers are immediately in frame!
  var st = { x: q.get('zone') === 'magic' ? 0 : -1.45, z: q.get('zone') === 'magic' ? -3.2 : 6.2, zone: q.get('zone') === 'magic' ? 'magic' : 'muggle', speed: 0, charging: false };
  var yaw = q.get('zone') === 'magic' ? -0.22 : -0.18, pitch = 0.02;
  var keys = {}, joy = { x: 0, y: 0 };
  var flashAlpha = 0, statusUntil = 0, nearDoor = null, active = null;

  function showStatus(t, secs) {
    var el = $('status'); el.textContent = t; el.hidden = false;
    statusUntil = performance.now() / 1000 + (secs || 3.2);
  }

  function syncZoneVisuals() {
    var inMagic = st.zone === 'magic';
    W.muggle.visible = !inMagic;
    W.magic.visible = inMagic;
    scene.background.setHex(inMagic ? 0x26222c : 0x9ab0c4);
    scene.fog.color.setHex(inMagic ? 0x2a242c : 0x9ab0c4);
    $('title').querySelector('b').textContent = inMagic ? TITLE_MAGIC : TITLE_MUGGLE;
    $('sub').textContent = inMagic
      ? (LOCAL.magicSub || '绯红蒸汽特快整装待发 · 走到车厢门前按 E 检票登车前往城堡！')
      : '推着皮箱与白猫头鹰手推车 · 对准 9 与 10 号站台之间的红砖柱加速冲进去！';
    $('chargeBtn').textContent = inMagic ? '↩ 穿回麻瓜站台' : '⚡ 推车冲进砖墙！';
    document.title = 'Minest · ' + (inMagic ? TITLE_MAGIC : TITLE_MUGGLE);
  }

  // One-click / Spacebar Charge Run straight through the Brick Wall!
  function triggerCharge() {
    audio();
    if (st.zone === 'magic') {
      st.zone = 'muggle'; st.x = -1.35; st.z = 5.4; yaw = -0.18; pitch = 0.02;
      flashAlpha = 0.85; sfxWhoosh(); syncZoneVisuals();
      showStatus('已穿过红砖柱回到国王十字 9与10号岛式月台');
      return;
    }
    st.x = 0;
    st.z = 4.8; // Clear of Pier #1 (which ends at 6.35) and lined up right in front of the 9|10 Portal Brick Pier!
    yaw = 0; pitch = -0.02;
    st.charging = true;
    showStatus('握紧手推车，对准 9号与10号月台之间的红砖柱加速冲刺——！', 2.4);
  }
  $('chargeBtn').addEventListener('click', triggerCharge);

  function goDestination(target) {
    var map = { hall: '../magic-hall/index.html', stairs: '../magic-stairs/index.html', potions: '../magic-potions/index.html' };
    var url = (map[target] || map.hall) + (embed ? '?embed=1' : '');
    location.href = url;
  }

  function openBoardingQuiz(door) {
    audio(); sfxWhistle();
    active = { door: door, q: nextQ(), tried: {}, done: false };
    document.body.classList.add('talking');
    $('prompt').hidden = true;
    renderQuiz();
  }
  function closeQuiz() {
    active = null;
    $('panel').hidden = true;
    document.body.classList.remove('talking');
  }
  function renderQuiz() {
    if (!active) return;
    var h = '<button type="button" class="x" data-x aria-label="收起">✕</button>';
    h += '<b class="hd">🚂 ' + esc(active.door.label) + '</b>';
    h += '<p class="q">' + esc(active.q.ask) + '</p>';
    h += '<div class="opts">' + active.q.options.map(function (o, i) {
      var cls = active.tried[i] ? 'no' : (active.done && o === active.q.right ? 'yes' : '');
      return '<button type="button" data-o="' + i + '" class="' + cls + '"' + (active.tried[i] || active.done ? ' disabled' : '') + '>' + esc(o) + '</button>';
    }).join('') + '</div>';
    $('panel').innerHTML = h;
    $('panel').hidden = false;
  }
  $('panel').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !active) return;
    if (b.hasAttribute('data-x')) return closeQuiz();
    if (b.hasAttribute('data-o')) {
      var oi = +b.getAttribute('data-o'), chosen = active.q.options[oi];
      if (chosen === active.q.right) {
        active.done = true; renderQuiz(); sfxWhistle();
        showStatus('呜——！检票通过，特快专列发车前往城堡！', 2.0);
        var dest = active.door.target;
        setTimeout(function () { goDestination(dest); }, 420);
      } else {
        active.tried[oi] = 1; renderQuiz();
      }
    }
  });

  $('prompt').addEventListener('click', function () {
    if (nearDoor) openBoardingQuiz(nearDoor);
    else if (st.zone === 'muggle') triggerCharge();
  });

  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    audio();
    if (k === 'escape') {
      if (active) closeQuiz();
      else if (embed) try { parent.postMessage({ type: 'minest-interior-exit' }, location.origin); } catch (x) {}
      return;
    }
    if (k === ' ' && !active && st.zone === 'muggle') { triggerCharge(); e.preventDefault(); return; }
    if ((k === 'e' || k === 'enter') && !active && !(e.target.closest && e.target.closest('button'))) {
      if (nearDoor) { openBoardingQuiz(nearDoor); e.preventDefault(); }
      else if (st.zone === 'muggle' && st.z < 5.0) { triggerCharge(); e.preventDefault(); }
      return;
    }
    if (active && !active.done && /^[1-4]$/.test(k)) {
      var ob = $('panel').querySelector('[data-o="' + (+k - 1) + '"]');
      if (ob && !ob.disabled) ob.click();
      return;
    }
    keys[k] = true;
    if (k.indexOf('arrow') === 0) e.preventDefault();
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
    pitch = Math.max(-0.85, Math.min(0.95, pitch - (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  function up(e) {
    if (!drag || drag.id !== e.pointerId) return;
    var moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
    drag = null;
    if (moved > 7 || e.type !== 'pointerup' || st.zone !== 'magic') return;
    var r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    var hit = ray.intersectObjects(W.picks, false)[0];
    if (hit && hit.object.userData.door) {
      var td = hit.object.userData.door;
      st.x = 1.6; st.z = td.z; yaw = -Math.PI / 2;
      openBoardingQuiz(td);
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
      camera.fov = w < h ? 74 : 64;
      camera.updateProjectionMatrix();
    }
  }

  var last = performance.now(), walkBob = 0;
  function frame(nowMs) {
    var dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
    var sec = nowMs * 0.001;
    size();

    if (!active) {
      var dx = 0, dz = 0;
      if (st.charging) {
        st.x += (0 - st.x) * Math.min(1, dt * 8);
        yaw += (0 - yaw) * Math.min(1, dt * 8);
        dz = -9.6 * dt; // Brisk run straight into the brick wall!
      } else {
        var f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y;
        var sd = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x;
        var turn = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0);
        yaw -= turn * 1.9 * dt;
        var n = Math.hypot(f, sd); if (n > 1) { f /= n; sd /= n; }
        if (n > 0.04) {
          // Holding W builds up running momentum (6.8 m/s -> easily clears 4.0 m/s threshold!)
          var sp = (keys.shift ? 8.8 : 6.6) * dt;
          dx = (-Math.sin(yaw) * f + Math.cos(yaw) * sd) * sp;
          dz = (-Math.cos(yaw) * f - Math.sin(yaw) * sd) * sp;
          walkBob += Math.hypot(dx, dz) * 3.5;
        }
      }

      if (dx || dz) {
        var ev = PL.step(st, dx, dz, dt);
        if (ev === 'crossed') {
          flashAlpha = 1.0;
          sfxWhoosh();
          setTimeout(sfxWhistle, 280);
          syncZoneVisuals();
          yaw = -0.22; pitch = 0.05; // Angle slightly right to reveal the Scarlet Steam Locomotive!
          showStatus('✦ 穿墙成功！欢迎来到 ' + (LOCAL.platformSign || '9 ¾') + ' 站台，蒸汽特快就在右手边！', 4.5);
        } else if (ev === 'returned') {
          flashAlpha = 0.85;
          sfxWhoosh();
          syncZoneVisuals();
          showStatus('已穿过砖拱返回候车大厅');
        } else if (ev === 'bounced') {
          showStatus('走太慢会被砖墙挡住！按住 W 助跑（或点「⚡ 推车冲进砖墙！」）冲过去！', 3.2);
        }
      }
    }

    if (flashAlpha > 0) {
      flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
      $('flash').style.opacity = flashAlpha.toFixed(2);
    }

    var eyeY = 1.68 + (reduced ? 0 : Math.sin(walkBob) * 0.024);
    camera.position.set(st.x, eyeY, st.z);
    var cp = Math.cos(pitch);
    camera.lookAt(st.x - Math.sin(yaw) * cp, eyeY + Math.sin(pitch), st.z - Math.cos(yaw) * cp);

    // Position the First-Person Luggage Trolley + Snowy Owl right in front of the player's hands!
    W.trolley.position.set(st.x, 0, st.z);
    W.trolley.rotation.y = yaw;
    W.trolley.visible = !active;

    if (!reduced) {
      W.barrierGlow.material.opacity = 0.65 + Math.sin(sec * 3.2) * 0.25;
      if (st.zone === 'magic') {
        var spAttr = W.steam.geometry.attributes.position;
        for (var i = 0; i < W.sSeed.length; i++) {
          var s = W.sSeed[i], prg = (sec * s.sp + s.ph) % 1;
          spAttr.setXYZ(i, s.x0 + s.vx * prg * 2.6, s.y0 + s.vy * prg * 3.2, s.z0 + s.vz * prg * 2.4);
        }
        spAttr.needsUpdate = true;
      }
    }

    // Proximity prompts
    var bestDoor = null;
    if (st.zone === 'magic') {
      var bd = 2.6;
      PL.TRAIN_DOORS.forEach(function (td) {
        var d = Math.hypot(st.x - td.x, st.z - td.z);
        if (d < bd) { bd = d; bestDoor = td; }
      });
    }
    if (bestDoor !== nearDoor) {
      nearDoor = bestDoor;
      if (!active) {
        if (nearDoor) {
          $('prompt').innerHTML = '检票登上「' + esc(nearDoor.label) + '」<kbd>E</kbd>';
          $('prompt').hidden = false;
        } else if (st.zone === 'muggle' && st.z < 5.5 && Math.abs(st.x) < 2.2) {
          $('prompt').innerHTML = '推着推车冲进 9 与 10 号之间的砖墙！<kbd>Space</kbd>';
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

  syncZoneVisuals();
  canvas.tabIndex = 0;
  requestAnimationFrame(frame);

  window.MagicPlatform = {
    plan: PL,
    state: function () { return { x: st.x, z: st.z, zone: st.zone, yaw: yaw, nearDoor: nearDoor && nearDoor.id }; },
    charge: triggerCharge,
    teleport: function (x, z, zone) { if (zone) st.zone = zone; st.x = x; st.z = z; syncZoneVisuals(); },
    look: function (y, p) { yaw = y; pitch = p; },
    board: function (doorId) { var d = PL.TRAIN_DOORS.filter(function (x) { return x.id === doorId; })[0]; if (d) openBoardingQuiz(d); },
    question: function () { return active && active.q; },
    counts: function () { return { zone: st.zone, doors: PL.TRAIN_DOORS.length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; }
  };
})();
