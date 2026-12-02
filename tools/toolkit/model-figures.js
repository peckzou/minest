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

  // ================================================================== DEFINE
  /* Socratic definition — a definition is a block of stone. Examples show what must stay; each counterexample knocks
     off a piece that should not be there; what is left is closer to the thing. */
  tk('socratic', {
    hint: 'Each counterexample knocks off a piece that should not be there', sky: [[0, '#1c1a22'], [0.8, '#2c2832'], [0.8, '#3a332a'], [1, '#221e18']],
    spots: [{ id: 'def', x: -170, y: 20, ly: 128 }, { id: 'examples', x: -20, y: -110, below: false }, { id: 'counter', x: 30, y: 60, ly: 128 }, { id: 'revised', x: 180, y: 10, ly: 128 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nc = I.n('counter', 6), ne = I.n('examples', 5), cut = Math.min(1, nc / 3), rev = I.has('revised');
      ctx.fillStyle = '#b9b2a4'; ctx.fillRect(-230, -60, 120, 160); ctx.fillStyle = '#d6cfc0'; ctx.fillRect(-230, -60, 120, 8); d.text('“X is …”', -170, 20, 12, '#3a332a', 700);
      d.arrow(-96, 20, 96, 20, 'rgba(255,255,255,.4)', 2, [5, 6]);
      var x = 180; ctx.fillStyle = rev ? '#efe9dc' : '#cfc8b8'; ctx.beginPath(); var w = lerp(60, 34, cut);
      ctx.moveTo(x - w, 100); ctx.lineTo(x - w, lerp(-60, 20, cut)); ctx.quadraticCurveTo(x - lerp(60, 20, cut), lerp(-60, -22, cut), x - lerp(60, 22, cut), lerp(-60, -40, cut)); ctx.quadraticCurveTo(x, lerp(-60, -86, cut), x + lerp(60, 22, cut), lerp(-60, -40, cut)); ctx.quadraticCurveTo(x + lerp(60, 20, cut), lerp(-60, -22, cut), x + w, lerp(-60, 20, cut)); ctx.lineTo(x + w, 100); ctx.fill();
      if (cut > 0.5) { ctx.fillStyle = '#3a332a'; ctx.beginPath(); ctx.arc(x - 8, -46, 2, 0, TAU); ctx.arc(x + 8, -46, 2, 0, TAU); ctx.fill(); }
      for (k = 0; k < nc; k++) { ctx.fillStyle = '#9a9384'; ctx.save(); ctx.translate(20 + k * 22, 96 - (k % 2) * 6); ctx.rotate(k); ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(0, -7); ctx.lineTo(9, 5); ctx.fill(); ctx.restore(); }
      for (k = 0; k < Math.max(ne, 1); k++) { ctx.globalAlpha = k < ne ? 1 : 0.3; ctx.strokeStyle = '#9bffb4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-60 + k * 26, -112); ctx.lineTo(-54 + k * 26, -104); ctx.lineTo(-42 + k * 26, -122); ctx.stroke(); } ctx.globalAlpha = 1;
      var sw = K.reduce ? 0 : Math.max(0, Math.sin(t * 3)) * 0.5; ctx.save(); ctx.translate(120, -30); ctx.rotate(-0.6 + sw); ctx.fillStyle = '#8a8f9c'; ctx.fillRect(-6, -34, 12, 24); ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-2, -10, 4, 40); ctx.restore();
    }
  });

  /* Necessary and sufficient — gates in a row that must all be passed, and doors side by side any one of which lets
     you in. A real case walks up and is tested at both. */
  tk('conditions', {
    hint: 'Every gate in the row must open. Any one of the doors is enough', sky: [[0, '#141a2a'], [0.8, '#222c44'], [0.8, '#2c2c36'], [1, '#1a1a22']],
    spots: [{ id: 'necessary', x: -150, y: -30, ly: -100 }, { id: 'sufficient', x: 170, y: -30, ly: -100 }, { id: 'cases', x: 0, y: 130, ly: 158 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nn = I.n('necessary', 5, 2), ns = I.n('sufficient', 4, 2), cs = I.v('cases') || [];
      for (k = 0; k < nn; k++) { var x = -250 + k * (200 / (nn - 1 || 1)); ctx.strokeStyle = k < I.n('necessary', 5) ? '#8fd0ff' : 'rgba(143,208,255,.3)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, 50); ctx.lineTo(x, -40); ctx.lineTo(x + 26, -40); ctx.lineTo(x + 26, 50); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x + 26 * Math.abs(Math.cos(t * 0.8 + k)), 10); ctx.stroke(); }
      d.text('ALL of these', -150, 76, 10.5, '#8fd0ff', 700);
      for (k = 0; k < ns; k++) { var y = -70 + k * (120 / (ns - 1 || 1)); ctx.fillStyle = k < I.n('sufficient', 4) ? '#ffd166' : 'rgba(255,209,102,.3)'; st.rr(150, y - 14, 44, 28, 4); ctx.fill(); ctx.fillStyle = '#141a2a'; ctx.beginPath(); ctx.arc(186, y, 2.5, 0, TAU); ctx.fill(); d.arrow(100, 10, 146, y, 'rgba(255,209,102,.5)', 1.6, [3, 4]); }
      d.text('ANY of these', 172, 76, 10.5, '#ffd166', 700); st.glow(250, 0, 40, '#9bffb4', 0.4); d.text('X', 250, 0, 26, '#9bffb4', 800);
      var u = K.reduce ? 0.4 : (t * 0.12) % 1; person(ctx, -290 + u * 380, 52, 34, '#fff3dc', { stride: Math.sin(t * 8) });
      for (k = 0; k < Math.max(cs.length, 1) && k < 6; k++) { var c = cs[k], xx = -70 + k * 28; person(ctx, xx, 132, 26, c ? '#d9c4a3' : 'rgba(255,255,255,.25)', {}); if (c) { ctx.fillStyle = c.a ? '#8fd0ff' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(xx - 5, 96, 3.5, 0, TAU); ctx.fill(); ctx.fillStyle = c.b ? '#ffd166' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(xx + 5, 96, 3.5, 0, TAU); ctx.fill(); } }
    }
  });

  /* Conceptual analysis — a word is a country on a map: districts for its different uses, a heartland of clear cases,
     a marsh of borderline ones, and the neighbours it is defined against. */
  tk('conceptual-analysis', {
    hint: 'A word as a country: its heartland, its marshes, its neighbours', sky: [[0, '#e9dfc6'], [1, '#d6c8a4']], light: true,
    spots: [{ id: 'concept', x: 0, y: -150, below: false }, { id: 'senses', x: -80, y: -40, ly: -80 }, { id: 'clear', x: 10, y: 30, ly: 60 }, { id: 'border', x: 150, y: 70, ly: 110 }, { id: 'contrast', x: -240, y: 100, ly: 140 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, ns = I.n('senses', 4, 1), nc = I.n('clear', 6), nb = I.n('border', 6), ink = '#4a3a22';
      function land(cx, cy, rx, ry, seed, fill, dash) { ctx.beginPath(); for (k = 0; k <= 40; k++) { var a = k / 40 * TAU, r = 1 + Math.sin(a * 3 + seed) * 0.12 + Math.sin(a * 5 + seed * 2) * 0.07; ctx.lineTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r); } ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = ink; ctx.lineWidth = 1.6; if (dash) ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]); }
      land(-250, 60, 60, 80, 4, K.rgba('#8a9a7a', 0.35 + (I.has('contrast') ? 0.4 : A.contrast * 0.4))); land(270, -90, 60, 60, 9, 'rgba(138,154,122,.3)');
      land(20, 10, 190, 120, 1, '#f3ead0'); land(150, 70, 70, 46, 2, K.rgba('#7fa0a0', 0.3 + A.border * 0.3), [4, 4]);
      for (k = 1; k < ns; k++) { ctx.strokeStyle = K.rgba(ink, 0.6); ctx.lineWidth = 1.2; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(20 + Math.cos(k * 2.1) * 20, 10); ctx.lineTo(20 + Math.cos(k * 2.1 + 1) * 180, 10 + Math.sin(k * 2.1 + 1) * 112); ctx.stroke(); ctx.setLineDash([]); }
      st.glow(10, 20, 60, '#c9783a', 0.25 + A.clear * 0.3); for (k = 0; k < Math.max(nc, 1); k++) { ctx.fillStyle = k < nc ? '#b5651d' : 'rgba(181,101,29,.3)'; var hx = -20 + (k % 3) * 28, hy = 8 + Math.floor(k / 3) * 26; ctx.fillRect(hx - 6, hy, 12, 10); ctx.beginPath(); ctx.moveTo(hx - 9, hy); ctx.lineTo(hx, hy - 9); ctx.lineTo(hx + 9, hy); ctx.fill(); }
      for (k = 0; k < nb; k++) { ctx.strokeStyle = '#3f6a6a'; ctx.lineWidth = 1.4; var rx = 120 + (k % 3) * 28, ry = 60 + Math.floor(k / 3) * 22; ctx.beginPath(); ctx.moveTo(rx, ry + 8); ctx.lineTo(rx, ry - 6); ctx.moveTo(rx - 4, ry + 8); ctx.lineTo(rx - 7, ry - 2); ctx.moveTo(rx + 4, ry + 8); ctx.lineTo(rx + 7, ry - 2); ctx.stroke(); }
      ctx.font = 'italic 700 20px Georgia,serif'; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.fillText('the word', 0, -118);
      ctx.save(); ctx.translate(-270, -140); ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.stroke(); ctx.rotate(K.reduce ? 0 : Math.sin(t * 0.6) * 0.1); ctx.fillStyle = '#a0402a'; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(-4, 0); ctx.lineTo(4, 0); ctx.fill(); ctx.restore();
    }
  });

  /* Drawing a distinction — one word goes into the prism and comes out as several: the question was really several
     questions, and each ray lands on its own answer. */
  tk('distinction', {
    hint: 'One word in, several meanings out — answer the question once for each', sky: [[0, '#0e1220'], [1, '#1a2036']],
    spots: [{ id: 'question', x: -240, y: 0, ly: 40 }, { id: 'term', x: -40, y: 0, ly: 96 }, { id: 'senses', x: 90, y: -30, ly: -130 }, { id: 'grid', x: 220, y: 0, lx: 276, ly: 130, al: 'right' }, { id: 'result', x: -240, y: 120 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('senses', 5, 2), cols = ['#ff8a6b', '#ffd166', '#9bffb4', '#8fd0ff', '#c4a6ff'];
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-270, 0); ctx.lineTo(-52, 0); ctx.stroke(); if (!K.reduce) { var u = (t * 0.6) % 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lerp(-270, -52, u), 0, 4, 0, TAU); ctx.fill(); }
      for (k = 0; k < n; k++) { var a = (k - (n - 1) / 2) * 0.24, ex = 220, ey = Math.tan(a) * 250, real = k < I.n('senses', 5); ctx.strokeStyle = K.rgba(cols[k], real ? 0.95 : 0.3); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-22, a * 30); ctx.lineTo(ex, ey); ctx.stroke(); ctx.fillStyle = '#12182a'; st.rr(ex, ey - 13, 50, 26, 6); ctx.fill(); ctx.strokeStyle = cols[k]; ctx.lineWidth = 1.6; ctx.stroke(); d.text(I.has('grid') && real ? (k % 2 ? 'no' : 'yes') : '?', ex + 25, ey, 12, cols[k], 800); }
      st.glow(-40, 0, 70, '#ffffff', 0.15 + A.term * 0.25); ctx.fillStyle = 'rgba(200,225,255,.22)'; ctx.strokeStyle = '#e6f0ff'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-40, -56); ctx.lineTo(-90, 46); ctx.lineTo(10, 46); ctx.closePath(); ctx.fill(); ctx.stroke(); d.text('word', -40, 16, 12, '#fff', 700);
      ctx.fillStyle = I.has('result') ? '#9bffb4' : 'rgba(255,255,255,.25)'; st.rr(-266, 96, 52, 26, 6); ctx.fill();
    }
  });

  /* Hermeneutic circle — a jigsaw with the lid lost. A guess at the whole picture tells you where the pieces go; the
     pieces that will not fit tell you the guess was wrong; round and round, closer each time. */
  tk('hermeneutic-circle', {
    hint: 'Guess the picture, place the pieces, change the guess — round again', sky: [[0, '#171a28'], [1, '#262a40']],
    spots: [{ id: 'object', x: -30, y: -150, below: false }, { id: 'presupp', x: -250, y: -40, below: false }, { id: 'whole', x: -30, y: 0, ly: 120 }, { id: 'parts', x: 190, y: 60, ly: 120 }, { id: 'revised', x: 230, y: -100, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, r, c, np = I.n('parts', 4), rev = I.has('revised'), hue = rev ? '#9bffb4' : '#8fd0ff';
      ctx.fillStyle = '#0f1220'; st.rr(-150, -100, 240, 200, 6); ctx.fill();
      ctx.globalAlpha = 0.25 + (I.has('whole') ? 0.3 : A.whole * 0.3); ctx.fillStyle = hue; ctx.beginPath(); ctx.moveTo(-150, 100); ctx.lineTo(-90, 10); ctx.lineTo(-40, 60); ctx.lineTo(10, -20); ctx.lineTo(90, 100); ctx.fill(); ctx.beginPath(); ctx.arc(40, -56, 20, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      for (r = 0; r < 4; r++) for (c = 0; c < 5; c++) { var miss = (r * 5 + c) % 7 === 3 && (r * 5 + c) / 7 < np + 0.5 && !rev; ctx.strokeStyle = miss ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2; ctx.strokeRect(-150 + c * 48, -100 + r * 50, 48, 50); if (!miss) { ctx.beginPath(); ctx.arc(-150 + c * 48 + 48, -100 + r * 50 + 25, 6, -1.57, 1.57); ctx.stroke(); } }
      for (c = 0; c < Math.max(np, 1); c++) { ctx.globalAlpha = c < np ? 1 : 0.3; ctx.save(); ctx.translate(160 + (c % 2) * 54, 20 + Math.floor(c / 2) * 56); ctx.rotate(0.4 * (c + 1) + (K.reduce ? 0 : Math.sin(t * 2 + c) * 0.1)); ctx.fillStyle = '#ff9f6b'; ctx.fillRect(-18, -18, 36, 36); ctx.beginPath(); ctx.arc(18, 0, 6, -1.57, 1.57); ctx.fill(); ctx.restore(); } ctx.globalAlpha = 1;
      ctx.strokeStyle = K.rgba('#ffd166', 0.6); ctx.lineWidth = 2.4; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 14; ctx.beginPath(); ctx.ellipse(40, 0, 230, 136, 0, -2.6, 0.4); ctx.stroke(); ctx.beginPath(); ctx.ellipse(40, 0, 230, 136, 0, 0.6, 3.5); ctx.stroke(); ctx.setLineDash([]);
      var pp = I.n('presupp', 4); ctx.strokeStyle = '#c4a6ff'; ctx.lineWidth = 3; [-262, -238].forEach(function (x) { ctx.beginPath(); ctx.arc(x, -40, 11, 0, TAU); ctx.stroke(); }); for (c = 0; c < pp; c++) { ctx.fillStyle = '#c4a6ff'; ctx.beginPath(); ctx.arc(-268 + c * 12, -14, 3, 0, TAU); ctx.fill(); }
      star(ctx, 230, -100, rev ? 7 : 4, rev ? '#9bffb4' : 'rgba(255,255,255,.35)', 0.3);
    }
  });

  /* Phenomenological description — put the theories outside the brackets, and look at the cup: its colour, its weight
     in the hand, its warmth, the way it is there. */
  tk('phenomenological-description', {
    hint: 'Set the explanations outside the brackets. What is it like?', sky: [[0, '#1b1a24'], [0.78, '#2a2836'], [0.78, '#3a3028'], [1, '#221c16']],
    spots: [{ id: 'experience', x: 0, y: 40, ly: 132 }, { id: 'bracket', x: -230, y: -60, below: false }, { id: 'describe', x: 230, y: 100 }, { id: 'aspects', x: 0, y: -40, ly: -150 }, { id: 'essence', x: 0, y: 10, lx: 110, ly: 10, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nb = I.n('bracket', 5), as = (I.v('aspects') || []).length, es = I.has('essence');
      ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 5; ctx.lineCap = 'round'; [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.moveTo(s * 96, -110); ctx.lineTo(s * 120, -110); ctx.lineTo(s * 120, 110); ctx.lineTo(s * 96, 110); ctx.stroke(); });
      for (k = 0; k < Math.max(nb, 2); k++) { var out = k < nb ? 1 : A.bracket, x = lerp(-60 + k * 30, -270 + (k % 2) * 60, out), y = lerp(-80, -110 + k * 44, out); ctx.globalAlpha = k < nb ? 0.9 : 0.35; ctx.fillStyle = '#c4a6ff'; st.rr(x - 26, y - 9, 52, 18, 4); ctx.fill(); d.text(['theory', 'cause', 'label', 'habit', 'use'][k], x, y, 9.5, '#1b1a24', 700); } ctx.globalAlpha = 1;
      st.glow(0, 30, 90 + (es ? 30 : 0), '#ffcf8a', 0.25 + A.experience * 0.2 + (es ? 0.25 : 0));
      ctx.fillStyle = '#d98a5a'; ctx.beginPath(); ctx.moveTo(-42, -10); ctx.lineTo(42, -10); ctx.quadraticCurveTo(40, 70, 18, 78); ctx.lineTo(-18, 78); ctx.quadraticCurveTo(-40, 70, -42, -10); ctx.fill(); ctx.strokeStyle = '#d98a5a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(48, 30, 20, -1.2, 1.2); ctx.stroke(); ctx.fillStyle = '#5a2e1a'; ctx.beginPath(); ctx.ellipse(0, -10, 42, 9, 0, 0, TAU); ctx.fill();
      for (k = 0; k < 3; k++) { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-16 + k * 16, -22); ctx.quadraticCurveTo(-22 + k * 16 + Math.sin(t * 2 + k) * 6, -42, -16 + k * 16, -62); ctx.stroke(); }
      for (k = 0; k < 6; k++) { var a = -Math.PI + (k + 0.5) * Math.PI / 6, on = k < as; ctx.strokeStyle = on ? '#ffe9a8' : 'rgba(255,233,168,.2)'; ctx.lineWidth = on ? 2 : 1; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 56, 20 + Math.sin(a) * 56); ctx.lineTo(Math.cos(a) * 88, 20 + Math.sin(a) * 88); ctx.stroke(); }
      ctx.fillStyle = I.has('describe') ? '#f3efe4' : 'rgba(243,239,228,.3)'; st.rr(206, 72, 48, 60, 3); ctx.fill(); ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 1; for (k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(212, 84 + k * 9); ctx.lineTo(248 - (k % 2) * 8, 84 + k * 9); ctx.stroke(); }
    }
  });

  /* Genus and differentia — a cage of the broader kind, the other creatures that live in it, and the one mark that
     picks this one out from all of them. */
  tk('genus-differentia', {
    hint: 'Which kind does it belong to — and what sets it apart from the rest of the kind?', sky: [[0, '#14202a'], [1, '#1e3038']],
    spots: [{ id: 'term', x: -60, y: 20, ly: 76 }, { id: 'genus', x: 20, y: -130, below: false }, { id: 'siblings', x: 130, y: 20, ly: 76 }, { id: 'differentia', x: -60, y: -40, lx: -180, ly: -60, al: 'right' }, { id: 'cases', x: 250, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, ns = I.n('siblings', 5, 2), df = I.has('differentia') || A.differentia > 0.3, cs = I.v('cases') || [];
      ctx.strokeStyle = K.rgba('#8fd0ff', 0.6 + A.genus * 0.4); ctx.lineWidth = 2.4 + A.genus * 2; ctx.setLineDash([8, 6]); st.rr(-150, -100, 380, 200, 26); ctx.stroke(); ctx.setLineDash([]); d.text('the broader kind', 20, -84, 11, '#8fd0ff', 700);
      function bird(x, y, col, crest) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, 20, 14, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x + 16, y - 12, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(x + 24, y - 14); ctx.lineTo(x + 34, y - 11); ctx.lineTo(x + 24, y - 8); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y + 13); ctx.lineTo(x - 4, y + 24); ctx.moveTo(x + 6, y + 13); ctx.lineTo(x + 6, y + 24); ctx.stroke();
        if (crest) { st.glow(x + 14, y - 26, 26, '#ff6b8a', 0.6); ctx.fillStyle = '#ff6b8a'; for (var j = -1; j <= 1; j++) { ctx.beginPath(); ctx.ellipse(x + 14 + j * 6, y - 26 + (K.reduce ? 0 : Math.sin(t * 3 + j)), 3.5, 9, j * 0.4, 0, TAU); ctx.fill(); } } }
      bird(-60, 24, '#e9e4d8', df); for (k = 0; k < ns; k++) { ctx.globalAlpha = k < I.n('siblings', 5) ? 0.9 : 0.3; bird(40 + (k % 3) * 64, -30 + Math.floor(k / 3) * 70 + (k % 2) * 16, '#9aa6bc', false); } ctx.globalAlpha = 1;
      for (k = 0; k < Math.max(cs.length, 2) && k < 5; k++) { var c = cs[k]; ctx.fillStyle = !c ? 'rgba(255,255,255,.2)' : (!!c.a === !!c.b ? '#9bffb4' : '#ff9f9f'); st.rr(214 + k * 16, 104, 12, 12, 3); ctx.fill(); }
    }
  });

  /* Reflective equilibrium — principles on one pan, firm judgments about cases on the other. Neither is sacred: take a
     little from whichever side is out, until the beam lies level. */
  tk('reflective-equilibrium', {
    hint: 'Principles on one pan, judgments on the other. Adjust either until it lies level', sky: [[0, '#151a2a'], [1, '#242c44']],
    spots: [{ id: 'principles', x: -150, y: 30, ly: 100 }, { id: 'judgments', x: 150, y: 30, ly: 100 }, { id: 'cases', x: 0, y: 140, ly: 162 }, { id: 'revise', x: 0, y: -130, below: false }, { id: 'view', x: 250, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, np = I.n('principles', 6), nj = I.n('judgments', 6), cs = I.v('cases') || [], clash = cs.filter(function (c) { return !!c.a !== !!c.b; }).length, done = I.has('view');
      var tilt = done ? 0 : K.clamp((nj - np) * 0.05 + clash * 0.06, -0.3, 0.3) + (K.reduce ? 0 : Math.sin(t * 1.5) * 0.02);
      ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 120); ctx.lineTo(0, -60); ctx.stroke(); ctx.fillStyle = '#e9e4d8'; ctx.beginPath(); ctx.moveTo(-40, 124); ctx.lineTo(40, 124); ctx.lineTo(0, 100); ctx.fill();
      ctx.save(); ctx.translate(0, -60); ctx.rotate(tilt); ctx.beginPath(); ctx.moveTo(-170, 0); ctx.lineTo(170, 0); ctx.stroke();
      [[-150, np, '#8fd0ff', A.principles, 1], [150, nj, '#ffd166', A.judgments, 0]].forEach(function (p) { ctx.save(); ctx.translate(p[0], 0); ctx.rotate(-tilt); ctx.strokeStyle = 'rgba(233,228,216,.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-40, 80); ctx.moveTo(0, 0); ctx.lineTo(40, 80); ctx.stroke(); ctx.fillStyle = '#5a6278'; ctx.beginPath(); ctx.ellipse(0, 82, 50, 9, 0, 0, TAU); ctx.fill(); st.glow(0, 60, 50, p[2], p[3] * 0.4);
        for (k = 0; k < p[1]; k++) { ctx.fillStyle = p[2]; if (p[4]) st.rr(-22, 70 - k * 9, 44, 8, 2); else { ctx.beginPath(); ctx.arc(-18 + (k % 3) * 18, 70 - Math.floor(k / 3) * 14, 8, 0, TAU); } ctx.fill(); } ctx.restore(); });
      ctx.restore();
      var ri = I.idx('revise'); d.text(ri < 0 ? 'revise which?' : 'revise ↔', 0, -112, 11, ri < 0 ? 'rgba(255,255,255,.5)' : '#9bffb4', 700);
      for (k = 0; k < Math.max(cs.length, 2) && k < 6; k++) { var c = cs[k]; ctx.fillStyle = !c ? 'rgba(255,255,255,.2)' : (!!c.a === !!c.b ? '#9bffb4' : '#ff9f9f'); ctx.beginPath(); ctx.arc(-40 + k * 16, 140, 5, 0, TAU); ctx.fill(); }
      star(ctx, 250, -110, done ? 7 : 4, done ? '#9bffb4' : 'rgba(255,255,255,.35)', 0.3);
    }
  });

  /* Ideal type — the drawing-board version, all straight lines, laid over the real building. Nothing real matches it;
     the point is to see exactly where the real one leaves the lines, and ask why. */
  tk('ideal-type', {
    hint: 'The clean drawing over the real thing. Where does it leave the lines?', sky: [[0, '#101a2c'], [1, '#182840']],
    spots: [{ id: 'phenomenon', x: 0, y: -150, below: false }, { id: 'features', x: -220, y: -40, below: false }, { id: 'case', x: 0, y: 60, ly: 132 }, { id: 'grid', x: 220, y: 0, ly: 40 }, { id: 'why', x: 220, y: 110 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nf = I.n('features', 6, 3), g = I.has('grid') || A.grid > 0.3;
      for (k = -7; k <= 7; k++) { ctx.strokeStyle = 'rgba(143,208,255,.08)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(k * 40, -200); ctx.lineTo(k * 40, 180); ctx.moveTo(-320, k * 40); ctx.lineTo(320, k * 40); ctx.stroke(); }
      ctx.globalAlpha = 0.5 + (I.has('case') ? 0.5 : A.case * 0.4); ctx.fillStyle = '#b9a58a'; ctx.beginPath(); ctx.moveTo(-108, 100); ctx.lineTo(-96, -34); ctx.lineTo(-30, -52); ctx.lineTo(6, -98); ctx.lineTo(52, -44); ctx.lineTo(112, -22); ctx.lineTo(102, 100); ctx.fill(); ctx.fillStyle = '#6a563c'; [[-70, 0], [-20, 6], [40, -4], [-66, 50], [50, 52]].forEach(function (w, i) { ctx.fillRect(w[0], w[1], 22 + (i % 2) * 6, 26); }); ctx.fillStyle = '#8a6a4a'; ctx.fillRect(112, 40, 30, 60); ctx.globalAlpha = 1;
      ctx.strokeStyle = K.rgba('#8fd0ff', 0.9); ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.lineDashOffset = -t * 8; ctx.beginPath(); ctx.moveTo(-100, 100); ctx.lineTo(-100, -40); ctx.lineTo(0, -100); ctx.lineTo(100, -40); ctx.lineTo(100, 100); ctx.closePath(); ctx.stroke(); for (k = 0; k < 6; k++) ctx.strokeRect(-76 + (k % 3) * 56, -10 + Math.floor(k / 3) * 54, 28, 28); ctx.setLineDash([]);
      if (g) [[112, 40, 30, 60], [-108, -34, 14, 20], [6, -98, 20, 20]].forEach(function (r) { ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(r[0] + r[2] / 2, r[1] + r[3] / 2, 24 + (K.reduce ? 0 : Math.sin(t * 3) * 2), 0, TAU); ctx.stroke(); });
      for (k = 0; k < nf; k++) { ctx.fillStyle = k < I.n('features', 6) ? '#8fd0ff' : 'rgba(143,208,255,.25)'; st.rr(-270, -20 + k * 16, 70 - (k % 3) * 12, 9, 3); ctx.fill(); }
      d.text(I.has('why') ? 'why: noted' : 'why?', 220, 96, 12, I.has('why') ? '#9bffb4' : 'rgba(255,255,255,.5)', 700);
    }
  });

  /* Symbolic interaction — the same thing passes between two people and is not the same thing: to one it is a gift,
     to the other a debt. What it means is made between them, and can be made again. */
  tk('symbolic-interaction', {
    hint: 'One thing between two people — and two meanings', sky: [[0, '#18162a'], [0.82, '#28243e'], [0.82, '#2c2a30'], [1, '#1a181c']],
    spots: [{ id: 'situation', x: 0, y: 40, ly: 150 }, { id: 'people', x: -150, y: 60, lx: -230, ly: 60, al: 'left' }, { id: 'grid', x: 0, y: -90, ly: -160 }, { id: 'labels', x: 150, y: 60, lx: 236, ly: 60, al: 'left' }, { id: 'shift', x: 0, y: -40, ly: -10 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, np = I.n('people', 4, 2), sh = I.has('shift') ? 1 : A.shift, lb = I.has('labels');
      for (k = 0; k < np; k++) { var s = k % 2 ? 1 : -1, x = s * (120 + Math.floor(k / 2) * 46), c = ['#ffb38a', '#8fd0ff', '#ffd166', '#c4a6ff'][k]; ctx.globalAlpha = k < Math.max(2, I.n('people', 4)) ? 1 : 0.35; person(ctx, x, 110, 76 - Math.floor(k / 2) * 14, c, { arms: 0.2, armR: s < 0 ? 0.55 : 0.2 }); if (lb && k < 2) { ctx.fillStyle = '#f3efe4'; st.rr(x - 20, 30, 40, 14, 3); ctx.fill(); } }
      ctx.globalAlpha = 1; var bob = K.reduce ? 0 : Math.sin(t * 2) * 3; st.glow(0, 46 + bob, 40, '#ffffff', 0.3 + A.situation * 0.3); ctx.fillStyle = '#e8566c'; st.rr(-16, 32 + bob, 32, 28, 4); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.fillRect(-3, 32 + bob, 6, 28); ctx.fillRect(-16, 43 + bob, 32, 5);
      [[-100, '#ffb38a', 0], [100, '#8fd0ff', 1]].forEach(function (b) { var x = b[0]; ctx.fillStyle = '#12101e'; ctx.beginPath(); ctx.ellipse(x, -90, 62, 40, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = b[1]; ctx.lineWidth = 2 + A.grid * 2; ctx.stroke(); [[x * 0.72, -44, 6], [x * 0.6, -28, 4]].forEach(function (c) { ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, TAU); ctx.stroke(); });
        if (b[2] === 0 || sh > 0.5) { ctx.fillStyle = '#ff6b8a'; ctx.beginPath(); ctx.moveTo(x, -76); ctx.bezierCurveTo(x - 20, -92, x - 8, -108, x, -96); ctx.bezierCurveTo(x + 8, -108, x + 20, -92, x, -76); ctx.fill(); } else { ctx.strokeStyle = '#b9c2d6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x - 9, -90, 9, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 9, -90, 9, 0, TAU); ctx.stroke(); } });
      d.text(sh > 0.5 ? 'a shared meaning' : 'a gift · a debt', 0, -136, 10.5, 'rgba(255,255,255,.65)');
    }
  });

  /* Narrative identity — a life as a book lying open: chapters already written, the page where it turned, and the
     page still white. */
  tk('narrative-identity', {
    hint: 'Chapters written, the page where it turned, and one page still white', sky: [[0, '#1c1820'], [1, '#2c2630']],
    spots: [{ id: 'chapters', x: -150, y: 0, ly: 130 }, { id: 'turning', x: 0, y: -20, ly: -130 }, { id: 'shape', x: 0, y: 60, ly: 100 }, { id: 'values', x: -250, y: -110, below: false }, { id: 'next', x: 150, y: 0, ly: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('chapters', 7), si = I.idx('shape'), nx = I.has('next');
      st.glow(0, 0, 260, '#ffcf8a', 0.14); ctx.fillStyle = '#5a3a26'; st.rr(-250, -100, 500, 212, 8); ctx.fill();
      ctx.fillStyle = '#f6efdc'; ctx.beginPath(); ctx.moveTo(0, -92); ctx.quadraticCurveTo(-120, -112, -240, -92); ctx.lineTo(-240, 100); ctx.quadraticCurveTo(-120, 82, 0, 100); ctx.fill(); ctx.fillStyle = nx ? '#f6efdc' : '#fffdf4'; ctx.beginPath(); ctx.moveTo(0, -92); ctx.quadraticCurveTo(120, -112, 240, -92); ctx.lineTo(240, 100); ctx.quadraticCurveTo(120, 82, 0, 100); ctx.fill();
      for (k = 0; k < Math.max(n, 1); k++) { ctx.globalAlpha = k < n ? 1 : 0.25; ctx.fillStyle = '#7a5a3a'; ctx.fillRect(-222, -74 + k * 22, 60 + (k * 37 % 90), 3); ctx.fillStyle = '#b5651d'; ctx.font = '700 11px Georgia,serif'; ctx.textAlign = 'left'; ctx.fillText(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][k], -238, -70 + k * 22); } ctx.globalAlpha = 1;
      if (nx) for (k = 0; k < 4; k++) { ctx.fillStyle = '#7a5a3a'; ctx.fillRect(30, -60 + k * 22, 150 - k * 20, 3); } else { var bl = K.reduce ? 1 : Math.floor(t * 2) % 2; ctx.fillStyle = bl ? '#5a3a26' : 'transparent'; ctx.fillRect(30, -66, 2, 16); }
      var lift = K.reduce ? 0.3 : 0.3 + Math.sin(t * 1.2) * 0.12; ctx.fillStyle = '#efe6cc'; ctx.beginPath(); ctx.moveTo(0, -92); ctx.quadraticCurveTo(60 * lift, -130, 110 * lift + 20, -96 - 30 * lift); ctx.lineTo(110 * lift + 20, 92 - 30 * lift); ctx.quadraticCurveTo(60 * lift, 80, 0, 100); ctx.fill(); ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-40, 60); ctx.lineTo(0, 60); ctx.lineTo(40, si < 0 ? 60 : si === 0 ? 34 : si === 1 ? 86 : 60); ctx.stroke();
      ctx.fillStyle = I.has('values') ? '#e8566c' : 'rgba(232,86,108,.4)'; ctx.beginPath(); ctx.moveTo(-262, -150); ctx.lineTo(-238, -150); ctx.lineTo(-238, -84); ctx.lineTo(-250, -96); ctx.lineTo(-262, -84); ctx.fill();
    }
  });

  /* Looking-glass self — I do not see myself; I see what I imagine they see. Between me and the audience stands a
     mirror, and how much of what is in it is theirs and how much is mine is the question. */
  tk('looking-glass', {
    hint: 'The mirror shows what I imagine they see. How much of it is really theirs?', sky: [[0, '#151826'], [0.82, '#232840'], [0.82, '#28282e'], [1, '#18181c']],
    spots: [{ id: 'audience', x: 210, y: 40, ly: 132 }, { id: 'appear', x: 20, y: -10, ly: -150 }, { id: 'judgment', x: 130, y: -80, below: false }, { id: 'feeling', x: -180, y: 60, ly: 132 }, { id: 'basis', x: 20, y: 96, ly: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, bi = I.idx('basis'), fog = bi < 0 ? 0.5 : bi === 0 ? 0.05 : bi === 1 ? 0.4 : 0.8, fl = (I.v('feeling') || []).length;
      for (k = 0; k < 4; k++) person(ctx, 180 + k * 26, 110 - (k % 2) * 6, 58, K.rgba('#8fa8ff', 0.5 + A.audience * 0.4), { arms: 0.2 });
      ctx.fillStyle = '#8a6a3a'; st.rr(-36, -116, 112, 208, 56); ctx.fill(); var g = ctx.createLinearGradient(-26, -106, 66, 82); g.addColorStop(0, '#cfe6f5'); g.addColorStop(1, '#8fb8d0'); ctx.fillStyle = g; st.rr(-26, -106, 92, 188, 46); ctx.fill();
      ctx.save(); st.rr(-26, -106, 92, 188, 46); ctx.clip(); var sc = 0.75 + (I.has('judgment') ? 0.25 : 0) + (K.reduce ? 0 : Math.sin(t * 1.3) * 0.12); person(ctx, 20, 70, 110 * sc, '#3a4a6a', { arms: 0.2 }); ctx.fillStyle = 'rgba(230,240,250,' + fog + ')'; ctx.fillRect(-30, -110, 100, 200); ctx.restore();
      person(ctx, -180, 110, 96, '#fff3dc', { arms: 0.2 + fl * 0.1 }); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([3, 5]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-170, 26); ctx.lineTo(-20, -10); ctx.stroke(); ctx.setLineDash([]);
      for (k = 0; k < 4; k++) { ctx.fillStyle = k < fl ? '#ff8fb0' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(-200 + k * 13, 124, 4, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#12101e'; ctx.beginPath(); ctx.ellipse(130, -90, 44, 24, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8fa8ff'; ctx.lineWidth = 1.6; ctx.stroke(); d.text(I.has('judgment') ? '“…”' : '?', 130, -90, 14, '#cfd8ff', 800);
      d.text(bi < 0 ? '' : ['they said so', 'a hint', 'my guess'][bi] || '', 20, 108, 10.5, 'rgba(255,255,255,.7)');
    }
  });

  // ================================================================== COMPARE
  /* Perspectives — one solid, lit from different sides: a circle on one wall, a rectangle on the other. Each viewer is
     right about the shadow; only together do they give the thing. */
  tk('perspectives', {
    hint: 'One thing, two shadows. Each viewer is right about what they see', sky: [[0, '#12162a'], [1, '#1e2440']],
    spots: [{ id: 'issue', x: 0, y: 30, ly: 110 }, { id: 'views', x: -230, y: 110, ly: 150 }, { id: 'grid', x: 0, y: -130, below: false }, { id: 'synthesis', x: 240, y: 110, ly: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('views', 5, 2), syn = I.has('synthesis') ? 1 : A.synthesis, rot = K.reduce ? 0.6 : t * 0.5;
      ctx.fillStyle = '#232a48'; ctx.fillRect(-300, -150, 150, 190); ctx.fillRect(150, -150, 150, 190);
      ctx.fillStyle = K.rgba('#8fd0ff', 0.75); ctx.beginPath(); ctx.arc(-225, -55, 46, 0, TAU); ctx.fill(); ctx.fillStyle = K.rgba('#ffd166', 0.75); ctx.fillRect(196, -108, 58, 106); d.text('“a circle”', -225, 20, 10.5, '#8fd0ff', 700); d.text('“a rectangle”', 225, 20, 10.5, '#ffd166', 700);
      [[-1, '#8fd0ff'], [1, '#ffd166']].forEach(function (s) { var g = ctx.createLinearGradient(-s[0] * 40, 0, s[0] * 180, 0); g.addColorStop(0, K.rgba(s[1], 0.3)); g.addColorStop(1, K.rgba(s[1], 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-s[0] * 40, 30); ctx.lineTo(s[0] * 160, -110); ctx.lineTo(s[0] * 160, 10); ctx.fill(); });
      st.glow(0, 20, 70 + syn * 30, '#ffffff', 0.2 + syn * 0.3); var w = 36 * Math.abs(Math.cos(rot)) + 10; ctx.fillStyle = '#c9cfe0'; ctx.fillRect(-36, -30, 72, 100); ctx.fillStyle = '#e9edf8'; ctx.beginPath(); ctx.ellipse(0, -30, 36, 12, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#a9b0c6'; ctx.beginPath(); ctx.ellipse(0, 70, 36, 12, 0, 0, Math.PI); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-36 + (Math.sin(rot) * 0.5 + 0.5) * 60, -30, 10, 100);
      for (k = 0; k < n; k++) { var a = Math.PI * (0.15 + 0.7 * k / (n - 1)), x = Math.cos(a) * 190, y = 60 + Math.sin(a) * 70; ctx.globalAlpha = k < I.n('views', 5) ? 1 : 0.3; person(ctx, x, y + 26, 40, K.PAL[k], { arms: 0.3 }); ctx.strokeStyle = K.rgba(K.PAL[k], 0.5); ctx.lineWidth = 1.2; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(0, 30); ctx.stroke(); ctx.setLineDash([]); } ctx.globalAlpha = 1;
    }
  });

  /* Steelman — the straw figure is easy to knock over and proves nothing. Give the other view its best reasons, piece
     by piece, until it stands in steel; then answer that. */
  tk('steelman', {
    hint: 'Not the straw figure. Arm the other view with its best reasons — then answer', sky: [[0, '#171a26'], [0.82, '#272c3e'], [0.82, '#33302a'], [1, '#1e1c18']],
    spots: [{ id: 'view', x: -200, y: 20, ly: 130 }, { id: 'reasons', x: 0, y: -110, below: false }, { id: 'strong', x: 120, y: 20, ly: 130 }, { id: 'accept', x: 120, y: -110, below: false }, { id: 'reply', x: 262, y: 60, ly: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('reasons', 5), ai = I.idx('accept');
      ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; var sw = K.reduce ? 0 : Math.sin(t * 2) * 0.08; ctx.save(); ctx.translate(-200, 104); ctx.rotate(sw); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -110); ctx.moveTo(-44, -70); ctx.lineTo(44, -70); ctx.stroke(); ctx.fillStyle = '#d9b86a'; ctx.beginPath(); ctx.arc(0, -124, 18, 0, TAU); ctx.fill(); for (k = 0; k < 8; k++) { ctx.strokeStyle = '#e6c878'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-44 + k * 12.5, -70); ctx.lineTo(-48 + k * 12.5, -52 + (k % 2) * 6); ctx.stroke(); } ctx.restore();
      d.arrow(-140, 20, 60, 20, 'rgba(255,255,255,.4)', 2, [5, 6]);
      var x = 120; person(ctx, x, 104, 120, '#9aa6bc', { arms: 0.3 });
      var parts = [function () { st.rr(x - 20, -4, 40, 46, 6); ctx.fill(); }, function () { ctx.beginPath(); ctx.arc(x, -2, 19, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 19, -2, 38, 6); }, function () { ctx.beginPath(); ctx.moveTo(x - 62, 6); ctx.lineTo(x - 30, 6); ctx.lineTo(x - 30, 40); ctx.quadraticCurveTo(x - 46, 58, x - 62, 40); ctx.fill(); }, function () { ctx.fillRect(x + 34, -46, 5, 70); ctx.fillRect(x + 26, 16, 21, 5); }, function () { ctx.fillRect(x - 18, 50, 14, 50); ctx.fillRect(x + 4, 50, 14, 50); }];
      for (k = 0; k < 5; k++) { ctx.fillStyle = k < n ? '#cfd6e6' : 'rgba(207,214,230,.14)'; parts[k](); }
      st.glow(x, 20, 100, '#cfe6ff', n * 0.06 + A.strong * 0.2);
      for (k = 0; k < Math.max(n, 1); k++) { ctx.fillStyle = k < n ? '#ffd166' : 'rgba(255,209,102,.3)'; ctx.beginPath(); ctx.arc(-40 + k * 20, -110, 6, 0, TAU); ctx.fill(); }
      d.text(ai < 0 ? 'would they accept it?' : ai === 0 ? '“yes, that is my view”' : '“not quite”', 120, -86, 10.5, ai === 0 ? '#9bffb4' : 'rgba(255,255,255,.65)');
      ctx.globalAlpha = I.has('reply') ? 1 : 0.35; person(ctx, 262, 104, 80, '#ffd166', { arms: 0.3 }); d.arrow(240, 40, 170, 30, '#ffd166', 2.4); ctx.globalAlpha = 1;
    }
  });

  /* Argument map — an arch. The conclusion is the keystone; it stays up only because every stone under it holds, the
     ones that were never said aloud included; objections are blows aimed at particular stones. */
  tk('argument-map', {
    hint: 'The conclusion is the keystone. Which stone under it would give?', sky: [[0, '#151a28'], [0.84, '#25304a'], [0.84, '#302c28'], [1, '#1c1a18']],
    spots: [{ id: 'conclusion', x: 0, y: -116, ly: -160 }, { id: 'premises', x: -128, y: 0, lx: -190, ly: 0, al: 'right' }, { id: 'assess', x: 0, y: 60, ly: 92 }, { id: 'hidden', x: 128, y: 0, lx: 190, ly: 0, al: 'left' }, { id: 'objections', x: -240, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, np = I.n('premises', 5), nh = I.n('hidden', 3), no = I.n('objections', 4), N = 9, as = I.has('assess');
      for (k = 0; k < N; k++) { var a0 = Math.PI + k * Math.PI / N, a1 = a0 + Math.PI / N - 0.02, key = k === 4, left = k < 4, idx = left ? k : 8 - k, real = key ? true : left ? idx < np : idx < nh, hid = !left && !key;
        ctx.beginPath(); ctx.arc(0, 110, 150, a0, a1); ctx.arc(0, 110, 104, a1, a0, true); ctx.closePath(); ctx.fillStyle = key ? K.mix('#ffd166', '#ffffff', A.conclusion * 0.3) : real ? (hid ? 'rgba(196,166,255,.55)' : '#b9ae98') : 'rgba(185,174,152,.12)'; ctx.fill(); ctx.strokeStyle = hid ? '#c4a6ff' : '#3a332a'; ctx.lineWidth = 1.6; if (hid) ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
        if (as && real && !key && (k * 3) % 4 === 1) { var am = (a0 + a1) / 2; ctx.strokeStyle = '#ff7a6a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(am) * 108, 110 + Math.sin(am) * 108); ctx.lineTo(Math.cos(am + 0.05) * 126, 110 + Math.sin(am + 0.05) * 126); ctx.lineTo(Math.cos(am - 0.04) * 146, 110 + Math.sin(am - 0.04) * 146); ctx.stroke(); } }
      ctx.fillStyle = '#b9ae98'; ctx.fillRect(-150, 110, 46, 14); ctx.fillRect(104, 110, 46, 14);
      for (k = 0; k < no; k++) { var u = K.reduce ? 0.7 : (t * 0.5 + k * 0.3) % 1, sx = -270 + k * 10, sy = -120 + k * 26, tx = -110 + k * 20, ty = -10 + k * 6; ctx.fillStyle = '#ff9f6b'; ctx.beginPath(); ctx.arc(lerp(sx, tx, u), lerp(sy, ty, u) - Math.sin(u * Math.PI) * 20, 6, 0, TAU); ctx.fill(); }
      person(ctx, -262, -60, 40, no ? '#ff9f6b' : 'rgba(255,159,107,.35)', { arms: 0.2, armR: 0.9 });
    }
  });

  /* Fallacy check — a chain is as good as its links, and one of these is not iron. Find which, name it, and forge a
     proper link in its place. */
  tk('fallacy-check', {
    hint: 'One link is not iron. Find it, name it, forge a proper one', sky: [[0, '#16182a'], [1, '#262842']],
    spots: [{ id: 'argument', x: -230, y: -10, ly: 40 }, { id: 'suspects', x: 0, y: -120, below: false }, { id: 'where', x: 20, y: -10, ly: 40 }, { id: 'repair', x: 20, y: 110, ly: 150 }, { id: 'verdict', x: 250, y: -10, ly: 40 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, ns = (I.v('suspects') || []).length, fix = I.has('repair'), found = I.has('where') || A.where > 0.3, vi = I.idx('verdict');
      for (k = 0; k < 9; k++) { var x = -220 + k * 55, bad = k === 4; ctx.strokeStyle = bad ? (fix ? '#9bffb4' : '#c9a85a') : '#b9c2d6'; ctx.lineWidth = bad && !fix ? 4 : 8; if (bad && !fix) ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.ellipse(x, -10 + (bad && !fix && !K.reduce ? Math.sin(t * 6) * 2 : 0), 32, 15 - (k % 2) * 6, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      if (found) { ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -10, 44, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(32, 20); ctx.lineTo(56, 46); ctx.stroke(); }
      (st.by.suspects.options || []).forEach(function (o, i) { var on = I.on('suspects', o[0]), x = -150 + i * 60; ctx.fillStyle = on ? '#ff9f6b' : 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.moveTo(x - 20, -132); ctx.lineTo(x + 14, -132); ctx.lineTo(x + 22, -122); ctx.lineTo(x + 14, -112); ctx.lineTo(x - 20, -112); ctx.fill(); if (on) { ctx.strokeStyle = 'rgba(255,159,107,.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, -112); ctx.lineTo(0, -26); ctx.stroke(); } });
      ctx.fillStyle = '#3a3a44'; ctx.fillRect(-30, 96, 60, 10); ctx.fillRect(-12, 106, 24, 20); st.glow(0, 90, 30, '#ff8a3c', fix ? 0.2 : 0.5); ctx.strokeStyle = fix ? '#9bffb4' : '#ff8a3c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 88, 20, 8, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = vi < 0 ? 'rgba(255,255,255,.2)' : ['#9bffb4', '#ffd166', '#ff7a6a'][vi] || '#ffd166'; ctx.beginPath(); ctx.moveTo(250, -40); ctx.lineTo(280, -10); ctx.lineTo(250, 20); ctx.fill();
    }
  });

  /* Competing hypotheses — a line-up. Do not ask which suspect the evidence suits best; ask which each piece rules
     out. The one left with fewest marks against stays standing. */
  tk('competing-hypotheses', {
    hint: 'Not which fits best — which does each piece of evidence rule out?', sky: [[0, '#14161e'], [0.84, '#22252f'], [0.84, '#2a2a2a'], [1, '#181818']],
    spots: [{ id: 'question', x: 0, y: -150, below: false }, { id: 'hyps', x: 0, y: 30, ly: 132 }, { id: 'evidence', x: -250, y: 110 }, { id: 'grid', x: 250, y: -80, below: false }, { id: 'conclusion', x: 250, y: 110 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, j, n = I.n('hyps', 5, 3), ne = I.n('evidence', 6), g = I.has('grid'), marks = [3, 0, 2, 1, 2], con = I.has('conclusion');
      for (k = 0; k < 6; k++) { ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-200, -90 + k * 30); ctx.lineTo(200, -90 + k * 30); ctx.stroke(); }
      for (k = 0; k < n; k++) { var x = -160 + k * (320 / (n - 1)), out = g && marks[k] > 0, real = k < Math.max(3, I.n('hyps', 5)); ctx.globalAlpha = real ? (out ? 0.4 : 1) : 0.25; if (g && !out) st.glow(x, 20, 70, '#9bffb4', 0.35); person(ctx, x, 100, 110, g && !out ? '#9bffb4' : '#b9c2d6', { arms: 0.2 });
        ctx.fillStyle = '#f3efe4'; st.rr(x - 13, 34, 26, 16, 2); ctx.fill(); d.text(String.fromCharCode(65 + k), x, 42, 11, '#181818', 800);
        if (g) for (j = 0; j < marks[k]; j++) { ctx.strokeStyle = '#ff6b5a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 12 + j * 10, -40); ctx.lineTo(x - 5 + j * 10, -30); ctx.moveTo(x - 5 + j * 10, -40); ctx.lineTo(x - 12 + j * 10, -30); ctx.stroke(); } } ctx.globalAlpha = 1;
      for (k = 0; k < Math.max(ne, 1); k++) { ctx.globalAlpha = k < ne ? 1 : 0.3; ctx.fillStyle = '#ffd166'; st.rr(-280 + (k % 3) * 22, 84 + Math.floor(k / 3) * 22, 17, 17, 3); ctx.fill(); } ctx.globalAlpha = 1;
      star(ctx, 250, 96, con ? 7 : 4, con ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Dialectical analysis — two cliffs facing each other. Stand on one long enough and you see what it lacks; the
     other cliff has it and lacks the first. The bridge is built from stone of both, and it stands higher. */
  tk('dialectical-analysis', {
    hint: 'Each cliff has what the other lacks. Build the bridge from both', sky: [[0, '#171428'], [1, '#2a2444']],
    spots: [{ id: 'position', x: -200, y: 30, ly: 130 }, { id: 'tension', x: -96, y: 60, lx: 0, ly: 96 }, { id: 'opposite', x: 200, y: 30, ly: 130 }, { id: 'keep', x: 0, y: -40, ly: -6 }, { id: 'higher', x: 0, y: -120, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nk = I.n('keep', 6), hi = I.has('higher') ? 1 : A.higher, ten = I.has('tension') || A.tension > 0.3;
      ctx.fillStyle = '#5a6a9a'; ctx.beginPath(); ctx.moveTo(-320, 176); ctx.lineTo(-320, 0); ctx.lineTo(-110, 0); ctx.lineTo(-90, 176); ctx.fill(); ctx.fillStyle = '#9a6a5a'; ctx.beginPath(); ctx.moveTo(320, 176); ctx.lineTo(320, 0); ctx.lineTo(110, 0); ctx.lineTo(90, 176); ctx.fill();
      if (ten) { ctx.strokeStyle = '#0c0a18'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-112, 2); ctx.lineTo(-124, 30); ctx.lineTo(-108, 54); ctx.lineTo(-120, 90); ctx.stroke(); if (!K.reduce) for (k = 0; k < 3; k++) { var u = (t * 0.5 + k * 0.33) % 1; ctx.fillStyle = 'rgba(90,106,154,' + (1 - u) + ')'; ctx.fillRect(-104 + k * 6, 10 + u * 150, 6, 6); } }
      person(ctx, -200, 0, 50, '#cfd8ff', { arms: 0.3 }); person(ctx, 200, 0, 50, '#ffd0c0', { arms: 0.3 });
      for (k = 0; k < 6; k++) { var a = Math.PI + (k + 0.5) * Math.PI / 6, x = Math.cos(a) * 120, y = -10 + Math.sin(a) * 86, on = k < nk; ctx.fillStyle = on ? (k % 2 ? '#9a6a5a' : '#5a6a9a') : 'rgba(255,255,255,.08)'; ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); st.rr(-26, -12, 52, 24, 4); ctx.fill(); ctx.restore(); }
      ctx.globalAlpha = 0.25 + hi * 0.75; st.glow(0, -120, 60, '#ffd166', 0.5); person(ctx, 0, -98, 44, '#ffd166', { arms: 0.9 }); ctx.globalAlpha = 1;
    }
  });

  /* Reductio — grant the claim and walk where it leads. If the road ends at something that cannot be, come back: the
     claim, or one of the steps, has to go. */
  tk('reductio', {
    hint: 'Grant it, and walk where it leads. Then come back and say what must go', sky: [[0, '#151826'], [0.6, '#262c44'], [0.6, '#2c3028'], [1, '#191c16']],
    spots: [{ id: 'claim', x: -240, y: 40, ly: 96 }, { id: 'steps', x: -40, y: 40, ly: 96 }, { id: 'absurd', x: 200, y: -30, ly: -130 }, { id: 'verdict', x: -240, y: -90, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('steps', 6, 3), ab = I.has('absurd') || A.absurd > 0.3, vi = I.idx('verdict');
      ctx.fillStyle = '#ffd166'; st.rr(-272, 20, 64, 34, 6); ctx.fill(); d.text('suppose…', -240, 37, 11, '#3a2a0a', 800);
      for (k = 0; k < n; k++) { var x = -170 + k * (290 / n), on = k < I.n('steps', 6); ctx.fillStyle = on ? '#b9c2d6' : 'rgba(185,194,214,.25)'; ctx.beginPath(); ctx.ellipse(x, 44, 20, 8, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#0c0e14'; ctx.beginPath(); ctx.moveTo(140, 30); ctx.lineTo(320, 30); ctx.lineTo(320, 176); ctx.lineTo(150, 176); ctx.fill();
      ctx.save(); ctx.translate(200, -40); ctx.rotate(K.reduce ? 0 : t * 0.3); st.glow(0, 0, 60, '#ff6b5a', ab ? 0.5 : 0.15); ctx.strokeStyle = ab ? '#ff9f8a' : 'rgba(255,159,138,.35)'; ctx.lineWidth = 9; ctx.lineJoin = 'miter';
      [[0, -40, 38, 26, 20, 26], [38, 26, -38, 26, -29, 10], [-38, 26, 0, -40, 9, -24]].forEach(function (p, i) { ctx.strokeStyle = K.rgba(['#ff9f8a', '#ffd0c8', '#c96a5a'][i], ab ? 1 : 0.35); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.stroke(); }); ctx.restore(); d.text('this cannot be', 200, 6, 10.5, ab ? '#ffb0a0' : 'rgba(255,255,255,.4)', 700);
      var back = vi >= 0, u = K.reduce ? 0.5 : (t * 0.12) % 1, wx = back ? lerp(130, -200, u) : lerp(-200, 130, u); person(ctx, wx, 44, 36, '#fff3dc', { stride: Math.sin(t * 8), lean: back ? -0.1 : 0.1 });
      ctx.strokeStyle = vi < 0 ? 'rgba(255,255,255,.3)' : '#ff7a6a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-256, -106); ctx.lineTo(-224, -74); ctx.moveTo(-224, -106); ctx.lineTo(-256, -74); ctx.stroke();
    }
  });

  /* Analogy — a bridge thrown from the case we know to the case we do not. Each likeness that matters is a plank;
     each difference that matters is a plank missing. Would you walk it? */
  tk('analogy-check', {
    hint: 'Likenesses are planks; differences are gaps. Would you walk across?', sky: [[0, '#14202e'], [0.7, '#24384c'], [0.7, '#143049'], [1, '#0a1c2e']],
    spots: [{ id: 'analogy', x: 0, y: -130, below: false }, { id: 'similar', x: -70, y: 10, ly: 56 }, { id: 'different', x: 70, y: 10, ly: 56 }, { id: 'matter', x: 0, y: 110 }, { id: 'verdict', x: 250, y: -80, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, ns = I.n('similar', 6), nd = I.n('different', 6), mi = I.idx('matter'), gaps = mi === 0 || mi < 0 ? nd : mi === 1 ? Math.ceil(nd / 2) : 0, N = 10;
      ctx.fillStyle = '#3a5a44'; ctx.fillRect(-320, 0, 150, 200); ctx.fillStyle = '#5a4a6a'; ctx.fillRect(170, 0, 150, 200);
      d.text('B — the known', -245, -50, 11, '#bfe6c8', 700); d.text('A — the new', 245, -50, 11, '#dcc8f0', 700); ctx.fillStyle = '#bfe6c8'; ctx.fillRect(-270, -30, 50, 30); ctx.fillStyle = '#dcc8f0'; ctx.beginPath(); ctx.arc(245, -16, 17, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#d9c4a3'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-170, -30); ctx.quadraticCurveTo(0, 0, 170, -30); ctx.moveTo(-170, 0); ctx.quadraticCurveTo(0, 30, 170, 0); ctx.stroke();
      for (k = 0; k < N; k++) { var x = -153 + k * 34, sag = 30 * (1 - Math.pow((x) / 170, 2)) * 0.5, missing = k >= N - Math.min(gaps, 5) - 2 && k < N - 2 && gaps > 0, has = k < 2 + ns || true; ctx.fillStyle = missing ? 'rgba(255,107,90,.18)' : (k - 2 < ns && k >= 2 ? '#d9b38a' : 'rgba(217,179,138,.45)'); st.rr(x - 13, sag - 2, 26, 8, 2); ctx.fill(); if (missing) { ctx.strokeStyle = '#ff6b5a'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]); ctx.strokeRect(x - 13, sag - 2, 26, 8); ctx.setLineDash([]); } }
      var u = K.reduce ? 0.3 : (t * 0.1) % 1, stop = gaps > 2 ? Math.min(u, 0.45) : u, wx = -160 + stop * 320; person(ctx, wx, 30 * (1 - Math.pow(wx / 170, 2)) * 0.5 - 2, 34, '#fff3dc', { stride: stop < u ? 0 : Math.sin(t * 8), arms: stop < u ? 0.9 : 0.3 });
      d.text(mi < 0 ? 'do the differences matter?' : gaps > 2 ? 'they matter' : 'they do not', 0, 96, 10.5, 'rgba(255,255,255,.7)');
      star(ctx, 250, -80, I.has('verdict') ? 7 : 4, I.has('verdict') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Rights in conflict — two circles that overlap. Each has a core that must not be cut into; the answer is the place
     in the overlap that takes least from either. */
  tk('rights-conflict', {
    hint: 'Two rights overlap. Find the place that cuts least into the core of each', sky: [[0, '#14182a'], [1, '#222a46']],
    spots: [{ id: 'rights', x: 0, y: -140, below: false }, { id: 'grid', x: -150, y: 10, ly: 130 }, { id: 'options', x: 0, y: 10, ly: 96 }, { id: 'test', x: 250, y: 110 }, { id: 'decision', x: 0, y: -40, ly: -80 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, no = I.n('options', 5, 2), tn = (I.v('test') || []).length, dec = I.has('decision'), pul = K.reduce ? 0 : Math.sin(t * 1.5) * 4;
      [[-80, '#8fd0ff'], [80, '#ffd166']].forEach(function (c) { ctx.fillStyle = K.rgba(c[1], 0.2); ctx.beginPath(); ctx.arc(c[0], 10, 130 + pul, 0, TAU); ctx.fill(); ctx.strokeStyle = c[1]; ctx.lineWidth = 2; ctx.stroke(); st.glow(c[0] * 1.5, 10, 60, c[1], 0.3 + A.grid * 0.3); ctx.fillStyle = K.rgba(c[1], 0.75); ctx.beginPath(); ctx.arc(c[0] * 1.5, 10, 40, 0, TAU); ctx.fill(); d.text('core', c[0] * 1.5, 10, 11, '#12182a', 800); });
      for (k = 0; k < no; k++) { var y = -50 + k * (120 / (no - 1)), x = (k - (no - 1) / 2) * 22, best = k === Math.floor(no / 2), on = k < I.n('options', 5); ctx.fillStyle = dec && best ? '#9bffb4' : on ? '#ffffff' : 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(x, y, dec && best ? 10 : 6, 0, TAU); ctx.fill(); if (dec && best) st.glow(x, y, 30, '#9bffb4', 0.6); e.by.decision.x = 0; e.by.decision.y = 10; }
      for (k = 0; k < 4; k++) { ctx.fillStyle = k < tn ? '#9bffb4' : 'rgba(255,255,255,.2)'; st.rr(222 + k * 16, 84, 12, 12, 3); ctx.fill(); }
    }
  });

  /* Stakeholders — a table with a chair for everyone the decision touches. Some chairs are easy to fill; the ones at
     the far end, for those with no voice, stay empty unless someone pulls them out. */
  tk('stakeholder-ethics', {
    hint: 'A chair for everyone it touches. Whose chair is still empty?', sky: [[0, '#191624'], [1, '#2a2438']],
    spots: [{ id: 'decision', x: 0, y: 10, ly: 50 }, { id: 'stakeholders', x: -180, y: -100, below: false }, { id: 'grid', x: -250, y: 110 }, { id: 'voiceless', x: 180, y: -100, below: false }, { id: 'adjust', x: 250, y: 110 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, ns = I.n('stakeholders', 6), V = (st.by.voiceless.options || []).map(function (o) { return I.on('voiceless', o[0]); });
      ctx.fillStyle = '#6a4a30'; ctx.beginPath(); ctx.ellipse(0, 10, 180, 70, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a6240'; ctx.beginPath(); ctx.ellipse(0, 4, 180, 70, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f3efe4'; st.rr(-26, -12, 52, 34, 3); ctx.fill();
      for (k = 0; k < 10; k++) { var a = -Math.PI + (k + 0.5) * TAU / 10, x = Math.cos(a) * 214, y = 6 + Math.sin(a) * 100, vo = k >= 6, idx = vo ? k - 6 : k, filled = vo ? V[idx] : idx < ns;
        ctx.fillStyle = vo ? 'rgba(196,166,255,.5)' : 'rgba(255,255,255,.2)'; st.rr(x - 13, y - 6, 26, 26, 5); ctx.fill(); if (vo && !filled) { ctx.strokeStyle = '#c4a6ff'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 3]); ctx.strokeRect(x - 15, y - 34, 30, 54); ctx.setLineDash([]); }
        if (filled) person(ctx, x, y + 14, 44, vo ? '#c4a6ff' : K.PAL[k % 8], { arms: 0.3 }); }
      for (k = 0; k < 3; k++) { ctx.fillStyle = I.has('grid') ? '#8fd0ff' : 'rgba(255,255,255,.2)'; ctx.fillRect(-270 + k * 16, 104 - (k + 1) * 9, 11, (k + 1) * 9); }
      ctx.strokeStyle = I.has('adjust') ? '#9bffb4' : 'rgba(255,255,255,.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(250, 92, 13, 0.6, TAU - 0.3); ctx.stroke();
    }
  });

  /* Trolley cases — the same five and the same one, twice. In one picture a hand is on a lever; in the other it is on
     a back. If the answers differ, something other than the numbers is doing the work. */
  tk('trolley-variants', {
    hint: 'Five and one, twice. A hand on a lever — or a hand on a back?', sky: [[0, '#151a26'], [1, '#232c40']],
    spots: [{ id: 'cases', x: 0, y: -150, below: false }, { id: 'grid', x: 0, y: 0, ly: 30 }, { id: 'difference', x: 0, y: 120 }, { id: 'principle', x: -250, y: 120 }, { id: 'apply', x: 250, y: 120 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, u = K.reduce ? 0.3 : (t * 0.14) % 1, df = I.has('difference') || A.difference > 0.3;
      [-1, 1].forEach(function (s) { var ox = s * 150; ctx.fillStyle = 'rgba(255,255,255,.04)'; st.rr(ox - 130, -120, 260, 190, 12); ctx.fill();
        ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ox - 120, 30); ctx.lineTo(ox + 120, 30); ctx.stroke(); if (s < 0) { ctx.beginPath(); ctx.moveTo(ox - 30, 30); ctx.quadraticCurveTo(ox + 30, 30, ox + 110, -40); ctx.stroke(); }
        for (k = 0; k < 5; k++) person(ctx, ox + 60 + k * 11, 30, 22, '#ffd166', {});
        if (s < 0) { person(ctx, ox + 100, -34, 22, '#ff8fb0', {}); person(ctx, ox - 40, 64, 30, '#8fd0ff', { arms: 0.2, armR: 0.7 }); ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ox - 26, 56); ctx.lineTo(ox - 18, 36); ctx.stroke(); if (df) { ctx.strokeStyle = '#9bffb4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox - 22, 46, 16, 0, TAU); ctx.stroke(); } }
        else { ctx.strokeStyle = '#6a7488'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ox - 60, -20); ctx.lineTo(ox + 20, -20); ctx.moveTo(ox - 50, -20); ctx.lineTo(ox - 50, 30); ctx.moveTo(ox + 10, -20); ctx.lineTo(ox + 10, 30); ctx.stroke(); person(ctx, ox - 8, -22, 26, '#ff8fb0', {}); person(ctx, ox - 30, -22, 30, '#8fd0ff', { arms: 0.2, armR: 0.8 }); if (df) { ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox - 18, -38, 16, 0, TAU); ctx.stroke(); } }
        var tx = ox - 116 + u * 110; ctx.fillStyle = '#e8566c'; st.rr(tx - 16, 10, 32, 18, 4); ctx.fill(); d.text(s < 0 ? 'switch' : 'footbridge', ox, -104, 11, 'rgba(255,255,255,.7)', 700); });
      d.text('5 : 1', -150, 56, 10); d.text('5 : 1', 150, 56, 10); d.text('=', 0, 0, 26, df ? '#ff9f6b' : 'rgba(255,255,255,.4)', 800); if (df) { ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(10, -12); ctx.stroke(); }
      var pi = I.idx('principle'); ctx.fillStyle = pi < 0 ? 'rgba(255,255,255,.2)' : '#c4a6ff'; st.rr(-272, 96, 44, 22, 5); ctx.fill(); ctx.fillStyle = I.has('apply') ? '#9bffb4' : 'rgba(255,255,255,.2)'; st.rr(228, 96, 44, 22, 5); ctx.fill();
    }
  });

  /* Moral dilemma — a fork where both ways cost something that matters. Look for a third way; and whichever is
     taken, what was given up is still carried. */
  tk('moral-dilemma', {
    hint: 'Both roads cost something. Is there a third — and what will you still carry?', sky: [[0, '#181626'], [0.62, '#2c2840'], [0.62, '#2a2c26'], [1, '#181a16']],
    spots: [{ id: 'options', x: 0, y: 60, ly: 132 }, { id: 'values', x: 0, y: -130, below: false }, { id: 'grid', x: -190, y: -20, ly: -70 }, { id: 'third', x: 0, y: -20, ly: -64 }, { id: 'decision', x: 190, y: -20, ly: -70 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, th = I.has('third') ? 1 : A.third, nv = I.n('values', 4, 2), dec = I.has('decision');
      ctx.lineCap = 'round'; [[-1, '#8fd0ff'], [1, '#ffb38a']].forEach(function (s) { ctx.strokeStyle = K.rgba(s[1], 0.7); ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(0, 150); ctx.quadraticCurveTo(0, 60, s[0] * 220, -10); ctx.stroke();
        var x = s[0] * 190, y = -24; ctx.fillStyle = '#e8566c'; ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.bezierCurveTo(x - 20, y - 4, x - 8, y - 20, x, y - 8); ctx.bezierCurveTo(x + 8, y - 20, x + 20, y - 4, x, y + 12); ctx.fill(); ctx.strokeStyle = '#181626'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x - 2, y - 10); ctx.lineTo(x + 3, y - 2); ctx.lineTo(x - 3, y + 4); ctx.lineTo(x + 1, y + 12); ctx.stroke(); });
      ctx.strokeStyle = K.rgba('#9bffb4', 0.2 + th * 0.8); ctx.lineWidth = 12; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(0, -40); ctx.stroke(); ctx.setLineDash([]);
      for (k = 0; k < nv; k++) { ctx.globalAlpha = k < I.n('values', 4) ? 1 : 0.3; star(ctx, -45 + k * 30, -130, 6, K.PAL[k + 1], 0.3); } ctx.globalAlpha = 1;
      person(ctx, 0, 120, 56, '#fff3dc', { arms: 0.25 }); if (dec) { ctx.fillStyle = '#8a8f9c'; ctx.beginPath(); ctx.arc(14, 86, 9, 0, TAU); ctx.fill(); d.text('what remains', 44, 96, 9.5, 'rgba(255,255,255,.6)', 500, 'left'); }
    }
  });

  /* Fair distribution — one loaf, several hands, and a knife that cuts differently for each principle: equal slices,
     more for need, more for work, the last-fed first. */
  tk('distributive-justice', {
    hint: 'One loaf. The knife cuts differently for each idea of fair', sky: [[0, '#1a1720'], [1, '#2c2632']],
    spots: [{ id: 'good', x: 0, y: 10, ly: 108 }, { id: 'claimants', x: 0, y: -140, below: false }, { id: 'principles', x: -250, y: 0, ly: 96 }, { id: 'grid', x: 250, y: 0, ly: 96 }, { id: 'decision', x: 0, y: 140, ly: 160 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('claimants', 6, 3), P = (st.by.principles.options || []).map(function (o) { return I.on('principles', o[0]); }), pi = P.indexOf(true), mode = pi < 0 ? (K.reduce ? 0 : Math.floor(t * 0.35) % 3) : pi % 3;
      var W = [[1, 1, 1, 1, 1, 1], [3, 1, 2, 1, 1, 2], [1, 3, 1, 2, 2, 1]][mode].slice(0, n), tot = W.reduce(function (a, b) { return a + b; }, 0), a0 = -Math.PI / 2;
      st.glow(0, 10, 120, '#ffcf8a', 0.2 + A.good * 0.2);
      for (k = 0; k < n; k++) { var w = W[k] / tot * TAU, mid = a0 + w / 2, off = 5; ctx.fillStyle = K.mix('#d9a05a', K.PAL[k], 0.35); ctx.beginPath(); ctx.moveTo(Math.cos(mid) * off, 10 + Math.sin(mid) * off); ctx.arc(Math.cos(mid) * off, 10 + Math.sin(mid) * off, 76, a0, a0 + w); ctx.fill(); ctx.strokeStyle = '#7a4a1a'; ctx.lineWidth = 2; ctx.stroke();
        var px = Math.cos(mid) * 150, py = 10 + Math.sin(mid) * 110; ctx.globalAlpha = k < Math.max(3, I.n('claimants', 6)) ? 1 : 0.3; person(ctx, px, py + 20, 40, K.PAL[k], { arms: 0.6 }); ctx.globalAlpha = 1; a0 += w; }
      d.text(['equal shares', 'by need', 'by contribution'][mode], 0, 104, 11, '#ffe9a8', 700);
      P.forEach(function (on, i) { ctx.fillStyle = on ? '#ffd166' : 'rgba(255,255,255,.18)'; st.rr(-276, -40 + i * 14, 52, 9, 3); ctx.fill(); });
      for (k = 0; k < 3; k++) { ctx.fillStyle = I.has('grid') ? '#8fd0ff' : 'rgba(255,255,255,.2)'; ctx.fillRect(232 + k * 14, 20 - (k + 1) * 12, 10, (k + 1) * 12); }
      ctx.save(); ctx.translate(96, -64); ctx.rotate(0.8 + (K.reduce ? 0 : Math.sin(t * 2) * 0.1)); ctx.fillStyle = '#cfd6e6'; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(48, 0); ctx.lineTo(0, 6); ctx.fill(); ctx.fillStyle = '#5a3a26'; ctx.fillRect(-22, -4, 22, 9); ctx.restore();
    }
  });

  /* Role reversal — change places. The act is the same; only who stands at which end of it has changed. */
  tk('role-reversal', {
    hint: 'Change places. Same act — now you are the one it is done to', sky: [[0, '#151a2a'], [0.8, '#252c46'], [0.8, '#2a2a30'], [1, '#18181c']],
    spots: [{ id: 'action', x: 0, y: -10, ly: -130 }, { id: 'other', x: 170, y: 40, ly: 132 }, { id: 'swap', x: 0, y: 110, ly: 150 }, { id: 'accept', x: -250, y: -100, below: false }, { id: 'adjust', x: 250, y: -100, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, sw = I.has('swap') ? 1 : A.swap, u = K.reduce ? sw : K.clamp(sw * (0.5 + 0.5 * Math.sin(t * 0.8 - 1.2)) * 1.6, 0, 1), ai = I.idx('accept');
      var xa = lerp(-170, 170, u), xb = lerp(170, -170, u), arc = Math.sin(u * Math.PI) * 30;
      d.arrow(-110, -10, 110, -10, '#ffd166', 5 + A.action * 3); d.text('the act', 0, -32, 11, '#ffe9a8', 700);
      person(ctx, xa, 104 - arc, 96, '#8fd0ff', { arms: 0.3, stride: u > 0.05 && u < 0.95 ? Math.sin(t * 8) : 0 }); person(ctx, xb, 104 + arc * 0.3, 96, '#ffb38a', { arms: 0.3, stride: u > 0.05 && u < 0.95 ? Math.sin(t * 8 + 2) : 0 });
      d.text('me', xa, 124, 11, '#8fd0ff', 800); d.text('them', xb, 124, 11, '#ffb38a', 800);
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.ellipse(0, 104, 170, 26, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = ai < 0 ? 'rgba(255,255,255,.2)' : ['#9bffb4', '#ffd166', '#ff7a6a'][ai]; ctx.beginPath(); ctx.arc(-250, -100, 14, 0, TAU); ctx.fill(); ctx.strokeStyle = I.has('adjust') ? '#9bffb4' : 'rgba(255,255,255,.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(250, -100, 13, 0.6, TAU - 0.3); ctx.stroke();
    }
  });

  /* Payoff matrix — a two-by-two board between two players. Each square holds what both get. A move that is best
     whatever the other does is dominant; a square neither wants to leave alone is stable. */
  tk('payoff-matrix', {
    hint: 'Four squares between two players. Which square would neither leave alone?', sky: [[0, '#121826'], [1, '#1c2840']],
    spots: [{ id: 'players', x: -230, y: 20, ly: 110 }, { id: 'my-options', x: -130, y: 20, lx: -130, ly: -110 }, { id: 'grid', x: 0, y: 20, ly: 130 }, { id: 'dominant', x: 230, y: -90, below: false }, { id: 'stable', x: 230, y: 96 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, r, c, V = [[3, 3], [0, 5], [5, 0], [1, 1]], g = I.has('grid'), di = I.idx('dominant'), sb = I.has('stable');
      person(ctx, -230, 70, 70, '#8fd0ff', { arms: 0.3 }); person(ctx, 0, -110, 50, '#ffb38a', { arms: 0.3 });
      for (r = 0; r < 2; r++) for (c = 0; c < 2; c++) { var x = -100 + c * 100, y = -70 + r * 90, v = V[r * 2 + c], st2 = sb && r === 1 && c === 1; ctx.fillStyle = st2 ? 'rgba(155,255,180,.22)' : '#17203a'; st.rr(x, y, 94, 84, 8); ctx.fill(); ctx.strokeStyle = st2 ? '#9bffb4' : 'rgba(255,255,255,.25)'; ctx.lineWidth = st2 ? 2.4 : 1; ctx.stroke();
        [0, 1].forEach(function (p) { for (var k = 0; k < 5; k++) { ctx.fillStyle = g && k < v[p] ? (p ? '#ffb38a' : '#8fd0ff') : 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(x + 15 + k * 16, y + 28 + p * 28, 6, 0, TAU); ctx.fill(); } }); }
      if (di === 0 || A.dominant > 0.3) d.arrow(-124, -26, -124, 60, '#8fd0ff', 3);
      [0, 1].forEach(function (r) { ctx.fillStyle = r < I.n('my-options', 2) ? '#8fd0ff' : 'rgba(143,208,255,.3)'; st.rr(-150, -40 + r * 90, 40, 22, 5); ctx.fill(); });
      d.text(di < 0 ? 'a best move either way?' : di === 0 ? 'yes' : 'no', 230, -66, 10.5, 'rgba(255,255,255,.7)'); star(ctx, 230, 84, sb ? 7 : 4, sb ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Framing — one wide scene, and several picture frames laid over it. Each frame shows something true and leaves the
     rest outside its edge. A fair frame is a wider one. */
  tk('framing-analysis', {
    hint: 'One scene, several frames. What is left outside each edge?', sky: [[0, '#8fc8e8'], [0.6, '#dcefe6'], [0.6, '#6a9a5a'], [1, '#3a6a3a']], light: true,
    spots: [{ id: 'issue', x: 0, y: -150, below: false }, { id: 'frames', x: -150, y: -10, ly: 76 }, { id: 'grid', x: 120, y: 30, ly: 110 }, { id: 'clues', x: -250, y: 130 }, { id: 'reframe', x: 250, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('frames', 4, 2), rf = I.has('reframe') ? 1 : A.reframe, cl = (I.v('clues') || []).length;
      ctx.fillStyle = '#7a8a9a'; ctx.fillRect(-230, -60, 60, 80); ctx.fillStyle = '#5a5a66'; ctx.fillRect(-200, -100, 14, 44); for (k = 0; k < 4; k++) { ctx.fillStyle = 'rgba(120,120,130,.5)'; ctx.beginPath(); ctx.arc(-190 + k * 16, -112 - k * 12, 10 + k * 4, 0, TAU); ctx.fill(); }
      for (k = 0; k < 4; k++) person(ctx, -110 + k * 26, 30, 30, '#3a4a6a', { arms: 0.5 }); ctx.fillStyle = '#e8566c'; ctx.fillRect(-116, -30, 80, 16);
      ctx.fillStyle = '#5fb8e6'; ctx.beginPath(); ctx.moveTo(40, 60); ctx.quadraticCurveTo(120, 20, 280, 50); ctx.lineTo(280, 90); ctx.quadraticCurveTo(140, 60, 40, 90); ctx.fill(); for (k = 0; k < 3; k++) { ctx.fillStyle = '#2f6a3a'; ctx.beginPath(); ctx.arc(180 + k * 34, -10 - (k % 2) * 10, 24, 0, TAU); ctx.fill(); ctx.fillStyle = '#5a3a26'; ctx.fillRect(177 + k * 34, 8, 6, 22); }
      var F = [[-240, -130, 110, 160, '#c9783a'], [-126, -50, 110, 100, '#7d63d6'], [130, -50, 150, 150, '#2a8fa0'], [20, 20, 120, 90, '#b0406a']];
      for (k = 0; k < n; k++) { var f = F[k], wob = K.reduce ? 0 : Math.sin(t + k) * 3; ctx.globalAlpha = (k < I.n('frames', 4) ? 1 : 0.4) * (1 - rf * 0.6); ctx.strokeStyle = f[4]; ctx.lineWidth = 7; ctx.strokeRect(f[0] + wob, f[1], f[2], f[3]); ctx.strokeStyle = '#f3e6c8'; ctx.lineWidth = 2; ctx.strokeRect(f[0] + wob + 5, f[1] + 5, f[2] - 10, f[3] - 10); } ctx.globalAlpha = 1;
      if (rf > 0.05) { ctx.globalAlpha = rf; ctx.strokeStyle = '#1b2036'; ctx.lineWidth = 8; ctx.strokeRect(-262, -140, 544, 250); ctx.globalAlpha = 1; }
      for (k = 0; k < 5; k++) { ctx.fillStyle = k < cl ? '#1b2036' : 'rgba(27,32,54,.2)'; ctx.beginPath(); ctx.arc(-274 + k * 12, 110, 4, 0, TAU); ctx.fill(); }
    }
  });

  /* Conflict lens — a tug of war on a slope. One side has more hands and the higher ground; stakes driven in behind
     it keep the rope from moving; and still, somewhere, the rope is fraying. */
  tk('conflict-lens', {
    hint: 'A tug of war on a slope. Who has the high ground — and where is the rope fraying?', sky: [[0, '#1a1622'], [1, '#2e2434']],
    spots: [{ id: 'situation', x: 0, y: -140, below: false }, { id: 'groups', x: 0, y: 20, ly: 110 }, { id: 'grid', x: -220, y: -80, below: false }, { id: 'maintain', x: -270, y: 10, lx: -250, ly: 96 }, { id: 'change', x: 60, y: 30, lx: 180, ly: 110 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, mt = (I.v('maintain') || []).length, ch = I.has('change') || A.change > 0.3, sh = K.reduce ? 0 : Math.sin(t * 3) * 4 - (ch ? Math.sin(t * 0.7) * 10 : 0);
      function gy(x) { return 40 + x * 0.12; }
      ctx.fillStyle = '#3a3044'; ctx.beginPath(); ctx.moveTo(-320, 176); ctx.lineTo(-320, gy(-320)); ctx.lineTo(320, gy(320)); ctx.lineTo(320, 176); ctx.fill();
      ctx.strokeStyle = '#d9c4a3'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-250 + sh, gy(-250) - 44); ctx.lineTo(230 + sh, gy(230) - 44); ctx.stroke();
      for (k = 0; k < 6; k++) { var x = -230 + k * 30 + sh; person(ctx, x, gy(x), 56, '#ffd166', { lean: -0.3, arms: 0.3 }); } for (k = 0; k < 2; k++) { var x2 = 170 + k * 34 + sh; person(ctx, x2, gy(x2), 50, '#8fd0ff', { lean: 0.35, arms: 0.3 }); }
      for (k = 0; k < Math.max(mt, 1); k++) { ctx.globalAlpha = k < mt ? 1 : 0.3; ctx.fillStyle = '#8a6a4a'; ctx.fillRect(-296 + k * 10, gy(-290) - 30, 6, 34); } ctx.globalAlpha = 1;
      ctx.fillStyle = '#e8566c'; ctx.fillRect(sh - 3, gy(0) - 58, 6, 28);
      if (ch) { ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 2; for (k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(60 + sh, gy(60) - 44); ctx.lineTo(60 + sh + Math.cos(k * 1.6) * 12, gy(60) - 44 + Math.sin(k * 1.6) * 12); ctx.stroke(); } }
      for (k = 0; k < 2; k++) { ctx.fillStyle = I.has('grid') ? ['#ffd166', '#8fd0ff'][k] : 'rgba(255,255,255,.2)'; ctx.fillRect(-240 + k * 22, -70 - (k ? 14 : 40), 16, k ? 14 : 40); }
    }
  });

  /* Voting rules — the same pile of ballots goes through three counting machines, and three different flags come out.
     The count is not only counting. */
  tk('social-choice', {
    hint: 'The same ballots through three machines. Do the same flags come out?', sky: [[0, '#141826'], [1, '#222a42']],
    spots: [{ id: 'options', x: -250, y: -100, below: false }, { id: 'prefs', x: -230, y: 30, ly: 96 }, { id: 'grid', x: 0, y: 30, ly: 130 }, { id: 'agree', x: 230, y: 30, ly: 130 }, { id: 'rule', x: 230, y: -120, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, no = I.n('options', 4, 3), ai = I.idx('agree'), cols = ['#ff8a6b', '#8fd0ff', '#9bffb4', '#ffd166'], win = ai === 0 ? [0, 0, 0] : [0, 1, 2];
      for (k = 0; k < no; k++) { ctx.fillStyle = K.rgba(cols[k], k < Math.max(3, I.n('options', 4)) ? 1 : 0.3); ctx.beginPath(); ctx.arc(-280 + k * 22, -100, 8, 0, TAU); ctx.fill(); }
      for (k = 0; k < 7; k++) { ctx.fillStyle = '#f3efe4'; st.rr(-256 + k * 3, 44 - k * 6, 50, 8, 2); ctx.fill(); [0, 1, 2].forEach(function (j) { ctx.fillStyle = cols[(k + j) % 3]; ctx.fillRect(-250 + k * 3 + j * 13, 46 - k * 6, 9, 4); }); }
      ['most first choices', 'two rounds', 'points for rank'].forEach(function (nm, i) { var y = -70 + i * 80; d.arrow(-190, 30, -76, y, 'rgba(255,255,255,.3)', 1.6, [4, 5]); ctx.fillStyle = '#2a3250'; st.rr(-70, y - 26, 140, 52, 8); ctx.fill(); ctx.strokeStyle = K.rgba('#c4a6ff', 0.5 + A.grid * 0.5); ctx.lineWidth = 1.6; ctx.stroke(); gear(ctx, -40, y, 13, 8, t * (i % 2 ? -1 : 1), '#c4a6ff'); d.text(nm, 20, y, 10, '#e6dcff', 600);
        d.arrow(74, y, 190, y, 'rgba(255,255,255,.3)', 1.6); ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(206, y + 20); ctx.lineTo(206, y - 22); ctx.stroke(); ctx.fillStyle = I.has('grid') ? cols[win[i]] : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(206, y - 22); ctx.lineTo(236 + (K.reduce ? 0 : Math.sin(t * 3 + i) * 2), y - 14); ctx.lineTo(206, y - 6); ctx.fill(); });
      star(ctx, 264, -120, I.has('rule') ? 7 : 4, I.has('rule') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Zone of proximal development — three rings: what I can do alone, what I can reach with a hand held out, and what
     is beyond reach for now. Teaching lives in the middle ring; the scaffold comes down as the inner ring grows. */
  tk('zpd-plan', {
    hint: 'Alone, with a hand held out, out of reach — work in the middle ring', sky: [[0, '#131a28'], [1, '#1e2c40']],
    spots: [{ id: 'skill', x: 0, y: -160, below: false }, { id: 'alone', x: 0, y: 20, ly: 50 }, { id: 'withhelp', x: 0, y: -76, ly: -100 }, { id: 'outofreach', x: 0, y: 146, ly: 168 }, { id: 'support', x: 150, y: -30, lx: 200, ly: -110, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, na = I.n('alone', 6), nh = I.n('withhelp', 6), no = I.n('outofreach', 6), sp = (I.v('support') || []).length, gr = K.reduce ? 0 : Math.sin(t * 0.8) * 4;
      ctx.fillStyle = K.rgba('#5a6278', 0.35 + A.outofreach * 0.2); ctx.beginPath(); ctx.arc(0, 10, 150, 0, TAU); ctx.fill(); ctx.fillStyle = K.rgba('#ffd166', 0.35 + A.withhelp * 0.25); ctx.beginPath(); ctx.arc(0, 10, 104, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 8; ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = K.rgba('#5fd08a', 0.75 + A.alone * 0.25); ctx.beginPath(); ctx.arc(0, 10, 52 + gr, 0, TAU); ctx.fill();
      function dots(n, r, col) { for (k = 0; k < n; k++) { var a = k * 1.05 - 1.2; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(Math.cos(a) * r, 10 + Math.sin(a) * r, 5, 0, TAU); ctx.fill(); } }
      dots(na, 30, '#0e2a1a'); dots(nh, 80, '#5a3a0a'); dots(no, 128, '#c0c6d4');
      person(ctx, -8, 34, 40, '#fff3dc', { arms: 0.2, armR: 0.8 }); person(ctx, 60, 10, 50, '#8fd0ff', { arms: 0.8, armR: 0.2 }); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(48, -16); ctx.stroke();
      for (k = 0; k < 5; k++) { var on = k < sp; ctx.strokeStyle = on ? '#d9b38a' : 'rgba(217,179,138,.2)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(110 + k * 12, 80); ctx.lineTo(110 + k * 12, -70); ctx.stroke(); if (k < 4) { ctx.beginPath(); ctx.moveTo(110 + k * 12, -40 + k * 28); ctx.lineTo(122 + k * 12, -40 + k * 28); ctx.stroke(); } }
    }
  });

  /* Weighted decision — each option is a tower built of blocks, one block for each thing that matters, as tall as it
     counts. Then the heart points at one of them, and if it is not the tallest, something is missing from the list. */
  tk('weighted-decision', {
    hint: 'Towers of what matters. Does the heart point at the tallest?', sky: [[0, '#151a2a'], [0.86, '#252c46'], [0.86, '#2c2a26'], [1, '#1a1816']],
    spots: [{ id: 'options', x: 0, y: 130, ly: 156 }, { id: 'criteria', x: -250, y: -40, below: false }, { id: 'grid', x: 0, y: -20, ly: -150 }, { id: 'gut', x: 250, y: -90, below: false }, { id: 'check', x: 250, y: 100 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, j, nc = I.n('criteria', 5, 3), gi = I.idx('gut'), H = [[30, 20, 34, 14, 22], [22, 38, 16, 26, 12], [36, 12, 20, 30, 18]], g = I.has('grid');
      for (k = 0; k < 3; k++) { var x = -110 + k * 110, y = 116; for (j = 0; j < nc; j++) { var h = (g ? H[k][j] : 16) * e.intro; ctx.fillStyle = K.rgba(K.PAL[j], j < I.n('criteria', 5) || j < 3 ? 0.95 : 0.3); st.rr(x - 30, y - h, 60, h - 2, 3); ctx.fill(); y -= h; } d.text(String.fromCharCode(65 + k), x, 130, 13, '#fff', 800);
        if (g && k === 2) star(ctx, x, y - 14, 5, '#ffd166', 0.3); }
      for (j = 0; j < nc; j++) { ctx.fillStyle = K.PAL[j]; st.rr(-280, -20 + j * 16, 16 + (5 - j) * 9, 10, 3); ctx.fill(); }
      var hx = gi < 0 ? 250 : -110 + (gi === 0 ? 1 : gi === 1 ? 2 : 0) * 110, hb = 1 + (K.reduce ? 0 : Math.sin(t * 4) * 0.08); ctx.save(); ctx.translate(250, -90); ctx.scale(hb * 1.5, hb * 1.5); ctx.fillStyle = '#ff6b8a'; ctx.beginPath(); ctx.moveTo(0, 9); ctx.bezierCurveTo(-14, -3, -6, -13, 0, -5); ctx.bezierCurveTo(6, -13, 14, -3, 0, 9); ctx.fill(); ctx.restore(); if (gi >= 0) d.arrow(232, -76, hx + 20, -70, '#ff6b8a', 2.4, [5, 5]);
      d.text(I.has('check') ? 'compared' : 'compare', 250, 88, 11, I.has('check') ? '#9bffb4' : 'rgba(255,255,255,.5)', 700);
    }
  });

  /* Gain and loss — one glass, two labels. "Half full" and "half empty" are the same water; the plain mark on the
     side says how much. */
  tk('gain-loss-framing', {
    hint: 'The same water, two labels. Read the mark on the glass', sky: [[0, '#151c2c'], [0.82, '#25304a'], [0.82, '#3a3028'], [1, '#221c16']],
    spots: [{ id: 'original', x: -180, y: -60, lx: -180, ly: -110 }, { id: 'frame', x: -250, y: 60 }, { id: 'reframe', x: 180, y: -60, lx: 180, ly: -110 }, { id: 'numbers', x: 0, y: 30, ly: 132 }, { id: 'changed', x: 250, y: 60 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, fi = I.idx('frame'), ci = I.idx('changed'), nm = I.has('numbers') || A.numbers > 0.3, wv = K.reduce ? 0 : Math.sin(t * 2) * 2;
      st.glow(0, 20, 110, '#8fd0ff', 0.18); ctx.save(); ctx.beginPath(); ctx.moveTo(-46, -80); ctx.lineTo(46, -80); ctx.lineTo(36, 100); ctx.lineTo(-36, 100); ctx.closePath(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(-50, -90, 100, 200); ctx.fillStyle = '#4fa8e0'; ctx.beginPath(); ctx.moveTo(-50, 10 + wv); ctx.quadraticCurveTo(0, 10 - wv * 2, 50, 10 + wv); ctx.lineTo(50, 110); ctx.lineTo(-50, 110); ctx.fill(); ctx.restore();
      ctx.strokeStyle = '#e6f0ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-46, -80); ctx.lineTo(-36, 100); ctx.lineTo(36, 100); ctx.lineTo(46, -80); ctx.stroke();
      if (nm) { for (k = 0; k <= 4; k++) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(40 - k * 0.6, 100 - k * 45); ctx.lineTo(54, 100 - k * 45); ctx.stroke(); } d.text('50%', 74, 10, 12, '#fff', 800); }
      [[-180, '“half full”', '#9bffb4', fi === 0 || fi < 0], [180, '“half empty”', '#ff9f9f', fi === 1 || I.has('reframe')]].forEach(function (b) { ctx.globalAlpha = b[3] ? 1 : 0.35; ctx.fillStyle = '#12182a'; st.rr(b[0] - 62, -80, 124, 40, 20); ctx.fill(); ctx.strokeStyle = b[2]; ctx.lineWidth = 1.8; ctx.stroke(); d.text(b[1], b[0], -60, 13, b[2], 700); d.arrow(b[0] + (b[0] < 0 ? 64 : -64), -50, b[0] < 0 ? -52 : 52, -10, b[2], 1.6, [3, 4]); }); ctx.globalAlpha = 1;
      ctx.fillStyle = fi < 0 ? 'rgba(255,255,255,.2)' : '#ffd166'; ctx.beginPath(); ctx.arc(-250, 46, 10, 0, TAU); ctx.fill(); d.text(ci < 0 ? '?' : ci === 0 ? '≠' : '=', 250, 44, 20, ci < 0 ? 'rgba(255,255,255,.4)' : '#ffd166', 800);
    }
  });

  /* Satisficing — set the bar at "good enough" and take the first that clears it. Higher stakes, higher bar; but
     there is always a point where looking further costs more than it finds. */
  tk('satisficing', {
    hint: 'Set the bar at good enough. Take the first that clears it', sky: [[0, '#151a28'], [0.84, '#243048'], [0.84, '#2e3a2c'], [1, '#1a2218']],
    spots: [{ id: 'decision', x: -250, y: -110, below: false }, { id: 'musts', x: 0, y: -30, lx: 0, ly: -150 }, { id: 'stakes', x: -110, y: 30, lx: -200, ly: 30, al: 'right' }, { id: 'stop', x: 250, y: -110, below: false }, { id: 'chosen', x: 190, y: 100, ly: 140 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nm = I.n('musts', 5), si = I.idx('stakes'), by = 30 - nm * 12 - (si === 1 ? 26 : 0), ch = I.has('chosen');
      ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 5; [-110, 110].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, 110); ctx.lineTo(x, -110); ctx.stroke(); }); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-110, by); ctx.lineTo(110, by); ctx.stroke(); d.text('good enough', 0, by - 16, 10.5, '#ffd166', 700);
      for (k = 0; k < Math.max(nm, 1); k++) { ctx.fillStyle = k < nm ? '#ffd166' : 'rgba(255,209,102,.25)'; ctx.fillRect(-126, 24 - k * 12, 12, 9); }
      var u = K.reduce ? 0.5 : (t * 0.22) % 1, tr = Math.floor(K.reduce ? 2 : t * 0.22) % 3, ok = tr === 2, apex = ok ? by - 34 : by + 20; var jx = lerp(-200, 190, u), jy = 110 - Math.sin(u * Math.PI) * (110 - apex);
      person(ctx, ok || u < 0.5 ? jx : Math.min(jx, -20), ok || u < 0.5 ? jy : 110, 44, ok ? '#9bffb4' : '#b9c2d6', { arms: 0.8, stride: 0.8 });
      [-260, -230].forEach(function (x, i) { person(ctx, x, 110, 40, 'rgba(185,194,214,.5)', {}); });
      if (ch) { st.glow(190, 80, 50, '#9bffb4', 0.5); star(ctx, 190, 60, 7, '#9bffb4', 0.3); }
      var pi = I.idx('stop'); ctx.strokeStyle = pi < 0 ? 'rgba(255,255,255,.3)' : '#ff9f6b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(250, -110, 14, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(250, -110); ctx.lineTo(250, -120); ctx.moveTo(250, -110); ctx.lineTo(258, -106); ctx.stroke();
    }
  });

  // ================================================================== VALUE
  /* Thought experiment — a sealed room where only one thing is allowed to be true at a time. Turn one dial, watch
     what the idea says now, and notice the moment your stomach disagrees with it. */
  tk('thought-experiment', {
    hint: 'A sealed case. Turn one dial at a time and watch your own reaction', sky: [[0, '#10141f'], [1, '#1c2436']],
    spots: [{ id: 'principle', x: -240, y: -100, below: false }, { id: 'scenario', x: 0, y: 10, ly: 128 }, { id: 'intuition', x: 240, y: -20, ly: 40 }, { id: 'variants', x: -240, y: 60, ly: 128 }, { id: 'lesson', x: 240, y: 110, ly: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nv = I.n('variants', 4, 2), ii = I.idx('intuition'), cur = K.reduce ? 0 : Math.floor(t * 0.4) % Math.max(1, nv);
      ctx.fillStyle = 'rgba(160,210,255,.08)'; st.rr(-130, -100, 260, 200, 14); ctx.fill(); ctx.strokeStyle = '#bfe3ff'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-116, -92, 12, 184);
      ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-120, 60); ctx.lineTo(120, 60); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-20, 60); ctx.quadraticCurveTo(40, 60, 110, 10); ctx.stroke();
      for (k = 0; k < 3 + cur; k++) person(ctx, 60 + k * 11, 60, 20, '#ffd166', {}); person(ctx, 100, 12, 20, '#ff8fb0', {}); var u = K.reduce ? 0.3 : (t * 0.2) % 1; ctx.fillStyle = '#e8566c'; st.rr(-116 + u * 80, 42, 26, 16, 3); ctx.fill();
      for (k = 0; k < nv; k++) { var y = 20 + k * 30, on = k < I.n('variants', 4); ctx.fillStyle = '#1a2236'; ctx.beginPath(); ctx.arc(-240, y, 12, 0, TAU); ctx.fill(); ctx.strokeStyle = on ? '#ffd166' : 'rgba(255,209,102,.3)'; ctx.lineWidth = 2; ctx.stroke(); var a = k === cur ? t * 2 : k; ctx.beginPath(); ctx.moveTo(-240, y); ctx.lineTo(-240 + Math.cos(a) * 9, y + Math.sin(a) * 9); ctx.stroke(); ctx.strokeStyle = 'rgba(255,209,102,.3)'; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(-226, y); ctx.lineTo(-132, y); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = '#2a2450'; st.rr(-290, -122, 100, 36, 18); ctx.fill(); d.text('the idea says…', -240, -104, 10.5, '#e6dcff', 700);
      var nd = ii < 0 ? 0 : (ii - 1) * 0.8 + (K.reduce ? 0 : Math.sin(t * 5) * 0.06); ctx.fillStyle = '#1a2236'; ctx.beginPath(); ctx.arc(240, -20, 30, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#ff8fb0'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(240, -20); ctx.lineTo(240 + Math.sin(nd) * 24, -20 - Math.cos(nd) * 24); ctx.stroke(); d.text('gut', 240, -6, 9.5, '#ffb3c7');
      star(ctx, 240, 110, I.has('lesson') ? 7 : 4, I.has('lesson') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Genealogy — what looks like bedrock is layers. Dig down through who built on whom, and the "natural" turns out
     to have a date and an owner. */
  tk('genealogy', {
    hint: 'It looks like bedrock. Dig: every layer has a date and an owner', sky: [[0, '#1c1a26'], [0.24, '#2c283a'], [0.24, '#5a4a3a'], [1, '#221a14']],
    spots: [{ id: 'value', x: 0, y: -116, lx: 110, ly: -116, al: 'left' }, { id: 'origins', x: -60, y: 20, lx: -200, ly: 20, al: 'right' }, { id: 'actors', x: 120, y: 20, lx: 230, ly: 20, al: 'left' }, { id: 'grid', x: 120, y: 96, lx: 230, ly: 96, al: 'left' }, { id: 'assess', x: -240, y: -116, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('origins', 5, 3), na = I.n('actors', 5), ai = I.idx('assess');
      for (k = 0; k < n; k++) { var y = -76 + k * (240 / n), h = 240 / n, on = k < I.n('origins', 5); ctx.fillStyle = ['#7a6a52', '#6a5440', '#8a6a4a', '#5a4634', '#4a3a2c'][k]; ctx.beginPath(); ctx.moveTo(-320, y); for (var x = -320; x <= 320; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.02 + k) * 4); ctx.lineTo(320, y + h + 6); ctx.lineTo(-320, y + h + 6); ctx.fill();
        ctx.globalAlpha = on ? 1 : 0.35; d.text(['now', 'a generation ago', 'a century ago', 'before that', 'the first time'][k], -150, y + h / 2, 10.5, '#f3e6c8', 600);
        if (k < na) { person(ctx, 60 + (k % 2) * 60, y + h - 4, Math.min(34, h - 8), K.PAL[k], { arms: 0.5 }); if (I.has('grid')) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(84 + (k % 2) * 60, y + h / 2, 5, 0, TAU); ctx.fill(); } } ctx.globalAlpha = 1; }
      ctx.fillStyle = '#12101a'; ctx.fillRect(-18, -76, 36, 60 + Math.min(n, I.n('origins', 5) + 1) * 30);
      st.glow(0, -100, 60, '#e9e4d8', 0.2 + A.value * 0.3); ctx.fillStyle = '#d6cfc0'; ctx.fillRect(-40, -84, 80, 10); ctx.fillRect(-30, -120, 60, 36); ctx.beginPath(); ctx.moveTo(-36, -120); ctx.lineTo(0, -140); ctx.lineTo(36, -120); ctx.fill(); d.text('“natural”', 0, -102, 10, '#3a332a', 700);
      d.text(ai < 0 ? 'where do I stand?' : 'I stand: chosen', -240, -92, 10.5, ai < 0 ? 'rgba(255,255,255,.5)' : '#9bffb4', 700);
    }
  });

  /* Burden of proof — the scales do not start level. One pan already holds the default; whoever wants to move it has
     to bring the weights, and how many depends on what is at stake. */
  tk('burden-of-proof', {
    hint: 'The scales do not start level. Who has to bring the weights — and how many?', sky: [[0, '#151a28'], [1, '#242c44']],
    spots: [{ id: 'claim', x: 150, y: -10, ly: 96 }, { id: 'default', x: -150, y: -10, ly: 96 }, { id: 'why', x: -250, y: -120, below: false }, { id: 'standard', x: 250, y: -120, below: false }, { id: 'met', x: 0, y: 130, ly: 156 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, si = I.idx('standard'), mi = I.idx('met'), need = si < 0 ? 4 : 2 + si * 2, have = mi < 0 ? 1 : mi === 0 ? need + 1 : mi === 1 ? need - 1 : 0, tilt = K.clamp((3 - have) * 0.07, -0.2, 0.28), wy = (I.v('why') || []).length;
      ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 110); ctx.lineTo(0, -80); ctx.stroke(); ctx.fillStyle = '#e9e4d8'; ctx.beginPath(); ctx.moveTo(-40, 114); ctx.lineTo(40, 114); ctx.lineTo(0, 92); ctx.fill();
      ctx.save(); ctx.translate(0, -80); ctx.rotate(-tilt); ctx.beginPath(); ctx.moveTo(-170, 0); ctx.lineTo(170, 0); ctx.stroke();
      [[-150, 1], [150, 0]].forEach(function (p) { ctx.save(); ctx.translate(p[0], 0); ctx.rotate(tilt); ctx.strokeStyle = 'rgba(233,228,216,.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-38, 70); ctx.moveTo(0, 0); ctx.lineTo(38, 70); ctx.stroke(); ctx.fillStyle = '#5a6278'; ctx.beginPath(); ctx.ellipse(0, 72, 48, 9, 0, 0, TAU); ctx.fill();
        if (p[1]) { ctx.fillStyle = '#8a8f9c'; st.rr(-26, 34, 52, 34, 4); ctx.fill(); d.text('default', 0, 51, 10, '#151a28', 800); } else { for (k = 0; k < need; k++) { ctx.fillStyle = k < have ? '#ffd166' : 'rgba(255,209,102,.2)'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(-28 + (k % 4) * 18, 60 - Math.floor(k / 4) * 16, 7, 0, TAU); ctx.fill(); ctx.stroke(); } } ctx.restore(); });
      ctx.restore(); person(ctx, 250, 110, 56, '#ffd166', { arms: 0.3, armR: 0.8 });
      for (k = 0; k < 5; k++) { ctx.fillStyle = k < wy ? '#8fd0ff' : 'rgba(255,255,255,.18)'; st.rr(-276, -106 + k * 12, 52, 8, 3); ctx.fill(); }
      d.text(si < 0 ? 'how much proof?' : need + ' weights needed', 250, -98, 10.5, 'rgba(255,255,255,.7)');
    }
  });

  /* Weighing consequences — drop one choice into still water and count every boat the ring reaches, the far ones
     included; then do the same for the other choice. */
  tk('consequences-weighing', {
    hint: 'Count every boat the ring reaches — the far ones too', sky: [[0, '#101c2c'], [0.2, '#1c3048'], [0.2, '#123048'], [1, '#081c2c']],
    spots: [{ id: 'options', x: 0, y: 20, ly: 50 }, { id: 'affected', x: -180, y: -30, below: false }, { id: 'grid', x: 180, y: 90 }, { id: 'scope', x: 250, y: -60, below: false }, { id: 'verdict', x: -250, y: 120 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, na = I.n('affected', 8, 3), sc = (I.v('scope') || []).length, reach = 70 + sc * 34, no = I.n('options', 3, 2), opt = K.reduce ? 0 : Math.floor(t * 0.3) % no;
      for (k = 0; k < 3; k++) { var r = ((t * 30 + k * 60) % 180) / 180 * reach; ctx.strokeStyle = K.rgba(opt ? '#ffb38a' : '#8fd0ff', (1 - r / reach) * 0.9); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 20, r, r * 0.42, 0, 0, TAU); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 20, reach, reach * 0.42, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      for (k = 0; k < na; k++) { var a = k * 0.83 - 2.6, rr = 60 + (k * 53 % 150), x = Math.cos(a) * rr * 1.2, y = 20 + Math.sin(a) * rr * 0.5, inR = rr <= reach, good = (k + opt) % 3 !== 0; ctx.globalAlpha = (k < I.n('affected', 8) ? 1 : 0.35) * (inR ? 1 : 0.5); var bob = K.reduce ? 0 : Math.sin(t * 2 + k) * 2;
        ctx.fillStyle = '#8a5a3a'; ctx.beginPath(); ctx.moveTo(x - 14, y + bob); ctx.quadraticCurveTo(x, y + 10 + bob, x + 14, y + bob); ctx.fill(); person(ctx, x, y + bob, 18, inR ? (I.has('grid') ? (good ? '#9bffb4' : '#ff9f9f') : '#fff3dc') : '#8f9ab5', {}); } ctx.globalAlpha = 1;
      for (k = 0; k < no; k++) { ctx.fillStyle = k === opt ? (k ? '#ffb38a' : '#8fd0ff') : 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(-12 + k * 24 - (no - 2) * 12, 20, 7, 0, TAU); ctx.fill(); }
      star(ctx, -250, 106, I.has('verdict') ? 7 : 4, I.has('verdict') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Universalizability — hold the act up to a wall of mirrors: now everyone does it. If the picture in the mirrors
     falls apart, the rule could not be everyone's. */
  tk('universalizability', {
    hint: 'Hold it up to the mirrors: now everyone does it. Does the picture hold?', sky: [[0, '#12162a'], [1, '#202644']],
    spots: [{ id: 'action', x: -230, y: 40, ly: 132 }, { id: 'maxim', x: -230, y: -110, below: false }, { id: 'universal', x: 60, y: -10, ly: 132 }, { id: 'means', x: 250, y: -110, below: false }, { id: 'revised', x: 250, y: 110, ly: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, r, c, ui = I.idx('universal'), mi = I.idx('means'), bad = ui === 2 || ui === 1, rev = I.has('revised');
      person(ctx, -230, 100, 90, '#ffd166', { arms: 0.3, armR: 0.8 }); ctx.fillStyle = '#f3efe4'; st.rr(-286, -128, 112, 32, 5); ctx.fill(); d.text('“I may… whenever…”', -230, -112, 9.5, '#2a2a3a', 700);
      for (r = 0; r < 3; r++) for (c = 0; c < 5; c++) { var x = -90 + c * 62, y = -90 + r * 66, crack = bad && !rev && (r * 5 + c) % 2 === 0; ctx.fillStyle = crack ? '#3a2a34' : '#263058'; st.rr(x, y, 56, 60, 5); ctx.fill(); ctx.strokeStyle = rev ? '#9bffb4' : bad ? '#ff7a6a' : '#8fa8ff'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.globalAlpha = crack ? 0.3 : 0.9; person(ctx, x + 28, y + 54, 40, '#ffd166', { arms: 0.3, armR: 0.8, lean: crack && !K.reduce ? Math.sin(t * 3 + c) * 0.3 : 0 }); ctx.globalAlpha = 1;
        if (crack) { ctx.strokeStyle = '#ff7a6a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + 26, y + 26); ctx.lineTo(x + 18, y + 40); ctx.lineTo(x + 44, y + 56); ctx.stroke(); } }
      d.arrow(-170, 40, -100, 20, 'rgba(255,255,255,.5)', 2, [4, 5]);
      ctx.strokeStyle = mi < 0 ? 'rgba(255,255,255,.3)' : mi === 0 ? '#9bffb4' : '#ff9f6b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(236, -110); ctx.lineTo(264, -110); ctx.stroke(); ctx.beginPath(); ctx.arc(250, -122, 6, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(250, -116); ctx.lineTo(250, -96); ctx.stroke();
    }
  });

  /* Virtue — an archer and a target. Too little is short of it, too much flies past; the mark is in between, and it
     moves with the situation. */
  tk('virtue-check', {
    hint: 'Short of the mark, or past it? The mean is between — and it moves', sky: [[0, '#9fd0ec'], [0.7, '#e2f0e4'], [0.7, '#7fa86a'], [1, '#4a7a44']], light: true,
    spots: [{ id: 'situation', x: 0, y: -150, below: false }, { id: 'traits', x: 190, y: -10, ly: 96 }, { id: 'mean', x: 190, y: -60, lx: 262, ly: -130, al: 'right' }, { id: 'exemplar', x: -250, y: -60, below: false }, { id: 'action', x: -170, y: 30, ly: 96 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nt = I.n('traits', 4, 1), act = I.has('action'), u = K.reduce ? 1 : (t * 0.5) % 1.6, shot = K.reduce ? 1 : Math.floor(t * 0.5 / 1.6) % 3, ty = act ? -10 : [-78, 54, -10][shot];
      ctx.fillStyle = '#8a6a4a'; ctx.fillRect(186, 40, 8, 40);
      [[52, '#e9e4d8'], [38, '#e8566c'], [24, '#e9e4d8'], [11, '#ffd166']].forEach(function (r) { ctx.fillStyle = r[1]; ctx.beginPath(); ctx.ellipse(190, -10, r[0] * 0.5, r[0], 0, 0, TAU); ctx.fill(); });
      d.text('too much', 190, -84, 10, '#3a4a5a', 700); d.text('too little', 190, 60, 10, '#3a4a5a', 700);
      for (k = 0; k < nt; k++) { ctx.fillStyle = k < I.n('traits', 4) ? '#7d63d6' : 'rgba(125,99,214,.3)'; ctx.beginPath(); ctx.arc(232 + (k % 2) * 16, -22 + Math.floor(k / 2) * 16, 6, 0, TAU); ctx.fill(); }
      person(ctx, -170, 80, 86, '#3a4a6a', { arms: 0.2, armR: 0.62 }); ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-150, 14, 44, -1.1, 1.1); ctx.stroke(); ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-130, -25); ctx.lineTo(-150 - (u < 0.3 ? u * 40 : 0), 14); ctx.lineTo(-130, 53); ctx.stroke();
      var p = K.clamp((u - 0.3) / 0.9, 0, 1), ax = lerp(-140, 186, p), ay = lerp(14, ty, p) - Math.sin(p * Math.PI) * 34; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax - 26, ay + (1 - p) * 2); ctx.lineTo(ax, ay); ctx.stroke(); ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.moveTo(ax + 6, ay); ctx.lineTo(ax - 4, ay - 5); ctx.lineTo(ax - 4, ay + 5); ctx.fill();
      ctx.globalAlpha = I.has('exemplar') ? 1 : 0.35; person(ctx, -250, 80, 70, '#b5651d', { arms: 0.3 }); star(ctx, -250, 0, 5, '#b5651d', 0.2); ctx.globalAlpha = 1;
    }
  });

  /* Care — a web, not a rule. Threads run between everyone who depends on someone; the thin ones are where a need is
     going unheard, and the one who holds most of the threads needs holding too. */
  tk('care-ethics', {
    hint: 'A web of who depends on whom. Where is a thread thin — and who holds the holder?', sky: [[0, '#1c1622'], [1, '#30243a']],
    spots: [{ id: 'people', x: 0, y: -140, below: false }, { id: 'needs', x: -110, y: 20, lx: -230, ly: 20, al: 'right' }, { id: 'missing', x: 160, y: 96, ly: 140 }, { id: 'carer', x: 0, y: 10, ly: 62 }, { id: 'response', x: 250, y: -100, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('people', 7, 4), ci = I.idx('carer'), ms = I.has('missing'), P = [];
      for (k = 0; k < n; k++) { var a = -Math.PI / 2 + k * TAU / n; P.push([Math.cos(a) * 170, 10 + Math.sin(a) * 110]); }
      P.forEach(function (p, i) { var thin = i === 2 && !I.has('response'); ctx.strokeStyle = K.rgba('#ffb3c7', thin ? 0.35 : 0.8); ctx.lineWidth = thin ? 1 : 2.4 + A.needs * 1.5; if (thin) ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(p[0] * 0.5, p[1] * 0.5 + 16 + (K.reduce ? 0 : Math.sin(t * 2 + i) * 3), p[0], p[1] - 20); ctx.stroke(); ctx.setLineDash([]);
        var q = P[(i + 1) % n]; ctx.strokeStyle = 'rgba(255,179,199,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 20); ctx.lineTo(q[0], q[1] - 20); ctx.stroke();
        ctx.globalAlpha = i < Math.max(4, I.n('people', 7)) ? 1 : 0.3; person(ctx, p[0], p[1], i % 3 === 0 ? 30 : 44, K.PAL[i], { arms: 0.5 }); if (I.has('needs')) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(p[0] + 16, p[1] - 44, 4, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; });
      st.glow(0, -10, 60, '#ffb3c7', 0.3 + A.carer * 0.3); person(ctx, 0, 34, 60, '#fff3dc', { arms: 0.9, lean: ci === 2 && !K.reduce ? Math.sin(t * 2) * 0.08 : 0 }); if (ci === 0) { ctx.strokeStyle = '#9bffb4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 4, 40, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = ms ? 1 : 0.3; person(ctx, 160, 110, 34, '#c4a6ff', {}); ctx.globalAlpha = 1; if (!ms) { ctx.strokeStyle = '#c4a6ff'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.4; ctx.strokeRect(144, 70, 32, 44); ctx.setLineDash([]); }
      star(ctx, 250, -100, I.has('response') ? 7 : 4, I.has('response') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Veil of ignorance — you draw up the rules from behind a curtain, and only afterwards are you handed your place.
     So you look hardest at the lowest step. */
  tk('veil-design', {
    hint: 'Write the rule from behind the curtain. You will be handed your place afterwards', sky: [[0, '#14182a'], [1, '#232a48']],
    spots: [{ id: 'rule', x: -220, y: -40, below: false }, { id: 'positions', x: 150, y: 20, ly: -130 }, { id: 'grid', x: 150, y: 110, ly: 150 }, { id: 'pick', x: -220, y: 60, ly: 132 }, { id: 'reason', x: 0, y: 130, ly: 156 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('positions', 6, 4), g = I.has('grid'), pi = I.idx('pick'), low = n - 1;
      for (k = 0; k < n; k++) { var x = 40 + k * (230 / (n - 1)), h = 150 - k * (120 / (n - 1)), y = 100 - h; ctx.fillStyle = K.rgba('#8fa8ff', 0.25 + (k === low ? 0.35 + A.positions * 0.2 : 0)); ctx.fillRect(x - 18, y, 36, h); person(ctx, x, y, 30, k < Math.max(4, I.n('positions', 6)) ? K.PAL[k] : 'rgba(255,255,255,.3)', {}); if (g) { ctx.fillStyle = k === low ? '#ff9f6b' : '#9bffb4'; ctx.fillRect(x - 12, 106, 24, 6 + (n - k) * 2); } }
      if (pi >= 0 || A.pick > 0.3) { var lx = 40 + low * (230 / (n - 1)); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(lx, 54, 30, 0, TAU); ctx.stroke(); }
      for (k = 0; k < 14; k++) { var cx = -110 + k * 9, sw = K.reduce ? 0 : Math.sin(t * 1.4 + k * 0.5) * 3; ctx.fillStyle = k % 2 ? '#4a3a6a' : '#5a4a80'; ctx.beginPath(); ctx.moveTo(cx, -150); ctx.lineTo(cx + 9, -150); ctx.lineTo(cx + 9 + sw, 120); ctx.lineTo(cx + sw, 120); ctx.fill(); } ctx.fillStyle = '#c9a23a'; ctx.fillRect(-116, -156, 138, 8);
      person(ctx, -220, 110, 90, '#fff3dc', { arms: 0.3, armR: 0.6 }); ctx.fillStyle = '#12101e'; st.rr(-238, 30, 36, 10, 5); ctx.fill(); ctx.fillStyle = '#f3efe4'; st.rr(-190, 40, 40, 50, 3); ctx.fill(); d.text('?', -170, 20, 18, '#ffd166', 800);
    }
  });

  /* Double effect — one act, two arrows. The good one is aimed; the bad one is seen coming but not aimed, is not the
     road to the good, and is not the bigger of the two. Four locks, and all four must open. */
  tk('double-effect', {
    hint: 'One act, two arrows. Four locks — all four must open', sky: [[0, '#151826'], [1, '#262a42']],
    spots: [{ id: 'act', x: -210, y: 10, ly: 60 }, { id: 'good', x: 150, y: -80, lx: 230, ly: -110, al: 'left' }, { id: 'bad', x: 150, y: 96, lx: 230, ly: 124, al: 'left' }, { id: 'conds', x: -30, y: 130, ly: 158 }, { id: 'verdict', x: -240, y: -120, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, C = (st.by.conds.options || []).map(function (o) { return I.on('conds', o[0]); }), open = C.filter(Boolean).length, vi = I.idx('verdict');
      st.glow(-210, 10, 50, '#ffffff', 0.25 + A.act * 0.3); ctx.fillStyle = '#e8b796'; st.rr(-236, -10, 52, 40, 12); ctx.fill();
      d.arrow(-176, 0, 136, -76, '#9bffb4', 5 + A.good * 3); st.glow(150, -80, 40, '#9bffb4', 0.4); ctx.fillStyle = '#9bffb4'; ctx.beginPath(); ctx.arc(150, -80, 14, 0, TAU); ctx.fill(); d.text('aimed at', -10, -62, 10, '#9bffb4', 700);
      d.arrow(-176, 20, 136, 92, '#ff9f8a', 3 + A.bad * 3, [9, 8]); ctx.fillStyle = '#ff9f8a'; ctx.beginPath(); ctx.arc(150, 96, 11 + (C[3] ? 0 : 6), 0, TAU); ctx.fill(); d.text('foreseen, not aimed', -10, 76, 10, '#ffb0a0', 700);
      if (!C[2] && A.conds > 0.3) d.arrow(150, 80, 150, -62, 'rgba(255,255,255,.5)', 1.6, [3, 4]);
      for (k = 0; k < 4; k++) { var x = -90 + k * 40, on = C[k] || (k === 3 && C[4]); ctx.strokeStyle = on ? '#9bffb4' : '#8a93a8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + (on ? 6 : 0), 116, 8, Math.PI, 0); ctx.stroke(); ctx.fillStyle = on ? '#9bffb4' : '#8a93a8'; st.rr(x - 11, 116, 22, 18, 3); ctx.fill(); }
      d.text(vi < 0 ? 'permitted?' : ['permitted', 'unclear', 'not permitted'][vi], -240, -98, 11, vi === 0 ? '#9bffb4' : vi === 2 ? '#ff9f8a' : 'rgba(255,255,255,.6)', 700);
    }
  });

  /* Harm principle — a fence between houses. What I do in my own garden is mine; the line that matters is where it
     reaches over the fence onto someone who did not agree to it. */
  tk('harm-principle-test', {
    hint: 'My own garden is mine. Does it reach over the fence — onto someone who did not agree?', sky: [[0, '#8fc8ea'], [0.62, '#dcefe6'], [0.62, '#6aa85a'], [1, '#3a7a3a']], light: true,
    spots: [{ id: 'restriction', x: 0, y: -130, below: false }, { id: 'who', x: 150, y: 40, ly: 130 }, { id: 'harm', x: 30, y: -20, ly: -60 }, { id: 'consent', x: 150, y: -40, lx: 250, ly: -40, al: 'right' }, { id: 'verdict', x: -250, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, wi = I.idx('who'), ci = I.idx('consent'), over = wi !== 0, vi = I.idx('verdict');
      ctx.fillStyle = '#c98a5a'; ctx.fillRect(-250, -20, 90, 70); ctx.fillStyle = '#8a4a3a'; ctx.beginPath(); ctx.moveTo(-262, -20); ctx.lineTo(-205, -64); ctx.lineTo(-148, -20); ctx.fill(); ctx.fillStyle = '#d9c4a3'; ctx.fillRect(160, -20, 90, 70); ctx.fillStyle = '#5a6a8a'; ctx.beginPath(); ctx.moveTo(148, -20); ctx.lineTo(205, -64); ctx.lineTo(262, -20); ctx.fill();
      for (k = 0; k < 9; k++) { ctx.fillStyle = '#f3efe4'; ctx.fillRect(-8 + 0, -30 + k * 14, 16, 10); } ctx.fillStyle = '#f3efe4'; ctx.fillRect(-4, -40, 8, 140);
      person(ctx, -90, 70, 60, '#3a4a6a', { arms: 0.6 }); ctx.fillStyle = '#ff7a2e'; ctx.beginPath(); ctx.moveTo(-70, 70); ctx.quadraticCurveTo(-56, 30 + Math.sin(t * 8) * 4, -42, 70); ctx.fill();
      for (k = 0; k < 7; k++) { var u = K.reduce ? k / 7 : (t * 0.15 + k / 7) % 1, sx = -56 + u * (over ? 230 : 50), sy = 30 - u * 70 + Math.sin(u * 9 + k) * 6; ctx.fillStyle = 'rgba(90,90,100,' + (1 - u) * 0.6 + ')'; ctx.beginPath(); ctx.arc(sx, sy, 9 + u * 14, 0, TAU); ctx.fill(); }
      person(ctx, 150, 70, 60, ci === 0 ? '#2f7a4a' : '#8a3a4a', { arms: over && ci !== 0 ? 0.9 : 0.3 }); d.text(ci < 0 ? 'agreed?' : ci === 0 ? 'agreed' : 'did not agree', 150, -90, 10.5, '#2a3a5a', 700);
      ctx.fillStyle = vi < 0 ? 'rgba(27,32,54,.25)' : ['#2f7a4a', '#b58a1a', '#a03a3a'][vi]; st.rr(-274, 104, 48, 22, 5); ctx.fill();
    }
  });

  /* Social contract — everyone lays something down on the table (a freedom) and takes something up (a protection).
     Look at what each party gives and gets; and look at the dark outside the door, which is what there is without it. */
  tk('social-contract', {
    hint: 'What does each lay down, and what does each take up? And what is outside the door?', sky: [[0, '#16141e'], [1, '#2a2632']],
    spots: [{ id: 'rule', x: 0, y: 10, ly: 60 }, { id: 'without', x: -250, y: -40, below: false }, { id: 'parties', x: 0, y: -130, below: false }, { id: 'grid', x: 150, y: 96, ly: 140 }, { id: 'verdict', x: 250, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('parties', 6, 3), g = I.has('grid'), vi = I.idx('verdict'), wo = I.has('without') ? 1 : A.without;
      ctx.fillStyle = '#07060a'; st.rr(-290, -110, 80, 200, 6); ctx.fill(); for (k = 0; k < 6; k++) { ctx.strokeStyle = 'rgba(170,195,235,' + (0.2 + wo * 0.5) + ')'; ctx.lineWidth = 1.4; var rx = -280 + (k * 13 % 60), ry = -100 + ((k * 41 + t * 120) % 180); ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 10); ctx.stroke(); } ctx.fillStyle = 'rgba(255,60,50,' + (0.3 + wo * 0.5) + ')'; ctx.beginPath(); ctx.arc(-262, 0, 2.5, 0, TAU); ctx.arc(-250, 0, 2.5, 0, TAU); ctx.fill();
      st.glow(0, 0, 200, '#ffcf8a', 0.18); ctx.fillStyle = '#8a6240'; ctx.beginPath(); ctx.ellipse(0, 20, 150, 56, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f3efe4'; st.rr(-30, -4, 60, 40, 3); ctx.fill(); ctx.fillStyle = '#e8566c'; ctx.beginPath(); ctx.arc(18, 26, 7, 0, TAU); ctx.fill();
      for (k = 0; k < n; k++) { var a = -Math.PI + (k + 0.5) * Math.PI / n, x = Math.cos(a) * 180, y = 10 + Math.sin(a) * 90, on = k < Math.max(3, I.n('parties', 6)); ctx.globalAlpha = on ? 1 : 0.3; person(ctx, x, y + 20, 50, K.PAL[k], { arms: 0.4 });
        if (g) { var u = K.reduce ? 0.5 : (t * 0.3 + k * 0.2) % 1; ctx.fillStyle = '#ff9f6b'; ctx.beginPath(); ctx.arc(lerp(x, 0, u), lerp(y - 10, 10, u), 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#9bffb4'; ctx.fillRect(lerp(0, x, u) - 4, lerp(20, y, u) - 4, 8, 8); } } ctx.globalAlpha = 1;
      d.text('gives ●   gets ■', 150, 110, 10, 'rgba(255,255,255,.6)'); ctx.fillStyle = vi < 0 ? 'rgba(255,255,255,.2)' : ['#9bffb4', '#ffd166', '#ff7a6a'][vi]; st.rr(228, -122, 44, 22, 5); ctx.fill();
    }
  });

  /* Legitimacy — a seat of power on legs. Some legs are reasons to accept it as rightful: custom, law, the person,
     consent, results. Fear is not a leg; it is a rope holding the seat up from above. */
  tk('legitimacy', {
    hint: 'What does the seat stand on? Fear is not a leg — it is a rope from above', sky: [[0, '#171522'], [0.84, '#2a2638'], [0.84, '#2c2824'], [1, '#1a1816']],
    spots: [{ id: 'authority', x: 0, y: -80, ly: -150 }, { id: 'sources', x: 0, y: 70, ly: 150 }, { id: 'process', x: -250, y: 20, ly: 60 }, { id: 'why', x: 220, y: 80, ly: 150 }, { id: 'verdict', x: 250, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, S = (st.by.sources.options || []).map(function (o) { return I.on('sources', o[0]); }), legs = S.filter(Boolean).length, pi = I.idx('process'), vi = I.idx('verdict'), wob = legs < 2 && !K.reduce ? Math.sin(t * 2.6) * 0.05 : 0;
      ctx.strokeStyle = 'rgba(255,90,80,' + (legs < 2 ? 0.8 : 0.25) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-50, -200); ctx.lineTo(-50, -60); ctx.moveTo(50, -200); ctx.lineTo(50, -60); ctx.stroke();
      ctx.save(); ctx.translate(0, 110); ctx.rotate(wob); ctx.translate(0, -110);
      ctx.fillStyle = '#c9a23a'; st.rr(-80, -30, 160, 16, 4); ctx.fill(); ctx.fillStyle = '#8a3a4a'; st.rr(-50, -110, 100, 80, 10); ctx.fill(); ctx.fillStyle = '#c9a23a'; ctx.beginPath(); ctx.moveTo(-30, -110); ctx.lineTo(-20, -130); ctx.lineTo(-8, -114); ctx.lineTo(0, -134); ctx.lineTo(8, -114); ctx.lineTo(20, -130); ctx.lineTo(30, -110); ctx.fill(); person(ctx, 0, -30, 60, '#fff3dc', { arms: 0.3 });
      S.forEach(function (on, i) { var x = -70 + i * (140 / Math.max(1, S.length - 1)); ctx.strokeStyle = on ? K.PAL[i] : 'rgba(255,255,255,.1)'; ctx.lineWidth = 9; ctx.lineCap = 'butt'; if (!on) ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(x, -14); ctx.lineTo(x * 1.25, 110); ctx.stroke(); ctx.setLineDash([]); });
      ctx.restore();
      for (k = 0; k < 5; k++) person(ctx, 180 + k * 20, 110, 30, 'rgba(185,194,214,.7)', { lean: I.has('why') ? 0 : 0.25 });
      ctx.strokeStyle = pi < 0 ? 'rgba(255,255,255,.3)' : pi === 0 ? '#9bffb4' : '#ffb347'; ctx.lineWidth = 3; ctx.strokeRect(-270, 0, 40, 30); ctx.beginPath(); ctx.moveTo(-258, 0); ctx.lineTo(-258, -8); ctx.lineTo(-242, -8); ctx.lineTo(-242, 0); ctx.stroke();
      ctx.fillStyle = vi < 0 ? 'rgba(255,255,255,.2)' : ['#9bffb4', '#ffd166', '#ff7a6a'][vi]; st.rr(228, -122, 44, 22, 5); ctx.fill();
    }
  });

  /* Public reason — a speaker's stand in a square of people who do not share one faith. Reasons that only work from
     inside your own tent do not carry; the ones that cross the square do. */
  tk('public-reason', {
    hint: 'Which of your reasons carry across the whole square?', sky: [[0, '#16182a'], [0.82, '#272c48'], [0.82, '#33312c'], [1, '#1c1b18']],
    spots: [{ id: 'position', x: 0, y: -60, ly: -150 }, { id: 'reasons', x: 0, y: 30, ly: 60 }, { id: 'grid', x: 200, y: 96, ly: 150 }, { id: 'objection', x: -220, y: 96, ly: 150 }, { id: 'restated', x: 250, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('reasons', 5, 2), g = I.has('grid'), rs = I.has('restated');
      [[-210, '#c9783a'], [-130, '#7d63d6'], [130, '#2a8fa0'], [210, '#b0406a']].forEach(function (c) { ctx.fillStyle = K.rgba(c[1], 0.55); ctx.beginPath(); ctx.moveTo(c[0] - 34, 70); ctx.lineTo(c[0], 16); ctx.lineTo(c[0] + 34, 70); ctx.fill(); for (k = 0; k < 2; k++) person(ctx, c[0] - 12 + k * 24, 108, 34, c[1], { arms: 0.3 }); });
      ctx.fillStyle = '#8a6a4a'; ctx.fillRect(-26, -10, 52, 70); person(ctx, 0, -10, 60, '#fff3dc', { arms: 0.3, armR: 0.9 });
      for (k = 0; k < n; k++) { var a = -Math.PI + (k + 0.5) * Math.PI / n, carries = rs || !g || k % 2 === 0, len = carries ? 210 : 70, u = K.reduce ? 1 : (t * 0.3 + k * 0.2) % 1; ctx.strokeStyle = K.rgba(carries ? '#9bffb4' : '#ff9f8a', k < I.n('reasons', 5) ? 0.9 : 0.3); ctx.lineWidth = 2.4; if (!carries) ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(Math.cos(a) * len, 40 - Math.abs(Math.sin(a)) * 20 + 30); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.cos(a) * len * u, -40 + (70 - Math.abs(Math.sin(a)) * 20 + 40) * u, 3, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = I.has('objection') ? 1 : 0.35; person(ctx, -250, 108, 40, '#ff9f6b', { arms: 0.2, armR: 0.9 }); ctx.globalAlpha = 1; star(ctx, 250, -110, rs ? 7 : 4, rs ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Capabilities — the same bicycle given to two people. One rides away; the other has no road, or cannot ride.
     Count what a person can actually do and be, not what they were handed. */
  tk('capability-assessment', {
    hint: 'The same bicycle, two people. Who can actually ride away?', sky: [[0, '#8fc8ea'], [0.66, '#dcefe6'], [0.66, '#7a9a6a'], [1, '#4a6a44']], light: true,
    spots: [{ id: 'person', x: 110, y: 20, ly: 124 }, { id: 'resources', x: 0, y: -130, below: false }, { id: 'capabilities', x: -150, y: 20, ly: 124 }, { id: 'grid', x: 110, y: -60, lx: 200, ly: -60, al: 'left' }, { id: 'priority', x: 250, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nr = I.n('resources', 5), nc = I.n('capabilities', 5), pr = I.has('priority');
      function bike(x, y, c, spin) { ctx.strokeStyle = c; ctx.lineWidth = 3; [-20, 20].forEach(function (o) { ctx.beginPath(); ctx.arc(x + o, y, 14, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + o, y); ctx.lineTo(x + o + Math.cos(spin) * 14, y + Math.sin(spin) * 14); ctx.stroke(); }); ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x - 4, y - 22); ctx.lineTo(x + 14, y - 22); ctx.lineTo(x + 20, y); ctx.moveTo(x - 4, y - 22); ctx.lineTo(x + 2, y); ctx.stroke(); }
      ctx.fillStyle = '#b9b2a4'; ctx.fillRect(-320, 84, 290, 16); var ux = K.reduce ? -150 : -290 + ((t * 40) % 250); bike(ux, 80, '#2a3a5a', t * 4); person(ctx, ux - 2, 60, 40, '#2f7a4a', { arms: 0.6, lean: 0.25 });
      ctx.fillStyle = '#6a5a4a'; for (k = 0; k < 7; k++) { ctx.beginPath(); ctx.arc(20 + k * 44, 96 + (k % 2) * 6, 16, Math.PI, 0); ctx.fill(); } ctx.fillStyle = pr ? '#b9b2a4' : 'rgba(185,178,164,0)'; ctx.fillRect(10, 84, 300, 14);
      bike(150, 80, '#2a3a5a', pr ? t * 4 : 0); person(ctx, 96, 96, 56, '#8a3a4a', { arms: 0.2 }); if (!pr) { ctx.strokeStyle = '#a03a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(136, 40); ctx.lineTo(164, 64); ctx.moveTo(164, 40); ctx.lineTo(136, 64); ctx.stroke(); }
      for (k = 0; k < Math.max(nr, 1); k++) { ctx.globalAlpha = k < nr ? 1 : 0.3; ctx.fillStyle = '#c9a23a'; st.rr(-50 + k * 22, -120, 17, 17, 3); ctx.fill(); } for (k = 0; k < Math.max(nc, 1); k++) { ctx.globalAlpha = k < nc ? 1 : 0.3; ctx.fillStyle = '#2f7a4a'; ctx.beginPath(); ctx.arc(-190 + k * 20, -40, 7, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      d.text('has', 0, -96, 10, '#5a4a1a', 700); d.text('can do', -150, -60, 10, '#1f5a34', 700);
    }
  });

  /* Role obligations — one person, several hats, and a thread from each hat to someone it ties them to. What is owed
     runs both ways along every thread; trouble is two threads pulling apart. */
  tk('role-obligations', {
    hint: 'Each role is a thread to someone — and it pulls both ways', sky: [[0, '#1a1620'], [1, '#2e2634']],
    spots: [{ id: 'roles', x: 0, y: -130, below: false }, { id: 'grid', x: -170, y: 40, ly: 140 }, { id: 'conflict', x: 0, y: 110, ly: 150 }, { id: 'reciprocity', x: 170, y: 40, ly: 140 }, { id: 'act', x: 250, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('roles', 5, 2), ri = I.idx('reciprocity'), cf = I.has('conflict') || A.conflict > 0.3, pull = cf && !K.reduce ? Math.sin(t * 3) * 6 : 0;
      for (k = 0; k < n; k++) { var a = Math.PI * (1.08 + 0.84 * k / (n - 1 || 1)) , x = Math.cos(a) * 220, y = 60 + Math.sin(a) * 150, c = K.PAL[k], on = k < Math.max(2, I.n('roles', 5)); ctx.globalAlpha = on ? 1 : 0.3;
        ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(pull * (k % 2 ? 1 : -1), 10); ctx.quadraticCurveTo(x * 0.5, y * 0.5 + 30, x, y - 10); ctx.stroke();
        if (!K.reduce) { var u = (t * 0.4 + k * 0.2) % 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lerp(0, x, u), lerp(10, y - 10, u) + Math.sin(u * Math.PI) * 14, 3, 0, TAU); ctx.fill(); if (ri !== 2) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lerp(x, 0, u), lerp(y - 10, 10, u) + Math.sin(u * Math.PI) * 22, 3, 0, TAU); ctx.fill(); } }
        person(ctx, x, y + 30, 46, c, { arms: 0.3 }); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(-36 + k * 18, -120, 9, 4, 0, 0, TAU); ctx.fill(); ctx.fillRect(-42 + k * 18, -130, 12, 10); } ctx.globalAlpha = 1;
      person(ctx, pull * 0.3, 96, 86, '#fff3dc', { arms: 0.9 }); if (cf) d.text('pulled two ways', 0, 124, 10, '#ff9f8a', 700);
      star(ctx, 250, -110, I.has('act') ? 7 : 4, I.has('act') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Stoic control — an archer again, but the lesson is different: the draw, the aim and the release are mine; the
     wind after the arrow leaves is not. Sort the worry into those two baskets. */
  tk('stoic-control', {
    hint: 'The aim and the release are mine. The wind is not. Sort it into two baskets', sky: [[0, '#14182a'], [0.84, '#242a44'], [0.84, '#2a2c26'], [1, '#181a16']],
    spots: [{ id: 'worry', x: 0, y: -140, below: false }, { id: 'items', x: 0, y: -40, ly: -10 }, { id: 'grid', x: 0, y: 60, ly: 96 }, { id: 'focus', x: -190, y: 80, ly: 150 }, { id: 'accept', x: 190, y: 80, ly: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('items', 8), g = I.has('grid');
      st.glow(0, -120, 80, '#8a93a8', 0.3); ctx.fillStyle = '#4a5068'; [[-40, -124, 44], [10, -134, 54], [56, -122, 40]].forEach(function (c) { ctx.beginPath(); ctx.ellipse(c[0], c[1], c[2], 20, 0, 0, TAU); ctx.fill(); });
      [[-190, '#9bffb4', 'up to me', A.focus], [190, '#8fa8ff', 'not up to me', A.accept]].forEach(function (b) { st.glow(b[0], 80, 70, b[1], 0.15 + b[3] * 0.3); ctx.fillStyle = K.rgba(b[1], 0.25); ctx.beginPath(); ctx.moveTo(b[0] - 60, 50); ctx.lineTo(b[0] + 60, 50); ctx.lineTo(b[0] + 44, 116); ctx.lineTo(b[0] - 44, 116); ctx.fill(); ctx.strokeStyle = b[1]; ctx.lineWidth = 2; ctx.stroke(); d.text(b[2], b[0], 130, 11, b[1], 700); });
      for (k = 0; k < Math.max(n, 3); k++) { var real = k < n, side = k % 2 ? 1 : -1, sx = -70 + k * 20, sy = -50, tx = side * 190 - 30 + (Math.floor(k / 2) % 3) * 30, ty = 70 + Math.floor(k / 6) * 16, u = g ? (K.reduce ? 1 : K.clamp((t * 0.5 - k * 0.15) % 3, 0, 1)) : 0; ctx.globalAlpha = real ? 1 : 0.3; ctx.fillStyle = g ? (side < 0 ? '#9bffb4' : '#8fa8ff') : '#e9e4d8'; ctx.beginPath(); ctx.arc(lerp(sx, tx, u), lerp(sy, ty, u) - Math.sin(u * Math.PI) * 30, 8, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      person(ctx, 0, 110, 60, '#fff3dc', { arms: 0.5 });
      for (k = 0; k < 6; k++) { var wx = 110 + ((t * 60 + k * 50) % 190); ctx.strokeStyle = 'rgba(143,168,255,.5)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(wx, -30 + k * 12); ctx.lineTo(wx + 22, -30 + k * 12); ctx.stroke(); }
    }
  });

  /* Existential choice — a room with doors, and over some of them someone has hung signs: "no choice", "they made
     me", "too late". The signs come down; the doors were never locked. Walking through one is becoming someone. */
  tk('existential-choice', {
    hint: 'Take down the “no choice” signs. The doors were never locked', sky: [[0, '#101018'], [0.84, '#1e1e2c'], [0.84, '#24222a'], [1, '#141318']],
    spots: [{ id: 'decision', x: 0, y: -150, below: false }, { id: 'excuses', x: -200, y: -70, below: false }, { id: 'options', x: 0, y: 10, ly: 110 }, { id: 'self', x: 200, y: 10, ly: 110 }, { id: 'commit', x: 0, y: 140, ly: 160 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('options', 4, 2), ex = (I.v('excuses') || []).length, cm = I.has('commit'), sf = I.has('self') ? 1 : A.self;
      for (k = 0; k < n; k++) { var x = -150 + k * (300 / (n - 1 || 1)), open = cm && k === n - 1, real = k < Math.max(2, I.n('options', 4)); ctx.globalAlpha = real ? 1 : 0.3; ctx.fillStyle = '#2a2a3c'; ctx.fillRect(x - 30, -70, 60, 150); if (open) { var g = ctx.createLinearGradient(x - 30, 0, x + 30, 0); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#ffd166'); ctx.fillStyle = g; ctx.fillRect(x - 26, -66, 52, 146); st.glow(x, 10, 110, '#ffd166', 0.35); ctx.globalAlpha = sf; person(ctx, x, 80, 70, '#3a2a0a', { arms: 0.6 }); ctx.globalAlpha = 1; } else { ctx.fillStyle = '#4a4a66'; ctx.fillRect(x - 26, -66, 52, 146); ctx.fillStyle = '#c9a23a'; ctx.beginPath(); ctx.arc(x + 16, 10, 3.5, 0, TAU); ctx.fill(); }
        if (k < 2 && ex > k) { ctx.save(); ctx.translate(x, -30); ctx.rotate(-0.08 + k * 0.16); ctx.fillStyle = '#8a3a3a'; st.rr(-32, -10, 64, 20, 3); ctx.fill(); d.text(['no choice', 'they made me'][k], 0, 0, 8.5, '#ffd9d9', 700); ctx.restore(); } } ctx.globalAlpha = 1;
      for (k = 0; k < 4; k++) { ctx.fillStyle = k < ex ? '#8a3a3a' : 'rgba(255,255,255,.15)'; st.rr(-236 + k * 18, -66, 14, 9, 2); ctx.fill(); }
      var px = cm ? lerp(0, 150, K.reduce ? 0.7 : (Math.sin(t * 0.7) * 0.5 + 0.5)) : 0; person(ctx, px, 110, 64, '#fff3dc', { arms: 0.3, stride: cm ? Math.sin(t * 6) : 0 });
    }
  });

  /* Opportunity cost — every choice casts a shadow shaped like the best thing you did not choose. The price tag is
     what you pay; the shadow is what it costs. */
  tk('opportunity-cost', {
    hint: 'The price tag is what you pay. The shadow is what it costs', sky: [[0, '#151a28'], [0.8, '#252e46'], [0.8, '#33302a'], [1, '#1c1a16']],
    spots: [{ id: 'choice', x: -60, y: 10, ly: -110 }, { id: 'alternatives', x: 210, y: -70, below: false }, { id: 'grid', x: 210, y: 10, ly: 44 }, { id: 'next-best', x: 80, y: 96, ly: 140 }, { id: 'verdict', x: -250, y: 120 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, na = I.n('alternatives', 4, 2), nb = I.has('next-best') ? 1 : A['next-best'], vi = I.idx('verdict');
      st.glow(-200, -120, 90, '#fff3b0', 0.5); ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(-200, -120, 18, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,' + (0.3 + nb * 0.4) + ')'; ctx.beginPath(); ctx.moveTo(-90, 80); ctx.lineTo(-30, 80); ctx.lineTo(130, 110); ctx.lineTo(40, 110); ctx.fill(); ctx.save(); ctx.translate(80, 96); ctx.scale(1.6, 0.35); ctx.globalAlpha = 0.3 + nb * 0.6; ctx.fillStyle = '#0a0a12'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill(); ctx.fillRect(-4, -46, 8, 30); ctx.restore(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#e8566c'; st.rr(-96, -40, 72, 120, 6); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.fillRect(-64, -40, 8, 120); ctx.fillRect(-96, 14, 72, 8); ctx.fillStyle = '#f3efe4'; ctx.save(); ctx.translate(-20, -44); ctx.rotate(0.3 + (K.reduce ? 0 : Math.sin(t * 2) * 0.08)); st.rr(0, 0, 34, 20, 3); ctx.fill(); d.text('$', 17, 10, 12, '#2a2a3a', 800); ctx.restore();
      for (k = 0; k < na; k++) { var on = k < Math.max(2, I.n('alternatives', 4)), y = -90 + k * 36, best = k === 0; ctx.globalAlpha = on ? 1 : 0.3; ctx.fillStyle = best ? '#8fd0ff' : '#5a6a8a'; if (best) { ctx.beginPath(); ctx.arc(190, y, 13, 0, TAU); ctx.fill(); if (nb > 0.3) d.arrow(176, y + 6, 100, 84, 'rgba(143,208,255,.7)', 1.6, [3, 4]); } else st.rr(178, y - 11, 24, 22, 4), ctx.fill(); if (I.has('grid')) { ctx.fillStyle = '#ffd166'; ctx.fillRect(212, y - 4, 40 - k * 9, 8); } } ctx.globalAlpha = 1;
      ctx.fillStyle = vi < 0 ? 'rgba(255,255,255,.2)' : ['#9bffb4', '#ffd166', '#ff7a6a'][vi]; st.rr(-274, 94, 48, 22, 5); ctx.fill();
    }
  });

  /* Marginal thinking — do not ask whether the whole stack was worth it; ask about the next one. Each further slice
     gives a little less and costs a little more; stop where the two cross. */
  tk('marginal-analysis', {
    hint: 'Not the whole stack — the next one. Stop where the two lines cross', sky: [[0, '#131a26'], [1, '#1e2a3c']],
    spots: [{ id: 'activity', x: -250, y: -120, below: false }, { id: 'units', x: -60, y: 110, ly: 150 }, { id: 'grid', x: -60, y: -20, ly: -130 }, { id: 'pattern', x: 250, y: -80, below: false }, { id: 'stop', x: 40, y: 20, lx: 150, ly: 60, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('units', 7, 5), sp = I.has('stop') || A.stop > 0.3, cur = K.reduce ? 3 : Math.floor(t * 0.8) % n;
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-230, -110); ctx.lineTo(-230, 100); ctx.lineTo(140, 100); ctx.stroke();
      for (k = 0; k < n; k++) { var x = -200 + k * (310 / n), w = 310 / n - 8, b = 150 * Math.pow(0.72, k), c = 22 + k * 20, past = b < c; ctx.globalAlpha = k < Math.max(5, I.n('units', 7)) ? 1 : 0.3; ctx.fillStyle = K.rgba('#9bffb4', past ? 0.35 : 0.9); st.rr(x, 100 - b, w / 2 - 1, b, 3); ctx.fill(); ctx.fillStyle = K.rgba('#ff9f8a', past ? 0.9 : 0.6); st.rr(x + w / 2 + 1, 100 - c, w / 2 - 1, c, 3); ctx.fill(); if (k === cur) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.strokeRect(x - 3, -110, w + 6, 212); } }
      ctx.globalAlpha = 1; var sx = -200 + 3 * (310 / n) - 4; if (sp) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(sx, -110); ctx.lineTo(sx, 100); ctx.stroke(); ctx.setLineDash([]); d.text('stop', sx, -122, 11, '#ffd166', 800); e.by.stop.x = sx; }
      d.text('extra benefit', -130, -96, 10, '#9bffb4', 700, 'left'); d.text('extra cost', -130, -80, 10, '#ff9f8a', 700, 'left');
      var pi = I.idx('pattern'); ctx.strokeStyle = pi < 0 ? 'rgba(255,255,255,.3)' : '#8fd0ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(226, -70); ctx.quadraticCurveTo(250, -110, 274, pi === 1 ? -110 : -74); ctx.stroke();
    }
  });

  /* Cost–benefit — a ledger with two columns and a line under it. The trick is in what was left off the page: other
     people, later years, things with no price. */
  tk('cost-benefit', {
    hint: 'Two columns and a total. What was left off the page?', sky: [[0, '#e9e1cc'], [1, '#d6c9a6']], light: true,
    spots: [{ id: 'option', x: 0, y: -150, below: false }, { id: 'items', x: -90, y: -20, lx: -210, ly: -20, al: 'right' }, { id: 'grid', x: 90, y: -20, lx: 210, ly: -20, al: 'left' }, { id: 'checks', x: -250, y: 110 }, { id: 'verdict', x: 0, y: 110, ly: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('items', 8), ck = (I.v('checks') || []).length, vi = I.idx('verdict'), g = I.has('grid'), ink = '#3a2f22';
      ctx.fillStyle = '#fbf6e8'; st.rr(-170, -116, 340, 206, 6); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -116); ctx.lineTo(0, 60); ctx.moveTo(-170, -86); ctx.lineTo(170, -86); ctx.moveTo(-170, 60); ctx.lineTo(170, 60); ctx.stroke();
      ctx.font = 'italic 700 12px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#a03a3a'; ctx.fillText('costs', -85, -98); ctx.fillStyle = '#2f7a4a'; ctx.fillText('benefits', 85, -98);
      var cs = 0, bs = 0; for (k = 0; k < Math.max(n, 2); k++) { var cost = k % 2 === 0, row = Math.floor(k / 2), w = g ? 40 + (k * 37 % 70) : 50, x = cost ? -160 : 10, y = -72 + row * 30, real = k < n; ctx.globalAlpha = real ? 1 : 0.25; ctx.fillStyle = cost ? '#d98a8a' : '#8ac9a0'; st.rr(x, y, w * e.intro, 18, 3); ctx.fill(); if (real) { if (cost) cs += w; else bs += w; } } ctx.globalAlpha = 1;
      ctx.fillStyle = '#a03a3a'; ctx.fillRect(-160, 68, Math.min(150, cs * 0.5), 12); ctx.fillStyle = '#2f7a4a'; ctx.fillRect(10, 68, Math.min(150, bs * 0.5), 12);
      for (k = 0; k < 5; k++) { var on = k < ck; ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.strokeRect(-280 + (k % 3) * 22, 84 + Math.floor(k / 3) * 22, 14, 14); if (on) { ctx.strokeStyle = '#2f7a4a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-277 + (k % 3) * 22, 91 + Math.floor(k / 3) * 22); ctx.lineTo(-273 + (k % 3) * 22, 96 + Math.floor(k / 3) * 22); ctx.lineTo(-266 + (k % 3) * 22, 86 + Math.floor(k / 3) * 22); ctx.stroke(); } }
      if (ck < 3) { ctx.save(); ctx.translate(196, 20); ctx.rotate(0.2 + (K.reduce ? 0 : Math.sin(t * 1.5) * 0.05)); ctx.fillStyle = 'rgba(251,246,232,.7)'; st.rr(-30, -40, 60, 80, 3); ctx.fill(); ctx.setLineDash([3, 3]); ctx.strokeStyle = ink; ctx.stroke(); ctx.setLineDash([]); d.text('others', 0, -16, 9, ink, 600); d.text('later', 0, 2, 9, ink, 600); d.text('unpriced', 0, 20, 9, ink, 600); ctx.restore(); }
      ctx.save(); ctx.translate(0, 112); ctx.rotate(-0.12); ctx.strokeStyle = vi < 0 ? 'rgba(58,47,34,.3)' : ['#2f7a4a', '#b58a1a', '#a03a3a'][vi]; ctx.lineWidth = 2.4; st.rr(-36, -15, 72, 30, 5); ctx.stroke(); ctx.restore();
    }
  });

  /* Needs check — a house of five floors. A crack low down is felt on every floor above it; mend from the bottom. */
  tk('needs-hierarchy', {
    hint: 'Five floors. A crack low down is felt all the way up', sky: [[0, '#151c2e'], [0.86, '#26304c'], [0.86, '#2c3028'], [1, '#1a1e18']],
    spots: [{ id: 'situation', x: -240, y: 80, ly: 132 }, { id: 'unmet', x: 0, y: 0, lx: 150, ly: 0, al: 'left' }, { id: 'signs', x: -240, y: -80, below: false }, { id: 'priority', x: 0, y: 96, lx: 150, ly: 96, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, U = (st.by.unmet.options || []).map(function (o) { return I.on('unmet', o[0]); }), low = U.indexOf(true), ns = I.n('signs', 5), pr = I.has('priority'), names = ['body', 'safety', 'belonging', 'esteem', 'growth'];
      for (k = 0; k < 5; k++) { var y = 104 - (k + 1) * 44, w = 200 - k * 24, bad = U[k], shaken = low >= 0 && k > low && !pr, off = shaken && !K.reduce ? Math.sin(t * 5 + k) * 1.5 : 0; ctx.fillStyle = bad ? (pr && k === low ? '#5fb88a' : '#8a4a4a') : K.mix('#4a5a8a', '#8fa8ff', k / 5 * 0.6); st.rr(-w / 2 + off, y, w, 40, 4); ctx.fill(); ctx.fillStyle = shaken ? 'rgba(255,220,150,.4)' : '#ffd98a'; [-1, 1].forEach(function (sd) { ctx.fillRect(sd * (w / 2 - 22) - 7 + off, y + 12, 14, 18); }); d.text(names[k], off, y + 20, 11, '#fff', 700);
        if (bad && !(pr && k === low)) { ctx.strokeStyle = '#1a1010'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 2 + 40, y + 2); ctx.lineTo(-w / 2 + 52, y + 16); ctx.lineTo(-w / 2 + 44, y + 26); ctx.lineTo(-w / 2 + 56, y + 38); ctx.stroke(); } }
      ctx.fillStyle = '#8a4a3a'; ctx.beginPath(); ctx.moveTo(-64, -116); ctx.lineTo(0, -150); ctx.lineTo(64, -116); ctx.fill();
      person(ctx, -240, 104, 60, '#fff3dc', { arms: 0.3 }); for (k = 0; k < Math.max(ns, 1); k++) { ctx.globalAlpha = k < ns ? 1 : 0.3; ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(-270 + k * 16, -66); ctx.lineTo(-262 + k * 16, -82); ctx.lineTo(-254 + k * 16, -66); ctx.fill(); } ctx.globalAlpha = 1;
    }
  });

  /* Regret minimization — walk forward to the bench where your old self sits, and look back down the road at the two
     forks: the thing done that went wrong, and the thing never tried. */
  tk('regret-minimization', {
    hint: 'Sit where your old self sits and look back. Which would you mind more?', sky: [[0, '#2a1f3a'], [0.5, '#8a5a6a'], [0.72, '#e8a070'], [0.72, '#4a3f3a'], [1, '#221c1a']],
    spots: [{ id: 'decision', x: -230, y: 60, ly: 132 }, { id: 'options', x: -110, y: 0, ly: -60 }, { id: 'regrets', x: 40, y: -30, ly: -150 }, { id: 'checks', x: 0, y: 130, ly: 156 }, { id: 'weigh', x: 220, y: 40, ly: 132 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, wi = I.idx('weigh'), rg = I.has('regrets') ? 1 : A.regrets, ck = (I.v('checks') || []).length;
      st.glow(260, 60, 160, '#ffcf8a', 0.4); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(233,228,216,.5)'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-250, 100); ctx.lineTo(-130, 80); ctx.stroke(); [[-1, '#8fd0ff'], [1, '#ffb38a']].forEach(function (s) { ctx.strokeStyle = K.rgba(s[1], 0.6); ctx.beginPath(); ctx.moveTo(-130, 80); ctx.quadraticCurveTo(0, 80 + s[0] * 70, 180, 90 + s[0] * 14); ctx.stroke(); });
      person(ctx, -230, 100, 56, '#fff3dc', { arms: 0.3 });
      ctx.fillStyle = '#5a3a26'; ctx.fillRect(180, 76, 90, 7); ctx.fillRect(186, 83, 6, 20); ctx.fillRect(258, 83, 6, 20); ctx.fillRect(180, 52, 90, 6); person(ctx, 224, 96, 60, '#d9d2c4', { arms: 0.15 }); ctx.strokeStyle = '#d9d2c4'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(244, 60); ctx.lineTo(250, 100); ctx.stroke();
      [[-40, -60, '#8fd0ff', 'tried — went wrong', wi === 0], [100, -90, '#ffb38a', 'never tried', wi === 1]].forEach(function (b) { ctx.globalAlpha = 0.35 + rg * 0.65; ctx.fillStyle = '#16121e'; ctx.beginPath(); ctx.ellipse(b[0], b[1], 66, 30, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = b[2]; ctx.lineWidth = b[4] ? 3.4 : 1.6; ctx.stroke(); d.text(b[3], b[0], b[1], 10.5, b[2], 700); ctx.strokeStyle = K.rgba(b[2], 0.5); ctx.setLineDash([2, 5]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(214, 40); ctx.lineTo(b[0] + 40, b[1] + 22); ctx.stroke(); ctx.setLineDash([]); }); ctx.globalAlpha = 1;
      for (k = 0; k < 3; k++) { ctx.fillStyle = k < ck ? '#9bffb4' : 'rgba(255,255,255,.2)'; st.rr(-24 + k * 18, 110, 13, 13, 3); ctx.fill(); }
    }
  });

  /* Meaning — three lamps Frankl named: what I make or do, what and whom I love, and how I stand toward what cannot
     be changed. Light the ones that are burning; the gap is the dark between where I am and the nearest lamp. */
  tk('meaning-reflection', {
    hint: 'Which lamps are lit — the work, the love, the stance? How far is the nearest?', sky: [[0, '#0e0f1c'], [0.86, '#1c1e34'], [0.86, '#22222a'], [1, '#131318']],
    spots: [{ id: 'area', x: 0, y: 96, ly: 150 }, { id: 'sources', x: 0, y: -80, ly: -150 }, { id: 'why', x: -240, y: 40, ly: 96 }, { id: 'gap', x: 110, y: 60, ly: 96 }, { id: 'step', x: 60, y: 110, lx: 160, ly: 140, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, S = (st.by.sources.options || []).map(function (o) { return I.on('sources', o[0]); }), stp = I.has('step'), gap = I.has('gap') || A.gap > 0.3, L = [[-190, '#ffd166', 'making'], [-95, '#ff8fb0', 'loving'], [0, '#8fd0ff', 'standing'], [95, '#9bffb4', ''], [190, '#c4a6ff', '']];
      for (k = 0; k < 40; k++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.3 * Math.abs(Math.sin(t * 0.6 + k))) + ')'; ctx.fillRect(((k * 0.618) % 1) * 640 - 320, -200 + ((k * 0.754) % 1) * 200, 1.5, 1.5); }
      L.forEach(function (l, i) { var on = S[i], fl = K.reduce ? 0 : Math.sin(t * 8 + i) * 1.5; ctx.strokeStyle = '#5a5a70'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l[0], 104); ctx.lineTo(l[0], -60); ctx.stroke(); if (on) st.glow(l[0], -76, 80 + fl * 3, l[1], 0.5); ctx.fillStyle = '#2a2a3c'; st.rr(l[0] - 13, -96, 26, 36, 4); ctx.fill(); ctx.strokeStyle = on ? l[1] : '#5a5a70'; ctx.lineWidth = 1.6; ctx.stroke(); if (on) { ctx.fillStyle = l[1]; ctx.beginPath(); ctx.moveTo(l[0] - 6, -66); ctx.quadraticCurveTo(l[0] + fl, -92, l[0] + 6, -66); ctx.fill(); } if (l[2]) d.text(l[2], l[0], -108, 9.5, on ? l[1] : 'rgba(255,255,255,.4)', 600); });
      var near = S.indexOf(true), nx = near < 0 ? 190 : L[near][0], px = stp ? lerp(60, nx, K.reduce ? 0.5 : (Math.sin(t * 0.6) * 0.5 + 0.5) * 0.6) : 60; person(ctx, px, 104, 56, '#fff3dc', { arms: 0.3, stride: stp ? Math.sin(t * 6) * 0.6 : 0 });
      if (gap) { ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(px + 14, 80); ctx.lineTo(nx - 14, 80); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = I.has('why') ? '#f3efe4' : 'rgba(243,239,228,.3)'; st.rr(-262, 16, 44, 54, 3); ctx.fill();
    }
  });

  // ================================================================== SYSTEM
  /* Systems thinking — a snowball and a thermostat. The loop that feeds itself grows; the loop that corrects itself
     holds steady. Find which you are in before you push. */
  tk('systems-thinking', {
    hint: 'A snowball that feeds itself, a thermostat that corrects itself. Which loop is this?', sky: [[0, '#101a28'], [1, '#1a2a3e']],
    spots: [{ id: 'parts', x: 0, y: -130, below: false }, { id: 'links', x: 0, y: 20, ly: 130 }, { id: 'leverage', x: 0, y: 96, lx: 0, ly: 156 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, np = I.n('parts', 6), L = I.v('links') || [], neg = L.filter(function (l) { return l.sign === '-'; }).length, lev = I.has('leverage');
      function loop(cx, col, lab, grow) { var r = 78; ctx.strokeStyle = col; ctx.lineWidth = 4 + A.links * 2; ctx.beginPath(); ctx.arc(cx, 20, r, 0.3, TAU - 0.3); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); var ax = cx + Math.cos(0.3) * r, ay = 20 + Math.sin(0.3) * r; ctx.moveTo(ax - 10, ay - 4); ctx.lineTo(ax + 6, ay - 8); ctx.lineTo(ax + 2, ay + 8); ctx.fill();
        var a = (grow ? 1 : -1) * t * (grow ? 1.2 : 0.8), s = grow ? 6 + ((t * 3) % 14) : 9; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, 20 + Math.sin(a) * r, K.reduce ? 8 : s, 0, TAU); ctx.fill(); d.text(lab, cx, 20, 28, col, 800); }
      loop(-150, '#ff9f6b', 'R', true); loop(150, '#8fd0ff', 'B', false); d.text('reinforcing: more makes more', -150, 116, 10, '#ffb38a'); d.text('balancing: pulls back to a set point', 150, 116, 10, '#bfe3ff');
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(110, 50); ctx.lineTo(190, 50); ctx.stroke(); var nd = K.reduce ? 0 : Math.sin(t * 1.4) * Math.exp(-(t % 5) * 0.5) * 30; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(150 + nd, 50, 5, 0, TAU); ctx.fill();
      for (k = 0; k < Math.max(np, 2); k++) { ctx.globalAlpha = k < np ? 1 : 0.3; d.node(-80 + k * 32, -130, 11, K.PAL[k], 0); } ctx.globalAlpha = 1; d.text(L.length ? (neg % 2 ? 'your links: balancing' : 'your links: reinforcing') : '', 0, -100, 10.5, 'rgba(255,255,255,.7)');
      if (lev) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, 106); ctx.lineTo(34, 84); ctx.stroke(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(-8, 110); ctx.lineTo(4, 96); ctx.lineTo(16, 110); ctx.fill(); }
    }
  });

  /* Incentives — a sign on the wall says what is wanted; a dish of treats on the floor says what is paid for. Watch
     which way the feet go. */
  tk('incentives', {
    hint: 'The sign says one thing. The treats are somewhere else. Watch the feet', sky: [[0, '#171a28'], [0.82, '#272c44'], [0.82, '#302c26'], [1, '#1c1a16']],
    spots: [{ id: 'goal', x: -200, y: -70, below: false }, { id: 'actors', x: 0, y: 60, ly: 132 }, { id: 'grid', x: 200, y: 60, ly: 132 }, { id: 'gap', x: 0, y: -40, ly: -80 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('actors', 6, 3), gp = I.has('gap') || A.gap > 0.3;
      ctx.fillStyle = '#8a6a4a'; ctx.fillRect(-203, -40, 6, 150); ctx.fillStyle = '#f3efe4'; st.rr(-256, -90, 112, 50, 5); ctx.fill(); d.arrow(-240, -65, -164, -65, '#2f7a4a', 4); st.glow(-200, -65, 70, '#9bffb4', 0.15 + A.goal * 0.3);
      st.glow(200, 90, 60, '#ffd166', 0.4 + A.grid * 0.3); ctx.fillStyle = '#8a8f9c'; ctx.beginPath(); ctx.ellipse(200, 100, 44, 12, 0, 0, TAU); ctx.fill(); for (k = 0; k < 7; k++) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(176 + (k % 4) * 16, 92 - Math.floor(k / 4) * 9, 7, 0, TAU); ctx.fill(); }
      for (k = 0; k < n; k++) { var u = K.reduce ? 0.6 : (t * 0.12 + k * 0.17) % 1, x = lerp(-110, 160, u), on = k < Math.max(3, I.n('actors', 6)); ctx.globalAlpha = on ? 1 : 0.3; person(ctx, x, 104 - (k % 3) * 4, 40, K.PAL[k], { stride: Math.sin(t * 8 + k), lean: 0.15 }); } ctx.globalAlpha = 1;
      if (gp) { ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(-150, -50); ctx.quadraticCurveTo(0, -80, 180, 70); ctx.stroke(); ctx.setLineDash([]); d.text('the gap', 0, -56, 11, '#ffb38a', 800); }
    }
  });

  /* First principles — take the thing apart down to the pieces that are simply true, throw out the pieces that were
     only habit, and build again from what is left. */
  tk('first-principles', {
    hint: 'Take it apart. Keep what is simply true. Build again from that', sky: [[0, '#131826'], [1, '#1f2a40']],
    spots: [{ id: 'problem', x: -220, y: -10, ly: 96 }, { id: 'assumptions', x: -70, y: -110, below: false }, { id: 'sort', x: -40, y: 20, ly: 60 }, { id: 'basics', x: 40, y: 110, ly: 150 }, { id: 'rebuild', x: 220, y: -10, ly: 96 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, na = I.n('assumptions', 6, 3), nb = I.n('basics', 5), rb = I.has('rebuild') ? 1 : A.rebuild, srt = I.has('sort');
      ctx.fillStyle = '#6a7488'; st.rr(-268, -60, 96, 100, 6); ctx.fill(); ctx.fillStyle = '#8a93a8'; ctx.fillRect(-256, -48, 72, 30); gear(ctx, -220, 14, 14, 8, t * 0.6, '#b9c2d6');
      for (k = 0; k < na; k++) { var fact = k % 2 === 0, x = -120 + k * 34, y = -110 + (srt ? (fact ? 150 : 0) : 60) * 0 , yy = srt ? (fact ? 30 : -110) : -40 + (k % 2) * 30; ctx.globalAlpha = k < Math.max(3, I.n('assumptions', 6)) ? (srt && !fact ? 0.35 : 1) : 0.25; ctx.fillStyle = fact ? '#9bffb4' : '#c9a85a'; ctx.save(); ctx.translate(x, yy + (K.reduce ? 0 : Math.sin(t * 2 + k) * 3)); ctx.rotate(k * 0.4); st.rr(-12, -12, 24, 24, 4); ctx.fill(); ctx.restore(); } ctx.globalAlpha = 1;
      if (srt) { d.text('only habit', 60, -110, 10, '#e6c878'); d.text('simply true', 60, 30, 10, '#9bffb4'); }
      for (k = 0; k < Math.max(nb, 1); k++) { ctx.globalAlpha = k < nb ? 1 : 0.3; ctx.fillStyle = '#9bffb4'; st.rr(0 + k * 22, 96, 18, 18, 3); ctx.fill(); } ctx.globalAlpha = 1;
      ctx.globalAlpha = 0.25 + rb * 0.75; st.glow(220, -10, 80, '#9bffb4', 0.4 * rb); [[196, 20], [220, 20], [244, 20], [208, -4], [232, -4], [220, -28]].forEach(function (b, i) { ctx.fillStyle = i < 3 + nb ? '#9bffb4' : 'rgba(155,255,180,.3)'; st.rr(b[0] - 11, b[1] - 11, 22, 22, 3); ctx.fill(); }); ctx.globalAlpha = 1;
    }
  });

  /* Deliberation — a round table with no head. Reasons go to the middle, not at each other; and a chair that has
     turned a little since the start is the sign it is working. */
  tk('deliberation', {
    hint: 'A round table with no head. Reasons go to the middle — and someone has turned', sky: [[0, '#16161e'], [1, '#2a2832']],
    spots: [{ id: 'question', x: 0, y: 10, ly: 44 }, { id: 'voices', x: 0, y: -140, below: false }, { id: 'grid', x: -240, y: 110 }, { id: 'conditions', x: 240, y: 110 }, { id: 'outcome', x: 250, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('voices', 7, 4), cd = (I.v('conditions') || []).length, out = I.has('outcome');
      st.glow(0, 10, 200, '#ffcf8a', 0.16); ctx.fillStyle = '#8a6240'; ctx.beginPath(); ctx.ellipse(0, 14, 130, 60, 0, 0, TAU); ctx.fill(); st.glow(0, 10, 50, '#ffffff', 0.2 + A.question * 0.3); d.text('?', 0, 10, 30, '#fff3dc', 800);
      for (k = 0; k < n; k++) { var a = -Math.PI / 2 + k * TAU / n, x = Math.cos(a) * 180, y = 14 + Math.sin(a) * 100, c = K.PAL[k], on = k < Math.max(4, I.n('voices', 7)), turned = out && k === 1; ctx.globalAlpha = on ? 1 : 0.3; person(ctx, x, y + 24, 50, turned ? K.mix(c, K.PAL[0], 0.6) : c, { arms: 0.3, armR: 0.7 });
        var sp = K.reduce ? k === 0 : Math.floor(t * 0.6) % n === k; if (sp && on) { var u = K.reduce ? 0.6 : (t * 0.6) % 1; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lerp(x, 0, u), lerp(y - 20, 10, u), 6, 0, TAU); ctx.fill(); } } ctx.globalAlpha = 1;
      for (k = 0; k < 5; k++) { ctx.fillStyle = k < cd ? '#9bffb4' : 'rgba(255,255,255,.2)'; st.rr(206 + k * 15, 86, 11, 11, 3); ctx.fill(); } for (k = 0; k < 3; k++) { ctx.fillStyle = I.has('grid') ? '#8fd0ff' : 'rgba(255,255,255,.2)'; st.rr(-266, 78 + k * 12, 50 - k * 10, 8, 3); ctx.fill(); }
      star(ctx, 250, -110, out ? 7 : 4, out ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Governing a commons — a shared pasture. Left alone, each adds one more sheep and the grass goes. With a fence
     everyone can see, a count, and neighbours who watch, it stays green. */
  tk('commons-governance', {
    hint: 'One more sheep each, and the grass goes — unless the users keep the rules themselves', sky: [[0, '#8fc8ea'], [0.4, '#dcefe6'], [0.4, '#7fb86a'], [1, '#4a8a44']], light: true,
    spots: [{ id: 'resource', x: 0, y: 40, ly: 140 }, { id: 'users', x: -240, y: -40, below: false }, { id: 'grid', x: 240, y: -40, below: false }, { id: 'principles', x: 0, y: -90, ly: -150 }, { id: 'plan', x: 250, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nu = I.n('users', 5, 3), pr = (I.v('principles') || []).length, green = K.clamp(0.2 + pr * 0.14, 0, 1), sheep = Math.max(4, 16 - pr * 2);
      ctx.fillStyle = K.mix('#b0a060', '#5fb85a', green); ctx.beginPath(); ctx.ellipse(0, 50, 190, 80, 0, 0, TAU); ctx.fill();
      for (k = 0; k < 14 * (1 - green) + 1; k++) { ctx.fillStyle = 'rgba(120,90,50,.5)'; ctx.beginPath(); ctx.ellipse(-140 + (k * 67 % 280), 20 + (k * 41 % 70), 14, 6, 0, 0, TAU); ctx.fill(); }
      for (k = 0; k < sheep; k++) { var x = -150 + (k * 83 % 300) + (K.reduce ? 0 : Math.sin(t * 0.5 + k) * 6), y = 10 + (k * 47 % 80); ctx.fillStyle = '#f7f7f2'; ctx.beginPath(); ctx.ellipse(x, y, 11, 8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(x + 10, y - 2, 4, 0, TAU); ctx.fill(); }
      if (pr > 0) { ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 3; ctx.setLineDash(pr > 2 ? [] : [10, 8]); ctx.beginPath(); ctx.ellipse(0, 50, 196, 86, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      for (k = 0; k < nu; k++) { ctx.globalAlpha = k < Math.max(3, I.n('users', 5)) ? 1 : 0.3; person(ctx, -280 + k * 24, 20, 40, ['#3a4a6a', '#8a3a4a', '#2f7a4a', '#7d63d6', '#b5651d'][k], { arms: 0.3 }); } ctx.globalAlpha = 1;
      for (k = 0; k < 6; k++) { ctx.fillStyle = k < pr ? '#1f5a34' : 'rgba(27,32,54,.2)'; st.rr(-50 + k * 17, -100, 13, 13, 3); ctx.fill(); }
      ctx.fillStyle = I.has('grid') ? '#3a4a6a' : 'rgba(58,74,106,.3)'; for (k = 0; k < 3; k++) ctx.fillRect(222 + k * 14, -30 - (k + 1) * 9, 10, (k + 1) * 9);
    }
  });

  /* Principal and agent — you hire someone to do the job behind a wall. You see what comes out through one small
     window; what they do, and what they want, is on the other side. */
  tk('principal-agent', {
    hint: 'The work is behind a wall. How big is your window — and do you both want the same thing?', sky: [[0, '#151826'], [1, '#262a42']],
    spots: [{ id: 'roles', x: -220, y: 40, ly: 132 }, { id: 'gaps', x: 150, y: -100, below: false }, { id: 'info', x: 0, y: 0, ly: -130 }, { id: 'fixes', x: 0, y: 110, ly: 150 }, { id: 'plan', x: 250, y: 120 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, inf = (I.v('info') || []).length, fx = (I.v('fixes') || []).length, ng = I.n('gaps', 4), win = 14 + inf * 16;
      ctx.fillStyle = '#3a4058'; ctx.fillRect(-14, -160, 28, 340); ctx.fillStyle = '#0c0e18'; st.rr(-12, -win, 24, win * 2, 4); ctx.fill(); ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 2 + A.info * 2; ctx.stroke();
      person(ctx, -220, 104, 90, '#8fd0ff', { arms: 0.3 }); d.text('principal', -220, -6, 10.5, '#8fd0ff', 700); var gz = ctx.createLinearGradient(-190, 20, 0, 0); gz.addColorStop(0, 'rgba(143,208,255,.4)'); gz.addColorStop(1, 'rgba(143,208,255,0)'); ctx.fillStyle = gz; ctx.beginPath(); ctx.moveTo(-200, 24); ctx.lineTo(-12, -win); ctx.lineTo(-12, win); ctx.fill();
      var wk = K.reduce ? 0 : Math.sin(t * 4); person(ctx, 120, 104, 90, '#ffb38a', { arms: 0.5 + wk * 0.2 }); d.text('agent', 120, -6, 10.5, '#ffb38a', 700); ctx.fillStyle = '#5a4634'; ctx.fillRect(160, 70, 70, 8);
      ctx.fillStyle = '#12101e'; ctx.beginPath(); ctx.ellipse(170, -90, 54, 26, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffb38a'; ctx.lineWidth = 1.6; ctx.stroke(); for (k = 0; k < Math.max(ng, 1); k++) { ctx.globalAlpha = k < ng ? 1 : 0.3; ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(146 + k * 16, -90, 6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      for (k = 0; k < fx; k++) { ctx.strokeStyle = '#9bffb4'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-180, 60 + k * 8); ctx.quadraticCurveTo(0, 130 + k * 8, 90, 60 + k * 8); ctx.stroke(); }
      star(ctx, 250, 106, I.has('plan') ? 7 : 4, I.has('plan') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Externality — a deal between two, and a third who is not at the table and gets the smoke, or the scent of the
     neighbour's garden, for nothing. */
  tk('externality-analysis', {
    hint: 'A deal between two — and what drifts over the wall onto a third', sky: [[0, '#1a2434'], [0.8, '#2c3a50'], [0.8, '#34382c'], [1, '#1e2018']],
    spots: [{ id: 'activity', x: -150, y: 30, ly: 130 }, { id: 'effects', x: 40, y: -60, below: false }, { id: 'grid', x: 220, y: 40, ly: 130 }, { id: 'direction', x: 40, y: 20, ly: 50 }, { id: 'remedies', x: 250, y: -120, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, di = I.idx('direction'), good = di === 1, rm = (I.v('remedies') || []).length, ne = I.n('effects', 5, 2);
      person(ctx, -200, 104, 60, '#8fd0ff', { arms: 0.2, armR: 0.6 }); person(ctx, -110, 104, 60, '#ffd166', { arms: 0.6, armR: 0.2 }); ctx.fillStyle = '#9bffb4'; ctx.beginPath(); ctx.arc(-155, 70, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#5a5a66'; ctx.fillRect(-170, -10, 30, 70);
      ctx.fillStyle = '#5a4a3a'; ctx.fillRect(90, 20, 10, 90);
      for (k = 0; k < ne + 3; k++) { var u = K.reduce ? k / (ne + 3) : (t * 0.14 + k / (ne + 3)) % 1, x = -155 + u * 380 * (rm > 1 ? 0.55 : 1), y = -10 - Math.sin(u * Math.PI) * 60 + (k % 2) * 10; ctx.fillStyle = good ? 'rgba(255,170,200,' + (1 - u) * 0.8 + ')' : 'rgba(130,130,140,' + (1 - u) * 0.7 + ')'; ctx.beginPath(); ctx.arc(x, y, good ? 6 : 10 + u * 12, 0, TAU); ctx.fill(); }
      person(ctx, 220, 104, 60, good ? '#9bffb4' : '#ff9f9f', { arms: good ? 0.8 : 0.3, lean: good ? 0 : 0.15 }); d.text('not at the table', 220, 20, 10, 'rgba(255,255,255,.6)');
      for (k = 0; k < 5; k++) { ctx.fillStyle = k < rm ? '#9bffb4' : 'rgba(255,255,255,.2)'; st.rr(216 + k * 15, -108, 11, 11, 3); ctx.fill(); }
      d.text(di < 0 ? 'cost or gift?' : good ? 'a gift' : 'a cost', 40, 34, 11, good ? '#ffb3c7' : '#b9c2d6', 700);
    }
  });

  /* Free rider — a boat with six oars. It moves if enough people row; and from any one bench it always looks as if
     the others will do. */
  tk('free-rider', {
    hint: 'Six oars. From any one bench it looks as if the others will do', sky: [[0, '#16243a'], [0.5, '#2c4460'], [0.5, '#143a54'], [1, '#0a2034']],
    spots: [{ id: 'good', x: 220, y: -20, ly: -70 }, { id: 'exclude', x: -250, y: -110, below: false }, { id: 'reasons', x: -60, y: 20, ly: 110 }, { id: 'fixes', x: 60, y: 20, lx: 60, ly: -90 }, { id: 'plan', x: 250, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, rs = (I.v('reasons') || []).length, fx = (I.v('fixes') || []).length, row = K.clamp(2 + fx - Math.max(0, rs - fx), 0, 6), sp = row / 6, bx = K.reduce ? -30 : -200 + ((t * 30 * sp) % 260);
      st.glow(250, -20, 70, '#ffd166', 0.4); ctx.fillStyle = '#3a5a44'; ctx.beginPath(); ctx.moveTo(210, 10); ctx.quadraticCurveTo(260, -40, 320, 10); ctx.fill(); ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(250, -10); ctx.lineTo(250, -44); ctx.stroke(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(250, -44); ctx.lineTo(272, -37); ctx.lineTo(250, -30); ctx.fill();
      for (k = 0; k < 8; k++) { var wx = ((k * 83 - t * 20 * sp) % 660 + 660) % 660 - 330; ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(wx, 40 + (k % 3) * 26); ctx.quadraticCurveTo(wx + 12, 36 + (k % 3) * 26, wx + 24, 40 + (k % 3) * 26); ctx.stroke(); }
      ctx.fillStyle = '#8a5a3a'; ctx.beginPath(); ctx.moveTo(bx - 110, 10); ctx.lineTo(bx + 120, 10); ctx.quadraticCurveTo(bx + 90, 44, bx + 60, 44); ctx.lineTo(bx - 80, 44); ctx.quadraticCurveTo(bx - 104, 36, bx - 110, 10); ctx.fill();
      for (k = 0; k < 6; k++) { var x = bx - 80 + k * 32, on = k < row, sw = on && !K.reduce ? Math.sin(t * 4) : 0; person(ctx, x, 12, 30, on ? '#9bffb4' : '#b9c2d6', { arms: on ? 0.5 : 0.1, lean: on ? sw * 0.2 : -0.25 }); ctx.strokeStyle = on ? '#e9e4d8' : 'rgba(233,228,216,.3)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x - 8 + sw * 14, 60); ctx.stroke(); }
      var ei = I.idx('exclude'); d.text(ei < 0 ? 'can non-rowers be left ashore?' : ei === 0 ? 'yes' : 'no', -220, -86, 10, 'rgba(255,255,255,.7)');
      star(ctx, 250, 116, I.has('plan') ? 7 : 4, I.has('plan') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Social capital — my circle, and the bridges out of it. Close ties are thick and near; the useful news comes
     across the thin bridges to circles I am not in. */
  tk('social-capital-map', {
    hint: 'Thick ties close by, thin bridges to other circles. Which bridge is missing?', sky: [[0, '#131828'], [1, '#202a44']],
    spots: [{ id: 'goal', x: 250, y: -120, below: false }, { id: 'ties', x: -90, y: 10, ly: 110 }, { id: 'grid', x: -250, y: 120 }, { id: 'gaps', x: 150, y: 80, ly: 130 }, { id: 'action', x: 60, y: -40, ly: -80 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('ties', 8, 4), gp = (I.v('gaps') || []).length, act = I.has('action') ? 1 : A.action;
      ctx.fillStyle = 'rgba(255,209,102,.1)'; ctx.beginPath(); ctx.arc(-90, 10, 96, 0, TAU); ctx.fill(); [[170, -70, '#8fd0ff'], [190, 70, '#c4a6ff']].forEach(function (c) { ctx.fillStyle = K.rgba(c[2], 0.1); ctx.beginPath(); ctx.arc(c[0], c[1], 56, 0, TAU); ctx.fill(); for (k = 0; k < 4; k++) d.node(c[0] + Math.cos(k * 1.6) * 30, c[1] + Math.sin(k * 1.6) * 30, 7, c[2], 0); });
      for (k = 0; k < n; k++) { var a = k * TAU / n, x = -90 + Math.cos(a) * 66, y = 10 + Math.sin(a) * 66; ctx.globalAlpha = k < Math.max(4, I.n('ties', 8)) ? 1 : 0.3; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-90, 10); ctx.lineTo(x, y); ctx.stroke(); d.node(x, y, 9, '#ffd166', 0); } ctx.globalAlpha = 1;
      d.node(-90, 10, 15, '#ffffff', A.ties, '#fff'); 
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-30, -14); ctx.quadraticCurveTo(60, -70, 140, -66); ctx.stroke(); if (!K.reduce) { var u = (t * 0.3) % 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lerp(140, -30, u), lerp(-66, -14, u) - Math.sin(u * Math.PI) * 26, 3, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = act > 0.3 ? '#9bffb4' : '#c4a6ff'; ctx.lineWidth = act > 0.3 ? 2.4 : 1.4; ctx.setLineDash(act > 0.3 ? [] : [4, 6]); ctx.beginPath(); ctx.moveTo(-30, 34); ctx.quadraticCurveTo(70, 90, 150, 76); ctx.stroke(); ctx.setLineDash([]); if (gp && act < 0.3) d.text('missing', 60, 78, 10, '#c4a6ff', 700);
      star(ctx, 250, -120, 5, '#ffd166', 0.3); for (k = 0; k < 3; k++) { ctx.fillStyle = I.has('grid') ? '#ffd166' : 'rgba(255,255,255,.2)'; st.rr(-276, 92 + k * 12, 48 - k * 10, 8, 3); ctx.fill(); }
    }
  });

  /* Institutions — the rules of the game: the lines painted on the pitch, the referee who may or may not blow, and
     the worn path across the corner where everyone actually walks. */
  tk('institutional-analysis', {
    hint: 'The painted lines, the referee — and the worn path where people really walk', sky: [[0, '#122030'], [1, '#1c3040']],
    spots: [{ id: 'setting', x: 0, y: -150, below: false }, { id: 'rules', x: -100, y: -20, ly: -70 }, { id: 'grid', x: 240, y: -40, below: false }, { id: 'gap', x: 90, y: 70, ly: 132 }, { id: 'change', x: -250, y: 120 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nr = I.n('rules', 5, 2), gp = I.has('gap') ? 1 : A.gap, ch = I.has('change');
      ctx.fillStyle = '#2f7a4a'; st.rr(-200, -100, 400, 200, 8); ctx.fill(); ctx.strokeStyle = K.rgba('#ffffff', 0.7 + A.rules * 0.3); ctx.lineWidth = 2.4 + A.rules * 1.5; ctx.strokeRect(-186, -86, 372, 172); ctx.beginPath(); ctx.moveTo(0, -86); ctx.lineTo(0, 86); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.stroke(); ctx.strokeRect(-186, -40, 50, 80); ctx.strokeRect(136, -40, 50, 80);
      ctx.strokeStyle = K.rgba('#8a6a3a', 0.5 + gp * 0.5); ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(40, 96); ctx.quadraticCurveTo(110, 60, 196, 30); ctx.stroke();
      for (k = 0; k < 4; k++) { var u = K.reduce ? 0.3 + k * 0.15 : (t * 0.1 + k * 0.25) % 1; person(ctx, lerp(40, 196, u), lerp(96, 30, u) + Math.sin(u * Math.PI) * -10, 24, '#ffd166', { stride: Math.sin(t * 8 + k) }); }
      var whistle = I.has('grid'); person(ctx, 240, 10, 50, '#12182a', { arms: 0.2, armR: whistle ? 0.9 : 0.2 }); ctx.fillStyle = '#ffd166'; ctx.fillRect(232, -30, 16, 10); if (whistle && !K.reduce) for (k = 0; k < 2; k++) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - ((t * 2 + k * 0.5) % 1)) + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(262, -36, 6 + ((t * 2 + k * 0.5) % 1) * 16, -0.8, 0.8); ctx.stroke(); }
      for (k = 0; k < nr; k++) { ctx.fillStyle = k < I.n('rules', 5) ? '#f3efe4' : 'rgba(243,239,228,.3)'; st.rr(-150 + k * 20, -34, 15, 20, 2); ctx.fill(); }
      ctx.strokeStyle = ch ? '#9bffb4' : 'rgba(255,255,255,.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-250, 106, 13, 0.6, TAU - 0.3); ctx.stroke();
    }
  });

  /* Power mapping — a board with two rulers: how much each actor can move the outcome (up), and which way they lean
     (across). The ones high in the middle are the ones to talk to. */
  tk('power-mapping', {
    hint: 'Up: how much they can move it. Across: which way they lean', sky: [[0, '#141826'], [1, '#222a42']],
    spots: [{ id: 'issue', x: 0, y: -160, below: false }, { id: 'actors', x: -250, y: 0, lx: -250, ly: -30 }, { id: 'grid', x: 0, y: 0, ly: 150 }, { id: 'forms', x: 250, y: -110, below: false }, { id: 'strategy', x: 0, y: -90, lx: 100, ly: -124, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('actors', 8, 4), fm = (I.v('forms') || []).length, sg = I.has('strategy') || A.strategy > 0.3, P = [[-150, -80], [120, -60], [-20, -96], [-110, 60], [150, 70], [40, 30], [-170, 0], [170, -10]];
      ctx.fillStyle = '#0f1322'; st.rr(-200, -124, 400, 248, 10); ctx.fill(); var g = ctx.createLinearGradient(-200, 0, 200, 0); g.addColorStop(0, 'rgba(255,122,106,.18)'); g.addColorStop(0.5, 'rgba(255,255,255,.02)'); g.addColorStop(1, 'rgba(155,255,180,.18)'); ctx.fillStyle = g; st.rr(-200, -124, 400, 248, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -124); ctx.lineTo(0, 124); ctx.moveTo(-200, 0); ctx.lineTo(200, 0); ctx.stroke(); d.text('against', -170, 112, 10, '#ff9f8a'); d.text('for', 180, 112, 10, '#9bffb4'); d.text('more power ↑', -150, -112, 10);
      if (sg) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); st.rr(-70, -120, 140, 80, 10); ctx.stroke(); ctx.setLineDash([]); }
      for (k = 0; k < n; k++) { var p = P[k], on = k < Math.max(4, I.n('actors', 8)), r = 9 + (124 - (p[1] + 124)) / 248 * 14, bob = K.reduce ? 0 : Math.sin(t * 1.4 + k) * 2; ctx.globalAlpha = on ? 1 : 0.3; d.node(p[0], p[1] + bob, r * (I.has('grid') ? 1 : 0.7), p[0] < -40 ? '#ff9f8a' : p[0] > 40 ? '#9bffb4' : '#ffd166', 0, K.rgba(p[0] < -40 ? '#ff9f8a' : p[0] > 40 ? '#9bffb4' : '#ffd166', 0.35)); } ctx.globalAlpha = 1;
      ['$', '§', '☰', '◎', '♥'].forEach(function (s, i) { d.text(s, 222 + i * 14, -90, 13, i < fm ? '#ffd166' : 'rgba(255,255,255,.25)', 700); });
    }
  });

  /* Collective action — a boulder too heavy for one. Each who comes thinks: if I am the only one pushing I get
     nothing but a sore back. It moves the moment enough hands are on it. */
  tk('collective-action', {
    hint: 'Too heavy for one. It moves the moment enough hands are on it', sky: [[0, '#1a2233'], [0.8, '#2e3a50'], [0.8, '#3a3a2c'], [1, '#22221a']],
    spots: [{ id: 'goal', x: 250, y: -20, ly: -60 }, { id: 'size', x: -250, y: -110, below: false }, { id: 'obstacles', x: 20, y: 96, ly: 150 }, { id: 'levers', x: -120, y: 96, ly: 150 }, { id: 'plan', x: 250, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, ob = (I.v('obstacles') || []).length, lv = (I.v('levers') || []).length, si = I.idx('size'), crowd = si < 0 ? 5 : 3 + si * 3, push = K.clamp(1 + lv * 2 - ob, 0, crowd), moves = push >= 4, bx = moves ? (K.reduce ? 60 : -20 + ((t * 20) % 160)) : -20;
      ctx.fillStyle = '#4a4a38'; ctx.beginPath(); ctx.moveTo(-320, 110); ctx.lineTo(320, 70); ctx.lineTo(320, 176); ctx.lineTo(-320, 176); ctx.fill();
      star(ctx, 260, 40, 6, '#ffd166', 0.3); st.glow(260, 40, 40, '#ffd166', 0.4);
      var by = 100 - (bx + 320) / 640 * 40; ctx.fillStyle = '#8a8f9c'; ctx.beginPath(); ctx.arc(bx + 40, by - 40, 44, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.arc(bx + 50, by - 30, 30, 0, TAU); ctx.fill();
      for (k = 0; k < crowd; k++) { var on = k < push, x = on ? bx - 14 - k * 16 : -290 + k * 22, y = 100 - (x + 320) / 640 * 40; person(ctx, x, y, 40, on ? '#9bffb4' : '#b9c2d6', { lean: on ? 0.4 : 0, arms: on ? 0.55 : 0.15, stride: on && moves ? Math.sin(t * 8 + k) : 0 }); }
      for (k = 0; k < Math.max(ob, 1); k++) { ctx.globalAlpha = k < ob ? 1 : 0.3; ctx.fillStyle = '#6a5a4a'; ctx.beginPath(); ctx.moveTo(bx + 90 + k * 20, by - 6 - k); ctx.lineTo(bx + 100 + k * 20, by - 22 - k); ctx.lineTo(bx + 110 + k * 20, by - 6 - k); ctx.fill(); } ctx.globalAlpha = 1;
      d.text(push + ' of ' + crowd + ' pushing', -100, -40, 11, moves ? '#9bffb4' : 'rgba(255,255,255,.7)', 700);
      star(ctx, 250, 116, I.has('plan') ? 7 : 4, I.has('plan') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Logic model — a row of dominoes from what goes in to what is hoped for. It only works if each one actually tips
     the next; find the gap that is too wide. */
  tk('policy-logic-model', {
    hint: 'Each has to tip the next. Where is the gap too wide?', sky: [[0, '#141a28'], [0.84, '#232e46'], [0.84, '#2e2c26'], [1, '#1c1a16']],
    spots: [{ id: 'goal', x: 250, y: -20, ly: -70 }, { id: 'chain', x: -90, y: 30, ly: -110 }, { id: 'grid', x: -250, y: -110, below: false }, { id: 'risks', x: 86, y: 60, ly: 150 }, { id: 'test', x: -250, y: 120 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('chain', 6, 5), rk = (I.v('risks') || []).length, gapAt = rk ? 3 : -1, ph = K.reduce ? 2 : (t * 1.2) % (n + 3), names = ['inputs', 'activities', 'outputs', 'short-term', 'long-term', ''];
      for (k = 0; k < n; k++) { var x = -220 + k * (380 / (n - 1)) + (gapAt >= 0 && k >= gapAt ? 26 : 0), fall = gapAt >= 0 && k >= gapAt && !I.has('test') ? 0 : K.clamp(ph - k, 0, 1), on = k < Math.max(5, I.n('chain', 6)); ctx.save(); ctx.translate(x + 9, 104); ctx.rotate(fall * 1.15); ctx.globalAlpha = on ? 1 : 0.3; ctx.fillStyle = K.PAL[k]; st.rr(-18, -96, 18, 96, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(-9, -70, 3, 0, TAU); ctx.arc(-9, -30, 3, 0, TAU); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1; d.text(names[k], x, 124, 9.5, 'rgba(255,255,255,.6)'); }
      if (gapAt >= 0) { var gx = -220 + gapAt * (380 / (n - 1)); ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.strokeRect(gx - 40, 0, 50, 108); ctx.setLineDash([]); d.text('weak link', gx - 14, -12, 10, '#ffb38a', 700); }
      star(ctx, 256, 40, 7, '#ffd166', 0.3); st.glow(256, 40, 44, '#ffd166', 0.4);
      for (k = 0; k < 3; k++) { ctx.fillStyle = I.has('grid') ? '#8fd0ff' : 'rgba(255,255,255,.2)'; st.rr(-276, -100 + k * 12, 52 - k * 10, 8, 3); ctx.fill(); } ctx.strokeStyle = I.has('test') ? '#9bffb4' : 'rgba(255,255,255,.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-262, 104); ctx.lineTo(-254, 114); ctx.lineTo(-238, 92); ctx.stroke();
    }
  });

  /* Scenario planning — the road ahead goes into fog and comes out as several roads. Do not bet on one; pack for
     all of them. */
  tk('scenario-planning', {
    hint: 'The road forks in the fog. Pack for every branch, not for one', sky: [[0, '#1c2436'], [0.5, '#4a5a74'], [0.5, '#2e3a32'], [1, '#1a221c']],
    spots: [{ id: 'question', x: -240, y: 110, ly: 150 }, { id: 'drivers', x: -90, y: 40, ly: 0 }, { id: 'scenarios', x: 130, y: -30, ly: -150 }, { id: 'grid', x: 250, y: 110 }, { id: 'robust', x: -160, y: 90, lx: -60, ly: 130, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('scenarios', 4, 2), nd = I.n('drivers', 3), rb = I.has('robust');
      ctx.lineCap = 'round'; ctx.strokeStyle = '#6a7060'; ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(-320, 130); ctx.quadraticCurveTo(-180, 110, -90, 50); ctx.stroke();
      for (k = 0; k < n; k++) { var ey = -110 + k * (200 / (n - 1 || 1)), c = ['#ffd166', '#8fd0ff', '#ff9f8a', '#9bffb4'][k], on = k < Math.max(2, I.n('scenarios', 4)); ctx.globalAlpha = on ? 1 : 0.3; ctx.strokeStyle = K.rgba(c, 0.75); ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-90, 50); ctx.quadraticCurveTo(40, 40, 230, ey); ctx.stroke(); ctx.font = '22px ' + K.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(['☀', '☂', '⚡', '❄'][k], 256, ey); } ctx.globalAlpha = 1;
      for (k = 0; k < 6; k++) { ctx.fillStyle = 'rgba(220,228,240,' + (0.22 - A.scenarios * 0.12) + ')'; ctx.beginPath(); ctx.ellipse(-20 + Math.sin(t * 0.3 + k) * 30, -80 + k * 36, 110, 22, 0, 0, TAU); ctx.fill(); }
      for (k = 0; k < Math.max(nd, 1); k++) { ctx.globalAlpha = k < nd ? 1 : 0.3; ctx.fillStyle = '#e9e4d8'; ctx.save(); ctx.translate(-110 + k * 24, 20); ctx.rotate(K.reduce ? 0.4 : t + k); st.rr(-8, -8, 16, 16, 3); ctx.fill(); ctx.restore(); } ctx.globalAlpha = 1;
      person(ctx, -200, 116, 50, '#fff3dc', { arms: 0.3, stride: Math.sin(t * 5) * 0.5 }); ctx.fillStyle = rb ? '#9bffb4' : '#8a6a4a'; st.rr(-218, 76, 20, 26, 5); ctx.fill(); if (rb) ['☀', '☂', '⚡'].forEach(function (s, i) { ctx.font = '11px ' + K.FONT; ctx.fillStyle = '#fff'; ctx.fillText(s, -236 + i * 14, 60); });
      for (k = 0; k < 3; k++) { ctx.fillStyle = I.has('grid') ? '#8fd0ff' : 'rgba(255,255,255,.2)'; st.rr(226, 86 + k * 12, 50 - k * 10, 8, 3); ctx.fill(); }
    }
  });

  /* Stocks and flows — a bathtub. The level is the stock; it rises only if more comes in at the tap than goes out at
     the drain. To change the level, change a flow — and wait. */
  tk('stock-flow', {
    hint: 'The level changes only through the tap and the drain', sky: [[0, '#131c2a'], [0.86, '#22304a'], [0.86, '#2c2e30'], [1, '#1a1c1e']],
    spots: [{ id: 'stock', x: 0, y: 40, ly: 132 }, { id: 'parts', x: -170, y: -100, below: false }, { id: 'links', x: 190, y: 96, ly: 150 }, { id: 'trend', x: 250, y: -100, below: false }, { id: 'lever', x: -150, y: -50, lx: -250, ly: -40, al: 'left' }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, ti = I.idx('trend'), dir = ti < 0 ? 0 : ti === 0 ? 1 : ti === 1 ? -1 : 0, lev = I.has('lever'), lvl = 0.5 + (K.reduce ? dir * 0.15 : Math.sin(t * 0.4) * 0.05 + dir * 0.2 * ((t * 0.1) % 1));
      ctx.fillStyle = '#e9edf4'; ctx.beginPath(); ctx.moveTo(-170, -20); ctx.lineTo(170, -20); ctx.quadraticCurveTo(170, 100, 110, 100); ctx.lineTo(-110, 100); ctx.quadraticCurveTo(-170, 100, -170, -20); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.moveTo(-158, -12); ctx.lineTo(158, -12); ctx.quadraticCurveTo(158, 90, 106, 90); ctx.lineTo(-106, 90); ctx.quadraticCurveTo(-158, 90, -158, -12); ctx.clip(); ctx.fillStyle = '#16202e'; ctx.fillRect(-170, -20, 340, 130); var wy = 90 - lvl * 100; ctx.fillStyle = '#4fa8e0'; ctx.beginPath(); ctx.moveTo(-170, wy); for (k = -170; k <= 170; k += 20) ctx.lineTo(k, wy + Math.sin(k * 0.05 + t * 2) * 2.5); ctx.lineTo(170, 110); ctx.lineTo(-170, 110); ctx.fill(); ctx.restore();
      var inW = 5 + (dir > 0 ? 6 : 0) + (lev ? 2 : 0), outW = 5 + (dir < 0 ? 6 : 0); ctx.fillStyle = '#b9bcc4'; ctx.fillRect(-166, -80, 40, 10); ctx.fillRect(-136, -80, 10, 22); ctx.fillStyle = '#4fa8e0'; ctx.fillRect(-131 - inW / 2, -58, inW, wy + 58);
      ctx.fillStyle = '#4fa8e0'; ctx.fillRect(100 - outW / 2, 100, outW, 60); ctx.fillStyle = '#b9bcc4'; ctx.fillRect(90, 96, 20, 8);
      d.text('in', -100, -70, 11, '#bfe3ff', 700); d.text('out', 126, 130, 11, '#bfe3ff', 700);
      d.arrow(250, dir >= 0 ? -84 : -116, 250, dir >= 0 ? -116 : -84, ti < 0 ? 'rgba(255,255,255,.3)' : dir > 0 ? '#9bffb4' : dir < 0 ? '#ff9f8a' : '#ffd166', 3);
      var np = I.n('parts', 5); for (k = 0; k < Math.max(np, 1); k++) { ctx.globalAlpha = k < np ? 1 : 0.3; d.node(-210 + k * 22, -100, 8, '#8fd0ff', 0); } ctx.globalAlpha = 1;
      if (lev) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-150, -84); ctx.lineTo(-150 + Math.cos(t) * 14, -100 + Math.sin(t) * 4); ctx.stroke(); }
    }
  });

  /* Leverage points (as a tool) — a lever with several places to push. List the ideas; the ones that change the rules
     or the goal sit far from the fulcrum, the ones that change a number sit right beside it. */
  tk('leverage-points', {
    hint: 'Changing a number is a push beside the fulcrum. Changing the goal is a push at the far end', sky: [[0, '#1c1424'], [0.78, '#3a2430'], [0.78, '#241820'], [1, '#150e14']],
    spots: [{ id: 'problem', x: 230, y: 20, ly: -90 }, { id: 'ideas', x: -60, y: 60, ly: 20 }, { id: 'grid', x: -250, y: -110, below: false }, { id: 'best', x: -230, y: 96, ly: 150 }, { id: 'first', x: 250, y: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('ideas', 6, 3), bi = I.idx('best'), pick = bi < 0 ? -1 : Math.min(n - 1, Math.round(bi / 4 * (n - 1))), ang = pick < 0 ? 0.02 : 0.04 + (pick + 1) / n * 0.16, FX0 = 160, FY = 96, L = 400, ca = Math.cos(ang), sa = Math.sin(ang);
      ctx.fillStyle = '#b9a58a'; ctx.beginPath(); ctx.moveTo(FX0 - 24, 130); ctx.lineTo(FX0, FY + 6); ctx.lineTo(FX0 + 24, 130); ctx.fill();
      var wx = FX0 + ca * 70, wy = FY - sa * 70; ctx.fillStyle = '#7a3040'; st.rr(wx - 40, wy - 76, 80, 70, 8); ctx.fill(); ctx.strokeStyle = '#e8566c'; ctx.lineWidth = 2; ctx.stroke(); d.text('the problem', wx, wy - 42, 11, '#ffd9df', 700);
      ctx.strokeStyle = '#d9c4a3'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(FX0 - ca * L, FY + sa * L); ctx.lineTo(FX0 + ca * 90, FY - sa * 90); ctx.stroke();
      for (k = 0; k < n; k++) { var dd = (k + 1) / n * (L - 20), x = FX0 - ca * dd, y = FY + sa * dd, on = k < Math.max(3, I.n('ideas', 6)); ctx.globalAlpha = on ? 1 : 0.3; ctx.fillStyle = k === pick ? '#ffd166' : '#8a6a52'; ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill(); if (k === pick) { d.arrow(x, y - 60, x, y - 16, '#ffe0c0', 3); } } ctx.globalAlpha = 1;
      d.text('numbers', FX0 - 50, 146, 9.5, 'rgba(217,196,163,.7)'); d.text('rules · goals · mindset', -180, 150, 9.5, 'rgba(217,196,163,.7)');
      for (k = 0; k < 3; k++) { ctx.fillStyle = I.has('grid') ? '#8fd0ff' : 'rgba(255,255,255,.2)'; st.rr(-276, -100 + k * 12, 52 - k * 10, 8, 3); ctx.fill(); } star(ctx, 250, 116, I.has('first') ? 7 : 4, I.has('first') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
    }
  });

  /* Iceberg — the event is the tip. Under the waterline: the pattern it belongs to, the structure that makes the
     pattern, and at the bottom the way of seeing that keeps the structure there. */
  tk('iceberg-model', {
    hint: 'The event is the tip. Go down: pattern, structure, the way of seeing', sky: [[0, '#bfe3f5'], [0.3, '#e6f3f8'], [0.3, '#2f7fae'], [1, '#0b2a48']],
    spots: [{ id: 'event', x: 0, y: -110, lx: 110, ly: -110, al: 'left' }, { id: 'patterns', x: 0, y: -24, lx: 150, ly: -24, al: 'left' }, { id: 'structures', x: 0, y: 44, lx: 170, ly: 44, al: 'left' }, { id: 'models', x: 0, y: 116, lx: 170, ly: 116, al: 'left' }, { id: 'act', x: -230, y: 116, lx: -230, ly: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, bob = K.reduce ? 0 : Math.sin(t * 0.8) * 3, ids = ['patterns', 'structures', 'models'];
      ctx.save(); ctx.translate(0, bob);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-50, -62); ctx.lineTo(-20, -130); ctx.lineTo(8, -104); ctx.lineTo(26, -146); ctx.lineTo(56, -62); ctx.fill(); st.glow(0, -100, 70, '#ffffff', A.event * 0.5);
      var g = ctx.createLinearGradient(0, -62, 0, 160); g.addColorStop(0, 'rgba(210,235,250,.9)'); g.addColorStop(1, 'rgba(90,150,200,.55)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-50, -62); ctx.lineTo(56, -62); ctx.lineTo(120, 10); ctx.lineTo(140, 90); ctx.lineTo(70, 160); ctx.lineTo(-80, 160); ctx.lineTo(-150, 80); ctx.lineTo(-110, 0); ctx.fill();
      ids.forEach(function (id, i) { var y = -24 + i * 70, n = I.n(id, 4), a = A[id]; ctx.strokeStyle = 'rgba(255,255,255,' + (0.3 + a * 0.5) + ')'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(-150, y + 34); ctx.lineTo(140, y + 34); ctx.stroke(); ctx.setLineDash([]); for (k = 0; k < Math.max(n, 1); k++) { ctx.globalAlpha = k < n ? 1 : 0.3; ctx.fillStyle = ['#ffd166', '#ff9f6b', '#c4a6ff'][i]; if (i === 0) { ctx.beginPath(); ctx.arc(-40 + k * 24, y, 6, 0, TAU); ctx.fill(); if (k) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-58 + k * 24, y); ctx.lineTo(-46 + k * 24, y); ctx.stroke(); } } else if (i === 1) st.rr(-50 + k * 26, y - 9, 20, 18, 3), ctx.fill(); else { ctx.beginPath(); ctx.arc(-44 + k * 26, y - 3, 8, Math.PI, 0); ctx.fill(); ctx.fillRect(-52 + k * 26, y - 3, 16, 8); } } ctx.globalAlpha = 1; });
      ctx.restore();
      for (k = 0; k < 9; k++) { var wx = ((k * 83 + t * 16) % 660) - 330; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(wx, -62); ctx.quadraticCurveTo(wx + 14, -67, wx + 28, -62); ctx.stroke(); }
      var dy = I.has('act') ? 116 : -40; ctx.fillStyle = '#ffd166'; st.rr(-250, dy - 12 + bob, 40, 20, 8); ctx.fill(); ctx.fillStyle = '#12182a'; ctx.beginPath(); ctx.arc(-222, dy - 2 + bob, 5, 0, TAU); ctx.fill(); e.by.act.y = dy;
    }
  });

  /* Emergence — birds. No bird has the plan of the flock: each keeps near its neighbours, turns as they turn, and
     does not bump. The shape in the sky belongs to none of them. */
  tk('emergence', {
    hint: 'No bird has the plan. Three small rules each — and a shape nobody drew', sky: [[0, '#f3c98a'], [0.6, '#e89a6a'], [1, '#7a4a5a']], light: true,
    spots: [{ id: 'whole', x: 0, y: -30, ly: -150 }, { id: 'agents', x: 150, y: 40, ly: 80 }, { id: 'rules', x: -250, y: 60, ly: 132 }, { id: 'planned', x: 250, y: -110, below: false }, { id: 'test', x: 250, y: 120 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, nr = I.n('rules', 3), order = Math.min(1, 0.2 + nr * 0.3), pi = I.idx('planned'), tst = I.has('test');
      for (k = 0; k < 70; k++) { var u = k / 70, ph = t * 0.5 + u * TAU, fx = Math.sin(ph) * 150 * Math.cos(u * 3 + t * 0.2), fy = -30 + Math.cos(ph * 1.3) * 60 + Math.sin(u * 9) * 14, rx = Math.sin(k * 12.9) * 260, ry = -20 + Math.cos(k * 7.3) * 110, x = lerp(rx, fx, order), y = lerp(ry, fy, order); if (tst && k % 5 === 0) continue; var a = Math.atan2(Math.cos(ph * 1.3 + 0.1) - Math.cos(ph * 1.3), 0.3) * order + (1 - order) * k; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#2a1a2a'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -3.5); ctx.lineTo(-2, 0); ctx.lineTo(-4, 3.5); ctx.fill(); ctx.restore(); }
      ['stay near', 'turn with them', 'do not bump'].forEach(function (s, i) { ctx.fillStyle = i < nr ? '#2a1a2a' : 'rgba(42,26,42,.3)'; st.rr(-290, 30 + i * 22, 84, 17, 4); ctx.fill(); d.text(s, -248, 39 + i * 22, 9.5, '#f3c98a', 700); });
      ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(150, 40, 16, 0, TAU); ctx.stroke(); ctx.fillStyle = '#2a1a2a'; ctx.beginPath(); ctx.moveTo(158, 40); ctx.lineTo(144, 35); ctx.lineTo(147, 40); ctx.lineTo(144, 45); ctx.fill();
      d.text(pi < 0 ? 'was it planned?' : pi === 0 ? 'planned' : 'nobody planned it', 250, -86, 10.5, '#2a1a2a', 700);
    }
  });

  /* Relationship network — who is tied to whom: the hub everything passes through, the one bridge between two
     clusters, and the dot at the edge with a single thread. */
  tk('relationship-network', {
    hint: 'The hub, the bridge between clusters, and the one at the edge with a single thread', sky: [[0, '#121726'], [1, '#1e2740']],
    spots: [{ id: 'focus', x: -90, y: -10, ly: 30 }, { id: 'people', x: -250, y: -110, below: false }, { id: 'ties', x: 20, y: 0, ly: 150 }, { id: 'roles', x: 250, y: -110, below: false }, { id: 'move', x: 220, y: 90, ly: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('people', 10, 6), R = (I.v('roles') || []).length, mv = I.has('move') ? 1 : A.move, N = [[-90, -10], [-160, -70], [-170, 40], [-60, -90], [-40, 60], [40, 0], [120, -50], [140, 40], [190, -10], [220, 90]], E = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 3], [2, 4], [0, 5], [5, 6], [5, 7], [6, 7], [6, 8], [7, 8], [7, 9]];
      E.forEach(function (l, i) { if (l[0] >= n || l[1] >= n) return; var a = N[l[0]], b = N[l[1]], br = i === 6, lone = i === 12; ctx.strokeStyle = br ? '#ffd166' : lone ? (mv > 0.3 ? '#9bffb4' : 'rgba(255,255,255,.3)') : 'rgba(170,190,240,.6)'; ctx.lineWidth = br ? 3.4 : 1.8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); if (!K.reduce && (i % 3 === 0)) { var u = (t * 0.4 + i * 0.2) % 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lerp(a[0], b[0], u), lerp(a[1], b[1], u), 2.4, 0, TAU); ctx.fill(); } });
      if (mv > 0.3 && n > 9) { ctx.strokeStyle = '#9bffb4'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(N[9][0], N[9][1]); ctx.lineTo(N[5][0], N[5][1]); ctx.stroke(); ctx.setLineDash([]); }
      for (k = 0; k < n; k++) { var p = N[k], hub = k === 0, br2 = k === 5, on = k < Math.max(6, I.n('people', 10)); ctx.globalAlpha = on ? 1 : 0.3; d.node(p[0], p[1], hub ? 16 : br2 ? 12 : 9, hub ? '#ff9f6b' : br2 ? '#ffd166' : k === 9 ? '#c4a6ff' : '#8fd0ff', hub ? A.focus : 0, hub ? '#ff9f6b' : null); } ctx.globalAlpha = 1;
      if (R) { d.text('hub', -90, -34, 10, '#ffb38a', 700); if (R > 1) d.text('bridge', 40, -22, 10, '#ffd166', 700); if (R > 2 && n > 9) d.text('edge', 220, 66, 10, '#c4a6ff', 700); }
    }
  });

  /* Feedback delay — a shower. You turn the tap and nothing happens, so you turn it more; then it all arrives at
     once, too hot; so you turn it back, too far. The pipe is the delay. */
  tk('feedback-delay', {
    hint: 'Nothing happens, so you turn it more. Then it all arrives at once', sky: [[0, '#141c2a'], [1, '#22304a']],
    spots: [{ id: 'action', x: -220, y: -60, below: false }, { id: 'parts', x: -40, y: -110, below: false }, { id: 'links', x: -40, y: -40, ly: -6 }, { id: 'delay', x: -130, y: -60, lx: -130, ly: -100 }, { id: 'signs', x: 0, y: 110, ly: 156 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, di = I.idx('delay'), lag = di < 0 ? 1.2 : 0.4 + di * 0.9, sg = (I.v('signs') || []).length, w = 0.9, tap = Math.sin(t * w), temp = Math.sin(t * w - lag) * (0.5 + lag * 0.4);
      ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-220, -30); ctx.lineTo(-220, -60); ctx.lineTo(120, -60); ctx.lineTo(120, -30); ctx.stroke(); var pu = K.reduce ? 0.5 : (t * 0.3 / lag) % 1; ctx.fillStyle = K.mix('#8fd0ff', '#ff7a6a', tap * 0.5 + 0.5); ctx.beginPath(); ctx.arc(lerp(-210, 110, pu), -60, 5, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(-220, -20); ctx.rotate(tap * 0.9); ctx.fillStyle = '#e9e4d8'; st.rr(-5, -24, 10, 30, 4); ctx.fill(); ctx.restore(); ctx.fillStyle = '#b9bcc4'; ctx.beginPath(); ctx.arc(-220, -20, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = '#b9bcc4'; ctx.beginPath(); ctx.moveTo(100, -30); ctx.lineTo(140, -30); ctx.lineTo(150, -16); ctx.lineTo(90, -16); ctx.fill(); var col = K.mix('#8fd0ff', '#ff6b5a', K.clamp(temp * 0.5 + 0.5, 0, 1)); for (k = 0; k < 7; k++) { var dy = ((t * 120 + k * 22) % 110); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(98 + k * 8, -14 + dy); ctx.lineTo(98 + k * 8, -4 + dy); ctx.stroke(); }
      person(ctx, 120, 110, 80, K.mix('#fff3dc', '#ff9f8a', K.clamp(Math.abs(temp) - 0.6, 0, 1)), { arms: Math.abs(temp) > 0.8 ? 0.95 : 0.25 });
      ctx.fillStyle = '#0f1420'; st.rr(-260, 30, 300, 80, 8); ctx.fill(); [[0, '#e9e4d8', 0.5], [lag, null, 0.5 + lag * 0.4]].forEach(function (c, i) { ctx.strokeStyle = c[1] || '#ff9f6b'; ctx.lineWidth = 2; ctx.beginPath(); for (k = 0; k <= 290; k += 4) ctx.lineTo(-256 + k, 70 - Math.sin((t * w) - (290 - k) * 0.03 - c[0]) * 26 * c[2]); ctx.stroke(); }); d.text('tap', -236, 42, 9.5, '#e9e4d8'); d.text('water', -196, 42, 9.5, '#ff9f6b');
      for (k = 0; k < 4; k++) { ctx.fillStyle = k < sg ? '#ffd166' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(60 + k * 18, 104); ctx.lineTo(68 + k * 18, 90); ctx.lineTo(76 + k * 18, 104); ctx.fill(); }
      var np = I.n('parts', 5); for (k = 0; k < Math.max(np, 1); k++) { ctx.globalAlpha = k < np ? 1 : 0.3; d.node(-80 + k * 22, -110, 8, '#8fd0ff', 0); } ctx.globalAlpha = 1;
    }
  });

  // END FIGURES
  root.MinestModelFigures = { ids: ids, has: function (id) { return ids.indexOf(id) >= 0; } };
})(typeof window !== 'undefined' ? window : this);
