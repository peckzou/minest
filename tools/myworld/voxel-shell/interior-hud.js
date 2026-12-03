/* Interior HUD (Santorini standard S7) for the single-hall mesh worlds: Admont, Trinity, the English study.
 * Adds to a running engine (the object it exposes as window.__admont / __trinity / __study):
 *   fps counter, the world clock (S.time, hours; starts at the local time), the weather outside (MinestWX when My World has it),
 *   a top-down minimap of the building footprints with the player's heading, and a 🔊 button for a soft room tone (AudioContext,
 *   only started by a tap, never on its own). Draws nothing when the page is closed (opts.on() false).
 * MinestInteriorHud.mount(sa, { key: 'adm', root: element, on: function () { return bool; } }) -> { el, stop() }
 * Inlined next to the engine sources by the patch scripts (admont/tools/patch_admont.py, trinity/tools/patch_trinity.py, study/tools/patch_study.py);
 * the engines call it only when it exists, so the standalone pages stay as they were. Notes: DOCS/one-tap-interiors-hud-20261203.txt */
(function (root) {
  'use strict';
  if (root.MinestInteriorHud) return;
  var CSS = '.mn-ihud{position:absolute;right:8px;top:calc(8px + env(safe-area-inset-top));z-index:30;display:flex;flex-direction:column;align-items:flex-end;gap:5px;pointer-events:none;font:700 11px/1.3 system-ui,sans-serif;color:#fff}' +
    '.mn-ihud .r{background:rgba(20,16,10,.62);border-radius:8px;padding:3px 8px;white-space:nowrap}' +
    '.mn-ihud canvas{width:84px;height:84px;border-radius:10px;background:rgba(20,16,10,.62)}' +
    '.mn-ihud button{pointer-events:auto;border:0;border-radius:8px;padding:3px 8px;font:700 11px system-ui;color:#fff;background:rgba(20,16,10,.62);cursor:pointer}';

  function bounds(world) {
    if (world.bounds) return [world.bounds.x0, world.bounds.z0, world.bounds.x1, world.bounds.z1];
    var b = world.buildings || [], x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    b.forEach(function (q) { x0 = Math.min(x0, q.x0); z0 = Math.min(z0, q.z0); x1 = Math.max(x1, q.x1); z1 = Math.max(z1, q.z1); });
    if (x0 > x1 && world.X0 != null) return [world.X0, world.Z0, world.X1, world.Z1];
    return x0 > x1 ? [0, 0, world.W || 64, world.D || 64] : [x0 - 4, z0 - 4, x1 + 4, z1 + 4];
  }
  function clock(h) { var m = Math.floor(((h % 24) + 24) % 24 * 60); return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }

  function mount(sa, o) {
    o = o || {}; if (!sa || !sa.S || !sa.player || !sa.world) return null;
    var host = o.root || document.body, on = o.on || function () { return true; };
    if (!document.getElementById('mn-ihud-style')) { var st = document.createElement('style'); st.id = 'mn-ihud-style'; st.textContent = CSS; document.head.appendChild(st); }
    var el = document.createElement('div'); el.className = 'mn-ihud'; el.setAttribute('data-hud', o.key || '');
    el.innerHTML = '<div class="r fps">-- fps</div><div class="r tm">--:--</div><div class="r wx" hidden></div><canvas width="168" height="168"></canvas><button type="button">🔊</button>';
    host.appendChild(el);
    var fpsEl = el.querySelector('.fps'), tmEl = el.querySelector('.tm'), wxEl = el.querySelector('.wx'), cv = el.querySelector('canvas'), g = cv.getContext('2d'), btn = el.querySelector('button');
    var S = sa.S, B = bounds(sa.world), frames = 0, t0 = performance.now(), stopped = false, ac = null, hum = null, d0 = new Date();
    if (typeof S.time !== 'number') S.time = d0.getHours() + d0.getMinutes() / 60;   // the world clock: the local time, then it runs with the scene
    var last = t0;

    function sound(start) {
      if (!start) { if (hum) { try { hum.stop(); } catch (e) {} hum = null; } btn.textContent = '🔇'; return; }
      var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
      if (!ac) ac = new AC();
      if (ac.state === 'suspended') ac.resume();
      var n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0), y = 0;
      for (var i = 0; i < d.length; i++) { y = y * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = y * 6; }   // brown noise: the hush of a big room
      var src = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain();
      src.buffer = n; src.loop = true; f.type = 'lowpass'; f.frequency.value = 420; gn.gain.value = 0.05;
      src.connect(f); f.connect(gn); gn.connect(ac.destination); src.start(); hum = src; btn.textContent = '🔊';
    }
    btn.textContent = '🔇';
    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); sound(!hum); });
    ['pointerdown', 'touchstart', 'mousedown', 'click'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });

    function map() {
      var w = cv.width, h = cv.height, sx = (w - 16) / (B[2] - B[0]), sz = (h - 16) / (B[3] - B[1]), s = Math.min(sx, sz);
      var ox = (w - (B[2] - B[0]) * s) / 2, oz = (h - (B[3] - B[1]) * s) / 2;
      function X(x) { return ox + (x - B[0]) * s; } function Z(z) { return oz + (z - B[1]) * s; }
      g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(224,196,120,.55)';
      (sa.world.buildings || []).forEach(function (q) { g.fillRect(X(q.x0), Z(q.z0), Math.max(3, (q.x1 - q.x0) * s), Math.max(3, (q.z1 - q.z0) * s)); });
      var p = sa.player.pos, px = X(p.x), pz = Z(p.z), yaw = sa.player.yaw || 0;
      g.fillStyle = '#ff5a3c'; g.beginPath(); g.arc(px, pz, 5, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, pz); g.lineTo(px - Math.sin(yaw) * 13, pz - Math.cos(yaw) * 13); g.stroke();
    }
    function wx() {
      var s = root.MinestWX && MinestWX.state ? MinestWX.state() : null, t = s && (s.label || s.kind || s.type || (typeof s === 'string' ? s : ''));
      wxEl.hidden = !t; if (t && wxEl.textContent !== '☁ ' + t) wxEl.textContent = '☁ ' + t;   // weather outside the windows
    }
    function tick(now) {
      if (stopped) return; requestAnimationFrame(tick);
      if (!on()) { last = now; t0 = now; frames = 0; return; }
      frames++; var dt = Math.min(0.25, (now - last) / 1000); last = now; S.time = (S.time + dt / 60) % 24;   // a world day is 24 minutes
      if (now - t0 >= 500) { fpsEl.textContent = Math.round(frames * 1000 / (now - t0)) + ' fps'; tmEl.textContent = clock(S.time); wx(); frames = 0; t0 = now; }
      map();
    }
    requestAnimationFrame(tick);
    return { el: el, stop: function () { stopped = true; sound(false); el.remove(); } };
  }
  root.MinestInteriorHud = { mount: mount, bounds: bounds, clock: clock };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MinestInteriorHud;
})(typeof window !== 'undefined' ? window : globalThis);
