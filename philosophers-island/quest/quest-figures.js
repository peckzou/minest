/* Quest · a picture for each tool of the Thought Toolbox (window.PIQuestFigures; needs quest-stage.js).
   A tool is a short procedure. Its picture is the tool given a body — a key and a lock, a net, a one-way pipe — with a
   beacon on each step, and it is drawn from what has been written so far: only whether a step is filled, how many
   lines a list has, and which choice was made are read. Nothing is stored and no content is invented.
     PIQuestFigures.mount(host, tool, getValues) → stage API or null      PIQuestFigures.has(id) */
(function (root) {
  'use strict';
  var FX = root.MinestFxStage, FM = root.MinestFxModels;
  if (!FX || !FM || !FM.figure) { root.PIQuestFigures = { has: function () { return false; }, mount: function () { return null; }, ids: [] }; return; }
  var F = FM.figure, sky = F.sky, person = F.person, star = F.star, gear = F.gear, lerp = F.lerp, TAU = Math.PI * 2, ids = [];
  function tool(id, cfg) {
    ids.push(id);
    FX.model('q:' + id, function (st, ctx, K) {
      var raw = function () { return (st.opt.inputs && st.opt.inputs()) || {}; };
      var I = { has: function (k) { var v = raw()[k]; return Array.isArray(v) ? v.filter(function (x) { return String(x).trim(); }).length > 0 : !!String(v == null ? '' : v).trim(); },
        n: function (k, max) { var v = raw()[k]; v = Array.isArray(v) ? v : String(v || '').split('\n'); return Math.min(max || 8, v.filter(function (x) { return String(x).trim(); }).length); },
        is: function (k, o) { return raw()[k] === o; }, v: function (k) { return raw()[k]; } };
      var d = { text: function (s, x, y, size, col, weight, align) { ctx.font = (weight || 600) + ' ' + (size || 11) + 'px ' + K.FONT; ctx.fillStyle = col || 'rgba(255,255,255,.75)'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); },
        arrow: function (x0, y0, x1, y1, col, w, dash) { var a = Math.atan2(y1 - y0, x1 - x0); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w || 2; ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); ctx.save(); ctx.translate(x1, y1); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-9, -6); ctx.lineTo(-9, 6); ctx.fill(); ctx.restore(); } };
      var c2 = {}; Object.keys(cfg).forEach(function (k) { c2[k] = cfg[k]; });
      c2.bounds = cfg.bounds || [-312, -204, 312, 180];
      c2.spots = cfg.spots.map(function (s) { var o = {}; Object.keys(s).forEach(function (k) { o[k] = s[k]; }); if (o.ly == null && o.lx == null) o.ly = o.y + (o.below === false ? -26 : 26); o.max = o.max || 12; o.quiet = true; if (cfg.short && cfg.short[o.id]) o.short = cfg.short[o.id]; return o; });
      c2.draw = function (e) { cfg.draw(e, I, d, st, ctx, K); };
      c2.backdrop = function (w, h) { sky(ctx, w, h, cfg.sky); };
      return F(st, ctx, K, c2);
    });
  }

  /* 概念辨析 — two keys that look the same in the hand. They are alike in the bow; they differ in the teeth; and the
     question that tells them apart is the lock: only one of them turns. */
  tool('distinguish', { hint: '两把看起来一样的钥匙。哪里一样，哪里不一样——用哪把锁来试？', short: { a: '概念一', b: '概念二', same: '像在哪里', diff: '差在哪里', edge: '分不清的例子', test: '用来分开的问题' }, sky: [[0, '#16182a'], [1, '#262a46']],
    spots: [{ id: 'a', x: -180, y: -60, ly: -130 }, { id: 'b', x: -180, y: 60, ly: 130 }, { id: 'same', x: -230, y: 0, lx: -290, ly: 0, al: 'left' }, { id: 'diff', x: -90, y: 0, ly: 0, lx: -40, al: 'left' }, { id: 'edge', x: 60, y: 110, ly: 150 }, { id: 'test', x: 200, y: 0, ly: 96 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, tst = I.has('test'), df = I.has('diff') || A.diff > 0.3, sm = I.has('same') || A.same > 0.3;
      function key(y, col, teeth, a, has) { ctx.globalAlpha = has ? 1 : 0.4; st.glow(-230, y, 40, col, 0.2 + a * 0.4); ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(-230, y, 22, 0, TAU); ctx.stroke(); ctx.fillStyle = col; ctx.fillRect(-208, y - 4, 130, 8); teeth.forEach(function (h, i) { ctx.fillRect(-130 + i * 13, y + 4, 8, h); }); ctx.globalAlpha = 1; }
      key(-60, '#ffd166', [14, 6, 18, 10], A.a, I.has('a')); key(60, '#8fd0ff', [8, 18, 6, 14], A.b, I.has('b'));
      if (sm) { ctx.strokeStyle = '#9bffb4'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); st.rr(-262, -92, 64, 184, 12); ctx.stroke(); ctx.setLineDash([]); }
      if (df) { ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); st.rr(-138, -62, 64, 148, 12); ctx.stroke(); ctx.setLineDash([]); }
      st.glow(200, 0, 80, '#ffffff', 0.12 + A.test * 0.3); ctx.fillStyle = '#b9a58a'; st.rr(150, -60, 100, 120, 14); ctx.fill(); ctx.fillStyle = '#12101a'; ctx.beginPath(); ctx.arc(200, -12, 14, 0, TAU); ctx.fill(); ctx.fillRect(193, -8, 14, 40);
      if (tst) { var u = K.reduce ? 1 : (t * 0.4) % 2, which = u < 1 ? 0 : 1, p = K.clamp((u % 1) * 2, 0, 1); ctx.fillStyle = which ? '#8fd0ff' : '#ffd166'; ctx.fillRect(lerp(60, 150, p), -4, 50, 8); d.text(which ? '✗' : '✓', 200, -84, 22, which ? '#ff9f8a' : '#9bffb4', 800); } else d.text('?', 200, -84, 22, 'rgba(255,255,255,.4)', 800);
      ctx.globalAlpha = I.has('edge') ? 1 : 0.3 + A.edge * 0.4; ctx.strokeStyle = '#c4a6ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(20, 110, 14, 0, TAU); ctx.stroke(); ctx.fillStyle = '#c4a6ff'; ctx.fillRect(34, 107, 70, 6); [10, 12, 11, 12].forEach(function (h, i) { ctx.fillRect(60 + i * 11, 113, 6, h); }); ctx.globalAlpha = 1;
    } });

  /* 反例检验 — a net thrown over every case the claim speaks of. One fish that gets through the mesh is enough; then
     the net is mended to the size it can really hold. */
  tool('counterexample', { hint: '一张网罩住“所有”。只要有一条鱼漏出去，就得把网改小', short: { claim: '说法', predict: '应该看到', case: '去找反例', found: '结果', revised: '改过的说法' }, sky: [[0, '#0e2236'], [0.24, '#1c4460'], [0.24, '#0f3a56'], [1, '#062034']],
    spots: [{ id: 'claim', x: 0, y: -130, below: false }, { id: 'predict', x: -60, y: 20, ly: 70 }, { id: 'case', x: 200, y: 60, ly: 110 }, { id: 'found', x: 250, y: -110, below: false }, { id: 'revised', x: -220, y: 110, ly: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, yes = I.is('found', 'yes'), no = I.is('found', 'no'), rev = I.has('revised'), R = rev ? 96 : 140;
      function fish(x, y, col, s) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, 14 * s, 7 * s, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 12 * s, y); ctx.lineTo(x - 22 * s, y - 7 * s); ctx.lineTo(x - 22 * s, y + 7 * s); ctx.fill(); }
      ctx.fillStyle = '#8a5a3a'; ctx.beginPath(); ctx.moveTo(-70, -64); ctx.lineTo(70, -64); ctx.quadraticCurveTo(50, -40, 30, -40); ctx.lineTo(-40, -40); ctx.quadraticCurveTo(-60, -44, -70, -64); ctx.fill(); person(ctx, 0, -62, 40, '#fff3dc', { arms: 0.5 });
      ctx.strokeStyle = K.rgba('#e9e4d8', 0.6 + A.predict * 0.4); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(-60, 30, R, 0.1, Math.PI - 0.1); ctx.closePath(); ctx.stroke(); for (k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(-60 + Math.cos(k * Math.PI / 6) * R, 30 + Math.sin(k * Math.PI / 6) * R); ctx.stroke(); ctx.beginPath(); ctx.arc(-60, 30, R * k / 6, 0.1, Math.PI - 0.1); ctx.stroke(); }
      for (k = 0; k < 7; k++) { var a = 0.4 + k * 0.36, r = R * (0.35 + (k % 3) * 0.2); fish(-60 + Math.cos(a) * r + (K.reduce ? 0 : Math.sin(t * 2 + k) * 3), 30 + Math.sin(a) * r * 0.9, '#e9e4d8', 1); }
      var out = yes || A.case > 0.3, fx = out ? 200 + (K.reduce ? 0 : Math.sin(t * 1.5) * 10) : 60; ctx.globalAlpha = I.has('case') || out ? 1 : 0.35; st.glow(fx, 60, 40, '#ff9f6b', out ? 0.5 : 0.1); fish(fx, 60, '#ff7a3c', 1.3); ctx.globalAlpha = 1;
      d.text(yes ? '找到了' : no ? '没有找到' : '?', 250, -86, 12, yes ? '#ff9f6b' : no ? '#9bffb4' : 'rgba(255,255,255,.5)', 800);
      ctx.fillStyle = rev ? '#f3efe4' : 'rgba(243,239,228,.25)'; st.rr(-250, 84, 60, 20, 4); ctx.fill();
    } });

  /* 苏格拉底诘问法 — the claim is an onion. Ask for the word it turns on, then for what the word means; an example
     that fits lets you keep the layer, a counterexample makes you peel it. What is left in the hand is smaller, and yours. */
  tool('socratic', { hint: '一层一层问下去：关键的词是什么？它是什么意思？', short: { claim: '说法', word: '关键词', def: '定义', example: '符合的例子', counter: '反例', revised: '现在怎么说' }, sky: [[0, '#1a1622'], [0.84, '#2c2634'], [0.84, '#3a3028'], [1, '#221c16']],
    spots: [{ id: 'claim', x: -100, y: -40, lx: -100, ly: -150 }, { id: 'word', x: -100, y: 0, lx: -210, ly: 0, al: 'right' }, { id: 'def', x: -100, y: 30, ly: 96 }, { id: 'example', x: 60, y: -70, below: false }, { id: 'counter', x: 60, y: 60, ly: 96 }, { id: 'revised', x: 220, y: 0, ly: 60 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, L = [['claim', 96, '#b98a5a'], ['word', 66, '#d9a86a'], ['def', 38, '#f0d0a0']], ct = I.has('counter'), rev = I.has('revised');
      L.forEach(function (l, i) { var peeled = (i === 0 && I.has('word')) || (i === 1 && I.has('def')), off = peeled ? -30 - i * 10 : 0; ctx.globalAlpha = peeled ? 0.45 : 1; st.glow(-100, 10, l[1] + 20, l[2], A[l[0]] * 0.4); ctx.fillStyle = l[2]; ctx.beginPath(); ctx.moveTo(-100 + off, 10 - l[1] * 1.15); ctx.bezierCurveTo(-100 + off + l[1] * 1.2, 10 - l[1] * 0.4, -100 + off + l[1], 10 + l[1], -100 + off, 10 + l[1]); ctx.bezierCurveTo(-100 + off - l[1], 10 + l[1], -100 + off - l[1] * 1.2, 10 - l[1] * 0.4, -100 + off, 10 - l[1] * 1.15); ctx.fill(); ctx.strokeStyle = 'rgba(60,36,16,.5)'; ctx.lineWidth = 1.2; ctx.stroke(); }); ctx.globalAlpha = 1;
      ctx.globalAlpha = I.has('example') ? 1 : 0.3 + A.example * 0.4; d.arrow(40, -70, -50, -10, '#9bffb4', 3); d.text('✓', 60, -70, 20, '#9bffb4', 800); ctx.globalAlpha = ct ? 1 : 0.3 + A.counter * 0.4; d.arrow(40, 60, -66, 26, '#ff9f8a', 3); d.text('✗', 60, 60, 20, '#ff9f8a', 800); ctx.globalAlpha = 1;
      if (ct && !K.reduce) { ctx.strokeStyle = '#3c2410'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-90, 6); ctx.lineTo(-100, 20); ctx.lineTo(-92, 34); ctx.stroke(); }
      st.glow(220, 0, 50, '#fff3c4', rev ? 0.6 : 0.1); ctx.fillStyle = rev ? '#fff3c4' : 'rgba(255,243,196,.25)'; ctx.beginPath(); ctx.moveTo(220, -30); ctx.bezierCurveTo(248, -10, 242, 24, 220, 24); ctx.bezierCurveTo(198, 24, 192, -10, 220, -30); ctx.fill();
      person(ctx, 150, 110, 50, '#d9c4a3', { arms: 0.2, armR: 0.7 }); d.text('？', 176, 50 + (K.reduce ? 0 : Math.sin(t * 3) * 3), 16, '#ffd166', 800);
    } });

  /* 演绎推理 — a pipe with a one-way valve from the condition to the result. Pour in at the condition and it must come
     out at the result; find the result dry and the condition was dry too. The other two ways, the water tells you nothing. */
  tool('deduction', { hint: '“如果…那么…”是一根单向的管子。水只能从条件流向结果', short: { p: '如果（条件）', q: '那么（结果）', second: '第二个前提', c: '结论' }, sky: [[0, '#101a2a'], [1, '#1a2c44']],
    spots: [{ id: 'p', x: -190, y: -20, ly: -110 }, { id: 'q', x: 190, y: -20, ly: -110 }, { id: 'second', x: 0, y: -100, below: false }, { id: 'c', x: 0, y: 110, ly: 150 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, s = I.v('second'), valid = s === 'p' || s === 'nq', u = K.reduce ? 0.6 : (t * 0.5) % 1;
      [[-190, '#8fd0ff', 'P', A.p, s === 'p', s === 'nq' ? 'dry' : s === 'np' ? 'dry' : ''], [190, '#ffd166', 'Q', A.q, s === 'q' || s === 'p', s === 'nq' ? 'dry' : '']].forEach(function (b) { st.glow(b[0], -20, 70, b[1], 0.15 + b[3] * 0.3); ctx.strokeStyle = b[1]; ctx.lineWidth = 3; st.rr(b[0] - 44, -66, 88, 96, 10); ctx.stroke(); if (b[4]) { ctx.fillStyle = K.rgba('#4fa8e0', 0.85); st.rr(b[0] - 41, -20 + (K.reduce ? 0 : Math.sin(t * 2) * 2), 82, 47, 8); ctx.fill(); } d.text(b[2], b[0], -44, 22, b[1], 800); if (b[5]) d.text('没有水', b[0], 10, 11, '#ff9f8a', 700); });
      ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 16; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(-146, 10); ctx.lineTo(146, 10); ctx.stroke(); ctx.fillStyle = '#e9e4d8'; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(14, 10); ctx.lineTo(-14, 26); ctx.fill(); d.text('单向', 0, 40, 10, 'rgba(255,255,255,.6)');
      if (s === 'p') { for (k = 0; k < 4; k++) { ctx.fillStyle = '#bfe3ff'; ctx.beginPath(); ctx.arc(lerp(-140, 140, (u + k * 0.25) % 1), 10, 4, 0, TAU); ctx.fill(); } }
      if (s === 'q') { for (k = 0; k < 3; k++) { ctx.fillStyle = '#bfe3ff'; ctx.beginPath(); ctx.arc(lerp(140, 20, ((u + k * 0.33) % 1)), 10, 4, 0, TAU); ctx.fill(); } d.text('流不回去', 80, -12, 10.5, '#ff9f8a', 700); }
      d.text(!s ? '第二个前提？' : valid ? '可以推出' : '推不出', 0, -76, 12, !s ? 'rgba(255,255,255,.5)' : valid ? '#9bffb4' : '#ff9f8a', 800);
      ctx.fillStyle = I.has('c') ? (valid ? '#9bffb4' : s ? '#ff9f8a' : '#f3efe4') : 'rgba(243,239,228,.2)'; st.rr(-50, 84, 100, 26, 6); ctx.fill();
    } });

  /* 归纳推理 — stepping stones across a river into mist. Every case seen is a stone; the rule is the jump from the last
     stone to the far bank. Many stones close together are still one place; a known exception is a stone missing. */
  tool('induction', { hint: '每个例子是一块石头。规律是最后那一跳——石头够多、够分散吗？', short: { cases: '看到的例子', rule: '规律', except: '例外', varied: '例子的来源' }, sky: [[0, '#1c2a3c'], [0.4, '#3a546c'], [0.4, '#1c4a66'], [1, '#0c2a40']],
    spots: [{ id: 'cases', x: -120, y: 40, ly: 96 }, { id: 'rule', x: 230, y: -10, ly: -70 }, { id: 'except', x: 60, y: 40, ly: 96 }, { id: 'varied', x: -240, y: -110, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, n = I.n('cases', 8), ex = I.has('except'), vr = I.is('varied', 'varied'), sm = I.is('varied', 'same'), span = sm ? 110 : 300;
      ctx.fillStyle = '#3a5a44'; ctx.fillRect(-320, 10, 60, 200); ctx.fillStyle = K.rgba('#3a5a44', I.has('rule') ? 1 : 0.5); ctx.fillRect(210, 10, 120, 200); star(ctx, 240, -20, I.has('rule') ? 7 : 4, '#ffd166', 0.3);
      for (k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(220,230,240,' + (0.25 - Math.min(n, 6) * 0.03) + ')'; ctx.beginPath(); ctx.ellipse(120 + Math.sin(t * 0.3 + k) * 30, -40 + k * 30, 120, 20, 0, 0, TAU); ctx.fill(); }
      for (k = 0; k < Math.max(n, 1); k++) { var x = -240 + (k + 0.5) * (span / Math.max(n, 1)), gone = ex && k === n - 1, real = k < n; ctx.globalAlpha = real ? 1 : 0.3; if (gone) { ctx.strokeStyle = '#ff9f8a'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.ellipse(x, 40, 16, 7, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } else { ctx.fillStyle = '#b9b2a4'; ctx.beginPath(); ctx.ellipse(x, 40 + (K.reduce ? 0 : Math.sin(t * 1.4 + k) * 1.5), 16, 7, 0, 0, TAU); ctx.fill(); } } ctx.globalAlpha = 1;
      var last = -240 + (Math.max(n, 1) - 0.5) * (span / Math.max(n, 1)), far = 220 - last, u = K.reduce ? 0.5 : (t * 0.3) % 1, ok = n >= 3 && !sm && !ex; ctx.strokeStyle = ok ? '#9bffb4' : '#ff9f6b'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(last, 30); ctx.quadraticCurveTo(last + far / 2, 30 - far * 0.4, 220, 8); ctx.stroke(); ctx.setLineDash([]);
      person(ctx, lerp(last, last + far * (ok ? 1 : 0.5), u), 34 - Math.sin(u * Math.PI) * far * 0.2 + (ok ? 0 : u * u * 40), 34, '#fff3dc', { arms: 0.8 });
      d.text(vr ? '来源很不一样' : sm ? '都差不多' : '来源？', -240, -86, 11, vr ? '#9bffb4' : sm ? '#ff9f6b' : 'rgba(255,255,255,.5)', 700);
    } });

  /* 四因说 — a chair at the joiner's bench: the wood it is made of, the drawing that makes it a chair and not a table,
     the hands and the saw that made it, and someone sitting down. */
  tool('four-causes', { hint: '一把椅子，四个问题：什么做的、什么样子、谁做的、为了什么', short: { thing: '东西', material: '质料', formal: '形式', efficient: '动力', final: '目的' }, sky: [[0, '#241812'], [0.8, '#3a2619'], [0.8, '#2a1a12'], [1, '#150d09']],
    spots: [{ id: 'thing', x: 0, y: 10, ly: 130 }, { id: 'material', x: -220, y: 80, ly: 130 }, { id: 'formal', x: -220, y: -90, ly: -150 }, { id: 'efficient', x: 130, y: -60, lx: 190, ly: -100, al: 'left' }, { id: 'final', x: 230, y: 70, ly: 130 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, wood = '#b9774a';
      st.glow(0, 0, 220, '#ffb070', 0.16); ctx.fillStyle = '#4a3122'; ctx.fillRect(-2000, 100, 4000, 8);
      for (k = 0; k < 4; k++) { ctx.fillStyle = K.mix(wood, '#ffffff', A.material * 0.25); st.rr(-270, 86 - k * 12, 100, 10, 2); ctx.fill(); ctx.strokeStyle = 'rgba(60,34,20,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-262, 91 - k * 12); ctx.lineTo(-180, 91 - k * 12); ctx.stroke(); }
      ctx.save(); ctx.translate(-220, -90); ctx.rotate(-0.05); ctx.fillStyle = K.mix('#e9dcc0', '#bfe4ff', A.formal * 0.5); st.rr(-50, -46, 100, 92, 4); ctx.fill(); ctx.strokeStyle = '#3d5a80'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-20, 32); ctx.lineTo(-20, -30); ctx.moveTo(-20, 0); ctx.lineTo(22, 0); ctx.lineTo(22, 32); ctx.moveTo(-20, 0); ctx.lineTo(-20, 32); ctx.stroke(); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(-34, -30); ctx.lineTo(-34, 32); ctx.moveTo(-20, 40); ctx.lineTo(22, 40); ctx.stroke(); ctx.restore();
      var f = A.formal, m = A.material; ctx.globalAlpha = 1 - m * 0.6; ctx.strokeStyle = f > 0.3 ? '#9ad6ff' : wood; ctx.lineWidth = f > 0.3 ? 2 : 9; ctx.lineCap = 'round'; if (f > 0.3) ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(-34, 98); ctx.lineTo(-34, -70); ctx.moveTo(-34, 20); ctx.lineTo(40, 20); ctx.lineTo(40, 98); ctx.moveTo(-34, -30); ctx.lineTo(-34, -30); ctx.stroke(); ctx.setLineDash([]); if (f <= 0.3) { ctx.fillStyle = wood; ctx.fillRect(-40, 12, 86, 12); ctx.fillRect(-40, -64, 12, 30); } ctx.globalAlpha = 1;
      var ef = A.efficient, sw = K.reduce ? 0 : Math.sin(t * (4 + ef * 6)) * (8 + ef * 10); ctx.save(); ctx.translate(100 + sw, -50); ctx.rotate(0.5); ctx.fillStyle = '#cfd6e6'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(70, 0); ctx.lineTo(70, 14); ctx.lineTo(0, 8); ctx.fill(); ctx.fillStyle = '#7a5235'; st.rr(-26, -8, 28, 24, 6); ctx.fill(); ctx.restore(); ctx.fillStyle = '#e8b796'; ctx.beginPath(); ctx.ellipse(86 + sw, -54, 13, 10, 0.5, 0, TAU); ctx.fill();
      var fin = A.final; ctx.globalAlpha = 0.35 + (I.has('final') ? 0.65 : fin * 0.6); person(ctx, lerp(230, 16, fin), lerp(100, 16, fin), 70, '#7fe0d0', { arms: 0.2 }); ctx.globalAlpha = 1;
    } });

  /* 辩证关系分析 — two strands that pull against each other. Take what holds in each, and twist them: the cord that
     comes out is one thing, stronger than either, and it leads upward. */
  tool('dialectic', { hint: '两股线互相拉扯。各取说对的部分，拧成一股更结实的绳', short: { thesis: '一方', anti: '另一方', rightA: '一方说对的', rightB: '另一方说对的', tension: '真正的冲突', higher: '更高的说法' }, sky: [[0, '#171428'], [1, '#2a2444']],
    spots: [{ id: 'thesis', x: -220, y: 100, ly: 140 }, { id: 'anti', x: 220, y: 100, ly: 140 }, { id: 'rightA', x: -110, y: 40, lx: -200, ly: 20, al: 'right' }, { id: 'rightB', x: 110, y: 40, lx: 200, ly: 20, al: 'left' }, { id: 'tension', x: 0, y: 60, ly: 110 }, { id: 'higher', x: 0, y: -120, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, hi = I.has('higher') ? 1 : A.higher, tn = I.has('tension') || A.tension > 0.3, pull = tn && !hi && !K.reduce ? Math.sin(t * 4) * 5 : 0;
      [[-1, '#8fa8ff', 'rightA', 'thesis'], [1, '#ff9f8a', 'rightB', 'anti']].forEach(function (s) { person(ctx, s[0] * 220 + s[0] * pull, 110, 60, s[1], { lean: s[0] * -0.25, arms: 0.4 }); ctx.strokeStyle = K.rgba(s[1], I.has(s[3]) ? 1 : 0.4); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s[0] * 200 + s[0] * pull, 70); ctx.quadraticCurveTo(s[0] * 100, 60, s[0] * 8, 60); ctx.stroke(); if (I.has(s[2])) { st.glow(s[0] * 110, 44, 26, s[1], 0.6); star(ctx, s[0] * 110, 44, 5, '#fff', 0.3); } });
      if (tn) { st.glow(0, 60, 30, '#ffffff', 0.5); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 60, 7, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 0.2 + hi * 0.8; for (k = 0; k < 44; k++) { var y = 56 - k * 4, ph = k * 0.5 + t * 2; ctx.fillStyle = '#8fa8ff'; ctx.beginPath(); ctx.arc(Math.sin(ph) * 7, y, 3.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff9f8a'; ctx.beginPath(); ctx.arc(Math.sin(ph + Math.PI) * 7, y, 3.4, 0, TAU); ctx.fill(); } st.glow(0, -124, 50, '#ffd166', 0.5 * hi); star(ctx, 0, -124, 7, '#ffd166', 0.3); ctx.globalAlpha = 1;
    } });

  /* 伦理视角分析 — one act looked at through three lenses: what follows from it, what if it were everyone's rule, and
     what kind of person does it. The three lights need not agree — and where they differ is where to think. */
  tool('ethics', { hint: '同一件事，三面镜子：后果、规则、品格。三盏灯一样吗？', short: { act: '行为', conseq: '后果', c: '看后果', rule: '规则', d: '看规则', virtue: '品格', v: '看品格' }, sky: [[0, '#14182a'], [1, '#232a48']],
    spots: [{ id: 'act', x: 0, y: 110, ly: 152 }, { id: 'conseq', x: -190, y: -20, ly: 44 }, { id: 'c', x: -190, y: -120, below: false }, { id: 'rule', x: 0, y: -20, ly: 44 }, { id: 'd', x: 0, y: -120, below: false }, { id: 'virtue', x: 190, y: -20, ly: 44 }, { id: 'v', x: 190, y: -120, below: false }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, L = [[-190, 'conseq', 'c', '#8fd0ff'], [0, 'rule', 'd', '#ffd166'], [190, 'virtue', 'v', '#ff8fb0']];
      st.glow(0, 110, 50, '#ffffff', 0.2 + A.act * 0.3); ctx.fillStyle = '#e8b796'; st.rr(-22, 92, 44, 30, 10); ctx.fill();
      L.forEach(function (l, i) { var x = l[0], a = Math.max(A[l[1]], A[l[2]]), v = I.v(l[2]), lamp = v === 'y' ? '#9bffb4' : v === 'n' ? '#ff7a6a' : v === 'u' ? '#ffd166' : 'rgba(255,255,255,.2)';
        ctx.strokeStyle = K.rgba(l[3], 0.4); ctx.lineWidth = 1.4; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(0, 96); ctx.lineTo(x, 20); ctx.stroke(); ctx.setLineDash([]);
        st.glow(x, -20, 60 + a * 14, l[3], 0.15 + a * 0.3); ctx.fillStyle = K.rgba(l[3], 0.14); ctx.beginPath(); ctx.arc(x, -20, 44, 0, TAU); ctx.fill(); ctx.strokeStyle = l[3]; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = I.has(l[1]) ? 1 : 0.45;
        if (i === 0) for (k = 0; k < 3; k++) { var r = ((t * 14 + k * 14) % 42); ctx.strokeStyle = K.rgba(l[3], 1 - r / 42); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, -20, K.reduce ? 12 + k * 12 : r, 0, TAU); ctx.stroke(); }
        else if (i === 1) { for (k = 0; k < 9; k++) person(ctx, x - 24 + (k % 3) * 24, -24 + Math.floor(k / 3) * 20, 16, l[3], {}); }
        else { person(ctx, x, 6, 50, l[3], { arms: 0.3 }); star(ctx, x, -52, 4, '#fff', 0.3); } ctx.globalAlpha = 1;
        st.glow(x, -120, 30, v ? lamp : '#ffffff', v ? 0.6 : 0.05); ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(x, -120, 13, 0, TAU); ctx.fill(); });
      var vs = L.map(function (l) { return I.v(l[2]); }).filter(Boolean); if (vs.length === 3) d.text(vs[0] === vs[1] && vs[1] === vs[2] ? '三盏灯一致' : '三盏灯不一致——想想为什么', 0, 72, 11, 'rgba(255,255,255,.8)', 700);
    } });

  /* 思想实验 — a glass bell with a small world inside it. One thing is changed by the dial; everything else is pinned
     down; and outside the glass a needle shows what your own judgment does. */
  tool('thought-experiment', { hint: '一个玻璃罩里的小世界：只拧一个旋钮，别的都钉住', short: { idea: '想法', change: '只改一件事', keep: '保持不变', intuit: '直觉', shows: '说明了什么', doubt: '可能骗你的地方' }, sky: [[0, '#10141f'], [1, '#1c2436']],
    spots: [{ id: 'idea', x: -240, y: -110, below: false }, { id: 'change', x: -150, y: 40, lx: -230, ly: 40, al: 'right' }, { id: 'keep', x: 40, y: 60, ly: 130 }, { id: 'intuit', x: 230, y: -20, ly: 30 }, { id: 'shows', x: 230, y: 110, ly: 150 }, { id: 'doubt', x: 0, y: -110, ly: -160 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, ch = I.has('change'), kp = I.has('keep'), db = I.has('doubt') || A.doubt > 0.3;
      ctx.fillStyle = '#5a4634'; st.rr(-120, 96, 240, 16, 6); ctx.fill(); ctx.fillStyle = 'rgba(160,210,255,.09)'; ctx.beginPath(); ctx.moveTo(-110, 96); ctx.lineTo(-110, -20); ctx.quadraticCurveTo(-110, -110, 0, -110); ctx.quadraticCurveTo(110, -110, 110, -20); ctx.lineTo(110, 96); ctx.fill(); ctx.strokeStyle = '#bfe3ff'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#3a5a44'; ctx.fillRect(-100, 76, 200, 20); ctx.fillStyle = '#c98a5a'; ctx.fillRect(10, 40, 40, 36); ctx.fillStyle = '#8a4a3a'; ctx.beginPath(); ctx.moveTo(4, 40); ctx.lineTo(30, 18); ctx.lineTo(56, 40); ctx.fill(); person(ctx, 74, 76, 26, '#fff3dc', {});
      var sun = ch ? (K.reduce ? 1 : Math.sin(t * 0.8) * 0.5 + 0.5) : 0; ctx.fillStyle = K.mix('#ffd166', '#8fa8ff', sun); ctx.beginPath(); ctx.arc(-60, -40, 14, 0, TAU); ctx.fill(); st.glow(-60, -40, 40, K.mix('#ffd166', '#8fa8ff', sun), 0.5);
      if (kp) [[30, 58], [74, 62], [-20, 86]].forEach(function (p) { ctx.fillStyle = '#e8566c'; ctx.beginPath(); ctx.arc(p[0], p[1], 4, 0, TAU); ctx.fill(); });
      ctx.fillStyle = '#1a2236'; ctx.beginPath(); ctx.arc(-150, 40, 18, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-150, 40); ctx.lineTo(-150 + Math.cos(sun * 3 - 1.5) * 14, 40 + Math.sin(sun * 3 - 1.5) * 14); ctx.stroke(); ctx.strokeStyle = 'rgba(255,209,102,.4)'; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(-132, 34); ctx.lineTo(-74, -30); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#2a2450'; st.rr(-290, -128, 100, 36, 18); ctx.fill(); d.text(I.has('idea') ? '这个想法' : '一个想法', -240, -110, 11, '#e6dcff', 700);
      var nd = I.has('intuit') ? 0.7 + (K.reduce ? 0 : Math.sin(t * 5) * 0.06) : 0; ctx.fillStyle = '#1a2236'; ctx.beginPath(); ctx.arc(230, -20, 30, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#ff8fb0'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(230, -20); ctx.lineTo(230 + Math.sin(nd) * 24, -20 - Math.cos(nd) * 24); ctx.stroke();
      star(ctx, 230, 110, I.has('shows') ? 7 : 4, I.has('shows') ? '#9bffb4' : 'rgba(255,255,255,.3)', 0.3);
      if (db) { ctx.strokeStyle = '#ff9f6b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, -108); ctx.lineTo(-6, -84); ctx.lineTo(-18, -66); ctx.lineTo(0, -40); ctx.stroke(); }
    } });

  /* 最小可行行动 — the insight is a mountain, and nobody climbs a mountain. What can be done by tonight is one stone
     step; put a time on it, and a flag you will be able to see from it. */
  tool('mva', { hint: '想法是一座山。今天能做完的，只是第一级台阶', short: { insight: '想法', act: '最小动作', when: '时间地点', sign: '起作用的迹象' }, sky: [[0, '#1b2a4a'], [0.5, '#5a6fa0'], [0.86, '#e8a070'], [1, '#3a2f3a']],
    spots: [{ id: 'insight', x: 60, y: -110, below: false }, { id: 'act', x: -180, y: 100, ly: 150 }, { id: 'when', x: -260, y: 20, ly: 60 }, { id: 'sign', x: -110, y: 40, ly: -6 }],
    draw: function (e, I, d, st, ctx, K) {
      var t = e.t, A = e.act, k, act = I.has('act'), wh = I.has('when'), sg = I.has('sign');
      st.glow(60, -130, 160, '#fff3b0', 0.3 + A.insight * 0.2); var g = ctx.createLinearGradient(0, -130, 0, 180); g.addColorStop(0, '#e9eef8'); g.addColorStop(0.25, '#8a93b0'); g.addColorStop(1, '#3d4460'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-230, 180); ctx.lineTo(60, -130); ctx.lineTo(330, 180); ctx.fill();
      for (k = 0; k < 9; k++) { var x = -200 + k * 26, y = 110 - k * 26, first = k === 0; ctx.fillStyle = first ? (act ? '#9bffb4' : 'rgba(155,255,180,.4)') : 'rgba(255,255,255,' + (0.16 - k * 0.012) + ')'; st.rr(x, y, 30, 10, 2); ctx.fill(); if (!first) { ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]); ctx.strokeRect(x, y, 30, 10); ctx.setLineDash([]); } }
      if (act) st.glow(-185, 110, 40, '#9bffb4', 0.5); var up = act ? (K.reduce ? 1 : K.clamp(Math.sin(t * 1.2) * 0.5 + 0.5, 0, 1)) : 0; person(ctx, lerp(-230, -186, up), lerp(136, 110, up), 40, '#fff3dc', { arms: 0.3 + up * 0.3, stride: up < 1 ? Math.sin(t * 6) : 0 });
      ctx.globalAlpha = wh ? 1 : 0.35; ctx.fillStyle = '#f3efe4'; st.rr(-280, 0, 40, 40, 4); ctx.fill(); ctx.fillStyle = '#e8566c'; ctx.fillRect(-280, 0, 40, 10); d.text('今', -260, 24, 15, '#2a2a3a', 800); ctx.globalAlpha = sg ? 1 : 0.35; ctx.strokeStyle = '#e9e4d8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-110, 60); ctx.lineTo(-110, 20); ctx.stroke(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(-110, 20); ctx.lineTo(-86 + (K.reduce ? 0 : Math.sin(t * 4) * 2), 27); ctx.lineTo(-110, 34); ctx.fill(); ctx.globalAlpha = 1;
    } });

  root.PIQuestFigures = { ids: ids, has: function (id) { return ids.indexOf(id) >= 0; },
    mount: function (host, t, getValues) {
      if (!t || ids.indexOf(t.id) < 0) return null;
      return FX.mount(host, { model: 'q:' + t.id, type: 'cycle', color: '#e9c46a', title: t.name, dark: true, hint: null, labels: { tour: '▶ 导览', pause: '❚❚ 暂停', seen: '%n 处都看过了' }, inputs: getValues || function () { return {}; },
        concepts: t.steps.map(function (s, k) { return { id: s.id, name: s.label.replace(/[（(].*$/, '').replace(/[：:].*$/, ''), summary: s.label, order: k, options: s.options }; }) });
    } };
})(typeof window !== 'undefined' ? window : this);
