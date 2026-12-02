/* Cognitive Toolkit · a picture for each thinking model (registers 'tk:<model id>' scenes with MinestFxStage).
   A thinking model is a procedure of steps. Its picture is the idea of the model drawn as one scene, with a beacon on
   each step; the scene is drawn from what has been entered so far (a list with three items draws three things), so it
   fills in as the steps are worked. Nothing here stores or invents content: only counts, choices and whether a step
   is filled are read. Needs ../knowledge/fxstage.js and ../knowledge/fxmodels.js (the `figure`). */
(function (root) {
  'use strict';
  var FX = root.MinestFxStage, FM = root.MinestFxModels;
  if (!FX || !FM || !FM.figure) return;
  var F = FM.figure, sky = F.sky, person = F.person, star = F.star, gear = F.gear, lerp = F.lerp, TAU = Math.PI * 2, ids = [];
  /** tk(id, cfg): cfg as for `figure`, with spots keyed by step id; cfg.draw(e, I, d) gets the inputs reader and a pen */
  function tk(id, cfg) {
    ids.push(id);
    FX.model('tk:' + id, function (st, ctx, K) {
      var raw = function () { return (st.opt.inputs && st.opt.inputs()) || {}; };
      var I = {
        v: function (k) { return raw()[k]; },
        has: function (k) { var v = raw()[k]; return Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.keys(v).length > 0 : !!String(v == null ? '' : v).trim(); },
        n: function (k, max, min) { var v = raw()[k], c = Array.isArray(v) ? v.length : 0; return Math.max(min || 0, Math.min(max || 8, c)); },
        on: function (k, opt) { var v = raw()[k]; return Array.isArray(v) ? v.indexOf(opt) >= 0 : v === opt; },
        idx: function (k) { var v = raw()[k], s = st.by[k]; if (v == null || !s || !s.options) return -1; for (var i = 0; i < s.options.length; i++) if (s.options[i][0] === v) return i; return -1; },
        frac: function (k) { var s = st.by[k], i = I.idx(k); return i < 0 || !s.options || s.options.length < 2 ? -1 : i / (s.options.length - 1); }
      };
      var d = {   // a small pen
        node: function (x, y, r, col, a, fill) { st.glow(x, y, r * 2.2, col, 0.18 + (a || 0) * 0.4); ctx.fillStyle = fill || '#101624'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2 + (a || 0) * 2; ctx.stroke(); },
        arrow: function (x0, y0, x1, y1, col, w, dash, bend) { var mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + (bend || 0), ang = Math.atan2(y1 - my, x1 - mx); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w || 2; ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my + (bend || 0), x1, y1); ctx.stroke(); ctx.setLineDash([]); ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-9, -6); ctx.lineTo(-9, 6); ctx.fill(); ctx.restore(); },
        text: function (s, x, y, size, col, weight, align) { ctx.font = (weight || 600) + ' ' + (size || 11) + 'px ' + K.FONT; ctx.fillStyle = col || 'rgba(255,255,255,.75)'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); },
        ground: function (y, col, top) { ctx.fillStyle = col; ctx.fillRect(-2000, y, 4000, 2000); if (top) { ctx.fillStyle = top; ctx.fillRect(-2000, y - 3, 4000, 6); } }
      };
      var c2 = {}; Object.keys(cfg).forEach(function (k) { c2[k] = cfg[k]; });
      c2.bounds = cfg.bounds || [-312, -204, 312, 180];
      c2.spots = cfg.spots.map(function (s) { var o = {}; Object.keys(s).forEach(function (k) { o[k] = s[k]; }); if (o.ly == null && o.lx == null) o.ly = o.y + (o.below === false ? -26 : 26); o.max = o.max || 22; if (o.quiet == null) o.quiet = true; return o; });
      c2.draw = function (e) { cfg.draw(e, I, d, st, ctx, K); };
      if (cfg.sky) c2.backdrop = function (w, h) { sky(ctx, w, h, cfg.sky); };
      return F(st, ctx, K, c2);
    });
  }

  // ================================================================== CAUSE
  /* Cause and effect — A, then B. Did A do it? The ghosts are the other stories: a third thing behind both, the arrow
     running the other way, plain chance; and the one sure test, a hand on A's switch. */
  tk('causal-analysis', {
    hint: 'A came first. Did A do it? Tap each check', sky: [[0, '#0e1524'], [1, '#172236']],
    spots: [{ id: 'claim', x: 0, y: 30 }, { id: 'checks', x: 0, y: -120, below: false }, { id: 'alternatives', x: 150, y: 128 }, { id: 'evidence', x: -230, y: 120 }, { id: 'verdict', x: 252, y: -120, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, ch = A.checks;
      d.node(-150, 30, 34, '#8fd0ff', A.claim); d.text('A', -150, 30, 22, '#cfe9ff', 800); d.node(150, 30, 34, '#ffd166', A.claim); d.text('B', 150, 30, 22, '#ffe9a8', 800);
      d.arrow(-112, 30, 110, 30, '#ffffff', 3 + A.claim * 2); if (!K.reduce) { var u = (t * 0.5) % 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lerp(-112, 108, u), 30, 3.2, 0, TAU); ctx.fill(); }
      var c1 = I.on('checks', 'common'), c2 = I.on('checks', 'reverse'), c3 = I.on('checks', 'chance'), c4 = I.on('checks', 'intervene');
      ctx.globalAlpha = 0.35 + (c1 ? 0.65 : ch * 0.4); d.node(0, -120, 26, '#c4a6ff', c1 ? 1 : 0); d.text('C ?', 0, -120, 15, '#e6dcff', 800); d.arrow(-20, -100, -132, -6, '#c4a6ff', 2, [5, 5]); d.arrow(20, -100, 132, -6, '#c4a6ff', 2, [5, 5]);
      ctx.globalAlpha = 0.3 + (c2 ? 0.7 : ch * 0.4); d.arrow(110, 52, -112, 52, '#ff9f6b', 2, [4, 6], 14);
      ctx.globalAlpha = 0.3 + (c3 ? 0.7 : ch * 0.4); ctx.save(); ctx.translate(-250, -110); ctx.rotate(K.reduce ? 0.3 : t * 0.8); ctx.fillStyle = '#e9e4d8'; st.rr(-15, -15, 30, 30, 6); ctx.fill(); ctx.fillStyle = '#1a2236'; [[-7, -7], [7, 7], [0, 0], [7, -7], [-7, 7]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.6, 0, TAU); ctx.fill(); }); ctx.restore();
      ctx.globalAlpha = 0.3 + (c4 ? 0.7 : ch * 0.4); var fl = K.reduce ? 1 : (Math.floor(t * 0.8) % 2); ctx.strokeStyle = '#9bffb4'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-150, -8); ctx.lineTo(-150 + (fl ? 12 : -12), -30); ctx.stroke(); ctx.fillStyle = '#9bffb4'; ctx.beginPath(); ctx.arc(-150 + (fl ? 12 : -12), -32, 5, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      var n = I.n('alternatives', 5); for (k = 0; k < Math.max(n, 1); k++) { var x = 70 + k * 40, on = k < n; ctx.globalAlpha = on ? 1 : 0.3; d.node(x, 128, 13, '#7fe0d0', A.alternatives); d.arrow(x, 112, 150 + (k - 2) * 6, 68, '#7fe0d0', 1.6, [3, 4]); } ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-236, 112, 17, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-224, 124); ctx.lineTo(-208, 142); ctx.stroke(); d.text(String(I.n('evidence', 9)), -236, 112, 13, '#ffe9a8', 800);
      var vi = I.idx('verdict'); ctx.save(); ctx.translate(252, -120); ctx.rotate(-0.2); ctx.strokeStyle = vi < 0 ? 'rgba(255,255,255,.35)' : '#9bffb4'; ctx.lineWidth = 2.4; if (vi < 0) ctx.setLineDash([4, 4]); st.rr(-34, -17, 68, 34, 6); ctx.stroke(); ctx.setLineDash([]); d.text(vi < 0 ? 'not yet' : 'judged', 0, 0, 12, vi < 0 ? 'rgba(255,255,255,.5)' : '#9bffb4', 800); ctx.restore();
    }
  });

  /* Second-order — a stone in a pond. The splash is the choice; the first ring is what happens at once; the second ring
     reaches the far bank and what stands there. */
  tk('second-order', {
    hint: 'And then what? Watch the second ring reach the bank', sky: [[0, '#0d1b2a'], [0.3, '#20405a'], [0.3, '#143049'], [1, '#0a1c2e']],
    spots: [{ id: 'action', x: 0, y: 40 }, { id: 'first', x: 92, y: 40 }, { id: 'second', x: 196, y: 40 }, { id: 'kinds', x: -230, y: -40, below: false }, { id: 'verdict', x: 250, y: -84, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n1 = I.n('first', 8), n2 = I.n('second', 8);
      ctx.fillStyle = '#2a4a3a'; ctx.beginPath(); ctx.moveTo(-2000, -66); ctx.lineTo(2000, -66); ctx.lineTo(2000, -50); ctx.quadraticCurveTo(0, -78, -2000, -50); ctx.fill();
      [[92, '#8fd0ff', A.first, n1], [196, '#ffd166', A.second, n2]].forEach(function (r, ri) { var pulse = K.reduce ? 0 : ((t * 0.25 + ri * 0.5) % 1) * 18; ctx.strokeStyle = K.rgba(r[1], 0.55 + r[2] * 0.45); ctx.lineWidth = 2 + r[2] * 2; ctx.beginPath(); ctx.ellipse(0, 40, r[0] + pulse, (r[0] + pulse) * 0.34, 0, 0, TAU); ctx.stroke();
        for (k = 0; k < r[3]; k++) { var a = -2.6 + k * 0.72, x = Math.cos(a) * r[0], y = 40 + Math.sin(a) * r[0] * 0.34; ctx.fillStyle = r[1]; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); } });
      var drop = K.reduce ? 1 : (t * 0.5) % 1; ctx.fillStyle = '#e9e4d8'; ctx.beginPath(); ctx.arc(0, lerp(-90, 40, Math.min(1, drop * 2)), 8, 0, TAU); ctx.fill(); if (drop > 0.5) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - drop) * 2 + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 40, (drop - 0.5) * 60, (drop - 0.5) * 20, 0, 0, TAU); ctx.stroke(); }
      // on the far bank: who answers, what piles up, what slowly shifts
      var ks = st.by.kinds.options || []; ks.forEach(function (o, i) { var on = I.on('kinds', o[0]), x = -280 + i * 44; ctx.globalAlpha = on ? 1 : 0.3 + A.kinds * 0.3; person(ctx, x, -52, 26, on ? '#ffd166' : '#b9c2d6', { arms: on ? 0.7 : 0.2 }); }); ctx.globalAlpha = 1;
      var vi = I.idx('verdict'); ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(250, -56); ctx.lineTo(250, -100); ctx.stroke(); ctx.fillStyle = vi < 0 ? 'rgba(255,255,255,.3)' : ['#9bffb4', '#ffd166', '#ff9f9f', '#8fd0ff'][vi % 4]; ctx.beginPath(); ctx.moveTo(250, -100); ctx.lineTo(276, -92); ctx.lineTo(250, -84); ctx.fill();
    }
  });

  /* Inversion — turn the picture over. The way up to the flag is hard to see; the holes you could fall into are easy.
     Choose "ways to fail" and the hill turns upside down. */
  tk('inversion', {
    hint: 'Hard to see the way up? Turn it over and look for the holes', sky: [[0, '#16203a'], [1, '#2a3a5a']],
    spots: [{ id: 'goal', x: 210, y: -120, below: false }, { id: 'fail', x: -20, y: 20 }, { id: 'check', x: -190, y: 96 }, { id: 'plan', x: 110, y: -40, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('fail', 6, 1), flip = A.fail;
      ctx.save(); ctx.rotate(flip * Math.PI); 
      function hy(x) { return 110 - (x + 260) / 470 * 200; }
      ctx.fillStyle = '#3a4a3a'; ctx.beginPath(); ctx.moveTo(-320, 176); ctx.lineTo(-260, hy(-260)); ctx.lineTo(210, hy(210)); ctx.lineTo(320, hy(210) + 30); ctx.lineTo(320, 176); ctx.fill();
      for (k = 0; k < n; k++) { var x = -200 + k * (380 / Math.max(n, 2)), y = hy(x), real = k < I.n('fail', 6); ctx.fillStyle = real ? '#0b0f18' : 'rgba(11,15,24,.4)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 20, 9, -0.38, 0, TAU); ctx.fill(); if (real && I.has('plan')) { ctx.strokeStyle = '#d9b38a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 24, y + 12); ctx.lineTo(x + 24, y - 8); ctx.stroke(); } }
      ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(210, hy(210)); ctx.lineTo(210, hy(210) - 50); ctx.stroke(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(210, hy(210) - 50); ctx.lineTo(240, hy(210) - 40); ctx.lineTo(210, hy(210) - 30); ctx.fill();
      var wx = -250 + (K.reduce ? 60 : ((t * 22) % 120)); person(ctx, wx, hy(wx), 34, '#fff3dc', { arms: 0.3, stride: Math.sin(t * 8), lean: 0.2 });
      ctx.restore();
      if (flip > 0.5) d.text('upside down: every hole is easy to see', 0, 160, 11, 'rgba(255,255,255,.7)');
    }
  });

  /* Best explanation — the same dots, several lines drawn through them. The one to keep explains the most with the
     least bending. */
  tk('best-explanation', {
    hint: 'Same facts, several stories — which line fits with least bending?', sky: [[0, '#101826'], [1, '#1a2438']],
    spots: [{ id: 'facts', x: -40, y: 20 }, { id: 'hyps', x: -250, y: -110, below: false }, { id: 'compare', x: 240, y: 110 }, { id: 'best', x: 236, y: -96, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, x, P = [[-220, 60], [-150, 34], [-80, 30], [-10, -4], [60, -22], [130, -30], [200, -70]], n = I.n('hyps', 4, 1), best = I.has('best');
      ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-260, 120); ctx.lineTo(250, 120); ctx.moveTo(-260, 120); ctx.lineTo(-260, -140); ctx.stroke();
      var fns = [function (x) { return 12 - x * 0.3; }, function (x) { return 12 - x * 0.3 + Math.sin(x * 0.07) * 34; }, function (x) { return x < 0 ? 40 : -50; }, function (x) { return -10 - x * 0.08; }], cols = ['#9bffb4', '#ff9f6b', '#c4a6ff', '#8fd0ff'];
      for (k = n - 1; k >= 0; k--) { var on = k < I.n('hyps', 4) || k === 0; ctx.strokeStyle = K.rgba(cols[k], (k === 0 && best ? 1 : 0.45) * (on ? 1 : 0.4) + A.hyps * 0.3); ctx.lineWidth = k === 0 && best ? 4 : 2; ctx.setLineDash(k === 0 ? [] : [6, 5]); ctx.beginPath(); for (x = -240; x <= 220; x += 8) ctx.lineTo(x, fns[k](x)); ctx.stroke(); } ctx.setLineDash([]);
      P.forEach(function (p, i) { st.glow(p[0], p[1], 14, '#ffffff', 0.25 + A.facts * 0.4); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1] + (K.reduce ? 0 : Math.sin(t * 2 + i) * 1.5), 4.5, 0, TAU); ctx.fill(); });
      ctx.fillStyle = '#e6c46a'; ctx.save(); ctx.translate(240, 96); ctx.rotate(-0.25 + A.compare * 0.1); st.rr(-44, -7, 88, 14, 2); ctx.fill(); ctx.strokeStyle = '#3a3026'; ctx.lineWidth = 1; for (k = 0; k <= 10; k++) { ctx.beginPath(); ctx.moveTo(-40 + k * 8, -7); ctx.lineTo(-40 + k * 8, k % 5 ? -2 : 2); ctx.stroke(); } ctx.restore();
      star(ctx, 236, -96, best ? 7 : 4, best ? '#9bffb4' : 'rgba(255,255,255,.4)', 0.3);
    }
  });

  /* Bayesian updating — a belief is a marble on a scale from "surely not" to "surely". Evidence is a push: a strong
     push for telling evidence, a nudge for weak. Where it stops is what to believe now. */
  tk('bayesian-update', {
    hint: 'Where the belief stood, how hard the evidence pushes, where it stands now', sky: [[0, '#101626'], [1, '#1c2440']],
    spots: [{ id: 'belief', x: 0, y: -120, below: false }, { id: 'prior', x: -150, y: 56 }, { id: 'evidence', x: -250, y: -30, below: false }, { id: 'ratio', x: -130, y: -40, below: false }, { id: 'posterior', x: 150, y: 56 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, pf = I.frac('prior'), rf = I.frac('ratio'), of = I.frac('posterior'), X0 = -240, X1 = 240;
      var px = pf < 0 ? -150 : lerp(X0 + 20, X1 - 20, pf), ox = of < 0 ? (pf < 0 || rf < 0 ? 150 : K.clamp(px + (rf - 0.5) * 300, X0 + 20, X1 - 20)) : lerp(X0 + 20, X1 - 20, of);
      e.by.prior.x = px; e.by.posterior.x = ox; e.by.prior.lx = px; e.by.posterior.lx = ox;
      var g = ctx.createLinearGradient(X0, 0, X1, 0); g.addColorStop(0, '#ff7a7a'); g.addColorStop(0.5, '#e9e4d8'); g.addColorStop(1, '#7fe0a0'); ctx.fillStyle = g; st.rr(X0, 22, X1 - X0, 16, 8); ctx.fill();
      for (k = 0; k <= 10; k++) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(X0 + k * 48 - 0.5, 22, 1, k % 5 ? 6 : 16); } d.text('surely not', X0 + 30, 96, 10.5); d.text('surely', X1 - 22, 96, 10.5);
      st.glow(0, -120, 60, '#c4a6ff', 0.2 + A.belief * 0.3); ctx.fillStyle = '#2a2450'; st.rr(-70, -140, 140, 40, 20); ctx.fill(); ctx.strokeStyle = '#c4a6ff'; ctx.lineWidth = 1.6; ctx.stroke(); d.text(I.has('belief') ? 'the belief' : 'a belief', 0, -120, 12, '#e6dcff', 700);
      ctx.globalAlpha = 0.45; ctx.fillStyle = '#8fd0ff'; ctx.beginPath(); ctx.arc(px, 30, 13, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      var push = rf < 0 ? 0.5 : rf, u = K.reduce ? 1 : K.easeOut(((t * 0.35) % 1) * 1.6), mx = lerp(px, ox, u);
      d.arrow(-250, 2, -250 + 30 + Math.abs(push - 0.5) * 160 + 20, 2, '#ffd166', 4 + Math.abs(push - 0.5) * 10); 
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.setLineDash([3, 5]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px, 10); ctx.quadraticCurveTo((px + ox) / 2, -30, ox, 10); ctx.stroke(); ctx.setLineDash([]);
      st.glow(mx, 30, 30, '#ffffff', 0.5); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx, 30, 13, 0, TAU); ctx.fill();
    }
  });

  /* Base rate — one vivid face in a crowd of a hundred. Count the crowd first. */
  tk('base-rate', {
    hint: 'Before the one vivid case: how many in a hundred?', sky: [[0, '#12182a'], [1, '#1e2740']],
    spots: [{ id: 'case', x: -236, y: -20, below: false }, { id: 'refclass', x: 40, y: -150, below: false }, { id: 'rate', x: 40, y: 142, lx: 150, ly: 142, al: 'left' }, { id: 'specifics', x: -236, y: 100 }, { id: 'adjust', x: 268, y: 0, lx: 268, ly: 96 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, af = I.frac('adjust'), lit = Math.round(12 + (af < 0 ? 0 : (af - 0.5) * 14));
      for (k = 0; k < 100; k++) { var x = -150 + (k % 20) * 20, y = -112 + Math.floor(k / 20) * 50, on = (k * 37 % 100) < lit; ctx.globalAlpha = on ? 1 : 0.32 + A.refclass * 0.2; person(ctx, x, y + 22, 26, on ? '#ffd166' : '#8f9ab5', { arms: 0.2 }); } ctx.globalAlpha = 1;
      ctx.strokeStyle = K.rgba('#8fd0ff', 0.4 + A.refclass * 0.6); ctx.lineWidth = 1.6; ctx.setLineDash([4, 5]); st.rr(-166, -128, 412, 258, 12); ctx.stroke(); ctx.setLineDash([]);
      d.text(lit + ' in 100', 40, 142, 15, '#ffd166', 800);
      var g = ctx.createRadialGradient(-236, -30, 4, -236, -30, 90); g.addColorStop(0, 'rgba(255,255,255,' + (0.35 + A.case * 0.3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-236, -30, 90, 0, TAU); ctx.fill();
      person(ctx, -236, 20, 78, '#ff8fb0', { arms: 0.7 + (K.reduce ? 0 : Math.sin(t * 3) * 0.2) }); var n = I.n('specifics', 5); for (k = 0; k < n; k++) star(ctx, -276 + k * 20, 92, 4, '#ffe9a8', 0.2);
      ctx.fillStyle = 'rgba(255,255,255,.2)'; st.rr(264, -70, 8, 140, 4); ctx.fill(); ctx.fillStyle = '#9bffb4'; ctx.beginPath(); ctx.arc(268, af < 0 ? 0 : lerp(60, -60, af), 10, 0, TAU); ctx.fill();
    }
  });

  /* Falsification — "all swans are white" says something only because one black swan would sink it. Name the swan, go
     and look; and do not reach for the paint. */
  tk('falsification-test', {
    hint: 'What would sink the claim? Name it — then go and look', sky: [[0, '#bfe0f0'], [0.55, '#e6f2ee'], [0.55, '#5fa0c0'], [1, '#2f6a8a']], light: true,
    spots: [{ id: 'claim', x: -150, y: -120, below: false }, { id: 'predict', x: 20, y: 40, ly: 96 }, { id: 'refute', x: 170, y: 40, ly: 96 }, { id: 'checked', x: -250, y: 20, ly: 96 }, { id: 'escape', x: 262, y: 120 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k;
      function swan(x, y, col, s, ghost) { ctx.fillStyle = ctx.strokeStyle = col; ctx.globalAlpha = ghost ? 0.4 : 1; ctx.beginPath(); ctx.ellipse(x, y, 22 * s, 11 * s, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 6 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 15 * s, y - 4 * s); ctx.bezierCurveTo(x + 30 * s, y - 12 * s, x + 12 * s, y - 26 * s, x + 26 * s, y - 34 * s); ctx.stroke(); ctx.fillStyle = '#e07a2a'; ctx.beginPath(); ctx.moveTo(x + 27 * s, y - 37 * s); ctx.lineTo(x + 38 * s, y - 32 * s); ctx.lineTo(x + 27 * s, y - 30 * s); ctx.fill(); ctx.globalAlpha = 1; }
      for (k = 0; k < 14; k++) { var wx = ((k * 61 + t * 12) % 640) - 320; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(wx, 70 + (k % 4) * 22); ctx.quadraticCurveTo(wx + 12, 66 + (k % 4) * 22, wx + 24, 70 + (k % 4) * 22); ctx.stroke(); }
      ctx.fillStyle = '#fff'; st.rr(-250, -146, 200, 46, 10); ctx.fill(); ctx.strokeStyle = '#3a4a6a'; ctx.lineWidth = 1.4; ctx.stroke(); d.text('“All swans are white.”', -150, -123, 13, '#2a3a5a', 700);
      [-190, -130, -70].forEach(function (x, i) { swan(x, 40 + (K.reduce ? 0 : Math.sin(t * 1.4 + i) * 2), '#ffffff', 1); });
      swan(20, 40 + (K.reduce ? 0 : Math.sin(t * 1.4 + 3) * 2), '#ffffff', 1, !I.has('predict')); d.text('next?', 20, 6, 10.5, '#2a3a5a', 700);
      var rn = I.n('refute', 3), painted = (I.v('escape') || []).length > 0; swan(170, 40 + (K.reduce ? 0 : Math.sin(t * 1.4 + 5) * 2), painted ? '#d9d9d9' : '#15151f', 1.05, !rn && A.refute < 0.3);
      ctx.strokeStyle = '#2a3a5a'; ctx.lineWidth = 4; [-262, -238].forEach(function (x) { ctx.beginPath(); ctx.arc(x, 20, 10, 0, TAU); ctx.stroke(); }); var ci = I.idx('checked'); if (ci >= 0) { ctx.strokeStyle = 'rgba(42,58,90,.6)'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(-226, 20); ctx.lineTo(150, 30); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = '#8a8f9c'; ctx.beginPath(); ctx.moveTo(244, 104); ctx.lineTo(280, 104); ctx.lineTo(276, 136); ctx.lineTo(248, 136); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(246, 104, 32, 6); if (painted) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(250, 100); ctx.quadraticCurveTo(220, 60, 186, 50); ctx.stroke(); d.text('painted over: the claim now says nothing', 150, 152, 10.5, '#ffe9e9', 700); }
    }
  });

  /* Counterfactual — a railway switch. One lever thrown the other way, and the train runs down a different line. Only
     one thing may change; the rest of the country stays as it was. */
  tk('counterfactual', {
    hint: 'Throw one switch — and only one. Where does the other line go?', sky: [[0, '#141c2c'], [0.7, '#243046'], [0.7, '#2e3a2e'], [1, '#1c241c']],
    spots: [{ id: 'event', x: 230, y: 60 }, { id: 'change', x: -90, y: 40, ly: 96 }, { id: 'realistic', x: -90, y: -40, below: false }, { id: 'ripple', x: 90, y: -70, below: false }, { id: 'outcome', x: 236, y: -104, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, alt = Math.max(A.change, A.ripple, A.outcome), rf = I.idx('realistic');
      function rail(pts, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]); ctx.stroke(); }
      var real = [-90, 40, 20, 40, 120, 60, 290, 60], other = [-90, 40, 0, 40, 60, -90, 290, -104];
      ctx.strokeStyle = '#6a7488'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-320, 40); ctx.lineTo(-90, 40); ctx.stroke();
      rail(real, K.rgba('#8fd0ff', 0.9 - alt * 0.5), 7); ctx.setLineDash([10, 7]); rail(other, K.rgba('#ffd166', 0.45 + alt * 0.55), 6); ctx.setLineDash([]);
      for (k = 0; k < 16; k++) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-310 + k * 15, 34, 3, 12); }
      var n = I.n('ripple', 5); for (k = 0; k < n; k++) { var u = 0.3 + k * 0.13, iu = 1 - u, x = iu * iu * iu * other[0] + 3 * iu * iu * u * other[2] + 3 * iu * u * u * other[4] + u * u * u * other[6], y = iu * iu * iu * other[1] + 3 * iu * iu * u * other[3] + 3 * iu * u * u * other[5] + u * u * u * other[7]; ctx.fillStyle = '#ffd166'; st.rr(x - 7, y - 20, 14, 12, 2); ctx.fill(); ctx.fillRect(x - 1, y - 8, 2, 8); }
      ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-90, 40); ctx.lineTo(-90 + (alt > 0.5 ? -14 : 14), 10); ctx.stroke(); ctx.fillStyle = '#ff6b5a'; ctx.beginPath(); ctx.arc(-90 + (alt > 0.5 ? -14 : 14), 8, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = rf < 0 ? 'rgba(255,255,255,.3)' : rf === 0 ? '#9bffb4' : '#ffb347'; ctx.beginPath(); ctx.arc(-90, -40, 9, 0, TAU); ctx.fill();
      var pth = alt > 0.5 ? other : real, uu = K.reduce ? 0.6 : (t * 0.18) % 1, ju = 1 - uu, tx = ju * ju * ju * pth[0] + 3 * ju * ju * uu * pth[2] + 3 * ju * uu * uu * pth[4] + uu * uu * uu * pth[6], ty = ju * ju * ju * pth[1] + 3 * ju * ju * uu * pth[3] + 3 * ju * uu * uu * pth[5] + uu * uu * uu * pth[7];
      ctx.fillStyle = alt > 0.5 ? '#ffd166' : '#8fd0ff'; st.rr(tx - 18, ty - 20, 36, 16, 4); ctx.fill(); ctx.fillStyle = '#141c2c'; ctx.fillRect(tx - 12, ty - 16, 8, 6); ctx.fillRect(tx + 2, ty - 16, 8, 6);
      ctx.fillStyle = '#8fd0ff'; st.rr(214, 30, 34, 22, 3); ctx.fill(); ctx.globalAlpha = 0.4 + (I.has('outcome') ? 0.6 : A.outcome * 0.4); ctx.fillStyle = '#ffd166'; st.rr(220, -134, 34, 22, 3); ctx.fill(); ctx.globalAlpha = 1; d.text('what happened', 230, 16, 10); d.text('what would have', 236, -148, 10);
    }
  });

  /* Premortem — the ship is already on the bottom. Now say why: each reason is a hole in the hull, and each change to
     the plan is a patch on the ship that has not sailed yet. */
  tk('premortem', {
    hint: 'It has already sunk. Why? Each reason is a hole', sky: [[0, '#1a2a44'], [0.36, '#3a5a7a'], [0.36, '#14405a'], [1, '#07202e']],
    spots: [{ id: 'plan', x: -130, y: -96, below: false }, { id: 'headline', x: 120, y: 110 }, { id: 'reasons', x: 60, y: 60, lx: -40, ly: 60, al: 'right' }, { id: 'grid', x: 250, y: -20, below: false }, { id: 'changes', x: -200, y: -40, lx: -250, ly: -20, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('reasons', 6), fix = I.has('changes');
      function ship(x, y, rot, col, ghost) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = ghost; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-74, -10); ctx.lineTo(74, -10); ctx.lineTo(56, 22); ctx.lineTo(-58, 22); ctx.fill(); ctx.fillStyle = '#e9e4d8'; ctx.fillRect(-4, -70, 5, 60); ctx.beginPath(); ctx.moveTo(4, -68); ctx.lineTo(44, -18); ctx.lineTo(4, -18); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -60); ctx.lineTo(-40, -18); ctx.lineTo(-8, -18); ctx.fill(); ctx.globalAlpha = 1; }
      ship(-130, -70 + (K.reduce ? 0 : Math.sin(t * 1.4) * 3), K.reduce ? 0 : Math.sin(t * 1.1) * 0.03, '#a0623a', 1);
      for (k = 0; k < n; k++) { ctx.fillStyle = fix ? '#d9b38a' : '#07202e'; if (fix) st.rr(-52 + k * 20, 0, 13, 13, 2); else { ctx.beginPath(); ctx.arc(-46 + k * 20, 6, 4, 0, TAU); } ctx.fill(); } ctx.restore();
      ship(90, 104, 0.34, '#5a4030', 0.75); for (k = 0; k < n; k++) { ctx.fillStyle = '#04141e'; ctx.beginPath(); ctx.arc(-46 + k * 20, 6, 6, 0, TAU); ctx.fill(); if (!K.reduce) { var u = (t * 0.4 + k * 0.17) % 1; ctx.strokeStyle = 'rgba(200,235,255,' + (1 - u) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(-46 + k * 20, 6 - u * 60, 3 + u * 3, 0, TAU); ctx.stroke(); } } ctx.restore();
      for (k = 0; k < 9; k++) { var wx = ((k * 83 + t * 14) % 660) - 330; ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(wx, -42); ctx.quadraticCurveTo(wx + 14, -47, wx + 28, -42); ctx.stroke(); }
      for (k = 0; k < 3; k++) { var on = I.has('grid'); ctx.fillStyle = '#101c2a'; ctx.beginPath(); ctx.arc(226 + k * 26, -20, 10, 0, TAU); ctx.fill(); ctx.strokeStyle = ['#ff7a7a', '#ffd166', '#9bffb4'][k]; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(226 + k * 26, -20); ctx.lineTo(226 + k * 26 + Math.cos(-2 + k + (on ? 0.6 : 0) + Math.sin(t + k) * 0.2) * 8, -20 + Math.sin(-2 + k) * 8); ctx.stroke(); }
    }
  });

  /* Assumption audit — the belief is a house on stilts. Each stilt is something taken for granted; find the one that,
     if it gave way, would bring the house down, and test that one first. */
  tk('assumption-audit', {
    hint: 'What is the belief standing on? Test the weakest stilt first', sky: [[0, '#162033'], [0.82, '#2a3a52'], [0.82, '#27402e'], [1, '#182a1e']],
    spots: [{ id: 'belief', x: 0, y: -100, below: false }, { id: 'assumptions', x: -120, y: 60, lx: -230, ly: 60, al: 'left' }, { id: 'grid', x: 200, y: 60, lx: 236, ly: 60, al: 'left' }, { id: 'riskiest', x: 0, y: 110, ly: 152 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('assumptions', 7, 3), risk = I.has('riskiest') || A.riskiest > 0.3, bad = Math.floor(n / 2), tilt = risk && !K.reduce ? Math.sin(t * 3) * 0.012 : 0;
      ctx.save(); ctx.rotate(tilt);
      st.glow(0, -90, 150, '#ffd166', 0.14 + A.belief * 0.2); ctx.fillStyle = '#c98a5a'; ctx.fillRect(-150, -110, 300, 70); ctx.fillStyle = '#8a4a3a'; ctx.beginPath(); ctx.moveTo(-170, -110); ctx.lineTo(0, -168); ctx.lineTo(170, -110); ctx.fill(); ctx.fillStyle = '#ffd98a'; [-100, -30, 40, 110].forEach(function (x) { ctx.fillRect(x - 14, -94, 28, 30); }); ctx.fillStyle = '#6a4a30'; ctx.fillRect(-160, -42, 320, 10);
      ctx.restore();
      for (k = 0; k < n; k++) { var x = -140 + k * (280 / (n - 1)), real = k < I.n('assumptions', 7), isBad = risk && k === bad; ctx.strokeStyle = isBad ? '#ff6b5a' : real ? '#d9b38a' : 'rgba(217,179,138,.3)'; ctx.lineWidth = 9; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(x, -32); ctx.lineTo(x + (isBad && !K.reduce ? Math.sin(t * 9) * 2 : 0), 146); ctx.stroke();
        if (isBad) { ctx.strokeStyle = '#1a1010'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, 40); ctx.lineTo(x + 3, 52); ctx.lineTo(x - 3, 62); ctx.lineTo(x + 4, 76); ctx.stroke(); } }
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3.5; var mx = I.has('grid') ? -140 + ((t * 40) % 280) : 200; ctx.beginPath(); ctx.arc(mx, 60, 14, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(mx + 10, 70); ctx.lineTo(mx + 22, 84); ctx.stroke();
    }
  });

  /* Slippery slope — "one step and we slide all the way". Spell out each link: every one is less sure than the last, so
     the ball fades as it goes; and a slope with brakes on it is not a slide. */
  tk('slippery-slope-test', {
    hint: 'Each link is less sure than the last — and are there brakes?', sky: [[0, '#1a1c2c'], [1, '#2c2438']],
    spots: [{ id: 'first', x: -230, y: -110, below: false }, { id: 'chain', x: -40, y: -20, below: false }, { id: 'grid', x: 60, y: 96 }, { id: 'brakes', x: 110, y: 20, below: false }, { id: 'verdict', x: 256, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('chain', 7, 3), br = (I.v('brakes') || []).length;
      function sy(x) { return -80 + (x + 250) * 0.4; }
      ctx.fillStyle = '#3a3048'; ctx.beginPath(); ctx.moveTo(-320, 176); ctx.lineTo(-320, sy(-250)); ctx.lineTo(-250, sy(-250)); ctx.lineTo(270, sy(270)); ctx.lineTo(320, sy(270)); ctx.lineTo(320, 176); ctx.fill();
      for (k = 0; k < n; k++) { var x = -200 + k * (420 / n), al = Math.pow(0.72, k); ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + al * 0.6) + ')'; ctx.save(); ctx.translate(x, sy(x)); ctx.rotate(0.38 + (K.reduce ? 0 : Math.max(0, Math.sin(t * 1.2 - k * 0.6)) * 0.5 * al)); ctx.fillRect(-4, -34, 8, 34); ctx.restore(); d.text(Math.round(al * 100) + '%', x + 6, sy(x) + 22, 10, 'rgba(255,255,255,' + (0.4 + al * 0.5) + ')'); }
      for (k = 0; k < br; k++) { var bx = 60 + k * 56; ctx.fillStyle = '#9bffb4'; ctx.beginPath(); ctx.moveTo(bx, sy(bx)); ctx.lineTo(bx + 22, sy(bx + 22)); ctx.lineTo(bx + 22, sy(bx + 22) - 20); ctx.fill(); }
      var u = K.reduce ? 0.3 : (t * 0.16) % 1, stop = br ? Math.min(u, 0.55) : u, bxx = -236 + stop * 480; ctx.globalAlpha = 1 - stop * 0.8; ctx.fillStyle = '#ff9f6b'; ctx.beginPath(); ctx.arc(bxx, sy(bxx) - 13, 13, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      var vi = I.idx('verdict'); ctx.fillStyle = vi < 0 ? 'rgba(255,255,255,.25)' : '#ffd166'; st.rr(232, 104, 48, 22, 5); ctx.fill();
    }
  });

  /* Responsibility — one outcome, several hands on the rope. For each: did they pull, did they know, could they have
     let go? The share is cut from those three, not from who stood nearest. */
  tk('responsibility', {
    hint: 'Who pulled, who knew, who was free to let go?', sky: [[0, '#151a2a'], [1, '#232a40']],
    spots: [{ id: 'outcome', x: 0, y: 30 }, { id: 'agents', x: -200, y: -110, below: false }, { id: 'grid', x: 200, y: -110, below: false }, { id: 'excuses', x: -240, y: 120 }, { id: 'share', x: 236, y: 110, ly: 158 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('agents', 6, 3), cols = K.PAL;
      st.glow(0, 30, 70, '#ff7a7a', 0.3 + A.outcome * 0.3); ctx.fillStyle = '#c0c6d4'; ctx.beginPath(); ctx.moveTo(-18, 6); ctx.lineTo(-6, 54); ctx.lineTo(-26, 50); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(16, 8); ctx.lineTo(8, 52); ctx.lineTo(0, 30); ctx.fill(); ctx.beginPath(); ctx.moveTo(20, 14); ctx.lineTo(30, 46); ctx.lineTo(14, 54); ctx.fill();
      for (k = 0; k < n; k++) { var a = Math.PI + (k + 0.5) / n * Math.PI, x = Math.cos(a) * 190, y = 30 + Math.sin(a) * 130, real = k < I.n('agents', 6), c = cols[k % cols.length]; ctx.globalAlpha = real ? 1 : 0.3; ctx.strokeStyle = c; ctx.lineWidth = 2.4 + A.agents * 1.5; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.quadraticCurveTo(x * 0.5, y * 0.4 + 30 + Math.sin(t * 2 + k) * 4, 0, 26); ctx.stroke(); person(ctx, x, y, 40, c, { arms: 0.5, lean: x > 0 ? -0.15 : 0.15 });
        ['pulled', 'knew', 'free'].forEach(function (q, j) { ctx.fillStyle = I.has('grid') && (k + j) % 3 !== 2 ? c : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(x - 10 + j * 10, y + 12, 3.4 + A.grid * 1.2, 0, TAU); ctx.fill(); }); } ctx.globalAlpha = 1;
      var ex = (I.v('excuses') || []).length; for (k = 0; k < 3; k++) { ctx.fillStyle = k < ex ? '#8fd0ff' : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(-262 + k * 22, 104); ctx.lineTo(-248 + k * 22, 104); ctx.lineTo(-248 + k * 22, 116); ctx.quadraticCurveTo(-255 + k * 22, 126, -262 + k * 22, 116); ctx.fill(); }
      var a0 = -Math.PI / 2; for (k = 0; k < n; k++) { var w = [0.4, 0.25, 0.2, 0.08, 0.05, 0.02][k] / [0, 0, 0, 0.85, 0.93, 0.98, 1][n] * TAU; ctx.fillStyle = K.rgba(cols[k % cols.length], I.has('share') ? 1 : 0.4); ctx.beginPath(); ctx.moveTo(236, 110); ctx.arc(236, 110, 30, a0, a0 + w); ctx.fill(); a0 += w; }
    }
  });

  /* Supply and demand — the cross. Tell which curve moved: when demand shifts, price and quantity move the same way;
     when supply shifts, they move apart. */
  tk('supply-demand', {
    hint: 'Which curve moved? Same way: demand. Opposite ways: supply', sky: [[0, '#101a24'], [1, '#182a34']],
    spots: [{ id: 'change', x: 20, y: -4, below: false }, { id: 'move', x: -250, y: -120, lx: -250, ly: -150 }, { id: 'factors', x: 240, y: -110, below: false }, { id: 'grid', x: 240, y: 30 }, { id: 'explanation', x: 60, y: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, mi = I.idx('move'), ph = K.reduce ? 1 : (Math.sin(t * 0.9) * 0.5 + 0.5), dS = 0, sS = 0, mv = st.by.move.options || [], id = mi < 0 ? '' : mv[mi][0];
      if (/up.*up|both-up|pq-up|more.*higher/i.test(id) || mi === 0) dS = 60 * ph; else if (mi === 1) dS = -60 * ph; else if (mi === 2) sS = 60 * ph; else if (mi >= 3) sS = -60 * ph;
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-200, -150); ctx.lineTo(-200, 120); ctx.lineTo(210, 120); ctx.stroke(); d.text('price', -222, -140, 10.5); d.text('quantity', 190, 136, 10.5);
      function line(x0, y0, x1, y1, col, off, lab) { ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0 + off, y0); ctx.lineTo(x1 + off, y1); ctx.stroke(); d.text(lab, x1 + off + 14, y1, 13, col, 800); }
      line(-170, -120, 150, 90, '#8fd0ff', dS, 'D'); line(-170, 90, 150, -120, '#ffd166', sS, 'S');
      var ex = -10 + (dS + sS) / 2, ey = -15 + (-dS + sS) * 0.328; ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.setLineDash([3, 5]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-200, ey); ctx.lineTo(ex, ey); ctx.lineTo(ex, 120); ctx.stroke(); ctx.setLineDash([]); st.glow(ex, ey, 22, '#ffffff', 0.5); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 6, 0, TAU); ctx.fill(); e.by.change.x = ex; e.by.change.y = ey; e.by.change.ly = ey - 26;
      var n = I.n('factors', 5); for (var k = 0; k < Math.max(1, n); k++) d.arrow(280, -130 + k * 22, 250, -130 + k * 22, k < n ? (k % 2 ? '#ffd166' : '#8fd0ff') : 'rgba(255,255,255,.25)', 2.4);
    }
  });

  /* Market failure — a market stall with four ways to go wrong: smoke that drifts onto the neighbours, a lighthouse
     nobody can be charged for, one giant who owns the square, and fog between buyer and seller. */
  tk('market-failure', {
    hint: 'Which of the four is it? Smoke, lighthouse, giant, or fog', sky: [[0, '#16202e'], [0.78, '#2a3a4c'], [0.78, '#3a3528'], [1, '#221f18']],
    spots: [{ id: 'problem', x: 0, y: 40, ly: 132 }, { id: 'type', x: 0, y: -150, below: false }, { id: 'evidence', x: -250, y: 120 }, { id: 'remedies', x: 250, y: 120 }, { id: 'fixfail', x: 250, y: 60, lx: 250, ly: 34 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, T = (st.by.type.options || []).map(function (o) { return I.on('type', o[0]); }), all = A.type;
      function al(i) { ctx.globalAlpha = T[i] ? 1 : 0.28 + all * 0.4; }
      ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-60, 20, 120, 60); ctx.fillStyle = '#e8566c'; for (k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#e8566c' : '#fff3dc'; ctx.beginPath(); ctx.moveTo(-72 + k * 24, 20); ctx.lineTo(-48 + k * 24, 20); ctx.lineTo(-52 + k * 24, -6); ctx.lineTo(-68 + k * 24, -6); ctx.fill(); } person(ctx, -90, 100, 44, '#d9c4a3', { arms: 0.4 }); person(ctx, 30, 78, 40, '#fff3dc', { arms: 0.3 });
      al(0); ctx.fillStyle = '#5a5a66'; ctx.fillRect(-250, 20, 22, 80); for (k = 0; k < 6; k++) { var u = K.reduce ? k / 6 : (t * 0.2 + k / 6) % 1; ctx.fillStyle = 'rgba(160,160,170,' + (1 - u) * 0.7 + ')'; ctx.beginPath(); ctx.arc(-239 + u * 150, 14 - u * 60 + Math.sin(u * 8) * 8, 10 + u * 16, 0, TAU); ctx.fill(); } d.text('spills on others', -210, -70, 10.5);
      al(1); ctx.fillStyle = '#e9e4d8'; ctx.beginPath(); ctx.moveTo(200, 100); ctx.lineTo(208, 0); ctx.lineTo(224, 0); ctx.lineTo(232, 100); ctx.fill(); var ba = t * 0.8; ctx.fillStyle = 'rgba(255,243,196,.35)'; ctx.beginPath(); ctx.moveTo(216, -8); ctx.lineTo(216 + Math.cos(ba) * 200, -8 + Math.sin(ba) * 70); ctx.lineTo(216 + Math.cos(ba + 0.2) * 200, -8 + Math.sin(ba + 0.2) * 70); ctx.fill(); d.text('free to all, paid by none', 210, -52, 10.5);
      al(2); person(ctx, 126, 100, 110, '#7d63d6', { arms: 0.35 }); d.text('one seller', 126, -24, 10.5);
      al(3); for (k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(210,220,235,.28)'; ctx.beginPath(); ctx.ellipse(-30 + Math.sin(t * 0.4 + k) * 30, 50 + k * 10, 90, 14, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      var n = I.n('evidence', 5); for (k = 0; k < n; k++) { ctx.fillStyle = '#f3efe4'; st.rr(-276 + k * 12, 96 + k * 3, 22, 28, 2); ctx.fill(); } var r = I.n('remedies', 4); for (k = 0; k < Math.max(1, r); k++) { ctx.globalAlpha = k < r ? 1 : 0.3; gear(ctx, 226 + k * 22, 120, 8, 8, t * (k % 2 ? 1 : -1), '#9bffb4'); } ctx.globalAlpha = 1;
      if (I.has('fixfail')) { ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(238, 70); ctx.lineTo(246, 60); ctx.lineTo(254, 72); ctx.lineTo(262, 58); ctx.stroke(); }
    }
  });

  /* Path dependence — ruts. The first cart went this way for no great reason; every cart after it deepened the track,
     and now the better road beside it is a hard climb out. */
  tk('path-dependence', {
    hint: 'The first cart chose by accident. Every cart since has deepened the rut', sky: [[0, '#1a2233'], [0.5, '#3a4a5c'], [0.5, '#4a3f2e'], [1, '#2a2218']],
    spots: [{ id: 'outcome', x: 60, y: 60 }, { id: 'origin', x: -250, y: 20, below: false }, { id: 'lockin', x: -80, y: 96, ly: 140 }, { id: 'alt', x: 150, y: -40, below: false }, { id: 'verdict', x: 262, y: 110 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, deep = 6 + (I.v('lockin') || []).length * 5 + A.lockin * 6;
      ctx.strokeStyle = K.rgba('#9bffb4', 0.5 + A.alt * 0.5); ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-250, 44); ctx.bezierCurveTo(-120, 20, 20, -30, 320, -44); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.setLineDash([10, 10]); ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#6a563c'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(-250, 44); ctx.bezierCurveTo(-140, 70, 0, 80, 320, 84); ctx.stroke();
      [-9, 9].forEach(function (o) { ctx.strokeStyle = '#1e170e'; ctx.lineWidth = deep * 0.5; ctx.beginPath(); ctx.moveTo(-250, 44 + o); ctx.bezierCurveTo(-140, 70 + o, 0, 80 + o, 320, 84 + o); ctx.stroke(); });
      ctx.fillStyle = '#e9e4d8'; ctx.beginPath(); ctx.ellipse(-250, 44, 7, 4, 0.3, 0, TAU); ctx.fill(); d.text('the first step', -250, 68, 10);
      var cx = K.reduce ? 60 : -200 + ((t * 26) % 480), cy = 44 + (cx + 250) / 570 * 40 + 14; ctx.fillStyle = '#a0623a'; st.rr(cx - 22, cy - 26, 44, 18, 3); ctx.fill(); ctx.strokeStyle = '#2a2218'; ctx.lineWidth = 3; [-12, 12].forEach(function (o) { ctx.beginPath(); ctx.arc(cx + o, cy - 6, 8, 0, TAU); ctx.stroke(); });
      if (A.alt > 0.3) { d.arrow(60, 60, 110, -10, '#ff9f6b', 3, [5, 5]); d.text('a hard climb out', 150, 10, 10.5, '#ffb38a'); }
      var vi = I.idx('verdict'); ctx.fillStyle = vi < 0 ? 'rgba(255,255,255,.25)' : '#ffd166'; ctx.beginPath(); ctx.moveTo(262, 84); ctx.lineTo(282, 96); ctx.lineTo(262, 108); ctx.fill(); ctx.fillRect(259, 84, 3, 44);
    }
  });

  /* Unintended consequences — press down here and it comes up there. The hand is the action; the bulges are what
     nobody meant, some of them pushing straight back. */
  tk('unintended-consequences', {
    hint: 'Press here — where does it come up?', sky: [[0, '#141a2c'], [1, '#22283e']],
    spots: [{ id: 'action', x: -150, y: -60, below: false }, { id: 'reactions', x: -30, y: 110 }, { id: 'effects', x: 130, y: -50, below: false }, { id: 'grid', x: 250, y: 110 }, { id: 'adjust', x: -250, y: 110 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, x, n = I.n('effects', 4, 1), press = K.reduce ? 1 : 0.6 + Math.sin(t * 1.6) * 0.4;
      function top(x) { var y = 20 + 34 * press * Math.exp(-Math.pow((x + 150) / 60, 2)); for (var j = 0; j < n; j++) y -= (26 + j * 6) * press * Math.exp(-Math.pow((x - (40 + j * 72)) / 30, 2)); return y; }
      ctx.beginPath(); ctx.moveTo(-270, 90); for (x = -270; x <= 270; x += 6) ctx.lineTo(x, top(x)); ctx.lineTo(270, 90); ctx.closePath(); var g = ctx.createLinearGradient(0, -30, 0, 90); g.addColorStop(0, '#6fb7e8'); g.addColorStop(1, '#2a5a8a'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#cfe9ff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#e8b796'; var hy = top(-150) - 8; st.rr(-172, hy - 26, 44, 26, 8); ctx.fill(); ctx.fillRect(-160, hy - 90, 20, 66);
      for (k = 0; k < n; k++) { x = 40 + k * 72; var real = k < I.n('effects', 4); ctx.globalAlpha = real ? 1 : 0.35; d.text(k % 2 ? '−' : '+', x, top(x) - 16, 18, k % 2 ? '#ff9f9f' : '#9bffb4', 800); } ctx.globalAlpha = 1;
      var r = I.n('reactions', 6, 2); for (k = 0; k < r; k++) person(ctx, -90 + k * 26, 104, 22, k < I.n('reactions', 6) ? '#ffd166' : 'rgba(255,255,255,.25)', { arms: 0.6, stride: Math.sin(t * 6 + k) * 0.5 });
      for (k = 0; k < 3; k++) { ctx.fillStyle = I.has('grid') ? ['#9bffb4', '#ffd166', '#ff9f9f'][k] : 'rgba(255,255,255,.2)'; ctx.fillRect(230 + k * 16, 104 - (k + 1) * 10, 11, (k + 1) * 10); }
      ctx.strokeStyle = I.has('adjust') ? '#9bffb4' : 'rgba(255,255,255,.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-250, 96, 13, 0.6, TAU - 0.3); ctx.stroke();
    }
  });

  /* Structure and agency — a walker in a maze. The walls were there before; the turns are the walker's own. Blame only
     the walker and you miss the walls; blame only the walls and you miss the turns. */
  tk('structure-agency', {
    hint: 'The walls were already there. The turns are the walker’s own', sky: [[0, '#12182a'], [1, '#1e263c']],
    spots: [{ id: 'outcome', x: 190, y: 96, ly: 138 }, { id: 'agency', x: -60, y: 20 }, { id: 'structure', x: 40, y: -96, below: false }, { id: 'interplay', x: -240, y: 110 }, { id: 'weight', x: 240, y: -120, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, W = [[-200, -120, 200, -120], [-200, -120, -200, 120], [-200, 120, 160, 120], [200, -120, 200, 60], [-120, -120, -120, 40], [-120, 40, -40, 40], [-40, -60, -40, 120], [-40, -60, 60, -60], [60, -60, 60, 60], [60, 60, 130, 60], [130, -40, 130, 60], [130, -40, 200, -40]];
      ctx.lineCap = 'round'; W.forEach(function (w) { ctx.strokeStyle = K.rgba('#8fa8ff', 0.5 + A.structure * 0.5); ctx.lineWidth = 7 + A.structure * 3; ctx.beginPath(); ctx.moveTo(w[0], w[1]); ctx.lineTo(w[2], w[3]); ctx.stroke(); });
      var P = [[-160, -90], [-160, 80], [-80, 80], [-80, -90], [10, -90], [95, -90], [95, 20], [95, -90], [165, -80], [165, 20], [165, 95], [190, 96]];
      ctx.strokeStyle = K.rgba('#ffd166', 0.5 + A.agency * 0.5); ctx.lineWidth = 2.4; ctx.setLineDash([5, 6]); ctx.beginPath(); P.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); ctx.setLineDash([]);
      var n = I.n('agency', 5); [1, 3, 5, 8, 10].forEach(function (pi, j) { ctx.fillStyle = j < n ? '#ffd166' : 'rgba(255,209,102,.3)'; ctx.beginPath(); ctx.arc(P[pi][0], P[pi][1], 5 + A.agency * 2, 0, TAU); ctx.fill(); });
      var u = K.reduce ? 4.5 : (t * 0.9) % (P.length - 1), i0 = Math.floor(u), f = u - i0, x = lerp(P[i0][0], P[i0 + 1][0], f), y = lerp(P[i0][1], P[i0 + 1][1], f); person(ctx, x, y + 12, 26, '#fff3dc', { stride: Math.sin(t * 9) });
      st.glow(190, 96, 26, '#9bffb4', 0.5); star(ctx, 190, 96, 6, '#9bffb4', 0.3);
      var wf = I.frac('weight'), tilt = wf < 0 ? 0 : (wf - 0.5) * 0.5; ctx.save(); ctx.translate(240, -120); ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, 0); ctx.stroke(); ctx.rotate(tilt); ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.stroke(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(-30, 8, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#8fa8ff'; ctx.fillRect(23, 2, 14, 12); ctx.restore();
    }
  });

  /* Functional analysis — a clock. On the face is what the practice is for; behind the face, wheels nobody mentions
     keep other things turning; and one of them is grinding. */
  tk('functional-analysis', {
    hint: 'The face says what it is for. Now look behind the face', sky: [[0, '#1a1622'], [1, '#2a2233']],
    spots: [{ id: 'practice', x: -110, y: -150, below: false }, { id: 'manifest', x: -110, y: 0, ly: 96 }, { id: 'latent', x: 100, y: -20, ly: -110 }, { id: 'dys', x: 190, y: 80, ly: 126 }, { id: 'alt', x: 262, y: -120, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nm = I.n('manifest', 12), nl = I.n('latent', 4, 2), nd = I.n('dys', 3);
      ctx.fillStyle = '#3a2f24'; st.rr(-200, -128, 430, 256, 18); ctx.fill();
      st.glow(-110, 0, 110, '#ffe9a8', 0.15 + A.manifest * 0.25); ctx.fillStyle = '#f3ead6'; ctx.beginPath(); ctx.arc(-110, 0, 78, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 5; ctx.stroke();
      for (k = 0; k < 12; k++) { var a = k * TAU / 12 - Math.PI / 2; ctx.fillStyle = k < nm ? '#b5651d' : 'rgba(90,70,50,.35)'; ctx.beginPath(); ctx.arc(-110 + Math.cos(a) * 64, Math.sin(a) * 64, k < nm ? 4.5 : 2.5, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#3a2f24'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(-110 + Math.cos(t * 0.5) * 52, Math.sin(t * 0.5) * 52); ctx.moveTo(-110, 0); ctx.lineTo(-110 + Math.cos(t * 0.04 - 1) * 34, Math.sin(t * 0.04 - 1) * 34); ctx.stroke();
      ctx.save(); ctx.beginPath(); st.rr(-10, -112, 226, 224, 12); ctx.clip(); ctx.fillStyle = '#17121c'; ctx.fillRect(-10, -112, 226, 224);
      [[60, -40, 34, 12], [124, -8, 26, 10], [70, 40, 24, 9], [150, -64, 20, 8]].slice(0, nl + 1).forEach(function (g, i) { gear(ctx, g[0], g[1], g[2], g[3], t * (i % 2 ? -0.7 : 0.5) * (34 / g[2]), K.rgba('#c4a6ff', 0.55 + A.latent * 0.45), '#e6dcff'); });
      var gr = K.reduce ? 0 : Math.sin(t * 22) * 1.5; gear(ctx, 176 + gr, 62, 22, 9, t * 0.9, nd ? '#ff7a6a' : 'rgba(255,122,106,.35)', '#ffd0c8'); if (nd && !K.reduce) for (k = 0; k < 4; k++) { var u = (t * 1.4 + k * 0.25) % 1; ctx.fillStyle = 'rgba(255,200,120,' + (1 - u) + ')'; ctx.fillRect(150 - u * 24, 50 - u * 30 + k * 4, 3, 3); }
      ctx.restore(); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); st.rr(-10, -112, 226, 224, 12); ctx.stroke(); ctx.setLineDash([]); d.text('behind the face', 100, -96, 10.5, '#e6dcff');
      ctx.globalAlpha = I.has('alt') ? 1 : 0.35 + A.alt * 0.4; ctx.strokeStyle = '#9bffb4'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(262, -100); ctx.lineTo(250, -120); ctx.lineTo(274, -120); ctx.lineTo(262, -100); ctx.lineTo(250, -80); ctx.lineTo(274, -80); ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1;
    }
  });

  /* Diffusion — a new thing crossing a crowd: a few try it, then a gap it has to jump, then nearly everyone. */
  tk('diffusion-analysis', {
    hint: 'A few first, then the gap, then nearly everyone', sky: [[0, '#101826'], [1, '#1a2840']],
    spots: [{ id: 'innovation', x: -250, y: 110, ly: 150 }, { id: 'attributes', x: -200, y: -120, below: false }, { id: 'adopters', x: -150, y: 60, ly: 20 }, { id: 'barriers', x: -70, y: 96, ly: 150 }, { id: 'plan', x: 240, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, wave = K.reduce ? 0.5 : (t * 0.09) % 1.2, at = (I.v('attributes') || []).length, nb = I.n('barriers', 4);
      function sx(u) { return -260 + u * 520; } function sy(u) { return 110 - 210 / (1 + Math.exp(-(u - 0.5) * 10)); }
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-260, 112); ctx.lineTo(270, 112); ctx.stroke();
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 3; ctx.beginPath(); for (k = 0; k <= 50; k++) { var u = k / 50; if (u > 0.2 && u < 0.27) { ctx.stroke(); ctx.beginPath(); continue; } ctx.lineTo(sx(u), sy(u)); } ctx.stroke();
      ctx.fillStyle = K.rgba('#ff9f6b', 0.3 + nb * 0.15 + A.barriers * 0.3); ctx.fillRect(sx(0.2), 20, sx(0.27) - sx(0.2), 92); d.text('the gap', sx(0.235), 126, 10, '#ffb38a');
      for (k = 0; k < 60; k++) { var pu = (k + 0.5) / 60, on = pu < wave && !(pu > 0.2 && wave < 0.3); person(ctx, sx(pu), 112 - (k % 3) * 0, 13 + (k % 3) * 3, on ? (pu < 0.16 ? '#ffd166' : '#9bffb4') : 'rgba(160,170,200,.4)', {}); }
      for (k = 0; k < 5; k++) star(ctx, -240 + k * 20, -120, k < at ? 5 : 3, k < at ? '#ffe9a8' : 'rgba(255,255,255,.3)', 0.2);
      st.glow(-250, 96, 30, '#ffd166', 0.5); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(-250, 92, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#d9c4a3'; ctx.fillRect(-254, 100, 8, 6);
      d.arrow(210, -90, 250, -124, I.has('plan') ? '#9bffb4' : 'rgba(255,255,255,.3)', 3);
    }
  });

  /* Mill's methods — a board of lamps: a row for each case, a lamp for each factor, and the outcome at the end. The
     column that is lit exactly where the outcome is lit is the one to suspect. */
  tk('comparative-method', {
    hint: 'A row for each case. Which lamp is lit exactly when the outcome is?', sky: [[0, '#141624'], [1, '#22263a']],
    spots: [{ id: 'outcome', x: 210, y: -120, below: false }, { id: 'cases', x: -250, y: 0, lx: -250, ly: -140 }, { id: 'factors', x: -40, y: -120, below: false }, { id: 'grid', x: -40, y: 30, ly: 140 }, { id: 'method', x: 210, y: 140, ly: 160 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, r, c, nr = I.n('cases', 5, 3), nc = I.n('factors', 5, 3), out = [1, 1, 0, 1, 0], pat = [[1, 0, 1, 1, 0], [1, 1, 0, 0, 1], [0, 0, 1, 1, 1], [1, 1, 1, 0, 0], [0, 1, 0, 1, 1]], hit = 0;
      ctx.fillStyle = '#0e101a'; st.rr(-220, -96, 480, 216, 12); ctx.fill();
      var scan = K.reduce ? hit : Math.floor(t * 0.7) % nc;
      for (c = 0; c < nc; c++) { var x = -170 + c * 62; if (c === hit && (I.has('grid') || A.grid > 0.3 || A.method > 0.3)) { ctx.fillStyle = 'rgba(155,255,180,.14)'; st.rr(x - 22, -90, 44, 204, 8); ctx.fill(); } else if (c === scan && A.grid > 0.3) { ctx.fillStyle = 'rgba(255,255,255,.06)'; st.rr(x - 22, -90, 44, 204, 8); ctx.fill(); }
        for (r = 0; r < nr; r++) { var y = -64 + r * 40, on = pat[r][c]; if (on) st.glow(x, y, 18, '#ffd166', 0.5); ctx.fillStyle = on ? '#ffd166' : '#2a2e44'; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); } }
      for (r = 0; r < nr; r++) { var yy = -64 + r * 40; person(ctx, -200, yy + 12, 24, '#b9c2d6', {}); if (out[r]) st.glow(210, yy, 24, '#9bffb4', 0.6); ctx.fillStyle = out[r] ? '#9bffb4' : '#2a2e44'; st.rr(196, yy - 12, 28, 24, 6); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(170, -90); ctx.lineTo(170, 112); ctx.stroke();
      var mi = I.idx('method'); d.text(mi < 0 ? '—' : '✓', 210, 136, 16, mi < 0 ? 'rgba(255,255,255,.4)' : '#9bffb4', 800);
    }
  });

  /* Bias check — the judgment seen through a lens that bends it. Each bias named straightens the picture a little;
     the weight on the other pan, and the view from outside the window, do the rest. */
  tk('bias-check', {
    hint: 'A straight rule looks bent through the lens. Name what bends it', sky: [[0, '#151a2c'], [1, '#232a44']],
    spots: [{ id: 'judgment', x: -220, y: -100, below: false }, { id: 'biases', x: -60, y: 10, ly: 120 }, { id: 'against', x: 150, y: 60, ly: 130 }, { id: 'outsider', x: 250, y: -100, below: false }, { id: 'verdict', x: -240, y: 110 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nb = (I.v('biases') || []).length, bend = Math.max(0, 1 - nb * 0.3) * (1 - A.biases * 0.2), na = I.n('against', 5);
      ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); for (k = -200; k <= 60; k += 6) { var inL = Math.max(0, 1 - Math.abs(k + 60) / 80), y = 10 - inL * inL * 46 * bend * (1 + (K.reduce ? 0 : Math.sin(t * 2) * 0.1)); ctx.lineTo(k, y); } ctx.stroke();
      for (k = 0; k < 8; k++) { var gx = -130 + k * 20, gi = Math.max(0, 1 - Math.abs(gx + 60) / 80); ctx.strokeStyle = 'rgba(143,208,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx + (gx + 60) * gi * 0.3 * bend, -60); ctx.lineTo(gx - (gx + 60) * gi * 0.2 * bend, 80); ctx.stroke(); }
      st.glow(-60, 10, 90, '#8fd0ff', 0.14 + A.biases * 0.2); ctx.strokeStyle = '#cfe9ff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-60, 10, 74, 0, TAU); ctx.stroke(); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-6, 62); ctx.lineTo(30, 100); ctx.stroke();
      ctx.fillStyle = '#2a2450'; st.rr(-280, -122, 120, 40, 20); ctx.fill(); d.text('I think…', -220, -102, 12, '#e6dcff', 700);
      ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(150, 96); ctx.lineTo(150, 50); ctx.stroke(); ctx.save(); ctx.translate(150, 50); ctx.rotate(K.clamp((na - 2) * 0.09, -0.25, 0.3)); ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(50, 0); ctx.stroke(); ctx.fillStyle = '#c4a6ff'; ctx.fillRect(-60, 2, 20, 14); for (k = 0; k < na; k++) { ctx.fillStyle = '#9bffb4'; ctx.fillRect(40 + (k % 2) * 10, 2 + Math.floor(k / 2) * -8 + 6, 9, 7); } ctx.restore();
      ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 3; ctx.strokeRect(220, -140, 60, 70); ctx.beginPath(); ctx.moveTo(250, -140); ctx.lineTo(250, -70); ctx.stroke(); ctx.globalAlpha = I.has('outsider') ? 1 : 0.35; person(ctx, 236, -76, 40, '#ffd166', { arms: 0.3 }); ctx.globalAlpha = 1;
      var vi = I.idx('verdict'); ctx.strokeStyle = vi < 0 ? 'rgba(255,255,255,.3)' : '#9bffb4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-252, 96); ctx.lineTo(-244, 106); ctx.lineTo(-228, 84); ctx.stroke();
    }
  });

  /* Dissonance — what I believe and what I do are two notes that do not agree, and it grates. The quick fix is tape
     over the sound; the honest one is to retune one of the two. */
  tk('dissonance-check', {
    hint: 'Two notes out of tune. Tape over it — or retune one?', sky: [[0, '#1a1426'], [1, '#2a1f3a']],
    spots: [{ id: 'belief', x: -240, y: -70, below: false }, { id: 'action', x: -240, y: 50 }, { id: 'moves', x: 60, y: -10, ly: -130 }, { id: 'honest', x: 250, y: 100, ly: 144 }, { id: 'next', x: 250, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, x, tape = (I.v('moves') || []).length, ni = I.idx('next'), tuned = ni >= 0 ? 1 : 0, f1 = 0.045, f2 = lerp(0.062, 0.045, tuned);
      function wave(y0, f, col, ph) { ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.beginPath(); for (x = -190; x <= 190; x += 4) ctx.lineTo(x, y0 + Math.sin(x * f + t * 2 + ph) * 18); ctx.stroke(); }
      wave(-70, f1, '#8fd0ff', 0); wave(50, f2, '#ffd166', 0);
      ctx.strokeStyle = tuned ? '#9bffb4' : '#ff7a7a'; ctx.lineWidth = 3; ctx.beginPath(); for (x = -190; x <= 190; x += 3) ctx.lineTo(x, -10 + (Math.sin(x * f1 + t * 2) + Math.sin(x * f2 + t * 2)) * 16); ctx.stroke();
      [[-240, -70, '#8fd0ff'], [-240, 50, '#ffd166']].forEach(function (f) { ctx.strokeStyle = f[2]; ctx.lineWidth = 5; ctx.lineCap = 'round'; var v = K.reduce ? 0 : Math.sin(t * 30) * 1.5; ctx.beginPath(); ctx.moveTo(f[0] - 8 + v, f[1] - 26); ctx.lineTo(f[0] - 8, f[1]); ctx.quadraticCurveTo(f[0], f[1] + 10, f[0] + 8, f[1]); ctx.lineTo(f[0] + 8 - v, f[1] - 26); ctx.moveTo(f[0], f[1] + 6); ctx.lineTo(f[0], f[1] + 24); ctx.stroke(); });
      for (k = 0; k < tape; k++) { ctx.save(); ctx.translate(-80 + k * 70, -10); ctx.rotate(-0.3 + k * 0.25); ctx.fillStyle = 'rgba(240,230,200,.85)'; ctx.fillRect(-26, -8, 52, 16); ctx.restore(); }
      ctx.globalAlpha = I.has('honest') ? 1 : 0.4; person(ctx, 250, 100, 44, '#9bffb4', { arms: 0.3, armR: 0.7 }); ctx.globalAlpha = 1;
      ctx.strokeStyle = ni < 0 ? 'rgba(255,255,255,.3)' : '#9bffb4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(250, -110, 14, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(250, -110); ctx.lineTo(250 + Math.cos(t) * 10, -110 + Math.sin(t) * 10); ctx.stroke();
    }
  });

  /* Attribution — someone slips. From one side the light shows the person: careless, clumsy. From the other it shows
     the floor: wet, dark, crowded. A fair account needs both lamps on. */
  tk('attribution', {
    hint: 'One lamp on the person, one on the floor. Turn both on', sky: [[0, '#12141f'], [0.78, '#1e2232'], [0.78, '#2a2a30'], [1, '#18181c']],
    spots: [{ id: 'event', x: 0, y: 30, ly: 140 }, { id: 'whose', x: 0, y: -140, below: false }, { id: 'person', x: -220, y: -70, below: false }, { id: 'situation', x: 220, y: -70, below: false }, { id: 'known', x: 250, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, np = I.n('person', 5), ns = I.n('situation', 5), lp = Math.min(1, 0.25 + np * 0.2 + A.person), ls = Math.min(1, 0.25 + ns * 0.2 + A.situation);
      function beam(x, dir, a, col) { var g = ctx.createLinearGradient(x, -90, 0, 60); g.addColorStop(0, K.rgba(col, a * 0.5)); g.addColorStop(1, K.rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, -96); ctx.lineTo(dir * -20, 110); ctx.lineTo(dir * 130, 110); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, -100, 12, 0, TAU); ctx.fill(); }
      beam(-220, -1, lp, '#ffd166'); beam(220, 1, ls, '#8fd0ff');
      ctx.globalAlpha = ls; ctx.fillStyle = '#5fb8e6'; ctx.beginPath(); ctx.ellipse(30, 104, 44, 7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(84, 104); ctx.lineTo(96, 76); ctx.lineTo(108, 104); ctx.fill(); for (k = 0; k < 3; k++) person(ctx, 150 + k * 22, 104, 34, 'rgba(143,208,255,.6)', {}); ctx.globalAlpha = 1;
      var sl = K.reduce ? 0.6 : Math.sin(t * 2) * 0.5 + 0.5; person(ctx, 0, 100, 74, K.mix('#b9c2d6', '#ffd166', lp * 0.6), { lean: -0.5 * sl, arms: 0.9 * sl, stride: sl });
      for (k = 0; k < np; k++) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(-10 + (k % 3) * 9, 50 + Math.floor(k / 3) * 9, 3, 0, TAU); ctx.fill(); }
      var wi = I.idx('whose'); d.text(wi < 0 ? 'whose?' : wi === 0 ? 'someone else' : 'me', 0, -116, 11, 'rgba(255,255,255,.7)');
      var kn = (I.v('known') || []).length; for (k = 0; k < 4; k++) { ctx.fillStyle = k < kn ? '#9bffb4' : 'rgba(255,255,255,.2)'; st.rr(222 + k * 16, 106, 12, 12, 3); ctx.fill(); }
    }
  });

  /* Self-determination — a stool with three legs: I chose it, I can do it, I am not alone in it. A short leg and the
     whole thing rocks. */
  tk('self-determination', {
    hint: 'Three legs: my choice, my skill, my people. Which one is short?', sky: [[0, '#161c2e'], [0.8, '#26304a'], [0.8, '#3a3024'], [1, '#221c14']],
    spots: [{ id: 'activity', x: 0, y: -100, below: false }, { id: 'why', x: -240, y: -90, below: false }, { id: 'missing', x: 0, y: 70, ly: 152 }, { id: 'changes', x: 240, y: 100 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, opts = st.by.missing.options || [], miss = opts.slice(0, 3).map(function (o) { return I.on('missing', o[0]); }), fixed = I.n('changes', 3), short = 0; miss.forEach(function (m, i) { if (m && i >= fixed) short++; });
      var rock = short && !K.reduce ? Math.sin(t * 2.4) * 0.05 * short : short * 0.04;
      ctx.save(); ctx.translate(0, 120); ctx.rotate(rock); ctx.translate(0, -120);
      ctx.fillStyle = '#c98a5a'; ctx.beginPath(); ctx.ellipse(0, -30, 110, 20, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#a66a3e'; ctx.fillRect(-110, -30, 220, 12);
      [[-80, '#ffd166', 'choice'], [0, '#8fd0ff', 'skill'], [80, '#ff8fb0', 'people']].forEach(function (L, i) { var sh = miss[i] && i >= fixed, len = sh ? 96 : 138; ctx.strokeStyle = L[1]; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(L[0], -18); ctx.lineTo(L[0] * 1.15, -18 + len); ctx.stroke(); if (miss[i] && i < fixed) { ctx.fillStyle = '#9bffb4'; st.rr(L[0] * 1.15 - 10, 100, 20, 20, 3); ctx.fill(); } d.text(L[2], L[0] * 1.15 + (i - 1) * 34, 60, 10.5, L[1], 700); });
      person(ctx, 0, -46, 56, '#fff3dc', { arms: 0.3 + short * 0.25 }); ctx.restore();
      var wi = I.frac('why'); ctx.fillStyle = 'rgba(255,255,255,.2)'; st.rr(-280, -74, 80, 8, 4); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(wi < 0 ? -240 : lerp(-276, -204, wi), -70, 8, 0, TAU); ctx.fill(); d.text('have to', -280, -56, 9.5, 'rgba(255,255,255,.6)', 500, 'left'); d.text('want to', -200, -56, 9.5, 'rgba(255,255,255,.6)', 500, 'right');
      for (k = 0; k < 3; k++) { ctx.fillStyle = k < fixed ? '#9bffb4' : 'rgba(255,255,255,.2)'; st.rr(220 + k * 18, 76, 13, 13, 3); ctx.fill(); }
    }
  });

  /* Habit loop — a small railway: the signal, the usual run, the reward at the station. The signal and the station
     stay where they are; a new branch is laid for the run in between. */
  tk('habit-loop', {
    hint: 'Keep the signal and the reward. Lay a new track between them', sky: [[0, '#141a28'], [1, '#202a3c']],
    spots: [{ id: 'habit', x: 0, y: 0 }, { id: 'cue', x: -190, y: 0, lx: -190, ly: -40 }, { id: 'routine', x: 0, y: -110, below: false }, { id: 'reward', x: 190, y: 0, lx: 190, ly: -40 }, { id: 'plan', x: 0, y: 124, ly: 160 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, np = I.has('plan'), useNew = np || A.plan > 0.4;
      ctx.lineCap = 'round'; ctx.strokeStyle = K.rgba('#8a93a8', useNew ? 0.4 : 0.9); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-190, 0); ctx.bezierCurveTo(-150, -150, 150, -150, 190, 0); ctx.stroke();
      ctx.strokeStyle = K.rgba('#9bffb4', useNew ? 1 : 0.3); ctx.setLineDash(np ? [] : [10, 8]); ctx.beginPath(); ctx.moveTo(-190, 0); ctx.bezierCurveTo(-150, 160, 150, 160, 190, 0); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 3; ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.moveTo(190, 20); ctx.bezierCurveTo(260, 180, -260, 180, -190, 20); ctx.stroke(); ctx.setLineDash([]);
      var cu = (I.v('cue') || []).length, bl = K.reduce ? 1 : (Math.floor(t * 2) % 2); st.glow(-190, 0, 40, '#ffd166', 0.3 + A.cue * 0.3); ctx.fillStyle = '#2a2e40'; st.rr(-204, -24, 28, 48, 8); ctx.fill(); ctx.fillStyle = bl ? '#ffd166' : '#5a4a1c'; ctx.beginPath(); ctx.arc(-190, -8, 8, 0, TAU); ctx.fill(); ctx.fillStyle = cu ? '#9bffb4' : '#2a4a34'; ctx.beginPath(); ctx.arc(-190, 12, 8, 0, TAU); ctx.fill();
      st.glow(190, 0, 44, '#ff8fb0', 0.3 + A.reward * 0.3); ctx.fillStyle = '#ff8fb0'; ctx.beginPath(); var hb = 1 + (K.reduce ? 0 : Math.sin(t * 4) * 0.08); ctx.save(); ctx.translate(190, 0); ctx.scale(hb * 1.6, hb * 1.6); ctx.moveTo(0, 9); ctx.bezierCurveTo(-14, -3, -6, -13, 0, -5); ctx.bezierCurveTo(6, -13, 14, -3, 0, 9); ctx.fill(); ctx.restore();
      var u = K.reduce ? 0.5 : (t * 0.2) % 1, iu = 1 - u, s = useNew ? 1 : -1, x = iu * iu * iu * -190 + 3 * iu * iu * u * -150 + 3 * iu * u * u * 150 + u * u * u * 190, y = (3 * iu * iu * u + 3 * iu * u * u) * 155 * s; ctx.fillStyle = useNew ? '#9bffb4' : '#e9e4d8'; st.rr(x - 15, y - 9, 30, 18, 5); ctx.fill();
      d.text('the old run', 0, -86, 10.5, 'rgba(255,255,255,.6)'); d.text('the new run', 0, 98, 10.5, '#9bffb4');
    }
  });

  /* Metacognition — the one who works, and the one on the balcony who watches the work: a map before, a gauge
     during, a mirror after. */
  tk('metacognition', {
    hint: 'One of you works. The other watches from the balcony', sky: [[0, '#141826'], [1, '#22283c']],
    spots: [{ id: 'task', x: -40, y: 96, ly: 150 }, { id: 'plan', x: -200, y: -60, below: false }, { id: 'monitor', x: 0, y: -60, below: false }, { id: 'evaluate', x: 200, y: -60, below: false }, { id: 'change', x: 250, y: 110 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, mo = (I.v('monitor') || []).length;
      ctx.fillStyle = '#2e3650'; ctx.fillRect(-290, -24, 580, 10); for (k = 0; k < 24; k++) ctx.fillRect(-286 + k * 25, -24, 4, 34); ctx.fillRect(-290, 6, 580, 5);
      person(ctx, 90, -24, 50, '#c4a6ff', { arms: 0.25, lean: -0.1 }); ctx.strokeStyle = 'rgba(196,166,255,.5)'; ctx.setLineDash([3, 5]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(84, -62); ctx.lineTo(-30, 60); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#5a4634'; ctx.fillRect(-110, 100, 140, 8); person(ctx, -40, 132, 62, '#fff3dc', { arms: 0.55 + (K.reduce ? 0 : Math.sin(t * 5) * 0.1) }); ctx.fillStyle = '#f3efe4'; st.rr(-84, 86, 34, 14, 2); ctx.fill();
      st.glow(-200, -80, 40, '#8fd0ff', A.plan * 0.5); ctx.fillStyle = I.has('plan') ? '#cfe6ff' : 'rgba(207,230,255,.3)'; st.rr(-226, -100, 52, 38, 3); ctx.fill(); ctx.strokeStyle = '#2a4a7a'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(-218, -70); ctx.quadraticCurveTo(-204, -96, -184, -80); ctx.stroke(); ctx.setLineDash([]);
      st.glow(0, -80, 40, '#ffd166', A.monitor * 0.5); ctx.fillStyle = '#1a1e2e'; ctx.beginPath(); ctx.arc(0, -78, 24, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4; ctx.stroke(); var na = Math.PI + 0.3 + Math.min(1, mo / 4) * 2.4 + (K.reduce ? 0 : Math.sin(t * 3) * 0.08); ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(Math.cos(na) * 19, -78 + Math.sin(na) * 19); ctx.stroke();
      st.glow(200, -80, 40, '#9bffb4', A.evaluate * 0.5); ctx.fillStyle = I.has('evaluate') ? '#d6ffe2' : 'rgba(214,255,226,.3)'; ctx.beginPath(); ctx.ellipse(200, -82, 18, 24, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.moveTo(200, -58); ctx.lineTo(200, -40); ctx.stroke();
      d.arrow(226, 124, 274, 96, I.has('change') ? '#9bffb4' : 'rgba(255,255,255,.3)', 3, null, -10);
    }
  });

  /* ABC — the same rain falls on two people. It is not the rain (A) that decides the face (C) but the glasses it is
     seen through (B). Change the glasses and look again (D). */
  tk('emotion-reappraisal', {
    hint: 'Same rain, different glasses, different face', sky: [[0, '#1c2030'], [0.8, '#2c3348'], [0.8, '#2a2e34'], [1, '#1a1c20']],
    spots: [{ id: 'a', x: 0, y: -130, below: false }, { id: 'b', x: -110, y: 6, ly: -34 }, { id: 'c', x: -110, y: 60, ly: 140 }, { id: 'patterns', x: -250, y: 60 }, { id: 'd', x: 130, y: 6, ly: -34 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, pt = (I.v('patterns') || []).length, dd = I.has('d') ? 1 : A.d;
      ctx.fillStyle = '#5a6278'; [[-60, -130, 50], [0, -140, 60], [60, -130, 50]].forEach(function (c) { ctx.beginPath(); ctx.ellipse(c[0], c[1], c[2], 24, 0, 0, TAU); ctx.fill(); });
      for (k = 0; k < 40; k++) { var x = -230 + (k * 53 % 480), y = -110 + ((k * 71 + t * 160) % 220); ctx.strokeStyle = 'rgba(170,195,235,.45)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 10); ctx.stroke(); }
      function face(x, glass, mood, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, 30, 44, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1a1c20'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); if (mood < 0) ctx.arc(x, 62, 16, Math.PI * 1.2, Math.PI * 1.8); else ctx.arc(x, 40, 16, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
        ctx.fillStyle = glass; ctx.strokeStyle = '#1a1c20'; ctx.lineWidth = 3; [-16, 16].forEach(function (o) { ctx.beginPath(); ctx.arc(x + o, 14, 13, 0, TAU); ctx.fill(); ctx.stroke(); }); ctx.beginPath(); ctx.moveTo(x - 3, 14); ctx.lineTo(x + 3, 14); ctx.stroke(); }
      face(-110, 'rgba(40,40,60,' + (0.75 + pt * 0.06) + ')', -1, '#b9c2d6'); ctx.globalAlpha = 0.35 + dd * 0.65; face(130, 'rgba(255,220,150,.55)', 1, '#ffe0b0'); ctx.globalAlpha = 1;
      d.arrow(-50, 30, 70, 30, dd > 0.3 ? '#9bffb4' : 'rgba(255,255,255,.3)', 3, [6, 6]); d.text('swap the glasses', 10, 50, 10, 'rgba(255,255,255,.6)');
      for (k = 0; k < 4; k++) { ctx.fillStyle = k < pt ? '#ff9f9f' : 'rgba(255,255,255,.2)'; ctx.fillRect(-276 + k * 14, 36, 9, 22); } d.text('always · never · must', -250, 26, 9, 'rgba(255,255,255,.5)');
    }
  });

  /* Self-efficacy — a staircase cut into small steps. Each one climbed is proof; someone like you is already ahead; a
     voice says go on; and breath keeps the legs steady. */
  tk('self-efficacy', {
    hint: 'Cut it into steps small enough to climb. Each one is proof', sky: [[0, '#151c30'], [1, '#27304e']],
    spots: [{ id: 'goal', x: 230, y: -130, below: false }, { id: 'rating', x: -250, y: -60, below: false }, { id: 'sources', x: -60, y: -110, below: false }, { id: 'steps', x: -40, y: 60, lx: 60, ly: 110, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('steps', 8, 4), done = I.n('steps', 8), rf = I.frac('rating'), S = (st.by.sources.options || []).map(function (o) { return I.on('sources', o[0]); });
      for (k = 0; k < n; k++) { var x = -220 + k * (420 / n), y = 130 - (k + 1) * (230 / n), w = 420 / n; ctx.fillStyle = k < done ? '#5fb88a' : '#3a4466'; ctx.fillRect(x, y, w + 1, 180 - y); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(x, y, w + 1, 4); }
      var pos = Math.max(0, Math.min(n - 1, done - 1 + (K.reduce ? 0 : 0))), px = -220 + (pos + 0.5) * (420 / n), py = 130 - (pos + 1) * (230 / n); person(ctx, px, py, 40, '#fff3dc', { arms: 0.5, stride: Math.sin(t * 4) * 0.3 });
      star(ctx, 230, -122, 8, '#ffd166', 0.4); st.glow(230, -122, 40, '#ffd166', 0.4 + A.goal * 0.3);
      ctx.globalAlpha = S[1] ? 1 : 0.3 + A.sources * 0.3; person(ctx, 150, 130 - (n - 1) * (230 / n) + 0, 36, '#8fd0ff', { arms: 0.8 }); ctx.globalAlpha = S[2] ? 1 : 0.3 + A.sources * 0.3; person(ctx, -262, 132, 40, '#ffb3c7', { arms: 0.3, armR: 0.9 }); for (k = 0; k < 3; k++) { ctx.strokeStyle = 'rgba(255,179,199,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-244, 96, 10 + k * 8 + (K.reduce ? 0 : (t * 10) % 8), -0.6, 0.3); ctx.stroke(); }
      ctx.globalAlpha = S[3] ? 1 : 0.3 + A.sources * 0.3; ctx.strokeStyle = '#7fe0d0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py - 20, 34 + (K.reduce ? 0 : Math.sin(t * 1.2) * 6), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,.18)'; st.rr(-256, -40, 12, 110, 6); ctx.fill(); var h = rf < 0 ? 20 : 14 + rf * 96; ctx.fillStyle = '#ffd166'; st.rr(-256, 70 - h, 12, h, 6); ctx.fill();
    }
  });

  /* Five whys — dig. The wilted leaf is what you see; each "why" is a layer down, and the thing to fix is at the
     root, not at the leaf. */
  tk('five-whys', {
    hint: 'The leaf is what you see. Dig — the fix is at the root', sky: [[0, '#a8d4ec'], [0.3, '#dcefe6'], [0.3, '#7a5a3c'], [1, '#2e2014']], light: true,
    spots: [{ id: 'problem', x: 0, y: -104, lx: 60, ly: -110, al: 'left' }, { id: 'whys', x: 0, y: 30, lx: 110, ly: 30, al: 'left' }, { id: 'checks', x: -230, y: 30, lx: -230, ly: 0 }, { id: 'fix', x: 0, y: 146, lx: 60, ly: 150, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('whys', 5), ck = (I.v('checks') || []).length, fx = I.has('fix');
      for (k = 0; k < 5; k++) { ctx.fillStyle = ['#7a5a3c', '#6a4c32', '#5a402a', '#4a3422', '#3a281a'][k]; ctx.fillRect(-2000, -56 + k * 40, 4000, 41); d.text('why?', -150, -36 + k * 40, 11, k < n ? '#ffe9a8' : 'rgba(255,233,168,.3)', 700); if (k < ck) { ctx.fillStyle = '#9bffb4'; ctx.beginPath(); ctx.arc(-190, -36 + k * 40, 4, 0, TAU); ctx.fill(); } }
      ctx.strokeStyle = fx ? '#5a9a4a' : '#8a7a3a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -56); ctx.quadraticCurveTo(fx ? 0 : 16, -90, fx ? 0 : 26, -110); ctx.stroke();
      [-1, 1].forEach(function (s) { ctx.fillStyle = fx ? '#5fb565' : '#b0a04a'; ctx.save(); ctx.translate(fx ? 0 : 20, -96); ctx.rotate(s * (fx ? 0.7 : 1.5) + (K.reduce ? 0 : Math.sin(t * 2) * 0.05)); ctx.beginPath(); ctx.ellipse(s * 16, 0, 18, 7, 0, 0, TAU); ctx.fill(); ctx.restore(); });
      var depth = Math.max(1, n); ctx.strokeStyle = '#e9d9b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -56); for (k = 0; k < depth; k++) ctx.lineTo((k % 2 ? 1 : -1) * 14, -36 + k * 40 + 20); ctx.stroke();
      var ry = -36 + (depth - 1) * 40 + 24; st.glow((depth % 2 ? -1 : 1) * 14, ry, 30, fx ? '#9bffb4' : '#ff7a6a', 0.6); ctx.fillStyle = fx ? '#9bffb4' : '#ff7a6a'; ctx.beginPath(); ctx.arc((depth % 2 ? -1 : 1) * 14, ry, 8, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(-70, -36 + Math.min(n, 4) * 40); ctx.rotate(-0.5 + (K.reduce ? 0 : Math.sin(t * 4) * 0.2)); ctx.fillStyle = '#b9bcc4'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(5, 16); ctx.lineTo(0, 20); ctx.lineTo(-5, 16); ctx.fill(); ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-2, -40, 4, 40); ctx.restore();
    }
  });

  // END FIGURES
  root.MinestModelFigures = { ids: ids, has: function (id) { return ids.indexOf(id) >= 0; } };
})(typeof window !== 'undefined' ? window : this);
