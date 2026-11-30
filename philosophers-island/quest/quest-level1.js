/* Philosophers' Island · Quest — the first quest: the oar in the water at the landing pier.
   Find something odd → observe → ask → use a card → form a hypothesis → gather evidence → revise → gain concepts →
   the backpack → carry it to a new problem → look back. Every step is written to the learner's record (quest-core.js);
   nothing is graded by clicks. The oar is one small prop beside the existing pier; the island itself is not changed.
   The panel docks on the right so the scene stays in view. The explorer may be wrong and may try again. */
(function (root) {
  'use strict';
  var P = root.PIQuest; if (!P) return;
  var Q = P.Q, D = P.D, L = D.LEVEL1, el = P.el, btn = P.btn, add = P.add, say = P.say, V = null, T = null;
  var oar = null, mark = null, run = null;

  // ------------------------------------------------------------------ the oar, beside the pier that is already there
  function buildOar() {
    var g = new T.Group(), wood = new T.MeshLambertMaterial({ color: 0xb98a55 }), dark = new T.MeshLambertMaterial({ color: 0x8a6238 });
    var WY = 37.02;   // just above the top face of the voxel water (y = 37) so the refracted half is visible without bleeding through pilings
    var pool = new T.Mesh(new T.CircleGeometry(1.45, 28), new T.MeshBasicMaterial({ color: 0x1e5c78, transparent: true, opacity: 0.72 }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(0.35, 0, 0); g.add(pool);
    var ring = new T.Mesh(new T.RingGeometry(0.11, 0.24, 24), new T.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.75, side: T.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; g.add(ring);

    var rig = new T.Group();
    var top = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 3.8, 10), wood);
    top.position.set(-0.55, 1.78, 0); top.rotation.z = 0.31; rig.add(top);

    // true straight lower half, revealed as the oar is lifted above the water surface
    var realMat = new T.MeshLambertMaterial({ color: 0xa67946, transparent: true, opacity: 0 }), realBladeMat = new T.MeshLambertMaterial({ color: 0x7c542c, transparent: true, opacity: 0 });
    var realLow = new T.Group();
    var rShaft = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1.5, 10), realMat); rShaft.position.set(0.23, -0.7, 0); rShaft.rotation.z = 0.31; realLow.add(rShaft);
    var rBlade = new T.Mesh(new T.BoxGeometry(0.34, 0.85, 0.06), realBladeMat); rBlade.position.set(0.52, -1.6, 0); rBlade.rotation.z = 0.31; realLow.add(rBlade);
    rig.add(realLow);

    // refracted image seen across the water window: sharply kinked sideways at the waterline
    var refMat = new T.MeshBasicMaterial({ color: 0x8fd2c8, transparent: true, opacity: 0.88 }), refBladeMat = new T.MeshBasicMaterial({ color: 0x6ab4aa, transparent: true, opacity: 0.9 });
    var refLow = new T.Group(); refLow.position.y = 0.025;
    var fShaft = new T.Mesh(new T.BoxGeometry(1.25, 0.03, 0.14), refMat); fShaft.position.set(0.58, 0, 0.12); fShaft.rotation.y = -0.22; refLow.add(fShaft);
    var fBlade = new T.Mesh(new T.BoxGeometry(0.78, 0.03, 0.36), refBladeMat); fBlade.position.set(1.38, 0, 0.3); fBlade.rotation.y = -0.22; refLow.add(fBlade);
    g.add(refLow); g.add(rig);

    g.position.set(L.at.x, WY, L.at.z);
    g.userData = { rig: rig, refLow: refLow, ring: ring, realMat: realMat, realBladeMat: realBladeMat, refMat: refMat, refBladeMat: refBladeMat, bent: 1, lift: 0, tb: 1, tl: 0 };
    V.scene.add(g); return g;
  }
  function setOar(bent, lift) { if (!oar) return; oar.userData.tb = bent; oar.userData.tl = lift; }
  function tick() { requestAnimationFrame(tick); if (!oar) return; var u = oar.userData; u.bent += (u.tb - u.bent) * 0.12; u.lift += (u.tl - u.lift) * 0.1;
    u.rig.position.y = u.lift * 2.35;
    u.realMat.opacity = u.realBladeMat.opacity = Math.max(0, Math.min(1, (u.lift - 0.15) * 1.4));
    var refOp = Math.max(0, 1 - u.lift * 1.5);
    u.refMat.opacity = 0.88 * refOp; u.refBladeMat.opacity = 0.9 * refOp; u.ring.material.opacity = 0.75 * refOp;
    u.refLow.rotation.y = (1 - u.bent) * 0.55;
    if (!mark) return; var S = V.S, show = !S.ui && !S.cine && !S.inLib && S.mode !== 'tour', v = new T.Vector3(L.at.x, 40.2, L.at.z), d = Math.hypot(V.player.pos.x - L.at.x, V.player.pos.z - L.at.z); v.project(V.camera);
    if (!show || v.z > 1 || d > 70 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { mark.style.display = 'none'; return; }
    mark.style.display = 'block'; mark.style.transform = 'translate(' + ((v.x * 0.5 + 0.5) * innerWidth - 28) + 'px,' + ((-v.y * 0.5 + 0.5) * innerHeight - 28) + 'px) scale(' + Math.max(0.55, Math.min(1, 14 / Math.max(d, 1))) + ')';
    mark.lastChild.style.opacity = d < 12 ? 1 : 0; near = d < 7; }
  var near = false;

  /** a small picture of what the explorer sees, so the anomaly is clear on any screen */
  function picture(state) {   // state: bent | less | straight-in | out
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 400 170'); s.setAttribute('class', 'piq-oar');
    var line = function (x1, y1, x2, y2, c, w) { var l = document.createElementNS(ns, 'line'); l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); l.setAttribute('stroke', c); l.setAttribute('stroke-width', w || 7); l.setAttribute('stroke-linecap', 'round'); s.appendChild(l); };
    var rect = document.createElementNS(ns, 'rect'); rect.setAttribute('x', 0); rect.setAttribute('y', 60); rect.setAttribute('width', 130); rect.setAttribute('height', 12); rect.setAttribute('fill', '#8a6238'); s.appendChild(rect);
    if (state === 'out') { line(150, 20, 260, 150, '#b98a55'); line(254, 143, 268, 160, '#8a6238', 16); }
    else { var wx = 205, wy = 78, k = state === 'bent' ? 62 : state === 'less' ? 34 : 0; line(165, 14, wx, wy, '#b98a55'); line(wx, wy, wx + 46 + k, wy + 72 - k * 0.42, '#9a7446'); line(wx + 40 + k, wy + 66 - k * 0.42, wx + 52 + k, wy + 80 - k * 0.42, '#7a5630', 15); }
    var cap = document.createElementNS(ns, 'text'); cap.setAttribute('x', 392); cap.setAttribute('y', 22); cap.setAttribute('text-anchor', 'end'); cap.setAttribute('font-size', 13); cap.setAttribute('fill', '#12312f'); cap.textContent = { bent: '从栈桥上看', less: '从正上方看', 'straight-in': '手摸到的形状', out: '提出水面' }[state]; s.appendChild(cap);
    return s;
  }

  // ------------------------------------------------------------------ the quest
  var STAGES = ['发现', '观察', '提问', '卡片', '假设', '分辨', '检验', '修正', '概念', '联系', '背包', '迁移', '回看'];
  function body() { return P.ui.body; }
  function head(i, title, sub) { var b = body(); b.innerHTML = ''; b.scrollTop = 0; P.ui.title.textContent = L.title + ' · ' + STAGES[i]; P.ui.sub.textContent = L.sub; var st = el('div', 'piq-steps'); STAGES.forEach(function (s, k) { st.appendChild(el('u', k <= i ? 'on' : '')); }); b.appendChild(st); if (title) b.appendChild(el('h3', '', title)); if (sub) b.appendChild(el('p', '', sub)); run.stage = i; return b; }
  function next(label, fn, ok) { var b = btn(label, fn, 'gold'); if (ok === false) b.disabled = true; return b; }

  function start() {
    if (!V) { P.toast('小岛还在加载'); return; }
    var pool = D.TRANSFER, seen = {}; Q.state().events.forEach(function (e) { if (e.type === 'transfer.attempt' && e.data.case) seen[e.data.case] = 1; });
    var fresh = pool.filter(function (c) { return !seen[c.id]; }); var tcase = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length ? fresh.length : pool.length))];
    run = { id: Q.startRun('q1', 'story'), obs: {}, q: null, hyp: null, conf: 60, firstRight: 0, wrong: 0, predictOk: false, lifted: false, transfer: tcase, stage: 0, hints: 0, conceptFirst: {} };
    setOar(1, 0);
    V.teleport({ mode: 'walk', p: [193.5, 40, 360.5], t: [L.at.x, 37.6, L.at.z] });
    P.open('level', true); P.onClose = function () { if (run && run.stage < 12) P.toast('任务先放在这里。回到栈桥按 E，或按 Q 进故事模式，可以重新开始'); };
    s0();
  }
  function s0() { var b = head(0, '有什么不对劲', L.intro); b.appendChild(picture('bent')); Q.log('anomaly.found', { text: '靠在栈桥边的桨，在水面的地方看起来折了', short: '桨折了？' });
    add(b, say('先别急着说它怎么了。你现在知道的只有一件事：你看到了什么。'), next('走近看看 →', s1)); }

  function s1() { var b = head(1, '你可以怎样弄清楚', '想到什么就做什么。至少用两种不同的办法；用得越多，后面越有把握。'), outs = el('div'), pic = picture(run.lifted ? 'out' : 'bent'), go;
    b.appendChild(pic);
    L.observations.forEach(function (o) { var x = btn(o.label, function () {
        if (o.needs && !run.obs[o.needs]) { P.toast('先把桨提出水面'); return; }
        var first = !run.obs[o.id]; run.obs[o.id] = 1; x.classList.add('picked');
        var np = picture(o.id === 'look' ? 'bent' : o.id === 'angle' ? 'less' : o.id === 'touch' ? 'straight-in' : o.id === 'lift' ? 'out' : 'bent'); pic.parentNode.replaceChild(np, pic); pic = np;
        if (o.id === 'lift') { setOar(0, 1); run.lifted = true; } if (o.id === 'back') { setOar(1, 0); run.lifted = false; } if (o.id === 'angle') V.teleport({ mode: 'walk', p: [195.2, 40, 357.5], t: [L.at.x, 36.8, L.at.z] }); if (o.id === 'look') V.teleport({ mode: 'walk', p: [193.5, 40, 360.5], t: [L.at.x, 37.6, L.at.z] });
        if (first) { Q.log('observe', { id: o.id, method: o.method, label: o.label, short: o.short, result: o.result, discrepancy: o.discrepancy || null, bearing: o.bearing || null }); Q.addItem('observation', { id: 'q1:' + run.id + ':' + o.id, title: o.label, text: o.result }); }
        outs.appendChild(say(o.label + '：' + o.result + (o.discrepancy ? '　〔注意：' + o.discrepancy + '〕' : '')));
        go.disabled = Object.keys(run.obs).length < 2; body().scrollTop = body().scrollHeight; }); if (run.obs[o.id]) x.classList.add('picked'); b.appendChild(x); });
    go = next('我有一个问题 →', s2, Object.keys(run.obs).length >= 2); add(b, outs, go); }

  function s2() { if (run.lifted) { setOar(1, 0); run.lifted = false; } var b = head(2, '你想问什么', '把你心里的疑问说出来。选一句最接近的，或者自己写。'), own = el('input', 'piq-in'), fb = el('div'); own.placeholder = '用我自己的话问（带问号或疑问词）……'; own.addEventListener('keydown', function (e) { e.stopPropagation(); });
    var prior = Q.items('question').filter(function (q) { return q.own && q.spot === 'pier'; }).slice(-1)[0];
    if (prior) { own.value = prior.title; add(b, say('你在自由探索时已经在这里记下过一个问题，可以直接用它，也可以改一改：')); }
    var ask = function (text, kind, isOwn, phil) { run.q = text; Q.log('question.ask', { text: text, short: text.slice(0, 12), own: !!isOwn, philosophical: !!phil, before: !run.hyp }); Q.addItem('question', { id: 'q1:' + run.id + ':q', title: text, own: !!isOwn });
      var c = head(2, '你的问题', '「' + text + '」'); add(c, say(kind || '这是你自己的问题。它会留在背包里，跟着你走完这一关。', phil ? 'good' : ''), el('p', 'dim', '注意你刚才做了一件事：没有直接下结论，而是先问了一个问题。'), next('想一想这个问题属于哪里 →', s3)); };
    L.questions.forEach(function (q) { var o = el('button', 'piq-opt', q.text); o.type = 'button'; o.onclick = function () { ask(q.text, q.kind, false, q.id !== 'thing'); }; b.appendChild(o); });
    add(b, own, fb, btn('就问这个', function () { var t = own.value.trim(), ev = Q.evalQuestion(t); fb.innerHTML = ''; if (!ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } ask(t, ev.feedback, true, ev.philosophical); }, 'gold')); }

  function s3() { var b = head(3, '用一张卡片：思想罗盘', '你手里有 Minest 的五张卡片。思想罗盘能告诉你：这个问题属于哪个领域，可以从哪些角度去想。把你的问题放进去，转一转外圈，确认它的位置。'), out = el('div');
    var after = function (r) { out.innerHTML = '';
      if (r && !r.failed) { var pl = r.placement || {}; add(out, say(pl.primary ? '罗盘把它放在：' + pl.primary + (pl.confirmed ? '。这是你确认过的位置。' : '。这是罗盘的建议，你还没有确认。') : '你没有给它定位。也可以，之后随时能回来。', pl.primary ? 'good' : ''), el('p', 'dim', '像"我凭什么知道"这样的问题，哲学里叫知识论（epistemology）。你不用记住这个词，只要知道：有一整个领域的人，在想你刚才问的事。')); }
      else { add(out, say('卡片没有打开（五张卡片在 Minest 的 tools/toolkit 里，单独打开小岛时够不着）。这一步先用下面的办法代替。', 'bad')); var done = false;
        [['知识论：我们怎样知道一件事', 1], ['伦理学：什么是应该做的', 0], ['美学：什么是美', 0]].forEach(function (o) { var x = el('button', 'piq-opt', o[0]); x.type = 'button'; x.onclick = function () { x.classList.add(o[1] ? 'ok' : 'no'); if (o[1] && !done) { done = true; Q.log('card.use', { card: 'compass', name: '思想罗盘', result: '（替代步骤）定位在知识论', fallback: true }); } }; out.appendChild(x); }); }
      out.appendChild(next('说出我现在的判断 →', s4)); };
    add(b, btn('打开思想罗盘', function () { P.openCard('compass', { input: run.q }, after); }, 'gold'), btn('先不用，继续', function () { after({ failed: false, placement: {} }); }), out); }

  function hypForm(b, cur, conf, onDone) { var pick = cur, row = el('div'), sl = el('input'), lab = el('label'); sl.type = 'range'; sl.min = 0; sl.max = 100; sl.step = 5; sl.value = conf; sl.style.width = '100%'; var upd = function () { lab.textContent = '我有多大把握：' + sl.value + '%'; }; sl.oninput = upd; upd();
    L.hypotheses.forEach(function (h) { var o = el('button', 'piq-opt' + (h.id === pick ? ' ok' : ''), h.text); o.type = 'button'; o.onclick = function () { pick = h.id; [].forEach.call(row.children, function (x) { x.classList.toggle('ok', x === o); }); }; row.appendChild(o); });
    add(b, row, lab, sl, next('就这样 →', function () { if (!pick) { P.toast('先选一个判断'); return; } onDone(pick, +sl.value); })); }
  function hypOf(id) { return L.hypotheses.filter(function (h) { return h.id === id; })[0]; }

  function s4() { var b = head(4, '你现在怎么看', '不用怕说错。把你此刻的判断和把握放下来，后面可以改。');
    hypForm(b, run.hyp, run.conf, function (id, conf) { run.hyp0 = run.hyp = id; run.conf0 = run.conf = conf; var h = hypOf(id); Q.log('hypothesis.set', { id: id, text: h.text, short: h.short, confidence: conf }); Q.addItem('reasoning', { id: 'q1:' + run.id + ':h0', title: '最初的判断', text: h.text + '（把握 ' + conf + '%）' }); s5(0); }); }

  function s5(i) { var S = L.statements; if (i >= S.length) return s5done(); var s = S[i], b = head(5, '哪些是看到的，哪些是推出来的', '下面的话，有的是你直接看到、摸到的；有的是从看到的东西往前多走了一步。一句一句分。（' + (i + 1) + ' / ' + S.length + '）'), out = el('div'), tries = 0;
    b.appendChild(say('「' + s.text + '」'));
    [['fact', '这是看到的（观察）'], ['infer', '这是推出来的（推测）']].forEach(function (o) { var x = btn(o[1], function () { tries++; var ok = o[0] === s.a; Q.log('classify.answer', { id: s.id, text: s.text, answer: o[0], correct: ok, first: tries === 1 });
        out.innerHTML = ''; if (ok) { if (tries === 1) run.firstRight++; add(out, say('对。' + s.why, 'good'), next(i + 1 < S.length ? '下一句 →' : '分完了 →', function () { s5(i + 1); })); }
        else { run.wrong++; Q.log('reasoning.error', { what: '把「' + s.text + '」当成了' + (o[0] === 'fact' ? '观察到的事实' : '推测'), step: 'classify' }); add(out, say('再想想。问自己一句：这是我直接看到、摸到的吗？还是我从看到的东西得出来的？', 'bad')); } }); b.appendChild(x); });
    b.appendChild(out); }
  function s5done() { var b = head(5, '你刚才用的是一个工具', '把"看到的"和"推出来的"分开，这个动作叫概念辨析。' + L.statements.length + ' 句里你一次分对了 ' + run.firstRight + ' 句' + (run.wrong ? '，错过 ' + run.wrong + ' 次，都改过来了。错了再改，比一次全对更说明你在想。' : '。'));
    if (Q.unlockTool('distinguish', 'q1')) Q.addItem('tool', { id: 'tool:distinguish', title: '概念辨析', tool: 'distinguish' });
    Q.useTool('distinguish', { name: '概念辨析', sound: run.firstRight >= 4, context: 'story', result: '把 ' + L.statements.length + ' 句话分成了观察和推测，一次分对 ' + run.firstRight + ' 句' });
    add(b, say('🔓 解锁工具：概念辨析。它会留在你的工具箱里，以后任何问题都能用。', 'good'), el('p', 'dim', '它的边界：分清了概念，不等于知道哪个说法是对的。要知道对不对，还得去检验。'), next('那就去检验 →', s6)); }

  function s6() { var t = L.test, b = head(6, '带着预测去检验', '检验一个说法的办法：先问"如果它是对的，我应该看到什么"，再去看。'), out = el('div'); setOar(1, 0); run.lifted = false; b.appendChild(picture('bent'));
    b.appendChild(say(t.ask));
    t.options.forEach(function (o) { var x = el('button', 'piq-opt', o[1]); x.type = 'button'; x.onclick = function () { if (run.predicted) return; run.predicted = o[0]; run.predictOk = o[0] === t.implied; x.classList.add(run.predictOk ? 'ok' : 'no');
        Q.log('predict', { claim: t.claim, text: o[1], correct: run.predictOk }); if (!run.predictOk) Q.log('reasoning.error', { what: '从「' + t.claim + '」推预测时没有推对：弯的桨提出来应该还是弯的', step: 'predict' });
        add(out, say(run.predictOk ? '对：如果它真是弯的，出了水也该是弯的。这就是这个说法许下的"诺言"。' : '想一想：如果一支桨真的弯了，离开水它会自己变直吗？不会。所以「' + t.claim + '」许下的诺言是：提出来还是弯的。', run.predictOk ? 'good' : 'bad'), next('把桨提出水面 →', function () {
          setOar(0, 1); run.lifted = true; if (!run.obs.lift) { run.obs.lift = 1; Q.log('observe', { id: 'lift', method: 'lift', label: '把桨提出水面', short: '提出水面：直的', result: '整支桨是直的', bearing: 'refutes' }); }
          var c = head(6, t.outcome, t.verdict); c.appendChild(picture('out'));
          if (Q.unlockTool('counterexample', 'q1')) Q.addItem('tool', { id: 'tool:counterexample', title: '反例检验', tool: 'counterexample' });
          Q.useTool('counterexample', { name: '反例检验', sound: run.predictOk, context: 'story', result: '「' + t.claim + '」→ 应该"提出来还是弯的" → 看到的是直的 → 遇到反例' });
          Q.addItem('reasoning', { id: 'q1:' + run.id + ':test', title: '一次检验', text: '如果桨是弯的，提出来应该还是弯的；提出来是直的；所以"桨是弯的"站不住。' });
          add(c, say('🔓 解锁工具：反例检验。', 'good'), el('p', 'dim', '它的边界：一个反例能推翻"桨是弯的"，但它没有证明"是水让光拐了弯"。那是另一个推测，要另外检验。'), next('现在你怎么看 →', s7)); })); }; b.appendChild(x); });
    b.appendChild(out); }

  function s7() { var b = head(7, '现在你怎么看', '你一开始说的是：「' + hypOf(run.hyp0).text + '」，把握 ' + run.conf0 + '%。看过证据之后，可以改，也可以不改。');
    hypForm(b, run.hyp, run.conf, function (id, conf) { var changed = id !== run.hyp0, wasRight = run.hyp0 === 'straight', toward = id === 'straight', stubborn = id === 'bent';
      var calibrated = (run.hyp0 === 'bent' && id !== 'bent') || (wasRight && id === 'straight' && conf >= run.conf0) || (run.hyp0 === 'unknown' && toward);
      run.hyp = id; run.conf = conf; var h = hypOf(id);
      Q.log('judgement.revise', { from: run.hyp0, to: id, text: h.text, short: h.short, confidence: conf, changed: changed, towardEvidence: changed && toward, wasRight: wasRight, calibrated: calibrated });
      Q.addItem('reasoning', { id: 'q1:' + run.id + ':h1', title: changed ? '修正后的判断' : '检验后的判断', text: h.text + '（把握 ' + conf + '%）' });
      var c = head(7, changed ? '你改了判断' : '你保持了判断');
      if (stubborn) { Q.log('reasoning.error', { what: '证据反对「桨是弯的」，判断没有改', step: 'revise' }); add(c, say('你仍然认为桨是弯的。可是：你摸过它是直的，提出水面它是直的。一个说法遇到了反例还不改，就不再是判断，而是坚持。', 'bad'), btn('我再想想', s7), next('我还是这样认为，继续 →', s8)); return; }
      add(c, say(changed ? '一开始是「' + hypOf(run.hyp0).short + '」，现在是「' + h.short + '」。因为证据而改变看法，不是丢脸的事，是这一关最重要的一个动作。' : (wasRight ? '你一开始就判断对了，而且现在你知道凭什么对：不只是因为你这样觉得，而是它经住了检验。' : '你说"还不确定"。这是诚实的。不过想一想：摸过、提出来看过之后，还有什么让你不确定？'), 'good'), next('这件事教了我什么 →', function () { s8(0); })); }); }

  function s8(i) { var C = L.concepts.filter(function (c) { return c.options; }); i = i || 0;
    if (i === 0 && !run.gained) { run.gained = 1; L.concepts.forEach(function (c) { Q.gainConcept(c.id, { title: c.title, en: c.en, def: c.def, how: '第一关', level: 1 }); }); if (run.firstRight >= 4) { Q.setLevel('observation', 2, '分对了多数句子'); Q.setLevel('inference', 2, '分对了多数句子'); } if (run.predictOk) Q.setLevel('evidence', 2, '预测对了检验的结果'); if (run.hyp !== 'bent') Q.setLevel('appearance', 2, '接受了"看起来"和"本来"可以不一样'); }
    if (i >= C.length) return s9(0);
    var c = C[i], b = head(8, '概念：' + c.title, c.ask), out = el('div'), tries = 0;
    c.options.forEach(function (o) { var x = el('button', 'piq-opt', o[1]); x.type = 'button'; x.onclick = function () { tries++;
        if (o[0] === 'right') { x.classList.add('ok'); out.innerHTML = ''; var mine = el('input', 'piq-in'), fb = el('div'); mine.placeholder = '不照抄，用你自己的话再说一遍（可以不填）'; mine.addEventListener('keydown', function (e) { e.stopPropagation(); });
          add(out, say(c.def, 'good'), mine, fb, next(i + 1 < C.length ? '下一个概念 →' : '把它们连起来 →', function () { var t = mine.value.trim(), ev = Q.evalDefinition(t, c); fb.innerHTML = ''; if (!ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } if (t) Q.addItem('concept', { id: c.id, mine: t }); if (tries === 1 || ev.level3) Q.setLevel(c.id, 3, ev.level3 ? '用自己的话抓住了边界' : '一次选对了它的意思'); s8(i + 1); })); }
        else { x.classList.add('no'); Q.correct(c.id, o[1], c.def, o[2]); out.innerHTML = ''; out.appendChild(say('这是一个常见的想法，但不对。' + o[2], 'bad')); } }; b.appendChild(x); });
    b.appendChild(out); }

  function s9(i) { if (i >= L.links.length) return s10(); var k = L.links[i], b = head(9, '把概念连起来', k.ask), out = el('div');
    k.options.forEach(function (o) { var x = el('button', 'piq-opt', o[1]); x.type = 'button'; x.onclick = function () { if (o[0] === 'right') { x.classList.add('ok'); Q.link(k.from, k.to, k.type, o[1]); out.innerHTML = ''; add(out, say('记下了：' + o[2] + '。', 'good'), next(i + 1 < L.links.length ? '还有一条 →' : '看看背包 →', function () { s9(i + 1); })); } else { x.classList.add('no'); Q.log('reasoning.error', { what: '对两个概念的关系选错了：' + o[1], step: 'link' }); out.innerHTML = ''; out.appendChild(say('回到桨上想：你是从"看起来折了"得出"断了"的。', 'bad')); } }; b.appendChild(x); });
    b.appendChild(out); }

  function s10() { var b = head(10, '你的背包里现在有什么', '登岛的时候它是空的。'); Q.link('appearance', 'observation', 'related', '观察给你的是表象');
    L.concepts.forEach(function (c) { var it = Q.item(c.id), d = el('div', 'piq-card'); add(d, add(el('div'), el('b', '', it.title), P.pips(it.level)), el('p', 'dim', Core().LEVELS[it.level] + (it.corrections.length ? '　修正过 ' + it.corrections.length + ' 个误解' : '')), el('p', '', it.mine || it.def)); b.appendChild(d); });
    add(b, el('p', 'dim', '另外还有：' + Q.items('observation').length + ' 条观察、' + Q.items('question').length + ' 个问题、' + Q.items('reasoning').length + ' 步推理、' + Object.keys(Q.tools()).length + ' 个工具。'), el('p', 'dim', '圆点表示理解的程度，不是数量。要到第四格，得把它用到一个新的问题上。'));
    P.mirror(); add(b, next('试试用到别的事情上 →', function () { s11(0); })); }

  function s11(i) { var c = run.transfer, S = c.statements; if (i === 0 && !run.tr) run.tr = { right: 0, wrong: 0 };
    if (i >= S.length) return s11next();
    var b = head(11, c.title, c.text), out = el('div'), tries = 0; add(b, el('p', 'dim', '这一次没有桨，也没有提示。用你刚学的办法：这句话是看到的，还是推出来的？（' + (i + 1) + ' / ' + S.length + '）'), say('「' + S[i][0] + '」'));
    [['fact', '看到的（观察）'], ['infer', '推出来的（推测）']].forEach(function (o) { b.appendChild(btn(o[1], function () { tries++; var ok = o[0] === S[i][1]; if (ok) { if (tries === 1) run.tr.right++; s11(i + 1); } else { run.tr.wrong++; out.innerHTML = ''; out.appendChild(say('再想想：这是直接看到的吗？', 'bad')); } })); });
    add(b, out, btn('给我一点提示', function () { run.hints++; out.innerHTML = ''; out.appendChild(say('回想那支桨："看起来折了"是看到的，"断了"是推出来的。')); })); }
  function s11next() { var c = run.transfer, b = head(11, c.title, c.next.ask), out = el('div'), done = false;
    c.next.options.forEach(function (o) { var x = el('button', 'piq-opt', o[1]); x.type = 'button'; x.onclick = function () { if (done) return; done = true; var good = o[0] === 'good', success = good && run.tr.right >= c.statements.length - 1; x.classList.add(good ? 'ok' : 'no');
        Q.log('transfer.attempt', { 'case': c.id, title: c.title, short: c.short, success: success, hints: run.hints, right: run.tr.right, of: c.statements.length, next: good, concepts: ['observation', 'inference'] });
        if (success) { ['observation', 'inference'].forEach(function (id) { Q.useConcept(id, c.title); if (Q.item(id).level >= 2) Q.setLevel(id, 4, '用到了新的问题上：' + c.title); }); Q.useConcept('evidence', c.title); Q.useTool('distinguish', { name: '概念辨析', sound: true, context: 'transfer', result: c.title }); }
        add(out, say((success ? '你把它用到了一件新的事上。' : good ? '下一步选对了，不过前面的分辨错得多了一点。再玩一次会换一道题。' : '这一步等于把推测当成了事实。') + c.next.why, success ? 'good' : 'bad'), next('回头看看 →', s12)); }; b.appendChild(x); });
    b.appendChild(out); }

  function s12() { var R = L.reflect, b = head(12, '回头看', R.ask), pick = null, row = el('div'), ta = el('textarea', 'piq-in'), fb = el('div'); ta.placeholder = '写一两句：我原来怎么想的，后来为什么变了……'; ta.addEventListener('keydown', function (e) { e.stopPropagation(); });
    R.steps.forEach(function (s) { var x = btn(s[1], function () { pick = s[0]; [].forEach.call(row.children, function (y) { y.classList.toggle('picked', y === x); }); }); row.appendChild(x); });
    add(b, row, ta, fb, next('完成这一关 →', function () { var t = ta.value.trim(), ev = Q.evalReflection(t); fb.innerHTML = ''; if (!ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } var actual = run.hyp0 === 'bent' || run.wrong > 0 || !run.predictOk, named = !!pick && (pick !== 'none' ? actual : !actual);
      Q.log('reflect', { text: t, step: pick, namedError: named && pick !== 'none', substantive: !!ev.substantive }); if (t) Q.addItem('reflection', { id: 'q1:' + run.id + ':rf', title: '第一关的反思', text: t });
      Q.finishRun({ hyp0: run.hyp0, hyp: run.hyp, firstRight: run.firstRight, wrong: run.wrong, predictOk: run.predictOk, transfer: run.transfer.id }); P.mirror(); fin(); })); }

  function fin() { var b = body(); b.innerHTML = ''; P.ui.title.textContent = L.title + ' · 完成'; P.ui.sub.textContent = '观察不等于知道'; run.stage = 99; P.onClose = null; setOar(1, 0);
    add(b, el('h3', '', '你带走了什么'), say('看到的，不一定就是本来的样子。在"我看到了"和"所以是这样"之间，隔着一步推测；这一步要靠证据来撑。', 'good'));
    var ab = Q.abilities(); Core().ABILITIES.forEach(function (a) { var o = ab[a.id]; add(b, add(el('p'), el('b', '', a.zh), P.pips(o.level), el('span', 'dim', '　' + o.levelName + '　' + o.evidence.length + ' 条证据'))); });
    add(b, el('p', 'dim', '这些不是分数。每一格背后都是你刚才实际做过的事，在"思考能力"里可以逐条看到。'),
      next('看我的思考是怎么长出来的 →', function () { P.go('replay'); }), btn('打开知识背包', function () { P.go('pack'); }), btn('再走一遍（换一道迁移题）', start), btn('回到岛上', P.close));
    add(b, el('h4', '', '带回生活'), el('p', '', '下次你心里冒出"他一定是……""这肯定是……"的时候，停一下，问自己：这是我看到的，还是我推出来的？'));
  }
  function Core() { return root.PIQuestCore; }

  P.onIsland = function (v) { V = v; T = root.THREE; oar = buildOar();
    mark = el('div', 'piq-mark'); add(mark, el('i', '', '?'), el('b', '', '桨怎么了？· 按 E')); mark.addEventListener('click', function (e) { e.stopPropagation(); start(); }); document.body.appendChild(mark);
    root.addEventListener('keydown', function (e) { if (e.code === 'KeyE' && near && !V.S.ui && !V.S.cine) { e.stopImmediatePropagation(); e.preventDefault(); start(); } }, true);
    tick(); };
  P.startLevel1 = start; P.level1 = { run: function () { return run; }, setOar: setOar };
  if (P.island()) P.onIsland(P.island());
})(window);
