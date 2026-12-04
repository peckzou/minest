/* Minest · Spatial Home V1.0 (Phase 1 + 2) — "The Room Is the Interface. Objects Are the Apps."
   Explore (walk, first / third person) and Desk (seated, fixed) modes; a thing is tapped → the camera goes to it →
   it answers (set(k)) → the existing feature opens over the room (bridge.js) → leaving brings back the exact view. */
(function () {
  'use strict';
  var THREE = window.THREE, B = window.SpatialBridge, KEY = 'minest.spatialHome.v1', EMBED = B.EMBED, API = null;
  if (window.MinestSpatialHome) return;
  var MARKUP =
    '<canvas id="sh-gl" tabindex="0" aria-label="Santorini Atelier"></canvas><div id="sh-loadcover" hidden aria-hidden="true"><b></b></div><div id="sh-labels" aria-hidden="true"></div>' +
    '<div id="sh-top"><div class="sh-brand"><strong>Minest</strong><span id="sh-brandName">Santorini Atelier</span></div>' +
    '<div class="sh-seg" id="sh-modeSeg" role="tablist" aria-label="模式"><button type="button" data-mode="explore" role="tab">Explore</button><button type="button" data-mode="desk" role="tab">Desk</button></div>' +
    '<button type="button" class="sh-ic" id="sh-packBtn" title="背包 · 布置">🎒</button><button type="button" class="sh-ic" id="sh-envBtn" title="切换环境">🌐</button><button type="button" class="sh-ic" id="sh-viewsBtn" title="窗外风景">🪟</button><button type="button" class="sh-ic" id="sh-extBtn" title="外景 · 从外面看" hidden>🛫</button><button type="button" class="sh-ic" id="sh-sitBtn" title="坐下 / 起立（C）">🪑</button><button type="button" class="sh-ic" id="sh-viewBtn" title="第一 / 第三人称">👤</button><button type="button" class="sh-ic" id="sh-setBtn" title="设置">⚙</button><button type="button" class="sh-ic" id="sh-dockBtn" title="显示 Dock" aria-label="显示 Dock" aria-controls="mn-main-dock" aria-pressed="false">Dock</button><button type="button" class="sh-ic" id="sh-readingBtn" title="全屏 · 纯净阅览" aria-label="全屏 · 纯净阅览">⛶</button><button type="button" class="sh-ic" id="sh-menuBtn" title="显示 / 收起按钮" aria-expanded="false">≡</button>' +
    (EMBED ? '<button type="button" class="sh-ic" id="sh-exitBtn" title="进入完整的 Minest">✕</button>' : '') + '</div>' +
    '<button type="button" id="sh-skip" hidden>跳过动画 ›</button><div id="sh-dock" role="toolbar" aria-label="功能入口"></div><div id="sh-hint"></div><div id="sh-stick" aria-hidden="true"><i></i></div>' +
    '<div id="sh-settings" hidden><h3>Spatial Home</h3>' +
    '<label>默认进入<select id="sh-optDefault"><option value="last">上次离开时的模式</option><option value="explore">Explore · 行走探索</option><option value="desk">Desk · 办公桌前</option></select></label>' +
    (EMBED ? '<label class="row"><input type="checkbox" id="sh-optBoot"> 打开 Minest 时先进入这间房间</label>' : '') +
    '<label class="row"><input type="checkbox" id="sh-optMotion"> 减少动画（转场直接到位）</label>' +
    '<label>光线<select id="sh-optTime"><option value="auto">跟随本地时间</option><option value="day">白天</option><option value="dusk">黄昏</option><option value="night">夜晚</option></select></label>' +
    '<label>书桌椅<select id="sh-optDesk"><option value="classic">原版（跟随环境）</option><option value="president">总统桌椅</option><option value="studio">Mac Studio 苹果风</option></select></label>' +
    '<label>Rings 勋章<select id="sh-optMedal"><option value="box">桌边木质勋章盒</option><option value="wall">墙面勋章展示板</option></select></label>' +
    (EMBED ? '' : '<label class="row"><input type="checkbox" id="sh-optPreload"> 进入后在后台预载 Minest 功能</label>') +
    '<div class="sh-build"><span id="sh-hostDot"></span><span id="sh-hostText"></span></div><ul id="sh-featList"></ul>' +
    '<div class="sh-build"><span id="sh-syncText"></span></div><button type="button" class="sh-btn" id="sh-defaultsBtn">🏠 每个房间的默认物件…</button>' +
    '<button type="button" class="sh-btn ghost" id="sh-resetLayout">恢复这个环境的默认摆放</button><button type="button" class="sh-btn" id="sh-setClose">好</button>' + (EMBED ? '<button type="button" class="sh-btn ghost" id="sh-setExit">进入完整的 Minest</button>' : '') + '</div>' +
    '<div id="sh-edit" hidden><b id="sh-editName"></b><span id="sh-editHint"></span><div class="row"><button type="button" data-e="rot" title="转 90°">⟲90</button><button type="button" data-e="rot15" title="转 15°">↻15</button><button type="button" data-e="stash" class="del" title="从房间移除（可在背包里找回） · Delete">移除</button><button type="button" data-e="cancel" title="取消">✕</button><button type="button" data-e="ok" class="pri" title="放好了 (Enter)">✓</button></div></div>' +
    '<div id="sh-card" hidden></div><div id="sh-toast" hidden></div><div id="sh-credit"></div>';

  function mount() {
  if (API) return API;
  var body = document.createElement('div'); body.id = 'mn-sh'; body.hidden = true; body.innerHTML = MARKUP; document.body.appendChild(body);
  function made(tag, id, html) { var e = document.getElementById(id); if (!e) { e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); } return e; }
  made('div', 'sh-host'); made('div', 'sh-veil');
  var pillEl = made('button', 'sh-pill', '⌂'); pillEl.type = 'button'; pillEl.title = '回到 Spatial Home'; pillEl.hidden = true;
  var $ = function (id) { return document.getElementById('sh-' + id); };
  var canvas = $('gl');

  /* ------------------------------------------------------------ settings (kept) */
  var S = { def: 'last', mode: 'explore', dockVisible: null, mainDockVisible: null, view: '1p', motion: null, preload: true, boot: null, pose: null, desk: null, medal: 'box', deskStyle: 'classic', audio: null, env: 'santorini', poses: {}, layouts: {}, tod: 'auto', wviews: {} };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && typeof raw === 'object') for (var k0 in S) if (raw[k0] !== undefined) S[k0] = raw[k0]; } catch (e) {}
  if (S.motion === null) S.motion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* EC–6 Study Studio (2026-11-13): it becomes the current room once; the 🌐 switcher still offers every other room */
  if (!S.ec6 && (window.SpatialRoom.envs() || []).some(function (e) { return e.id === 'study'; })) { S.env = 'study'; S.ec6 = 1; }
  /* 2026-11-13: the Victorian Study is now the EC–6 room the user works in most — it becomes the current room once */
  if (!S.vic && (window.SpatialRoom.envs() || []).some(function (e) { return e.id === 'victorian'; })) { S.env = 'victorian'; S.vic = 1; }
  var dirty = false;
  function save() {
    S.mode = mode; S.pose = { x: +P.x.toFixed(3), z: +P.z.toFixed(3), yaw: +P.yaw.toFixed(4), pitch: +P.pitch.toFixed(4) };
    S.env = room.envId; if (!S.poses || typeof S.poses !== 'object') S.poses = {}; S.poses[room.envId] = S.pose;
    if (LCACHE[room.envId]) saveLayout(room.envId, LCACHE[room.envId]); S.desk = { yaw: +DK.yaw.toFixed(4), pitch: +DK.pitch.toFixed(4) };
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    dirty = false;
  }

  /* ------------------------------------------------------------ scene */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  window.SpatialRoom.renderer = renderer;   // rooms that want reflections (env-glb.js) make their environment map with it
  var runtime = window.MinestRenderRuntime;
  renderer.setPixelRatio(runtime.dpr());
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.05, 900);
  camera.rotation.order = 'YXZ';
  window.SpatialRoom.parts.deskStyle(S.deskStyle);
  window.SpatialRoom.camera = camera;                                              // the Scenic Window draws its view from the eye (scenic-window.js)
  var room = window.SpatialRoom.build(scene, S.env), objects = window.SpatialObjects.build(room, scene, { medal: S.medal });
  var avatar = room.avatar(); avatar.visible = false; scene.add(avatar);
  camera.far = room.far || 900; camera.updateProjectionMatrix(); if (room.setTime) room.setTime(S.tod);
  function wview() { if (window.SpatialViews) window.SpatialViews.apply(scene, room, (S.wviews || {})[room.envId] || 'auto'); }
  wview();
  /* a room can move its home view (room.startV): the saved pose there is dropped once, so the new view is what you see */
  function freshPose(env) { var v = room.startV | 0; if (!v) return; S.poseV = S.poseV || {}; if ((S.poseV[env] | 0) >= v) return; S.poseV[env] = v; if (S.poses) delete S.poses[env]; if (S.env === env) S.pose = null; }
  freshPose(room.envId);
  if (S.poses && S.poses[room.envId]) S.pose = S.poses[room.envId];
  var EYE = 1.5, RAD = 0.24, BASEFOV = 60;

  var mode = S.def === 'last' ? (S.mode === 'desk' ? 'desk' : 'explore') : S.def;
  var P = { x: room.start.pos[0], z: room.start.pos[2], yaw: room.start.yaw, pitch: room.start.pitch };
  if (S.pose && isFinite(S.pose.x) && isFinite(S.pose.z) && isFinite(S.pose.yaw)) { P.x = S.pose.x; P.z = S.pose.z; P.yaw = S.pose.yaw; P.pitch = S.pose.pitch || 0; }
  var DK = { yaw: 0, pitch: 0 };
  if (S.desk && isFinite(S.desk.yaw)) { DK.yaw = S.desk.yaw; DK.pitch = S.desk.pitch || 0; }
  var deskBase = (function () { var p = room.desk.pos, l = room.desk.look, dx = l[0] - p[0], dy = l[1] - p[1], dz = l[2] - p[2]; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) }; })();
  var cineScene = null, skipRun = false, boom = 2.3, busy = false, camAuto = true, paused = false, inFeature = null, walkTo = null, hot = null;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  var eul = new THREE.Euler(0, 0, 0, 'YXZ'), m4 = new THREE.Matrix4(), v3a = new THREE.Vector3(), v3b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  /* where the camera belongs right now, for the mode it is in */
  function autoPose(pos, quat) {
    if (mode === 'desk') {
      pos.set(room.desk.pos[0], room.desk.pos[1], room.desk.pos[2]);
      quat.setFromEuler(eul.set(deskBase.pitch + DK.pitch, deskBase.yaw + DK.yaw, 0, 'YXZ'));
    } else if (S.view === '3p') {
      var bx = Math.sin(P.yaw), bz = Math.cos(P.yaw), W = room.size.W - 0.22, D = room.size.D - 0.22;
      /* the boom shortens against a wall, and the camera then looks past the head instead of down on the hat */
      var tx = Math.abs(bx) > 1e-4 ? ((bx > 0 ? W : -W) - P.x) / bx : 9, tz = Math.abs(bz) > 1e-4 ? ((bz > 0 ? D : -D) - P.z) / bz : 9;
      boom = room.boom ? clamp(room.boom(P.x, P.z, bx, bz), 0, 2.3) : inRoom(P.x, P.z, 0) ? clamp(Math.min(2.3, tx, tz), 0, 2.3) : 2.3;   // out on a terrace: open air; a room of another shape says itself (Air Force One)
      boom = Math.min(boom, clearBoom(bx, bz, boom));                                   // and in front of furniture behind the figure
      pos.set(P.x + bx * boom, 1.5 + 0.26 * boom - P.pitch * 0.5, P.z + bz * boom);
      if (room.ceil) pos.y = Math.min(pos.y, room.ceil - 0.14);                       // a low room (an aircraft cabin): the camera stays under its ceiling
      if (room.sitAt && room.sitAt.cam && AV.sitK > 0.5) { var sc = room.sitAt.cam; pos.fromArray(sc.pos); v3a.fromArray(sc.look); boom = 2.3; quat.setFromRotationMatrix(m4.lookAt(pos, v3a, UP)); return; }   // seated where there is no room behind: the room's own view of the chair
      v3a.set(P.x - bx * 1.6, 1.15 + P.pitch * 1.2, P.z - bz * 1.6);
      quat.setFromRotationMatrix(m4.lookAt(pos, v3a, UP));
    } else {
      /* a room with a set view (the Alpine Meadow: a painting seen from one point) keeps the lens and the look inside it */
      if (room && room.view) { var vf = room.view.fov(camera.aspect); if (Math.abs(camera.fov - vf) > 0.01) { camera.fov = vf; camera.updateProjectionMatrix(); }
        var vc = room.view.clamp(camera.aspect, vf); P.yaw = clamp(P.yaw, vc.y0, vc.y1); P.pitch = clamp(P.pitch, vc.p0, vc.p1); }
      else if (Math.abs(camera.fov - BASEFOV) > 0.01) { camera.fov = BASEFOV; camera.updateProjectionMatrix(); }
      pos.set(P.x, EYE, P.z); quat.setFromEuler(eul.set(P.pitch, P.yaw, 0, 'YXZ'));
    }
  }


  /* the third-person boom stops in front of furniture: walk it out from the figure, the first point that would sit in or
     right over an obstacle (the room's model furniture, the pieces you placed) ends it */
  var _cb = new THREE.Box3(), cbBoxes = [], cbT = -1;
  function clearBoom(bx, bz, max) {
    if (T - cbT > 0.5) { cbT = T; cbBoxes = (room.solids || []).slice(); XS.forEach(function (x) { if (x.place !== 'floor' || !x.hit) return; _cb.setFromObject(x.hit); if (_cb.max.y - _cb.min.y < 0.5) return; cbBoxes.push([_cb.min.x, _cb.min.z, _cb.max.x, _cb.max.z]); }); }
    for (var r = 0.45; r <= max; r += 0.1) { var x = P.x + bx * r, z = P.z + bz * r;
      for (var i = 0; i < cbBoxes.length; i++) { var b = cbBoxes[i]; if (x > b[0] - 0.22 && x < b[2] + 0.22 && z > b[1] - 0.22 && z < b[3] + 0.22) return Math.max(0.8, r - 0.12); } }
    return max;
  }

  /* ------------------------------------------------------------ tweens (every one can be skipped) */
  var tweens = [];
  function tw(dur, fn) {
    return new Promise(function (res) {
      if (S.motion || skipRun || dur <= 0) { fn(1); res(); return; }
      tweens.push({ t: 0, d: dur, fn: fn, res: res });
      roomLoop.sync();
    });
  }
  function stepTweens(dt) {
    for (var i = tweens.length - 1; i >= 0; i--) {
      var a = tweens[i]; a.t += dt; var k = Math.min(1, a.t / a.d); a.fn(k);
      if (k >= 1) { tweens.splice(i, 1); a.res(); }
    }
  }
  function skipAll() { tweens.forEach(function (a) { a.t = a.d; }); }
  function skipRunAll() { skipRun = true; skipAll(); }
  function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

  function fly(pos, quat, dur) {
    var p0 = camera.position.clone(), q0 = camera.quaternion.clone(), p1 = pos.clone(), q1 = quat.clone();
    camAuto = false;
    return tw(dur, function (k) { var e = ease(k); camera.position.lerpVectors(p0, p1, e); THREE.Quaternion.slerp(q0, q1, camera.quaternion, e); });
  }
  function flyLook(pos, look, dur) {
    var p = new THREE.Vector3(pos[0], pos[1], pos[2]), q = new THREE.Quaternion().setFromRotationMatrix(m4.lookAt(p, v3a.set(look[0], look[1], look[2]), UP));
    return fly(p, q, dur);
  }
  function flyHome(dur) {
    var p = new THREE.Vector3(), q = new THREE.Quaternion(); autoPose(p, q);
    return fly(p, q, dur).then(function () { camAuto = true; });
  }
  function animK(o, to, dur) { var from = o.k; return tw(dur, function (k) { o.k = from + (to - from) * k; o.set(o.k); }); }

  /* ------------------------------------------------------------ veil (the cut between the room and a feature) */
  var veil = $('veil');
  function veilAt(o) {
    var p = v3b.copy(o.centre).project(camera);
    veil.style.setProperty('--vx', clamp((p.x * 0.5 + 0.5) * 100, 5, 95) + '%'); veil.style.setProperty('--vy', clamp((-p.y * 0.5 + 0.5) * 100, 5, 95) + '%');
  }
  function veilR(r) { veil.style.clipPath = veil.style.webkitClipPath = 'circle(' + r + 'vmax at var(--vx) var(--vy))'; }
  function veilIn() { veil.style.opacity = 1; return tw(0.42, function (k) { veilR(ease(k) * 150); }); }
  function veilOut() { return tw(0.45, function (k) { veilR((1 - ease(k)) * 150); }).then(function () { veil.style.opacity = 0; }); }
  function veilFade(to, dur) { var from = +veil.style.opacity || 0; veilR(150); return tw(dur, function (k) { veil.style.opacity = from + (to - from) * k; }); }

  /* ------------------------------------------------------------ cards, toast */
  var card = $('card'), toastEl = $('toast'), toastT = 0;
  function toast(s, undo) {                                                     // undo: a 撤销 button on the toast (a few seconds longer)
    toastEl.textContent = s;
    if (undo) {
      var u = document.createElement('button'); u.type = 'button'; u.textContent = '撤销';
      u.style.cssText = 'margin-left:10px;padding:3px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.18);color:#fff;font:inherit;font-weight:600;cursor:pointer;pointer-events:auto';
      ['pointerdown', 'touchstart', 'mousedown'].forEach(function (t) { u.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      u.addEventListener('click', function (e) { e.stopPropagation(); toastEl.hidden = true; clearTimeout(toastT); undo(); });
      toastEl.appendChild(u);
    }
    toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, undo ? 7000 : 3200);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* a small card over the room; resolves with the index of the button pressed */
  function ask(title, text, buttons) {
    return new Promise(function (res) {
      card.innerHTML = '<h4>' + title + '</h4>' + (text ? '<p>' + text + '</p>' : '') + '<div class="acts">' + buttons.map(function (b, i) { return '<button type="button" data-i="' + i + '" class="' + (b.cls || '') + '">' + esc(b.label) + '</button>'; }).join('') + '</div>';
      card.hidden = false; askOut = function () { askOut = null; card.hidden = true; card.onclick = null; res(-1); };   // a tap on the room outside the card closes it
      card.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; askOut = null; card.hidden = true; card.onclick = null; res(+b.dataset.i); };
    });
  }
  var askOut = null;
  function closeCard() { askOut = null; card.hidden = true; card.onclick = null; }

  /* ------------------------------------------------------------ the flow: tap → close-up → feedback → feature → back */
  /* a thing's own scene (the car key's garage): stand up in the room, cut to it, play, then the usual cut into the feature */
  function cineCtx(o) {
    return {
      camera: camera, tw: tw, env: room.envId,
      standUp: function () { var p = camera.position, d = new THREE.Vector3(); camera.getWorldDirection(d); return flyLook([p.x - d.x * 0.35, 1.62, p.z - d.z * 0.35 + 0.2], [p.x + 1.5, 1.4, p.z + 2.5], 0.7); },
      cut: function (sc) { return veilFade(1, 0.22).then(function () { cineScene = sc; camAuto = false; return veilFade(0, 0.25); }); }
    };
  }
  /* a thing with a panel of its own (the EC–6 board): it opens over the room; a card picked there opens in Minest,
     and leaving that card comes back to the panel, not to the room */
  function runPanel(o) {
    $('skip').hidden = true;
    return o.panel({ container: body, host: B.needsHost('kanban') ? function () { return B.load(); } : null }).then(function (r) {
      if (!r) return comeBack(o);
      var t = B.FEATURES[r.feature || 'kanban'].targets[0];
      return (B.state() === 'ready' ? Promise.resolve() : B.load()).then(function () {
        veilAt(o);
        return veilIn().then(function () {
          if (!B.show(t)) { toast('没能打开 ' + t.label); return veilOut().then(function () { return runPanel(o); }); }
          try { if (r.after) r.after(B.hostWindow()); } catch (e) {}
          inFeature = { o: o, t: t, panel: true }; paused = true; cineScene = null;
          return veilFade(0, 0.3);
        });
      });
    });
  }
  function activate(o) {
    if (busy || !o) return;
    if (room.envId === 'victorian' && o.id === 'tsqPortal') { busy = true; o.houseOpening = true; setTimeout(function () { busy = false; o.houseOpening = false; if (window.MinestSpatialHome.house) window.MinestSpatialHome.house(); else if (window.MinestSpatialHome.home) window.MinestSpatialHome.home(); }, S.motion ? 0 : 750); return; }
    if (o.panel) {
      busy = true; walkTo = null; setHot(null); body.classList.add('busy'); $('settings').hidden = true;
      if (o.aim) try { o.aim(); } catch (e) {}   // a thing may fit its close-up to the room first (the Scenic Window: stand back, short of the furniture)
      flyLook(o.focus.pos, o.focus.look, 0.8).then(function () { return animK(o, 1, 0.4); }).then(function () { return runPanel(o); });
      return;
    }
    if (third() && o.centre) { if (!AV.sitting) { P.yaw = Math.atan2(-(o.centre.x - P.x), -(o.centre.z - P.z)); dirty = true; } gesture('reach', 0.9); }
    if (o.local) return openLocal(o);
    busy = true; skipRun = false; walkTo = null; setHot(null); body.classList.add('busy'); $('settings').hidden = true; $('skip').hidden = false;
    var feature = o.feature, F = B.FEATURES[feature], needs = B.needsHost(feature), hostP = needs ? B.load() : null;
    var after = null, want = null;
    flyLook(o.focus.pos, o.focus.look, 0.8)
      .then(function () { return animK(o, 1, o.cine ? 0.9 : 0.65); })
      /* Mochi: today's Routine card first; the planner's full Routine only if asked */
      .then(function () {
        if (!o.card) return true;
        $('skip').hidden = true; var c = o.dayCard ? o.dayCard() : o.card();
        var btns = c.buttons || [{ label: '打开 Liquid Routine', cls: 'pri', go: {} }, { label: '回到房间', cls: 'ghost' }];
        return ask(c.title, c.text, btns).then(function (i) {
          var b = btns[i]; if (!b) return false;
          if (b.run) { b.run(); return false; }
          if (!b.go) return false;
          if (b.go.routineCard) { var rc = o.card(); return ask(rc.title, rc.text, [{ label: '打开 Liquid Routine', cls: 'pri' }, { label: '回到房间', cls: 'ghost' }]).then(function (j) { return j === 0; }); }
          if (b.go.board) { after = 'board'; return false; }
          if (b.go.feature) { feature = b.go.feature; F = B.FEATURES[feature]; needs = B.needsHost(feature); hostP = needs ? B.load() : null; want = b.go.target || null; }
          return true;
        });
      })
      .then(function (go) {
        if (!go) return false;
        if (o.focus2) return flyLook(o.focus2.pos, o.focus2.look, 0.7).then(function () { return true; });
        if (o.cine) return o.cine(cineCtx(o)).then(function () { return true; });
        return true;
      })
      .then(function (go) {
        if (!go) return false;
        if (!needs || B.state() === 'ready') return true;
        var cancelled = false;
        var w = ask('<span class="spin"></span>正在打开 Minest…', '第一次进入要载入整个应用，之后就是即时的。', [{ label: '取消', cls: 'ghost' }]).then(function () { cancelled = true; return false; });
        return Promise.race([w, hostP.then(function () { closeCard(); return !cancelled; })]);
      })
      .then(function (go) {
        if (!go) return null;
        var av = B.available(feature);
        if (!av.length) {
          var why = needs && B.state() !== 'ready' ? 'Minest 应用没有载入成功（' + esc(B.appUrl()) + '）。' : F.missing;
          return ask(o.name + ' · 还没有接上', why, [{ label: '回到房间', cls: 'pri' }]).then(function () { return null; });
        }
        if (want) { var w0 = av.filter(function (t) { return t.id === want; })[0]; if (w0) return w0; }
        if (av.length === 1) return av[0];
        av = av.filter(B.isLive).concat(av.filter(function (t) { return !B.isLive(t); }));   // the one you left open comes first
        return ask(o.name, '', av.map(function (t, i) { return { label: (B.isLive(t) ? '继续 · ' : '') + t.label, cls: i ? '' : 'pri' }; }).concat([{ label: '取消', cls: 'ghost' }])).then(function (i) { return av[i] || null; });
      })
      .then(function (t) {
        if (!t) return comeBack(o).then(function () { if (after === 'board') { var bo = objects.filter(function (x) { return x.id === 'board'; })[0]; if (bo) activate(bo); } });
        veilAt(o);
        return veilIn().then(function () {
          $('skip').hidden = true; skipRun = false;
          if (!B.show(t)) { toast('没能打开 ' + t.label); cineScene = null; return veilOut().then(function () { return comeBack(o); }); }
          inFeature = { o: o, t: t }; paused = true; cineScene = null;
          return veilFade(0, 0.3);
        });
      });
  }
  /* the backpack on the floor: the camera bends down, the buckles let go, the flap opens — and the inventory opens.
     Closing the inventory closes the flap; choosing something to place goes straight to placing it. */
  var packFrom = null;
  function openLocal(o) {
    busy = true; walkTo = null; setHot(null); body.classList.add('busy'); $('settings').hidden = true;
    flyLook(o.focus.pos, o.focus.look, 0.7).then(function () { return animK(o, 1, 0.75); }).then(function () {
      busy = false; body.classList.remove('busy'); packFrom = o;
      var M = window.SpatialMedia;
      if (o.id === 'gramophone' && M) M.music({ onClose: function () { closeLocal(false); } });
      else if (o.id === 'projector16' && M) { o.showing = true; M.cinema({ onClose: function (quiet) { o.showing = false; closeLocal(!!quiet); },
        preview: function (it) { setTimeout(function () { openPack(it.key); }, 400); }, place: function (it) { setTimeout(function () { host.place(it, false); }, 300); } }); }
      else openPack();
    });
  }
  function closeLocal(placing) {
    var o = packFrom; if (!o) return; packFrom = null;
    animK(o, 0, 0.45);
    if (placing) { flyHome(0.6); return; }                         // placing starts at once; the camera finds its way home meanwhile
    busy = true; body.classList.add('busy'); flyHome(0.7).then(function () { busy = false; body.classList.remove('busy'); showHint(); });
  }
  function comeBack(o) {
    if (window.SpatialMochiDay) setTimeout(window.SpatialMochiDay.refresh, 300);     // Mochi reads the day again when you are back
    cineScene = null; skipRun = false; $('skip').hidden = true;
    return Promise.all([animK(o, 0, 0.5), flyHome(0.75)]).then(function () { busy = false; body.classList.remove('busy'); showHint(); });
  }
  function onLeave() {
    if (mainDockReturn) { mainDockReturn = false; B.release(); body.hidden = false; paused = false; resize(); try { canvas.focus(); } catch (e) {} return; }
    var f = inFeature; if (!f) { B.hide(); return; }
    inFeature = null;
    veilFade(1, 0.2).then(function () {
      B.hide(); body.hidden = false; paused = false; resize(); try { canvas.focus(); } catch (e) {}
      veilAt(f.o); return veilOut();
    }).then(function () { return f.panel ? runPanel(f.o) : comeBack(f.o); });
  }
  B.init({ wrap: $('host'), pill: pillEl, onLeave: function (t, why) { if (window.SpatialMedia) window.SpatialMedia.audio.duck(false); onLeave(t, why); }, onShow: function () { body.hidden = true; if (window.SpatialMedia) window.SpatialMedia.audio.duck(true); } });

  /* ------------------------------------------------------------ modes */
  function setMode(m, quick) {
    if (busy || (m !== 'explore' && m !== 'desk')) return;
    mode = m; walkTo = null; body.classList.toggle('m-explore', m === 'explore'); body.classList.toggle('m-desk', m === 'desk');
    [].forEach.call($('modeSeg').children, function (b) { b.classList.toggle('on', b.dataset.mode === m); });
    $('viewBtn').style.display = m === 'explore' ? '' : 'none'; $('viewBtn').classList.toggle('on', S.view === '3p'); sitBtnShow();
    $('dock').classList.toggle('hide', m !== 'desk');
    updateDock();
    if (m === 'desk') { DK.yaw = 0; DK.pitch = 0; }                               // Desk always starts facing the desk
    dirty = true; showHint();
    if (quick) { camAuto = true; return; }
    busy = true; flyHome(0.85).then(function () { busy = false; });
  }
  var mainDockReturn = false;
  function updateDock() {
    var visible = S.mainDockVisible === true;
    var root = document.documentElement;
    root.classList.toggle('sh-main-dock-enabled', visible);
    root.classList.toggle('sh-main-dock-disabled', S.mainDockVisible === false);
    var main = document.querySelector('.mn-bdock');
    if (main) main.id = 'mn-main-dock';
    var b = $('dockBtn');
    b.classList.toggle('on', visible);
    b.setAttribute('aria-pressed', visible ? 'true' : 'false');
    b.title = visible ? '隐藏 Dock · Settings / Pet Raising' : '显示 Dock · Settings / Pet Raising';
    b.setAttribute('aria-label', visible ? '隐藏主 Dock' : '显示主 Dock');
  }
  $('dockBtn').addEventListener('click', function (e) {
    e.stopPropagation(); S.mainDockVisible = S.mainDockVisible !== true;
    updateDock(); save();
    if (!EMBED && S.mainDockVisible) {
      var url = new URL(B.appUrl(), location.href); url.searchParams.set('home', '1'); url.searchParams.set('clun', '0');
      location.href = url.href;
    }
  });
  // Use the original Dock and its original actions; Home returns to the same room.
  window.addEventListener('click', function (e) {
    var button = e.target.closest && e.target.closest('.mn-bdock .mn-bapp');
    if (!EMBED || !button || button.hasAttribute('data-spatial-home-dock') || body.hidden || !S.mainDockVisible) return;
    mainDockReturn = true; paused = true;
    B.show({ id: 'MainDock', label: 'Minest', kind: 'host', base: true, test: function () { return true; }, isOpen: function () { return true; }, open: function () {} });
  }, true);
  function setView(v) { if (busy) return; S.view = v; $('viewBtn').classList.toggle('on', v === '3p'); if (v !== '3p') AV.sitting = AV.wantSit = false; sitBtnShow(); dirty = true; busy = true; flyHome(0.5).then(function () { busy = false; }); }

  if ((navigator.maxTouchPoints || 0) > 0 && window.matchMedia && matchMedia('(pointer: coarse)').matches) body.classList.add('touch');
  var hint = $('hint'), hintT = 0;
  function showHint() {
    var touch = body.classList.contains('touch');
    hint.textContent = mode === 'desk' ? '拖动看向两侧 · 点物件或下方入口进入' : (touch ? '摇杆行走 · 拖动环顾 · 点物件进入 · 长按物件移动' : '拖动环顾 · WASD 行走 · 点物件进入 · 长按物件移动');
    hint.classList.toggle('hide', mode === 'desk'); clearTimeout(hintT);
    if (mode !== 'desk') hintT = setTimeout(function () { hint.classList.add('hide'); }, 7000);
  }

  /* ------------------------------------------------------------ labels, dock */
  /* block-style pixel icons (pixicons.js) instead of emoji, for the things and the buttons */
  var PX = window.SpatialPixIcons;
  function ico(o) { return PX && PX.has(o.id) ? PX.svg(o.id) : '<span class="em">' + o.icon + '</span>'; }
  [['packBtn', 'pack'], ['envBtn', 'env'], ['viewsBtn', 'views'], ['sitBtn', 'sit'], ['viewBtn', 'view'], ['setBtn', 'set'], ['menuBtn', 'menu'], ['exitBtn', 'exit']].forEach(function (q) {
    var b = $(q[0]); if (b && PX && PX.has(q[1])) b.innerHTML = PX.svg(q[1]); });
  var labels = $('labels'), dock = $('dock');
  objects.forEach(function (o) {
    var l = document.createElement('div'); l.className = 'sh-lab'; l.innerHTML = '<i>' + ico(o) + '</i>' + o.name; l.onclick = function () { activate(o); }; labels.appendChild(l); o.lab = l;
    var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b>' + ico(o) + '</b><span>' + o.name + '</span>'; b.title = o.en; b.onclick = function () { activate(o); }; dock.appendChild(b); o.chip = b;
  });
  function placeLabels() {
    var w = window.innerWidth, h = window.innerHeight;
    objects.forEach(function (o) {
      var p = v3b.copy(o.labelAt).project(camera), on = p.z < 1 && p.z > -1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05;
      if (on && mode === 'explore' && S.view === '1p' && camera.position.distanceTo(o.labelAt) < 0.45) on = false;
      if (o.stashed || (edit && edit.o === o)) on = false;
      o.lab.style.opacity = on ? 1 : 0; o.lab.style.pointerEvents = on ? 'auto' : 'none';
      if (on) o.lab.style.transform = 'translate(-50%,-100%) translate(' + ((p.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-p.y * 0.5 + 0.5) * h).toFixed(1) + 'px)';
    });
  }
  /* the entry objects carry no text: a small "new thing" sparkle twinkles on each one instead (one Points object for all) */
  var SPK = (function () {
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var g = cv.getContext('2d');
    var rg = g.createRadialGradient(32, 32, 0, 32, 32, 30); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.18, 'rgba(255,240,190,.9)'); rg.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(30, 4, 4, 56); g.fillRect(4, 30, 56, 4);
    var tex = new THREE.CanvasTexture(cv), K = 3, N = 32 * K, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.055, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false }));
    pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
    return function (t) {
      var n = 0;
      objects.forEach(function (o, i) {
        if (!o.centre || !o.labelAt) return;
        var off = o.stashed || (edit && edit.o === o), top = o.labelAt.y - 0.05;
        for (var k = 0; k < K && n < N; k++, n++) {
          var a = i * 1.7 + k * 2.1, r = 0.07 + (k % 2) * 0.05, ph = i * 0.9 + k * 2.4;
          pos[n * 3] = o.centre.x + Math.cos(a) * r; pos[n * 3 + 1] = Math.max(o.centre.y, top - k * 0.06) + 0.02; pos[n * 3 + 2] = o.centre.z + Math.sin(a) * r;
          var b = off ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.9 + ph)), 7) * (o === hot ? 1.4 : 1);
          col[n * 3] = b; col[n * 3 + 1] = b * 0.93; col[n * 3 + 2] = b * 0.72;
        }
      });
      for (; n < N; n++) { col[n * 3] = col[n * 3 + 1] = col[n * 3 + 2] = 0; }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    };
  })();
  function setHot(o) {
    if (hot === o) return; if (hot) hot.lab.classList.remove('hot'); hot = o; if (o) o.lab.classList.add('hot');
    canvas.classList.toggle('point', !!o);
  }

  /* ------------------------------------------------------------ the figure (third person): walk, idle, sit / stand up, reach,
     carry, put down, wave. Target poses blend into each other, so every change of state is a short, smooth movement. */
  var RIG = avatar.userData.rig, AV = { holo: false, holoK: 0, beam: 0, cur: {}, sitting: false, sitK: 0, wantSit: false, standUntil: 0, g: null, g0: 0, gd: 1, carry: false, phase: 0, speed: 0, lx: null, lz: null, look: 0, lookT: 0, lookTo: 0 };
  var POSE0 = { y: 0, lean: 0, headX: 0, headY: 0, aLx: 0, aLz: 0.06, aRx: 0, aRz: 0.06, tLx: 0, tRx: 0, sLx: 0, sRx: 0, breath: 1 };
  Object.keys(POSE0).forEach(function (k) { AV.cur[k] = POSE0[k]; });
  function gesture(name, dur) { AV.g = name; AV.g0 = T; AV.gd = dur || 0.9; }
  function third() { return mode === 'explore' && S.view === '3p'; }
  function seatSpot() { if (room.sitAt) return room.sitAt; var p = room.desk.pos; return { x: p[0], z: p[2] - 0.26, yaw: deskBase.yaw, bx: p[0], bz: p[2] + 0.24 }; }   // a room whose chair is not where the desk camera says gives its own (room.sitAt: Air Force One)
  function sitBtnShow() { var b = $('sitBtn'); if (b) { b.style.display = third() ? '' : 'none'; b.classList.toggle('on', AV.sitting || AV.wantSit); } }
  function sitToggle() {
    if (busy || !third()) return;
    if (AV.sitting) { AV.sitting = false; AV.standUntil = T + 0.6; sitBtnShow(); return; }
    var st = seatSpot(); AV.wantSit = true; if (st.jump) { P.x = st.bx; P.z = st.bz; walkTo = null; dirty = true; } else walkTo = { x: st.bx, z: st.bz, stuck: 0 }; sitBtnShow();   // jump: the chair is behind the desk, no straight walk to it
  }
  function poseNow(dt) {
    var t = {}, k; for (k in POSE0) t[k] = POSE0[k];
    /* walking: stride and arm swing follow the real speed */
    var px = avatar.position.x, pz = avatar.position.z, v = 0;
    if (AV.lx !== null && dt > 0) v = Math.hypot(px - AV.lx, pz - AV.lz) / dt; AV.lx = px; AV.lz = pz;
    AV.speed += (Math.min(v, 3) - AV.speed) * Math.min(1, dt * 8);
    var amp = Math.min(1, AV.speed / 2.1) * 0.6;
    if (amp > 0.02 && !AV.sitting) {
      AV.phase += dt * (5 + AV.speed * 2.2); var s1 = Math.sin(AV.phase);
      t.tLx = s1 * amp; t.tRx = -s1 * amp; t.sLx = Math.max(0, -s1) * amp * 1.3; t.sRx = Math.max(0, s1) * amp * 1.3;
      t.aLx = -s1 * amp * 0.8; t.aRx = s1 * amp * 0.8; t.y = Math.abs(Math.cos(AV.phase)) * 0.025 * amp; t.lean = 0.05 * amp;
    } else {
      /* idle: breathing, and now and then a look around */
      t.breath = 1 + Math.sin(T * 1.8) * 0.01;
      if (T > AV.lookT) { AV.lookT = T + 3 + Math.random() * 4; AV.lookTo = Math.random() < 0.5 ? 0 : (Math.random() - 0.5) * 1.1; }
      t.headY = AV.lookTo;
    }
    /* sitting: hips down to the seat, thighs forward, shins down, hands towards the desk */
    if (AV.sitting) { t.y = -0.12; t.tLx = t.tRx = -1.5; t.sLx = t.sRx = 1.45; t.lean = -0.06; t.aLx = t.aRx = -0.55; t.headX = 0.08; t.headY = 0; }
    /* carrying something while placing it */
    if (AV.carry) { t.aLx = t.aRx = -1.15; t.aLz = t.aRz = -0.12; t.lean = Math.max(t.lean, 0.04); }
    /* one-off gestures, faded in and out */
    if (AV.g) {
      var q = (T - AV.g0) / AV.gd; if (q >= 1) AV.g = null; else {
        var w = Math.sin(Math.PI * Math.min(1, q * 1.15));
        if (AV.g === 'reach') { t.aRx = t.aRx + (-1.4 - t.aRx) * w; t.aRz = 0.12; t.lean = t.lean - 0.18 * w; t.headX = 0.15 * w; }
        if (AV.g === 'place') { t.lean = -0.5 * w; t.aLx = t.aLx + (-1.35 - t.aLx) * w; t.aRx = t.aRx + (-1.35 - t.aRx) * w; if (!AV.sitting) { t.y = -0.07 * w; t.tLx = t.tRx = -0.45 * w; t.sLx = t.sRx = 0.85 * w; } t.headX = 0.3 * w; }
        if (AV.g === 'wave') { t.aRz = t.aRz + (2.6 - t.aRz) * w + Math.sin(T * 13) * 0.25 * w; t.aRx = 0; t.headY = 0.2 * w; }
      }
    }
    /* the knowledge watch: the left wrist comes up in front, the head looks at it — held while the nebula is out */
    AV.holoK += ((AV.holo ? 1 : 0) - AV.holoK) * Math.min(1, dt * 6);
    if (AV.holoK > 0.01) { var hk = AV.holoK; t.aLx = t.aLx + (-1.45 - t.aLx) * hk; t.aLz = t.aLz + (-0.55 - t.aLz) * hk; t.headX = t.headX + (0.32 - t.headX) * hk; t.headY = t.headY + (-0.3 - t.headY) * hk; }
    if (RIG.watch) RIG.watch.glow(AV.holoK * (0.7 + Math.sin(T * 9) * 0.3) + (AV.beam > 0 ? AV.beam : 0));
    var f = Math.min(1, dt * 10); for (k in t) AV.cur[k] += (t[k] - AV.cur[k]) * f;
    RIG.pose(AV.cur);
  }
  function placeFigure(dt) {
    /* getting to the chair: once there, turn to the desk and sit */
    if (AV.wantSit && !walkTo) {
      var st = seatSpot(), d = Math.hypot(P.x - st.bx, P.z - st.bz);
      if (d < 0.25) { AV.wantSit = false; AV.sitting = true; P.yaw = st.yaw; dirty = true; sitBtnShow(); } else { AV.wantSit = false; sitBtnShow(); }
    }
    AV.sitK += ((AV.sitting ? 1 : 0) - AV.sitK) * Math.min(1, dt * 5);
    var st2 = seatSpot(), k = AV.sitK;
    avatar.position.set(P.x + (st2.x - P.x) * k, 0, P.z + (st2.z - P.z) * k);
    avatar.rotation.y = (k > 0.01 ? st2.yaw * k + P.yaw * (1 - k) : P.yaw) + Math.PI;
  }


  /* ---- the figure has a life of its own (2026-11-13): left alone in third person it strolls — to a thing, a look, a
     touch, on to the next; now and then it sits at the desk or waves. Any touch or key stops it where it is.
     Tap the figure: a small menu of what it could go and do (it walks there itself and opens the thing). */
  function angTo(a, b) { var d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
  var IDLE = 25, lastInput = 0, stroll = { on: false, next: 0, tgt: null, walking: false, face: null }, task = null, fmenu = null;
  function noteInput() { lastInput = T; if (stroll.on) { stroll.on = false; stroll.walking = false; stroll.face = null; if (walkTo && walkTo.stroll) walkTo = null; } }
  function free() { return third() && !busy && !edit && !inFeature && !paused && !document.hidden && $('settings').hidden && !(BP && BP.isOpen && BP.isOpen()); }
  function spotBy(o) {                                                             // somewhere to stand in front of a thing
    var hb = new THREE.Box3().setFromObject(o.hit), c = hb.getCenter(new THREE.Vector3()), sz = hb.getSize(new THREE.Vector3()), ry = o.group.rotation.y;
    for (var k = 0; k < 4; k++) { var a = ry + k * Math.PI / 2, r = 0.5 + (k % 2 ? sz.x : sz.z) / 2, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (inArea(x, z)) return { x: x, z: z, c: c }; }
    return { x: c.x, z: c.z + 0.8, c: c };
  }
  function goTo(o, why) { var sp = spotBy(o); walkPath(sp.x, sp.z, { face: true, slow: why === 'stroll', stroll: why === 'stroll' }); return sp; }
  function faceTo(c) { stroll.face = Math.atan2(-(c.x - P.x), -(c.z - P.z)); }
  function strollStep(dt) {
    if (stroll.face !== null) { var dd = angTo(stroll.face, P.yaw); P.yaw += dd * Math.min(1, dt * 3); dirty = true; if (Math.abs(dd) < 0.02) stroll.face = null; }
    if (task && !walkTo && !busy) {                                                // a job from the menu: there — face it — open it
      var tk = task; task = null; if (tk.c) faceTo(tk.c);
      setTimeout(function () { if (tk.sit) { if (!AV.sitting) return; } if (tk.o) activate(tk.o); }, tk.sit ? 900 : 450); return;
    }
    if (!third()) { stroll.on = false; return; }
    if (!stroll.on) { if (T - lastInput > IDLE && free() && !task) { stroll.on = true; stroll.next = T + 0.5; } return; }
    if (!free()) return;
    if (stroll.walking && !walkTo) { stroll.walking = false; if (stroll.tgt) { faceTo(stroll.tgt.c); if (Math.random() < 0.6) setTimeout(function () { gesture(Math.random() < 0.75 ? 'reach' : 'wave', 1.2); }, 600); } stroll.next = T + 3 + Math.random() * 4; return; }
    if (walkTo || T < stroll.next) return;
    if (AV.sitting) { AV.sitting = false; AV.standUntil = T + 0.6; sitBtnShow(); stroll.next = T + 1.5; return; }
    var r = Math.random(), list = objects.filter(function (o) { return !o.stashed && o.hit; });
    if (r < 0.12) { sitToggle(); stroll.next = T + 9 + Math.random() * 6; return; }                       // a rest at the desk
    if (r < 0.2) { gesture('wave', 1.6); stroll.next = T + 2.5; return; }
    if (r < 0.32) { var a = Math.random() * Math.PI * 2, x = P.x + Math.cos(a) * 2, z = P.z + Math.sin(a) * 2; if (inArea(x, z) && !blockedAt(x, z)) { walkPath(x, z, { face: true, slow: true, stroll: true }); stroll.walking = true; stroll.tgt = null; return; } }
    if (!list.length) { stroll.next = T + 3; return; }
    var o = list[Math.floor(Math.random() * list.length)], sp = goTo(o, 'stroll'); stroll.walking = true; stroll.tgt = { o: o, c: sp.c };
  }
  /* tapping the figure */
  var VERB = { typewriter: '去打字', planner: '看看日程', board: '看布告栏', album: '翻收藏册', projector: '看全息投影', ornament: '摸摸魔法摆件', backpack: '翻背包', gramophone: '放音乐', projector16: '看电影',
    tsqPortal: '穿过传送门', scenicWindow: '去窗前看风景', holoDesk: '去全息操作台', aquarium: '看看 Octo', quill: '用羽毛笔写字', mochi: '找 Mochi 玩', carkey: '拿车钥匙去兜风', medals: '看看勋章', bookstand: '去看书', carmodel: '看看老爷车' };
  function avatarHit(e) {
    if (!avatar.visible) return false; ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    return ray.intersectObject(avatar, true).length > 0;
  }
  function closeFigureMenu() { if (fmenu) { fmenu.remove(); fmenu = null; } }
  /* ⌚ summon the knowledge nebula from the watch: wrist up → a beam of light → the workbench unfolds from the watch;
     closing it folds it back into the watch and the arm comes down (tools/toolkit/host.js does the unfolding) */
  function watchPoint() {
    var f = RIG.watch && RIG.watch.face; if (!f || !avatar.visible) return null;
    f.updateMatrixWorld(true); var v = new THREE.Vector3(); f.getWorldPosition(v); v.project(camera);
    var C = canvas.getBoundingClientRect(), x = C.left + (v.x + 1) / 2 * C.width, y = C.top + (1 - v.y) / 2 * C.height;
    if (!(v.z < 1) || x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return null;   // behind the camera or off screen
    return { x: x, y: y };
  }
  function watchSummon() {
    var HLab = window.SpatialHoloLab; if ((!HLab && !window.MinestToolkitHost) || AV.holo) return;
    var wait = 520;
    if (!third()) { setMode('explore'); setView('3p'); wait = 1500; }   // the figure has to be in view to raise its wrist
    if (AV.sitting) sitToggle();
    AV.holo = true; noteInput();
    setTimeout(function () {
      var pt = watchPoint() || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      beam(pt);
      setTimeout(function () {
        var from = watchPoint() || pt;
        if (HLab) HLab.open(function (r) { if (r && r.after && window.MinestAI) setTimeout(function () { r.after(window); }, 200); }, { mode: 'stars', from: from });   // 知识星图, unfolding from the watch
        else window.MinestToolkitHost.open({ nebula: true, only: true, from: from });
      }, 420);
    }, wait);
  }
  function beam(pt) {   // a column of light out of the watch face (screen space, above the canvas)
    AV.beam = 1; var t0 = performance.now(); (function fade() { AV.beam = Math.max(0, 1 - (performance.now() - t0) / 900); if (AV.beam > 0) setTimeout(fade, 30); })();
    var b = document.createElement('div'); b.className = 'sh-watchbeam'; b.style.left = pt.x + 'px'; b.style.top = pt.y + 'px'; document.body.appendChild(b);
    setTimeout(function () { b.remove(); }, 1100);
  }
  ['minest:toolkit-closed', 'minest:holo-closed'].forEach(function (ev) { window.addEventListener(ev, function () { if (AV.holo) { AV.holo = false; noteInput(); } }); });
  function figureMenu() {
    closeFigureMenu(); noteInput();
    var host = editBar.parentNode, el = document.createElement('div'); el.className = 'sh-fmenu'; fmenu = el;
    var acts = [{ k: 'sit', t: AV.sitting ? '站起来' : '坐到书桌前' }, { k: 'stroll', t: '随便逛逛' }, { k: 'wave', t: '挥挥手' }];
    if (window.SpatialHoloLab || window.MinestToolkitHost) acts.unshift({ k: 'holo', t: '⌚ 手表 · 展开知识星图' });
    objects.forEach(function (o) { if (!o.stashed && VERB[o.id]) acts.push({ k: 'o:' + o.id, t: VERB[o.id], o: o }); });
    el.innerHTML = '<b>要做什么？</b><div class="list">' + acts.map(function (a) { return '<button type="button" data-k="' + a.k + '">' + (a.o ? '<i>' + ico(a.o) + '</i>' : '') + a.t + '</button>'; }).join('') + '</div>';
    host.appendChild(el);
    ['pointerdown', 'pointermove', 'wheel', 'touchstart'].forEach(function (t) { el.addEventListener(t, function (ev) { ev.stopPropagation(); }, { passive: true }); });
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return; var k = b.dataset.k; closeFigureMenu();
      if (k === 'sit') { sitToggle(); return; }
      if (k === 'wave') { gesture('wave', 1.6); return; }
      if (k === 'holo') { watchSummon(); return; }
      if (k === 'stroll') { lastInput = T - IDLE - 1; return; }
      var o = objects.filter(function (x) { return 'o:' + x.id === k; })[0]; if (!o) return;
      if (/^desk\./.test(o.anchor || '') && !AV.sitting) { sitToggle(); task = { o: o, sit: true }; return; }   // things on the desk: sit down first
      var sp = goTo(o, 'task'); task = { o: o, c: sp.c };
    });
    /* beside the figure's head, kept on screen */
    avatar.updateMatrixWorld(true); v3b.set(0, 1.75, 0).applyMatrix4(avatar.matrixWorld).project(camera);
    var R = host.getBoundingClientRect(), C = canvas.getBoundingClientRect(), x = C.left - R.left + (v3b.x + 1) / 2 * C.width, y = C.top - R.top + (1 - v3b.y) / 2 * C.height, w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(R.width - w - 8, x + 24)) + 'px'; el.style.top = Math.max(8, Math.min(R.height - h - 8, y - h / 2)) + 'px';
    setTimeout(function () { document.addEventListener('pointerdown', function off(ev) { if (fmenu && !fmenu.contains(ev.target)) closeFigureMenu(); document.removeEventListener('pointerdown', off, true); }, true); }, 0);
  }


  /* walking round things: a 25 cm grid over the walkable area, blocked by the room's obstacles and the furniture placed in
     it; A* finds the way, then the corners that can be cut are cut. walkTo carries the rest of the way as waypoints. */
  function blockedAt(x, z) {
    if (!inArea(x, z)) return true;
    var sl = room.solids || [];
    for (var i = 0; i < sl.length; i++) { var b = sl[i]; if (x > b[0] - RAD && x < b[2] + RAD && z > b[1] - RAD && z < b[3] + RAD) return true; }
    for (var j = 0; j < XS.length; j++) { var q = XS[j]; if (q.place !== 'floor' || !q.hit) continue; _xb.setFromObject(q.hit); if (_xb.max.y - _xb.min.y < 0.15) continue;
      if (x > _xb.min.x - RAD && x < _xb.max.x + RAD && z > _xb.min.z - RAD && z < _xb.max.z + RAD) return true; }
    return false;
  }
  function lineClear(a, b) { var d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.12); for (var i = 1; i < n; i++) { var t = i / n; if (blockedAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false; } return true; }
  function findPath(x0, z0, x1, z1) {
    var A = room.areas && room.areas.length ? room.areas : [[-room.size.W, -room.size.D, room.size.W, room.size.D]], minX = 1e9, minZ = 1e9, maxX = -1e9, maxZ = -1e9;
    A.forEach(function (a) { minX = Math.min(minX, a[0]); minZ = Math.min(minZ, a[1]); maxX = Math.max(maxX, a[2]); maxZ = Math.max(maxZ, a[3]); });
    minX = Math.min(minX, -room.size.W); maxX = Math.max(maxX, room.size.W); minZ = Math.min(minZ, -room.size.D); maxZ = Math.max(maxZ, room.size.D);
    var C = 0.25, nx = Math.ceil((maxX - minX) / C) + 1, nz = Math.ceil((maxZ - minZ) / C) + 1; if (nx * nz > 40000) return null;
    var cx = function (i) { return minX + i * C; }, cz = function (k) { return minZ + k * C; };
    var si = Math.round((x0 - minX) / C), sk = Math.round((z0 - minZ) / C), ti = Math.round((x1 - minX) / C), tk = Math.round((z1 - minZ) / C);
    var blk = new Uint8Array(nx * nz); for (var i = 0; i < nx; i++) for (var k = 0; k < nz; k++) blk[k * nx + i] = blockedAt(cx(i), cz(k)) ? 1 : 0;
    function near(i, k) { if (i >= 0 && k >= 0 && i < nx && k < nz && !blk[k * nx + i]) return [i, k]; for (var r = 1; r < 6; r++) for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++) { var ii = i + a, kk = k + b; if (ii >= 0 && kk >= 0 && ii < nx && kk < nz && !blk[kk * nx + ii]) return [ii, kk]; } return null; }
    var s0 = near(si, sk), t0 = near(ti, tk); if (!s0 || !t0) return null;
    var start = s0[1] * nx + s0[0], goal = t0[1] * nx + t0[0], g = new Float32Array(nx * nz).fill(1e9), from = new Int32Array(nx * nz).fill(-1), open = [start], inO = new Uint8Array(nx * nz), done = new Uint8Array(nx * nz);
    g[start] = 0; inO[start] = 1; var gx = t0[0], gz = t0[1], h = function (n) { var i2 = n % nx, k2 = (n / nx) | 0; return Math.hypot(i2 - gx, k2 - gz); }, it = 0;
    while (open.length && it++ < 20000) {
      var bi = 0, bf = 1e9; for (var o2 = 0; o2 < open.length; o2++) { var f = g[open[o2]] + h(open[o2]); if (f < bf) { bf = f; bi = o2; } }
      var n = open[bi]; open.splice(bi, 1); inO[n] = 0; if (n === goal) break; done[n] = 1;
      var ni = n % nx, nk = (n / nx) | 0;
      for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) { if (!dx && !dz) continue; var mi = ni + dx, mk = nk + dz; if (mi < 0 || mk < 0 || mi >= nx || mk >= nz) continue; var m = mk * nx + mi; if (blk[m] || done[m]) continue;
        if (dx && dz && (blk[nk * nx + mi] || blk[mk * nx + ni])) continue;                // no squeezing past a corner
        var ng = g[n] + (dx && dz ? 1.414 : 1); if (ng < g[m]) { g[m] = ng; from[m] = n; if (!inO[m]) { open.push(m); inO[m] = 1; } } }
    }
    if (from[goal] < 0 && goal !== start) return null;
    var pts = [], c = goal; while (c >= 0) { pts.unshift({ x: cx(c % nx), z: cz((c / nx) | 0) }); c = from[c]; }
    pts[pts.length - 1] = blockedAt(x1, z1) ? pts[pts.length - 1] : { x: x1, z: z1 };
    var out = [], cur = { x: x0, z: z0 }, idx = 0;                                      // cut the corners that can be cut
    while (idx < pts.length) { var far = idx; for (var j2 = pts.length - 1; j2 > idx; j2--) if (lineClear(cur, pts[j2])) { far = j2; break; } out.push(pts[far]); cur = pts[far]; idx = far + 1; }
    return out;
  }
  function walkPath(x, z, extra) {
    var p = findPath(P.x, P.z, x, z), w = { stuck: 0 }; if (extra) for (var k in extra) w[k] = extra[k];
    if (p && p.length) { w.x = p[0].x; w.z = p[0].z; w.path = p.slice(1); } else { w.x = x; w.z = z; w.path = []; }
    walkTo = w; return w;
  }


  /* ---- switches on the things (2026-11-13): where a thing can carry a real control, it does — a brass button, a toggle,
     a pull lever, a red mushroom — and pressing it starts the thing directly (no text to tap). A faint ring pulses round
     each so it reads as pressable. Tapping the thing itself still opens it in full. */
  var SWSPEC = {
    gramophone: { p: [0.2, 0.3, 0.212], kind: 'push', act: 'music', tip: '留声机 · 播放 / 停' },
    projector16: { p: [0.12, 0.72, 0.262], kind: 'toggle', act: 'open', tip: '放映机 · 开' },
    projector: { p: [0, 0.05, 0.165], kind: 'push', act: 'open', tip: '全息投影 · 开' },
    holoDesk: { p: [0.3, 0.722, 0.2], kind: 'mush', up: true, act: 'open', tip: '全息操作台 · 启动' },
    tsqPortal: { p: [0.62, 1.0, 0.17], kind: 'lever', act: 'tsq', tip: '拉下 · 去时代广场' },
    backpack: { p: [0, 0.3, 0.3], kind: 'clasp', act: 'open', tip: '打开背包' },
    aquarium: { p: [0.37, 0.42, 0.3], kind: 'toggle', act: 'light', tip: '水族缸的灯' }
  };
  var SWS = [], SWHITS = [];
  (function () {
    function L(h) { return new THREE.Color(h).convertSRGBToLinear(); }
    var brass = new THREE.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.25, metalness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: L(0x1a1410), roughness: 0.5, metalness: 0.3 });
    var red = new THREE.MeshStandardMaterial({ color: L(0xc0281e), roughness: 0.3, emissive: L(0x300404) }), ivory = new THREE.MeshStandardMaterial({ color: L(0xf1ead8), roughness: 0.35 });
    objects.forEach(function (o) {
      var sp = SWSPEC[o.id]; if (!sp) return;
      var g = new THREE.Group(); g.name = 'switch-' + o.id; g.position.fromArray(sp.p); if (sp.up) g.rotation.x = -Math.PI / 2; o.group.add(g);
      var mount = new THREE.Mesh(new THREE.BoxGeometry(0.07, sp.kind === 'lever' ? 0.16 : 0.07, 0.03), dark); mount.position.z = -0.012; g.add(mount);
      var bez = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 8, 24), brass); bez.position.z = 0.004; g.add(bez);
      var mov = new THREE.Group(); g.add(mov);
      if (sp.kind === 'push' || sp.kind === 'mush') { var cap = new THREE.Mesh(sp.kind === 'mush' ? new THREE.SphereGeometry(0.026, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.CylinderGeometry(0.018, 0.02, 0.016, 20), sp.kind === 'mush' ? red : (o.id === 'gramophone' ? ivory : red)); cap.rotation.x = Math.PI / 2; cap.position.z = 0.01; mov.add(cap); }
      else if (sp.kind === 'toggle') { var st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.04, 8), brass); st.position.y = 0.018; mov.add(st); var tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), ivory); tip.position.y = 0.04; mov.add(tip); mov.rotation.x = 0.55; }
      else if (sp.kind === 'lever') { var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 8), brass); arm.position.y = 0.05; mov.add(arm); var knob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), red); knob.position.y = 0.1; mov.add(knob); mov.rotation.x = 0.35; }
      else { var latch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.012), brass); latch.position.z = 0.008; mov.add(latch); }
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.036, 32), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); ring.position.z = 0.006; g.add(ring);
      var hit = new THREE.Mesh(new THREE.SphereGeometry(sp.kind === 'lever' ? 0.09 : 0.065, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, sp.kind === 'lever' ? 0.05 : 0, 0.01); g.add(hit);
      var w = { o: o, sp: sp, g: g, mov: mov, ring: ring, t: -9, on: false }; hit.userData.sw = w; SWS.push(w); SWHITS.push(hit);
    });
  })();
  function envTapAt(e) {
    var L = (window.SpatialEnvTaps || []).filter(function (t) { var m = t.mesh && t.mesh(); return m && m.parent; }); if (!L.length) return null;
    ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    var best = null, bd = 1e9; L.forEach(function (t) { var h = ray.intersectObject(t.mesh(), false)[0]; if (h && h.distance < bd) { bd = h.distance; best = t; } });
    return best && bd < 14 ? best : null;
  }
  function swAt(e) {
    if (!SWHITS.length) return null; ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(SWHITS.filter(function (m) { var o = m.userData.sw.o; return !o.stashed && o.group.visible; }), false); return h.length ? h[0].object.userData.sw : null;
  }
  function pressSwitch(w) {
    var o = w.o, sp = w.sp; w.t = T; noteInput(); task = null;
    if (third() && o.centre && !AV.sitting) { P.yaw = Math.atan2(-(o.centre.x - P.x), -(o.centre.z - P.z)); gesture('reach', 0.8); dirty = true; }
    if (sp.act === 'music') { var M = window.SpatialMedia; if (!M) return activate(o); var on = !M.audio.state().playing; M.audio.set({ playing: on }); w.on = on; toast(on ? '留声机响起来了 · 再按一下停' : '留声机停了'); return; }
    if (sp.act === 'light') { var lit = null; o.group.traverse(function (m) { if (m.isPointLight && !lit) lit = m; }); w.on = !w.on; if (lit) lit.visible = !w.on; toast(w.on ? '水族缸的灯关了' : '水族缸的灯开了'); return; }
    if (sp.act === 'tsq' && window.SpatialTSQ) { var p0 = o.panel; o.panel = function () { o.panel = p0; return new Promise(function (res) { window.SpatialTSQ.open(res); }); }; setTimeout(function () { if (o.panel !== p0 && !busy) o.panel = p0; }, 4000); }
    w.on = !w.on; setTimeout(function () { activate(o); }, 260);
  }
  function tickSwitches() {
    for (var i = 0; i < SWS.length; i++) { var w = SWS[i], k = T - w.t, sp = w.sp;
      w.ring.material.opacity = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(T * 2.6 + i));
      var press = k < 0.35 ? Math.sin(k / 0.35 * Math.PI) : 0;
      if (sp.kind === 'push' || sp.kind === 'mush' || sp.kind === 'clasp') w.mov.position.z = -0.008 * press;
      else if (sp.kind === 'toggle') w.mov.rotation.x += ((w.on ? -0.55 : 0.55) - w.mov.rotation.x) * 0.25;
      else if (sp.kind === 'lever') w.mov.rotation.x = 0.35 + 1.1 * press;
    }
  }

  /* ------------------------------------------------------------ input */
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hits = objects.map(function (o) { return o.hit; }), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pick(e) {
    ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(hits, false); return h.length ? h[0].object.userData.obj : null;
  }
  var ptr = null, keys = {}, joy = { x: 0, y: 0, id: null };
  canvas.addEventListener('pointerdown', function (e) {
    noteInput();
    if (e.pointerType === 'touch' && !body.classList.contains('touch')) { body.classList.add('touch'); showHint(); }
    if (busy) { skipAll(); return; }
    if (askOut && !card.hidden) { askOut(); return; }                            // a thing's card is open: tapping the room only closes it
    if (!body.classList.contains('sh-fold')) fold(true);                         // touching the room folds the buttons away
    if (edit) {
      var ad = arrowAt(e);                                                         // a move arrow: nudge, and keep nudging while held
      if (ad) { ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, drag: false, edit: true, arrow: true }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
        nudge(ad); clearInterval(nudgeT); clearTimeout(nudgeD); nudgeD = setTimeout(function () { nudgeT = setInterval(function () { nudge(ad); }, 90); }, 380); return; }
      /* on the thing: drag it. On the empty room: a tap ends the editing (placed if it may stand there), a drag still moves it */
      ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
      var onIt = ray.intersectObject(edit.g, true).length > 0;
      ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, drag: false, edit: true, blank: !onIt }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} if (onIt) editMove(e); return;
    }
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, drag: false }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
    /* a thing that takes a drag itself (o.grab: the Scenic Window turns its view): dragging on it moves it, not the look */
    if (mode === 'explore' || mode === 'desk') { var gr = pick(e); if (gr && gr.grab && !gr.stashed) ptr.grab = gr; }
    /* long press on a thing: pick it up to move it (then drag it, or tap the arrows round it) */
    var lpE = { clientX: e.clientX, clientY: e.clientY }, mine = ptr;
    ptr.lp = setTimeout(function () {
      if (ptr !== mine || ptr.drag || edit || busy || mode !== 'explore') return;
      var nl = nearestAt(lpE), o = nl.o || nl.x; if (!o) return;
      ptr.long = true; try { if (navigator.vibrate) navigator.vibrate(12); } catch (er) {}
      startEdit(o); toast('拖动它，或点周围的箭头微调 · 放好后点 ✓');
    }, 520);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (busy) return;
    if (edit) { if (ptr && ptr.arrow) return;
      if (ptr && ptr.blank) { if (Math.abs(e.clientX - ptr.sx) + Math.abs(e.clientY - ptr.sy) > 7) ptr.blank = false; else return; }
      if ((ptr && ptr.id === e.pointerId) || (e.pointerType === 'mouse' && e.buttons)) editMove(e); return; }   // a mouse moves it only while pressed: hovering leaves it where it is, so the bar can be reached
    if (!ptr || ptr.id !== e.pointerId) { if (e.pointerType === 'mouse') setHot(pick(e)); return; }
    var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY;
    if (!ptr.drag && Math.abs(e.clientX - ptr.sx) + Math.abs(e.clientY - ptr.sy) > 7) { ptr.drag = true; clearTimeout(ptr.lp); canvas.classList.add('drag'); walkTo = null; if (ptr.grab) try { ptr.grab.grab('start', 0, 0, e); } catch (er) {} }
    if (!ptr.drag) return;
    if (EXT) { EXT.yaw -= dx * 0.006; EXT.pitch = Math.max(-0.2, Math.min(0.6, EXT.pitch - dy * 0.003)); return; }
    if (room.sitAt && room.sitAt.cam && AV.sitting && mode === 'explore' && S.view === '3p') return;   // the seated view of a cabin chair is fixed: a drag does not turn the walking view behind it
    if (ptr.grab) { try { ptr.grab.grab('move', dx, dy, e); } catch (er) {} dirty = true; return; }
    var s = 0.0042 * (camera.fov / 60);
    if (mode === 'desk') { DK.yaw = clamp(DK.yaw + dx * s, -2.2, 2.2); DK.pitch = clamp(DK.pitch + dy * s, -0.45, 0.75); }
    else { P.yaw += dx * s; P.pitch = clamp(P.pitch + dy * s, -1.1, 1.1); }
    dirty = true;
  });
  function up(e) {
    if (!ptr || ptr.id !== e.pointerId) return;
    clearTimeout(ptr.lp); clearInterval(nudgeT); clearTimeout(nudgeD);
    var wasDrag = ptr.drag, wasEdit = ptr.edit, wasLong = ptr.long, grab = ptr.grab, blank = ptr.blank; ptr = null; canvas.classList.remove('drag');
    if (wasEdit && blank && edit && e.type !== 'pointercancel') { endEdit(edit.valid ? 'ok' : 'cancel'); return; }   // a tap on the empty room: done editing
    if (wasDrag && grab) { try { grab.grab('end', 0, 0, e); } catch (er) {} return; }
    if (wasEdit || wasLong || edit) return;
    if (wasDrag || busy || e.type === 'pointercancel') return;
    var swh = mode === 'explore' || mode === 'desk' ? swAt(e) : null; if (swh) { pressSwitch(swh); return; }
    if (third() && avatarHit(e)) { figureMenu(); return; }
    var nb = nearestAt(e), o = nb.o, x = nb.x;
    if (o) { activate(o); return; }
    if (x) { if (x.press) { try { var said = x.press(); if (said) toast(said); } catch (er) {} return; } extraCard(x); return; }   // a thing with its own control (the light switch) works on a tap
    var et = envTapAt(e); if (et) { try { var said2 = et.press(); if (said2) toast(said2); } catch (er) {} return; }   // the room's own dressing that answers a tap (the study's painting)
    if (mode !== 'explore') return;
    var hit = ray.ray.intersectPlane(floor, v3a);                                  // pick() has set the ray
    if (hit && inArea(hit.x, hit.z) && ray.ray.direction.y < -0.05) { if (third()) walkPath(hit.x, hit.z, { face: true }); else walkTo = { x: hit.x, z: hit.z, stuck: 0 }; }
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('dblclick', function () { if (mode === 'desk' && !busy) { DK.yaw = 0; DK.pitch = 0; dirty = true; } });
  window.addEventListener('keydown', function (e) {
    if (inFeature || body.hidden) return;
    if (busy) { if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') skipRunAll(); return; }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
    keys[e.code] = true; noteInput(); task = null;
    if (e.key === 'c' || e.key === 'C') sitToggle();
    if (e.key === '1') setMode('explore'); else if (e.key === '2') setMode('desk'); else if (e.key === 'v' || e.key === 'V') { if (mode === 'explore') setView(S.view === '1p' ? '3p' : '1p'); }
    else if (e.key === 'Escape') $('settings').hidden = true;
    if (/^Arrow|^Space$/.test(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  /* thumb stick (touch) */
  var stick = $('stick'), knob = stick.firstElementChild;
  function stickMove(e) { var r = stick.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; knob.style.transform = 'translate(' + x * 30 + 'px,' + y * 30 + 'px)'; }
  stick.addEventListener('pointerdown', function (e) { noteInput(); task = null; joy.id = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch (er) {} walkTo = null; stickMove(e); });
  stick.addEventListener('pointermove', function (e) { if (joy.id === e.pointerId) stickMove(e); });
  function stickUp(e) { if (joy.id !== e.pointerId) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; }
  stick.addEventListener('pointerup', stickUp); stick.addEventListener('pointercancel', stickUp);

  /* inside the room box, or in one of the environment's walkable areas (a doorway, a terrace) */
  function inRoom(x, z, m) { return Math.abs(x) <= room.size.W - m && Math.abs(z) <= room.size.D - m; }
  function inArea(x, z) { if (inRoom(x, z, RAD + 0.03)) return true; return (room.areas || []).some(function (a) { return x >= a[0] && x <= a[2] && z >= a[1] && z <= a[3]; }); }
  function collide(px, pz) {
    if (!inArea(P.x, P.z)) {                                                       // slide along whichever axis still fits
      if (px !== undefined && inArea(P.x, pz)) P.z = pz; else if (px !== undefined && inArea(px, P.z)) P.x = px;
      else if (px !== undefined) { P.x = px; P.z = pz; }
      else { var W = room.size.W - RAD - 0.03, D = room.size.D - RAD - 0.03; P.x = clamp(P.x, -W, W); P.z = clamp(P.z, -D, D); }
    }
    room.solids.forEach(function (b) {
      var x0 = b[0] - RAD, z0 = b[1] - RAD, x1 = b[2] + RAD, z1 = b[3] + RAD;
      if (P.x <= x0 || P.x >= x1 || P.z <= z0 || P.z >= z1) return;
      var a = P.x - x0, c = x1 - P.x, d = P.z - z0, f = z1 - P.z, m = Math.min(a, c, d, f);
      if (m === a) P.x = x0; else if (m === c) P.x = x1; else if (m === d) P.z = z0; else P.z = z1;
    });
    XS.forEach(function (x) {                                                     // furniture you placed stands in the way too
      if (x.place !== 'floor' || !x.hit) return; _xb.setFromObject(x.hit); if (_xb.max.y - _xb.min.y < 0.15) return;   // a rug is walked on
      var x0 = _xb.min.x - RAD, z0 = _xb.min.z - RAD, x1 = _xb.max.x + RAD, z1 = _xb.max.z + RAD;
      if (P.x <= x0 || P.x >= x1 || P.z <= z0 || P.z >= z1) return;
      var a = P.x - x0, c = x1 - P.x, d = P.z - z0, f = z1 - P.z, m = Math.min(a, c, d, f);
      if (m === a) P.x = x0; else if (m === c) P.x = x1; else if (m === d) P.z = z0; else P.z = z1;
    });
  }
  var _xb = new THREE.Box3();
  /* an outside model's own furniture (env-glb.js): the room is furnished once with it where it stood; every load rebuilds
     the placed pieces with the real models */
  window.addEventListener('spatialhome:furnish', function (e) {
    var d = e.detail || {}; if (!room || room.envId !== d.env) return;
    var L = layout();
    if (!L.furnished) { L.extras = (L.extras || []).concat((d.items || []).filter(function (it) { return !(L.extras || []).some(function (x) { return x.uid === it.uid; }); })); L.furnished = 1; saveLayout(room.envId, L); }
    if (room.upgrade && (L.up | 0) < room.upgrade.v) { try { room.upgrade.fn(L); } catch (er) {} L.up = room.upgrade.v; saveLayout(room.envId, L); }   // the room's own refurnishing, once
    placeAll();
  });
  function move(dt) {
    if (mode !== 'explore' || busy || EXT) return;
    if (T < AV.standUntil) return;                                                  // getting up from the chair
    if (AV.sitting) {
      var want = keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.ArrowUp || keys.ArrowDown || joy.x || joy.y || walkTo;
      if (want) { AV.sitting = false; AV.standUntil = T + 0.6; sitBtnShow(); }
      return;
    }
    var f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
    var turn = (keys.ArrowLeft || keys.KeyQ ? 1 : 0) - (keys.ArrowRight || keys.KeyE ? 1 : 0);
    if (turn) { P.yaw += turn * 1.9 * dt; dirty = true; }
    var px = P.x, pz = P.z, sp = 2.1 * dt;
    if (f || r) {
      walkTo = null; var l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; }
      P.x += (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) * sp; P.z += (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) * sp;
    } else if (walkTo) {
      var dx = walkTo.x - P.x, dz = walkTo.z - P.z, d = Math.hypot(dx, dz);
      if (walkTo.face && d > 0.2) { P.yaw += angTo(Math.atan2(-dx, -dz), P.yaw) * Math.min(1, dt * 3.5); }   // the figure turns to where it goes
      if (d < (walkTo.path && walkTo.path.length ? 0.14 : 0.06)) { if (walkTo.path && walkTo.path.length) { var nx2 = walkTo.path.shift(); walkTo.x = nx2.x; walkTo.z = nx2.z; walkTo.stuck = 0; } else walkTo = null; }
      else { var st = Math.min(d, sp * (walkTo.slow ? 0.55 : 1)); P.x += dx / d * st; P.z += dz / d * st; }
    } else return;
    collide(px, pz);
    if (walkTo && Math.hypot(P.x - px, P.z - pz) < sp * 0.2 && ++walkTo.stuck > 6) walkTo = null;
    dirty = true;
  }

  /* ------------------------------------------------------------ top bar, settings */
  $('modeSeg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode); });
  $('viewBtn').addEventListener('click', function () { setView(S.view === '1p' ? '3p' : '1p'); sitBtnShow(); });
  $('sitBtn').addEventListener('click', sitToggle);
  var setEl = $('settings');
  function renderSync() { var t = $('syncText'), M = window.MinestHomeStore; if (t) t.textContent = M ? '摆放与默认物件 · ' + M.status().text : '摆放只存在本机'; }
  function renderSettings() {
    renderSync();
    $('optDefault').value = S.def; $('optDesk').value = S.deskStyle || 'classic'; $('optTime').value = S.tod || 'auto'; $('optMedal').value = S.medal === 'wall' ? 'wall' : 'box'; $('optMotion').checked = !!S.motion; if ($('optPreload')) $('optPreload').checked = !!S.preload; if ($('optBoot')) $('optBoot').checked = typeof S.boot === 'boolean' ? S.boot : window.__SPATIAL_HOME_BOOT_DEFAULT__ !== false;
    var st = B.state(), dot = $('hostDot');
    dot.className = st === 'ready' ? 'ok' : (st === 'loading' ? 'wait' : '');
    $('hostText').textContent = EMBED ? '就在这个 Minest 里 · ' + (location.pathname.split('/').pop() || 'index.html') : (st === 'ready' ? '已连接 ' : st === 'loading' ? '载入中 ' : '尚未载入 ') + B.appUrl().replace(location.origin, '');
    $('featList').innerHTML = objects.filter(function (o) { return !o.local; }).map(function (o) {
      var F = B.FEATURES[o.feature], av = B.available(o.feature), unknown = B.needsHost(o.feature) && st !== 'ready' && !av.length;
      return '<li class="' + (!av.length && !unknown ? 'no' : '') + '"><b>' + o.icon + ' ' + o.name + '</b><span>' + (av.length ? av.map(function (t) { return esc(t.label); }).join(' · ') : (unknown ? '载入后可知' : '未接上：' + esc(F.title))) + '</span></li>';
    }).join('');
  }
  function markAvailability() {
    if (B.state() !== 'ready') return;
    objects.forEach(function (o) { if (o.local) return; var off = !B.available(o.feature).length; o.lab.classList.toggle('off', off); o.chip.classList.toggle('off', off); });
    if (!setEl.hidden) renderSettings();
  }
  window.addEventListener('spatialhome:host', markAvailability);
  /* ------------------------------------------------------------ environments: the things stay theirs, only the place changes */
  /* ------------------------------------------------------------ Phase 3: the backpack and free placement
     A layout per environment: S.layouts[env] = { <thing id>: { p, ry, stashed }, extras: [ { uid, kind, p, ry, ref, title } ] }.
     Nothing is copied: a My World thing on display keeps only its ids (board / card / thing) and its title for the label.
     Every thing's close-up camera is stored relative to the thing, so it follows wherever the thing goes. */
  var PLACE = { scenicWindow: 'floor', board: 'wall', aquarium: 'floor', backpack: 'floor', gramophone: 'floor', projector16: 'floor', tsqPortal: 'floor', holoDesk: 'floor' }, REF = window.SpatialRoom.parts.anchors(0.95);
  function placeType(o) { return o.style === 'wall' ? 'wall' : (PLACE[o.id] || 'surface'); }
  function m4of(p, ry) { return new THREE.Matrix4().makeRotationY(ry).setPosition(p[0], p[1], p[2]); }
  function localize(o) {
    if (o.focusL !== undefined) return;
    var a = REF[o.anchor]; if (!a) { o.focusL = null; return; }
    var inv = m4of(a.p, a.ry).invert();
    function L(f) { return f ? { pos: new THREE.Vector3().fromArray(f.pos).applyMatrix4(inv).toArray(), look: new THREE.Vector3().fromArray(f.look).applyMatrix4(inv).toArray() } : null; }
    o.focusL = L(o.focus); o.focus2L = L(o.focus2);
  }
  function settle(o) {
    o.group.updateMatrixWorld(true);
    o.labelAt = new THREE.Vector3(o.label[0], o.label[1], o.label[2]).applyMatrix4(o.group.matrixWorld);
    o.centre = new THREE.Box3().setFromObject(o.hit).getCenter(new THREE.Vector3());
    var M = m4of([o.group.position.x, o.group.position.y, o.group.position.z], o.group.rotation.y);
    function Wf(f) { return { pos: new THREE.Vector3().fromArray(f.pos).applyMatrix4(M).toArray(), look: new THREE.Vector3().fromArray(f.look).applyMatrix4(M).toArray() }; }
    if (o.focusL) o.focus = Wf(o.focusL); if (o.focus2L) o.focus2 = Wf(o.focus2L);
  }
  /* layouts per environment: MinestKnowledge 'bp:home:<env>' (synced with the account, like the rest of My World); S.layouts is the local copy */
  var LCACHE = {}, LJSON = {}, DEFS = window.SpatialHomeDefaults;
  /* the room's defaults, when you set them (home-defaults.js): newer than the layout → the room is set out by them */
  function defCtx() { return { known: knownKind, spot: spotFor, upV: room.upgrade ? room.upgrade.v : 0, movable: !!room.movable }; }
  function layoutOf(env) {
    var v = layoutOf0(env);
    if (DEFS && room && room.envId === env) { var n = DEFS.apply(env, v, defCtx()); if (n) { LCACHE[env] = n; saveLayout(env, n); return n; } }
    return v;
  }
  function layoutOf0(env) {
    if (LCACHE[env]) return LCACHE[env];
    var BPs = window.MinestBackpack && window.MinestBackpack.store, v = BPs ? BPs.get('bp:home:' + env) : null;
    if (v && typeof v === 'object') LJSON[env] = JSON.stringify(v);
    if (!v || typeof v !== 'object') { if (!S.layouts || typeof S.layouts !== 'object') S.layouts = {}; v = S.layouts[env] || {}; }
    if (room && room.envId === env && room.defaultLayout && !v.showroom) {              // a showroom room is furnished once (later changes are yours)
      var d0 = room.defaultLayout(); v = JSON.parse(JSON.stringify(v)); v.extras = (v.extras || []).concat((d0.extras || []).filter(function (e) { return !(v.extras || []).some(function (x) { return x.uid === e.uid; }); }));
      v.showroom = 1; LCACHE[env] = v; saveLayout(env, v);
    }
    if (room && room.envId === env && room.upgrade && !room.movable && (v.up | 0) < room.upgrade.v) {   // the room's refurnishing, once (a room with its own model furniture does it when that has loaded)
      v = LCACHE[env] === v ? v : JSON.parse(JSON.stringify(v)); try { room.upgrade.fn(v); } catch (er) {} v.up = room.upgrade.v; LCACHE[env] = v; saveLayout(env, v); return v;
    }
    if (LCACHE[env] === v) return v;
    return (LCACHE[env] = JSON.parse(JSON.stringify(v)));
  }
  /* a layout goes to the synced store only when it changed: every save() passes here, and a fresh time on an unchanged
     layout would make a device that only looked round the room win over the moves made on another one */
  function saveLayout(env, v) {
    LCACHE[env] = v; if (!S.layouts || typeof S.layouts !== 'object') S.layouts = {}; S.layouts[env] = v;
    var BPs = window.MinestBackpack && window.MinestBackpack.store, js = JSON.stringify(v);
    if (BPs && LJSON[env] !== js) { LJSON[env] = js; BPs.set('bp:home:' + env, v); }
  }
  function knownKind(k) { return !!(window.SpatialFurniture && typeof window.SpatialFurniture[k] === 'function') || /^(pedestal|wallshelf|vitrine)$/.test(k); }
  function spotFor() { var s = room.start.pos; return [+(s[0] - Math.sin(room.start.yaw) * 1.4).toFixed(2), 0, +(s[2] - Math.cos(room.start.yaw) * 1.4).toFixed(2)]; }
  /* another device moved things, or changed the defaults (the store merged it in): the room shown follows */
  var DEFT = {};
  /* undo of a removal: the room's layout and its defaults as they were just before */
  function snapRoom() { var env = room.envId; return { env: env, L: JSON.stringify(layout()), d: DEFS ? JSON.stringify(DEFS.get(env)) : 'null' }; }
  function undoTo(sn) {
    if (!room || room.envId !== sn.env) { toast('已经换了房间，撤销不了'); return; }
    if (edit) endEdit('cancel');
    var L = JSON.parse(sn.L);
    if (DEFS && sn.d !== JSON.stringify(DEFS.get(sn.env))) {
      var d = JSON.parse(sn.d), nd = DEFS.put(sn.env, d ? { fn: d.fn, extras: d.extras } : null);
      L.defAt = nd ? nd.at : (L.defAt || 0); if (room.upgrade && nd) L.defUp = room.upgrade.v; DEFT[sn.env] = nd ? nd.at : 0;
    }
    delete LCACHE[sn.env]; saveLayout(sn.env, L); placeAll(); refreshHotbar(); if (DEFS) DEFS.edited(); toast('已撤销');
  }
  var remoteT = 0;
  function remoteCheck() {
    clearTimeout(remoteT);
    if (!room) return;
    if (edit || busy) { remoteT = setTimeout(remoteCheck, 800); return; }        // after the move or the transition
    var env = room.envId, BPs = window.MinestBackpack && window.MinestBackpack.store, v = BPs ? BPs.get('bp:home:' + env) : null, js = v && typeof v === 'object' ? JSON.stringify(v) : null;
    var dt = DEFS ? DEFS.time(env) : 0, d0 = DEFT[env]; DEFT[env] = dt;
    if ((js && LJSON[env] && js !== LJSON[env]) || (d0 !== undefined && dt !== d0)) { delete LCACHE[env]; placeAll(); refreshHotbar(); if (DEFS) DEFS.edited(); }
    if (!setEl.hidden) renderSync();
  }
  if (window.MinestHomeStore) window.MinestHomeStore.onChange(remoteCheck);
  function layout() { return layoutOf(room.envId); }
  function rebuildHits() { hits.length = 0; objects.forEach(function (o) { if (!o.stashed) hits.push(o.hit); }); }
  function placeAll() {
    var L = layout();
    objects.forEach(function (o) {
      localize(o);
      var l = L[o.id], a = room.anchors[o.anchor] || REF[o.anchor] || room.anchors['desk.left'];
      var p = l && l.p ? l.p : a.p, ry = l && isFinite(l.ry) ? l.ry : a.ry;
      if (o.fit) o.fit(a);                                                       // a thing sized by its room (the Scenic Window)
      o.group.position.set(p[0], p[1], p[2]); o.group.rotation.y = ry; o.stashed = l ? !!l.stashed : !!o.startStashed; o.group.visible = !o.stashed;   // some things start in the backpack
      o.chip.classList.toggle('stashed', o.stashed); settle(o);
    });
    rebuildHits(); buildExtras(); refreshHotbar(); dress();
  }
  /* a room can dress the things in its own style (env-glb.js: the Victorian Study's screen for the board, a cabinet for
     the aquarium); the things themselves are unchanged, the dress comes off when the room changes */
  var DRESSED = [], HIDDEN = [], DTICK = [], NOSHOW = new THREE.MeshBasicMaterial({ visible: false });
  function dress() {
    objects.forEach(function (o) { if (o.baseScale0 !== undefined) { o.baseScale = o.baseScale0; delete o.baseScale0; } if (o.undress) { try { o.undress(); } catch (e) {} o.undress = null; } });   // a room's dress may size a thing or change its tap: back to its own (first: it may have moved the thing's own parts into its dress)
    DRESSED.forEach(function (d) { if (d.parent) d.parent.remove(d); try { window.SpatialRoom.disposeTree(d); } catch (e) {} }); DRESSED = [];
    HIDDEN.forEach(function (h) { if (h.l) h.l.intensity = h.i; else h.m.material = h.mat; }); HIDDEN = []; DTICK = [];
    var real = room.realistic && window.SpatialRealistic;
    if (!room.dress && !real) return;
    objects.forEach(function (o) {
      var alone = false;                                                           // a room's own dress can stand alone (no realistic one over it)
      [room.dress && room.dress[o.id], real ? function (ob) { return window.SpatialRealistic.dress(ob); } : null].forEach(function (f, k) {
        if (!f || (k && alone)) return;
        try { var r = f(o); if (!r || !r.group) return; if (!k && r.alone) alone = true; if (window.SpatialMerge && (!r.tick || r.keep)) try { window.SpatialMerge(r.group, r.keep); } catch (er) {} r.group.name = 'dress-' + o.id + (k ? '-real' : ''); o.group.add(r.group); DRESSED.push(r.group); if (r.tick) DTICK.push(r.tick);
          if (r.hideAll) {                                                     // the room's dress replaces the thing's look entirely: its meshes and its lights go (the switch stays)
            var hl = []; o.group.traverse(function (m) {
              for (var p = m.parent; p && p !== o.group; p = p.parent) if (/^(dress-|switch-)/.test(p.name || '')) return;
              if (/^(dress-|switch-)/.test(m.name || '')) return;
              if (m.isLight) { HIDDEN.push({ l: m, i: m.intensity }); hl.push(m); m.intensity = 0; }
              else if (m.isMesh && m.material && m.material !== NOSHOW && m !== o.hit) { HIDDEN.push({ m: m, mat: m.material }); m.material = NOSHOW; }
            });
            DTICK.push(function () { hl.forEach(function (l) { l.intensity = 0; }); });   // a thing that brightens its light on use stays dark here
          }
          if (r.hideVox) o.group.traverse(function (m) {                      // the solid voxel blocks go (glow, holo, the live pictures stay)
            if (!m.isMesh || !m.material || m.material === NOSHOW || !m.material.vertexColors || m.material.type !== 'MeshLambertMaterial') return;
            for (var p = m.parent; p && p !== o.group; p = p.parent) if (/^dress-/.test(p.name || '')) return;
            HIDDEN.push({ m: m, mat: m.material }); m.material = NOSHOW; });
        } catch (e) { if (window.console) console.warn('Spatial Home: dressing ' + o.id, e); }
      });
    });
    precompile();
  }

  /* ---- display furniture, works, machines and collection things set out in the room (instances: layout().extras)
     The models and the operating views come from the Magical Backpack (backpack.js), which takes them from Minest's own
     modules; a layout keeps only ids and where things stand. */
  var XS = [], BP = window.MinestBackpack;
  var NAMES = { pedestal: '展示台', wallshelf: '墙面置物架', vitrine: '玻璃展柜', thing: '我的物品', neon: '作品', machine: '陈列装置' };
  function buildExtras() {
    XS.forEach(function (x) { scene.remove(x.group); }); XS = [];
    var Lb = layout(), OW = BP && BP.owned, n0 = (Lb.extras || []).length;
    if (OW) Lb.extras = (Lb.extras || []).filter(function (e) { if (!e.ref) return true; var o = OW.get(e.ref); return !o || (o.w === 'home' && o.env === room.envId && o.uid === e.uid); });
    if (Lb.extras && Lb.extras.length !== n0) saveLayout(room.envId, Lb);
    (Lb.extras || []).forEach(function (e) {
      var m = BP.model(THREE, e), hb = m.hb; if (window.SpatialMerge && !m.press && !m.machine && !m.piano && (!m.tick || m.keep)) try { window.SpatialMerge(m.group, m.keep); } catch (er) {}   // static batching: one draw per material
      var hit = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.05, hb[0]), Math.max(0.05, hb[1]), Math.max(0.05, hb[2])), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(0, m.hbY != null ? m.hbY : hb[1] / 2, m.hbZ || 0); m.group.add(hit);
      m.group.position.fromArray(e.p); m.group.rotation.y = e.ry || 0; scene.add(m.group);
      if (room.envId === 'victorian' && e.kind === 'vic-armour') m.press = function () { var st = window.MinestStudySecret = window.MinestStudySecret || { open: false, progress: 0 }; st.reduced = !!S.motion; st.open = !st.open; return st.open ? '咔哒——书架正在转开。' : '机关书架正在合拢。'; };
      var x = { e: e, group: m.group, hit: hit, place: m.place, tick: m.tick, machine: m.machine, press: m.press }; hit.userData.extra = x; XS.push(x);
      if (m.piano) x.press = function () { pianoOpen(x, m.piano); return '🎹 魔法钢琴 · 弹起来吧'; };   // the study's grand: sit down and play
    });
    precompile();
  }
  var pcT = 0;
  function precompile() { clearTimeout(pcT); pcT = setTimeout(function () { try { renderer.compile(scene, camera); } catch (e) {} }, 350); }
  /* ------------------------------------------------------------ the magic piano (2026-11-20, the user): sit at the
     study's grand and play it — the computer keyboard (two octaves: Z…/ and Q…P, [ ] for the octave), a tap on the
     3D keys, or the keys on the screen (several fingers, slides); each note sounds and the key throws up light */
  var PNO = null;
  var PKEY = { z: 0, s: 1, x: 2, d: 3, c: 4, v: 5, g: 6, b: 7, h: 8, n: 9, j: 10, m: 11, ',': 12, l: 13, '.': 14, ';': 15, '/': 16,
    q: 12, '2': 13, w: 14, '3': 15, e: 16, r: 17, '5': 18, t: 19, '6': 20, y: 21, '7': 22, u: 23, i: 24, '9': 25, o: 26, '0': 27, p: 28 };
  function pianoOpen(x, P) {
    if (PNO || busy) return;
    x.group.updateMatrixWorld(true);
    var eye = P.body.localToWorld(new THREE.Vector3(0, 1.36, 0.17 + 0.98)), look = P.body.localToWorld(new THREE.Vector3(0, 0.72, 0.1));
    PNO = { P: P, x: x, base: 48, held: {}, ptr: {}, pc: camera.position.clone(), pq: camera.quaternion.clone() };
    busy = true; walkTo = null; setHot(null); body.classList.add('busy');
    flyLook([eye.x, eye.y, eye.z], [look.x, look.y, look.z], 0.9).then(function () { if (PNO) pianoHud(true); });
  }
  function pianoClose() {
    if (!PNO) return; var st = PNO; PNO = null;
    Object.keys(st.held).forEach(function (k) { st.P.noteOff(st.held[k]); }); Object.keys(st.ptr).forEach(function (k) { st.P.noteOff(st.ptr[k]); });
    pianoHud(false);
    fly(st.pc, st.pq, 0.8).then(function () { camAuto = true; busy = false; body.classList.remove('busy'); });
  }
  var pHud = null, pHit = null;
  function pianoHud(on) {
    if (!on) { if (pHud) pHud.remove(); if (pHit) pHit.remove(); pHud = pHit = null; return; }
    pHit = document.createElement('div'); pHit.id = 'sh-pianohit'; body.appendChild(pHit);
    pHud = document.createElement('div'); pHud.id = 'sh-piano';
    var touch = body.classList.contains('touch');
    pHud.innerHTML = '<div class="pk" data-keys' + (touch ? '' : ' hidden') + '></div>' +
      '<div class="pb"><b>🎹 魔法钢琴</b><span class="ph">' + (touch ? '点下面的琴键，或直接点钢琴的键' : '电脑键盘弹：Z S X D C … / 与 Q 2 W 3 E … P · [ ] 换八度 · 也可以直接点琴键') + '</span>' +
      '<button type="button" data-oct="-1" aria-label="低八度">−</button><i data-octn></i><button type="button" data-oct="1" aria-label="高八度">＋</button>' +
      '<button type="button" data-kb aria-label="屏幕琴键">⌨︎</button><button type="button" data-x aria-label="离开钢琴">离开</button></div>';
    body.appendChild(pHud);
    function octLabel() { pHud.querySelector('[data-octn]').textContent = 'C' + (Math.floor(PNO.base / 12) - 1) + '–C' + (Math.floor(PNO.base / 12) + 1); }
    function keysPaint() {
      var k = pHud.querySelector('[data-keys]'), h = '';
      for (var n = 0; n < 25; n++) { var m = PNO.base + n, bl = [1, 3, 6, 8, 10].indexOf(m % 12) >= 0; if (!bl) h += '<i class="w" data-m="' + m + '">' + (m % 12 === 0 ? '<s>C' + (Math.floor(m / 12) - 1) + '</s>' : '') + '</i>'; }
      k.innerHTML = h; var ws = k.querySelectorAll('.w'), W = 100 / ws.length;
      for (var n2 = 0, wi = 0; n2 < 25; n2++) { var m2 = PNO.base + n2; if ([1, 3, 6, 8, 10].indexOf(m2 % 12) >= 0) { var b = document.createElement('i'); b.className = 'b'; b.dataset.m = m2; b.style.left = (wi * W - W * 0.3) + '%'; b.style.width = (W * 0.6) + '%'; k.appendChild(b); } else wi++; }
      octLabel();
    }
    keysPaint();
    pHud.querySelector('[data-x]').onclick = pianoClose;
    pHud.querySelector('[data-kb]').onclick = function () { var k = pHud.querySelector('[data-keys]'); k.hidden = !k.hidden; };
    [].forEach.call(pHud.querySelectorAll('[data-oct]'), function (b) { b.onclick = function () { PNO.base = clamp(PNO.base + 12 * b.dataset.oct, 21, 96); keysPaint(); }; });
    /* the screen's keys: every finger its own note, a slide plays the keys it crosses */
    var K = pHud.querySelector('[data-keys]');
    function keyAt(e) { var el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest && el.closest('[data-keys] [data-m]'); }
    function lit(m, on) { var el = K.querySelector('[data-m="' + m + '"]'); if (el) el.classList.toggle('on', on); }
    K.addEventListener('pointerdown', function (e) { e.preventDefault(); var el = keyAt(e); if (!el) return; try { K.setPointerCapture(e.pointerId); } catch (er) {} var m = +el.dataset.m; PNO.ptr['s' + e.pointerId] = m; PNO.P.noteOn(m); lit(m, true); });
    K.addEventListener('pointermove', function (e) { var id = 's' + e.pointerId; if (!(id in PNO.ptr)) return; var el = keyAt(e), m = el ? +el.dataset.m : null; if (m === PNO.ptr[id]) return; PNO.P.noteOff(PNO.ptr[id]); lit(PNO.ptr[id], false); if (m != null) { PNO.P.noteOn(m, 0.7); lit(m, true); PNO.ptr[id] = m; } else delete PNO.ptr[id]; });
    function kUp(e) { var id = 's' + e.pointerId; if (!(id in PNO.ptr)) return; PNO.P.noteOff(PNO.ptr[id]); lit(PNO.ptr[id], false); delete PNO.ptr[id]; }
    K.addEventListener('pointerup', kUp); K.addEventListener('pointercancel', kUp);
    /* the 3D keys: a ray from the finger onto the piano */
    var keyMeshes = PNO.P.keys.map(function (q) { return q.mesh; }), pr = new THREE.Raycaster(), pn = new THREE.Vector2();
    function key3d(e) { var r = canvas.getBoundingClientRect(); pn.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); pr.setFromCamera(pn, camera); var h = pr.intersectObjects(keyMeshes, false); return h.length ? h[0].object.userData.pianoKey : null; }
    pHit.addEventListener('pointerdown', function (e) { e.preventDefault(); var m = key3d(e); if (m == null) return; try { pHit.setPointerCapture(e.pointerId); } catch (er) {} PNO.ptr['d' + e.pointerId] = m; PNO.P.noteOn(m); });
    pHit.addEventListener('pointermove', function (e) { var id = 'd' + e.pointerId; if (!(id in PNO.ptr)) return; var m = key3d(e); if (m === PNO.ptr[id]) return; PNO.P.noteOff(PNO.ptr[id]); if (m != null) { PNO.P.noteOn(m, 0.7); PNO.ptr[id] = m; } else delete PNO.ptr[id]; });
    function dUp(e) { var id = 'd' + e.pointerId; if (!(id in PNO.ptr)) return; PNO.P.noteOff(PNO.ptr[id]); delete PNO.ptr[id]; }
    pHit.addEventListener('pointerup', dUp); pHit.addEventListener('pointercancel', dUp);
  }
  /* the computer keyboard while at the piano: notes, [ ], Esc — and nothing reaches the room (no walking off) */
  window.addEventListener('keydown', function (e) {
    if (!PNO || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.key === 'Escape') return pianoClose();
    if (e.key === '[' || e.key === ']') { PNO.base = clamp(PNO.base + (e.key === ']' ? 12 : -12), 21, 96); if (pHud) { var o = pHud.querySelector('[data-octn]'); pianoHud(false); pianoHud(true); } return; }
    var k = String(e.key).toLowerCase(); if (!(k in PKEY) || e.repeat || PNO.held[k] != null) return;
    var m = PNO.base + PKEY[k]; PNO.held[k] = m; PNO.P.noteOn(m);
  }, true);
  window.addEventListener('keyup', function (e) {
    if (!PNO) return; var k = String(e.key).toLowerCase(); if (PNO.held[k] == null) return;
    e.stopImmediatePropagation(); PNO.P.noteOff(PNO.held[k]); delete PNO.held[k];
  }, true);

  window.addEventListener('spatial:secret-enter', function () {
    if (room.envId !== 'victorian' || body.hidden) return;
    var st = window.MinestStudySecret; if (!st || !st.open || st.progress < 0.999) return;
    if (!window.SpatialTSQ) { toast('时代广场暂时无法打开'); return; }
    paused=true; body.hidden=true;
    window.SpatialTSQ.open(function (r) {
      paused=false; body.hidden=false; resize();
      if (r) { var target=B.FEATURES[r.feature||'kanban'].targets[0]; mainDockReturn=true; paused=true;
        if (B.show(target)) { try { if (r.after) r.after(B.hostWindow()); } catch (e) {} }
        else { mainDockReturn=false; paused=false; }
      }
    });
  });
  /* what is nearest along the ray wins: a piano in front of the window is the piano, not the window */
  function nearestAt(e) {
    var o = pick(e), od = o ? (ray.intersectObject(o.hit, false)[0] || {}).distance : Infinity;
    var x = pickExtra(e), xd = x ? (ray.intersectObject(x.hit, false)[0] || {}).distance : Infinity;
    if (x && (!o || xd < od)) return { x: x }; return { o: o };
  }
  function pickExtra(e) {
    if (!XS.length) return null;
    ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(XS.map(function (x) { return x.hit; }), false); return h.length ? h[0].object.userData.extra : null;
  }

  /* ---- Quick Place: a ghost follows the finger over the surfaces it may stand on, snaps, shows green / red, then it is placed */
  var edit = null, srf = new THREE.Raycaster(), nrm = new THREE.Vector3(), editBar = $('edit'), GHOST_OK = new THREE.Color(0x2fbf71), GHOST_NO = new THREE.Color(0xe0483e);
  function ghost(E, on) {
    if (on) {
      E.mats = [];
      var see = function (mt) { var c = mt.clone(); c.transparent = true; c.opacity = Math.min(c.opacity == null ? 1 : c.opacity, 0.62); c.depthWrite = false; return c; };
      E.g.traverse(function (m) { if (!m.isMesh || !m.material) return; var mt = m.material; if (!Array.isArray(mt) && mt.visible === false) return; E.mats.push([m, mt]); m.material = Array.isArray(mt) ? mt.map(see) : see(mt); });
      var box = new THREE.Box3().setFromObject(E.g), sz = box.getSize(new THREE.Vector3());
      E.ring = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.2, sz.x + 0.08), Math.max(0.2, sz.z + 0.08)), new THREE.MeshBasicMaterial({ color: GHOST_OK, transparent: true, opacity: 0.35, depthWrite: false }));
      E.ring.rotation.x = -Math.PI / 2; E.ring.position.y = 0.004; E.g.add(E.ring);
    } else {
      (E.mats || []).forEach(function (q) { [].concat(q[0].material).forEach(function (mt) { mt.dispose(); }); q[0].material = q[1]; }); E.mats = [];
      if (E.ring) { E.g.remove(E.ring); E.ring.geometry.dispose(); E.ring.material.dispose(); E.ring = null; }
    }
  }
  function setValid(ok, why) {
    if (!edit) return; edit.valid = ok;
    if (edit.ring) { edit.ring.material.color.copy(ok ? GHOST_OK : GHOST_NO); edit.ring.visible = edit.type !== 'wall'; }
    (edit.mats || []).forEach(function (q) { [].concat(q[0].material).forEach(function (mt) { if (mt.emissive) { mt.emissive.copy(ok ? GHOST_OK : GHOST_NO); mt.emissiveIntensity = 0.25; } }); });
    $('editHint').textContent = ok ? '吸附：' + (edit.snap || '…') + ' · 点箭头 / 方向键微调 · Enter 放好' : (why || '这里放不下');
    editBar.querySelector('[data-e="ok"]').disabled = !ok;
  }
  /* ---- move arrows round the thing being placed (long press, or 🎒 → place): tap one to nudge 5 cm, hold to keep going.
     Floor and surface things move along the room's axes and stay on whatever surface is under them; wall things move
     along the wall and up / down. */
  var arrows = null, arrowHits = [], nudgeT = 0, nudgeD = 0, _ab = new THREE.Box3(), _ac = new THREE.Vector3(), _as = new THREE.Vector3(), downRay = new THREE.Raycaster();
  function arrowGeo() {
    var s = new THREE.Shape(); s.moveTo(0, -0.035); s.lineTo(0.14, -0.035); s.lineTo(0.14, -0.08); s.lineTo(0.26, 0); s.lineTo(0.14, 0.08); s.lineTo(0.14, 0.035); s.lineTo(0, 0.035); s.closePath();
    return new THREE.ShapeGeometry(s);
  }
  function makeArrows() {
    killArrows(); arrows = new THREE.Group(); arrows.name = 'move-arrows'; arrowHits = []; var geo = arrowGeo();
    for (var i = 0; i < 4; i++) {
      var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i < 2 ? 0x2f6fd6 : 0x2fbf71, transparent: true, opacity: 0.92, depthTest: false, side: THREE.DoubleSide }));
      m.renderOrder = 20; m.userData.d = new THREE.Vector3(); arrows.add(m); arrowHits.push(m);
    }
    scene.add(arrows); placeArrows();
  }
  function killArrows() { if (!arrows) return; scene.remove(arrows); arrows.children.forEach(function (m) { m.material.dispose(); }); arrows.children[0].geometry.dispose(); arrows = null; arrowHits = []; }
  /* the edit bar floats with the thing: just above it on screen (below it when it is near the top), kept inside the view */
  var _bp = new THREE.Vector3();
  function placeBar() {
    var host = editBar.offsetParent || document.body, R = host.getBoundingClientRect(), C = canvas.getBoundingClientRect();
    _bp.set(_ac.x, _ab.max.y, _ac.z).project(camera); var top = _bp.z < 1;
    var x = C.left - R.left + (_bp.x + 1) / 2 * C.width, y = C.top - R.top + (1 - _bp.y) / 2 * C.height, w = editBar.offsetWidth, h = editBar.offsetHeight;
    _bp.set(_ac.x, _ab.min.y, _ac.z).project(camera); var yb = C.top - R.top + (1 - _bp.y) / 2 * C.height;
    var below = !top || y - h - 18 < 8, Y = below ? Math.min(R.height - h - 8, Math.max(yb, y) + 18) : y - h - 18;
    editBar.style.left = Math.max(8, Math.min(R.width - w - 8, x - w / 2)) + 'px'; editBar.style.top = Math.max(8, Y) + 'px';
  }
  function placeArrows() {
    if (!edit || !arrows) return; var hb = edit.x ? edit.x.hit : edit.o.hit; if (!hb) return;
    _ab.setFromObject(hb); _ab.getCenter(_ac); _ab.getSize(_as); placeBar(); var wall = edit.type === 'wall', t = Math.sin(T * 5) * 0.015;
    arrows.children.forEach(function (m, i) {
      var d = m.userData.d;
      if (wall) { var ry = edit.g.rotation.y; if (i < 2) d.set(Math.cos(ry), 0, -Math.sin(ry)).multiplyScalar(i ? -1 : 1); else d.set(0, i === 2 ? 1 : -1, 0); }
      else d.set(i === 0 ? 1 : i === 1 ? -1 : 0, 0, i === 2 ? -1 : i === 3 ? 1 : 0);
      var half = Math.abs(d.x) * _as.x / 2 + Math.abs(d.y) * _as.y / 2 + Math.abs(d.z) * _as.z / 2;
      m.position.copy(_ac).addScaledVector(d, half + 0.12 + t);
      if (wall) { m.position.y = d.y ? m.position.y : _ac.y; m.rotation.set(0, edit.g.rotation.y, 0); m.rotateZ(Math.atan2(d.y, i < 2 ? (i ? -1 : 1) : 0)); m.position.addScaledVector(new THREE.Vector3(Math.sin(edit.g.rotation.y), 0, Math.cos(edit.g.rotation.y)), 0.05); }
      else { m.position.y = _ab.min.y + 0.03; m.rotation.set(-Math.PI / 2, 0, Math.atan2(-d.z, d.x)); }
    });
  }
  function arrowAt(e) {
    if (!arrows) return null; ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    var h = ray.intersectObjects(arrowHits, false); return h.length ? h[0].object.userData.d.clone() : null;
  }
  function nudge(d) {
    if (!edit) return; var g = edit.g, step = 0.05;
    g.position.addScaledVector(d, step);
    if (edit.type === 'wall') g.position.y = clamp(g.position.y, 0.9, 2.3);
    else {                                                                         // stay on whatever is under it now
      downRay.set(new THREE.Vector3(g.position.x, g.position.y + 0.5, g.position.z), new THREE.Vector3(0, -1, 0)); g.visible = false;
      var hs = downRay.intersectObjects([room.group].concat(room.surfaces || [], XS.filter(function (x) { return x !== edit.x; }).map(function (x) { return x.group; })), true); g.visible = true;
      var ok = hs.filter(function (h) { var m = h.object.material; return h.face && !(m && m.visible === false) && !(m && m.transparent && m.opacity < 0.3) && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.7; })[0];
      if (ok && (edit.type !== 'floor' || ok.point.y < 0.06 || snapIs(ok, 'pedestal'))) g.position.y = ok.point.y;
    }
    g.updateMatrixWorld(true); setValid(!overlaps(null) && inside(g.position.x, g.position.z));
  }
  /* ---- the screen stays clean: only ✕ and ≡; ≡ unfolds the rest, which fold away again after a while or when you touch the room */
  var foldT = 0;
  function fold(on) {
    body.classList.toggle('sh-fold', on); var mb = $('menuBtn'); mb.classList.toggle('on', !on); mb.setAttribute('aria-expanded', on ? 'false' : 'true');
    clearTimeout(foldT); if (!on) foldT = setTimeout(function () { if (!$('settings').hidden || (BP && BP.isOpen && BP.isOpen())) return fold(false); fold(true); }, 12000);
  }
  $('readingBtn').addEventListener('click', function (e) { e.stopPropagation(); B.setReading(true); });
  $('menuBtn').addEventListener('click', function (e) { e.stopPropagation(); fold(!body.classList.contains('sh-fold')); });
  ['top', 'dock'].forEach(function (id) { $(id).addEventListener('pointerdown', function (e) { if (e.target.closest('#sh-menuBtn')) return; if (!body.classList.contains('sh-fold')) fold(false); }); });
  fold(true);
  function startEdit(t, isNew) {
    if (busy) return;
    closeCard(); $('settings').hidden = true; if (BP && BP.isOpen()) BP.close();
    var g = t.group; edit = { o: t.lab ? t : null, x: t.lab ? null : t, g: g, p0: g.position.clone(), ry0: g.rotation.y, isNew: !!isNew, wasStashed: !!t.stashed, type: t.lab ? placeType(t) : t.place, valid: true, snap: '' };
    if (edit.o) { edit.o.stashed = false; g.visible = true; }
    $('editName').textContent = t.lab ? t.name : ((t.e.title || NAMES[t.e.kind] || '物品'));
    editBar.querySelector('[data-e="rot"]').style.display = edit.type === 'wall' ? 'none' : '';
    ghost(edit, true); setValid(true); $('editHint').textContent = { wall: '点墙面挂上去', floor: '点地面、展台或室外放下', surface: '点桌面、柜面、货架或展台放上去' }[edit.type] + '，或点周围的箭头微调 · R 旋转 · Enter 放好';
    editBar.hidden = false; editBar.classList.add('float'); body.classList.add('editing'); walkTo = null; refreshHotbar(); AV.carry = true;
    g.updateMatrixWorld(true); if (isNew && overlaps(null)) setValid(false, '先挪到空一点的地方');   // a new thing may appear on top of something
    makeArrows();
  }
  function inside(x, z) { return inRoom(x, z, -0.45) || (room.areas || []).some(function (a) { return x >= a[0] - 0.3 && x <= a[2] + 0.3 && z >= a[1] - 0.3 && z <= a[3] + 0.3; }); }
  /* does the ghost overlap something else (other things, other instances)? the thing it stands on does not count */
  function overlaps(support) {
    var me = new THREE.Box3().setFromObject(edit.x ? edit.x.hit : edit.o.hit).expandByScalar(-0.015), other = new THREE.Box3();
    var list = objects.filter(function (o) { return o !== edit.o && !o.stashed; }).map(function (o) { return o.hit; }).concat(XS.filter(function (x) { return x !== edit.x; }).map(function (x) { return x.hit; }));
    if (me.min.y < 0.3 && (room.solids || []).some(function (r) { return me.max.x > r[0] && me.min.x < r[2] && me.max.z > r[1] && me.min.z < r[3]; })) return true;
    return list.some(function (h) { if (support && (h === support || h.parent === support.parent)) return false; other.setFromObject(h); return other.intersectsBox(me) && other.min.y < me.max.y - 0.02 && me.min.y < other.max.y - 0.02; });
  }
  function snapName(h, y) {
    var x = null; XS.forEach(function (q) { var hit = false; q.group.traverse(function (m) { if (m === h.object) hit = true; }); if (hit) x = q; });
    if (x) return x.e.kind === 'pedestal' ? '展台' : (x.e.kind === 'wallshelf' ? '货架' : '展柜');
    if (edit.type === 'wall') return '墙面';
    if (!inRoom(h.point.x, h.point.z, 0)) return '室外';
    return y < 0.06 ? '地面' : (y > 0.7 && y < 0.85 ? '桌面' : '柜面 / 台面');
  }
  function editMove(e) {
    if (!edit) return;
    ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); srf.setFromCamera(ndc, camera);
    var targets = [room.group].concat(room.surfaces || [], XS.filter(function (x) { return x !== edit.x; }).map(function (x) { return x.group; }));   // + an outside model's surfaces
    var hs = srf.intersectObjects(targets, true);
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i], m = h.object.material; if (!h.face || (m && m.transparent && m.opacity < 0.3) || (m && m.visible === false)) continue;
      nrm.copy(h.face.normal).transformDirection(h.object.matrixWorld);
      var P2 = h.point; if (!inside(P2.x, P2.z)) return setValid(false, '超出可放置的范围');
      if (edit.type === 'wall') {
        if (Math.abs(nrm.y) > 0.3) { setValid(false, '这件要挂在墙上'); return; }
        edit.g.position.set(P2.x + nrm.x * 0.004, clamp(P2.y, 0.9, 2.3), P2.z + nrm.z * 0.004); edit.g.rotation.y = Math.atan2(nrm.x, nrm.z);
      } else {
        if (nrm.y < 0.7) { if (edit.type === 'floor') continue; setValid(false, '前面是墙，没有可以站的面'); return; }
        if (edit.type === 'floor' && P2.y > 0.06 && !snapIs(h, 'pedestal')) continue;
        edit.g.position.set(Math.round(P2.x * 50) / 50, P2.y, Math.round(P2.z * 50) / 50);
      }
      edit.g.updateMatrixWorld(true); edit.snap = snapName(h, P2.y);
      var sup = null; XS.forEach(function (q) { if (q.hit && q.group !== edit.g) { var hit = false; q.group.traverse(function (mm) { if (mm === h.object) hit = true; }); if (hit) sup = q.hit; } });
      if (overlaps(sup)) setValid(false, '和旁边的东西撞在一起了'); else setValid(true);
      return;
    }
  }
  function snapIs(h, kind) { var r = false; XS.forEach(function (q) { if (q.e.kind === kind) q.group.traverse(function (m) { if (m === h.object) r = true; }); }); return r; }
  function endEdit(how) {
    if (!edit) return; if (how === 'ok' && !edit.valid) return; var E0 = edit;
    AV.carry = false; if (how === 'ok') gesture('place', 0.8); else if (how === 'stash') gesture('reach', 0.7);
    var sn = how === 'stash' && !(E0 && E0.isNew) ? snapRoom() : null;   // a removal can be taken back
    var E = edit, L = layout(); edit = null; killArrows(); ghost(E, false); editBar.hidden = true; body.classList.remove('editing');
    var g = E.g, pos = [+g.position.x.toFixed(3), +g.position.y.toFixed(3), +g.position.z.toFixed(3)], ry = +g.rotation.y.toFixed(4);
    if (how === 'cancel') {
      if (E.x && E.isNew) {
        var ue = E.x.e; L.extras = (L.extras || []).filter(function (e) { return e !== ue; });
        if (ue.ref && BP.owned && ue.uid in pendingReg) { var pr = pendingReg[ue.uid]; delete pendingReg[ue.uid]; if (pr) BP.owned.set(ue.ref, pr); else BP.owned.clear(ue.ref); }
        buildExtras(); save(); refreshHotbar(); if (DEFS) DEFS.edited(how); return;
      }
      g.position.copy(E.p0); g.rotation.y = E.ry0; if (E.o) { E.o.stashed = E.wasStashed; g.visible = !E.wasStashed; settle(E.o); } refreshHotbar(); if (DEFS) DEFS.edited(how); return;
    }
    if (E.o) {
      if (how === 'stash') { L[E.o.id] = { p: pos, ry: ry, stashed: true }; E.o.stashed = true; g.visible = false; toast(E.o.name + ' 已收回背包 · 功能仍可从下方入口进入', sn ? function () { undoTo(sn); } : null); }
      else { L[E.o.id] = { p: pos, ry: ry }; E.o.stashed = false; }
      E.o.chip.classList.toggle('stashed', E.o.stashed); settle(E.o); rebuildHits();
    } else {
      if (how === 'stash') { L.extras = (L.extras || []).filter(function (e) { return e !== E.x.e; }); if (E.x.e.ref && BP.owned) BP.owned.clear(E.x.e.ref); toast('已收回背包 · 原来的作品和 List 都没有改动', sn ? function () { undoTo(sn); } : null); }
      else { E.x.e.p = pos; E.x.e.ry = ry; delete pendingReg[E.x.e.uid]; if (E.x.e.ref && BP.owned) BP.owned.set(E.x.e.ref, { w: 'home', env: room.envId, uid: E.x.e.uid }); }
      buildExtras();
    }
    save(); refreshHotbar(); if (DEFS) DEFS.edited(how);
  }
  ['pointerdown', 'pointermove', 'wheel'].forEach(function (t) { editBar.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  editBar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-e]'); if (!b || !edit) return; var a = b.getAttribute('data-e');
    if (a === 'rot' || a === 'rot15') { edit.g.rotation.y += a === 'rot' ? Math.PI / 2 : -Math.PI / 12; edit.g.updateMatrixWorld(true); setValid(!overlaps(null) && inside(edit.g.position.x, edit.g.position.z)); return; }
    endEdit(a === 'ok' ? 'ok' : a);
  });
  window.addEventListener('keydown', function (e) {
    if (!edit || body.hidden) return;
    var k = e.key, step = e.shiftKey ? 0.1 : 0.02, used = true;
    if (k === 'r' || k === 'R') { if (edit.type !== 'wall') { edit.g.rotation.y += Math.PI / 2 * (e.shiftKey ? -1 : 1); edit.g.updateMatrixWorld(true); } }
    else if (k === 'ArrowLeft') edit.g.position.x -= step; else if (k === 'ArrowRight') edit.g.position.x += step;
    else if (k === 'ArrowUp') edit.g.position.z -= step; else if (k === 'ArrowDown') edit.g.position.z += step;
    else if (k === 'Enter') endEdit('ok'); else if (k === 'Escape') endEdit('cancel'); else if (k === 'Delete' || k === 'Backspace') endEdit('stash');
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); if (/^Arrow/.test(k)) { edit.g.updateMatrixWorld(true); setValid(!overlaps(null) && inside(edit.g.position.x, edit.g.position.z)); } }
  }, true);

  /* ---- a placed instance answers a tap */
  function extraCard(x) {
    var e = x.e, isTpl = !/^(neon|thing|dw)$/.test(e.kind), name = e.title || NAMES[e.kind] || '物品';
    var acts = [];
    if (e.kind === 'dw') acts.push({ label: '▶ 走进体验', cls: 'pri', a: 'play' });   /* a Dream Workshop experience: walk into it as its guest */
    if (e.kind === 'machine') acts.push({ label: e.mx && e.mx.list ? '🔍 走近操作' : '装载 List…', cls: 'pri', a: e.mx && e.mx.list ? 'operate' : 'load' });
    if (e.kind === 'machine' && e.mx && e.mx.list) acts.push({ label: '换一个 List…', a: 'load' });
    acts.push({ label: '移动', cls: e.kind === 'machine' || e.kind === 'dw' ? '' : 'pri', a: 'move' }, { label: '🎒 收回背包', a: 'stash' });
    if (isTpl) acts.push({ label: '复制一个', a: 'dup' });
    acts.push({ label: '好', cls: 'ghost', a: 'none' });
    var text = e.kind === 'dw' ? '梦工坊体验 · 走进去当观众' : e.kind === 'machine' ? (e.mx && e.mx.list ? '装着「' + esc(e.mx.title || '') + '」 · 引用 List，不复制内容' : '还是空的展架') : (e.kind === 'thing' ? '来自 My World · ' + esc(e.list || '') : (e.kind === 'neon' ? 'Type Workshop 作品 · 只有一件' : '陈列家具 · 可以放多个'));
    ask(name, text, acts).then(function (i) {
      var a = acts[i] && acts[i].a;
      if (a === 'play' && BP.playDream) BP.playDream(e.ref && e.ref.dw);
      else if (a === 'operate') BP.operate(e, function () { save(); buildExtras(); }, toast);
      else if (a === 'load') { openPack('mc:' + (e.mx && e.mx.type)); }
      else if (a === 'move') startEdit(x);
      else if (a === 'stash') { edit = { x: x, g: x.group, p0: x.group.position.clone(), ry0: x.group.rotation.y, type: x.place, valid: true }; endEdit('stash'); }
      else if (a === 'dup') { var c = JSON.parse(JSON.stringify(e)); delete c.uid; c.p = [e.p[0] + 0.3, e.p[1], e.p[2] + 0.1]; spawn(c, true); }
    });
  }
  /* a new instance appears in front of you (or on the desk), then Quick Place takes over */
  function spawn(e, keepPos) {
    var L = layout(); L.extras = L.extras || []; e.uid = Date.now() % 1e9 + Math.floor(Math.random() * 1000); var a = room.anchors['desk.book'];
    if (!keepPos) {
      e.p = [a.p[0], a.p[1], a.p[2] + 0.35]; e.ry = 0;
      var pl = BP.model(THREE, e).place;                               // where this kind may stand
      if (pl === 'floor') e.p = [P.x - Math.sin(P.yaw) * 1.2, 0, P.z - Math.cos(P.yaw) * 1.2];
      if (pl === 'wall') { var w = room.anchors['wall.left']; e.p = [w.p[0], 1.3, w.p[2] + 1.2]; e.ry = w.ry; }
      if (pl === 'floor' && !inArea(e.p[0], e.p[2])) e.p = [room.start.pos[0], 0, room.start.pos[2] - 1];
    }
    /* a one-of-a-kind thing is registered here at once (else the lazy check would drop it); cancelling gives it back */
    if (e.ref && BP.owned) { pendingReg[e.uid] = BP.owned.get(e.ref); BP.owned.set(e.ref, { w: 'home', env: room.envId, uid: e.uid }); }
    L.extras.push(e); buildExtras(); var x = XS.filter(function (q) { return q.e === e; })[0]; if (x) startEdit(x, true);
  }
  var pendingReg = {};

  /* ---- the Magical Backpack as this room's inventory (host adapter) */
  function envName(id) { var e = window.SpatialRoom.envs().filter(function (q) { return q.id === id; })[0]; return e ? e.name : id; }
  function findOwned(ref) {                                          // where a one-of-a-kind thing stands, in any environment or in My World
    var hit = null, reg = BP && BP.owned ? BP.owned.get(ref) : null;
    if (reg && reg.w === 'oia') return { oia: true, bid: reg.bid };
    window.SpatialRoom.envs().forEach(function (en) {
      var Lx = en.id === room.envId ? layout() : layoutOf(en.id);
      (Lx.extras || []).forEach(function (e) { if (hit) return; if ((ref.work && e.ref && e.ref.work === ref.work) || (ref.sid && e.ref && e.ref.sid === ref.sid) || (ref.dw && e.ref && e.ref.dw === ref.dw)) hit = { env: en.id, e: e }; });
    });
    return hit;
  }
  var host = {
    THREE: THREE, reduced: function () { return !!S.motion; }, toast: toast,
    hotbarVisible: function () { return !body.hidden && !inFeature && !edit && !busy; },
    functionObjects: function () { return objects.filter(function (o) { return o.id !== 'backpack'; }).map(function (o) { return { id: o.id, name: o.name, icon: o.icon, featureId: o.feature, feature: (B.FEATURES[o.feature] || {}).title || o.feature, place: placeType(o), group: o.group }; }); },
    onClose: function (placing) { closeLocal(placing); roomLoop.sync(); },
    status: function (it) {
      if (it.kind === 'function') { var o = objects.filter(function (q) { return q.id === it.ref.fn; })[0]; return o && o.stashed ? { badge: '在背包', cls: 'bag', text: '在背包里（功能仍可从下方入口进入）', placed: false } : { badge: '摆放中', cls: '', text: '摆在 ' + room.name, placed: true }; }
      if (it.kind === 'owned') { var f = findOwned(it.ref); if (f && f.oia) return { badge: '别处', cls: '', text: '摆在 My World 的岛上（放到这里会从那里移过来，不会多出一件）', placed: false }; return f ? { badge: f.env === room.envId ? '摆放中' : '别处', cls: '', text: '摆在 ' + envName(f.env) + (f.env === room.envId ? '' : '（放到这里会从那里移过来，不会多出一件）'), placed: f.env === room.envId } : { badge: '', cls: '', text: '在背包里', placed: false }; }
      var n = (layout().extras || []).filter(function (e) { return it.spec && e.kind === it.spec.kind && (e.kind !== 'machine' || (e.mx && e.mx.type === it.spec.mx.type)); }).length;
      return { badge: n ? '×' + n : '', cls: 'tpl', text: n ? '这里放了 ' + n + ' 个 · 模板，可以再放' : '模板，可以放多个', placed: false };
    },
    place: function (it, move) {
      if (it.kind === 'function') { var o = objects.filter(function (q) { return q.id === it.ref.fn; })[0]; if (!o) return; if (o.stashed) { var a = room.anchors[o.anchor] || room.anchors['desk.left']; o.group.position.fromArray(a.p); o.group.rotation.y = a.ry; } startEdit(o); return; }
      if (it.kind === 'owned') {
        var f = findOwned(it.ref);
        if (f && f.oia) toast('从 My World 移过来 · 放好后那座岛上的就会拿走');
        else if (f && f.env === room.envId) { var x = XS.filter(function (q) { return q.e === f.e; })[0]; if (x) startEdit(x); return; }
        if (f && !f.oia) { var Lo = layoutOf(f.env); Lo.extras = (Lo.extras || []).filter(function (e) { return e.uid !== f.e.uid; }); saveLayout(f.env, Lo); toast('从 ' + envName(f.env) + ' 移过来了'); }
      }
      spawn(JSON.parse(JSON.stringify(it.spec)));
    },
    stash: function (it) {
      if (it.kind === 'function') { var o = objects.filter(function (q) { return q.id === it.ref.fn; })[0]; if (o && !o.stashed) { startEdit(o); endEdit('stash'); } return; }
      var f = findOwned(it.ref || {}); if (!f) return;
      if (f.oia) { BP.owned.clear(it.ref); toast('🎒 收回背包了（那座岛下次打开时会把它拿走）'); return; }
      if (f.env === room.envId) { var x = XS.filter(function (q) { return q.e === f.e; })[0]; if (x) { edit = { x: x, g: x.group, p0: x.group.position.clone(), ry0: x.group.rotation.y, type: x.place, valid: true }; endEdit('stash'); } }
      else { var Lo = layoutOf(f.env); Lo.extras = (Lo.extras || []).filter(function (e) { return e.uid !== f.e.uid; }); saveLayout(f.env, Lo); if (BP.owned) BP.owned.clear(it.ref); toast('已收回背包'); }
    }
  };
  function openPack(selKey) { if (busy || edit || !BP) return; $('settings').hidden = true; if (!B.EMBED && B.state() !== 'ready') B.load().then(function () { if (BP.isOpen()) BP.open(host); }); BP.open(host); if (selKey) { /* jump to that item */ var el = document.querySelector('#mn-bp [data-key="' + selKey + '"]'); if (el) el.click(); } }
  function refreshHotbar() { if (BP) try { BP.hotbar(host); } catch (e) {} }
  $('packBtn').addEventListener('click', function () { if (BP && BP.isOpen()) { BP.close(); return; } var bag = objects.filter(function (o) { return o.local; })[0]; if (bag && !S.motion) activate(bag); else openPack(); });   // the shortcut goes through the backpack in the room

  function setEnv(id, force) {
    if (busy || (id === room.envId && !force)) return;
    extSet(false);
    save(); busy = true; body.classList.add('busy');
    veilFade(1, 0.25).then(function () {
      room.dispose(); window.SpatialRoom.parts.deskStyle(S.deskStyle); room = window.SpatialRoom.build(scene, id);
      camera.far = room.far || 900; camera.updateProjectionMatrix(); if (room.setTime) room.setTime(S.tod); wview();
      placeAll(); extBtnShow();
      freshPose(room.envId);
      var sp = S.poses && S.poses[room.envId];
      if (sp && isFinite(sp.x) && inArea(sp.x, sp.z)) { P.x = sp.x; P.z = sp.z; P.yaw = sp.yaw; P.pitch = sp.pitch || 0; }
      else { P.x = room.start.pos[0]; P.z = room.start.pos[2]; P.yaw = room.start.yaw; P.pitch = room.start.pitch; }
      deskBase = (function () { var p = room.desk.pos, l = room.desk.look, dx = l[0] - p[0], dy = l[1] - p[1], dz = l[2] - p[2]; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) }; })();
      $('brandName').textContent = room.name; canvas.setAttribute('aria-label', room.name); $('credit').textContent = room.credit || ''; body.setAttribute('data-room', room.envId);
      if (window.SpatialMedia) window.SpatialMedia.audio.setEnv(room.envId);
      camAuto = true; autoPose(camera.position, camera.quaternion); S.env = room.envId; save(); cover();
      return veilFade(0, 0.35);
    }).then(function () { busy = false; body.classList.remove('busy'); });
  }
  function pickEnv() {
    if (busy) return;
    var list = window.SpatialRoom.envs(), home = !!(window.MinestSpatialHome && window.MinestSpatialHome.home), off = home ? 1 : 0;   /* 置顶：Home = 回到开屏（Clun 门前） */
    ask('选择环境', '物件、功能入口和收藏都会跟着你；每个环境的视角分别记住。', (home ? [{ label: '🏠 Home · 回到开屏', cls: 'pri' }] : []).concat(list.map(function (e) { return { label: e.name + ' · ' + e.zh + (e.id === room.envId ? '  ✓' : ''), cls: e.id === room.envId && !home ? 'pri' : '' }; })).concat([{ label: '取消', cls: 'ghost' }]))
      .then(function (i) { if (home && i === 0) { window.MinestSpatialHome.home(); return; } if (list[i - off]) setEnv(list[i - off].id); });
  }
  $('envBtn').addEventListener('click', pickEnv);
  /* the view out of the window, per room (views.js): sea, lake, aurora … or the room's own */
  function pickView() {
    if (busy || !window.SpatialViews) return;
    var list = window.SpatialViews.list(), cur = (S.wviews || {})[room.envId] || 'auto';
    ask('窗外风景', '只换窗外看到的景色，房间和摆设不变；每个环境分别记住。', list.map(function (v) { return { label: v.zh + (v.id === cur ? '  ✓' : ''), cls: v.id === cur ? 'pri' : 'ghost' }; }).concat([{ label: '取消', cls: 'ghost' }]))
      .then(function (i) { var v = list[i]; if (!v) return; if (!S.wviews || typeof S.wviews !== 'object') S.wviews = {}; S.wviews[room.envId] = v.id; save(); wview(); toast(v.zh); });
  }
  $('viewsBtn').addEventListener('click', pickView);
  /* 外景 (2026-12-01, the user): a room that is a vehicle — the train, Air Force One — can be seen from outside. Its
     room.exterior gives the model (show) and a camera round it (cam(T, st) → { pos, look }); a drag turns the camera,
     the 🛫 key again goes back in. Rooms without one don't show the key. */
  var EXT = null, extLook = new THREE.Vector3();
  function extSet(on) {
    if (!on === !EXT) return;
    if (on && (!room.exterior || busy)) return;
    EXT = on ? { yaw: 0, pitch: 0 } : null;
    try { if (room.exterior) room.exterior.show(!!on); } catch (e) {}
    camera.far = on ? (room.exterior.far || camera.far) : (room.far || 900); camera.updateProjectionMatrix();
    if (!on) camAuto = true;
    body.classList.toggle('sh-ext', !!on); $('extBtn').classList.toggle('on', !!on);
    if (on) toast('外景 · 拖动转一转，再点 🛫 回到里面');
  }
  function extBtnShow() { var b = $('extBtn'); if (b) b.hidden = !room.exterior; if (!room.exterior && EXT) extSet(false); }
  $('extBtn').addEventListener('click', function () { extSet(!EXT); });
  extBtnShow();
  $('optTime').addEventListener('change', function () { S.tod = this.value; save(); if (room.setTime) room.setTime(S.tod); });
  $('skip').addEventListener('click', function (e) { e.stopPropagation(); skipRunAll(); });
  /* Rings: the medal box on the cabinet or the board on the wall — the same entry, swapped in place */
  function setMedal(style) {
    S.medal = style === 'wall' ? 'wall' : 'box'; save();
    var i = -1; objects.forEach(function (o, j) { if (o.feature === 'rings') i = j; }); if (i < 0 || !window.SpatialEntries) return;
    var old = objects[i], nu = window.SpatialEntries.make({ medal: S.medal }).filter(function (o) { return o.feature === 'rings'; })[0];
    scene.remove(old.group); var a = room.anchors[nu.anchor]; nu.group.position.set(a.p[0], a.p[1], a.p[2]); nu.group.rotation.y = a.ry;
    nu.hit.userData.obj = nu; nu.k = 0; nu.set(0); scene.add(nu.group); nu.group.updateMatrixWorld(true);
    nu.labelAt = new THREE.Vector3(nu.label[0], nu.label[1], nu.label[2]).applyMatrix4(nu.group.matrixWorld); nu.centre = new THREE.Box3().setFromObject(nu.hit).getCenter(new THREE.Vector3());
    nu.lab = old.lab; nu.chip = old.chip; nu.lab.innerHTML = '<i>' + ico(nu) + '</i>' + nu.name; nu.lab.onclick = function () { activate(nu); };
    nu.chip.innerHTML = '<b>' + ico(nu) + '</b><span>' + nu.name + '</span>'; nu.chip.onclick = function () { activate(nu); };
    objects[i] = nu; placeAll();
  }
  var defHost = {
    mount: body, toast: toast,
    rooms: function () { return window.SpatialRoom.envs().map(function (e) { return { id: e.id, name: e.zh || e.name, group: '这个页面的房间' }; }); },
    current: function () { return room.envId; },
    go: function (id) { setEnv(id); },
    known: knownKind,
    fnObjects: function () { return objects.map(function (o) { return { id: o.id, name: o.name, icon: o.icon, startStashed: !!o.startStashed }; }); },
    catalog: function () { return (BP && BP.catalog ? BP.catalog(host) : []).filter(function (c) { return c.cat === 'fixtures' && c.kind === 'template' && c.spec && c.spec.kind !== 'machine'; }).map(function (c) { return { kind: c.spec.kind, name: c.name, icon: c.icon }; }); },
    openClun: function () { if (window.MinestSpatialHome && window.MinestSpatialHome.house) window.MinestSpatialHome.house(); else location.href = (/\/rooms\.html$/.test(location.pathname) ? '' : '') + 'clun-2/?scene=valley&inside=1'; },
    openRooms: function (id) { var u = 'spatial-home/rooms.html?room=' + encodeURIComponent(id); if (window.MinestV2Routes) window.MinestV2Routes.open(u, 'Spatial Home 2.0'); else location.href = (/spatial-home\//.test(location.pathname) ? '' : 'spatial-home/') + 'rooms.html?room=' + encodeURIComponent(id); },
    live: {
      state: function () { return DEFS.capture(layout(), objects); },
      stamp: function (d) { var L = layout(); L.defAt = d ? d.at : 0; if (room.upgrade) { L.defUp = room.upgrade.v; } DEFT[room.envId] = d ? d.at : 0; saveLayout(room.envId, L); },
      setFn: function (id, on) {
        var o = objects.filter(function (q) { return q.id === id; })[0]; if (!o) return; var sn = on ? null : snapRoom(), L = layout();
        if (sn) setTimeout(function () { toast(o.name + ' 已从房间移除', function () { undoTo(sn); }); }, 0);
        if (on) { var a = room.anchors[o.anchor] || REF[o.anchor] || room.anchors['desk.left'], l = L[id]; L[id] = l && l.p ? { p: l.p, ry: l.ry } : { p: a.p.slice(), ry: a.ry }; }
        else L[id] = { p: [o.group.position.x, o.group.position.y, o.group.position.z].map(function (n) { return +n.toFixed(3); }), ry: +o.group.rotation.y.toFixed(4), stashed: true };
        saveLayout(room.envId, L); placeAll(); refreshHotbar();
      },
      removeExtra: function (uid) { var sn = snapRoom(); setTimeout(function () { toast('已移除', function () { undoTo(sn); }); }, 0); var L = layout(); L.extras = (L.extras || []).filter(function (e) { return e.uid !== uid; }); saveLayout(room.envId, L); buildExtras(); },
      addExtra: function (kind, name) { spawn({ kind: kind, title: name }); },
      move: function (q) {
        if (q.fn) { var o = objects.filter(function (x) { return x.id === q.fn; })[0]; if (o) startEdit(o); return; }
        var x = XS.filter(function (z) { return z.e.uid === q.uid; })[0]; if (x) startEdit(x); else DEFS.edited('cancel');
      },
      reapply: function () { var L = layout(); L.defAt = 0; delete LCACHE[room.envId]; saveLayout(room.envId, L); delete LCACHE[room.envId]; placeAll(); refreshHotbar(); toast('已按默认重新摆放 ' + room.name); },
      restore: function () { saveLayout(room.envId, {}); delete LCACHE[room.envId]; placeAll(); refreshHotbar(); toast('已恢复 ' + room.name + ' 原来的摆设'); }
    }
  };
  if ($('defaultsBtn')) $('defaultsBtn').addEventListener('click', function () { if (!DEFS) { toast('默认物件设置没有载入'); return; } setEl.hidden = true; DEFS.open(defHost); });
  $('resetLayout').addEventListener('click', function () { if (busy || edit) return; saveLayout(room.envId, {}); placeAll(); refreshHotbar(); toast('已恢复 ' + room.name + ' 的默认摆放 · 收回的作品回到背包'); });
  /* the hotbar shows only over the room itself */
  setInterval(function () { var hb = document.getElementById('mn-hotbar'); if (hb && hb.childElementCount) hb.hidden = !host.hotbarVisible(); }, 400);
  $('optDesk').addEventListener('change', function () { S.deskStyle = this.value; save(); setEnv(room.envId, true); });
  $('optMedal').addEventListener('change', function () { setMedal(this.value); });
  $('setBtn').addEventListener('click', function () { setEl.hidden = !setEl.hidden; if (!setEl.hidden) renderSettings(); });
  $('setClose').addEventListener('click', function () { setEl.hidden = true; });
  $('optDefault').addEventListener('change', function () { S.def = this.value; save(); });
  $('optMotion').addEventListener('change', function () { S.motion = this.checked; save(); });
  if ($('optPreload')) $('optPreload').addEventListener('change', function () { S.preload = this.checked; save(); if (S.preload) B.load().then(renderSettings); renderSettings(); });
  if ($('optBoot')) $('optBoot').addEventListener('change', function () { S.boot = this.checked; save(); });
  function exitHome(force) { if (busy && force !== true) return; snapSave(); if (window.SpatialMedia) window.SpatialMedia.audio.suspend(); save(); setEl.hidden = true; if (askOut) askOut(); B.release(); inFeature = null; body.hidden = true; paused = true; }
  function exitRoom() {
    var core = window.MinestCoreNav;
    exitHome(!!core);
    if (core) core.showToday();
  }
  if ($('exitBtn')) {
    if (window.MinestCoreNav && window.MinestCoreNav.fixed) $('exitBtn').setAttribute('aria-label', 'Today · Return to daily tasks');
    $('exitBtn').addEventListener('click', exitRoom);
  }
  if ($('setExit')) $('setExit').addEventListener('click', exitHome);

  /* ------------------------------------------------------------ loop */
  function resize() {
    var w = window.innerWidth, h = window.innerHeight, a = w / h;
    renderer.setSize(w, h, false); camera.aspect = a; BASEFOV = a < 0.8 ? 76 : (a < 1.25 ? 68 : 60); camera.fov = room && room.view ? room.view.fov(a) : BASEFOV; camera.updateProjectionMatrix();
    /* Duo half-open (fold.js): the room sits in the top half (held upright) or the left half (sideways); the other half
       is the panel of things. The picture is shifted, not cut, so taps and labels still land where they show. */
    var R = document.documentElement;
    if (R.classList.contains('mf-top')) camera.setViewOffset(w, h, 0, h * 0.25, w, h);
    else if (R.classList.contains('mf-book')) camera.setViewOffset(w, h, w * 0.25, 0, w, h);
    else camera.clearViewOffset();
  }
  window.addEventListener('resize', resize); window.addEventListener('minest:fold', function () { resize(); dirty = true; }); resize();
  var T = 0, lastSave = 0, frames = 0;
  function roomVisible() {
    return !paused && !body.hidden && !(BP && BP.isOpen && BP.isOpen()) && !window.SpatialRoom.hold;
  }
  function frame(now, delta) {
    var dt = delta / 1000;
    stepTweens(dt);
    if (!roomVisible()) return;
    T += dt; move(dt); strollStep(dt);
    if (camAuto) { autoPose(camera.position, camera.quaternion); if (room.shake && !S.motion) { var sh = room.shake(T); camera.position.y += sh.y; camera.rotateZ(sh.roll); } }
    if (EXT && room.exterior) { var ec = room.exterior.cam(T, EXT); camera.position.fromArray(ec.pos); camera.up.set(0, 1, 0); camera.lookAt(extLook.fromArray(ec.look)); }
    avatar.visible = !EXT && mode === 'explore' && S.view === '3p' && boom > 0.7;
    if (avatar.visible || AV.wantSit || AV.sitting || AV.sitK > 0.01) placeFigure(dt);   // sitting goes on even while the camera hides the figure (a cabin chair)
    if (avatar.visible) poseNow(dt);
    XS.forEach(function (x) { if (x.tick) try { x.tick(T, performance.now()/1000); } catch (e) {} });
    if (window.SpatialViews) window.SpatialViews.tick(T, dt, room);
    if (edit && arrows) placeArrows();
    for (var di = 0; di < DTICK.length; di++) try { DTICK[di](T); } catch (e) {}
    tickSwitches();
    room.tick(T); objects.forEach(function (o) { o.idle(T); var s = (o === hot ? 1.035 : 1) * (o.baseScale || 1); o.group.scale.setScalar(o.group.scale.x + (s - o.group.scale.x) * Math.min(1, dt * 12)); });
    SPK(T); renderer.render(cineScene || scene, camera); frames++;
    if (dirty && T - lastSave > 2) { lastSave = T; save(); }
  }
  var roomLoop = runtime.visibleLoop(frame, document.documentElement, function () { return tweens.length > 0 || roomVisible(); });
  new MutationObserver(roomLoop.sync).observe(body, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('spatialhome:visibility', roomLoop.sync);
  runtime.observe('room', function () {
    return { id: room.envId, dpr: renderer.getPixelRatio(), running: roomLoop.running(), frames: frames,
      geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, calls: renderer.info.render.calls,
      released: window.SpatialRoom.releaseStats(), models: window.SpatialGLB ? window.SpatialGLB.stats() : null };
  });
  $('brandName').textContent = room.name; $('credit').textContent = room.credit || ''; body.setAttribute('data-room', room.envId);   // a scanned room's licence credit stays on screen
  setMode(mode, true); autoPose(camera.position, camera.quaternion);
  window.addEventListener('pagehide', save);
  if (!EMBED && S.preload) setTimeout(function () { B.load(); }, 1500);
  placeAll();
  var MA = window.SpatialMedia && window.SpatialMedia.audio, gram = objects.filter(function (o) { return o.id === 'gramophone'; })[0];
  if (MA) {
    MA.load(S.audio); MA.setEnv(room.envId);
    MA.onState(function (st) { S.audio = st; if (gram) gram.playing = !!(st.playing && st.mode !== 'mute'); dirty = true; });
    if (gram) gram.playing = !!(S.audio && S.audio.playing && S.audio.mode !== 'mute');
    if (S.audio && S.audio.playing) MA.resume();
  }
  markAvailability();
  roomLoop.sync();

  /* 2026-11-26 打开慢 / 黑边：扫描房间（维多利亚书房等）的模型还在路上时，画面只有桌上几件东西浮在一片黑里。现在先盖上
     上次离开这个房间时的画面（没有就用暖色底和转圈），模型画出来再淡掉；离开房间时存一张小图（每个房间、横竖屏各一张） */
  var LC = $('loadcover'), lcT = 0;
  if (!document.getElementById('sh-loadcover-css')) { var lcs = document.createElement('style'); lcs.id = 'sh-loadcover-css'; lcs.textContent = '#sh-loadcover{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .45s ease;background:#24160f radial-gradient(130% 95% at 50% 62%,#7a4329 0%,#43271a 52%,#1d130d 100%) center/cover no-repeat}#sh-loadcover.on{opacity:1}#sh-loadcover.snap{background-color:#1d130d}#sh-loadcover b{position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;box-sizing:border-box;border-radius:50%;border:2.5px solid rgba(255,255,255,.26);border-top-color:rgba(255,255,255,.92);animation:shLoadSpin .9s linear infinite}#sh-loadcover.snap b{top:auto;bottom:calc(120px + env(safe-area-inset-bottom));width:22px;height:22px;margin:0 0 0 -11px;border-width:2px}@keyframes shLoadSpin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#sh-loadcover b{animation-duration:2.6s}}'; document.head.appendChild(lcs); }
  function snapKey() { return 'minest.sh.snap.' + room.envId + (window.innerWidth > window.innerHeight ? '.l' : '.p'); }
  function cover() {
    if (!LC) return; clearTimeout(lcT);
    if (!room || room.ready !== false) { LC.classList.remove('on'); LC.hidden = true; return; }
    var img = null; try { img = localStorage.getItem(snapKey()); } catch (e) {}
    LC.style.backgroundImage = img ? 'url("' + img + '")' : ''; LC.classList.toggle('snap', !!img); LC.hidden = false; LC.classList.add('on');
    lcT = setTimeout(uncover, 30000);                                       // never stay on: a model that never comes shows what there is
  }
  function uncover() { if (!LC || LC.hidden) return; clearTimeout(lcT); LC.classList.remove('on'); setTimeout(function () { if (!LC.classList.contains('on')) LC.hidden = true; }, 480); }
  function snapSave() {
    if (!room || room.ready !== true || document.hidden || !roomVisible()) return;
    try {
      renderer.render(scene, camera);
      var c = renderer.domElement, k = Math.min(1, 640 / Math.max(c.width, c.height, 1)), t = document.createElement('canvas');
      t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k)); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
      var url = t.toDataURL('image/jpeg', 0.62); if (url.length > 2000 && url.length < 400000) localStorage.setItem(snapKey(), url);
    } catch (e) {}
  }
  window.addEventListener('spatialhome:envready', function (e) {
    if (!e.detail || !room || e.detail.env !== room.envId) return;
    if (!e.detail.ok) { uncover(); return; }
    precompile();
    requestAnimationFrame(function () { requestAnimationFrame(function () { requestAnimationFrame(uncover); }); });   // the model is drawn first
    setTimeout(function () { var k = snapKey(), has = null; try { has = localStorage.getItem(k); } catch (er) {} if (!has) snapSave(); }, 2000);   // a first picture
  });
  function open() {
    if (inFeature) { B.leave('home'); return; }                                   // a feature is up: the usual way back
    if (!body.hidden) return;
    body.hidden = false; paused = false; resize(); roomLoop.sync(); markAvailability(); cover();
    if (mode === 'desk') { DK.yaw = 0; DK.pitch = 0; }
    camAuto = true; try { canvas.focus(); } catch (e) {}
    if (third()) gesture('wave', 1.6);
    if (window.SpatialMedia) window.SpatialMedia.audio.resume();
  }
  API = {
    version: '1.0', objects: objects, open: open, close: exitHome, isOpen: function () { return !body.hidden || !!inFeature; },
    switches: { list: function () { return SWS.map(function (w) { return w.o.id; }); }, press: function (id) { var w = SWS.filter(function (q) { return q.o.id === id; })[0]; if (w) pressSwitch(w); return !!w; },
      screen: function (id) { var w = SWS.filter(function (q) { return q.o.id === id; })[0]; if (!w) return null; w.g.updateMatrixWorld(true); var v = w.g.getWorldPosition(new THREE.Vector3()).project(camera); return [(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight]; },
      at: function (x, y) { var w = swAt({ clientX: x, clientY: y }); return w ? w.o.id : null; } },
    figure: { watch: watchSummon, sit: sitToggle, gesture: function (n) { gesture(n, n === 'wave' ? 1.6 : 0.9); }, state: function () { return { sitting: AV.sitting, wantSit: AV.wantSit, carry: AV.carry, g: AV.g, speed: +AV.speed.toFixed(2), pos: avatar.position.toArray().map(function (n) { return +n.toFixed(2); }), pose: JSON.parse(JSON.stringify(AV.cur)) }; } },
    setEnv: setEnv, envs: function () { return window.SpatialRoom.envs(); }, env: function () { return room; }, look: function (yaw, pitch) { if (mode === 'desk') { DK.yaw = yaw; DK.pitch = pitch; } else { P.yaw = yaw; P.pitch = pitch; } dirty = true; }, layout: function () { return JSON.parse(JSON.stringify(layout())); },
    edit: { start: function (id) { var o = objects.filter(function (x) { return x.id === id; })[0]; if (o) startEdit(o); }, moveAt: function (x, y) { editMove({ clientX: x, clientY: y }); }, end: function (how) { endEdit(how || 'ok'); }, spawn: function (kind) { spawn({ kind: kind }); }, extras: function () { return XS.length; } },
    backpack: function () { return BP && BP.catalog ? BP.catalog(host) : []; },   // the laptop's grid (laptop.js)
    walkTo: function (x, z) { if (mode === 'explore' && inArea(x, z)) { walkTo = { x: x, z: z, stuck: 0 }; return true; } return false; },
    activate: function (id) { activate(objects.filter(function (o) { return o.id === id; })[0]); },
    setMode: setMode, setView: setView, leave: function () { B.leave('api'); }, skip: skipAll,
    piano: function (on) { var x = XS.filter(function (q) { return q.e && q.e.kind === 'vic-piano'; })[0]; if (on === false) return pianoClose(); if (x && x.press) return x.press(); return null; },   // sit at the study's grand (or leave it)
    playing: function () { return PNO ? { base: PNO.base, held: Object.keys(window.__mnPianoAudio && __mnPianoAudio.v || {}).map(Number) } : null; },   // at the piano: its octave and the notes sounding
    state: function () { return { shown: !body.hidden, mode: mode, view: S.view, busy: busy, inFeature: inFeature ? inFeature.t.id : null, host: B.state(), env: room.envId, envState: room.state ? room.state() : null, pose: { x: P.x, z: P.z, yaw: P.yaw, pitch: P.pitch }, desk: { yaw: DK.yaw, pitch: DK.pitch }, cam: camera.position.toArray().map(function (n) { return +n.toFixed(3); }), k: objects.map(function (o) { return +o.k.toFixed(2); }) }; }
  };
  return API;
  }

  function settings() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } }
  /* the user's choice when they made one (true / false); otherwise the build's default (window.__SPATIAL_HOME_BOOT_DEFAULT__, on unless set false) */
  function bootOn() { var b = settings().boot; return typeof b === 'boolean' ? b : window.__SPATIAL_HOME_BOOT_DEFAULT__ !== false; }
  /* will the room be the start screen of this launch? (Routine's own iOS start screen asks this and yields) */
  function bootsFirst() {
    if (!EMBED) return false;
    try { if (window.isStudentMode && window.isStudentMode()) return false; } catch (e) { return false; }
    var q = location.search, framed = false;
    try { framed = window.top !== window; } catch (e) { framed = true; }   // a Minest page inside a frame never opens a room of its own
    return /[?&]home=1\b/.test(q) || (!framed && bootOn() && !/[?&]home=0\b/.test(q));
  }
  var PUB = {
    version: '1.0', fastOpen: 'SpatialGLB = { prefetch',
    open: function () { document.documentElement.classList.remove('mn-mac-web'); var a = mount(); a.open(); return a; },
    close: function (force) { if (API) API.close(force === true); },
    isOpen: function () { return !!(API && API.isOpen()); },
    api: function () { return API; },
    bootsFirst: function () { return bootsFirst(); }
  };
  window.MinestSpatialHome = PUB;
  window.SpatialHome = PUB;                       // the console name used by the standalone page's tests
  if (!EMBED) return;

  /* ---------------------------------------------------------------- inside Minest: an entry in the Dock, and the room first if asked */
  var ICON = '🏛';
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V11a8 8 0 0 1 16 0v9z"/><path d="M9 20v-5a3 3 0 0 1 6 0v5"/><path d="M3 20h18"/><path d="M12 3V1.8"/></svg>';
  /* the Clun opening may be up (it shows at start, with the Dock over it): go in through its own way in, so it fades and
     the Dock goes back; without it the room opens as before (Devin Review on #62) */
  function openFromDock() {
    var s = document.getElementById('mn-clun-splash');
    if (s) { s.dispatchEvent(new Event('minest:enter-room')); return; }
    PUB.open();
  }
  function entries() {
    if (!document.getElementById('mn-spatial-home-trigger')) {     // a hidden button the Dock / native side can press
      var t = document.createElement('button'); t.type = 'button'; t.id = 'mn-spatial-home-trigger'; t.style.display = 'none'; t.setAttribute('aria-label', 'Spatial Home');
      t.addEventListener('click', function () { PUB.open(); }); document.body.appendChild(t);
    }
    var side = document.querySelector('.mn-bdock');                  // the glass Dock the page shows (as CarFlash does)
    // its own mark: the system keys, page keys and 看板 key carry data-spatial-home-dock too (so the room stays open when they
    // are pressed), and as they come into the Dock first the tile used to think it was already there (2026-12-01)
    if (side && !side.querySelector('[data-spatial-home-entry]')) {
      var t2 = document.createElement('button'); t2.type = 'button'; t2.className = 'mn-bapp mdk-tile mdk-t'; t2.setAttribute('data-spatial-home-dock', ''); t2.setAttribute('data-spatial-home-entry', ''); t2.title = 'Spatial Home · 我的房间'; t2.setAttribute('aria-label', 'Spatial Home · 我的房间');
      t2.innerHTML = SVG; t2.addEventListener('click', function (e) { e.stopPropagation(); openFromDock(); });
      side.insertBefore(t2, side.firstChild);
    }
    var dock = document.querySelector('nav.ios-bottom-tab-bar');
    if (dock && !dock.querySelector('[data-spatial-home-entry]')) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ios-tab-item'; b.setAttribute('data-spatial-home-dock', ''); b.setAttribute('data-spatial-home-entry', ''); b.title = 'Spatial Home · 我的房间';
      b.innerHTML = '<span class="ios-tab-icon" aria-hidden="true">' + ICON + '</span><span class="ios-tab-label">房间</span>'; b.onclick = function () { openFromDock(); }; dock.appendChild(b);
    }
  }
  var queued = false;
  new MutationObserver(function () { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; entries(); }); }).observe(document.body, { childList: true, subtree: true });
  entries();
  /* 开屏：先在 Clun（劳特布龙嫩山谷里的那栋房子）门前，点房门进屋、上二楼进书房，再进房间（书房暂时接到圣托里尼）。
     Clun 是单独的页面，放在一个全屏 iframe 里；iOS 包里没有它的文件，走线上地址。?clun=0 或载入失败时直接进房间。 */
  function clunSrc(inside) {
    var q = '?scene=valley&entry=1' + (window.MinestCoreNav ? '&core=1' : '') + (inside ? '&inside=1' : '');
    return location.protocol === 'file:' ? 'https://minest-app.vercel.app/spatial-home/clun/' + q : 'spatial-home/clun/index.html' + q;
  }
  function clunFirst(done, force, inside) {
    if (!force && /[?&]clun=0\b/.test(location.search)) { done(); return; }
    var f = document.createElement('iframe'), ready = false, opened = false, feature = null;
    f.id = 'mn-clun-splash'; f.src = clunSrc(inside); f.title = 'Clun';
    f.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:2147483647;background:#9cc3e6 no-repeat;opacity:1';
    /* 2026-11-26：开屏页自己还没到之前，框里就先铺它的预览图，取景和开屏页一样（spatial-home/clun-2/index.html 的 fit），不再是一片空白 */
    var PST = (location.protocol === 'file:' ? 'https://minest-app.vercel.app/' : '') + 'spatial-home/clun/art/plate-poster.jpg?v=2', loaded = false, t0 = Date.now();
    if (!inside) f.style.backgroundImage = 'url("' + PST + '")';
    function poster(vw, vh) {
      if (inside) return; var W = 2576, H = 1438, A = W / H, HOUSE = [860, 868], va = vw / vh, k, r;
      k = !(navigator.maxTouchPoints > 0) ? 'normal' : (Math.min(vw, vh) >= 600 && Math.max(vw, vh) / Math.min(vw, vh) < 1.6) ? 'inner' : vw < vh ? 'outer' : 'normal';
      if (k === 'outer') { var ho = Math.min(H, Math.max(1100, 640 / va)); r = { cx: HOUSE[0], cy: HOUSE[1] - 30, w: ho * va, h: ho }; }
      else { var fw = va > A ? W : H * va; r = { cx: va > A ? W / 2 : (k === 'inner' ? 520 + fw / 2 : W / 2), cy: H / 2, w: fw, h: fw / va }; }
      var w = Math.min(r.w, W, H * r.w / r.h), h = w * r.h / r.w, x = Math.max(0, Math.min(W - w, r.cx - w / 2)), y = Math.max(0, Math.min(H - h, r.cy - h / 2)), s = vw / w;
      f.style.backgroundSize = (W * s).toFixed(1) + 'px ' + (H * s).toFixed(1) + 'px'; f.style.backgroundPosition = (-x * s).toFixed(1) + 'px ' + (-y * s).toFixed(1) + 'px';
    }
    f.addEventListener('load', function () { loaded = true; });
    document.body.appendChild(f);
    try { if (f.showPopover) { f.setAttribute('popover', 'manual'); f.showPopover(); } } catch (e) {}   /* 放进顶层，盖过页面里所有浮层（迷你宠物、速览页等） */
    /* Dock 也在开屏上面（2026-11-22，用户：开屏也要有 Dock）：跟在开屏后面进顶层，开屏走了再回原处。Dock 可能被重画，隔一会儿再确认一次 */
    function dockTop(up) {
      var d = document.querySelector('.mn-bdock'); if (!d || !d.showPopover) return;
      try {
        if (up) { if (d.getAttribute('popover') !== 'manual') d.setAttribute('popover', 'manual'); if (!d.matches(':popover-open')) d.showPopover(); }
        else if (d.hasAttribute('popover')) { if (d.matches(':popover-open')) d.hidePopover(); d.removeAttribute('popover'); }
      } catch (e) {}
    }
    dockTop(true); var dockT = setInterval(function () { dockTop(true); }, 700);
    var core = window.MinestCoreNav;
    if (core) core.attach(f);
    function fit() {                                                         /* 按看得见的区域（visualViewport）定大小：App 里页面的布局宽度可能比屏幕宽 */
      var v = window.visualViewport, w = v ? v.width : window.innerWidth, h = v ? v.height : window.innerHeight;
      f.style.left = (v ? v.offsetLeft : 0) + 'px'; f.style.top = (v ? v.offsetTop : 0) + 'px'; f.style.right = 'auto'; f.style.bottom = 'auto';
      f.style.width = Math.round(w) + 'px'; f.style.height = Math.round(h) + 'px'; poster(w, h);
    }
    fit(); window.addEventListener('resize', fit); if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
    /* 9 秒还没加载好（离线等）：直接进房间。框里的页面已经到了、只是还在搭（手机慢、后台忙）就再等等，最多 30 秒 */
    var to = 0; (function wait(ms) { to = setTimeout(function () { if (ready) return; if (loaded && Date.now() - t0 < 30000) { wait(1500); return; } end(); }, ms); })(9000);
    function end(leaveOpening) {
      if (opened) return;
      opened = true;
      clearTimeout(to); window.removeEventListener('message', on); window.removeEventListener('resize', fit); if (window.visualViewport) { visualViewport.removeEventListener('resize', fit); visualViewport.removeEventListener('scroll', fit); }
      clearInterval(dockT); document.removeEventListener('keydown', keyWake, true);
      function remove() { f.remove(); dockTop(false); if (core) core.detach(f); }
      if (leaveOpening) { remove(); return; }
      if (core) core.detach(f);
      done(feature);
      setTimeout(function () { f.style.transition = 'opacity .7s ease'; f.style.opacity = '0'; setTimeout(remove, 800); }, 250);
    }
    f.addEventListener('minest:leave-opening', function () { end(true); });
    f.addEventListener('minest:open-web', function () { feature = '@mac-web'; end(); });
    f.addEventListener('minest:enter-room', function () { end(); });   // the Dock's Spatial Home key over the opening: in, as the door does
    function on(e) {
      if (e.source !== f.contentWindow || !e.data || typeof e.data.clun !== 'string') return;
      if (e.data.clun === 'ready') { ready = true; clearTimeout(to); if (!window.Minest3D) prefetchRoom(); }
      else if (e.data.clun === 'web') { feature = '@mac-web'; end(); }
      else if (e.data.clun === 'close' && core) core.closeOpening();
      else if (e.data.clun === 'enter') { feature = typeof e.data.feature === 'string' ? e.data.feature : (typeof e.data.action === 'string' && /^(pack|env|views|set)$/.test(e.data.action) ? '@' + e.data.action : null); end(); }   /* 进房间后打开某个功能，或按房间顶栏的同一个按钮（@pack 背包、@env 环境、@views 窗外、@set 设置） */   /* Clun 里点了 ≡ 的某项、或书桌上的打字机 / 羽毛笔：进房间后打开它 */
    }
    window.addEventListener('message', on);
    /* keys on this page before the opening has the focus (desktop): a movement key tells the opening it was touched and
       hands it the focus, so the next one walks; other keys (the Dock's) stay here */
    function keyWake(e) {
      if (!ready || opened || !/^(w|a|s|d|arrowup|arrowdown|arrowleft|arrowright)$/i.test(e.key || '')) return;
      if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      try { f.contentWindow.postMessage({ clunWake: 1 }, '*'); f.focus(); } catch (er) {}
    }
    document.addEventListener('keydown', keyWake, true);
  }
  /* 开屏放着的时候，把要进的房间的模型先下好（扫描房间 8 MB，iOS App 里走网络） */
  function prefetchRoom() { try { var env = settings().env || 'victorian'; if (window.SpatialGLB) setTimeout(function () { SpatialGLB.prefetch(env); }, 600); } catch (e) {} }
  function boot() {
    if (window.Minest3D || !bootsFirst()) return;
    clunFirst(enterRoom);
  }
  /* 🌐 里的 Home：关掉房间（不再渲染），重新放一遍 Clun 开屏；点门进屋后照常回到房间 */
  PUB.home = function () {
    if (document.getElementById('mn-clun-splash')) return;
    try { PUB.close(true); } catch (e) {}                                    // the room stops rendering behind the opening, even mid-move
    clunFirst(enterRoom, true);
  };
  PUB.house = function () { if (document.getElementById('mn-clun-splash')) return; try { PUB.close(true); } catch (e) {} clunFirst(enterRoom, true, true); };
  if (window.Minest3D) PUB.enter = enterRoom;
  function enterRoom(feature) {
    if (feature === '@mac-web') {
      try { PUB.close(); if (window.SpatialBridge) SpatialBridge.release(); if (window.MinestStartControls) MinestStartControls.showBoardDock(); } catch (e) {}
      return;
    }
    var a = PUB.open(), requestedRoom = new URLSearchParams(location.search).get('room'), targetRoom = requestedRoom && a.envs().some(function (e) { return e.id === requestedRoom; }) ? requestedRoom : a.state().env;
    var t1 = Date.now(), iv1 = setInterval(function () {                     /* 从 Clun 进来：书房暂时是圣托里尼那间；要打开的功能等房间换好再开 */
      try {
        var st = a.state();
        if ((st.env === targetRoom && !st.busy) || Date.now() - t1 > 5000) { clearInterval(iv1); if (feature) setTimeout(function () { try { if (feature.charAt(0) === '@') { var btn = document.getElementById('sh-' + feature.slice(1) + 'Btn'); if (btn) btn.click(); } else if (a.activate) a.activate(feature); } catch (e) {} }, 400); }
        else if (!st.busy && st.env !== targetRoom) a.setEnv(targetRoom);
      } catch (e) { clearInterval(iv1); }
    }, 200);
    /* Liquid Routine's own iOS start screen (Day Flow) may open at the same launch: the room is the start screen, so it is put away */
    var t0 = Date.now(), iv = setInterval(function () {
      try { if (window.MinestRoutine && MinestRoutine.isOpen() && PUB.isOpen() && !(API && API.state().inFeature)) MinestRoutine.close(); } catch (e) {}
      if (Date.now() - t0 > 2500) clearInterval(iv);
    }, 150);
  }
  /* 2026-11-26：开屏不再等整页（几十 MB）的 load 事件，DOM 好了就放；页面 load 之后在后台把模型解码脚本预热 */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }, { once: true }); else setTimeout(boot, 0);
  if (!window.Minest3D) (function () { function go() { setTimeout(function () { try { if (window.SpatialGLB) SpatialGLB.warm(); } catch (e) {} }, 2500); } if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true }); })();
})();
