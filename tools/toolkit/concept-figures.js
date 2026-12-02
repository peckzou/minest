/* Cognitive Toolkit · a picture for each concept tool (registers 'cc:<concept id>' scenes with MinestFxStage).
   A concept tool is one idea you can ask a question with (data/models.json → concepts). Its picture is that idea as
   one small scene, with four beacons: the definition, the example, the question it lets you ask, and the way it gets
   misused. Choosing a beacon changes the scene where there is something to show (A.d, A.e, A.u, A.m run 0 → 1).
   The words belong to the concept's own text; nothing here stores or invents content.
   Needs ../knowledge/fxstage.js and ../knowledge/fxmodels.js (the `figure`). */
(function (root) {
  'use strict';
  var FX = root.MinestFxStage, FM = root.MinestFxModels;
  if (!FX || !FM || !FM.figure) return;
  var F = FM.figure, sky = F.sky, person = F.person, star = F.star, gear = F.gear, lerp = F.lerp, TAU = Math.PI * 2, ids = [];
  var PARTS = ['definition', 'example', 'use', 'misuse'], AT = [[-262, -150], [262, -150], [-262, 160], [262, 160]];
  var NIGHT = [[0, '#111627'], [1, '#1d2540']], DUSK = [[0, '#1a1626'], [1, '#2c2438']], SEA = [[0, '#0f1c2c'], [1, '#18304a']], WOOD = [[0, '#1c1814'], [1, '#2e2620']], MOSS = [[0, '#101c18'], [1, '#1a2e28']];
  /** cc(id, sky, draw[, at]) — draw(e, d, A): A.d/A.e/A.u/A.m; `at` moves the four beacons (definition, example, use, misuse) */
  function cc(id, bg, draw, at) {
    ids.push(id);
    FX.model('cc:' + id, function (st, ctx, K) {
      var pos = at || AT, R = K.reduce;
      var d = {
        t: 0, ctx: ctx, st: st, K: K, R: R,
        osc: function (sp, amp, ph) { return R ? 0 : Math.sin(d.t * sp + (ph || 0)) * (amp == null ? 1 : amp); },
        loop: function (sp, ph) { return R ? 0.6 : (((d.t * sp + (ph || 0)) % 1) + 1) % 1; },
        tick: function (sp, n) { return R ? 0 : Math.floor(d.t * sp) % n; },
        glow: function (x, y, r, col, a) { st.glow(x, y, r, col, a); },
        dot: function (x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); },
        ring: function (x, y, r, col, w, dash) { ctx.strokeStyle = col; ctx.lineWidth = w || 2; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); },
        box: function (x, y, w, h, col, r, line) { st.rr(x, y, w, h, r == null ? 4 : r); if (col) { ctx.fillStyle = col; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1.6; ctx.stroke(); } },
        line: function (pts, col, w, dash) { ctx.strokeStyle = col; ctx.lineWidth = w || 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (dash) ctx.setLineDash(dash); ctx.beginPath(); for (var i = 0; i < pts.length; i += 2) { if (i) ctx.lineTo(pts[i], pts[i + 1]); else ctx.moveTo(pts[i], pts[i + 1]); } ctx.stroke(); ctx.setLineDash([]); },
        poly: function (pts, col) { ctx.fillStyle = col; ctx.beginPath(); for (var i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); },
        curve: function (x0, y0, cx, cy, x1, y1, col, w, dash) { ctx.strokeStyle = col; ctx.lineWidth = w || 2; ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke(); ctx.setLineDash([]); },
        arrow: function (x0, y0, x1, y1, col, w, dash) { var a = Math.atan2(y1 - y0, x1 - x0); d.line([x0, y0, x1, y1], col, w || 2.4, dash); ctx.fillStyle = col; ctx.save(); ctx.translate(x1, y1); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(-9, -6); ctx.lineTo(-9, 6); ctx.fill(); ctx.restore(); },
        text: function (s, x, y, size, col, weight, align) { ctx.font = (weight || 700) + ' ' + (size || 12) + 'px ' + K.FONT; ctx.fillStyle = col || 'rgba(255,255,255,.8)'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); },
        man: function (x, y, h, col, o) { person(ctx, x, y, h, col, o || {}); },
        check: function (x, y, s, col) { d.line([x - s, y, x - s * 0.3, y + s * 0.7, x + s, y - s * 0.8], col || '#9bffb4', s * 0.34); },
        cross: function (x, y, s, col) { d.line([x - s, y - s, x + s, y + s], col || '#ff8a7a', s * 0.34); d.line([x + s, y - s, x - s, y + s], col || '#ff8a7a', s * 0.34); },
        star: function (x, y, r, col) { star(ctx, x, y, r, col || '#ffd166', R ? 0 : Math.sin(d.t * 2 + x) * 0.3); },
        gear: function (x, y, r, n, sp, col) { gear(ctx, x, y, r, n, R ? 0.3 : d.t * sp, col); },
        bubble: function (x, y, w, s, col, tail) { d.box(x - w / 2, y - 15, w, 30, '#12172a', 15, col || '#8fa8ff'); d.text(s, x, y, 11.5, col || '#cfd8ff'); if (tail) d.poly([x + tail * 10, y + 14, x + tail * 22, y + 26, x + tail * 22, y + 14], col || '#8fa8ff'); },
        scale: function (x, y, tilt, col, left, right) { d.line([x, y + 70, x, y], col || '#e9e4d8', 4); d.poly([x - 26, y + 74, x + 26, y + 74, x, y + 58], col || '#e9e4d8'); ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); d.line([-90, 0, 90, 0], col || '#e9e4d8', 4);
          [[-90, left], [90, right]].forEach(function (p) { ctx.save(); ctx.translate(p[0], 0); ctx.rotate(-tilt); d.line([0, 0, -22, 40], 'rgba(233,228,216,.6)', 1.4); d.line([0, 0, 22, 40], 'rgba(233,228,216,.6)', 1.4); ctx.fillStyle = '#5a6278'; ctx.beginPath(); ctx.ellipse(0, 42, 30, 6, 0, 0, TAU); ctx.fill(); if (p[1]) p[1](); ctx.restore(); }); ctx.restore(); },
        alpha: function (a, fn) { ctx.globalAlpha = a; fn(); ctx.globalAlpha = 1; },
        at: function (x, y, rot, fn) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); fn(); ctx.restore(); }
      };
      return F(st, ctx, K, {
        bounds: [-312, -200, 312, 200], hint: 'Tap a point: what it is, an example, the question it asks, how it goes wrong',
        spots: PARTS.map(function (p, i) { return { id: p, x: pos[i][0], y: pos[i][1], ly: pos[i][1] + (pos[i][1] < -60 ? -22 : 22), r: 30, max: 14, col: ['#8fd0ff', '#9bffb4', '#ffd166', '#ff9f8a'][i] }; }),
        backdrop: function (w, h) { sky(ctx, w, h, bg); },
        draw: function (e) { d.t = e.t; draw(e, d, { d: e.act.definition, e: e.act.example, u: e.act.use, m: e.act.misuse }); }
      });
    });
  }
  var C1 = '#8fd0ff', C2 = '#ffd166', C3 = '#9bffb4', C4 = '#ff9f8a', C5 = '#c4a6ff', INK = '#e9e4d8', DIM = 'rgba(255,255,255,.3)';

  // ================================================================== LOGIC
  cc('category-mistake', NIGHT, function (e, d, A) {   // shown every building, the visitor asks: but where is the university?
    [[-150, 10], [-70, -20], [20, 14], [100, -14]].forEach(function (b, i) { d.box(b[0], b[1], 56, 60 - (i % 2) * 14, '#3a4670', 4); d.box(b[0] + 8, b[1] + 10, 12, 12, C2, 2); d.box(b[0] + 34, b[1] + 10, 12, 12, C2, 2); });
    d.ctx.strokeStyle = d.K.rgba(C3, 0.5 + A.d * 0.5); d.ctx.lineWidth = 2 + A.d * 2; d.ctx.setLineDash([8, 6]); d.st.rr(-172, -44, 350, 132, 22); d.ctx.stroke(); d.ctx.setLineDash([]); d.text('大学 = 这一切怎样组织起来', 3, -60, 11, C3);
    d.man(212, 78, 54, INK, { arms: 0.2, armR: 0.8 }); d.bubble(214, -4, 110, '“那大学在哪儿？”', C4, -1); if (A.m > 0.3) d.cross(214, -40, 9);
  });
  cc('straw-man', DUSK, function (e, d, A) {   // the blow lands on a straw copy; the real one stands untouched
    d.man(-150, 80, 90, C1, { arms: 0.3 }); d.text('真正的观点', -150, 100, 11, C1);
    d.at(70, 80, d.osc(2, 0.06), function () { d.line([0, 0, 0, -84], '#c9a85a', 6); d.line([-40, -56, 40, -56], '#c9a85a', 6); d.dot(0, -98, 16, '#d9b86a'); for (var k = 0; k < 7; k++) d.line([-40 + k * 13, -56, -44 + k * 13, -40], '#e6c878', 2); }); d.text('被歪曲的版本', 70, 100, 11, '#e6c878');
    var u = d.loop(0.6); d.arrow(230, -10, lerp(220, 110, u), lerp(-10, 20, u), C4, 5); d.man(250, 80, 80, C4, { arms: 0.2, armR: 0.9 });
    if (A.u > 0.3) d.arrow(-60, -70, -120, -20, C3, 2.4, [5, 5]);
  });
  cc('ad-hominem', NIGHT, function (e, d, A) {   // the stone is thrown at the speaker; the argument is not touched
    d.box(-70, -70, 120, 90, '#f3efe4', 6); for (var k = 0; k < 4; k++) d.line([-54, -50 + k * 18, 30 - k * 8, -50 + k * 18], '#3a4670', 3); d.text('论证', -10, 36, 11, INK);
    d.man(-170, 80, 86, C1, { arms: 0.3, armR: 0.6 }); d.man(230, 80, 86, C4, { arms: 0.2, armR: 0.9 });
    var u = d.loop(0.5), tx = A.u > 0.3 ? -10 : -170, ty = A.u > 0.3 ? -20 : 10; d.dot(lerp(214, tx, u), lerp(0, ty, u) - Math.sin(u * Math.PI) * 60, 8, A.u > 0.3 ? C3 : C4);
    d.text(A.u > 0.3 ? '对着论证本身' : '对着说话的人', 20, -110, 11.5, A.u > 0.3 ? C3 : C4);
  });
  cc('false-dilemma', MOSS, function (e, d, A) {   // "only two roads" — and a third that was there all along
    d.curve(0, 150, 0, 40, -220, -60, C1, 22); d.curve(0, 150, 0, 40, 220, -60, C4, 22); var a = Math.max(A.u, A.e);
    d.alpha(0.18 + a * 0.82, function () { d.curve(0, 110, 10, 0, 0, -120, C3, 14, [12, 10]); d.star(0, -130, 6, C3); });
    d.box(-64, 36, 54, 18, '#f3efe4', 3); d.box(10, 36, 54, 18, '#f3efe4', 3); d.text('只能这样', -37, 45, 9.5, '#222', 700); d.text('或者那样', 37, 45, 9.5, '#222', 700); d.man(0, 150, 50, INK, { arms: 0.5 });
  });
  cc('begging-the-question', DUSK, function (e, d, A) {   // the conclusion is already sitting among the premises: a snake with its tail in its mouth
    var c = d.ctx, r = 96, a0 = d.R ? 0 : d.t * 0.5; c.strokeStyle = '#5fb88a'; c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.arc(0, 10, r, a0 + 0.5, a0 + TAU - 0.1); c.stroke();
    d.dot(Math.cos(a0 + 0.3) * r, 10 + Math.sin(a0 + 0.3) * r, 18, '#7fd8a8'); d.dot(Math.cos(a0 + 0.34) * (r - 5), 10 + Math.sin(a0 + 0.34) * (r - 5), 3, '#111');
    d.text('前提', 0, -4, 14, C1); d.text('＝', 0, 16, 14, INK); d.text('结论', 0, 36, 14, C2); if (A.u > 0.3) d.text('拿掉结论，前提还站得住吗？', 0, -128, 11, C3);
  });
  cc('equivocation', NIGHT, function (e, d, A) {   // one word, flipped mid-argument to its other face
    var f = d.R ? 0.3 : Math.cos(d.t * 1.4), side = f > 0; d.at(0, 0, 0, function () { d.ctx.scale(Math.abs(f) < 0.05 ? 0.05 : Math.abs(f), 1); d.dot(0, 0, 60, side ? C1 : C4); d.ring(0, 0, 60, INK, 3); d.text(side ? '意思一' : '意思二', 0, 0, 16, '#12172a', 800); });
    d.box(-250, -14, 110, 28, '#1a2238', 14, C1); d.text('前提里的“它”', -195, 0, 11, C1); d.box(140, -14, 110, 28, '#1a2238', 14, C4); d.text('结论里的“它”', 195, 0, 11, C4);
    d.arrow(-136, 0, -70, 0, C1); d.arrow(70, 0, 136, 0, C4); d.text('同一个词', 0, 84, 11, INK);
  });
  cc('post-hoc', [[0, '#1a1c3a'], [0.7, '#c9766a'], [0.7, '#2a2a24'], [1, '#181814']], function (e, d, A) {   // the cock crows, then the sun comes up
    var u = d.loop(0.2); d.glow(120, 40 - u * 110, 90, '#fff3b0', 0.5); d.dot(120, 40 - u * 110, 24, '#fff3b0');
    d.box(-170, 10, 12, 60, '#6a4a30', 2); d.poly([-180, 12, -150, -4, -140, 14, -150, 26], '#c0392b'); d.dot(-146, -10, 10, '#e9e4d8'); d.poly([-138, -10, -124, -7, -138, -4], C2); d.poly([-150, -20, -146, -30, -142, -20], '#c0392b');
    if (u < 0.3 && !d.R) for (var k = 0; k < 3; k++) d.ctx.strokeStyle = 'rgba(255,255,255,.6)', d.ctx.lineWidth = 2, d.ctx.beginPath(), d.ctx.arc(-126, -8, 14 + k * 10, -0.6, 0.6), d.ctx.stroke();
    d.arrow(-100, -40, 80, -60, A.u > 0.3 ? DIM : C4, 3, [8, 7]); d.text(A.u > 0.3 ? '先后 ≠ 因果' : '所以是它叫出来的？', -10, -74, 11.5, A.u > 0.3 ? C3 : C4);
  });
  cc('slippery-slope', DUSK, function (e, d, A) {   // one step, they say, and down you go — each link less sure than the last
    d.poly([-300, 190, -300, -60, -240, -60, 290, 150, 290, 190], '#3a3048'); for (var k = 0; k < 6; k++) { var x = -200 + k * 78, y = -44 + (x + 240) * 0.396, al = Math.pow(0.7, k); d.alpha(0.3 + al * 0.7, function () { d.box(x - 4, y - 34, 8, 34, INK, 2); }); d.text(Math.round(al * 100) + '%', x + 2, y + 18, 10, 'rgba(255,255,255,' + (0.35 + al * 0.6) + ')'); }
    var u = d.loop(0.16), stop = A.u > 0.3 ? Math.min(u, 0.4) : u, bx = -236 + stop * 500; d.alpha(1 - stop * 0.8, function () { d.dot(bx, -58 + (bx + 240) * 0.396, 13, C4); }); d.text('灾难', 262, 120, 11, 'rgba(255,159,138,.5)');
  });
  cc('appeal-to-authority', NIGHT, function (e, d, A) {   // a crown speaks; the pan for evidence is empty
    d.box(-190, 30, 80, 60, '#5a5f80', 4); d.man(-150, 30, 70, C2, { arms: 0.3, armR: 0.8 }); d.poly([-166, -52, -160, -66, -150, -54, -140, -66, -134, -52], C2); d.bubble(-70, -70, 110, '“我说是，就是”', C2, -1);
    d.scale(120, -20, 0.16 - A.u * 0.3, INK, function () { d.dot(0, 30, 12, C2); }, function () { if (A.u > 0.3) for (var k = 0; k < 3; k++) d.box(-16 + k * 12, 26, 9, 12, C3, 2); }); d.text('谁说的', 30, 96, 10.5, C2); d.text('证据', 210, 96, 10.5, C3);
  });
  cc('hasty-generalization', MOSS, function (e, d, A) {   // three in the hand, and a verdict on the whole field
    for (var k = 0; k < 90; k++) { var x = -280 + (k * 61 % 560), y = -60 + (k * 37 % 190), col = [C1, C2, C4, C5, C3][k % 5]; d.dot(x, y, 5, d.K.rgba(col, 0.55)); }
    d.ring(-200, 40, 46, INK, 3); [[-214, 30], [-190, 50], [-196, 24]].forEach(function (p) { d.dot(p[0], p[1], 7, C4); });
    d.curve(-170, 4, 0, -150, 240, -40, d.K.rgba(C4, 0.5 + A.d * 0.5), 3, [9, 7]); d.bubble(120, -120, 130, '“所以全都是红的”', C4);
    if (A.u > 0.3) for (var j = 0; j < 8; j++) d.ring(-240 + j * 70, -20 + (j % 3) * 60, 16, C3, 2);
  });
  cc('composition-division', NIGHT, function (e, d, A) {   // each brick is light; the wall is not. The team is great; not every player is
    for (var r = 0; r < 5; r++) for (var k = 0; k < 6; k++) d.box(-250 + k * 34 + (r % 2) * 17, 40 - r * 20, 30, 16, '#b9774a', 2);
    d.dot(-266, -90, 5, '#b9774a'); d.text('一块很轻', -214, -90, 11, C1); d.arrow(-150, -90, -110, -66, C4, 2, [4, 4]); d.text('整面墙也轻？', -160, 86, 11, C4);
    for (var j = 0; j < 5; j++) d.man(110 + j * 32, 60, 44, j === 2 ? '#8a93a8' : C2, { arms: 0.5 }); d.star(174, -40, 8, C2); d.text('球队很强', 174, -64, 11, C2); d.text('每个人都强？', 174, 86, 11, C4);
  });
  cc('burden-of-proof-concept', DUSK, function (e, d, A) {   // the claimant carries the weights; until then the default stands
    d.scale(0, -40, 0.2 - A.e * 0.36, INK, function () { d.box(-22, 12, 44, 28, '#8a8f9c', 4); d.text('默认', 0, 26, 10, '#111', 800); }, function () { var n = 1 + Math.round(A.e * 4); for (var k = 0; k < n; k++) d.dot(-18 + k * 9, 32, 6, C2); });
    d.man(210, 110, 60, C2, { arms: 0.3, armR: 0.8 }); d.text('提出主张的人', 210, 130, 10.5, C2); if (A.m > 0.3) { d.arrow(190, 40, -150, 40, C4, 2.4, [6, 6]); d.text('“你证明它不是啊”', 20, 60, 11, C4); }
  });
  cc('modus-tollens', SEA, function (e, d, A) {   // if P then Q. No Q. So no P: the pipe is dry at the far end, so nothing was poured in
    d.box(-240, -50, 90, 90, null, 10, C1); d.text('P', -195, -20, 26, C1, 800); d.box(150, -50, 90, 90, null, 10, C2); d.text('Q', 195, -20, 26, C2, 800);
    d.line([-150, 0, 150, 0], '#8a93a8', 16); d.poly([-12, -14, 14, 0, -12, 14], INK); d.text('没有 Q', 195, 60, 12, C4); var u = d.loop(0.5); d.arrow(120, 86, lerp(120, -150, u), 86, C4, 2.4, [6, 6]); d.text('所以没有 P', -195, 60, 12, C4);
    d.cross(195, 16, 9); d.alpha(0.3 + 0.7 * u, function () { d.cross(-195, 16, 9); });
  });
  cc('validity-soundness', WOOD, function (e, d, A) {   // the arch is built right (valid); whether it stands depends on the ground under it (true premises)
    var c = d.ctx; for (var k = 0; k < 9; k++) { var a0 = Math.PI + k * Math.PI / 9, a1 = a0 + Math.PI / 9 - 0.03; c.beginPath(); c.arc(0, 60, 130, a0, a1); c.arc(0, 60, 90, a1, a0, true); c.closePath(); c.fillStyle = k === 4 ? C2 : '#b9ae98'; c.fill(); }
    d.text('形状对了：有效', 0, -96, 11.5, C1); var rot = A.m > 0.3 || A.e > 0.3; d.box(-140, 60, 50, 60, rot ? '#6a4a3a' : '#8a8f7a', 3); d.box(90, 60, 50, 60, '#8a8f7a', 3); if (rot) d.line([-126, 66, -116, 86, -124, 100, -112, 116], '#1a1010', 2.4);
    d.text(rot ? '前提是假的：不可靠' : '前提也真：可靠', 0, 146, 11.5, rot ? C4 : C3);
  });
  cc('counterexample', NIGHT, function (e, d, A) {   // "all of them are white" — and one that is not
    for (var k = 0; k < 24; k++) { var x = -230 + (k % 8) * 62, y = -50 + Math.floor(k / 8) * 56, bad = k === 13; if (bad) d.glow(x, y, 40, C4, 0.4 + d.osc(3, 0.15)); d.dot(x, y, 16, bad ? '#15151f' : '#f3efe4'); if (bad) d.ring(x, y, 22, C4, 2.4); }
    d.bubble(0, -116, 150, '“所有的都是白的”', A.u > 0.3 || A.e > 0.3 ? C4 : C1); if (A.u > 0.3 || A.e > 0.3) d.line([-70, -116, 70, -116], C4, 2.4);
  });
  cc('tautology', SEA, function (e, d, A) {   // "it rains or it does not": true under every sky, and tells you nothing about the weather
    d.box(-260, -90, 250, 170, '#2a3a5a', 10); d.box(10, -90, 250, 170, '#6fa8d8', 10); for (var k = 0; k < 16; k++) { var x = -244 + (k * 47 % 220), y = -80 + ((k * 31 + (d.R ? 0 : d.t * 120)) % 150); d.line([x, y, x - 3, y + 10], 'rgba(190,210,245,.7)', 1.6); }
    d.dot(190, -40, 22, '#fff3b0'); d.check(-135, 110, 12); d.check(135, 110, 12); d.bubble(0, -128, 150, '“下雨，或者不下雨”', C2); d.text(A.u > 0.3 ? '永远为真 —— 也什么都没说' : '', 0, 150, 11, C5);
  });
  cc('paradox', DUSK, function (e, d, A) {   // every step looks fine; the staircase comes back to where it began
    var P = [[-110, 60], [0, 96], [110, 60], [110, -30], [0, -66], [-110, -30]], u = d.loop(0.12) * 6, i = Math.floor(u), f = u - i;
    for (var k = 0; k < 6; k++) { var a = P[k], b = P[(k + 1) % 6]; d.line([a[0], a[1], b[0], b[1]], k % 2 ? '#8fa8ff' : '#c4a6ff', 16); d.text('↑', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 12, '#12172a', 800); }
    var a2 = P[i % 6], b2 = P[(i + 1) % 6]; d.man(lerp(a2[0], b2[0], f), lerp(a2[1], b2[1], f) - 8, 30, INK, { stride: d.osc(8) }); d.text('每一步都在往上', 0, -110, 11.5, C1); d.text('却回到了原地', 0, 140, 11.5, C4);
  });
  cc('sorites', [[0, '#e9dcc0'], [1, '#c9b48a']], function (e, d, A) {   // take one grain away. Still a heap? And now?
    var n = 60 - d.tick(3, 56), k, row = 0, placed = 0; for (row = 0; placed < n; row++) { var w = 11 - row; if (w < 1) w = 1; for (k = 0; k < w && placed < n; k++, placed++) d.dot(-55 + row * 5.5 + k * 11, 70 - row * 9.5, 5, '#a67c3a'); }
    d.text(n + ' 粒', 0, 110, 13, '#5a4020', 800); d.text(n > 20 ? '是一堆' : n > 6 ? '还算一堆吗？' : '不是一堆了 —— 界线在哪？', 0, -110, 12.5, n > 20 ? '#3a6a3a' : '#a03a2a', 800); d.man(170, 80, 50, '#5a4020', { arms: 0.2, armR: 0.7 });
  });
  cc('necessary-sufficient-concept', NIGHT, function (e, d, A) {   // oxygen is needed for fire, but oxygen alone lights nothing; a match in dry straw is enough
    d.ring(-150, 10, 54, C1, 3, [6, 5]); d.text('O₂', -150, 10, 22, C1, 800); d.text('必要：少了不行', -150, 84, 11, C1); d.text('但光有它不够', -150, 102, 10, DIM);
    var f = d.osc(9, 3); d.poly([110, 60, 150, 60 - 60 - f, 190, 60], '#ff7a2e'); d.poly([128, 60, 150, 26 + f, 172, 60], C2); d.line([90, 62, 210, 62], '#c9a85a', 6); d.text('充分：有它就够', 150, 84, 11, C2); d.arrow(-90, 10, 86, 30, DIM, 2, [5, 6]);
  });

  // ================================================================== EPISTEMOLOGY
  cc('occams-razor', NIGHT, function (e, d, A) {   // the same clock driven by two wheels or by seven: cut what the facts do not need
    d.gear(-60, 20, 34, 10, 0.6, C1); d.gear(-4, 20, 22, 8, -0.9, C1); var cut = Math.max(A.u, A.d); d.alpha(1 - cut * 0.85, function () { [[60, -20, 18], [96, 10, 16], [70, 50, 20], [120, 46, 14], [130, -20, 15]].forEach(function (g, i) { d.gear(g[0], g[1] + cut * 60, g[2], 8, i % 2 ? 1 : -1, C5); }); });
    d.at(40 + d.osc(2, 20), -80, 0.5, function () { d.poly([0, 0, 90, -6, 90, 8, 0, 12], '#cfd6e6'); d.box(-36, -4, 38, 20, '#7a5235', 6); }); d.dot(-170, 20, 22, C2); d.arrow(-144, 20, -100, 20, C2); d.text('同样的结果', -170, 62, 10.5, C2);
    if (A.m > 0.3) d.text('简单 ≠ 一定对', 60, 120, 11.5, C4);
  });
  cc('principle-of-charity', DUSK, function (e, d, A) {   // a smudged note can be read two ways; start with the reading that makes sense
    d.box(-70, -80, 140, 100, '#f3efe4', 6); for (var k = 0; k < 4; k++) d.line([-52, -58 + k * 20, 50 - (k % 2) * 30, -58 + k * 20], 'rgba(60,60,90,.5)', 5);
    d.box(-250, 60, 150, 44, '#2a1a22', 10, C4); d.text('“他根本不讲理”', -175, 82, 11, C4); d.box(100, 60, 150, 44, '#16261e', 10, C3); d.text('“他大概是想说……”', 175, 82, 11, C3);
    d.arrow(-40, 26, -150, 56, d.K.rgba(C4, 0.4), 2, [5, 5]); d.arrow(40, 26, 150, 56, C3, 3 + A.u * 2); d.star(175, 40, 5, C3); if (A.m > 0.3) d.text('宽容 ≠ 替他把错的说成对的', 0, 140, 11, C4);
  });
  cc('analytic-synthetic', NIGHT, function (e, d, A) {   // one is true by the dictionary; the other needs a window
    d.box(-250, -60, 180, 130, '#3a2f5a', 8); d.box(-236, -46, 152, 102, '#f3efe4', 4); d.text('单身汉', -160, -20, 14, '#2a2a3a', 800); d.text('= 未婚的男子', -160, 6, 12, '#2a2a3a'); d.text('分析：看词义就知道', -160, 92, 11, C5);
    d.box(70, -60, 180, 130, '#5a4a3a', 8); d.box(84, -46, 152, 102, '#7fb8e0', 4); d.man(130 + d.osc(1, 10), 50, 44, '#2a3a5a', {}); d.man(190, 50, 50, '#3a2a2a', {}); d.text('综合：得去看世界', 160, 92, 11, C1); d.text('“有些单身汉很高”', 160, -80, 10.5, C1);
  });
  cc('a-priori', WOOD, function (e, d, A) {   // one can be settled in the armchair; the other needs the telescope
    d.box(-240, 30, 110, 60, '#7a4a3a', 12); d.box(-250, -10, 30, 100, '#8a5a46', 8); d.man(-190, 40, 56, INK, { arms: 0.2 }); d.bubble(-160, -70, 110, '2 + 2 = 4', C5, -1); d.text('先验：不必出门', -180, 116, 11, C5);
    d.at(150, 10, -0.5 + d.osc(0.6, 0.1), function () { d.box(-10, -70, 20, 90, '#8a93a8', 4); d.ctx.fillStyle = '#cfe6ff'; d.ctx.beginPath(); d.ctx.ellipse(0, -70, 13, 5, 0, 0, TAU); d.ctx.fill(); }); d.line([150, 10, 130, 90], '#6a7488', 4); d.line([150, 10, 172, 90], '#6a7488', 4); d.star(60, -110, 5, C2); d.star(100, -130, 4, C2); d.text('后验：得去看', 150, 116, 11, C1);
  });
  cc('justified-true-belief', NIGHT, function (e, d, A) {   // believed, true, and with good reason — and still, sometimes, only by luck
    [[-56, -20, C1, '相信'], [56, -20, C3, '为真'], [0, 60, C2, '有理由']].forEach(function (c) { d.dot(c[0], c[1], 92, d.K.rgba(c[2], 0.2)); d.ring(c[0], c[1], 92, c[2], 2); d.text(c[3], c[0] * 2.3, c[1] < 0 ? -96 : 136, 12, c[2]); });
    d.glow(0, 12, 34, '#ffffff', 0.5); d.text('知道', 0, 12, 14, '#fff', 800); if (A.m > 0.3 || A.e > 0.3) { d.ring(0, 12, 26, C4, 2, [4, 4]); d.text('碰巧对的呢？（盖梯尔）', 0, -150, 11, C4); }
  });
  cc('skepticism', DUSK, function (e, d, A) {   // doubt everything that can be doubted; see what is left standing
    [[-200, -40, 50, 60], [-110, 30, 70, 40], [110, -50, 60, 70], [190, 40, 60, 40]].forEach(function (b, i) { d.ctx.setLineDash([5, 5]); d.box(b[0], b[1], b[2], b[3], null, 6, d.K.rgba(INK, 0.35 + d.osc(1.4, 0.15, i))); d.ctx.setLineDash([]); d.text('?', b[0] + b[2] / 2, b[1] + b[3] / 2, 20, DIM, 800); });
    d.glow(0, 20, 70, C2, 0.35 + A.d * 0.3); d.man(0, 80, 76, INK, { arms: 0.2 }); d.text('“我在怀疑” —— 这一点怀疑不掉', 0, 110, 11.5, C2); if (A.m > 0.3) d.text('怀疑是方法，不是终点', 0, -120, 11.5, C4);
  });

  cc('problem-of-induction', [[0, '#1a1c3a'], [0.72, '#c9766a'], [0.72, '#2a2a24'], [1, '#181814']], function (e, d, A) {   // it has risen every day so far
    for (var k = 0; k < 7; k++) { d.dot(-240 + k * 56, -20 - Math.sin(k / 6 * 2.2) * 30, 15, '#fff3b0'); d.check(-240 + k * 56, 30, 6); }
    d.ring(210, -40, 17, '#fff3b0', 2.4, [5, 5]); d.text('?', 210, -40, 18, '#fff3b0', 800); d.text('明天', 210, 30, 11, INK); d.curve(110, -70, 160, -110, 200, -62, C4, 2.4, [6, 6]);
    d.text(A.u > 0.3 ? '凭什么说“以后也会一样”？' : '过去每一天都升起', -60, 110, 12, A.u > 0.3 ? C4 : INK);
  });
  cc('tacit-knowledge', MOSS, function (e, d, A) {   // she can ride; she cannot write down how
    var x = d.R ? 0 : -220 + ((d.t * 50) % 440), s = d.t * 5; [-22, 22].forEach(function (o) { d.ring(x + o, 60, 18, INK, 3); d.line([x + o, 60, x + o + Math.cos(s) * 18, 60 + Math.sin(s) * 18], INK, 1.6); }); d.line([x - 22, 60, x - 2, 32, x + 16, 32, x + 22, 60], INK, 3); d.man(x - 2, 34, 44, C2, { arms: 0.6, lean: 0.3 });
    d.box(150, -110, 100, 120, '#f3efe4', 4); d.text('怎样骑车', 200, -92, 11, '#2a2a3a', 800); for (var k = 0; k < 4; k++) d.line([164, -70 + k * 18, 236, -70 + k * 18], 'rgba(60,60,90,.18)', 3); d.text('写不出来', 200, 30, 11, C4); d.line([-300, 80, 300, 80], '#5a7a5a', 3);
  });
  cc('epistemic-humility', [[0, '#05060e'], [1, '#0c1020']], function (e, d, A) {   // a lamp's circle in the dark: the more it lights, the longer its edge
    var r = 60 + (d.R ? 30 : (Math.sin(d.t * 0.5) * 0.5 + 0.5) * 70); d.glow(0, 10, r * 1.5, '#ffd98a', 0.5); d.dot(0, 10, r, 'rgba(255,217,138,.16)'); d.ring(0, 10, r, C2, 2, [4, 5]);
    d.man(0, 40, 46, INK, { arms: 0.2, armR: 0.7 }); d.dot(14, -6, 5, '#ffd98a'); d.text('我知道的', 0, 70, 10.5, C2); d.text('我不知道的', 210, -110, 11, DIM); d.text('?', -220, 60, 22, DIM); d.text('?', 230, 80, 22, DIM); d.text('?', -180, -100, 22, DIM);
    if (A.m > 0.3) d.text('谦逊 ≠ 什么都不敢说', 0, 150, 11.5, C4);
  });
  cc('humes-fork', NIGHT, function (e, d, A) {   // every claim goes down one of two tines
    d.line([0, 150, 0, 40], INK, 8); d.curve(0, 40, -20, -20, -130, -70, C5, 8); d.curve(0, 40, 20, -20, 130, -70, C1, 8);
    d.poly([-150, -90, -110, -90, -130, -126], C5); d.text('观念的关系', -130, -146, 11.5, C5); d.text('靠定义和逻辑', -130, -50, 10, DIM);
    d.ctx.fillStyle = C1; d.ctx.beginPath(); d.ctx.ellipse(130, -106, 22, 12, 0, 0, TAU); d.ctx.fill(); d.dot(130, -106, 6, '#12172a'); d.text('事实问题', 130, -146, 11.5, C1); d.text('靠经验去看', 130, -50, 10, DIM);
    var u = d.loop(0.3), side = d.tick(0.3, 2) ? 1 : -1; d.dot(u < 0.4 ? 0 : side * (u - 0.4) * 200, 150 - u * 200, 7, '#fff'); if (A.m > 0.3) d.text('两条都走不通的，要小心', 0, 176, 11, C4);
  });
  cc('map-territory', [[0, '#16241c'], [1, '#22382c']], function (e, d, A) {   // the map is neat; the river has moved
    d.curve(-300, 60, -100, 140 + d.osc(0.6, 10), 300, 40, '#4fa8e0', 22); for (var k = 0; k < 6; k++) d.dot(-250 + k * 96, 150 - (k % 2) * 30, 16, '#2f6a3a');
    d.at(0, -70, -0.06, function () { d.box(-120, -60, 240, 120, '#f3ead0', 4); d.line([-110, 20, -30, -10, 40, 14, 110, -20], '#3d7ab0', 4); d.line([-80, -40, 60, -40], 'rgba(60,40,20,.4)', 1.4, [4, 4]); d.text('地图', -90, -46, 10, '#5a4020'); d.cross(60, 0, 6, '#c0392b'); });
    d.arrow(60, -10, 100, 70, d.K.rgba(C4, 0.4 + A.d * 0.6), 2.4, [5, 5]); d.text('地图上的河 ≠ 现在的河', 150, 10, 11, C4, 700, 'left');
  });
  // ================================================================== ETHICS · POLITICS
  cc('is-ought', NIGHT, function (e, d, A) {   // from "is" to "ought" there is a gap; a value has to be laid across it
    d.poly([-300, 190, -300, 20, -70, 20, -50, 190], '#3a4670'); d.poly([300, 190, 300, 20, 70, 20, 50, 190], '#5a3a5a'); d.text('是', -180, -10, 30, C1, 800); d.text('应当', 180, -10, 30, C4, 800);
    var a = Math.max(A.u, A.e); d.alpha(0.2 + a * 0.8, function () { d.box(-74, 12, 148, 12, C2, 3); d.text('价值前提', 0, -8, 11, C2); }); var u = d.loop(0.25), x = -200 + u * (a > 0.3 ? 400 : 150); d.man(x, a > 0.3 || u < 0.9 ? 20 : 20 + (u - 0.9) * 600, 40, INK, { stride: d.osc(8) });
  });
  cc('naturalistic-fallacy', MOSS, function (e, d, A) {   // "it is natural" printed on a label is not the same as "it is good"
    d.poly([-150, 60, -110, -40, -70, 60], '#5a9a4a'); d.poly([-130, 60, -110, 10, -90, 60], '#7fc86a'); d.box(-140, 70, 60, 20, '#f3efe4', 3); d.text('天然', -110, 80, 11, '#2a5a2a', 800);
    d.arrow(-50, 10, 60, 10, d.K.rgba(C4, 0.6), 3, [7, 6]); d.text('所以', 5, -8, 11, C4); d.star(120, 10, 12, C2); d.text('好？', 120, 46, 14, C2, 800); d.dot(-20, 110, 12, '#8a4a8a'); d.poly([-20, 98, -14, 86, -26, 86], '#5a9a4a'); d.text('毒蘑菇也是天然的', 60, 112, 11, C5, 700, 'left');
  });
  cc('categorical-imperative', NIGHT, function (e, d, A) {   // hold the rule up to the mirrors: could everyone act on it? and is anyone only a tool in it?
    d.man(-210, 80, 80, C2, { arms: 0.3, armR: 0.8 }); for (var r = 0; r < 3; r++) for (var k = 0; k < 4; k++) { var x = -70 + k * 64, y = -90 + r * 62, bad = A.m > 0.3 && (r + k) % 2; d.box(x, y, 56, 54, bad ? '#3a2a34' : '#263058', 5, bad ? C4 : '#8fa8ff'); d.alpha(bad ? 0.3 : 0.9, function () { d.man(x + 28, y + 50, 36, C2, { arms: 0.3, armR: 0.8 }); }); }
    d.arrow(-170, 20, -84, 0, DIM, 2, [4, 5]); d.text('人人都照这条准则做', 58, -116, 11.5, C1); d.text('人是目的，不只是工具', 58, 116, 11.5, C3);
  });
  cc('utility', DUSK, function (e, d, A) {   // add up everyone's well-being under each choice; take the greater sum — and look at who paid
    [[-150, [3, 3, 3, 3]], [130, [6, 6, 6, 0]]].forEach(function (o, oi) { var s = 0; o[1].forEach(function (v, i) { s += v; d.box(o[0] - 60 + i * 32, 60 - v * 16, 24, v * 16 + 2, v ? C3 : C4, 3); d.man(o[0] - 48 + i * 32, 100, 26, v ? INK : C4, {}); }); d.text('合计 ' + s, o[0] - 4, -70, 14, oi ? C2 : INK, 800); });
    d.star(126, -100, 7, C2); if (A.m > 0.3) { d.ring(178, 86, 26, C4, 2.4, [4, 4]); d.text('总数最大，但他一无所有', 130, 136, 11, C4); }
  });
  cc('moral-luck', [[0, '#141a2a'], [0.8, '#242c44'], [0.8, '#2a2a2e'], [1, '#18181c']], function (e, d, A) {   // two drivers did the same thing; one road was empty
    [-70, 60].forEach(function (y, i) { d.line([-300, y + 26, 300, y + 26], '#5a6278', 3); var u = d.loop(0.2, i * 0.3), x = -260 + u * 380; d.box(x, y, 60, 22, i ? C4 : C1, 6); d.dot(x + 12, y + 24, 7, '#111'); d.dot(x + 48, y + 24, 7, '#111'); if (i) d.man(170, y + 26, 34, INK, {}); d.text(i ? '有人正好走出来' : '路上没有人', 250, y - 14, 10.5, i ? C4 : C3, 700, 'right'); });
    d.text('同样的疏忽', -200, -110, 12, INK); d.text(A.u > 0.3 ? '我在评判他能控制的，还是运气？' : '', 0, 150, 11, C2);
  });
  cc('trolley-problem', NIGHT, function (e, d, A) {   // five on the main line, one on the branch, and a hand on the lever
    d.line([-300, 40, 300, 40], '#8a93a8', 6); d.curve(-60, 40, 60, 40, 240, -70, '#8a93a8', 6); for (var k = 0; k < 5; k++) d.man(160 + k * 22, 40, 26, C2, {}); d.man(210, -58, 26, '#ff8fb0', {});
    var u = d.loop(0.16); d.box(-280 + u * 180, 18, 44, 20, '#e8566c', 5); d.man(-80, 110, 44, C1, { arms: 0.2, armR: 0.7 }); d.line([-62, 96, -50 + d.osc(1.2, 8), 66], INK, 4); d.dot(-50 + d.osc(1.2, 8), 64, 5, C4);
    d.text('5', 204, 70, 16, C2, 800); d.text('1', 238, -80, 16, '#ff8fb0', 800); if (A.m > 0.3) d.text('它检验原则，不代替现实里的判断', 0, 160, 11, C4);
  });
  cc('veil-of-ignorance', DUSK, function (e, d, A) {   // choose the rules before you are told who you will be
    for (var k = 0; k < 16; k++) { var cx = -40 + k * 9, sw = d.osc(1.4, 3, k * 0.5); d.poly([cx, -150, cx + 9, -150, cx + 9 + sw, 130, cx + sw, 130], k % 2 ? '#4a3a6a' : '#5a4a80'); }
    d.man(-190, 120, 86, INK, { arms: 0.3, armR: 0.6 }); d.box(-208, 44, 36, 10, '#12101e', 5); d.box(-150, 60, 44, 54, '#f3efe4', 3); d.text('规则', -128, 78, 10, '#2a2a3a', 800);
    [[150, 30, 36, C2], [200, 70, 30, C1], [250, 104, 24, C4]].forEach(function (p) { d.box(p[0] - 18, p[1], 36, 130 - p[1], 'rgba(143,168,255,.25)'); d.man(p[0], p[1], p[2], p[3], {}); }); d.text('?', 200, -40, 28, C2, 800); d.text('你会是哪一个', 200, -80, 11, C2);
  });
  cc('harm-principle', [[0, '#8fc8ea'], [0.62, '#dcefe6'], [0.62, '#6aa85a'], [1, '#3a7a3a']], function (e, d, A) {   // my garden is mine; the line is where it crosses the fence
    d.box(-250, -20, 90, 70, '#c98a5a'); d.poly([-262, -20, -205, -64, -148, -20], '#8a4a3a'); d.box(160, -20, 90, 70, '#d9c4a3'); d.poly([148, -20, 205, -64, 262, -20], '#5a6a8a'); d.box(-4, -50, 8, 150, '#f3efe4');
    d.man(-90, 70, 56, '#3a4a6a', { arms: 0.6 }); var over = A.e > 0.3 || A.d > 0.3; for (var k = 0; k < 6; k++) { var u = d.loop(0.15, k / 6); d.dot(-56 + u * (over ? 230 : 46), 30 - u * 70 + Math.sin(u * 9 + k) * 6, 9 + u * 13, 'rgba(90,90,100,' + (1 - u) * 0.6 + ')'); }
    d.man(150, 70, 56, over ? '#8a3a4a' : '#2f7a4a', { arms: over ? 0.9 : 0.3 }); d.text(over ? '伤到了别人' : '只关自己的事', 0, -110, 12, over ? '#a03a3a' : '#1f5a34', 800);
  });
  cc('social-contract-concept', WOOD, function (e, d, A) {   // each lays a freedom on the table and takes a protection from it
    d.glow(0, 0, 200, '#ffcf8a', 0.16); d.ctx.fillStyle = '#8a6240'; d.ctx.beginPath(); d.ctx.ellipse(0, 20, 150, 56, 0, 0, TAU); d.ctx.fill(); d.box(-30, -4, 60, 40, '#f3efe4', 3); d.dot(18, 26, 7, '#e8566c');
    for (var k = 0; k < 5; k++) { var a = -Math.PI + (k + 0.5) * Math.PI / 5, x = Math.cos(a) * 190, y = 10 + Math.sin(a) * 90, u = d.loop(0.3, k * 0.2); d.man(x, y + 20, 50, d.K.PAL[k], { arms: 0.4 }); d.dot(lerp(x, 0, u), lerp(y - 10, 10, u), 4, C4); d.box(lerp(0, x, u) - 4, lerp(20, y, u) - 4, 8, 8, C3, 1); }
    d.text('交出一点自由 ●　换来保护 ■', 0, 120, 11, INK); if (A.m > 0.3) d.text('没有人真的签过字', 0, 150, 11, C4);
  });
  cc('legitimacy-concept', DUSK, function (e, d, A) {   // obeyed because it is thought rightful — not only because of the rope
    var fear = A.m > 0.3; d.line([-40, -200, -40, -60], d.K.rgba('#ff5a50', fear ? 0.9 : 0.2), 2); d.line([40, -200, 40, -60], d.K.rgba('#ff5a50', fear ? 0.9 : 0.2), 2);
    d.box(-70, -30, 140, 14, '#c9a23a', 4); d.box(-44, -100, 88, 70, '#8a3a4a', 10); d.man(0, -30, 56, INK, { arms: 0.3 }); [['传统', C2, -56], ['法理', C1, 0], ['魅力', C5, 56]].forEach(function (l) { d.line([l[2], -16, l[2] * 1.2, 100], fear ? 'rgba(255,255,255,.12)' : l[1], 9); d.text(l[0], l[2] * 1.2, 118, 10.5, fear ? DIM : l[1]); });
    for (var k = 0; k < 5; k++) d.man(150 + k * 22, 110, 30, 'rgba(185,194,214,.7)', { lean: fear ? 0.25 : 0 }); d.text(fear ? '只是害怕' : '认为它有权统治', 196, 60, 11, fear ? C4 : C3);
  });
  cc('separation-of-powers', NIGHT, function (e, d, A) {   // three hands, each holding the next one's wrist
    var P = [[0, -90, C1, '立法'], [-120, 70, C2, '执行'], [120, 70, C4, '裁判']]; P.forEach(function (p, i) { var q = P[(i + 1) % 3]; d.curve(p[0], p[1], (p[0] + q[0]) / 2 * 1.5, (p[1] + q[1]) / 2 * 1.4 + 10, q[0], q[1], d.K.rgba(p[2], 0.8), 4); var u = d.loop(0.3, i / 3); d.dot(lerp(p[0], q[0], u) * (1 + Math.sin(u * Math.PI) * 0.25), lerp(p[1], q[1], u) + Math.sin(u * Math.PI) * 10, 4, '#fff'); });
    P.forEach(function (p) { d.glow(p[0], p[1], 50, p[2], 0.3); d.dot(p[0], p[1], 32, '#12172a'); d.ring(p[0], p[1], 32, p[2], 3); d.text(p[3], p[0], p[1], 14, p[2], 800); }); d.text('互相制约', 0, 20, 11.5, INK);
    if (A.m > 0.3) { d.ring(0, 20, 160, C4, 3, [8, 6]); d.text('合在一只手里', 0, 160, 11, C4); }
  });
  cc('tyranny-of-majority', NIGHT, function (e, d, A) {   // nine hands up; the tenth has rights the count cannot remove
    for (var k = 0; k < 9; k++) d.man(-230 + k * 42, 80, 54, C1, { arms: 0.2, armR: 0.95 }); d.man(220, 80, 54, C4, { arms: 0.2 }); d.text('9', -60, -40, 34, C1, 800); d.text('1', 220, -40, 34, C4, 800);
    var sh = Math.max(A.u, A.d); d.alpha(0.2 + sh * 0.8, function () { d.ring(220, 46, 50, C3, 3); d.text('权利', 220, 116, 11, C3); }); d.arrow(120, 30, 170 - sh * 30, 36, d.K.rgba(C1, 0.7), 4);
  });
  cc('overton-window', DUSK, function (e, d, A) {   // a window on a long wall of ideas; what shows through it counts as sayable — and the window slides
    for (var k = 0; k < 11; k++) d.dot(-250 + k * 50, 20, 9, d.K.mix('#ff7a6a', '#8fd0ff', k / 10)); var x = d.R ? -40 : Math.sin(d.t * 0.4) * 110 - 20;
    d.box(-300, -60, x + 300 - 70, 160, 'rgba(8,10,20,.72)', 0); d.box(x + 70, -60, 300 - x - 70, 160, 'rgba(8,10,20,.72)', 0); d.box(x - 70, -60, 140, 160, null, 6, C2); d.line([x, -60, x, 100], C2, 2); d.text('可以说的', x, -80, 11.5, C2);
    d.text('“极端”', -250, 130, 10.5, DIM); d.text('“极端”', 250, 130, 10.5, DIM); d.arrow(x + 80, 120, x + 120, 120, INK, 2); d.arrow(x - 80, 120, x - 120, 120, INK, 2);
  });
  // ================================================================== SCIENCE
  cc('falsifiability', [[0, '#bfe0f0'], [0.55, '#e6f2ee'], [0.55, '#5fa0c0'], [1, '#2f6a8a']], function (e, d, A) {   // a claim that risks something: one black swan would sink it
    function swan(x, y, col) { d.ctx.fillStyle = d.ctx.strokeStyle = col; d.ctx.beginPath(); d.ctx.ellipse(x, y, 22, 11, 0, 0, TAU); d.ctx.fill(); d.ctx.lineWidth = 6; d.ctx.lineCap = 'round'; d.ctx.beginPath(); d.ctx.moveTo(x + 15, y - 4); d.ctx.bezierCurveTo(x + 30, y - 12, x + 12, y - 26, x + 26, y - 34); d.ctx.stroke(); }
    [-200, -130, -60].forEach(function (x, i) { swan(x, 50 + d.osc(1.4, 2, i), '#fff'); }); d.alpha(0.4 + Math.max(A.e, A.u) * 0.6, function () { swan(150, 50 + d.osc(1.4, 2, 4), '#15151f'); }); d.box(-250, -130, 200, 44, '#fff', 10, '#3a4a6a'); d.text('“天鹅都是白的”', -150, -108, 13, '#2a3a5a');
    d.text('它冒了险：一只黑的就够', 120, -40, 11.5, '#2a3a5a'); if (A.m > 0.3) d.text('可证伪 ≠ 已经被证伪', 0, 140, 11.5, '#ffe9e9');
  });
  cc('paradigm', NIGHT, function (e, d, A) {   // the same drawing: a duck under one way of seeing, a rabbit under the next
    var f = d.R ? 0 : (Math.sin(d.t * 0.5) > 0 ? 1 : 0), k = d.ctx; d.glow(0, 0, 150, f ? C5 : C2, 0.25); k.fillStyle = INK; k.beginPath(); k.ellipse(20, 10, 70, 54, 0, 0, TAU); k.fill(); d.poly([-40, -20, -150, -40, -150, -14, -44, 16], INK); d.poly([-40, 0, -150, 4, -146, 30, -40, 30], INK); d.dot(10, -8, 7, '#12172a');
    d.text(f ? '兔子（耳朵朝左）' : '鸭子（嘴朝左）', 0, 100, 13, f ? C5 : C2, 800); d.text('同一幅画', 0, -100, 11, DIM); d.text('旧范式', -220, 150, 10.5, C2); d.text('新范式', 220, 150, 10.5, C5); d.arrow(-170, 150, 170, 150, DIM, 2, [5, 6]);
  });
  cc('theory-ladenness', DUSK, function (e, d, A) {   // the same sky through two pairs of glasses
    [[-150, C2, '地球不动'], [150, C1, '地球在转']].forEach(function (g, i) { d.box(g[0] - 100, -90, 200, 130, '#141a30', 12, g[1]); d.dot(g[0] + (i ? 0 : -50 + d.loop(0.1) * 100), -40 - (i ? 0 : Math.sin(d.loop(0.1) * Math.PI) * 30), 16, '#fff3b0'); d.line([g[0] - 96, 20, g[0] + 96, 20 + (i ? d.osc(0.6, 8) : 0)], '#3a5a44', 6); d.text('看到：' + (i ? '地平线在下沉' : '太阳在升起'), g[0], 62, 11, g[1]); d.text(g[2], g[0], -110, 11, g[1]); });
    d.man(0, 150, 50, INK, {}); d.ring(-8, 108, 7, INK, 2.4); d.ring(8, 108, 7, INK, 2.4);
  });
  cc('underdetermination', NIGHT, function (e, d, A) {   // the same five points; more than one curve goes through them
    var P = [[-200, 40], [-100, 0], [0, -20], [100, 0], [200, 40]], x; [[C3, function (x) { return -20 + x * x / 660; }], [C4, function (x) { return -20 + x * x / 660 + Math.sin(x * Math.PI / 100) * 34; }], [C5, function (x) { return -20 + x * x / 660 - Math.sin(x * Math.PI / 50) * 20; }]].forEach(function (c, i) { d.ctx.strokeStyle = d.K.rgba(c[0], 0.9); d.ctx.lineWidth = 2.6; d.ctx.setLineDash(i ? [7, 5] : []); d.ctx.beginPath(); for (x = -230; x <= 230; x += 5) d.ctx.lineTo(x, c[1](x)); d.ctx.stroke(); d.ctx.setLineDash([]); });
    P.forEach(function (p) { d.glow(p[0], p[1], 14, '#fff', 0.5); d.dot(p[0], p[1], 6, '#fff'); }); d.text('证据（五个点）都符合', 0, 110, 11.5, INK); if (A.u > 0.3) { d.ring(50, 14, 12, C2, 2.4); d.text('哪里再测一次能分开它们？', 60, -60, 11, C2); }
  });
  cc('correlation-causation', SEA, function (e, d, A) {   // ice-cream and drownings rise together; the sun is behind both
    var u = d.R ? 0.7 : Math.sin(d.t * 0.7) * 0.5 + 0.5; d.glow(0, -110, 60 + u * 40, '#fff3b0', 0.6); d.dot(0, -110, 20 + u * 6, '#fff3b0'); d.text('炎热', 0, -150, 11, C2);
    d.box(-190, 80 - u * 80, 50, u * 80 + 4, '#ff8fb0', 4); d.text('冰淇淋', -165, 104, 11, '#ff8fb0'); d.box(140, 80 - u * 70, 50, u * 70 + 4, C1, 4); d.text('溺水', 165, 104, 11, C1);
    d.arrow(-130, 40, 126, 40, d.K.rgba(C4, A.u > 0.3 ? 0.2 : 0.8), 3, [8, 6]); d.text('?', 0, 26, 16, C4, 800); d.alpha(0.3 + Math.max(A.u, A.d) * 0.7, function () { d.arrow(-20, -84, -150, -6, C2, 2.4); d.arrow(20, -84, 150, -6, C2, 2.4); });
  });
  cc('confounder', NIGHT, function (e, d, A) {   // something off-stage pulls both strings
    d.dot(-150, 60, 34, '#12172a'); d.ring(-150, 60, 34, C1, 3); d.text('A', -150, 60, 22, C1, 800); d.dot(150, 60, 34, '#12172a'); d.ring(150, 60, 34, C2, 3); d.text('B', 150, 60, 22, C2, 800); d.arrow(-110, 60, 110, 60, DIM, 3, [7, 6]);
    var a = 0.35 + Math.max(A.d, A.u) * 0.65, w = d.osc(2, 6); d.alpha(a, function () { d.glow(0, -100, 50, C5, 0.5); d.dot(0, -100, 26, C5); d.text('C', 0, -100, 18, '#12172a', 800); d.line([-12, -78, -150, 26 + w], C5, 2); d.line([12, -78, 150, 26 + w], C5, 2); d.text('藏着的因素', 0, -140, 11, C5); });
  });
  cc('regression-to-mean', MOSS, function (e, d, A) {   // an unusually good day is mostly followed by an ordinary one — nothing was done
    d.line([-260, 20, 260, 20], DIM, 1.6, [6, 6]); d.text('平常水平', 266, 20, 10, DIM, 600, 'right'); var Y = [10, 30, -4, 24, -96, 8, 26, -2, 90, 14, 6], k; for (k = 0; k < Y.length; k++) { var x = -240 + k * 48; if (k) d.line([x - 48, Y[k - 1], x, Y[k]], d.K.rgba(INK, 0.5), 2); d.dot(x, Y[k], k === 4 ? 9 : k === 8 ? 9 : 5, k === 4 ? C3 : k === 8 ? C4 : INK); }
    d.text('特别好', -48, -116, 11, C3); d.text('特别差', 144, 112, 11, C4); d.arrow(-40, -80, 0, -6, C2, 2, [4, 4]); d.arrow(152, 76, 190, 26, C2, 2, [4, 4]); if (A.m > 0.3) d.text('“批评真管用”？它本来就会回来', 0, 160, 11, C4);
  });

  // END CONCEPTS
  root.MinestConceptFigures = { ids: ids, has: function (id) { return ids.indexOf(id) >= 0; } };
})(typeof window !== 'undefined' ? window : this);
