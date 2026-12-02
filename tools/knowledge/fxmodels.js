/* Minest · a picture of its own for each framework (window.MinestFxModels; registers scenes with MinestFxStage).
   The stage (fxstage.js) can draw any framework by its structure type. Here a framework gets the picture its own idea
   asks for: Aristotle's four causes are one jar on a potter's wheel, Plato's line is the climb out of the cave, the
   wheel of life is a wheel that rolls badly when it is uneven. Each picture is drawn from the framework's own concepts
   (by id), keeps the stage's hands (tap, keys, Tour, the caption) and stores nothing.
   A model is `function (st, ctx, K) → scene`. Most are a `figure`: an illustration with a beacon on each concept;
   `e.act[id]` runs 0 → 1 while that concept is chosen, and the picture answers to it. */
(function (root, factory) {
  var FX = typeof module === 'object' && module.exports ? require('./fxstage.js') : root.MinestFxStage;
  var api = factory(FX);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MinestFxModels = api;
})(typeof window !== 'undefined' ? window : this, function (FX) {
  'use strict';
  if (!FX || !FX.model) return { ids: [] };
  var TAU = Math.PI * 2, ids = [];
  function model(id, make) { ids.push(id); FX.model(id, make); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // ------------------------------------------------------------------ the figure: an illustration with beacons
  function figure(st, ctx, K, cfg) {
    var spots = cfg.spots, by = {}, act = {}, hov = {}, selAt = -9, scene = { minZ: 0.3, maxZ: 2, dark: !cfg.light, light: !!cfg.light, hint: cfg.hint || 'Tap a glowing point' };
    spots.forEach(function (s) { by[s.id] = s; act[s.id] = 0; hov[s.id] = 0; });
    st.bounds = cfg.bounds;
    var e = { act: act, hov: hov, by: by, st: st, t: 0, intro: 0, since: 0, sel: null, any: 0 };
    scene.update = function (dt) {
      var any = 0;
      spots.forEach(function (s) { act[s.id] += ((st.sel === s.id ? 1 : 0) - act[s.id]) * (K.reduce ? 1 : 0.09); hov[s.id] += ((st.hover === s.id ? 1 : 0) - hov[s.id]) * (K.reduce ? 1 : 0.2); if (act[s.id] > any) any = act[s.id]; });
      e.t = st.amb; e.intro = K.reduce ? 1 : K.easeOut(st.t / 1.8); e.since = st.t - selAt; e.sel = st.sel; e.any = any;
      if (cfg.update) cfg.update(dt, e);
    };
    if (cfg.backdrop) scene.backdrop = function (w, h) { cfg.backdrop(w, h, e); };
    scene.draw = function () {
      cfg.draw(e);
      spots.forEach(function (s) {
        var c = st.by[s.id]; if (!c || s.hidden) return;
        var a = act[s.id], h = hov[s.id], pr = 6 + (K.reduce ? 2 : (Math.sin(e.t * 2.4 + s.x * 0.05) * 0.5 + 0.5) * 5) + h * 3;
        var bc = cfg.light ? '20,30,50,' : '255,255,255,'; if (!s.quiet) { ctx.strokeStyle = 'rgba(' + bc + (0.8 - a * 0.45) * e.intro + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(s.x, s.y, pr, 0, TAU); ctx.stroke();
        ctx.fillStyle = 'rgba(' + bc + 0.92 * e.intro + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, 2.6 + a * 1.6, 0, TAU); ctx.fill(); }
        if (e.intro > 0.5) st.label(s.short || c.name, s.lx != null ? s.lx : s.x, s.ly != null ? s.ly : s.y + 22, { size: a > 0.5 ? 13 : 11.5, weight: a > 0.5 ? 800 : 600, align: s.al || 'center', max: s.max || 24, stroke: a > 0.5 ? (s.col || st.col) : null, pillA: 0.6 + a * 0.32 });
      });
    };
    scene.hit = function (x, y) { var best = null, bd = 1e9; spots.forEach(function (s) { var d = Math.hypot(s.x - x, s.y - y); if (d < (s.r || 30) + 6 / st.cam.z && d < bd) { bd = d; best = s; } }); return best ? { id: best.id } : null; };
    scene.onSelect = function (id) { if (id != null && by[id]) { selAt = st.t; st.spark(by[id].x, by[id].y, by[id].col || '#ffffff', 10, 2.6); } if (cfg.onSelect) cfg.onSelect(id, e); };
    if (cfg.order) scene.order = function () { return cfg.order.slice(); };
    return scene;
  }

  // ------------------------------------------------------------------ things many pictures draw
  function sky(ctx, w, h, stops) { var g = ctx.createLinearGradient(0, 0, 0, h); stops.forEach(function (s, i) { g.addColorStop(s[0], s[1]); }); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  function person(ctx, x, y, h, col, o) {   // y is where the feet stand
    o = o || {}; var hr = h * 0.13, top = y - h, lean = o.lean || 0;
    ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.translate(-x, -y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = h * 0.1;
    ctx.beginPath(); ctx.moveTo(x, top + hr * 2.3); ctx.lineTo(x, y - h * 0.4); ctx.stroke();                                         // body
    ctx.lineWidth = h * 0.085; var st = o.stride || 0;
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.4); ctx.lineTo(x - h * 0.1 - st * h * 0.12, y); ctx.moveTo(x, y - h * 0.4); ctx.lineTo(x + h * 0.1 + st * h * 0.12, y); ctx.stroke();   // legs
    ctx.lineWidth = h * 0.07; var ar = o.arms == null ? 0.2 : o.arms;                                                                // arms: 0 down … 1 raised
    var ay = top + hr * 2.7, ax = h * 0.2, hy = lerp(h * 0.26, -h * 0.2, ar);
    ctx.beginPath(); ctx.moveTo(x, ay); ctx.lineTo(x - ax, ay + hy); ctx.moveTo(x, ay); ctx.lineTo(x + ax, ay + (o.armR != null ? lerp(h * 0.26, -h * 0.2, o.armR) : hy)); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, top + hr, hr, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function star(ctx, x, y, r, col, tw) { ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; var k = r * (1.6 + (tw || 0)); ctx.beginPath(); ctx.moveTo(x - k, y); ctx.lineTo(x + k, y); ctx.moveTo(x, y - k); ctx.lineTo(x, y + k); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, TAU); ctx.fill(); }
  function gear(ctx, x, y, r, n, rot, fill, line) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
    for (var i = 0; i < n; i++) { var a = i * TAU / n, w = TAU / n * 0.25; ctx.lineTo(Math.cos(a - w) * r, Math.sin(a - w) * r); ctx.lineTo(Math.cos(a - w * 0.6) * (r + r * 0.2), Math.sin(a - w * 0.6) * (r + r * 0.2)); ctx.lineTo(Math.cos(a + w * 0.6) * (r + r * 0.2), Math.sin(a + w * 0.6) * (r + r * 0.2)); ctx.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1.4; ctx.stroke(); }
    ctx.restore();
  }
  function glowAt(st, x, y, r, col, a) { st.glow(x, y, r, col, a); }

  // ================================================================== PHILOSOPHY
  /* Aristotle — one jar, asked four ways: what is it made of (the clay), what shape makes it this (the drawing), what
     brought it about (the potter's hands at the wheel), what is it for (it pours). */
  model('aristotle', function (st, ctx, K) {
    function jar(cx, by, s) {   // the profile of an amphora standing on (cx, by)
      var P = [[22, -170], [14, -146], [16, -128], [56, -98], [62, -74], [50, -36], [22, -6], [26, 0]];
      ctx.beginPath(); ctx.moveTo(cx - P[0][0] * s, by + P[0][1] * s);
      var i; for (i = 1; i < P.length; i++) ctx.quadraticCurveTo(cx - P[i - 1][0] * s * 1.02, by + (P[i - 1][1] + P[i][1]) / 2 * s, cx - P[i][0] * s, by + P[i][1] * s);
      ctx.lineTo(cx + P[P.length - 1][0] * s, by);
      for (i = P.length - 2; i >= 0; i--) ctx.quadraticCurveTo(cx + P[i + 1][0] * s * 1.02, by + (P[i + 1][1] + P[i][1]) / 2 * s, cx + P[i][0] * s, by + P[i][1] * s);
      ctx.closePath();
    }
    function handles(cx, by, s, col) { ctx.strokeStyle = col; ctx.lineWidth = 6 * s; ctx.lineCap = 'round'; [-1, 1].forEach(function (d) { ctx.beginPath(); ctx.moveTo(cx + d * 16 * s, by - 140 * s); ctx.bezierCurveTo(cx + d * 52 * s, by - 150 * s, cx + d * 62 * s, by - 118 * s, cx + d * 50 * s, by - 102 * s); ctx.stroke(); }); }
    return figure(st, ctx, K, {
      bounds: [-300, -196, 300, 176], hint: 'One jar, four questions — tap each',
      spots: [{ id: 'material-cause', x: -208, y: 96, ly: 130, r: 46, col: '#c98a5a' }, { id: 'formal-cause', x: -196, y: -112, ly: -164, r: 46, col: '#8fd0ff' },
        { id: 'efficient-cause', x: 78, y: 44, lx: 104, ly: 30, al: 'left', r: 40, col: '#ffd166' }, { id: 'final-cause', x: 208, y: 96, ly: 130, r: 46, col: '#7fe0d0' }],
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#241812'], [0.62, '#3a2619'], [0.62, '#2a1a12'], [1, '#150d09']]); },
      draw: function (e) {
        var t = e.t, m = e.act['material-cause'], f = e.act['formal-cause'], ef = e.act['efficient-cause'], fin = e.act['final-cause'], clay = '#b9774a', dark = '#7a4a2c';
        glowAt(st, 0, -40, 260, '#ffb070', 0.16);
        // the bench and the wheel
        ctx.fillStyle = '#1c120c'; ctx.fillRect(-2000, 126, 4000, 2000); ctx.fillStyle = '#4a3122'; ctx.fillRect(-2000, 118, 4000, 9);
        ctx.fillStyle = '#5b4333'; ctx.fillRect(-14, 104, 28, 16);
        var spin = t * (1.2 + ef * 9);
        ctx.fillStyle = '#6d5240'; ctx.beginPath(); ctx.ellipse(0, 104, 96, 15, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8a6b54'; ctx.lineWidth = 2; ctx.stroke();
        for (var k = 0; k < 5; k++) { var a = spin + k * TAU / 5; ctx.strokeStyle = 'rgba(255,220,190,' + (0.18 + ef * 0.3) + ')'; ctx.beginPath(); ctx.moveTo(0, 104); ctx.lineTo(Math.cos(a) * 92, 104 + Math.sin(a) * 13); ctx.stroke(); }
        // the clay it comes from (left) — a heap and a pail
        ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-208, 112, 52, 22, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = K.mix(clay, '#ffffff', m * 0.2); ctx.beginPath(); ctx.moveTo(-256, 118); ctx.bezierCurveTo(-250, 78, -224, 70, -206, 84); ctx.bezierCurveTo(-186, 66, -162, 88, -160, 118); ctx.closePath(); ctx.fill();
        for (k = 0; k < 9; k++) { ctx.fillStyle = 'rgba(60,34,20,.5)'; ctx.beginPath(); ctx.arc(-244 + k * 10, 104 - (k * 37 % 22), 2.2, 0, TAU); ctx.fill(); }
        // the drawing of its form (upper left): the jar as lines and measures on a sheet
        ctx.save(); ctx.translate(-196, -108); ctx.rotate(-0.06);
        ctx.fillStyle = K.mix('#e9dcc0', '#bfe4ff', f * 0.5); st.rr(-56, -70, 112, 132, 4); ctx.fill();
        ctx.strokeStyle = '#3d5a80'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(0, 54); ctx.stroke(); ctx.setLineDash([]);
        jar(0, 50, 0.58); ctx.stroke();
        for (k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-46, -40 + k * 26); ctx.lineTo(-38, -40 + k * 26); ctx.stroke(); }
        ctx.restore();
        // the bowl it pours into (right)
        ctx.fillStyle = '#9a6a48'; ctx.beginPath(); ctx.moveTo(168, 92); ctx.quadraticCurveTo(208, 136, 248, 92); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#6fd6c8'; ctx.globalAlpha = 0.25 + fin * 0.7; ctx.beginPath(); ctx.ellipse(208, 94, 34 * (0.4 + fin * 0.6), 5, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        // the jar itself
        var tilt = fin * 0.72, px = 26, py = 104;
        ctx.save(); ctx.translate(px, py); ctx.rotate(tilt); ctx.translate(-px, -py);
        if (m > 0.02) {   // back to what it is made of: a raw lump on the wheel
          ctx.globalAlpha = m; ctx.fillStyle = clay; ctx.beginPath(); ctx.moveTo(-64, 104); ctx.bezierCurveTo(-70, 40, -30, 10 + Math.sin(t * 2) * 3, 4, 22); ctx.bezierCurveTo(44, 6, 72, 50, 62, 104); ctx.closePath(); ctx.fill();
          for (k = 0; k < 14; k++) { ctx.fillStyle = 'rgba(70,40,24,.45)'; ctx.beginPath(); ctx.arc(-50 + (k * 53 % 100), 96 - (k * 29 % 70), 2.4, 0, TAU); ctx.fill(); }
          ctx.globalAlpha = 1;
        }
        var body = (1 - m) * (1 - f * 0.78);
        if (body > 0.02) {
          ctx.globalAlpha = body; handles(0, 104, 1, dark);
          var g = ctx.createLinearGradient(-62, 0, 62, 0); g.addColorStop(0, '#8e5936'); g.addColorStop(0.35, '#d99a6c'); g.addColorStop(0.7, clay); g.addColorStop(1, '#6f4226');
          jar(0, 104, 1); ctx.fillStyle = g; ctx.fill();
          ctx.save(); jar(0, 104, 1); ctx.clip();
          ctx.fillStyle = '#2c1a10'; ctx.fillRect(-70, 4, 140, 7); ctx.fillRect(-70, 44, 140, 4);                                   // painted bands
          for (k = 0; k < 9; k++) { ctx.beginPath(); ctx.moveTo(-64 + k * 16, 40); ctx.lineTo(-56 + k * 16, 16); ctx.lineTo(-48 + k * 16, 40); ctx.fill(); }
          var sx = ((spin * 22) % 180) - 90; ctx.fillStyle = 'rgba(255,240,220,' + (0.1 + ef * 0.25) + ')'; ctx.fillRect(sx, -80, 16, 190);   // the turning catches the light
          ctx.restore(); ctx.globalAlpha = 1;
        }
        if (f > 0.02) {   // its form alone: outline, axis, proportions
          ctx.globalAlpha = f * (1 - m); ctx.strokeStyle = '#9ad6ff'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 10; jar(0, 104, 1); ctx.stroke();
          ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(0, 110); ctx.stroke(); ctx.setLineDash([]);
          [[-66, 62], [30, 62], [104, 26]].forEach(function (q) { ctx.beginPath(); ctx.moveTo(-q[1] - 12, q[0]); ctx.lineTo(q[1] + 12, q[0]); ctx.moveTo(-q[1] - 12, q[0] - 4); ctx.lineTo(-q[1] - 12, q[0] + 4); ctx.moveTo(q[1] + 12, q[0] - 4); ctx.lineTo(q[1] + 12, q[0] + 4); ctx.stroke(); });
          ctx.globalAlpha = 1;
        }
        ctx.restore();
        // what brought it about: two hands at the turning clay
        var hd = 0.3 + ef * 0.7; ctx.globalAlpha = hd * (1 - fin);
        [-1, 1].forEach(function (d) { var hx = d * (70 - ef * 10 + Math.sin(t * 5) * ef * 2), hy = 40 + Math.sin(t * 2 + d) * 6 * ef; ctx.fillStyle = '#e8b796'; ctx.beginPath(); ctx.ellipse(hx, hy, 15, 24, d * 0.35, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e8b796'; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx + d * 8, hy + 14); ctx.lineTo(hx + d * 62, hy + 74); ctx.stroke(); });
        ctx.globalAlpha = 1;
        if (ef > 0.3 && !K.reduce) for (k = 0; k < 5; k++) { var fa = t * 6 + k * 1.3, fr = 70 + (t * 60 + k * 31) % 46; ctx.fillStyle = 'rgba(217,154,108,' + (1 - (fr - 70) / 46) * ef + ')'; ctx.beginPath(); ctx.arc(Math.cos(fa) * fr, 60 + Math.sin(fa) * fr * 0.3, 2.2, 0, TAU); ctx.fill(); }
        // what it is for: it pours
        if (fin > 0.25) { var mx = px + Math.sin(tilt) * 170 - Math.cos(tilt) * 4, my = py - Math.cos(tilt) * 170;   // where the mouth is once the jar is tipped
          ctx.strokeStyle = 'rgba(120,225,214,' + fin + ')'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + 40, my + 20, 208, 92); ctx.stroke();
          if (!K.reduce) for (k = 0; k < 4; k++) { var u = (t * 1.6 + k * 0.25) % 1; ctx.fillStyle = 'rgba(210,255,250,' + fin + ')'; ctx.beginPath(); ctx.arc(lerp(mx, 208, u) + 20 * Math.sin(u * Math.PI), lerp(my, 92, u * u), 2.4, 0, TAU); ctx.fill(); } }
      }
    });
  });

  /* Kant — what reaches us is taken in through space and time (the two lenses), ordered by the four kinds of category
     (the gears) into an object we can know; reason looks further, towards three things past the edge of experience
     that it can aim at and never reach. */
  model('kant', function (st, ctx, K) {
    var N = 44, seeds = []; for (var i = 0; i < N; i++) seeds.push([(i * 0.6180339) % 1, (i * 0.7548777) % 1, i % 3]);
    var G = [['understanding.quantity', 22, 40, 26], ['understanding.quality', 74, 40, 26], ['understanding.relation', 22, 92, 26], ['understanding.modality', 74, 92, 26]];
    var S = [['reason.god', -70, -168], ['reason.freedom', 60, -184], ['reason.immortality', 190, -168]];
    return figure(st, ctx, K, {
      bounds: [-330, -214, 330, 170], hint: 'Follow what we receive from left to right — tap any part',
      spots: [{ id: 'sensibility', x: -170, y: 18, ly: -8, r: 22 }, { id: 'sensibility.space', x: -204, y: 66, ly: 112, r: 30, col: '#8fd0ff', quiet: true }, { id: 'sensibility.time', x: -136, y: 66, ly: 112, r: 30, col: '#ffd166', quiet: true },
        { id: 'understanding', x: 48, y: 8, ly: -16, r: 20 }].concat(G.map(function (g) { return { id: g[0], x: g[1], y: g[2], lx: g[1] < 40 ? g[1] - 34 : g[1] + 34, ly: g[2], al: g[1] < 40 ? 'right' : 'left', r: 24, col: '#c4a6ff', quiet: true }; }))
        .concat([{ id: 'reason', x: 250, y: -70, lx: 268, ly: -70, al: 'left', r: 28, col: '#ffe9a8' }]).concat(S.map(function (s) { return { id: s[0], x: s[1], y: s[2], ly: s[2] - 22, r: 30, col: '#fff3c4', quiet: true }; })),
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#070a1c'], [0.45, '#14173a'], [1, '#0c0d1f']]); },
      draw: function (e) {
        var t = e.t, A = e.act, sp = A['sensibility.space'] + A.sensibility, ti = A['sensibility.time'] + A.sensibility, un = A.understanding, k;
        // the edge of possible experience
        ctx.strokeStyle = 'rgba(190,200,255,.5)'; ctx.lineWidth = 1.4; ctx.setLineDash([2, 7]); ctx.beginPath(); ctx.ellipse(40, 40, 420, 172, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = '500 10.5px ' + K.FONT; ctx.fillStyle = 'rgba(190,200,255,.6)'; ctx.textAlign = 'center'; ctx.fillText('the edge of experience', -212, -92);
        // the three ideas beyond it, and reason's lines that fade at the edge
        S.forEach(function (s, i) {
          var a = A[s[0]], r = A.reason, on = Math.max(a, r * 0.6), dx = s[1] - 250, dy = s[2] + 82, len = Math.hypot(dx, dy), stop = 0.56;
          var g = ctx.createLinearGradient(250, -82, s[1], s[2]); g.addColorStop(0, 'rgba(255,233,168,' + (0.25 + on * 0.6) + ')'); g.addColorStop(stop, 'rgba(255,233,168,' + (0.1 + on * 0.3) + ')'); g.addColorStop(Math.min(1, stop + 0.12), 'rgba(255,233,168,0)');
          ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(250, -82); ctx.lineTo(s[1], s[2]); ctx.stroke();
          if (!K.reduce) { var u = (t * 0.35 + i * 0.33) % 1 * stop; ctx.fillStyle = 'rgba(255,240,200,' + (1 - u / stop) * (0.4 + on * 0.6) + ')'; ctx.beginPath(); ctx.arc(250 + dx * u, -82 + dy * u, 2.2, 0, TAU); ctx.fill(); }
          glowAt(st, s[1], s[2], 26 + a * 14, '#fff3c4', 0.25 + a * 0.4); star(ctx, s[1], s[2], 5 + a * 2, '#fff7dc', K.reduce ? 0 : Math.sin(t * 2 + i * 2) * 0.5);
        });
        // reason: a tower with a glass turned upward
        ctx.fillStyle = '#2c2f5c'; ctx.beginPath(); ctx.moveTo(232, 150); ctx.lineTo(240, -58); ctx.lineTo(260, -58); ctx.lineTo(268, 150); ctx.closePath(); ctx.fill();
        ctx.fillStyle = K.mix('#5a5fa8', '#ffe9a8', A.reason * 0.6); ctx.save(); ctx.translate(250, -70); ctx.rotate(-0.5 + Math.sin(t * 0.4) * 0.25); st.rr(-9, -34, 18, 46, 4); ctx.fill(); ctx.fillStyle = '#cfd6ff'; ctx.beginPath(); ctx.ellipse(0, -34, 11, 4, 0, 0, TAU); ctx.fill(); ctx.restore();
        // what is there before we take it in: unknown, and without order
        glowAt(st, -300, 66, 60, '#6a5acd', 0.35); ctx.fillStyle = '#1b1838'; ctx.beginPath(); for (k = 0; k <= 16; k++) { var ca = k / 16 * TAU, cr = 34 + Math.sin(ca * 3 + t) * 5; ctx.lineTo(-300 + Math.cos(ca) * cr, 66 + Math.sin(ca) * cr * 0.9); } ctx.fill();
        ctx.font = '700 22px ' + K.FONT; ctx.fillStyle = 'rgba(200,190,255,.7)'; ctx.fillText('?', -300, 74);
        // the stream: wild before the lenses, in lanes after them, one object after the gears
        for (k = 0; k < N; k++) {
          var sd = seeds[k], u = (sd[0] + (K.reduce ? 0 : t * 0.07)) % 1, x = -276 + u * 300, wild = K.clamp((-170 - x) / 100, 0, 1), y = 66 + (sd[2] - 1) * 16 * (1 - wild) + Math.sin(t * 2.2 + sd[1] * 40) * 46 * wild * (0.4 + sd[1]);
          if (x > 8) continue;
          ctx.fillStyle = wild > 0.02 ? 'rgba(200,190,255,' + (0.45 + 0.4 * sd[1]) + ')' : 'rgba(150,220,255,.9)'; ctx.beginPath(); ctx.arc(x, y, wild > 0.02 ? 2.2 : 2.6, 0, TAU); ctx.fill();
        }
        // the two lenses: space gives every thing a place, time gives it a before and after
        ctx.strokeStyle = '#cfd6ff'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(-170, 44, 14, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        [[-204, sp, '#8fd0ff'], [-136, ti, '#ffd166']].forEach(function (L, li) {
          var on = Math.min(1, L[1]); glowAt(st, L[0], 66, 44 + on * 12, L[2], 0.16 + on * 0.3);
          ctx.fillStyle = K.rgba(L[2], 0.12 + on * 0.16); ctx.beginPath(); ctx.arc(L[0], 66, 31, 0, TAU); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.arc(L[0], 66, 30, 0, TAU); ctx.clip(); ctx.strokeStyle = K.rgba(L[2], 0.5 + on * 0.4); ctx.lineWidth = 1;
          if (!li) for (var gI = -3; gI <= 3; gI++) { ctx.beginPath(); ctx.moveTo(L[0] + gI * 10, 30); ctx.lineTo(L[0] + gI * 10, 102); ctx.moveTo(L[0] - 36, 66 + gI * 10); ctx.lineTo(L[0] + 36, 66 + gI * 10); ctx.stroke(); }
          else { for (var m = 0; m < 12; m++) { var ma = m * TAU / 12; ctx.beginPath(); ctx.moveTo(L[0] + Math.cos(ma) * 22, 66 + Math.sin(ma) * 22); ctx.lineTo(L[0] + Math.cos(ma) * 27, 66 + Math.sin(ma) * 27); ctx.stroke(); } ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(L[0], 66); ctx.lineTo(L[0] + Math.cos(t * 1.4 - 1.57) * 20, 66 + Math.sin(t * 1.4 - 1.57) * 20); ctx.moveTo(L[0], 66); ctx.lineTo(L[0] + Math.cos(t * 0.12 - 1.57) * 13, 66 + Math.sin(t * 0.12 - 1.57) * 13); ctx.stroke(); }
          ctx.restore(); ctx.strokeStyle = '#cfd6ff'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(L[0], 66, 31, 0, TAU); ctx.stroke();
        });
        // the understanding: four gears that turn together
        ctx.fillStyle = K.rgba('#3a2f6e', 0.9); st.rr(-14, 4, 124, 124, 16); ctx.fill(); ctx.strokeStyle = K.rgba('#c4a6ff', 0.5 + un * 0.5); ctx.lineWidth = 1.6; ctx.stroke();
        G.forEach(function (g, gi) {
          var a = A[g[0]], dir = (gi === 0 || gi === 3) ? 1 : -1, rot = dir * t * (0.5 + a * 2.2 + un * 0.8) + (dir < 0 ? TAU / 20 : 0);
          glowAt(st, g[1], g[2], 34, '#c4a6ff', a * 0.5); gear(ctx, g[1], g[2], 19, 10, rot, K.mix('#7d63d6', '#ffffff', a * 0.4), '#e6dcff');
          ctx.fillStyle = '#231a4d'; ctx.beginPath(); ctx.arc(g[1], g[2], 10.5, 0, TAU); ctx.fill(); ctx.strokeStyle = ctx.fillStyle = '#efe8ff'; ctx.lineWidth = 1.5;
          if (gi === 0) { for (var q = -1; q <= 1; q++) { ctx.beginPath(); ctx.moveTo(g[1] + q * 4, g[2] - 5); ctx.lineTo(g[1] + q * 4, g[2] + 5); ctx.stroke(); } }                                  // how many
          else if (gi === 1) { ctx.beginPath(); ctx.arc(g[1], g[2], 6, Math.PI / 2, Math.PI * 1.5); ctx.fill(); ctx.beginPath(); ctx.arc(g[1], g[2], 6, 0, TAU); ctx.stroke(); }                      // is / is not
          else if (gi === 2) { ctx.beginPath(); ctx.arc(g[1] - 5, g[2], 2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(g[1] + 5, g[2], 2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(g[1] - 3, g[2]); ctx.lineTo(g[1] + 3, g[2]); ctx.stroke(); }   // this with that
          else { ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.arc(g[1], g[2], 6, 0, Math.PI); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(g[1], g[2], 6, Math.PI, TAU); ctx.stroke(); }  // may be / must be
        });
        // what comes out: an object of experience
        var bob = Math.sin(t * 1.6) * 3, cx = 168, cy = 66 + bob, c = 17; glowAt(st, cx, cy, 44, '#96dcff', 0.3 + un * 0.3);
        ctx.strokeStyle = 'rgba(150,220,255,.7)'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 4]); ctx.lineDashOffset = -t * 12; ctx.beginPath(); ctx.moveTo(112, 66); ctx.lineTo(cx - 24, 66); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#5fb8e6'; ctx.fillRect(cx - c, cy - c + 6, c * 2, c * 2); ctx.fillStyle = '#a5e2ff'; ctx.beginPath(); ctx.moveTo(cx - c, cy - c + 6); ctx.lineTo(cx - c + 10, cy - c - 4); ctx.lineTo(cx + c + 10, cy - c - 4); ctx.lineTo(cx + c, cy - c + 6); ctx.fill();
        ctx.fillStyle = '#3d8fbe'; ctx.beginPath(); ctx.moveTo(cx + c, cy - c + 6); ctx.lineTo(cx + c + 10, cy - c - 4); ctx.lineTo(cx + c + 10, cy + c - 4); ctx.lineTo(cx + c, cy + c + 6); ctx.fill();
        ctx.font = '500 10.5px ' + K.FONT; ctx.fillStyle = 'rgba(190,225,255,.75)'; ctx.textAlign = 'center'; ctx.fillText('an object we can know', cx + 4, 112);
      }
    });
  });


  /* Spinoza — one sea. Every particular thing is a wave of it, keeps itself going as a wave does, rises and falls;
     to see clearly that the wave is the sea is the light, and to move with what one understands is the freedom. */
  model('spinoza', function (st, ctx, K) {
    function sea(x, t) { return 26 + Math.sin(x * 0.021 + t * 0.9) * 10 + Math.sin(x * 0.043 - t * 1.3) * 5; }
    function crest(x, cx, hgt) { var d = (x - cx) / 62; return -hgt * Math.exp(-d * d); }
    var ORDER = ['substance', 'attributes', 'modes', 'conatus', 'affects', 'adequate-ideas', 'freedom'];
    return figure(st, ctx, K, {
      bounds: [-310, -196, 310, 176], hint: 'One sea, many waves — tap from the whole to freedom', order: ORDER,
      spots: [{ id: 'substance', x: -40, y: 128, r: 44, col: '#4fb3d9' }, { id: 'attributes', x: -232, y: -24, ly: -92, r: 40, col: '#ffd166' }, { id: 'modes', x: -92, y: -30, ly: -58, r: 36, col: '#9be4ff' },
        { id: 'conatus', x: 28, y: -4, ly: -32, r: 32, col: '#9be4ff' }, { id: 'affects', x: 132, y: 6, ly: -46, r: 34, col: '#ff9f6b' }, { id: 'adequate-ideas', x: 256, y: -96, ly: -126, r: 34, col: '#fff3c4' }, { id: 'freedom', x: 70, y: -128, ly: -152, r: 36, col: '#ffffff' }],
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#0b1230'], [0.42, '#27306a'], [0.56, '#c9766a'], [0.6, '#f2b27a']]); },
      update: function (dt, e) { var t = e.t, B = e.by; B.modes.y = sea(-92, t) + crest(-92, -92, 58) - 6; B.conatus.x = -10 + ((t * 14) % 90); B.conatus.y = sea(B.conatus.x, t) + crest(B.conatus.x, B.conatus.x, 30) - 6; B.affects.y = sea(132, t) - 18; },
      draw: function (e) {
        var t = e.t, A = e.act, x, k, lit = A['adequate-ideas'], B = e.by;
        // two ways the one whole is understood: two lights rising from the same water
        [[-252, '#7fd4ff', 'extension'], [-212, '#ffd166', 'thought']].forEach(function (c, i) { var g = ctx.createLinearGradient(0, 30, 0, -150); g.addColorStop(0, K.rgba(c[1], 0.5 + A.attributes * 0.4)); g.addColorStop(1, K.rgba(c[1], 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(c[0] - 13, 30); ctx.lineTo(c[0] - 4 + Math.sin(t + i) * 3, -150); ctx.lineTo(c[0] + 4 + Math.sin(t + i) * 3, -150); ctx.lineTo(c[0] + 13, 30); ctx.fill();
          ctx.font = '500 10px ' + K.FONT; ctx.textAlign = 'center'; ctx.fillStyle = K.rgba(c[1], 0.55 + A.attributes * 0.45); ctx.fillText(c[2], c[0] + (i ? 24 : -24), -64); });
        // the light on the rock: understanding causes clearly
        ctx.fillStyle = '#141a33'; ctx.beginPath(); ctx.moveTo(214, 40); ctx.lineTo(232, -10); ctx.lineTo(282, -6); ctx.lineTo(310, 40); ctx.fill();
        ctx.fillStyle = '#e9e4d8'; ctx.beginPath(); ctx.moveTo(246, -8); ctx.lineTo(250, -86); ctx.lineTo(262, -86); ctx.lineTo(266, -8); ctx.fill(); ctx.fillStyle = '#c0483f'; ctx.fillRect(248, -60, 16, 12); ctx.fillStyle = '#2a2f55'; ctx.fillRect(246, -104, 20, 18);
        var ba = Math.PI + Math.sin(t * 0.5) * 0.5 + 0.25, bl = 520; var bg = ctx.createLinearGradient(256, -96, 256 + Math.cos(ba) * bl, -96 + Math.sin(ba) * bl); bg.addColorStop(0, 'rgba(255,243,196,' + (0.35 + lit * 0.5) + ')'); bg.addColorStop(1, 'rgba(255,243,196,0)');
        ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(256, -96); ctx.lineTo(256 + Math.cos(ba - 0.13) * bl, -96 + Math.sin(ba - 0.13) * bl); ctx.lineTo(256 + Math.cos(ba + 0.13) * bl, -96 + Math.sin(ba + 0.13) * bl); ctx.fill();
        glowAt(st, 256, -96, 22 + lit * 14, '#fff3c4', 0.7);
        // freedom: a bird that goes where the wind and its own wings agree
        var bx = 70 + Math.sin(t * 0.5) * 60, by = -128 + Math.sin(t * 1.0) * 10, fl = Math.sin(t * (2 + A.freedom * 2)) * 9; B.freedom.x = bx; B.freedom.y = by;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx - 20, by - fl); ctx.quadraticCurveTo(bx - 8, by - 6 - fl * 0.3, bx, by); ctx.quadraticCurveTo(bx + 8, by - 6 - fl * 0.3, bx + 20, by - fl); ctx.stroke();
        // the sea — and the waves that are nothing but the sea
        var sub = A.substance, waveCol = lit > 0.05 ? K.mix('#2f8fc0', '#3fa7d6', lit) : '#2f8fc0';
        ctx.beginPath(); ctx.moveTo(-2000, 2000);
        for (x = -340; x <= 340; x += 6) ctx.lineTo(x, sea(x, t) + crest(x, -92, 58 + A.modes * 10) + crest(x, B.conatus.x, 30 + A.conatus * 10));
        ctx.lineTo(2000, 2000); ctx.closePath();
        var g2 = ctx.createLinearGradient(0, -30, 0, 190); g2.addColorStop(0, K.mix(waveCol, '#ffffff', 0.12 + sub * 0.18)); g2.addColorStop(0.3, waveCol); g2.addColorStop(1, '#0a2748'); ctx.fillStyle = g2; ctx.fill();
        ctx.strokeStyle = 'rgba(220,245,255,' + (0.5 + lit * 0.4) + ')'; ctx.lineWidth = 2; ctx.beginPath(); for (x = -340; x <= 340; x += 6) ctx.lineTo(x, sea(x, t) + crest(x, -92, 58 + A.modes * 10) + crest(x, B.conatus.x, 30 + A.conatus * 10)); ctx.stroke();
        ctx.fillStyle = '#0d1a36'; ctx.fillRect(-2000, 176, 4000, 2000);
        for (k = 0; k < 7; k++) { var wy = 60 + k * 17, wx = ((k * 97 + t * (8 + k * 2)) % 700) - 350; ctx.strokeStyle = 'rgba(200,235,255,' + (0.12 + sub * 0.25) + ')'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 20, wy - 5, wx + 40, wy); ctx.stroke(); }
        if (sub > 0.05) { ctx.strokeStyle = 'rgba(255,255,255,' + sub * 0.5 + ')'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 6]); ctx.strokeRect(-320, 16, 640, 150); ctx.setLineDash([]); }
        // striving: the wave keeps going
        var cx2 = B.conatus.x, cy2 = B.conatus.y; ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 + A.conatus * 0.4) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx2 + 14, cy2 + 2); ctx.lineTo(cx2 + 40, cy2 + 2); ctx.moveTo(cx2 + 33, cy2 - 4); ctx.lineTo(cx2 + 40, cy2 + 2); ctx.lineTo(cx2 + 33, cy2 + 8); ctx.stroke();
        // feelings: a small boat lifted and let down — more power to act, or less
        var up = Math.cos(132 * 0.021 + t * 0.9) > 0, sy = sea(132, t); ctx.save(); ctx.translate(132, sy); ctx.rotate(Math.cos(132 * 0.021 + t * 0.9) * 0.16);
        ctx.fillStyle = '#5a3420'; ctx.beginPath(); ctx.moveTo(-24, -6); ctx.quadraticCurveTo(0, 12, 24, -6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -40); ctx.stroke(); ctx.fillStyle = K.mix('#e9e4d8', '#ff9f6b', A.affects); ctx.beginPath(); ctx.moveTo(2, -40); ctx.lineTo(2, -12); ctx.lineTo(20, -12); ctx.fill(); ctx.restore();
        ctx.fillStyle = up ? '#9bffb4' : '#ff9f9f'; ctx.globalAlpha = 0.45 + A.affects * 0.55; ctx.beginPath(); if (up) { ctx.moveTo(160, sy - 34); ctx.lineTo(154, sy - 24); ctx.lineTo(166, sy - 24); } else { ctx.moveTo(160, sy - 22); ctx.lineTo(154, sy - 32); ctx.lineTo(166, sy - 32); } ctx.fill(); ctx.globalAlpha = 1;
        // the order of the demonstration: from the whole, step by step, to freedom
        ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.2; ctx.setLineDash([2, 6]); ctx.beginPath(); ORDER.forEach(function (id, i) { var s = B[id]; if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.stroke(); ctx.setLineDash([]);
      }
    });
  });

  /* Hegel — not a circle but a spiral stair: a view, what it leaves out, and a third that keeps what was true in both —
     and that third stands one turn higher, as the first view of the next round. */
  model('hegel', function (st, ctx, K) {
    var R = 128, PITCH = 132, th = 0, target = 0, turnShown = 0, ID = ['position', 'negation', 'sublation'];
    function pt(a, base) { return { x: Math.sin(a) * R, y: -(a - base) / TAU * PITCH + Math.cos(a) * R * 0.3 + 10, z: Math.cos(a) }; }
    var sc = figure(st, ctx, K, {
      bounds: [-250, -196, 250, 176], hint: 'Position → negation → sublation — and up one turn',
      spots: [{ id: 'position', x: 0, y: 0, r: 34, col: '#ffd166' }, { id: 'negation', x: 0, y: 0, r: 34, col: '#8fa8ff' }, { id: 'sublation', x: 0, y: 0, r: 34, col: '#9bffb4' }],
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#120b24'], [1, '#231238']]); },
      onSelect: function (id) { var i = ID.indexOf(id); if (i < 0) return; var turn = Math.floor(target / TAU + 1e-6), cur = Math.round((target - turn * TAU) / (TAU / 3)); if (i < cur) turn++; target = turn * TAU + i * TAU / 3; },   // going back to an earlier stand means the next round
      update: function (dt, e) { th += (target - th) * (K.reduce ? 1 : 0.06); turnShown += (th - turnShown) * (K.reduce ? 1 : 0.08); var base = turnShown, turn = Math.floor(target / TAU + 1e-6); ID.forEach(function (id, i) { var p = pt(turn * TAU + i * TAU / 3, base), s = e.by[id]; s.x = p.x; s.y = p.y; s.lx = p.x + (p.x >= 0 ? 26 : -26); s.ly = p.y; s.al = p.x >= 0 ? 'left' : 'right'; }); },
      draw: function (e) {
        var t = e.t, base = turnShown, a, p, q, k, turn = Math.floor(target / TAU + 1e-6);
        glowAt(st, 0, 20, 260, '#b784ff', 0.14);
        // the axis it winds round, and the height gained
        ctx.strokeStyle = 'rgba(210,190,255,.18)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.moveTo(0, -210); ctx.lineTo(0, 200); ctx.stroke(); ctx.setLineDash([]);
        for (k = -3; k <= 4; k++) { var ty = -(k * TAU - (base % TAU)) / TAU * PITCH + 10, n = Math.floor(base / TAU) + k; if (ty < -200 || ty > 190 || n < 0) continue; ctx.font = '600 10.5px ' + K.FONT; ctx.fillStyle = 'rgba(210,190,255,.55)'; ctx.textAlign = 'left'; ctx.fillText('turn ' + (n + 1), -244, ty + 4); ctx.strokeStyle = 'rgba(210,190,255,.3)'; ctx.beginPath(); ctx.moveTo(-206, ty); ctx.lineTo(-190, ty); ctx.stroke(); }
        // the stair: far side first, then the near side over it
        [0, 1].forEach(function (near) {
          for (a = base - TAU * 1.7; a < base + TAU * 1.7; a += 0.09) { if (a < 0) continue; p = pt(a, base); q = pt(a + 0.1, base); if ((p.z > 0) !== !!near) continue;
            var fade = 1 - Math.min(1, Math.abs(a - base) / (TAU * 1.7)), done = a <= th;
            ctx.strokeStyle = done ? 'rgba(255,220,150,' + (near ? 0.95 : 0.4) * fade + ')' : 'rgba(190,170,255,' + (near ? 0.6 : 0.25) * fade + ')'; ctx.lineWidth = near ? 5 : 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        });
        // the three stands on each turn: a full disc, its hollow, and the two joined
        for (k = turn - 1; k <= turn + 1; k++) { if (k < 0) continue; ID.forEach(function (id, i) {
          p = pt(k * TAU + i * TAU / 3, base); if (p.y < -205 || p.y > 195) return; var cur = k === turn, col = e.by[id].col, r = (cur ? 13 : 9) * (0.8 + 0.2 * p.z), al = cur ? 1 : 0.4;
          ctx.globalAlpha = al; glowAt(st, p.x, p.y, r * 2.6, col, 0.3 + e.act[id] * 0.4 * (cur ? 1 : 0));
          ctx.fillStyle = '#1a0f2c'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.2;
          if (i === 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); }
          else if (i === 1) { ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke(); }
          else { ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, r, Math.PI / 2, Math.PI * 1.5); ctx.fill(); ctx.strokeStyle = '#ffd166'; ctx.beginPath(); ctx.arc(p.x, p.y, r + 4, -Math.PI / 2, Math.PI / 2); ctx.stroke(); }
          ctx.globalAlpha = 1;
        }); }
        // what was kept is carried up: the third stand feeds the first of the next turn
        p = pt(turn * TAU + 2 * TAU / 3, base); q = pt((turn + 1) * TAU, base); ctx.strokeStyle = 'rgba(155,255,180,' + (0.35 + e.act.sublation * 0.6) + ')'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 5]); ctx.lineDashOffset = -t * 14; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(-R * 1.1, (p.y + q.y) / 2, q.x, q.y); ctx.stroke(); ctx.setLineDash([]);
        // the thought that climbs
        p = pt(th, base); glowAt(st, p.x, p.y, 34, '#ffffff', 0.55); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, TAU); ctx.fill();
      }
    });
    return sc;
  });

  /* Heidegger — a clearing. We are always already somewhere: among things we use, with others, come from a place we
     did not choose, pressing on towards what we might be, with the whole of it held in time. */
  model('heidegger', function (st, ctx, K) {
    function pine(x, y, h, col) { ctx.fillStyle = col; for (var i = 0; i < 3; i++) { var w = h * (0.34 - i * 0.07), yy = y - h * (0.28 + i * 0.22); ctx.beginPath(); ctx.moveTo(x - w, yy + h * 0.3); ctx.lineTo(x, yy - h * 0.12); ctx.lineTo(x + w, yy + h * 0.3); ctx.fill(); } ctx.fillRect(x - h * 0.03, y - h * 0.08, h * 0.06, h * 0.1); }
    return figure(st, ctx, K, {
      bounds: [-310, -196, 310, 176], hint: 'A clearing in the woods — tap what is already there',
      spots: [{ id: 'being-in-the-world', x: 0, y: 66, lx: 0, ly: 138, r: 36, col: '#ffe0a3' }, { id: 'care', x: -66, y: 84, lx: -80, ly: 44, r: 30, col: '#ff9f6b' }, { id: 'being-with', x: 138, y: 86, ly: 132, r: 38, col: '#ffd166' },
        { id: 'thrownness', x: -214, y: 80, ly: 122, r: 40, col: '#9fb4d9' }, { id: 'projection', x: 226, y: 22, ly: -6, r: 40, col: '#9bffd0' }, { id: 'temporality', x: 0, y: -150, ly: -176, r: 40, col: '#ffe9a8' }],
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#0d1b2a'], [0.5, '#1f3a4a'], [0.66, '#c98a52'], [0.72, '#3d2f24']]); },
      draw: function (e) {
        var t = e.t, A = e.act, k, world = A['being-in-the-world'];
        // time: where the sun was, is and will be — one arc
        var tm = A.temporality, sa = Math.PI * (1.5 + Math.sin(t * 0.25) * 0.06);
        ctx.strokeStyle = 'rgba(255,233,168,' + (0.3 + tm * 0.5) + ')'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.arc(0, 40, 190, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.setLineDash([]);
        [[1.14, 'was', 0.4], [1.5, 'is', 1], [1.86, 'will be', 0.4]].forEach(function (s, i) { var x = Math.cos(Math.PI * s[0]) * 190, y = 40 + Math.sin(Math.PI * s[0]) * 190; glowAt(st, x, y, i === 1 ? 44 : 24, '#ffe9a8', (i === 1 ? 0.6 : 0.2) + tm * 0.25);
          ctx.fillStyle = 'rgba(255,240,200,' + (s[2] + tm * 0.4) + ')'; ctx.beginPath(); ctx.arc(x, y, i === 1 ? 13 : 8, 0, TAU); ctx.fill(); if (i !== 1) { ctx.strokeStyle = 'rgba(255,240,200,.7)'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
          ctx.font = '500 10px ' + K.FONT; ctx.fillStyle = 'rgba(255,240,200,' + (0.5 + tm * 0.5) + ')'; ctx.textAlign = 'center'; ctx.fillText(s[1], x, y + 26); });
        // the light that falls into the clearing
        var lg = ctx.createLinearGradient(0, -150, 0, 120); lg.addColorStop(0, 'rgba(255,233,168,' + (0.2 + world * 0.25) + ')'); lg.addColorStop(1, 'rgba(255,233,168,0)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-26, -150); ctx.lineTo(26, -150); ctx.lineTo(150, 130); ctx.lineTo(-150, 130); ctx.fill();
        // woods on both sides, darker where we came from
        for (k = 0; k < 9; k++) { pine(-330 + k * 28 + (k % 2) * 6, 44 + (k % 3) * 5, 120 + (k * 37 % 50), k % 2 ? '#0b1a1c' : '#102426'); pine(170 + k * 26, 40 + (k % 3) * 4, 96 + (k * 53 % 44), k % 2 ? '#14302c' : '#193a34'); }
        ctx.fillStyle = '#1c2a20'; ctx.fillRect(-2000, 40, 4000, 2000); ctx.fillStyle = K.rgba('#3f5a36', 0.5 + world * 0.4); ctx.beginPath(); ctx.ellipse(0, 112, 200, 46, 0, 0, TAU); ctx.fill();
        // thrown: the way already walked, out of woods we did not choose
        var th = A.thrownness; ctx.strokeStyle = K.rgba('#9fb4d9', 0.25 + th * 0.6); ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-320, 60); ctx.bezierCurveTo(-240, 70, -160, 120, -30, 116); ctx.stroke();
        for (k = 0; k < 9; k++) { var u = k / 9, fx = -300 + u * 262, fy = 62 + Math.sin(u * 2.6) * 44 + (k % 2) * 5, on = K.clamp(e.since * 3 - k, 0, 1) * th + (1 - th) * 0.35; ctx.fillStyle = 'rgba(210,225,255,' + on * 0.8 + ')'; ctx.beginPath(); ctx.ellipse(fx, fy, 4, 2.2, 0.3, 0, TAU); ctx.fill(); }
        // projection: the ways ahead, and who one might yet be on each
        var pj = A.projection; [[-0.34, 60], [-0.1, 28], [0.14, 2]].forEach(function (f, i) {
          ctx.strokeStyle = K.rgba('#9bffd0', 0.22 + pj * 0.6); ctx.lineWidth = 9 - i; ctx.setLineDash([10, 9]); ctx.lineDashOffset = -t * 16 * (0.3 + pj); ctx.beginPath(); ctx.moveTo(30, 112); ctx.bezierCurveTo(110, 100 + i * 6, 170, 70 + f[0] * 60, 300, f[1]); ctx.stroke(); ctx.setLineDash([]);
          ctx.globalAlpha = 0.25 + pj * 0.6; person(ctx, 226 + i * 22, f[1] + 34 - i * 4, 30 - i * 5, '#9bffd0', { arms: 0.3, stride: Math.sin(t * 3 + i) * pj }); ctx.globalAlpha = 1; });
        // being-with: others, at their fire
        var bw = A['being-with']; glowAt(st, 138, 96, 50 + bw * 20 + Math.sin(t * 7) * 3, '#ffb347', 0.35 + bw * 0.3); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(130, 104); ctx.quadraticCurveTo(138, 78 + Math.sin(t * 9) * 4, 146, 104); ctx.fill();
        person(ctx, 108, 108, 40, '#e8d6b8', { arms: 0.25 + bw * 0.5 }); person(ctx, 168, 110, 44, '#d9c4a3', { arms: 0.2, armR: 0.3 + bw * 0.6 * (0.5 + 0.5 * Math.sin(t * 5)) });
        // things at hand: a bench, a hammer, a lamp — and care, the threads that tie us to them
        ctx.fillStyle = '#5a3d28'; ctx.fillRect(-98, 96, 56, 6); ctx.fillRect(-94, 102, 5, 16); ctx.fillRect(-51, 102, 5, 16); ctx.fillStyle = '#b9bcc4'; ctx.fillRect(-88, 88, 16, 8); ctx.fillStyle = '#7a5235'; ctx.fillRect(-82, 80, 4, 16);
        glowAt(st, -56, 88, 20, '#ffcf7a', 0.6); ctx.fillStyle = '#ffcf7a'; ctx.fillRect(-59, 84, 6, 10);
        var cr = A.care; [[-78, 90], [-56, 86], [108, 78], [168, 78], [226, 40]].forEach(function (p, i) { ctx.strokeStyle = 'rgba(255,159,107,' + (0.2 + cr * 0.7) * (0.6 + 0.4 * Math.sin(t * 2 + i)) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 74); ctx.quadraticCurveTo((p[0]) / 2, 40, p[0], p[1]); ctx.stroke(); });
        // the one who is there
        glowAt(st, 0, 80, 50, '#ffe0a3', 0.25 + world * 0.3); person(ctx, 0, 114, 60, '#fff3dc', { arms: 0.25, armR: 0.35 });
      }
    });
  });

  /* Plato — the divided line as the way out of the cave: shadows on the wall, the things that cast them by the fire,
     what can be reasoned out in the daylight, and the sun by which everything is seen. */
  model('plato', function (st, ctx, K) {
    var P = { eikasia: [-214, 128], pistis: [-112, 122], dianoia: [118, -14], noesis: [214, -16] }, pos = { x: -214, y: 128 }, lvl = 0;
    var L = ['eikasia', 'pistis', 'dianoia', 'noesis'];
    return figure(st, ctx, K, {
      bounds: [-312, -200, 312, 176], hint: 'Climb out of the cave — tap each stage of the way',
      spots: [{ id: 'eikasia', x: -274, y: 70, lx: -292, ly: 4, al: 'left', r: 44, col: '#9aa0b8' }, { id: 'pistis', x: -104, y: 84, ly: 42, r: 40, col: '#ff9f43' }, { id: 'dianoia', x: 132, y: -64, ly: -92, r: 42, col: '#8fd0ff' }, { id: 'noesis', x: 246, y: -148, lx: 204, ly: -170, al: 'right', r: 46, col: '#fff3b0', quiet: true }],
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#6fb7e8'], [0.5, '#bfe3f5'], [0.62, '#e9f3e2']]); },
      onSelect: function (id) { var i = L.indexOf(id); if (i >= 0) lvl = i; },
      update: function () { var tg = P[L[lvl]], k = K.reduce ? 1 : 0.035; pos.x += (tg[0] - pos.x) * k; var u = K.clamp((pos.x + 214) / 428, 0, 1); pos.y = pos.x < -70 ? lerp(128, 122, K.clamp((pos.x + 214) / 144, 0, 1)) : pos.x < 70 ? lerp(122, -12, (pos.x + 70) / 140) : -14; },
      draw: function (e) {
        var t = e.t, A = e.act, k, fl = K.reduce ? 0 : Math.sin(t * 11) * 0.5 + Math.sin(t * 7.3) * 0.5;
        // the sun, by which everything outside is seen
        var su = A.noesis; glowAt(st, 246, -148, 150 + su * 40, '#fff3b0', 0.55 + su * 0.3); ctx.fillStyle = '#fff8d6'; ctx.beginPath(); ctx.arc(246, -148, 26 + su * 4, 0, TAU); ctx.fill();
        for (k = 0; k < 14; k++) { var ra = k * TAU / 14 + t * 0.15; ctx.strokeStyle = 'rgba(255,244,190,' + (0.5 + su * 0.4) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(246 + Math.cos(ra) * 36, -148 + Math.sin(ra) * 36); ctx.lineTo(246 + Math.cos(ra) * (50 + su * 16 + Math.sin(t * 2 + k) * 4), -148 + Math.sin(ra) * (50 + su * 16)); ctx.stroke(); }
        // daylight country: a pool, and what can be worked out there
        ctx.fillStyle = '#7fae6a'; ctx.fillRect(60, -12, 2000, 2000); ctx.fillStyle = '#5c8a50'; for (k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(90 + k * 44, -12, 14 + (k * 7 % 9), Math.PI, 0); ctx.fill(); }
        ctx.fillStyle = '#9ad3ee'; ctx.beginPath(); ctx.ellipse(150, 26, 62, 14, 0, 0, TAU); ctx.fill();
        var di = A.dianoia; ctx.strokeStyle = K.rgba('#1f5f8a', 0.75 + di * 0.25); ctx.lineWidth = 2 + di; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(100, -44); ctx.lineTo(128, -92); ctx.lineTo(156, -44); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(176, -66, 18, 0, TAU); ctx.stroke();
        ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(128, -92); ctx.lineTo(128, -44); ctx.moveTo(176, -66); ctx.lineTo(194, -66); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = 0.35; ctx.strokeStyle = '#1f5f8a'; ctx.beginPath(); ctx.moveTo(108, 22); ctx.lineTo(128, 34); ctx.lineTo(148, 22); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(176, 26, 14, 5, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
        // the rock, and the cave inside it
        ctx.fillStyle = '#3a2c25'; ctx.beginPath(); ctx.moveTo(-2000, -2000); ctx.lineTo(-40, -2000); ctx.lineTo(-10, -120); ctx.lineTo(40, -60); ctx.lineTo(76, -12); ctx.lineTo(2000, -12); ctx.lineTo(2000, 2000); ctx.lineTo(-2000, 2000); ctx.fill();
        ctx.fillStyle = '#7fae6a'; ctx.fillRect(76, -12, 2000, 8);
        ctx.fillStyle = '#17110f'; ctx.beginPath(); ctx.moveTo(-296, 150); ctx.lineTo(-296, 18); ctx.quadraticCurveTo(-200, -30, -80, 30); ctx.lineTo(30, -52); ctx.lineTo(74, -12); ctx.lineTo(-40, 132); ctx.lineTo(-60, 150); ctx.closePath(); ctx.fill();
        // daylight falling a little way in
        var dl = ctx.createLinearGradient(60, -30, -60, 120); dl.addColorStop(0, 'rgba(255,248,214,.5)'); dl.addColorStop(1, 'rgba(255,248,214,0)'); ctx.fillStyle = dl; ctx.beginPath(); ctx.moveTo(30, -52); ctx.lineTo(74, -12); ctx.lineTo(-40, 132); ctx.lineTo(-80, 120); ctx.fill();
        // the fire, and the figures carried along the low wall in front of it
        var pi = A.pistis; glowAt(st, -84, 112, 110 + fl * 8 + pi * 20, '#ff9f43', 0.42 + pi * 0.2);
        ctx.fillStyle = '#ff7b2e'; ctx.beginPath(); ctx.moveTo(-98, 134); ctx.quadraticCurveTo(-84, 86 + fl * 6, -70, 134); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(-91, 134); ctx.quadraticCurveTo(-84, 106 - fl * 4, -77, 134); ctx.fill();
        ctx.fillStyle = '#2b201a'; ctx.fillRect(-176, 118, 62, 18);
        [['bird', -166], ['jar', -146], ['horse', -126]].forEach(function (o, i) { var ox = o[1] + Math.sin(t * 0.6) * 6, oy = 104 + Math.sin(t * 2 + i) * 2; ctx.strokeStyle = '#6b5544'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ox, 118); ctx.lineTo(ox, oy); ctx.stroke(); ctx.fillStyle = K.mix('#8a6a50', '#ffcf9a', pi * 0.6);
          if (i === 0) { ctx.beginPath(); ctx.ellipse(ox, oy - 4, 8, 4, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(ox - 2, oy - 6); ctx.lineTo(ox + 4, oy - 14); ctx.lineTo(ox + 6, oy - 5); ctx.fill(); }
          else if (i === 1) { ctx.beginPath(); ctx.ellipse(ox, oy - 5, 5, 7, 0, 0, TAU); ctx.fill(); ctx.fillRect(ox - 2, oy - 15, 4, 5); }
          else { ctx.fillRect(ox - 8, oy - 9, 16, 6); ctx.fillRect(ox + 5, oy - 15, 4, 8); ctx.fillRect(ox - 7, oy - 4, 2, 5); ctx.fillRect(ox + 5, oy - 4, 2, 5); } });
        // the wall of shadows the prisoners take for the world
        var ei = A.eikasia; ctx.fillStyle = K.rgba('#6a5a4c', 0.5 + ei * 0.3 + fl * 0.04); ctx.beginPath(); ctx.moveTo(-296, 18); ctx.quadraticCurveTo(-262, 10, -244, 26); ctx.lineTo(-244, 150); ctx.lineTo(-296, 150); ctx.fill();
        ctx.fillStyle = 'rgba(10,8,8,' + (0.6 + ei * 0.3) + ')'; var sw = 1.25 + fl * 0.05;
        ctx.beginPath(); ctx.ellipse(-272, 52, 11 * sw, 5 * sw, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-274, 50); ctx.lineTo(-266, 38); ctx.lineTo(-263, 51); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-270, 84, 6 * sw, 9 * sw, 0, 0, TAU); ctx.fill(); ctx.fillRect(-280, 110, 20 * sw, 8); ctx.fillRect(-264, 102, 5, 10);
        // the prisoners, facing the wall
        for (k = 0; k < 3; k++) { var px = -232 + k * 18; ctx.fillStyle = '#4a3b33'; ctx.beginPath(); ctx.arc(px, 122, 5, 0, TAU); ctx.fill(); ctx.fillRect(px - 5, 127, 10, 16); ctx.strokeStyle = '#8a8f9c'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, 140); ctx.lineTo(px + 14, 148); ctx.stroke(); }
        // the one who gets up and goes
        var outside = pos.x > 70; glowAt(st, pos.x, pos.y - 20, 30, outside ? '#fff8d6' : '#ffcf9a', 0.5);
        person(ctx, pos.x, pos.y, 36, outside ? '#2a3a55' : '#f0d9b5', { arms: lvl === 3 ? 0.2 + su * 0.8 : 0.2, stride: Math.abs(P[L[lvl]][0] - pos.x) > 3 ? Math.sin(t * 9) : 0, lean: pos.x > -70 && pos.x < 70 ? 0.25 : 0 });
        // the line itself, divided in four, along the bottom
        var x0 = -250, w = 500; ctx.lineCap = 'butt'; L.forEach(function (id, i) { var seg = [0.14, 0.24, 0.27, 0.35], s0 = seg.slice(0, i).reduce(function (a, b) { return a + b; }, 0); ctx.strokeStyle = K.rgba(e.by[id].col, 0.5 + A[id] * 0.5); ctx.lineWidth = 5 + A[id] * 3; ctx.beginPath(); ctx.moveTo(x0 + s0 * w + 2, 164); ctx.lineTo(x0 + (s0 + seg[i]) * w - 2, 164); ctx.stroke(); });
      }
    });
  });

  /* Schopenhauer — the world we see is a painted veil; under it one blind, restless striving pushes at everything.
     Art is the place where it falls still for a moment; compassion sees that the striving under you is the one under me. */
  model('schopenhauer', function (st, ctx, K) {
    return figure(st, ctx, K, {
      bounds: [-304, -196, 304, 176], hint: 'Above: how the world appears. Below: what drives it', light: true,
      spots: [{ id: 'representation', x: 20, y: -128, ly: -168, r: 46, col: '#bfe3f5' }, { id: 'will', x: 0, y: 104, ly: 146, r: 60, col: '#ff5a4a' }, { id: 'art', x: 196, y: -70, ly: -128, r: 44, col: '#ffd166' }, { id: 'compassion', x: -182, y: -28, ly: -112, r: 44, col: '#ffb3c7' }],
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#1a0b10'], [1, '#2a0d12']]); },
      draw: function (e) {
        var t = e.t, A = e.act, k, x, wl = A.will, calm = A.art, cp = A.compassion, rep = A.representation;
        function still(xx) { var d = (xx - 196) / 110; return 1 - (0.55 + calm * 0.45) * Math.exp(-d * d); }   // the will is quiet under the picture
        function edge(xx) { return 4 + (Math.sin(xx * 0.05 + t * 2.2) * 9 + Math.sin(xx * 0.13 - t * 3.1) * 5) * still(xx) * (0.7 + wl * 0.8); }
        // the will: tongues that rise and never arrive
        glowAt(st, 0, 120, 320, '#ff3b2f', 0.22 + wl * 0.2);
        for (k = 0; k < 34; k++) { x = -330 + k * 20 + Math.sin(k * 3.1) * 6; var s = still(x), hgt = (60 + (k * 37 % 50) + Math.sin(t * (1.6 + (k % 5) * 0.3) + k) * 26 * (0.6 + wl)) * (0.35 + 0.65 * s);
          var g = ctx.createLinearGradient(0, 176, 0, 176 - hgt); g.addColorStop(0, 'rgba(120,10,16,.95)'); g.addColorStop(1, K.rgba(k % 3 ? '#ff5a4a' : '#ff9a3c', 0.75));
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 13, 176); ctx.quadraticCurveTo(x - 9 + Math.sin(t * 2 + k) * 8 * s, 176 - hgt * 0.6, x + Math.sin(t * 2.6 + k * 1.7) * 12 * s, 176 - hgt); ctx.quadraticCurveTo(x + 9 + Math.sin(t * 2 + k) * 8 * s, 176 - hgt * 0.6, x + 13, 176); ctx.fill(); }
        ctx.fillStyle = '#3a060a'; ctx.fillRect(-2000, 176, 4000, 2000);
        // compassion: two lives above, one root below
        ctx.strokeStyle = K.rgba('#ffb3c7', 0.35 + cp * 0.65); ctx.lineWidth = 3 + cp * 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-206, 6); ctx.bezierCurveTo(-206, 60, -186, 70, -182, 110); ctx.moveTo(-158, 6); ctx.bezierCurveTo(-158, 60, -178, 70, -182, 110); ctx.moveTo(-182, 110); ctx.lineTo(-182, 150); ctx.stroke(); glowAt(st, -182, 110, 26 + cp * 16, '#ffb3c7', 0.3 + cp * 0.4);
        // the veil: the world as it appears, tidy and lit
        ctx.beginPath(); ctx.moveTo(-2000, -2000); ctx.lineTo(2000, -2000); ctx.lineTo(2000, edge(340)); for (x = 340; x >= -340; x -= 8) ctx.lineTo(x, edge(x)); ctx.lineTo(-2000, edge(-340)); ctx.closePath();
        var vg = ctx.createLinearGradient(0, -196, 0, 10); vg.addColorStop(0, K.mix('#9fc9e6', '#ffffff', rep * 0.25)); vg.addColorStop(1, K.mix('#e9dcc6', '#ffffff', rep * 0.2)); ctx.fillStyle = vg; ctx.fill();
        ctx.save(); ctx.clip(); for (k = 0; k < 22; k++) { x = -330 + k * 32 + Math.sin(t * 0.8 + k) * 3; ctx.fillStyle = 'rgba(60,70,110,.07)'; ctx.fillRect(x, -200, 9, 240); }                               // the folds of the cloth
        ctx.strokeStyle = '#3d4a6b'; ctx.fillStyle = '#3d4a6b'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.arc(-70, -140, 16, 0, TAU); ctx.stroke(); for (k = 0; k < 8; k++) { var a = k * TAU / 8; ctx.beginPath(); ctx.moveTo(-70 + Math.cos(a) * 22, -140 + Math.sin(a) * 22); ctx.lineTo(-70 + Math.cos(a) * 28, -140 + Math.sin(a) * 28); ctx.stroke(); }   // a sun
        ctx.beginPath(); ctx.moveTo(-330, -20); ctx.quadraticCurveTo(-120, -62, 60, -24); ctx.quadraticCurveTo(200, -56, 330, -22); ctx.stroke();                                                               // hills
        ctx.strokeRect(26, -64, 34, 30); ctx.beginPath(); ctx.moveTo(22, -64); ctx.lineTo(43, -84); ctx.lineTo(64, -64); ctx.stroke(); ctx.strokeRect(38, -50, 9, 16);                                             // a house
        ctx.beginPath(); ctx.moveTo(104, -34); ctx.lineTo(104, -62); ctx.stroke(); ctx.beginPath(); ctx.arc(104, -74, 15, 0, TAU); ctx.stroke();                                                                    // a tree
        person(ctx, -206, 2, 44, '#3d4a6b', { arms: 0.2, armR: 0.2 + cp * 0.5 }); person(ctx, -158, 2, 44, '#3d4a6b', { arms: 0.2 + cp * 0.5, armR: 0.2 });
        // art: a picture one can simply look at
        ctx.fillStyle = '#c99a2e'; st.rr(160, -112, 72, 62, 3); ctx.fill(); ctx.fillStyle = '#20324f'; ctx.fillRect(167, -105, 58, 48); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(208, -90, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#3a5a7a'; ctx.beginPath(); ctx.moveTo(167, -57); ctx.lineTo(186, -80); ctx.lineTo(204, -64); ctx.lineTo(225, -57); ctx.fill();
        person(ctx, 142, 2, 44, '#3d4a6b', { arms: 0.15 });
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.beginPath(); for (x = -340; x <= 340; x += 8) ctx.lineTo(x, edge(x)); ctx.stroke();
        if (calm > 0.05) { ctx.strokeStyle = 'rgba(255,209,102,' + calm * 0.7 + ')'; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.arc(196, 30, 80, 0.15, Math.PI - 0.15); ctx.stroke(); ctx.setLineDash([]); ctx.font = '500 10.5px ' + K.FONT; ctx.fillStyle = 'rgba(255,225,160,' + calm + ')'; ctx.textAlign = 'center'; ctx.fillText('here it is quiet', 196, 96); }
      }
    });
  });

  /* Nietzsche — three changes of the spirit: the camel kneels to be loaded and carries it into the desert; the lion
     says no to the dragon whose every scale reads "thou shalt"; the child begins: a wheel that rolls of itself. */
  model('nietzsche', function (st, ctx, K) {
    return figure(st, ctx, K, {
      bounds: [-312, -190, 312, 176], hint: 'Camel, lion, child — tap each change',
      spots: [{ id: 'camel', x: -208, y: 40, ly: 132, r: 60, col: '#e0b070' }, { id: 'lion', x: -6, y: 52, ly: 132, r: 60, col: '#ffb347' }, { id: 'child', x: 214, y: 70, ly: 132, r: 56, col: '#ffe9a8' }],
      backdrop: function (w, h, e) { var d = e.act.child, n = e.act.lion; sky(ctx, w, h, [[0, K.mix(K.mix('#1b1840', '#5a2a1a', n), '#7ec8f0', d)], [0.58, K.mix(K.mix('#6a4a6a', '#e07a3a', n), '#ffe9c0', d)], [0.6, '#d9a066']]); },
      draw: function (e) {
        var t = e.t, A = e.act, k, cm = A.camel, li = A.lion, ch = A.child;
        // the sun comes up behind the child
        glowAt(st, 250, 96, 150, '#fff3b0', 0.35 + ch * 0.4); ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(250, 100 - ch * 24, 30, 0, TAU); ctx.fill();
        // dunes
        ctx.fillStyle = '#c98f52'; ctx.beginPath(); ctx.moveTo(-2000, 2000); ctx.lineTo(-2000, 100); for (k = -340; k <= 340; k += 20) ctx.lineTo(k, 98 + Math.sin(k * 0.012) * 12); ctx.lineTo(2000, 100); ctx.lineTo(2000, 2000); ctx.fill();
        ctx.fillStyle = '#b57b42'; ctx.beginPath(); ctx.moveTo(-2000, 2000); ctx.lineTo(-2000, 122); for (k = -340; k <= 340; k += 20) ctx.lineTo(k, 122 + Math.sin(k * 0.02 + 2) * 8); ctx.lineTo(2000, 122); ctx.lineTo(2000, 2000); ctx.fill();
        for (k = 0; k < 22; k++) { ctx.fillStyle = 'rgba(90,56,26,.35)'; ctx.beginPath(); ctx.ellipse(-300 + k * 27, 112 + (k % 2) * 4, 3, 1.6, 0, 0, TAU); ctx.fill(); }
        // the camel: knees bent under everything it has agreed to carry
        var bob = K.reduce ? 0 : Math.sin(t * (2 + cm * 2)) * (1 + cm * 2), cx = -208, cy = 60 + bob, c1 = '#b98550', c2 = '#8f6238';
        ctx.strokeStyle = c2; ctx.lineWidth = 7; ctx.lineCap = 'round'; [-34, -18, 20, 36].forEach(function (lx, i) { var sw = Math.sin(t * (2 + cm * 2) + i * 1.6) * (4 + cm * 5); ctx.beginPath(); ctx.moveTo(cx + lx, cy + 14); ctx.lineTo(cx + lx + sw * 0.4, cy + 34); ctx.lineTo(cx + lx + sw, 108); ctx.stroke(); });
        ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(cx, cy, 50, 22, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(cx - 6, cy - 18, 20, 18, 0, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = c1; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(cx + 42, cy - 6); ctx.quadraticCurveTo(cx + 62, cy - 14, cx + 60, cy - 46 + cm * 12); ctx.stroke(); ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(cx + 68, cy - 48 + cm * 12, 14, 8, 0.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1a0e'; ctx.beginPath(); ctx.arc(cx + 70, cy - 50 + cm * 12, 1.8, 0, TAU); ctx.fill();
        [[-30, -40, 26, 20, '#6b4a8a'], [0, -44, 24, 22, '#8a3a3a'], [-16, -64, 28, 20, '#3a5a8a'], [-8, -84 - cm * 2, 20, 18, '#5a6a3a'], [-22, -100 - cm * 4, 22, 14, '#8a6a2a']].forEach(function (b, i) { if (i > 2 && cm < 0.02 && i > 3) return; ctx.fillStyle = b[4]; st.rr(cx + b[0] - b[2] / 2, cy + b[1] - b[3] / 2 + Math.sin(t * 3 + i) * cm, b[2], b[3], 3); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke(); });
        ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 44, cy - 6); ctx.lineTo(cx - 30, cy - 104); ctx.moveTo(cx + 18, cy - 6); ctx.lineTo(cx - 8, cy - 104); ctx.stroke();
        // the dragon of "thou shalt", and the lion that says no to it
        var dx = 74, dy = 30; ctx.strokeStyle = '#7a5a12'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(dx + 60, 104); ctx.bezierCurveTo(dx + 70, 40, dx + 10, 50, dx + 16, dy - 30); ctx.stroke();
        for (k = 0; k < 9; k++) { var u = k / 8, sx = dx + 60 + (16 - 60) * u + Math.sin(u * 3.1) * 22, sy = 100 + (dy - 30 - 100) * u, fall = li * K.clamp(e.since * 1.6 - k * 0.12, 0, 1), gl = K.reduce ? 0.8 : 0.6 + 0.4 * Math.sin(t * 4 + k);
          ctx.save(); ctx.translate(sx + fall * (20 + k * 6), sy + fall * fall * (120 - sy)); ctx.rotate(Math.PI / 4 + fall * 3); ctx.globalAlpha = 1 - fall * 0.6; ctx.fillStyle = K.rgba('#ffd24a', gl); ctx.fillRect(-7, -7, 14, 14); ctx.strokeStyle = '#8a6a12'; ctx.lineWidth = 1; ctx.strokeRect(-7, -7, 14, 14); ctx.restore(); }
        ctx.globalAlpha = 1; ctx.fillStyle = '#8a6a12'; ctx.beginPath(); ctx.ellipse(dx + 12, dy - 40, 18, 12, -0.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff3b2f'; ctx.beginPath(); ctx.arc(dx + 6, dy - 44, 2.6, 0, TAU); ctx.fill();
        ctx.font = '700 9.5px ' + K.FONT; ctx.fillStyle = 'rgba(255,220,120,' + (0.7 - li * 0.5) + ')'; ctx.textAlign = 'center'; ctx.fillText('thou shalt', dx + 44, dy - 58);
        var lx = -30, ly = 74, roar = li * (0.6 + 0.4 * Math.sin(t * 14)), lc = '#d98a2e';
        ctx.strokeStyle = '#a8651c'; ctx.lineWidth = 8; [-26, -12, 14, 26].forEach(function (q) { ctx.beginPath(); ctx.moveTo(lx + q, ly + 10); ctx.lineTo(lx + q + (q > 0 ? 4 : -2), 108); ctx.stroke(); });
        ctx.fillStyle = lc; ctx.beginPath(); ctx.ellipse(lx, ly, 40, 18, -0.08 - li * 0.1, 0, TAU); ctx.fill();
        ctx.strokeStyle = lc; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(lx - 38, ly - 2); ctx.quadraticCurveTo(lx - 64, ly - 30 - Math.sin(t * 3) * 6, lx - 50, ly - 44); ctx.stroke();
        var hx = lx + 40, hy = ly - 22 - li * 6; ctx.fillStyle = '#8a4a12'; for (k = 0; k < 14; k++) { var ma = k * TAU / 14; ctx.beginPath(); ctx.arc(hx + Math.cos(ma) * (20 + roar * 3), hy + Math.sin(ma) * (20 + roar * 3), 8, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#e8a040'; ctx.beginPath(); ctx.arc(hx, hy, 16, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1a0e'; ctx.beginPath(); ctx.arc(hx + 5, hy - 4, 2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx + 10, hy + 6, 3 + roar * 4, 2 + roar * 6, 0, 0, TAU); ctx.fill();
        if (li > 0.3 && !K.reduce) for (k = 0; k < 3; k++) { var rr = ((t * 60 + k * 26) % 78); ctx.strokeStyle = 'rgba(255,240,200,' + (1 - rr / 78) * li + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx + 12, hy + 4, 14 + rr, -0.6, 0.6); ctx.stroke(); }
        // the child and the wheel that rolls of itself
        var wx = 196 + (K.reduce ? 0 : Math.sin(t * 0.8) * 16 * (0.3 + ch)), wr = 22, wa = wx / wr; glowAt(st, wx, 86, 46, '#ffe9a8', 0.25 + ch * 0.4);
        ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(wx, 86, wr, 0, TAU); ctx.stroke(); ctx.lineWidth = 1.6; for (k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(wx, 86); ctx.lineTo(wx + Math.cos(wa + k * TAU / 6) * wr, 86 + Math.sin(wa + k * TAU / 6) * wr); ctx.stroke(); }
        person(ctx, wx + 38, 108, 34, '#fff8e8', { arms: 0.5 + ch * 0.5, stride: Math.sin(t * 6) * (0.3 + ch * 0.7), lean: -0.12 });
        // from one to the next
        ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 6]); [[-150, -70], [50, 150]].forEach(function (s) { ctx.beginPath(); ctx.moveTo(s[0], -36); ctx.quadraticCurveTo((s[0] + s[1]) / 2, -70, s[1], -36); ctx.stroke(); }); ctx.setLineDash([]);
      }
    });
  });

  /* Bacon — learning as one tree: the mind is the trunk, and its three powers are the boughs — memory bears history,
     imagination bears poetry, reason bears philosophy. */
  model('bacon', function (st, ctx, K) {
    var B = [['memory-history', -150, -30, '#f0b24a', [['memory-history.natural-history', -238, -92], ['memory-history.civil-history', -140, -128]]],
      ['imagination-poetry', 0, -84, '#f08fb0', [['imagination-poetry.narrative', -66, -166], ['imagination-poetry.dramatic', 0, -186], ['imagination-poetry.allegorical', 66, -166]]],
      ['reason-philosophy', 150, -30, '#5fd0c0', [['reason-philosophy.divine', 128, -132], ['reason-philosophy.natural', 214, -116], ['reason-philosophy.human', 250, -40]]]];
    var spots = []; B.forEach(function (b) { spots.push({ id: b[0], x: b[1], y: b[2], ly: b[2] + 26, r: 30, col: b[3], max: 26 }); b[4].forEach(function (l) { spots.push({ id: l[0], x: l[1], y: l[2], ly: l[2] - 30, r: 30, col: b[3], quiet: true }); }); });
    function limb(x0, y0, x1, y1, w, col, bend) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + (bend || 0), (y0 + y1) / 2 + 14, x1, y1); ctx.stroke(); }
    return figure(st, ctx, K, {
      bounds: [-306, -214, 306, 176], hint: 'One trunk, three boughs — tap a bough or its leaves', spots: spots,
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#0f1f2e'], [0.7, '#274536'], [0.86, '#3a2e1f'], [1, '#1f170f']]); },
      draw: function (e) {
        var t = e.t, A = e.act, g = e.intro, k;
        glowAt(st, 0, -60, 300, '#ffe9a8', 0.12);
        ctx.fillStyle = '#2a2015'; ctx.fillRect(-2000, 128, 4000, 2000);
        for (k = -2; k <= 2; k++) limb(0, 132, k * 46, 168, 7 - Math.abs(k), '#4a3622', k * 6);   // roots
        ctx.font = '600 10.5px ' + K.FONT; ctx.fillStyle = 'rgba(240,220,190,.7)'; ctx.textAlign = 'center'; ctx.fillText('the mind', 0, 158);
        limb(0, 136, 0, 20, 26, '#5a4129', 0); limb(0, 60, 0, 20 - 20 * g, 20, '#6a4e33', 0);
        B.forEach(function (b, bi) {
          var on = A[b[0]], any = on; b[4].forEach(function (l) { any = Math.max(any, A[l[0]]); });
          var bx = lerp(0, b[1], g), by = lerp(30, b[2], g);
          limb(0, 30, bx, by, 15, K.mix('#6a4e33', b[3], any * 0.45), bi === 1 ? 0 : (bi ? 30 : -30));
          b[4].forEach(function (l, li) {
            var a = Math.max(A[l[0]], on * 0.7), lx = lerp(bx, l[1], g), ly = lerp(by, l[2], g), sway = K.reduce ? 0 : Math.sin(t * 1.2 + li + bi * 2) * 3;
            limb(bx, by, lx + sway, ly, 7, K.mix('#6a4e33', b[3], a * 0.5), 0);
            if (a > 0.05 && !K.reduce) { var u = (t * 0.7 + li * 0.3) % 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lerp(bx, lx, u), lerp(by, ly, u) + 14 * Math.sin(u * Math.PI) * 0.5, 2.2, 0, TAU); ctx.fill(); }
            glowAt(st, lx, ly, 46 + a * 18, b[3], 0.18 + a * 0.4);
            for (var q = 0; q < 16; q++) { var la = q * 2.399 + li, lr = 8 + (q * 13 % 26), px = lx + sway + Math.cos(la) * lr, py = ly + Math.sin(la) * lr * 0.8 + Math.sin(t * 1.6 + q) * 1.5;
              ctx.fillStyle = K.mix(q % 3 ? '#3f7a45' : '#5aa05a', b[3], a * 0.55); ctx.save(); ctx.translate(px, py); ctx.rotate(la); ctx.beginPath(); ctx.ellipse(0, 0, 8 * g, 4 * g, 0, 0, TAU); ctx.fill(); ctx.restore(); }
            if (a > 0.3) for (q = 0; q < 3; q++) { ctx.fillStyle = b[3]; ctx.beginPath(); ctx.arc(lx + sway + (q - 1) * 12, ly + 10 + (q % 2) * 6, 4.5 * a, 0, TAU); ctx.fill(); }   // fruit
          });
          // what each power is: an hourglass, a feather, a pair of compasses
          glowAt(st, bx, by, 30 + on * 12, b[3], 0.3 + on * 0.4); ctx.fillStyle = '#1b1510'; ctx.beginPath(); ctx.arc(bx, by, 16, 0, TAU); ctx.fill(); ctx.strokeStyle = b[3]; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
          if (bi === 0) { ctx.beginPath(); ctx.moveTo(bx - 6, by - 8); ctx.lineTo(bx + 6, by - 8); ctx.lineTo(bx - 6, by + 8); ctx.lineTo(bx + 6, by + 8); ctx.closePath(); ctx.stroke(); }
          else if (bi === 1) { ctx.beginPath(); ctx.moveTo(bx - 7, by + 8); ctx.quadraticCurveTo(bx - 2, by - 12, bx + 8, by - 9); ctx.quadraticCurveTo(bx + 6, by + 2, bx - 7, by + 8); ctx.stroke(); }
          else { ctx.beginPath(); ctx.moveTo(bx, by - 9); ctx.lineTo(bx - 6, by + 8); ctx.moveTo(bx, by - 9); ctx.lineTo(bx + 6, by + 8); ctx.stroke(); ctx.beginPath(); ctx.arc(bx, by - 9, 2, 0, TAU); ctx.stroke(); }
        });
      }
    });
  });

  /* Stoicism — the inner citadel. Inside the wall is what is up to me: my judgment, my choice. Outside is the weather
     of the world. Four towers hold the wall: wisdom, courage, justice, temperance. */
  model('stoicism', function (st, ctx, K) {
    var T = [['wisdom', -78, -40], ['courage', 78, -40], ['justice', 78, 96], ['temperance', -78, 96]], R = 104, CY = 28;
    return figure(st, ctx, K, {
      bounds: [-306, -196, 306, 176], hint: 'Inside the wall: what is up to you. Outside: the weather',
      spots: [{ id: 'up-to-me', x: 0, y: CY, ly: CY + 44, r: 44, col: '#ffd166' }, { id: 'not-up-to-me', x: -226, y: -118, ly: -150, r: 60, col: '#9fb4d9' }].concat(T.map(function (q) { return { id: q[0], x: q[1], y: q[2] - 10, lx: q[1] + (q[1] < 0 ? -32 : 32), ly: q[2] - 10, al: q[1] < 0 ? 'right' : 'left', r: 30, col: '#ffe9a8', quiet: true }; })),
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#0c1220'], [0.6, '#1e2a40'], [1, '#101726']]); },
      draw: function (e) {
        var t = e.t, A = e.act, k, storm = 0.55 + A['not-up-to-me'] * 0.45, me = A['up-to-me'];
        // the weather: rain, wind, a far flash — all of it outside
        var fl = K.reduce ? 0 : Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 7.3) - 0.86) * 7 * storm; if (fl > 0) { ctx.fillStyle = 'rgba(200,220,255,' + fl * 0.5 + ')'; ctx.fillRect(-2000, -2000, 4000, 4000); ctx.strokeStyle = 'rgba(255,255,255,' + fl + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-236, -200); ctx.lineTo(-250, -150); ctx.lineTo(-226, -146); ctx.lineTo(-246, -96); ctx.stroke(); }
        for (k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(60,72,100,' + (0.5 + storm * 0.3) + ')'; ctx.beginPath(); ctx.ellipse(-280 + k * 140 + Math.sin(t * 0.2 + k) * 20, -158 + (k % 2) * 16, 96, 26, 0, 0, TAU); ctx.fill(); }
        for (k = 0; k < 70; k++) { var rx = ((k * 61 + t * 240 * storm) % 760) - 380, ry = ((k * 97 + t * 420 * storm) % 420) - 210; if (Math.hypot(rx, ry - CY) < R + 6) continue; ctx.strokeStyle = 'rgba(170,195,235,' + (0.25 + storm * 0.4) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 13); ctx.stroke(); }
        ctx.fillStyle = '#16233a'; ctx.beginPath(); ctx.moveTo(-2000, 2000); ctx.lineTo(-2000, 150); for (k = -340; k <= 340; k += 12) ctx.lineTo(k, 150 + Math.sin(k * 0.05 + t * 2 * storm) * 6 * storm); ctx.lineTo(2000, 150); ctx.lineTo(2000, 2000); ctx.fill();
        if (!K.reduce) for (k = 0; k < 4; k++) { var u = (t * 0.35 * storm + k * 0.25) % 1, a0 = Math.PI * (0.9 + k * 0.1), sx = Math.cos(a0) * (R + 150 - u * 130), sy = CY + Math.sin(a0) * (R + 150 - u * 130) * 0.8; ctx.strokeStyle = 'rgba(190,210,245,' + (1 - u) * 0.6 + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a0) * 22, sy + Math.sin(a0) * 18); ctx.stroke(); if (u > 0.9) { ctx.strokeStyle = 'rgba(255,233,168,' + (u - 0.9) * 8 + ')'; ctx.beginPath(); ctx.arc(Math.cos(a0) * R, CY + Math.sin(a0) * R * 0.8, 10, 0, TAU); ctx.stroke(); } }
        // the ground inside: still and lit
        glowAt(st, 0, CY, R + 30 + me * 30, '#ffd166', 0.3 + me * 0.3);
        ctx.fillStyle = K.mix('#3a3324', '#5a4a2c', me); ctx.beginPath(); ctx.ellipse(0, CY, R, R * 0.8, 0, 0, TAU); ctx.fill();
        // the wall
        ctx.strokeStyle = '#b9ae98'; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(0, CY, R, R * 0.8, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#8f8572'; ctx.lineWidth = 1.2; for (k = 0; k < 40; k++) { var wa = k * TAU / 40; ctx.beginPath(); ctx.moveTo(Math.cos(wa) * (R - 6), CY + Math.sin(wa) * (R - 6) * 0.8); ctx.lineTo(Math.cos(wa) * (R + 6), CY + Math.sin(wa) * (R + 6) * 0.8); ctx.stroke(); }
        // the flame that is mine to keep
        var f2 = K.reduce ? 0 : Math.sin(t * 9) * 2; ctx.fillStyle = '#8f8572'; ctx.fillRect(-9, CY + 2, 18, 16); ctx.fillStyle = '#ff9f43'; ctx.beginPath(); ctx.moveTo(-10, CY + 2); ctx.quadraticCurveTo(0, CY - 34 - me * 10 + f2, 10, CY + 2); ctx.fill(); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.moveTo(-5, CY + 2); ctx.quadraticCurveTo(0, CY - 18 - me * 6 - f2, 5, CY + 2); ctx.fill();
        // the four towers and what each stands for
        T.forEach(function (q, i) {
          var a = A[q[0]], x = q[1], y = q[2]; glowAt(st, x, y - 20, 40 + a * 16, '#ffe9a8', a * 0.5);
          ctx.fillStyle = K.mix('#a79c86', '#fff3d0', a * 0.6); ctx.fillRect(x - 15, y - 44, 30, 50); for (k = -1; k <= 1; k++) ctx.fillRect(x - 17 + (k + 1) * 12, y - 52, 9, 9);
          ctx.strokeStyle = ctx.fillStyle = '#3a3324'; ctx.lineWidth = 1.8; var cy = y - 20;
          if (i === 0) { ctx.beginPath(); ctx.moveTo(x - 9, cy); ctx.quadraticCurveTo(x, cy - 8, x + 9, cy); ctx.quadraticCurveTo(x, cy + 8, x - 9, cy); ctx.stroke(); ctx.beginPath(); ctx.arc(x, cy, 2.6, 0, TAU); ctx.fill(); }                    // an eye that sees things as they are
          else if (i === 1) { ctx.beginPath(); ctx.moveTo(x - 8, cy - 8); ctx.lineTo(x + 8, cy - 8); ctx.lineTo(x + 8, cy + 1); ctx.quadraticCurveTo(x, cy + 11, x - 8, cy + 1); ctx.closePath(); ctx.stroke(); }                              // a shield
          else if (i === 2) { ctx.beginPath(); ctx.moveTo(x, cy - 9); ctx.lineTo(x, cy + 8); ctx.moveTo(x - 9, cy - 5); ctx.lineTo(x + 9, cy - 5); ctx.stroke(); ctx.beginPath(); ctx.arc(x - 9, cy, 4, 0, Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 9, cy, 4, 0, Math.PI); ctx.stroke(); }   // scales
          else { ctx.beginPath(); ctx.moveTo(x - 7, cy - 7); ctx.lineTo(x + 7, cy - 7); ctx.lineTo(x + 4, cy + 3); ctx.lineTo(x - 4, cy + 3); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 5, cy - 2); ctx.lineTo(x + 5, cy - 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, cy + 3); ctx.lineTo(x, cy + 8); ctx.stroke(); }   // a cup filled to its measure
        });
      }
    });
  });

  /* The Great Learning — order grows outward from a cultivated person: four steps taken inwardly are the roots, the
     person is the trunk, and family, state and the world are the rings that spread from it. Each step lights all before it. */
  model('confucian-life', function (st, ctx, K) {
    var ID = ['investigating-things', 'extending-knowledge', 'sincere-intention', 'rectifying-the-heart', 'cultivating-the-self', 'regulating-the-family', 'governing-the-state', 'bringing-peace-to-the-world'];
    var RT = [[0, 166], [-34, 132], [30, 100], [-12, 70]], RG = [66, 124, 186], GY = 46, lvl = -1, lit = 0;
    return figure(st, ctx, K, {
      bounds: [-306, -206, 306, 190], hint: 'From the root upward and outward — each step rests on the one before', order: ID,
      spots: RT.map(function (p, i) { return { id: ID[i], x: p[0], y: p[1], lx: p[0] + (i % 2 ? -18 : 18), ly: p[1], al: i % 2 ? 'right' : 'left', r: 22, col: '#f0c27a' }; })
        .concat([{ id: ID[4], x: 0, y: 6, lx: 26, ly: 6, al: 'left', r: 26, col: '#fff3dc' }]).concat(RG.map(function (r, i) { return { id: ID[5 + i], x: 0, y: GY - r, ly: GY - r - 20, r: 26, max: 34, col: ['#ffb38a', '#e8566c', '#8fd0ff'][i] }; })),
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#101a30'], [0.58, '#2b3550'], [0.62, '#3a2c20'], [1, '#17110c']]); },
      onSelect: function (id) { lvl = ID.indexOf(id); },
      update: function () { lit += (lvl + 1 - lit) * (K.reduce ? 1 : 0.06); },
      draw: function (e) {
        var t = e.t, A = e.act, k;
        function on(i) { return K.clamp(lit - i, 0, 1); }
        ctx.fillStyle = '#231a12'; ctx.fillRect(-2000, GY, 4000, 2000); ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2000, GY); ctx.lineTo(2000, GY); ctx.stroke();
        // the rings: family, state, all under heaven
        RG.forEach(function (r, i) { var a = on(5 + i), col = ['#ffb38a', '#e8566c', '#8fd0ff'][i];
          ctx.fillStyle = K.rgba(col, 0.05 + a * 0.12); ctx.beginPath(); ctx.arc(0, GY, r, Math.PI, 0); ctx.fill();
          ctx.strokeStyle = K.rgba(col, 0.35 + a * 0.65); ctx.lineWidth = 1.6 + a * 2; ctx.beginPath(); ctx.arc(0, GY, r + (K.reduce ? 0 : Math.sin(t * 1.4 - i) * 2 * a), Math.PI, 0); ctx.stroke(); });
        // a house, a city gate, the sun over everything
        var a5 = on(5), a6 = on(6), a7 = on(7);
        ctx.globalAlpha = 0.45 + a5 * 0.55; ctx.fillStyle = '#ffcfae'; ctx.fillRect(-52, GY - 20, 22, 20); ctx.beginPath(); ctx.moveTo(-56, GY - 20); ctx.lineTo(-41, GY - 34); ctx.lineTo(-26, GY - 20); ctx.fill(); person(ctx, 34, GY, 18, '#ffcfae', {}); person(ctx, 46, GY, 13, '#ffcfae', {});
        ctx.globalAlpha = 0.45 + a6 * 0.55; ctx.fillStyle = '#e89aa6'; [-104, 84].forEach(function (x) { ctx.fillRect(x, GY - 30, 20, 30); ctx.fillRect(x - 4, GY - 38, 28, 8); }); ctx.fillRect(-84, GY - 22, 168, 0); ctx.strokeStyle = '#e89aa6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-112, GY - 40); ctx.quadraticCurveTo(-94, GY - 50, -76, GY - 40); ctx.moveTo(76, GY - 40); ctx.quadraticCurveTo(94, GY - 50, 112, GY - 40); ctx.stroke();
        ctx.globalAlpha = 0.45 + a7 * 0.55; glowAt(st, 130, -110, 40 + a7 * 20, '#ffe9a8', 0.4); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(130, -110, 12, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#cfe6ff'; ctx.lineWidth = 2; [[-130, -96], [-104, -118], [-150, -124]].forEach(function (b, i) { var fl = Math.sin(t * 3 + i) * 4; ctx.beginPath(); ctx.moveTo(b[0] - 9, b[1] - fl); ctx.quadraticCurveTo(b[0], b[1] + 3, b[0] + 9, b[1] - fl); ctx.stroke(); });
        ctx.globalAlpha = 1;
        // the roots: four steps taken within
        var prev = [0, GY + 8]; RT.slice().reverse().forEach(function (p, ri) { var i = 3 - ri, a = on(i); ctx.strokeStyle = K.mix('#5a4630', '#f0c27a', a); ctx.lineWidth = 7 - ri; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.quadraticCurveTo((prev[0] + p[0]) / 2 + (i % 2 ? 14 : -14), (prev[1] + p[1]) / 2, p[0], p[1]); ctx.stroke(); prev = p; });
        RT.forEach(function (p, i) { var a = on(i); glowAt(st, p[0], p[1], 20 + a * 12, '#f0c27a', 0.15 + a * 0.5); ctx.fillStyle = K.mix('#5a4630', '#ffe0a8', a); ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#231a12'; ctx.font = '700 9px ' + K.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), p[0], p[1] + 0.5); });
        // the person: the trunk everything else grows from
        var a4 = on(4); glowAt(st, 0, 14, 44 + a4 * 20, '#fff3dc', 0.25 + a4 * 0.4); person(ctx, 0, GY, 62, K.mix('#bba98c', '#fff8e8', a4), { arms: 0.15 });
        if (!K.reduce && lit > 0.5) { var u = (t * 0.25) % 1, lim = lit / 8; if (u < lim) { var seg = u * 8, yy = seg < 4 ? lerp(166, GY, seg / 4) : GY - (seg - 4) / 4 * 186; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, yy, 3, 0, TAU); ctx.fill(); } }
      }
    });
  });

  /* Existential — no signpost says which way. The paths ahead are open (freedom); the footprints behind are mine
     (responsibility); the mask is put down (authenticity); the figure draws its own shape among the stars (meaning);
     and others stand at crossroads of their own. */
  model('existential-life', function (st, ctx, K) {
    var ST = [[-10, -150], [42, -168], [84, -138], [56, -104], [4, -112]];
    return figure(st, ctx, K, {
      bounds: [-306, -200, 306, 176], hint: 'A crossroads with no signpost — tap what is there',
      spots: [{ id: 'freedom', x: 84, y: 44, ly: 16, r: 46, col: '#9bffd0' }, { id: 'responsibility', x: -178, y: 112, ly: 142, r: 44, col: '#ffd166' }, { id: 'authenticity', x: -62, y: 126, ly: 152, r: 28, col: '#ff9f6b' },
        { id: 'meaning', x: 40, y: -136, ly: -186, r: 54, col: '#fff3c4' }, { id: 'others', x: 224, y: 84, ly: 132, r: 44, col: '#8fd0ff' }],
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#05060f'], [0.55, '#14183a'], [0.6, '#1a1c2c'], [1, '#0b0c14']]); },
      draw: function (e) {
        var t = e.t, A = e.act, k, fr = A.freedom, rs = A.responsibility, au = A.authenticity, mn = A.meaning, ot = A.others;
        for (k = 0; k < 60; k++) { var sx = ((k * 0.618) % 1) * 680 - 340, sy = -200 + ((k * 0.754) % 1) * 230; ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.5 * Math.abs(Math.sin(t * 0.8 + k))) + ')'; ctx.fillRect(sx, sy, 1.6, 1.6); }
        // meaning: not found written in the sky — drawn there
        var drawn = mn > 0.02 ? K.clamp(e.since * 0.9, 0, 5) : 0;
        ST.forEach(function (s, i) { star(ctx, s[0], s[1], 3.4 + mn * 1.4, '#fff3c4', K.reduce ? 0 : Math.sin(t * 2 + i) * 0.4); var j = (i + 1) % 5, p = K.clamp(drawn - i, 0, 1) * mn; if (p > 0) { ctx.strokeStyle = 'rgba(255,243,196,.9)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(lerp(s[0], ST[j][0], p), lerp(s[1], ST[j][1], p)); ctx.stroke(); } });
        if (mn > 0.3) { ctx.strokeStyle = 'rgba(255,243,196,' + mn * 0.5 + ')'; ctx.setLineDash([2, 5]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-4, 44); ctx.lineTo(ST[4][0], ST[4][1]); ctx.stroke(); ctx.setLineDash([]); }
        ctx.fillStyle = '#12131f'; ctx.fillRect(-2000, 58, 4000, 2000);
        // the ways ahead, all of them open
        [[-0.9, -40], [-0.45, 20], [0, 90], [0.45, 190], [0.9, 320]].forEach(function (p, i) { ctx.strokeStyle = K.rgba('#9bffd0', 0.18 + fr * 0.6); ctx.lineWidth = 12 - Math.abs(i - 2) * 2; ctx.lineCap = 'round'; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -t * 14 * fr; ctx.beginPath(); ctx.moveTo(0, 112); ctx.quadraticCurveTo(20 + p[0] * 30, 84, p[1], 60); ctx.stroke(); ctx.setLineDash([]); });
        ctx.strokeStyle = '#6b6f8a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(52, 104); ctx.lineTo(52, 60); ctx.stroke(); ctx.fillStyle = '#4a4e68'; ctx.fillRect(40, 56, 34, 13); ctx.font = '500 9px ' + K.FONT; ctx.fillStyle = 'rgba(200,205,230,.5)'; ctx.textAlign = 'center'; ctx.fillText('—', 57, 66);   // the signpost says nothing
        // the way already taken: mine
        for (k = 0; k < 11; k++) { var fx = -300 + k * 26, fy = 128 - k * 1.3 + (k % 2) * 6, a = K.clamp(0.25 + rs * (K.reduce ? 1 : K.clamp(e.since * 4 - (10 - k) * 0.3, 0, 1)), 0, 1); ctx.fillStyle = K.rgba('#ffd166', a); ctx.beginPath(); ctx.ellipse(fx, fy, 5, 2.6, -0.2, 0, TAU); ctx.fill(); }
        // the mask, put down
        ctx.save(); ctx.translate(-62, 128); ctx.rotate(-0.3); ctx.fillStyle = K.mix('#8a8fa6', '#ffd0b8', au); ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#12131f'; ctx.beginPath(); ctx.arc(-5, -1, 2.2, 0, TAU); ctx.arc(5, -1, 2.2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#12131f'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 2, 5, 0.2, Math.PI - 0.2); ctx.stroke(); ctx.restore();
        // others, each with a light and a crossroads
        [[204, 96, 34], [244, 90, 30], [276, 100, 26]].forEach(function (o, i) { glowAt(st, o[0] + 9, o[1] - o[2] * 0.5, 22 + ot * 10, '#8fd0ff', 0.3 + ot * 0.4); person(ctx, o[0], o[1], o[2], '#b9c6e6', { arms: 0.2, armR: 0.45 }); ctx.strokeStyle = K.rgba('#8fd0ff', 0.25 + ot * 0.5); ctx.lineWidth = 3; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(o[0] - 14 + i * 14, o[1] - 34); ctx.moveTo(o[0], o[1]); ctx.lineTo(o[0] + 20, o[1] - 30); ctx.stroke(); ctx.setLineDash([]); });
        // the one who has to choose, with a lamp
        glowAt(st, 12, 76, 60 + au * 20, '#ffe0a3', 0.35 + au * 0.25); person(ctx, -4, 114, 62, '#fff3dc', { arms: 0.2, armR: mn > 0.3 ? 0.95 : 0.45 }); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(10, mn > 0.3 ? 52 : 84, 4, 0, TAU); ctx.fill();
      }
    });
  });

  /* The Way — water. It starts high, goes round the rock without forcing it, and gathers low where everything grows.
     The block is left uncarved, the pine grows as it grows, and the two halves keep turning into each other. */
  model('taoist-life', function (st, ctx, K) {
    function river(u) { var x = lerp(-250, 120, u) + Math.sin(u * 7) * 46, y = lerp(-110, 118, u * u * 0.4 + u * 0.6); return [x, y]; }
    return figure(st, ctx, K, {
      bounds: [-306, -200, 306, 176], hint: 'Follow the water — tap along the way', light: true,
      spots: [{ id: 'tao', x: -222, y: -108, ly: -136, r: 40, col: '#9be4ff' }, { id: 'wu-wei', x: -92, y: -6, lx: -64, ly: -32, al: 'left', r: 36, col: '#bfe9ff' }, { id: 'yin-and-yang', x: 196, y: -128, ly: -78, r: 44, col: '#ffffff', quiet: true },
        { id: 'pu', x: -214, y: 92, ly: 128, r: 36, col: '#d9b38a' }, { id: 'ziran', x: 246, y: 0, ly: 60, r: 44, col: '#8fd9a0' }, { id: 'de', x: 118, y: 128, ly: 158, r: 44, col: '#7fd4c8' }],
      backdrop: function (w, h) { sky(ctx, w, h, [[0, '#dfe8e4'], [0.5, '#c5d6cf'], [1, '#9fb7ad']]); },
      draw: function (e) {
        var t = e.t, A = e.act, k, u, p;
        // far hills in mist
        [['#b3c7bf', -70, 200], ['#93aea4', -30, 150], ['#7a988c', 10, 110]].forEach(function (m, i) { ctx.fillStyle = m[0]; ctx.beginPath(); ctx.moveTo(-2000, 2000); ctx.lineTo(-2000, m[1] + 60); for (k = -360; k <= 360; k += 30) ctx.lineTo(k, m[1] - Math.abs(Math.sin(k * 0.008 + i * 1.7)) * m[2] * 0.6 + 40); ctx.lineTo(2000, m[1] + 60); ctx.lineTo(2000, 2000); ctx.fill(); });
        ctx.fillStyle = '#5f8072'; ctx.fillRect(-2000, 60, 4000, 2000);
        // the two that turn into each other
        var yy = A['yin-and-yang'], R = 30; ctx.save(); ctx.translate(196, -128); ctx.rotate(t * (0.25 + yy * 0.8)); glowAt(st, 0, 0, 50 + yy * 16, '#ffffff', 0.5);
        ctx.fillStyle = '#f7f7f2'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); ctx.fillStyle = '#1c2422'; ctx.beginPath(); ctx.arc(0, 0, R, -Math.PI / 2, Math.PI / 2); ctx.arc(0, R / 2, R / 2, Math.PI / 2, -Math.PI / 2, true); ctx.arc(0, -R / 2, R / 2, Math.PI / 2, -Math.PI / 2); ctx.fill();
        ctx.fillStyle = '#f7f7f2'; ctx.beginPath(); ctx.arc(0, R / 2, 4.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#1c2422'; ctx.beginPath(); ctx.arc(0, -R / 2, 4.5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1c2422'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.restore();
        // the low place where the water gathers, and what grows round it
        var de = A.de; ctx.fillStyle = K.mix('#4f9aa0', '#7fd4c8', de * 0.6); ctx.beginPath(); ctx.ellipse(124, 132, 120, 30, 0, 0, TAU); ctx.fill(); for (k = 0; k < 3; k++) { var rr = ((t * 14 + k * 30) % 90); ctx.strokeStyle = 'rgba(255,255,255,' + (1 - rr / 90) * (0.25 + de * 0.5) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(124, 132, rr, rr * 0.25, 0, 0, TAU); ctx.stroke(); }
        for (k = 0; k < 12; k++) { var gx = 20 + k * 19, gh = 14 + (k * 7 % 12) + de * 10; ctx.strokeStyle = '#2f5a3c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, 160 + (k % 3) * 3); ctx.quadraticCurveTo(gx + Math.sin(t * 1.5 + k) * 4, 160 - gh * 0.5, gx + Math.sin(t * 1.5 + k) * 7, 160 - gh); ctx.stroke(); }
        // the river
        var tao = A.tao, ww = A['wu-wei']; ctx.lineCap = 'round'; ctx.strokeStyle = K.mix('#5aa9c4', '#9be4ff', tao * 0.6); ctx.lineWidth = 22; ctx.beginPath(); for (u = 0; u <= 1.001; u += 0.02) { p = river(u); if (u) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); } ctx.stroke();
        for (k = 0; k < 16; k++) { u = (k / 16 + (K.reduce ? 0 : t * 0.07)) % 1; p = river(u); var q = river(Math.min(1, u + 0.02)), off = ((k % 3) - 1) * 6, dx = Math.abs(p[0] + 92) < 26 && Math.abs(p[1] + 6) < 26 ? (off >= 0 ? 12 : -12) : 0; ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + tao * 0.4) + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(p[0] + off + dx, p[1]); ctx.lineTo(q[0] + off + dx, q[1]); ctx.stroke(); }
        glowAt(st, -222, -108, 30 + tao * 16, '#ffffff', 0.5);
        // the rock: the water does not fight it
        p = [-92, -4]; glowAt(st, p[0], p[1], 34 + ww * 14, '#bfe9ff', ww * 0.5); ctx.fillStyle = '#4a5a55'; ctx.beginPath(); ctx.moveTo(p[0] - 15, p[1] + 9); ctx.quadraticCurveTo(p[0] - 14, p[1] - 14, p[0] + 2, p[1] - 12); ctx.quadraticCurveTo(p[0] + 17, p[1] - 8, p[0] + 14, p[1] + 9); ctx.fill();
        [-1, 1].forEach(function (d) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + ww * 0.5) + ')'; ctx.lineWidth = 1.6; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 18; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 22); ctx.quadraticCurveTo(p[0] + d * 26, p[1] - 4, p[0] + d * 4, p[1] + 20); ctx.stroke(); ctx.setLineDash([]); });
        // the uncarved block — the chisel lies beside it, unused
        var pu = A.pu; glowAt(st, -214, 92, 40, '#d9b38a', pu * 0.5); ctx.fillStyle = K.mix('#a67c52', '#d9b38a', pu); st.rr(-246, 70, 64, 40, 5); ctx.fill(); ctx.strokeStyle = 'rgba(70,45,25,.5)'; ctx.lineWidth = 1.2; for (k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-242, 78 + k * 8); ctx.quadraticCurveTo(-214, 74 + k * 8 + (k % 2) * 5, -186, 78 + k * 8); ctx.stroke(); }
        ctx.strokeStyle = '#59605e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-176, 112); ctx.lineTo(-150, 106); ctx.stroke();
        // a pine that grew as it grew, and a crane
        var zr = A.ziran; ctx.strokeStyle = '#3a2f24'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(262, 62); ctx.bezierCurveTo(250, 30, 276, 14, 248, -22); ctx.stroke(); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(258, 18); ctx.quadraticCurveTo(232, 14, 214, 24); ctx.stroke();
        [[248, -30, 34], [212, 20, 22], [278, 4, 20]].forEach(function (c, i) { ctx.fillStyle = K.mix('#2f5a3c', '#5fae72', zr * 0.6); ctx.beginPath(); ctx.ellipse(c[0] + Math.sin(t + i) * 2, c[1], c[2], c[2] * 0.42, 0, 0, TAU); ctx.fill(); });
        var cx = 60 + Math.sin(t * 0.3) * 120, cy = -60 + Math.sin(t * 0.7) * 8, fl = Math.sin(t * 2.4) * 8; ctx.strokeStyle = '#f7f7f2'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(cx - 18, cy - fl); ctx.quadraticCurveTo(cx - 6, cy - 4, cx, cy); ctx.quadraticCurveTo(cx + 6, cy - 4, cx + 18, cy - fl); ctx.stroke();
      }
    });
  });

  // END MODELS
  return { ids: ids, figure: figure };
});
