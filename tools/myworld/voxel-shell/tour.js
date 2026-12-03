/* 74 · guided tour (导览模式) for the engine worlds, as Santorini's tour mode: the camera visits the registered buildings
   (world.buildings, see registry.js) one after another, hovering in front of each one's door with the name on a banner.
   · The route: the enterable buildings (a registered door), nearest next, from the one nearest the player, at most 24; a world
     with fewer than 6 of them visits all its buildings, landmarks included. Deleted buildings are skipped; moved ones are visited where they stand now.
   · Controls: ▶ / ⏸, ◀ ▶ (previous / next), ✕ stops. It also stops by itself when the page is hidden or closed, when the world is
     paused, and after the last stop (it then goes round again only when loop is on).
   · Nothing in the world is changed; the player is only teleported (fly mode, as the engines' own tour spots do).
   The pure part (route, viewpoint) also loads in node: MinestWorldTour.pure. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  if (root.MinestWorldTour) return;
  var eng = null, route = [], at = -1, playing = false, timer = 0, hud = null, DWELL = 6000, loop = true, msg = '', lastWalk = null;

  /* ---------------------------------------------------------------- pure */
  var MAX = 24, FEW = 6;   // a tour of more than 24 stops is a walk, not a tour; a world with fewer than 6 enterable buildings also shows its landmarks
  function stops(w) {   // the buildings to visit
    var all = ((w && w.buildings) || []).filter(function (b) { return !b.gone; });
    var doors = all.filter(function (b) { return b.enter && b.door; });
    return doors.length >= FEW ? doors : all;
  }
  function centre(b) { return [(b.x0 + b.x1 + 1) / 2, (b.z0 + b.z1 + 1) / 2]; }
  function plan(w, from) {   // nearest next, starting from the stop nearest to `from` ([x, z]); returns a list of buildings
    var left = stops(w).slice(), out = [], cur = from || [w ? w.W / 2 : 0, w ? w.D / 2 : 0];
    while (left.length) {
      var bi = 0, bd = Infinity;
      left.forEach(function (b, i) { var c = centre(b), d = Math.hypot(c[0] - cur[0], c[1] - cur[1]); if (d < bd) { bd = d; bi = i; } });
      var b = left.splice(bi, 1)[0]; out.push(b); cur = centre(b);
    }
    return out.slice(0, MAX);
  }
  function view(b, h) {   // { p: [x, y, z], t: [x, y, z], mode } in front of the building's door side, looking at it
    var c = centre(b), hw = (b.x1 - b.x0 + 1) / 2, hd = (b.z1 - b.z0 + 1) / 2, ox = 0, oz = 1;
    if (b.door) {
      var ex = (b.door[0] + 0.5 - c[0]) / Math.max(1, hw), ez = (b.door[2] + 0.5 - c[1]) / Math.max(1, hd);
      if (Math.abs(ex) > Math.abs(ez)) { ox = ex >= 0 ? 1 : -1; oz = 0; } else { ox = 0; oz = ez >= 0 ? 1 : -1; }
    }
    var back = 8 + Math.max(hw, hd) * 1.1, up = Math.max(5, (b.floors || 1) * 3 + 2);
    var w = Math.max(0, Math.min(h && h.W ? h.W - 1 : 1e9, c[0] + ox * (hw + back))), z = Math.max(0, Math.min(h && h.D ? h.D - 1 : 1e9, c[1] + oz * (hd + back)));
    return { p: [w, b.y + up, z], t: [c[0], b.y + Math.max(2, up * 0.45), c[1]], mode: 'fly' };
  }

  /* ---------------------------------------------------------------- tour */
  function world() { return eng && eng.world; }
  function say(t) { msg = t || ''; paintHud(); var o = typeof document !== 'undefined' && document.getElementById('oia-operation-status'); if (o && t) o.textContent = t; }
  function clearTimer() { if (timer) { clearTimeout(timer); timer = 0; } }
  function schedule() { clearTimer(); if (playing) timer = setTimeout(function () { api.next(); }, DWELL); }
  function visit(i) {
    var w = world(); if (!w || !route.length || !eng.teleport) return false;
    at = ((i % route.length) + route.length) % route.length;
    var b = route[at];
    if (b.gone) { route = plan(w, centre(b)); if (!route.length) { api.stop(); return false; } at = 0; b = route[0]; }
    try { eng.teleport(view(b, w)); } catch (e) { api.stop(); return false; }
    say('导览 ' + (at + 1) + '/' + route.length + ' · ' + b.name + (b.enter ? ' · 门前可点「开门互动」进去' : ''));
    schedule(); return true;
  }
  var api = {
    pure: { MAX: MAX, stops: stops, plan: plan, view: view },
    bind: function (engine) { eng = engine; api.stop(true); return api; },
    start: function () {
      var w = world(); if (!w || !eng.teleport) { say('世界还没准备好'); return false; }
      var p = eng.player && eng.player.pos;
      route = plan(w, p ? [p.x, p.z] : null);
      if (!route.length) { say('这个世界没有可以参观的建筑'); return false; }
      if (root.MinestOiaEditor && MinestOiaEditor.active) MinestOiaEditor.explore('walk');
      playing = true; return visit(0);
    },
    next: function () {
      if (!route.length) return false;
      if (at + 1 >= route.length && !loop) { api.stop(); return false; }
      return visit(at + 1);
    },
    prev: function () { if (!route.length) return false; return visit(at - 1); },
    pause: function () { playing = false; clearTimer(); paintHud(); },
    resume: function () { if (!route.length) return api.start(); playing = true; schedule(); paintHud(); return true; },
    stop: function (quiet) {
      var was = playing || route.length > 0;
      playing = false; clearTimer(); route = []; at = -1;
      if (was && !quiet && eng && eng.setMode) { try { eng.setMode('walk', true); } catch (e) {} }   // back on the ground where the tour left you
      if (!quiet) msg = was ? '导览结束' : '';
      paintHud(); return was;
    },
    active: function () { return route.length > 0; },
    playing: function () { return playing; },
    index: function () { return at; },
    route: function () { return route.map(function (b) { return b.id; }); },
    message: function () { return msg; },
    setDwell: function (ms) { DWELL = Math.max(500, ms | 0); },
    setLoop: function (on) { loop = !!on; },
    version: '74.1'
  };

  /* ---------------------------------------------------------------- HUD + the 导览 tool of the console */
  function paintHud() {
    if (typeof document === 'undefined' || !document.body) return;
    if (!hud) {
      hud = document.createElement('div'); hud.id = 'o71-tour-hud'; hud.hidden = true; hud.setAttribute('role', 'status');
      hud.style.cssText = 'position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;display:flex;gap:8px;align-items:center;padding:8px 12px;border-radius:999px;background:rgba(20,26,40,.82);color:#fff;font:13px system-ui,sans-serif;max-width:92vw';
      hud.innerHTML = '<span data-tour-t style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:48vw"></span><button data-tour="prev" aria-label="上一站">◀</button><button data-tour="toggle" aria-label="暂停或继续">⏸</button><button data-tour="next" aria-label="下一站">▶</button><button data-tour="stop" aria-label="结束导览">✕</button>';
      hud.addEventListener('click', function (e) { var b = e.target.closest('[data-tour]'); if (!b) return; e.stopPropagation(); act(b.getAttribute('data-tour')); });
      document.body.appendChild(hud);
    }
    hud.hidden = !route.length;
    var t = hud.querySelector('[data-tour-t]'); if (t && t.textContent !== msg) t.textContent = msg;
    var tg = hud.querySelector('[data-tour="toggle"]'); if (tg) tg.textContent = playing ? '⏸' : '▶';
    if (pane) {
      var s = pane.querySelector('#oia-tour-msg'); if (s) s.textContent = route.length ? msg : (msg || '点「开始导览」，镜头会依次带你看每栋建筑');
      var st = pane.querySelector('[data-tour="start"]'); if (st) st.textContent = route.length ? '重新开始' : '▶ 开始导览';
      pane.querySelectorAll('[data-tour="prev"],[data-tour="next"],[data-tour="toggle"],[data-tour="stop"]').forEach(function (b) { b.disabled = !route.length; });
    }
  }
  var pane = null;
  function act(a) { if (a === 'start') api.start(); else if (a === 'stop') api.stop(); else if (a === 'next') api.next(); else if (a === 'prev') api.prev(); else if (a === 'toggle') { if (playing) api.pause(); else api.resume(); } }
  api.markup = function () {
    return '<h3>导览</h3><p class="camera-help">镜头依次飞到每栋可进入的建筑门前 · 到了门口可点「开门互动」走进去</p>' +
      '<div class="camera-actions"><button data-tour="start">▶ 开始导览</button><button data-tour="prev">◀ 上一站</button><button data-tour="toggle">⏸ 暂停</button><button data-tour="next">下一站 ▶</button><button data-tour="stop">结束</button></div>' +
      '<p class="camera-help" id="oia-tour-msg" role="status"></p>';
  };
  api.mount = function (el) {
    pane = el; if (!el.querySelector('#oia-tour-msg')) el.innerHTML = api.markup();
    if (!el.__tour) { el.__tour = 1; el.addEventListener('click', function (e) { var b = e.target.closest('[data-tour]'); if (!b || b.disabled) return; e.stopPropagation(); act(b.getAttribute('data-tour')); }); }
    paintHud();
  };

  if (typeof document !== 'undefined' && document.body && !root.__bldManual) {
    var tries = 0, iv = setInterval(function () {
      var s = root.__voxel;
      if (s && s.world && s.world.buildings && s.world.buildings.length) { clearInterval(iv); api.bind(s); } else if (++tries > 600) clearInterval(iv);
    }, 250);
    document.addEventListener('visibilitychange', function () { if (document.hidden) api.stop(); });
    root.addEventListener('pagehide', function () { api.stop(true); });
    setInterval(function () { if (root.__voxelPaused && route.length) api.stop(true); }, 500);   // the overlay was closed
  }
  root.MinestWorldTour = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})();
