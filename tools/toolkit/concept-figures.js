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
  var X = {};   // a concept's own answers to its four points, drawn over its scene (filled in at the end of this file)
  function cc(id, bg, draw0, at) {
    ids.push(id);
    var draw = function (e, d, A) { draw0(e, d, A); if (X[id] && (A.d || A.e || A.u || A.m)) X[id](e, d, A); };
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
      /* What every concept's picture does when one of its four points is chosen — on top of whatever the scene itself does:
           definition  the whole thing is bracketed and slows down, so it can be looked at as one thing
           example     the scene starts again from the beginning: the example is played once more
           use         a glass passes over the scene (it follows the pointer)
           misuse      the scene runs too fast, shakes, and is stamped — the idea pushed further than it goes
         The four points stand at the edges of what the scene draws (measured once), not at the corners of the stage. */
      var clock = 0, bb = null, zero = { d: 0, e: 0, u: 0, m: 0 }, COL = ['#8fd0ff', '#9bffb4', '#ffd166', '#ff9f8a'];
      function place(e) {
        var b = at ? null : (FX.measure ? FX.measure(st, ctx, function () { draw(e, d, zero); }) : null);
        bb = b ? [Math.max(-286, b[0]), Math.max(-150, b[1]), Math.min(286, b[2]), Math.min(150, b[3])] : [-210, -120, 210, 120];
        if (at) return;
        var cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, P = [[cx, Math.max(-176, bb[1] - 22), -1], [Math.max(-286, bb[0] - 24), cy, 1], [Math.min(286, bb[2] + 24), cy, 1], [cx, Math.min(172, bb[3] + 24), 1]];
        PARTS.forEach(function (p, i) { var s2 = e.by[p]; s2.x = P[i][0]; s2.y = P[i][1]; s2.lx = P[i][0]; s2.ly = P[i][1] + P[i][2] * 20; });
      }
      return F(st, ctx, K, {
        bounds: [-312, -200, 312, 200], hint: 'Tap a point: what it is · an example · the question it asks · how it goes wrong',
        spots: PARTS.map(function (p, i) { return { id: p, x: pos[i][0], y: pos[i][1], ly: pos[i][1] + (pos[i][1] < -60 ? -22 : 22), r: 30, max: 14, col: COL[i] }; }),
        backdrop: function (w, h) { sky(ctx, w, h, bg); },
        update: function (dt, e) { if (!R) clock += dt * (1 - 0.65 * e.act.definition + 1.6 * e.act.misuse); },
        onSelect: function (id) { if (id === 'example' && !R) clock = 0; },
        draw: function (e) {
          var A = { d: e.act.definition, e: e.act.example, u: e.act.use, m: e.act.misuse };
          if (st.opt.bare) { d.t = e.t; draw(e, d, zero); return; }
          if (!bb) { d.t = e.t; place(e); }
          d.t = R ? 0 : clock;
          var x0 = bb[0] - 12, y0 = bb[1] - 10, x1 = bb[2] + 12, y1 = bb[3] + 10, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
          ctx.save();
          if (A.m > 0.02 && !R) { ctx.translate(cx, cy); ctx.rotate(Math.sin(clock * 11) * 0.006 * A.m); ctx.translate(-cx + Math.sin(clock * 37) * 1.6 * A.m, -cy + Math.cos(clock * 29) * 1.2 * A.m); }
          draw(e, d, A);
          ctx.restore();
          if (A.d > 0.02) {   // the whole of it, bracketed
            ctx.globalAlpha = A.d; ctx.strokeStyle = COL[0]; ctx.lineWidth = 2; ctx.setLineDash([9, 7]); ctx.lineDashOffset = R ? 0 : -e.t * 14; st.rr(x0, y0, x1 - x0, y1 - y0, 16); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
            ctx.lineWidth = 4; [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(function (c) { ctx.beginPath(); ctx.moveTo(c[0] + c[2] * 22, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * 22); ctx.stroke(); }); ctx.globalAlpha = 1;
          }
          if (A.e > 0.02) {   // played again: a small dial that fills as the example runs
            var ex = x0 + 16, ey = y0 + 16; ctx.globalAlpha = A.e; ctx.fillStyle = 'rgba(10,14,26,.8)'; ctx.beginPath(); ctx.arc(ex, ey, 13, 0, TAU); ctx.fill(); ctx.strokeStyle = COL[1]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ex, ey, 13, -Math.PI / 2, -Math.PI / 2 + TAU * (R ? 1 : (clock % 5) / 5)); ctx.stroke();
            ctx.fillStyle = COL[1]; ctx.beginPath(); ctx.moveTo(ex - 4, ey - 6); ctx.lineTo(ex + 7, ey); ctx.lineTo(ex - 4, ey + 6); ctx.fill(); ctx.globalAlpha = 1;
          }
          if (A.u > 0.04) {   // the glass: the scene, larger, under it
            var inside = st.ptr.on && st.ptr.x > x0 - 30 && st.ptr.x < x1 + 30 && st.ptr.y > y0 - 30 && st.ptr.y < y1 + 30, lx = inside ? st.ptr.x : cx + Math.sin(R ? 0.6 : e.t * 0.7) * (x1 - x0) * 0.32, ly = inside ? st.ptr.y : cy + Math.sin(R ? 0.3 : e.t * 1.1) * (y1 - y0) * 0.14, lr = 54 * (0.5 + 0.5 * A.u);
            ctx.fillStyle = 'rgba(255,209,102,.08)'; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, TAU); ctx.fill();   // a clear glass: the scene shows through it
            ctx.strokeStyle = COL[2]; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, TAU); ctx.stroke(); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lx + lr * 0.72, ly + lr * 0.72); ctx.lineTo(lx + lr * 1.25, ly + lr * 1.25); ctx.stroke();
            ctx.fillStyle = COL[2]; ctx.font = '800 15px ' + K.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', lx + lr * 0.72, ly - lr * 0.84);
          }
          if (A.m > 0.02) {   // pushed too far
            ctx.globalAlpha = A.m; ctx.fillStyle = 'rgba(255,70,56,.09)'; st.rr(x0, y0, x1 - x0, y1 - y0, 16); ctx.fill();
            ctx.save(); ctx.translate(x1 - 34, y0 + 24); ctx.rotate(-0.2); ctx.strokeStyle = COL[3]; ctx.lineWidth = 2.6; st.rr(-30, -14, 60, 28, 6); ctx.stroke(); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-9, -7); ctx.lineTo(9, 7); ctx.moveTo(9, -7); ctx.lineTo(-9, 7); ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1;
          }
        }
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

  cc('survivorship-bias', SEA, function (e, d, A) {   // the planes that came back show where a plane can be hit and still come back
    function plane(x, y, a, holes) { d.alpha(a, function () { d.ctx.fillStyle = '#b9c2d6'; d.ctx.beginPath(); d.ctx.ellipse(x, y, 70, 13, 0, 0, TAU); d.ctx.fill(); d.poly([x - 20, y, x + 10, y - 60, x + 26, y - 60, x + 14, y], '#b9c2d6'); d.poly([x - 20, y, x + 10, y + 60, x + 26, y + 60, x + 14, y], '#b9c2d6'); d.poly([x - 66, y, x - 56, y - 22, x - 46, y], '#b9c2d6'); holes.forEach(function (h) { d.dot(x + h[0], y + h[1], 4, C4); }); }); }
    plane(-130, 0, 1, [[10, -40], [18, -30], [12, 44], [-54, -8], [20, 36], [4, -50]]); d.text('飞回来的', -130, 90, 11.5, INK); var a = 0.2 + Math.max(A.u, A.d) * 0.8; plane(150, 0, a * 0.7, [[40, 0], [50, -4], [30, 4], [-10, 0]]); d.text('没回来的 —— 看不见', 150, 90, 11.5, d.K.rgba(C4, a));
    if (A.u > 0.3) d.text('该加固的，是没有弹孔的地方', 0, -110, 12, C2);
  });
  cc('selection-bias', NIGHT, function (e, d, A) {   // the net only reaches one corner of the pond
    for (var k = 0; k < 70; k++) { var x = -280 + (k * 61 % 560), y = -90 + (k * 37 % 200), red = x > 100; d.dot(x, y, 5, red ? C4 : C1); }
    d.ring(200, 10, 76, INK, 3); d.line([200, 86, 240, 170], INK, 4); d.text('样本：全是红的', 200, -86, 11.5, C4); d.text('总体：大多是蓝的', -130, -124, 11.5, C1); if (A.u > 0.3) d.text('谁没机会被选进来？', -90, 150, 11.5, C2);
  });
  cc('hawthorne-effect', WOOD, function (e, d, A) {   // the bench speeds up when the clipboard walks in
    var watched = d.R ? 1 : (Math.sin(d.t * 0.6) > 0 ? 1 : 0), sp = watched ? 9 : 3; for (var k = 0; k < 3; k++) { d.box(-220 + k * 110, 50, 80, 8, '#6a4a30'); d.man(-180 + k * 110, 110, 56, C2, { arms: 0.5 + d.osc(sp, 0.25, k) }); }
    d.alpha(watched ? 1 : 0.15, function () { d.man(210, 110, 70, C1, { arms: 0.2, armR: 0.5 }); d.box(222, 50, 22, 28, '#f3efe4', 2); d.ctx.fillStyle = C1; d.ctx.beginPath(); d.ctx.ellipse(210, -40, 30, 16, 0, 0, TAU); d.ctx.fill(); d.dot(210, -40, 8, '#12172a'); });
    d.text(watched ? '有人在看：干得更快' : '没人看：平常的样子', -70, -80, 12.5, watched ? C1 : INK);
  });
  cc('operationalization', NIGHT, function (e, d, A) {   // a cloud of a word, poured into something with marks on it
    d.ctx.fillStyle = 'rgba(196,166,255,.35)'; [[-190, -30, 60], [-150, -50, 50], [-120, -24, 54]].forEach(function (c) { d.ctx.beginPath(); d.ctx.arc(c[0], c[1] + d.osc(1, 3, c[0]), c[2] * 0.7, 0, TAU); d.ctx.fill(); }); d.text('“压力”', -156, -30, 15, '#e6dcff', 800);
    d.arrow(-80, -20, 60, -20, INK, 3); d.box(110, -90, 30, 170, null, 6, INK); var h = 60 + d.osc(0.8, 30); d.box(113, 77 - h, 24, h, C3, 3); for (var k = 0; k <= 5; k++) { d.line([140, 76 - k * 32, 152, 76 - k * 32], INK, 1.6); d.text(String(k * 2), 166, 76 - k * 32, 10, INK); }
    d.text('问卷得分', 126, 104, 11, C3); if (A.m > 0.3) d.text('量到的只是它的一面', -60, 130, 11.5, C4);
  });
  cc('validity-reliability', NIGHT, function (e, d, A) {   // tight but off-centre: steady, and wrong. Tight and on the mark: both
    [[-150, [[30, -30], [34, -24], [26, -26], [32, -34], [28, -22]], '稳定，但打偏：有信度，没效度', C4], [150, [[2, -2], [-4, 3], [3, 4], [-2, -4], [0, 1]], '又稳又准：信度、效度都有', C3]].forEach(function (g) { [70, 48, 26].forEach(function (r, i) { d.dot(g[0], 0, r, i % 2 ? '#e9e4d8' : '#e8566c'); }); d.dot(g[0], 0, 8, C2); g[1].forEach(function (p, i) { var on = d.R || d.loop(0.25) * 6 > i; if (on) d.dot(g[0] + p[0], p[1], 5, '#12172a'); }); d.text(g[2], g[0], 104, 10.5, g[3]); });
  });
  cc('unfalsifiable-ad-hoc', DUSK, function (e, d, A) {   // every time the test fails, another patch goes on the claim
    var n = d.R ? 4 : 1 + d.tick(0.7, 6); d.dot(0, 0, 60, '#3a4670'); d.text('主张', 0, 0, 14, INK, 800); for (var k = 0; k < n; k++) { var a = k * 1.1 - 1; d.at(Math.cos(a) * 52, Math.sin(a) * 52, a, function () { d.box(-20, -14, 40, 28, '#c9a85a', 3, '#5a4020'); }); }
    d.arrow(-240, -60, -80, -20, C4, 3); d.text('检验没通过', -220, -84, 11, C4); d.text('又添一个借口 × ' + n, 0, 104, 12, '#e6c878'); if (A.u > 0.3) d.text('这样的话，什么结果会算它错？', 0, 140, 11.5, C2);
  });
  cc('goodharts-law', NIGHT, function (e, d, A) {   // the dial reads full; the thing it was meant to track has not moved
    d.ctx.fillStyle = '#1a2238'; d.ctx.beginPath(); d.ctx.arc(-130, 30, 80, Math.PI, 0); d.ctx.fill(); d.ring(-130, 30, 80, C2, 3); var g = d.R ? 0.9 : 0.5 + Math.sin(d.t * 0.6) * 0.45, a = Math.PI + g * Math.PI; d.line([-130, 30, -130 + Math.cos(a) * 66, 30 + Math.sin(a) * 66], C2, 4); d.text('指标', -130, 60, 12, C2); d.star(-56, -50, 6, C2);
    d.box(100, -70, 60, 150, null, 8, INK); d.box(104, 40, 52, 36, C1, 4); d.text('真正想要的', 130, 100, 11, C1); d.arrow(-40, 10, 86, 10, d.K.rgba(C4, 0.7), 2.4, [6, 6]); d.cross(24, 10, 8);
    d.text('指标成了目标，就不再反映它了', 0, 150, 11.5, INK);
  });
  cc('social-construction', WOOD, function (e, d, A) {   // a slip of paper is money for as long as everyone goes on treating it so
    var bel = d.R ? 1 : 0.5 + Math.sin(d.t * 0.5) * 0.5; d.glow(0, 0, 80 + bel * 40, C3, 0.15 + bel * 0.35); d.box(-60, -32, 120, 64, d.K.mix('#b9b2a4', '#7fc86a', bel), 6, '#2a5a2a'); d.text(bel > 0.5 ? '100' : '纸', 0, 0, 22, '#1a3a1a', 800);
    for (var k = 0; k < 8; k++) { var a = k * TAU / 8, x = Math.cos(a) * 200, y = Math.sin(a) * 110 + 20; d.man(x, y + 20, 40, d.K.rgba(INK, 0.4 + bel * 0.6), { arms: 0.3 }); d.line([x * 0.82, y * 0.82, x * 0.4, y * 0.4], d.K.rgba(C3, bel * 0.7), 1.6, [3, 5]); }
    d.text(bel > 0.5 ? '大家都当它是钱' : '没人认，它就是纸', 0, -130, 12, bel > 0.5 ? C3 : INK); if (A.m > 0.3) d.text('“建构的” ≠ “假的”', 0, 170, 11.5, C4);
  });
  cc('emic-etic', NIGHT, function (e, d, A) {   // the same dance, told from inside the circle and from the balcony
    for (var k = 0; k < 7; k++) { var a = k * TAU / 7 + (d.R ? 0 : d.t * 0.4); d.man(-110 + Math.cos(a) * 70, 40 + Math.sin(a) * 34, 40, C2, { arms: 0.9 }); } d.bubble(-110, -70, 120, '“这是在祈雨”', C2);
    d.box(100, -60, 160, 10, '#5a6278'); d.man(180, -60, 50, C1, { arms: 0.2, armR: 0.5 }); d.box(196, -110, 24, 30, '#f3efe4', 2); d.bubble(180, -140, 130, '“一种集体仪式”', C1); d.text('主位：局内人的话', -110, 110, 11, C2); d.text('客位：观察者的范畴', 180, 0, 11, C1);
  });
  cc('thick-description', DUSK, function (e, d, A) {   // the same closed eyelid: a twitch, or a wink — the difference is everything around it
    var w = d.R ? 1 : (Math.sin(d.t * 2) > 0.6 ? 1 : 0); [[-150, '薄：眼皮动了一下', DIM, 0], [150, '厚：他在对朋友使眼色', C2, 1]].forEach(function (f) { d.dot(f[0], -10, 56, '#e8b796'); d.dot(f[0] - 20, -20, 6, '#12172a'); if (w) d.line([f[0] + 12, -20, f[0] + 28, -20], '#12172a', 4); else d.dot(f[0] + 20, -20, 6, '#12172a'); d.curve(f[0] - 18, 14, f[0], 26, f[0] + 18, 14, '#12172a', 3); d.text(f[1], f[0], 80, 11, f[2]);
      if (f[3]) { d.man(f[0] + 110, 60, 40, C1, { arms: 0.6 }); d.line([f[0] + 40, -20, f[0] + 96, 10], C2, 1.6, [4, 4]); d.text('朋友 · 玩笑 · 约定', f[0], 100, 10, C2); } });
  });
  // ================================================================== ECONOMICS
  cc('tragedy-of-commons', [[0, '#8fc8ea'], [0.4, '#dcefe6'], [0.4, '#7fb86a'], [1, '#4a8a44']], function (e, d, A) {   // one more sheep each, and the grass goes
    var n = d.R ? 14 : 4 + d.tick(0.8, 14), g = 1 - n / 20; d.ctx.fillStyle = d.K.mix('#b0a060', '#5fb85a', g); d.ctx.beginPath(); d.ctx.ellipse(0, 50, 220, 90, 0, 0, TAU); d.ctx.fill();
    for (var k = 0; k < n; k++) { var x = -170 + (k * 83 % 340), y = 0 + (k * 47 % 100); d.ctx.fillStyle = '#f7f7f2'; d.ctx.beginPath(); d.ctx.ellipse(x, y, 11, 8, 0, 0, TAU); d.ctx.fill(); d.dot(x + 10, y - 2, 4, '#2a2a2a'); }
    d.text(n + ' 只羊', 0, -110, 14, '#2a3a2a', 800); d.text('每人多放一只：好处归自己，代价大家分', 0, 170, 11, '#fff'); if (A.m > 0.3) d.text('不是注定的：规则能守住它', 0, -140, 11, '#1f5a34');
  });
  cc('public-good', [[0, '#0e1830'], [0.7, '#1c3050'], [0.7, '#143a54'], [1, '#0a2034']], function (e, d, A) {   // a lighthouse: one more ship costs nothing, and no ship can be shut out
    d.poly([-30, 60, -18, -70, 18, -70, 30, 60], '#e9e4d8'); d.box(-22, -96, 44, 26, '#2a2f55'); var a = d.R ? 0.4 : d.t * 0.8; d.poly([0, -84, Math.cos(a) * 320, -84 + Math.sin(a) * 110, Math.cos(a + 0.22) * 320, -84 + Math.sin(a + 0.22) * 110], 'rgba(255,243,196,.3)'); d.glow(0, -84, 30, '#fff3c4', 0.8);
    [[-200, 90], [150, 110], [230, 70]].forEach(function (s, i) { d.poly([s[0] - 24, s[1], s[0] + 24, s[1], s[0] + 16, s[1] + 12, s[0] - 16, s[1] + 12], '#8a5a3a'); d.poly([s[0], s[1] - 2, s[0], s[1] - 30, s[0] + 18, s[1] - 2], INK); }); d.text('谁都能用，用了也不少', 0, 150, 11.5, INK); d.text('那谁来付钱？', 0, 172, 11, C4);
  });
  cc('free-rider-concept', SEA, function (e, d, A) {   // the boat moves on four oars; the fifth seat rides
    var bx = d.R ? 0 : -60 + ((d.t * 18) % 120); d.poly([bx - 120, 10, bx + 130, 10, bx + 96, 46, bx - 90, 46], '#8a5a3a'); for (var k = 0; k < 5; k++) { var x = bx - 84 + k * 42, row = k !== 2, sw = row ? d.osc(4) : 0; d.man(x, 12, 32, row ? C3 : C4, { arms: row ? 0.5 : 0.1, lean: row ? sw * 0.2 : -0.3 }); if (row) d.line([x, 4, x - 8 + sw * 14, 64], INK, 2.4); }
    d.text('搭便车', bx, -50, 11.5, C4); d.arrow(bx, -40, bx, -24, C4, 2); if (A.e > 0.3 || A.d > 0.3) d.text('人人都这样，船就不动了', 0, 130, 11.5, INK);
  });
  cc('externality', DUSK, function (e, d, A) {   // a deal between two; the smoke lands on a third who was not at the table
    d.man(-210, 100, 56, C1, { arms: 0.2, armR: 0.6 }); d.man(-130, 100, 56, C2, { arms: 0.6, armR: 0.2 }); d.dot(-170, 68, 7, C3); d.box(-186, -10, 30, 70, '#5a5a66'); d.box(88, 20, 10, 90, '#5a4a3a');
    for (var k = 0; k < 7; k++) { var u = d.loop(0.14, k / 7); d.dot(-170 + u * 380, -14 - Math.sin(u * Math.PI) * 60, 9 + u * 12, 'rgba(130,130,140,' + (1 - u) * 0.7 + ')'); } d.man(210, 100, 56, C4, { lean: 0.15 }); d.text('没参与，却在承担', 210, 126, 11, C4);
  });
  cc('rent-seeking', WOOD, function (e, d, A) {   // nobody is baking; everyone is elbowing for a bigger slice of the same pie
    var a0 = -Math.PI / 2, W = [0.5, 0.2, 0.18, 0.12], sh = d.osc(1.2, 0.05); W = [W[0] + sh, W[1] - sh / 3, W[2] - sh / 3, W[3] - sh / 3]; W.forEach(function (w, i) { d.ctx.fillStyle = d.K.PAL[i + 1]; d.ctx.beginPath(); d.ctx.moveTo(0, 0); d.ctx.arc(0, 0, 80, a0, a0 + w * TAU); d.ctx.fill(); a0 += w * TAU; });
    d.ring(0, 0, 80, INK, 3); for (var k = 0; k < 4; k++) { var a = k * TAU / 4 + 0.6; d.man(Math.cos(a) * 150, Math.sin(a) * 96 + 30, 44, d.K.PAL[k + 1], { arms: 0.8, lean: -Math.cos(a) * 0.3 }); } d.text('饼没有变大', 0, 120, 12, C4); d.box(196, -110, 50, 30, '#3a3a44', 4); d.text('没人在烤', 221, -70, 10.5, DIM);
  });
  cc('principal-agent-concept', NIGHT, function (e, d, A) {   // the job is done behind a wall; you see it through one small window
    d.box(-14, -160, 28, 340, '#3a4058', 0); d.box(-12, -22, 24, 44, '#0c0e18', 4, C1); d.man(-200, 104, 86, C1, { arms: 0.3 }); d.text('委托人', -200, 126, 11, C1); d.poly([-180, 24, -12, -22, -12, 22], 'rgba(143,208,255,.3)');
    d.man(130, 104, 86, C4, { arms: 0.5 + d.osc(4, 0.2) }); d.text('代理人', 130, 126, 11, C4); d.bubble(190, -70, 110, '我想要的是……', C4, -1); d.text('信息更多，利益不同', 150, -110, 10.5, DIM);
  });
  cc('moral-hazard', DUSK, function (e, d, A) {   // with a net under the wire that someone else pays for, the walker tries the somersault
    d.line([-260, -40, 260, -40], INK, 3); var net = !(A.u > 0.3), x = d.R ? 0 : Math.sin(d.t * 0.8) * 150; d.at(x, -40, net ? d.osc(3, 0.5) : 0, function () { d.man(0, 0, 60, C2, { arms: 0.9 }); }); d.line([x - 60, -72, x + 60, -72], C2, 2);
    if (net) { for (var k = 0; k < 12; k++) d.line([-240 + k * 40, 90, -220 + k * 40, 110, -200 + k * 40, 90], C1, 1.6); d.line([-240, 90, 240, 90], C1, 2.4); d.text('安全网（别人出钱）', 0, 136, 11.5, C1); d.text('于是冒更大的险', 0, -130, 12, C4); } else d.text('后果自己担：走得小心', 0, -130, 12, C3);
  });
  cc('adverse-selection', NIGHT, function (e, d, A) {   // the buyer cannot tell good from bad, pays the middle price, and the good ones leave
    var gone = d.R ? 2 : d.tick(0.5, 4); for (var k = 0; k < 6; k++) { var good = k % 2 === 0, x = -220 + k * 76, away = good && k / 2 < gone; d.alpha(away ? 0.15 : 1, function () { d.box(x, 10 - (away ? 60 : 0), 60, 26, good ? C3 : C4, 8); d.dot(x + 14, 38 - (away ? 60 : 0), 8, '#111'); d.dot(x + 46, 38 - (away ? 60 : 0), 8, '#111'); }); }
    d.man(0, 150, 50, INK, { arms: 0.5 }); d.text('分不清好坏 → 只肯出中间价', 0, -70, 12, INK); d.text('好车退出，剩下的越来越差', 0, -100, 11.5, C4); d.text('好', -260, -30, 10, C3); d.text('差', -230, -30, 10, C4);
  });
  cc('opportunity-cost-concept', DUSK, function (e, d, A) {   // the price tag is what you pay; the shadow is the best thing you gave up
    d.glow(-200, -120, 80, '#fff3b0', 0.5); d.dot(-200, -120, 16, '#fff3b0'); d.poly([-70, 70, -10, 70, 150, 104, 60, 104], 'rgba(0,0,0,.45)'); d.at(96, 90, 0, function () { d.ctx.scale(1.6, 0.35); d.alpha(0.5 + Math.max(A.d, A.u) * 0.5, function () { d.dot(0, 0, 22, '#0a0a12'); }); });
    d.box(-76, -50, 72, 120, '#e8566c', 6); d.box(-44, -50, 8, 120, C2, 0); d.box(-76, 4, 72, 8, C2, 0); d.at(0, -54, 0.3, function () { d.box(0, 0, 34, 20, '#f3efe4', 3); d.text('$', 17, 10, 12, '#2a2a3a', 800); }); d.text('放弃的最好那一个', 110, 130, 11.5, C1);
  });
  cc('sunk-cost', SEA, function (e, d, A) {   // the coins already at the bottom of the well do not come back by throwing in more
    d.box(-70, -20, 140, 190, '#12202e', 0); d.box(-84, -30, 28, 200, '#8a8f9c', 0); d.box(56, -30, 28, 200, '#8a8f9c', 0); for (var k = 0; k < 9; k++) d.dot(-44 + (k % 5) * 22, 150 - Math.floor(k / 5) * 12, 8, 'rgba(255,209,102,.45)');
    var more = !(A.u > 0.3), u = d.loop(0.5); if (more) d.dot(0, -60 + u * 180, 8, C2); d.man(-170, 20, 60, INK, { arms: 0.2, armR: more ? 0.8 : 0.2 }); d.bubble(-170, -80, 150, more ? '“都投这么多了……”' : '“从现在起，哪个更好？”', more ? C4 : C3);
    d.arrow(120, 20, 240, 20, more ? DIM : C3, 3); d.text('往前看', 180, 44, 11, more ? DIM : C3);
  });
  cc('comparative-advantage', MOSS, function (e, d, A) {   // she is better at both; each still does what costs them least, and both end with more
    [[-150, C2, '甲：两样都更快', [5, 4]], [150, C1, '乙：两样都慢', [2, 3]]].forEach(function (p, i) { d.man(p[0], 60, 60, p[1], { arms: 0.5 }); d.text(p[2], p[0], 86, 11, p[1]); var sp = Math.max(A.u, A.e) > 0.3; for (var k = 0; k < p[3][0] + (sp && !i ? 4 : sp ? -2 : 0); k++) d.box(p[0] - 46 + k * 11, -40, 9, 14, '#d9a05a', 2); for (var j = 0; j < p[3][1] + (sp && i ? 4 : sp ? -4 : 0); j++) d.dot(p[0] - 40 + j * 11, -70, 5, '#7fd4ff'); });
    d.arrow(-80, -34, 80, -34, '#d9a05a', 2.4); d.arrow(80, -70, -80, -70, '#7fd4ff', 2.4); d.text('各做自己机会成本最低的，再交换', 0, 130, 11.5, C3);
  });
  cc('invisible-hand', WOOD, function (e, d, A) {   // each stall-keeper minds his own till; the square gets fed — under some conditions
    for (var k = 0; k < 4; k++) { var x = -210 + k * 140; d.box(x - 40, 10, 80, 50, '#8a5a3a'); d.poly([x - 48, 10, x + 48, 10, x + 40, -16, x - 40, -16], d.K.PAL[k + 1]); d.man(x, 100, 40, INK, { arms: 0.4 }); var u = d.loop(0.3, k / 4); d.dot(lerp(x, x + 140 * (k < 3 ? 1 : -3), u), 80 - Math.sin(u * Math.PI) * 30, 4, C2); }
    d.alpha(0.25 + A.d * 0.4, function () { d.ctx.fillStyle = '#fff'; d.ctx.beginPath(); d.ctx.ellipse(0, -100, 60, 22, 0, 0, TAU); d.ctx.fill(); for (var j = 0; j < 4; j++) d.box(-40 + j * 22, -90, 14, 40, '#fff', 7); }); if (A.m > 0.3) d.text('有外部性、垄断、信息不对称时，它会失灵', 0, 150, 11, C4);
  });
  cc('creative-destruction', DUSK, function (e, d, A) {   // the new shop's light goes on; the old one's goes out
    var u = d.R ? 0.6 : Math.sin(d.t * 0.5) * 0.5 + 0.5; d.alpha(1 - u * 0.75, function () { d.box(-230, -30, 150, 120, '#6a5a4a'); d.poly([-244, -30, -155, -80, -66, -30], '#4a3a2e'); d.box(-200, 0, 30, 30, d.K.mix('#ffd98a', '#222', u)); d.text('马车行', -155, 110, 11, INK); });
    d.alpha(0.25 + u * 0.75, function () { d.box(80, -50, 160, 140, '#3a4a6a'); d.box(100, -30, 40, 40, d.K.mix('#222', '#bfe3ff', u)); d.box(170, -30, 40, 40, d.K.mix('#222', '#bfe3ff', u)); d.text('汽车厂', 160, 110, 11, C1); d.glow(160, -10, 100, C1, u * 0.3); });
    d.arrow(-50, 30, 60, 30, C2, 3); d.text('增长和冲击一起来', 0, 150, 11.5, INK);
  });
  cc('path-dependence-concept', [[0, '#1a2233'], [0.5, '#3a4a5c'], [0.5, '#4a3f2e'], [1, '#2a2218']], function (e, d, A) {   // the first cart chose by accident; every cart since has deepened the rut
    d.curve(-250, 44, -50, -10, 320, -44, d.K.rgba(C3, 0.5 + A.u * 0.5), 20); d.curve(-250, 44, -70, 90, 320, 84, '#6a563c', 34); [-9, 9].forEach(function (o) { d.curve(-250, 44 + o, -70, 90 + o, 320, 84 + o, '#1e170e', 7); });
    var cx = d.R ? 60 : -200 + ((d.t * 26) % 480), cy = 44 + (cx + 250) / 570 * 40 + 14; d.box(cx - 22, cy - 26, 44, 18, '#a0623a', 3); d.ring(cx - 12, cy - 6, 8, '#2a2218', 3); d.ring(cx + 12, cy - 6, 8, '#2a2218', 3); d.text('更好的路', 200, -60, 11, C3); d.text('走惯了的辙', 200, 110, 11, INK);
  });

  // ================================================================== PSYCHOLOGY · SOCIOLOGY · SYSTEMS
  cc('base-rate-neglect', NIGHT, function (e, d, A) {   // one vivid face beside a hundred ordinary ones
    for (var k = 0; k < 100; k++) { var on = (k * 37 % 100) < 5; d.alpha(on ? 1 : 0.3 + Math.max(A.u, A.d) * 0.4, function () { d.man(-60 + (k % 20) * 16, -84 + Math.floor(k / 20) * 44, 22, on ? C2 : '#8f9ab5', {}); }); }
    d.glow(-200, -10, 80, '#fff', 0.3); d.man(-200, 40, 80, '#ff8fb0', { arms: 0.8 + d.osc(3, 0.15) }); d.text('生动的描述', -200, 66, 11, '#ff8fb0'); d.text('100 个里只有 5 个', 92, 150, 12, C2);
  });
  cc('matthew-effect', DUSK, function (e, d, A) {   // two piles that began almost level; every round the taller one gets the bigger share
    var u = d.R ? 0.8 : d.loop(0.12), a = 30 + u * 150, b = 24 + u * 26; d.box(-150, 90 - a, 80, a, C2, 6); d.box(70, 90 - b, 80, b, C1, 6); d.man(-110, 90 - a, 36, INK, { arms: 0.9 }); d.man(110, 90 - b, 36, INK, { arms: 0.2 });
    for (var k = 0; k < 5; k++) { var f = d.loop(0.5, k * 0.2); d.dot(lerp(0, k < 4 ? -110 : 110, f), lerp(-150, 90 - (k < 4 ? a : b) - 40, f), 5, '#fff'); } d.text('起点只差一点', 0, 120, 11.5, INK); d.text('有的，还要给他更多', 0, 144, 11, C4);
  });
  cc('cognitive-dissonance', DUSK, function (e, d, A) {   // two notes that grate; the quick fix is to retune the belief
    var tuned = A.e > 0.3 || A.d > 0.3, f1 = 0.045, f2 = tuned ? 0.045 : 0.062, x; [[-60, f1, C1, '我相信的'], [60, f2, C2, '我做的']].forEach(function (w) { d.ctx.strokeStyle = w[2]; d.ctx.lineWidth = 2.6; d.ctx.beginPath(); for (x = -190; x <= 190; x += 4) d.ctx.lineTo(x, w[0] + Math.sin(x * w[1] + (d.R ? 0 : d.t * 2)) * 16); d.ctx.stroke(); d.text(w[3], -236, w[0], 11, w[2]); });
    d.ctx.strokeStyle = tuned ? C3 : C4; d.ctx.lineWidth = 3; d.ctx.beginPath(); for (x = -190; x <= 190; x += 3) d.ctx.lineTo(x, (Math.sin(x * f1 + (d.R ? 0 : d.t * 2)) + Math.sin(x * f2 + (d.R ? 0 : d.t * 2))) * 14); d.ctx.stroke(); d.text(tuned ? '把想法改了，就不难受了' : '不合拍，难受', 0, 120, 12, tuned ? C3 : C4);
  });
  cc('confirmation-bias', NIGHT, function (e, d, A) {   // a sieve that lets through only what already fits
    d.poly([-110, -20, 110, -20, 40, 50, -40, 50], '#3a4670'); d.line([-110, -20, 110, -20], INK, 4); for (var k = 0; k < 12; k++) { var fits = k % 3 !== 0, u = d.loop(0.25, k / 12), x = -90 + (k * 53 % 180); if (u < 0.45) d.dot(x, -150 + u * 280, 7, fits ? C3 : C4); else if (fits) d.dot(lerp(x, 0, (u - 0.45) * 1.8), -24 + (u - 0.45) * 330, 7, C3); else d.dot(x + (x < 0 ? -1 : 1) * (u - 0.45) * 260, -30 - (u - 0.45) * 60, 7, d.K.rgba(C4, 1 - (u - 0.45) * 1.8)); }
    d.box(-50, 110, 100, 40, '#16261e', 8, C3); d.text('我本来就信的', 0, 130, 11, C3); d.text('不合的，弹开了', 200, -40, 11, C4); if (A.u > 0.3) d.text('什么证据会让我改主意？', 0, -170, 11.5, C2);
  });
  cc('anchoring', SEA, function (e, d, A) {   // the first number dropped is an anchor; the guesses swing on its chain
    d.line([-240, -90, 240, -90], INK, 3); for (var k = 0; k <= 10; k++) { d.line([-240 + k * 48, -90, -240 + k * 48, -80], INK, 1.6); } var ax = 130, bx = ax - 60 + d.osc(0.9, 26);
    d.line([ax, -90, ax, 60], '#8a93a8', 3, [6, 4]); d.at(ax, 80, 0, function () { d.line([0, -24, 0, 20], '#b9bcc4', 6); d.curve(-26, 0, 0, 34, 26, 0, '#b9bcc4', 6); d.ring(0, -30, 7, '#b9bcc4', 4); }); d.text('先听到的数', ax, 126, 11, INK);
    d.poly([bx - 30, -110, bx + 30, -110, bx + 22, -96, bx - 22, -96], '#8a5a3a'); d.curve(bx, -96, (bx + ax) / 2, -30, ax, -90, DIM, 1.6); d.text('我的估计', bx, -130, 11, C2); d.dot(-150, -90, 7, C3); d.text('没有锚时的估计', -150, -66, 10.5, C3);
  });
  cc('availability-heuristic', DUSK, function (e, d, A) {   // what comes to mind first is lit; what is common sits in the dark
    d.box(-250, -100, 190, 120, '#141a30', 8, C4); d.glow(-155, -40, 90, C4, 0.4); d.poly([-200, -20, -110, -30, -100, -50, -210, -44], INK); d.poly([-150, -46, -130, -90, -118, -90, -126, -46], INK); for (var k = 0; k < 5; k++) d.dot(-205 + k * 14, -10 + d.osc(6, 3, k), 5, '#ff7a2e'); d.text('新闻里的空难', -155, 40, 11, C4);
    for (var j = 0; j < 40; j++) d.box(60 + (j % 10) * 20, -90 + Math.floor(j / 10) * 26, 15, 9, d.K.rgba('#8f9ab5', 0.3 + Math.max(A.u, A.d) * 0.6), 3); d.text('没上新闻的车祸（多得多）', 155, 40, 11, '#8f9ab5'); d.man(0, 150, 50, INK, {}); d.bubble(0, 80, 130, '“飞机更危险吧？”', C4);
  });
  cc('loss-aversion', NIGHT, function (e, d, A) {   // the same coin on each pan; the losing side weighs more
    d.scale(0, -50, 0.22 + d.osc(1.2, 0.02), INK, function () { d.dot(0, 28, 13, C4); d.text('−100', 0, 28, 9, '#12172a', 800); }, function () { d.dot(0, 28, 13, C3); d.text('+100', 0, 28, 9, '#12172a', 800); });
    d.text('丢 100 的疼', -130, 60, 11.5, C4); d.text('得 100 的高兴', 130, 30, 11.5, C3); d.text('一样的数，分量不一样', 0, 130, 12, INK);
  });
  cc('framing-effect', SEA, function (e, d, A) {   // one glass, two labels
    d.at(0, 0, 0, function () { d.ctx.save(); d.ctx.beginPath(); d.ctx.moveTo(-46, -80); d.ctx.lineTo(46, -80); d.ctx.lineTo(36, 100); d.ctx.lineTo(-36, 100); d.ctx.closePath(); d.ctx.clip(); d.box(-50, -90, 100, 200, 'rgba(255,255,255,.08)', 0); var w = d.osc(2, 2); d.poly([-50, 10 + w, 50, 10 - w, 50, 110, -50, 110], '#4fa8e0'); d.ctx.restore(); d.line([-46, -80, -36, 100, 36, 100, 46, -80], '#e6f0ff', 3); });
    d.bubble(-170, -50, 120, '“九成存活”', C3, 1); d.bubble(170, -50, 120, '“一成死亡”', C4, -1); d.text('同一件事', 0, 130, 12, INK); if (A.u > 0.3) d.text('换个说法，我的选择还一样吗？', 0, 160, 11.5, C2);
  });
  cc('fundamental-attribution-error', [[0, '#12141f'], [0.78, '#1e2232'], [0.78, '#2a2a30'], [1, '#18181c']], function (e, d, A) {   // the lamp is on the person; the wet floor is in the dark
    var both = A.u > 0.3 || A.d > 0.3; d.poly([-220, -100, -30, 100, 60, 100], 'rgba(255,209,102,.3)'); d.dot(-220, -104, 12, C2); d.alpha(both ? 1 : 0.18, function () { d.poly([220, -100, -60, 100, 130, 100], 'rgba(143,208,255,.25)'); d.dot(220, -104, 12, C1); d.ctx.fillStyle = '#5fb8e6'; d.ctx.beginPath(); d.ctx.ellipse(30, 104, 50, 7, 0, 0, TAU); d.ctx.fill(); });
    var s = d.R ? 0.6 : Math.sin(d.t * 2) * 0.5 + 0.5; d.man(0, 100, 74, INK, { lean: -0.5 * s, arms: 0.9 * s, stride: s }); d.text('“他真笨”', -210, 30, 12, C2); d.text(both ? '地是湿的' : '', 200, 30, 12, C1);
  });
  cc('self-fulfilling-prophecy', DUSK, function (e, d, A) {   // "the bank will fail" — so they queue — so it fails
    var P = [[0, -110, '“这家银行要倒”', C4], [170, 40, '大家都去取钱', C2], [-170, 40, '银行真的倒了', C4]], i = d.tick(0.5, 3); P.forEach(function (p, k) { var q = P[(k + 1) % 3]; d.arrow(p[0] + (q[0] - p[0]) * 0.28, p[1] + (q[1] - p[1]) * 0.28, p[0] + (q[0] - p[0]) * 0.72, p[1] + (q[1] - p[1]) * 0.72, k === i ? '#fff' : DIM, 3); d.box(p[0] - 80, p[1] - 18, 160, 36, '#1a1626', 18, k === i ? p[3] : DIM); d.text(p[2], p[0], p[1], 12, k === i ? p[3] : INK); });
    d.text('起初是错的判断', 0, 120, 11, DIM); d.text('被自己引发的行动变成了真的', 0, 142, 11.5, INK);
  });
  cc('thomas-theorem', NIGHT, function (e, d, A) {   // the ghost is not real; the run is
    d.alpha(0.35 + d.osc(1.5, 0.12), function () { d.ctx.fillStyle = '#cfd8ff'; d.ctx.beginPath(); d.ctx.arc(130, -30, 40, Math.PI, 0); d.ctx.lineTo(170, 50); for (var k = 0; k < 4; k++) d.ctx.lineTo(160 - k * 20, k % 2 ? 50 : 36); d.ctx.lineTo(90, 50); d.ctx.fill(); d.dot(116, -34, 6, '#12172a'); d.dot(144, -34, 6, '#12172a'); }); d.ring(130, 4, 70, DIM, 1.6, [5, 6]); d.text('并不存在', 130, 96, 11, DIM);
    var x = d.R ? -120 : 20 - ((d.t * 60) % 260); d.man(x, 60, 60, C2, { stride: d.osc(12), lean: -0.3, arms: 0.8 }); d.text('逃跑是真的', -140, 96, 12, C2); d.text('被当作真的，后果就是真的', 0, 150, 11.5, INK);
  });
  cc('looking-glass-self', DUSK, function (e, d, A) {   // I see myself in the mirror I imagine in their eyes
    for (var k = 0; k < 4; k++) d.man(170 + k * 26, 110 - (k % 2) * 6, 56, 'rgba(143,168,255,.7)', {}); d.box(-36, -116, 112, 208, '#8a6a3a', 56); d.box(-26, -106, 92, 188, '#9fc8dc', 46); d.at(0, 0, 0, function () { d.ctx.save(); d.st.rr(-26, -106, 92, 188, 46); d.ctx.clip(); d.man(20, 70, 110 * (0.8 + d.osc(1.3, 0.15)), '#3a4a6a', {}); d.box(-30, -110, 100, 200, 'rgba(230,240,250,' + (A.m > 0.3 ? 0.7 : 0.25) + ')', 0); d.ctx.restore(); });
    d.man(-180, 110, 96, INK, {}); d.line([-170, 26, -20, -10], DIM, 1.4, [3, 5]); d.text('我想象他们怎么看我', 20, -140, 11.5, C1); if (A.m > 0.3) d.text('镜子里有多少是我自己猜的？', 0, 150, 11.5, C4);
  });
  cc('habitus', WOOD, function (e, d, A) {   // the same doorway; one walks through it at home, the other stops on the mat
    d.box(-30, -110, 60, 190, '#1a1410', 0); d.box(-40, -120, 10, 200, '#8a6a4a'); d.box(30, -120, 10, 200, '#8a6a4a'); d.box(-40, -124, 80, 10, '#8a6a4a'); d.text('“我们这种人该去的地方”', 0, -146, 11.5, C2);
    var u = d.loop(0.2); d.man(-200 + u * 190, 80, 64, C2, { stride: d.osc(8), arms: 0.3 }); d.text('从小就熟', -150, 106, 11, C2); d.man(170 + d.osc(1.5, 6), 80, 64, C1, { arms: 0.15, lean: 0.12 }); d.text('站在门口，不自在', 180, 106, 11, C1);
    if (A.m > 0.3) d.text('是倾向，不是命', 0, 150, 11.5, C4);
  });
  cc('cultural-capital', NIGHT, function (e, d, A) {   // not coins: a shelf at home, a way of speaking, a certificate — handed down, and cashed at the school gate
    for (var k = 0; k < 9; k++) d.box(-250 + k * 16, -70 + (k % 3) * 4, 13, 60 - (k % 3) * 4, d.K.PAL[k % 8], 2); d.line([-256, -8, -100, -8], '#8a6a4a', 5); d.bubble(-180, 40, 110, '说话的方式', C5); d.box(-220, 80, 90, 50, '#f3efe4', 3); d.star(-175, 104, 6, '#c9a23a'); d.text('文凭', -175, 144, 10.5, INK);
    d.man(-40, 110, 40, C2, {}); var u = d.loop(0.25); d.dot(lerp(-100, -40, u), lerp(-20, 70, u), 5, C2); d.arrow(0, 80, 110, 20, C2, 3); d.box(130, -40, 110, 110, '#3a4a6a', 6); d.poly([120, -40, 185, -84, 250, -40], '#2a3450'); d.text('学校 · 好位置', 185, 90, 11, C1); d.text('像钱一样能传、能换', 0, 170, 11.5, INK);
  });
  cc('anomie', [[0, '#1c1c22'], [1, '#2a2a30']], function (e, d, A) {   // the signposts have all faded; people stand at the crossing not knowing what to want
    d.line([-300, 60, 300, 60], '#4a4a54', 30); d.line([0, -200, 0, 200], '#4a4a54', 30); d.line([0, 30, 0, -70], '#8a8f9c', 4); [[-1, -60], [1, -40], [-1, -20]].forEach(function (s) { d.box(s[0] < 0 ? -70 : 6, s[1] - 9, 64, 18, 'rgba(243,239,228,.25)', 3); });
    for (var k = 0; k < 6; k++) { var a = k * 1.05; d.man(Math.cos(a) * 120 + d.osc(0.7, 10, k), 60 + Math.sin(a) * 50 + 30, 44, 'rgba(185,194,214,.7)', { arms: 0.15 }); d.text('?', Math.cos(a) * 120, 60 + Math.sin(a) * 50 - 30, 14, DIM); } d.text('路牌上的字褪掉了', 0, -120, 12, INK);
  });
  cc('social-fact', NIGHT, function (e, d, A) {   // nobody put the walls there for you, and you cannot walk through them
    var x = d.R ? 0 : Math.sin(d.t * 0.8) * 150, hit = Math.abs(x) > 130; [-170, 170].forEach(function (w) { d.box(w - 6, -110, 12, 200, d.K.rgba(C1, hit ? 0.9 : 0.25), 3); }); d.box(-170, -116, 340, 10, d.K.rgba(C1, 0.25), 3);
    d.man(x, 80, 70, INK, { stride: d.osc(8), lean: hit ? (x > 0 ? -0.2 : 0.2) : 0 }); d.text('法律 · 语言 · 习俗', 0, -140, 12, C1); d.text('看不见，却挡得住人', 0, 130, 11.5, INK); if (A.m > 0.3) d.text('它是人们一起维持的，所以也能变', 0, 160, 11, C4);
  });
  cc('role-conflict', DUSK, function (e, d, A) {   // two hats, two ropes, one person
    var p = d.osc(3, 6); d.man(p * 0.3, 96, 86, INK, { arms: 0.9 }); d.line([-34 + p * 0.3, 30, -230 + p, 20], C1, 4); d.line([34 + p * 0.3, 30, 230 + p, 20], C4, 4); d.man(-250 + p, 80, 60, C1, { lean: 0.3 }); d.man(250 + p, 80, 60, C4, { lean: -0.3 });
    d.text('员工：今晚加班', -200, -30, 11.5, C1); d.text('父亲：今晚家长会', 200, -30, 11.5, C4); d.text('两个角色的期待撞在一起', 0, 140, 11.5, INK);
  });
  cc('groupthink', WOOD, function (e, d, A) {   // every head nods; the one doubt stays under the table
    d.ctx.fillStyle = '#8a6240'; d.ctx.beginPath(); d.ctx.ellipse(0, 30, 170, 60, 0, 0, TAU); d.ctx.fill(); for (var k = 0; k < 7; k++) { var a = -Math.PI + (k + 0.5) * Math.PI / 7, x = Math.cos(a) * 200, y = 20 + Math.sin(a) * 100, dis = k === 3 && (A.u > 0.3); d.man(x, y + 24, 50, dis ? C4 : C2, { arms: dis ? 0.9 : 0.3 }); if (dis) d.cross(x, y - 44, 7); else d.check(x, y - 44 + d.osc(4, 3, k), 7); }
    d.alpha(A.u > 0.3 ? 0.2 : 0.8, function () { d.text('?', 0, 60, 26, C4, 800); d.text('没说出口的疑虑', 0, 110, 11, C4); }); d.text(A.u > 0.3 ? '有人说了“不”' : '大家都点头', 0, -140, 12, A.u > 0.3 ? C3 : INK);
  });
  cc('bystander-effect', [[0, '#141826'], [0.8, '#222a40'], [0.8, '#2a2a2e'], [1, '#18181c']], function (e, d, A) {   // the more who watch, the more each thinks another will step in
    d.at(0, 100, 1.4, function () { d.man(0, 0, 60, C4, { arms: 0.8 }); }); for (var k = 0; k < 9; k++) { var a = Math.PI + (k + 0.5) * Math.PI / 9, x = Math.cos(a) * 220, y = 90 + Math.sin(a) * 150, go = A.u > 0.3 && k === 4; d.man(go ? x * 0.3 : x, go ? 96 : y + 20, 46, go ? C3 : 'rgba(185,194,214,.75)', { arms: go ? 0.6 : 0.15 }); if (!go) d.text('总会有人管吧', x, y - 38, 8.5, DIM); }
    d.text('责任被摊薄了', 0, -150, 12, INK);
  });
  cc('conformity', NIGHT, function (e, d, A) {   // three lines, plainly different; six voices say the wrong one
    [[-40, 100], [0, 60], [40, 90]].forEach(function (l, i) { d.line([200 + l[0], 60, 200 + l[0], 60 - l[1]], INK, 6); d.text('ABC'[i], 200 + l[0], 80, 11, INK); }); d.line([110, 60, 110, -30], C2, 6); d.text('哪条一样长？', 180, -80, 11.5, INK);
    for (var k = 0; k < 6; k++) { d.man(-250 + k * 44, 100, 54, C1, { arms: 0.2, armR: 0.8 }); d.text('A', -250 + k * 44, 20, 13, C1, 800); } var own = A.u > 0.3; d.man(16, 100, 54, own ? C3 : C4, { arms: 0.2, armR: 0.8 }); d.text(own ? 'C' : 'A…', 16, 20, 13, own ? C3 : C4, 800);
  });
  cc('weak-ties', NIGHT, function (e, d, A) {   // the news you did not have comes over the thin bridge
    d.dot(-110, 10, 96, 'rgba(255,209,102,.1)'); for (var k = 0; k < 6; k++) { var a = k * TAU / 6, x = -110 + Math.cos(a) * 64, y = 10 + Math.sin(a) * 64; d.line([-110, 10, x, y], C2, 4); d.dot(x, y, 9, C2); } d.dot(-110, 10, 14, '#fff'); d.text('好朋友：知道的差不多', -110, 126, 11, C2);
    d.dot(180, -20, 60, 'rgba(143,208,255,.1)'); for (var j = 0; j < 4; j++) d.dot(180 + Math.cos(j * 1.6) * 34, -20 + Math.sin(j * 1.6) * 34, 8, C1); d.curve(-40, -14, 60, -80, 150, -40, C1, 1.6); var u = d.loop(0.3); d.dot(lerp(150, -40, u), lerp(-40, -14, u) - Math.sin(u * Math.PI) * 30, 4, '#fff'); d.text('点头之交：带来新消息', 180, 60, 11, C1);
  });
  cc('pygmalion-effect', DUSK, function (e, d, A) {   // two seedlings alike; one is watered by expectation
    [[-130, 1, '被期待的'], [130, 0, '没被期待的']].forEach(function (p) { var h = 30 + (p[1] ? (d.R ? 70 : d.loop(0.1) * 90) : 14); d.box(p[0] - 26, 70, 52, 34, '#8a5a3a', 4); d.line([p[0], 70, p[0], 70 - h], '#5fb565', 5); for (var k = 0; k < Math.floor(h / 22); k++) d.at(p[0], 60 - k * 22, k % 2 ? 0.6 : -0.6, function () { d.ctx.fillStyle = '#5fb565'; d.ctx.beginPath(); d.ctx.ellipse(k % 2 ? 12 : -12, 0, 12, 5, 0, 0, TAU); d.ctx.fill(); }); d.text(p[2], p[0], 124, 11, p[1] ? C3 : DIM);
      if (p[1]) { d.man(p[0] - 90, 104, 60, C2, { arms: 0.2, armR: 0.7 }); for (var j = 0; j < 3; j++) { var u = d.loop(0.8, j / 3); d.dot(p[0] - 60 + u * 50, 30 + u * 30, 3, C1); } } });
    d.text('期待改变了对待的方式', 0, -130, 12, INK);
  });
  cc('emergence-concept', [[0, '#f3c98a'], [0.6, '#e89a6a'], [1, '#7a4a5a']], function (e, d, A) {   // no bird has the plan of the flock
    for (var k = 0; k < 60; k++) { var u = k / 60, ph = (d.R ? 1 : d.t * 0.5) + u * TAU, x = Math.sin(ph) * 170 * Math.cos(u * 3 + (d.R ? 0 : d.t * 0.2)), y = -10 + Math.cos(ph * 1.3) * 70 + Math.sin(u * 9) * 14; d.at(x, y, Math.cos(ph) > 0 ? 0 : Math.PI, function () { d.poly([6, 0, -4, -3.5, -2, 0, -4, 3.5], '#2a1a2a'); }); }
    d.text('每只鸟只看身边几只', 0, 140, 12, '#2a1a2a'); d.text('整群的形状，谁也没画', 0, -140, 12, '#2a1a2a');
  });
  cc('feedback-loop', SEA, function (e, d, A) {   // one loop that feeds itself and one that corrects itself
    [[-140, C4, 'R', '增强：越多越多', 1], [140, C1, 'B', '调节：拉回原位', 0]].forEach(function (l) { d.ctx.strokeStyle = l[1]; d.ctx.lineWidth = 5; d.ctx.beginPath(); d.ctx.arc(l[0], 0, 76, 0.3, TAU - 0.3); d.ctx.stroke(); var a = (l[4] ? 1 : -1) * (d.R ? 1 : d.t) * (l[4] ? 1.2 : 0.8); d.dot(l[0] + Math.cos(a) * 76, Math.sin(a) * 76, l[4] ? 6 + (d.R ? 6 : (d.t * 3) % 14) : 9, '#fff'); d.text(l[2], l[0], 0, 30, l[1], 800); d.text(l[3], l[0], 104, 11, l[1]); });
    var n = d.osc(1.4, 30) * Math.exp(-((d.R ? 0 : d.t) % 5) * 0.5); d.line([100, 30, 180, 30], C1, 2); d.dot(140 + n, 30, 5, '#fff');
  });
  cc('leverage-point', WOOD, function (e, d, A) {   // the same push, far from the fulcrum, moves the whole thing
    var far = !(A.m > 0.3), ang = far ? 0.2 : 0.04, ca = Math.cos(ang), sa = Math.sin(ang); d.poly([116, 130, 140, 100, 164, 130], '#b9a58a'); d.line([140 - ca * 340, 96 + sa * 340, 140 + ca * 90, 96 - sa * 90], '#d9c4a3', 9); d.box(140 + ca * 70 - 40, 96 - sa * 70 - 76, 80, 70, '#7a3040', 8, '#e8566c'); d.text('系统', 140 + ca * 70, 96 - sa * 70 - 42, 12, '#ffd9df');
    var px = far ? 140 - ca * 320 : 140 - ca * 40, py = far ? 96 + sa * 320 : 96 + sa * 40; d.arrow(px, py - 70, px, py - 14, C2, 4); d.text(far ? '目标 · 规则 · 观念' : '调一个数字', px, py - 86, 11.5, C2); d.text('同样的力', 0, -150, 11, DIM);
  });
  cc('hedonic-adaptation', MOSS, function (e, d, A) {   // the line jumps at the windfall and at the blow, and both times drifts back
    d.line([-260, 20, 260, 20], DIM, 1.6, [6, 6]); d.text('平常的心情', 262, 6, 10, DIM, 600, 'right'); var x, c = d.ctx; c.strokeStyle = C2; c.lineWidth = 3; c.beginPath(); for (x = -250; x <= 250; x += 4) { var y = 20; if (x > -150 && x < 20) y -= 90 * Math.exp(-(x + 150) / 50); if (x > 60) y += 90 * Math.exp(-(x - 60) / 50); c.lineTo(x, y); } c.stroke();
    d.text('中奖', -150, -90, 11.5, C3); d.text('变故', 60, 130, 11.5, C4); var u = d.loop(0.1), px = -250 + u * 500, py = 20; if (px > -150 && px < 20) py -= 90 * Math.exp(-(px + 150) / 50); if (px > 60) py += 90 * Math.exp(-(px - 60) / 50); d.glow(px, py, 20, '#fff', 0.6); d.dot(px, py, 6, '#fff');
  });

  // ================================================================== what each of these does of its own when a point is chosen
  // (drawn over the scene; a(k) is how far point k is chosen: d definition, e example, u use, m misuse)
  X['equivocation'] = function (e, d, A) {   // asked what the word means each time: the one coin comes apart into two
    if (A.u > 0.02) d.alpha(A.u, function () { d.dot(-195, 70, 26, C1); d.text('意思一', -195, 70, 10.5, '#12172a', 800); d.dot(195, 70, 26, C4); d.text('意思二', 195, 70, 10.5, '#12172a', 800); d.text('≠', 0, 124, 26, C2, 800); d.line([-195, 16, -195, 42], C1, 2, [3, 4]); d.line([195, 16, 195, 42], C4, 2, [3, 4]); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.ring(0, 0, 74, C4, 3, [6, 6]); d.text('并不是每个多义词都在偷换', 0, 150, 11, C4); });
  };
  X['composition-division'] = function (e, d, A) {   // weigh them: one brick, the wall; the team, one player
    if (A.u > 0.02) d.alpha(A.u, function () { d.ring(-266, -90, 16, C2, 2.4); d.ctx.strokeStyle = C2; d.ctx.lineWidth = 2.4; d.st.rr(-256, -46, 216, 108, 8); d.ctx.stroke(); d.text('≠', -150, -66, 20, C2, 800); d.ring(174, 38, 26, C2, 2.4); d.text('≠', 216, -40, 20, C2, 800); });
    if (A.m > 0.02) d.alpha(A.m, function () { for (var r = 0; r < 5; r++) for (var k = 0; k < 6; k++) d.box(-250 + k * 34 + (r % 2) * 17, 40 - r * 20, 30, 16, 'rgba(232,86,108,.55)', 2); d.dot(-266, -90, 5, '#e8566c'); d.text('有的性质确实传得过去：砖红，墙也红', 0, 150, 11, C4); });
  };
  X['modus-tollens'] = function (e, d, A) {   // the look-alike that does not hold: no P, so no Q — the result can come another way
    if (A.m > 0.02) d.alpha(A.m, function () { d.curve(40, -110, 150, -130, 195, -56, C5, 3, [6, 5]); d.poly([195, -52, 186, -66, 204, -64], C5); d.text('Q 还可以从别处来', 110, -140, 11, C5); d.text('“没有 P，所以没有 Q” —— 推不出', 0, 140, 11.5, C4); });
    if (A.e > 0.02) d.alpha(A.e, function () { d.text('下雨', -195, -70, 11, C1); d.text('地湿', 195, -70, 11, C2); });
  };
  X['paradox'] = function (e, d, A) {   // which step? each stair gets looked at in turn
    if (A.u > 0.02) { var P = [[-110, 60], [0, 96], [110, 60], [110, -30], [0, -66], [-110, -30]], i = d.R ? 2 : d.tick(1.2, 6), a = P[i], b = P[(i + 1) % 6]; d.alpha(A.u, function () { d.line([a[0], a[1], b[0], b[1]], C2, 22); d.text('?', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 15, '#12172a', 800); d.text('是哪一步，或哪个前提？', 0, 20, 11.5, C2); }); }
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('“反正是悖论”不是答案', 0, 20, 11.5, C4); });
  };
  X['sorites'] = function (e, d, A) {   // the line is a band, not a stroke
    if (A.u > 0.02) d.alpha(A.u, function () { var g = d.ctx.createLinearGradient(-230, 0, 230, 0); g.addColorStop(0, '#3a6a3a'); g.addColorStop(0.35, '#3a6a3a'); g.addColorStop(0.65, '#a03a2a'); g.addColorStop(1, '#a03a2a'); d.ctx.fillStyle = g; d.st.rr(-230, 132, 460, 12, 6); d.ctx.fill(); d.text('是一堆', -190, 158, 10.5, '#3a6a3a'); d.text('说不清的一段', 0, 158, 10.5, '#5a4020'); d.text('不是', 196, 158, 10.5, '#a03a2a'); });
    if (A.m > 0.02) d.alpha(A.m, function () { for (var k = 0; k < 40; k++) d.dot(-250 + (k % 8) * 11, 40 - Math.floor(k / 8) * 10, 5, '#a67c3a'); d.dot(250, 40, 5, '#a67c3a'); d.text('40 粒', -210, 62, 10.5, '#5a4020'); d.text('1 粒', 250, 62, 10.5, '#5a4020'); d.text('界线模糊，两头照样分得清', 0, 150, 11, '#a03a2a'); });
  };
  X['necessary-sufficient-concept'] = function (e, d, A) {   // take the necessary one away and the fire goes out; taking it for sufficient is the mistake
    if (A.u > 0.02) d.alpha(A.u, function () { d.cross(-150, 10, 20, C4); d.box(100, -10, 100, 76, 'rgba(17,22,39,.92)', 6); d.line([90, 62, 210, 62], '#c9a85a', 6); d.text('没有氧，火就灭了', 150, 30, 11, C4); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.arrow(-90, 10, 86, 30, C4, 3); d.cross(0, 20, 9, C4); d.text('把“必要”当成了“充分”', 0, -90, 11.5, C4); });
  };
  X['analytic-synthetic'] = function (e, d, A) {   // which way do you check it: open the dictionary, or open the window
    if (A.u > 0.02) d.alpha(A.u, function () { d.ring(-160, 0, 40, C5, 3); d.line([-132, 28, -110, 52], C5, 5); d.arrow(160, -120, 160, -64, C1, 3); d.text('查词义', -160, -84, 11, C5); d.text('去看', 196, -120, 11, C1); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.line([0, -90, 0, 110], C4, 2, [3, 7]); d.text('这条线到底在哪，本身有争议', 0, 140, 11, C4); });
  };
  X['a-priori'] = function (e, d, A) {   // the armchair cannot settle what is in the sky
    if (A.u > 0.02) d.alpha(A.u, function () { d.bubble(-150, -120, 150, '“海平面多高？”', C4, -1); d.cross(-70, -120, 8, C4); d.arrow(-60, -96, 110, -40, C1, 2.4, [6, 5]); d.text('这个得去量', 30, -52, 10.5, C1); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('先验 ≠ 生下来就知道：算术也是学会的', 0, 150, 11, C4); });
  };
  X['tacit-knowledge'] = function (e, d, A) {   // it passes from one rider to the next by riding alongside, not by the page
    if (A.u > 0.02) d.alpha(A.u, function () { var x = d.R ? -60 : -280 + ((d.t * 50) % 440); d.man(x, 80, 36, C1, { stride: d.osc(9), arms: 0.7 }); d.line([x + 10, 50, x + 50, 40], C1, 2, [3, 4]); d.text('跟着学', x, 100, 10.5, C1); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.line([164, -70, 236, -70], '#3a4670', 3); d.line([164, -52, 220, -52], '#3a4670', 3); d.text('说得出一部分 ≠ 全说得出', 200, 54, 10.5, C4); });
  };
  X['naturalistic-fallacy'] = function (e, d, A) {   // the missing plank between "natural" and "good"
    if (A.u > 0.02) d.alpha(A.u, function () { d.box(-40, 22, 90, 16, C2, 3); d.text('为什么天然就好？', 5, 30, 9.5, '#12172a', 800); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.poly([150, 100, 176, 50, 202, 100], '#5a9a4a'); d.star(176, 34, 6, C2); d.text('天然的也可以是好的，只是不因为天然', 60, 150, 11, C4); });
  };
  X['veil-of-ignorance'] = function (e, d, A) {   // the eye goes to the lowest step; and when the veil lifts, a place is handed out
    if (A.u > 0.02) d.alpha(A.u, function () { d.ring(250, 92, 30, C2, 3); d.line([-150, 50, 222, 86], C2, 1.6, [4, 5]); d.text('最不利的位置也过得去吗？', 60, 150, 11.5, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('它是思想实验，不是真有人签过', 60, 150, 11, C4); });
    if (A.e > 0.02) d.alpha(A.e, function () { var i = d.R ? 1 : d.tick(1.5, 3), p = [[150, 30], [200, 70], [250, 104]][i]; d.arrow(p[0], p[1] - 80, p[0], p[1] - 44, C3, 3); });
  };
  X['overton-window'] = function (e, d, A) {   // who pushes the frame
    if (A.u > 0.02) d.alpha(A.u, function () { var x = d.R ? -40 : Math.sin(d.t * 0.4) * 110 - 20; d.man(x + 96, 100, 44, C3, { lean: -0.3, arms: 0.6 }); d.man(x - 96, 100, 44, C4, { lean: 0.3, arms: 0.6 }); d.text('谁在推这扇窗？', 0, -120, 11.5, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.star(-250, -20, 6, C3); d.text('窗外的想法不一定是错的', 0, -120, 11.5, C4); });
  };
  X['paradigm'] = function (e, d, A) {   // what does not fit either reading, kept in a corner until there is too much of it
    if (A.u > 0.02) d.alpha(A.u, function () { var n = d.R ? 4 : 1 + d.tick(0.8, 6); for (var k = 0; k < n; k++) d.cross(170 + (k % 3) * 22, -60 + Math.floor(k / 3) * 22, 6, C4); d.text('解释不了的现象', 192, -86, 10.5, C4); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('换范式 ≠ 怎么说都行：新的要解释得更多', 0, 124, 11, C4); });
  };
  X['theory-ladenness'] = function (e, d, A) {   // swap the glasses and look again
    if (A.u > 0.02) d.alpha(A.u, function () { d.arrow(-40, 108, -110, 46, C2, 2.4, [5, 5]); d.arrow(40, 108, 110, 46, C1, 2.4, [5, 5]); d.text('换一副眼镜，看到的还一样吗？', 0, 180, 11, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.dot(-150, -40, 20, 'rgba(255,243,176,.9)'); d.dot(150, -40, 20, 'rgba(255,243,176,.9)'); d.text('太阳还是那个太阳：不是什么都由理论说了算', 0, 180, 11, C4); });
  };
  X['hawthorne-effect'] = function (e, d, A) {   // the fix: a comparison bench that is watched just the same
    if (A.u > 0.02) d.alpha(A.u, function () { d.box(-250, -130, 330, 40, 'rgba(143,208,255,.12)', 8, C1); for (var k = 0; k < 3; k++) d.man(-180 + k * 110, -94, 26, C1, { arms: 0.5 + d.osc(9, 0.25, k) }); d.text('对照组：同样被看着', 110, -110, 10.5, C1, 700, 'left'); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('后来的重新分析：效应没有传说中那么大', 0, 160, 11, C4); });
  };
  X['validity-reliability'] = function (e, d, A) {   // the third case: scattered, so neither
    if (A.u > 0.02 || A.m > 0.02) d.alpha(Math.max(A.u, A.m), function () { d.arrow(-120, -30, -150, 0, C2, 3); d.text('靶心在这儿', -96, -96, 10.5, C2); d.ring(-120, -27, 16, C4, 2.4); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('每次都一样 ≠ 量对了东西', 0, 140, 11.5, C4); });
  };
  X['goodharts-law'] = function (e, d, A) {   // someone's hand is on the needle
    if (A.e > 0.02 || A.d > 0.02) d.alpha(Math.max(A.e, A.d), function () { d.man(-230, 110, 50, C4, { arms: 0.2, armR: 0.9 }); d.line([-214, 72, -160, 0], C4, 2, [3, 4]); d.text('直接去拨指针', -230, 132, 10.5, C4); });
    if (A.u > 0.02) d.alpha(A.u, function () { d.box(104, -40, 52, 80, 'rgba(143,208,255,.35)', 4); d.arrow(130, 36, 130, -36, C3, 3); d.text('它本来要反映的是这个', 130, -90, 10.5, C3); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('不是说别用指标：别只用一个', 0, 176, 11, C4); });
  };
  X['emic-etic'] = function (e, d, A) {   // the two accounts set side by side
    if (A.u > 0.02) d.alpha(A.u, function () { d.curve(-50, -70, 40, -160, 116, -140, C3, 2.4, [5, 5]); d.text('两种说法对得上吗？', 20, -176, 11, C3); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.cross(180, -140, 12, C4); d.text('只用外人的范畴，就丢了它对他们的意思', 0, 150, 11, C4); });
  };
  X['thick-description'] = function (e, d, A) {   // add the surroundings to the thin one too
    if (A.u > 0.02) d.alpha(A.u, function () { d.man(-260, 60, 40, C1, { arms: 0.6 }); d.line([-206, -20, -246, 10], C2, 2, [4, 4]); d.text('他在对谁？为什么？', -150, 110, 10.5, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('背景要有根据，不能是猜的', 0, 150, 11, C4); });
  };

  X['public-good'] = function (e, d, A) {   // pass the hat: most ships sail on
    if (A.u > 0.02) d.alpha(A.u, function () { d.box(-70, 96, 44, 22, C2, 4); d.text('谁出钱？', -48, 107, 9.5, '#12172a', 800); [[-200, 90], [150, 110], [230, 70]].forEach(function (s, i) { if (i) d.arrow(s[0], s[1] - 40, s[0] + 40, s[1] - 60, C4, 2, [4, 4]); else d.dot(s[0], s[1] - 40, 6, C3); }); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('“公共提供的”不等于“公共物品”', 0, -150, 11, C4); });
  };
  X['externality'] = function (e, d, A) {   // the bill is sent back to the chimney
    if (A.u > 0.02) d.alpha(A.u, function () { d.arrow(190, 60, -150, 30, C3, 3, [7, 6]); d.box(-10, 20, 46, 26, '#f3efe4', 3); d.text('账单', 13, 33, 10, '#2a2a3a', 800); });
    if (A.m > 0.02) d.alpha(A.m, function () { for (var k = 0; k < 4; k++) d.dot(-170 + k * 100, -90 - (k % 2) * 16, 6, '#ffb3c7'); d.text('也有好的外部性：别人白得了好处', 0, 150, 11, C4); });
  };
  X['rent-seeking'] = function (e, d, A) {   // the other thing they could be doing: a second pie in the oven
    if (A.u > 0.02) d.alpha(A.u, function () { d.dot(221, -95, 18, C2); d.ring(221, -95, 18, INK, 2); d.arrow(150, -40, 200, -76, C3, 2.4); d.text('这是在做大，还是在抢？', 0, -130, 11.5, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('不是所有争取规则的行为都是寻租', 0, -130, 11, C4); });
  };
  X['principal-agent-concept'] = function (e, d, A) {   // widen the window; tie the pay to the result
    if (A.u > 0.02) d.alpha(A.u, function () { d.box(-12, -70, 24, 140, '#0c0e18', 4, C3); d.poly([-180, 24, -12, -70, -12, 70], 'rgba(155,255,180,.18)'); d.curve(-170, 70, 0, 150, 110, 70, C3, 2.4); d.text('看得见更多 · 利益绑在一起', -30, 160, 11, C3); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('盯得太紧，也会把信任盯没', -30, 160, 11, C4); });
  };
  X['adverse-selection'] = function (e, d, A) {   // a label the buyer can trust brings the good ones back
    if (A.u > 0.02) d.alpha(A.u, function () { for (var k = 0; k < 6; k += 2) { var x = -220 + k * 76; d.box(x, 10, 60, 26, C3, 8); d.dot(x + 14, 38, 8, '#111'); d.dot(x + 46, 38, 8, '#111'); d.check(x + 30, -10, 8, C3); } d.text('检验 · 保修：让好坏看得出来', 0, 100, 11.5, C3); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('它说的是信息不对称，不是“便宜没好货”', 0, 100, 11, C4); });
  };
  X['creative-destruction'] = function (e, d, A) {   // the people in the old shop
    if (A.u > 0.02 || A.m > 0.02) d.alpha(Math.max(A.u, A.m), function () { for (var k = 0; k < 3; k++) d.man(-200 + k * 36 + (A.u > 0.3 ? d.loop(0.2) * 200 : 0), 90, 40, C4, { stride: A.u > 0.3 ? d.osc(8) : 0 }); d.text(A.m > A.u ? '增长是真的，丢掉饭碗的人也是真的' : '原来的人去哪里？', -150, 136, 11, A.m > A.u ? C4 : C2); });
  };
  X['matthew-effect'] = function (e, d, A) {   // where the two started, and a floor under the short one
    if (A.d > 0.02 || A.e > 0.02) d.alpha(Math.max(A.d, A.e), function () { d.line([-160, 60, 160, 66], INK, 1.6, [5, 5]); d.text('起点', 0, 50, 10.5, INK); });
    if (A.u > 0.02) d.alpha(A.u, function () { d.box(60, 90, 100, 14, C3, 3); d.arrow(0, -150, 100, 40, C3, 2.4, [6, 5]); d.text('差距是本事，还是滚出来的？', 0, -170, 11, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('不是每一种领先都会自动滚大', 0, -170, 11, C4); });
  };
  X['anchoring'] = function (e, d, A) {   // cut the chain: the estimate drifts back to where it would have been
    if (A.u > 0.02) d.alpha(A.u, function () { d.cross(130, -30, 10, C3); d.arrow(40, -110, -130, -110, C3, 2.4, [6, 5]); d.text('先不看那个数，自己估一遍', -40, -140, 11, C3); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.dot(130, -90, 7, C4); d.text('有的参照点是有用的信息', 0, 150, 11, C4); });
  };
  X['loss-aversion'] = function (e, d, A) {   // rewrite the same choice the other way round
    if (A.u > 0.02) d.alpha(A.u, function () { d.bubble(-170, -120, 130, '“丢掉 100”', C4); d.bubble(170, -120, 130, '“少得 100”', C3); d.text('＝', 0, -120, 20, C2, 800); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('怕损失不总是错：有的损失真的输不起', 0, 160, 11, C4); });
  };
  X['self-fulfilling-prophecy'] = function (e, d, A) {   // the link that can be cut
    if (A.u > 0.02) d.alpha(A.u, function () { d.cross(92, -40, 14, C3); d.text('在这里停下，它就不会成真', 150, -100, 11, C3); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('不是“想什么就来什么”：要经过人的行动', 0, 176, 11, C4); });
  };
  X['thomas-theorem'] = function (e, d, A) {   // look at what they take to be there
    if (A.u > 0.02) d.alpha(A.u, function () { d.ring(130, 4, 78, C2, 3); d.text('他们认定的是什么？', 130, -96, 11, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.cross(130, 4, 26, C4); d.text('后果是真的 ≠ 鬼是真的', 0, 176, 11.5, C4); });
  };
  X['cultural-capital'] = function (e, d, A) {   // a second child at the same gate with empty hands
    if (A.u > 0.02 || A.e > 0.02) d.alpha(Math.max(A.u, A.e), function () { d.man(40, 130, 40, C1, {}); d.arrow(70, 110, 124, 70, DIM, 2, [4, 5]); d.cross(100, 86, 6, C4); d.text('同样的门，手里没有这些', 60, 152, 10.5, C1); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('有它不等于更聪明或更好', 0, -150, 11, C4); });
  };
  X['anomie'] = function (e, d, A) {   // one sign repainted
    if (A.u > 0.02) d.alpha(A.u, function () { d.box(6, -49, 64, 18, C3, 3); d.text('往这边', 38, -40, 10, '#12172a', 800); d.text('哪些规矩还在指路？', 0, -150, 11, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('失范说的是规范失灵，不是人变坏了', 0, -150, 11, C4); });
  };
  X['role-conflict'] = function (e, d, A) {   // one rope slackened
    if (A.u > 0.02) d.alpha(A.u, function () { d.line([-34, 30, -130, 60, -230, 30], 'rgba(17,22,39,.9)', 7); d.curve(-34, 30, -130, 90, -230, 24, C1, 3); d.text('哪一边可以先松一松？', 0, -110, 11.5, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('不是这个人没安排好：是两套期待本身相撞', 0, 170, 11, C4); });
  };
  X['weak-ties'] = function (e, d, A) {   // a second thin bridge
    if (A.u > 0.02) d.alpha(A.u, function () { d.dot(190, 110, 34, 'rgba(196,166,255,.14)'); for (var j = 0; j < 3; j++) d.dot(190 + Math.cos(j * 2.1) * 18, 110 + Math.sin(j * 2.1) * 18, 6, C5); d.curve(-50, 50, 60, 130, 160, 104, C5, 1.6, [5, 5]); d.text('还有谁是点头之交？', 60, 160, 11, C5); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.line([-110, 10, -46, 10], C2, 8); d.text('要人扛事的时候，还得靠强关系', -110, -110, 11, C4); });
  };
  X['pygmalion-effect'] = function (e, d, A) {   // the same care for the other pot
    if (A.u > 0.02) d.alpha(A.u, function () { d.man(220, 104, 60, C2, { arms: 0.2, armR: 0.7 }); for (var j = 0; j < 3; j++) { var u = d.loop(0.8, j / 3); d.dot(190 - u * 50, 30 + u * 30, 3, C1); } d.line([130, 56, 130, 20], '#5fb565', 5); d.text('我对谁期待得少了？', 0, 160, 11.5, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('期待不是魔法：效应有，但不大', 0, 160, 11, C4); });
  };
  X['emergence-concept'] = function (e, d, A) {   // one bird, and the few it watches
    if (A.u > 0.02) d.alpha(A.u, function () { var ph = (d.R ? 1 : d.t * 0.5) + 0.5 * TAU, x = Math.sin(ph) * 170 * Math.cos(1.5 + (d.R ? 0 : d.t * 0.2)), y = -10 + Math.cos(ph * 1.3) * 70 + Math.sin(4.5) * 14; d.ring(x, y, 30, '#2a1a2a', 2.4); d.text('它只看这一圈', x, y - 44, 10.5, '#2a1a2a'); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('“涌现”是要解释的现象，不是解释', 0, 176, 11, '#7a1a1a'); });
  };
  X['feedback-loop'] = function (e, d, A) {   // which one am I in
    if (A.u > 0.02) d.alpha(A.u, function () { var i = d.R ? 0 : d.tick(0.6, 2); d.ring(i ? 140 : -140, 0, 96, C2, 3, [8, 6]); d.text('我在哪一个圈里？', 0, -130, 11.5, C2); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('增强回路不会永远转下去：总会碰到限制', 0, 150, 11, C4); });
  };
  X['hedonic-adaptation'] = function (e, d, A) {   // what the line does not drift back from
    if (A.u > 0.02) d.alpha(A.u, function () { d.line([-250, 0, 250, 0], C3, 2); d.text('有些东西不会习惯：通勤、噪音、朋友', 0, -20, 10.5, C3); });
    if (A.m > 0.02) d.alpha(A.m, function () { d.text('会适应 ≠ 无所谓：有的打击回不到原处', 0, 160, 11, C4); });
  };

  // END CONCEPTS
  root.MinestConceptFigures = { ids: ids, has: function (id) { return ids.indexOf(id) >= 0; } };
})(typeof window !== 'undefined' ? window : this);
