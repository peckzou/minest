/* Philosophers' Island · Quest — the island side (window.PIQuest). An add-on like zelda-skin.js and entry-rings.js: it
   waits for the island (window.__philosophersIsland), adds one key (Q) and one panel, and never touches the island's own
   scene, keys or panels.
     the panel   four modes that share one record (Story · Challenge · Free exploration · Knowledge builder), the
                 knowledge backpack, the thought toolbox, the growth replay and the abilities
     the bridge  Minest's five cards are opened as they are (tools/toolkit/index.html, same origin, in a frame);
                 what the explorer learned is also written into the cards' own store (MinestKS) with provenance 'user'
   The first quest itself is quest-level1.js. Nothing here is stored outside minest.pi.quest.v1 and the cards' store. */
(function (root) {
  'use strict';
  var Core = root.PIQuestCore, D = root.PIQuestData; if (!Core || !D || root.PIQuest) return;
  var Q = Core.create(root.localStorage), V = null, ui = {}, view = 'modes', sideMode = false;
  var KIND = { concept: '概念', question: '问题', observation: '观察', reasoning: '推理', framework: '框架', tool: '工具', reflection: '反思', transfer: '迁移' };
  var KCOL = { concept: '#e9c46a', question: '#ff8fa3', observation: '#8fd0ff', reasoning: '#b58cff', tool: '#7ddc9a', reflection: '#f3ecd6', transfer: '#ffb86b', framework: '#6fe3ff' };
  var REL = [['leads-to', '引出'], ['supports', '支持'], ['refutes', '反驳'], ['belongs-to', '属于'], ['applies-to', '应用于'], ['related', '相关']];

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, fn, cls) { var b = el('button', 'piq-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.onclick = fn; return b; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(typeof arguments[i] === 'string' ? document.createTextNode(arguments[i]) : arguments[i]); return p; }
  function say(text, cls) { return el('div', 'piq-say' + (cls ? ' ' + cls : ''), text); }
  function pips(n, of) { var s = el('span', 'piq-pips'); for (var i = 1; i <= (of || 4); i++) s.appendChild(el('u', i <= n ? 'on' : '')); return s; }
  var toastT = 0; function toast(t) { ui.toast.textContent = t; ui.toast.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(function () { ui.toast.style.display = 'none'; }, 3200); }
  function otherOpen() { var p = V && V.portals; try { return !!(p && ((p.isModalOpen && p.isModalOpen()) || (p.isDialogueOpen && p.isDialogueOpen()) || (p.isReaderOpen && p.isReaderOpen()) || (p.isHoloOpen && p.isHoloOpen()))); } catch (e) { return false; } }

  // ------------------------------------------------------------------ the panel
  function open(v, side) { if (v) view = v; sideMode = !!side; ui.root.classList.add('on'); ui.root.classList.toggle('side', sideMode); if (V) { V.S.ui = true; if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } ui.key.classList.remove('new'); render(); }
  function close() { dropFig(); ui.root.classList.remove('on'); api.closedAt = Date.now(); stopReplay(); if (V && !otherOpen()) V.S.ui = false; if (api.onClose) { var f = api.onClose; api.onClose = null; f(); } }
  function isOpen() { return ui.root.classList.contains('on'); }
  var NAV = [['modes', '四种模式'], ['story', '· 故事'], ['challenge', '· 挑战'], ['explore', '· 自由探索'], ['builder', '· 知识构建'], null, ['pack', '知识背包'], ['tools', '思想工具箱'], ['cards', '五张卡片'], ['pkb', '个人知识库 5.0'], ['replay', '成长回放'], ['ability', '思考能力']];
  function render() {
    ui.nav.innerHTML = ''; NAV.forEach(function (n) { if (!n) { ui.nav.appendChild(el('hr')); return; } var b = el('button', view === n[0] ? 'on' : '', n[1]); b.onclick = function () { go(n[0]); }; ui.nav.appendChild(b); });
    dropFig(); ui.body.innerHTML = ''; ui.body.scrollTop = 0; stopReplay(); ui.root.classList.toggle('game', !!api.game[view]);
    var T = { modes: ['思想之旅', '从一无所知开始：发现问题，学会概念，用工具解决问题'], story: ['故事模式', '沿着岛上已有的地方，一关一关地学（共七关）'], challenge: ['哲学挑战', '用已经解锁的工具，解决独立的问题'], explore: ['自由探索', '岛上的每个地方都藏着一个问题'], builder: ['知识构建', '整理、连接、扩展你自己的知识体系'], pack: ['知识背包', '你的个人知识库：不看收了多少，看懂了多少'], tools: ['思想工具箱', '十件哲学与行动工具，解锁之后可以反复用、自由组合'], cards: ['五张卡片', 'Minest 的五张卡片，在岛上当工具用'], pkb: ['个人知识库 5.0', '三步大脑 · 概念工具箱 · 知识页与决策直通'], replay: ['知识成长回放', '你的知识网络是怎样从空白长出来的'], ability: ['思考能力', '只看你在任务里实际做了什么'] }[view] || api.titles[view] || ['', ''];
    ui.title.textContent = T[0]; ui.sub.textContent = T[1];
    (VIEWS[view] || VIEWS.modes)(ui.body);
  }
  function go(v) { view = v; if (sideMode) { sideMode = false; ui.root.classList.remove('side'); } if (['story', 'challenge', 'explore', 'builder'].indexOf(v) >= 0) Q.setMode(v); render(); }
  var VIEWS = {};

  VIEWS.modes = function (b) {
    var st = Q.state(), nC = Q.items('concept').length, done = Object.keys(st.runs).filter(function (k) { return st.runs[k].finishedAt; }).length;
    add(b, el('p', '', nC ? '你的背包里有 ' + nC + ' 个概念，完成过 ' + done + ' 次任务。四种模式用的是同一份背包和同一份学习记录。' : '你刚到岛上，还什么都不知道。这正是开始的地方。'));
    var g = el('div', 'piq-grid'); [['story', '故事模式 Story', '沿着岛上的地方，从第一个问题开始，一关一关地学会概念和工具。', '从这里开始'], ['challenge', '哲学挑战 Challenge', '独立的小问题。用你已经解锁的思想工具去解。', Object.keys(Q.tools()).length ? '有 ' + D.CHALLENGES.length + ' 个挑战' : '先完成第一关，解锁工具'], ['explore', '自由探索 Free', '不按顺序。走到哪里，就在哪里发现问题，记下你自己的疑问。', D.SPOTS.length + ' 个地方'], ['builder', '知识构建 Builder', '把背包里的概念连起来，改成自己的话，长成你自己的体系。', nC ? nC + ' 个概念可以整理' : '背包还是空的']].forEach(function (m) {
      var c = el('div', 'piq-card go'); add(c, el('b', '', m[1]), el('p', '', m[2]), el('span', 'dim', m[3])); c.onclick = function () { go(m[0]); }; g.appendChild(c); }); b.appendChild(g);
    if (!nC) add(b, el('h4', '', '第一步'), btn('前往栈桥，面对第一个问题 →', function () { api.startLevel1(); }, 'gold'));
  };

  VIEWS.story = function (b) {
    var st = Q.state(); D.QUESTS.forEach(function (q) { var runs = Object.keys(st.runs).map(function (k) { return st.runs[k]; }).filter(function (r) { return r.quest === q.id && r.finishedAt; });
      var c = el('div', 'piq-card' + (q.status === 'playable' ? '' : ' lock')); add(c, el('b', '', '第 ' + q.no + ' 关 · ' + q.title), el('span', 'dim', '　' + q.question), el('p', '', q.anomaly), el('p', 'dim', '地点：' + q.place + '　人物：' + q.who));
      add(c, el('p', 'dim', '会用到：' + q.tools.map(function (t) { return D.tool(t).name; }).join('、') + '　卡片：' + q.cards.map(function (k) { return D.CARDS.filter(function (x) { return x.id === k; })[0].zh; }).join('、')));
      if (q.status === 'playable') add(c, btn(runs.length ? '再走一遍（换一道迁移题）' : '开始第 ' + q.no + ' 关 →', function () { api.startQuest ? api.startQuest(q.id) : api.startLevel1(); }, 'gold'), runs.length ? el('span', 'dim', '已完成 ' + runs.length + ' 次') : null); else add(c, el('span', 'dim', '即将开放'));
      b.appendChild(c); });
  };

  // ------------------------------------------------------------------ the toolbox and the tool runner
  /* each tool has a picture of its own (quest-figures.js on the live stage, quest-stage.js). One stage at a time:
     in the toolbox it shows the tool whose card was last touched; in a tool it follows what is being written. */
  var fig = null;
  function dropFig() { if (fig) { try { fig.destroy(); } catch (e) {} fig = null; } }
  function showFig(host, t, vals) { dropFig(); var PF = root.PIQuestFigures; host.innerHTML = ''; if (!PF || !PF.has(t.id)) return null; fig = PF.mount(host, t, vals); return fig; }
  VIEWS.tools = function (b) {
    add(b, el('p', 'dim', '工具在完成对应的任务后解锁。每个工具都写明了什么时候用、到哪里就不管用了。'));
    var stageHost = el('div', 'piq-fig'), cap = el('p', 'dim piq-figcap'), firstOpen = D.TOOLS.filter(function (t) { return Q.tools()[t.id]; })[0] || D.TOOLS[0];
    function preview(t, card) { showFig(stageHost, t); cap.textContent = t.name + ' · ' + t.en + '　点画面上的光点，看这一步问的是什么'; [].forEach.call(b.querySelectorAll('.piq-card.at'), function (x) { x.classList.remove('at'); }); if (card) card.classList.add('at'); }
    if (root.PIQuestFigures && root.PIQuestFigures.has(firstOpen.id)) add(b, stageHost, cap);
    D.TOOLS.forEach(function (t) { var o = Q.tools()[t.id], q = D.QUESTS.filter(function (x) { return x.id === t.by; })[0];
      var c = el('div', 'piq-card' + (o ? '' : ' lock')); c.addEventListener('click', function (e) { if (!e.target.closest('button')) preview(t, c); }); if (t === firstOpen) setTimeout(function () { if (view === 'tools' && stageHost.isConnected) preview(t, c); }, 0);
      add(c, el('b', '', t.name), el('span', 'dim', '　' + t.en + (o ? '　用过 ' + o.uses + ' 次' : '　完成第 ' + q.no + ' 关「' + q.title + '」后解锁')), el('p', '', '什么时候用：' + t.when), el('p', 'dim', '边界：' + t.limits));
      if (o) add(c, btn('用它想一个问题', function () { runTool(t.id, { context: Q.mode() === 'story' ? 'free' : Q.mode() }); }, 'gold'), t.card ? btn(t.card.label, function () { openCard(t.card.card, t.card); }) : null);
      b.appendChild(c); });
  };
  /** the tool's own steps as a form; the tool's check answers what was actually entered */
  function runTool(id, o) {
    o = o || {}; var t = D.tool(id), b = ui.body, vals = Object.assign({}, o.seed || {}); view = 'tools'; dropFig(); b.innerHTML = ''; ui.title.textContent = t.name; ui.sub.textContent = t.when;
    if (o.text) add(b, say(o.text));
    var figHost = el('div', 'piq-fig'), inputs = {};
    function live() { var v = Object.assign({}, vals); Object.keys(inputs).forEach(function (k) { v[k] = inputs[k][1] === 'list' ? inputs[k][0].value.split('\n') : inputs[k][0].value; }); return v; }
    b.appendChild(figHost); showFig(figHost, t, live);
    function at(sid) { if (fig) { fig.select(sid); fig.wake(); } } t.steps.forEach(function (s) { var lab = el('label', '', s.label + (s.optional ? '（可以不填）' : '')); b.appendChild(lab);
      if (s.type === 'choice') { var row = el('div'); s.options.forEach(function (op) { var x = btn(op[1], function () { vals[s.id] = op[0]; at(s.id); [].forEach.call(row.children, function (y) { y.classList.toggle('picked', y === x); }); }); if (vals[s.id] === op[0]) x.classList.add('picked'); row.appendChild(x); }); b.appendChild(row); }
      else { var i = el(s.type === 'list' ? 'textarea' : 'input', 'piq-in'); if (s.hint) i.placeholder = s.hint; if (vals[s.id]) i.value = Array.isArray(vals[s.id]) ? vals[s.id].join('\n') : vals[s.id]; i.addEventListener('keydown', function (e) { e.stopPropagation(); }); i.addEventListener('focus', function () { at(s.id); }); i.addEventListener('input', function () { if (fig) fig.wake(); }); inputs[s.id] = [i, s.type]; b.appendChild(i); } });
    var out = el('div'); add(b, btn('检查我的推理', function () {
      Object.keys(inputs).forEach(function (k) { vals[k] = inputs[k][1] === 'list' ? inputs[k][0].value.split('\n') : inputs[k][0].value; });
      var r = t.check(vals); r.inputs = vals; out.innerHTML = '';
      r.notes.forEach(function (n) { out.appendChild(say((n.ok ? '✓ ' : '✗ ') + n.text, n.ok ? 'good' : 'bad')); });
      var pass = o.pass ? o.pass(r) : r.sound;
      Q.useTool(id, { name: t.name, sound: !!r.sound, context: o.context || 'free', result: r.result, challenge: o.challenge || null });
      if (!r.sound) Q.log('reasoning.error', { what: '「' + t.name + '」里有一步没站住：' + (r.notes.filter(function (n) { return !n.ok; })[0] || {}).text, tool: id });
      if (r.sound) { Q.addItem('reasoning', { title: t.name + (o.title ? ' · ' + o.title : ''), text: r.result, tool: id }); add(out, say('结论：' + r.result, 'good')); }
      add(out, el('p', 'dim', '这个工具的边界：' + t.limits));
      if (o.challenge) add(out, say(pass ? '挑战完成。' + (o.why || '') : '还没有完成：' + (o.hintText || '改一改再检查。可以错，错了会被记下来，改过来也会。'), pass ? 'good' : 'bad'));
      if (o.done) o.done(r, pass);
    }, 'gold'), btn('返回', function () { go(o.back || 'tools'); }), out);
    if (t.card) add(b, el('h4', '', '想做得更完整'), btn(t.card.label, function () { openCard(t.card.card, t.card); }));
  }

  VIEWS.challenge = function (b) {
    if (!Object.keys(Q.tools()).length) { add(b, say('挑战要用思想工具来解。先去故事模式完成第一关，解锁最初的两个工具。'), btn('去第一关', function () { api.startLevel1(); }, 'gold')); return; }
    var done = {}; Q.state().events.forEach(function (e) { if (e.type === 'challenge.pass') done[e.data.id] = 1; });
    D.CHALLENGES.forEach(function (c) { var t = D.tool(c.tool), ok = Q.toolOpen(c.tool) && (!c.combo || Q.toolOpen(c.combo));
      var card = el('div', 'piq-card' + (ok ? '' : ' lock')); add(card, el('b', '', c.title + (done[c.id] ? ' ✓' : '')), el('p', '', c.text), el('p', 'dim', '工具：' + t.name + (c.combo ? ' + ' + D.tool(c.combo).name + '（组合）' : '')));
      if (ok) add(card, btn(done[c.id] ? '再做一次' : '接受挑战', function () { var secondStep = function () { runTool(c.tool, { context: 'challenge', challenge: c.id, title: c.title, text: c.text, seed: c.seed, pass: c.pass, why: c.why, hintText: '提示：' + c.hint, back: 'challenge', done: function (r, pass) { if (pass && !done[c.id]) { done[c.id] = 1; Q.log('challenge.pass', { id: c.id, title: c.title }); Q.log('transfer.attempt', { title: '挑战 · ' + c.title, short: c.title, success: true, hints: 1, concepts: [] }); } } }); };
        if (c.combo) { var ct = D.tool(c.combo); runTool(c.combo, { context: 'challenge', title: c.title + '（第一步）', text: c.text + '\n\n第一步：先用「' + ct.name + '」完成前置分析，通过后进入第二步「' + t.name + '」。', seed: c.comboSeed || { a: '看到的（夜里有灯）', b: '推出来的（有人住）' }, back: 'challenge', done: function (r) { if (r.sound) add(ui.body, btn('第二步：' + t.name + ' →', secondStep, 'gold')); } }); } else secondStep(); }, 'gold'));
      b.appendChild(card); });
  };

  VIEWS.explore = function (b) {
    add(b, el('p', '', '不用按顺序。去一个地方，看一看那里有什么，然后记下你自己的问题。写下的问题会在对应关卡里直接接着用！'));
    var mine = Q.items('question').filter(function (q) { return q.own; });
    D.SPOTS.forEach(function (s) { var c = el('div', 'piq-card'), mineHere = mine.filter(function (q) { return q.spot === s.id; }), qObj = D.QUESTS.filter(function (q) { return q.id === s.quest; })[0];
      add(c, el('b', '', s.name), el('p', '', '你会看到：' + s.see), el('p', 'dim', '别人在这里问过：' + s.seed));
      mineHere.forEach(function (q) { c.appendChild(say('我的问题：' + q.title)); });
      var i = el('input', 'piq-in'), fb = el('div'); i.placeholder = '写下你自己的问题（带问号或疑问词）……'; i.addEventListener('keydown', function (e) { e.stopPropagation(); });
      add(c, i, fb, btn('去那里看看', function () { var p = spotPos(s); if (p) { close(); V.teleport({ mode: 'walk', p: [p[0], p[1] + 2, p[2] + 2.5], t: [p[0], p[1] + 1.5, p[2] - 6] }); toast('到了。看一看，再按 Q 记下你的问题'); } }), btn('记下我的问题', function () { var t = i.value.trim(), ev = Q.evalQuestion(t); fb.innerHTML = ''; if (!ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } Q.log('observe', { method: 'explore:' + s.id, label: '在' + s.name + '看到', short: s.name, result: s.see }); Q.log('question.ask', { text: t, short: t.slice(0, 12), own: true, philosophical: ev.philosophical, spot: s.id }); Q.addItem('question', { title: t, own: true, spot: s.id }); toast(ev.feedback); mirror(); render(); }, 'gold'));
      if (qObj && qObj.status === 'playable') add(c, btn('进入第 ' + qObj.no + ' 关：' + qObj.title, function () { api.startQuest ? api.startQuest(qObj.id) : api.startLevel1(); }));
      b.appendChild(c); });
  };
  function spotPos(s) { if (s.at) return [s.at[0] + 0.5, 40, s.at[1]]; var p = (V.world.PHILOSOPHERS || []).filter(function (x) { return x.id === s.hall; })[0]; if (!p) return null; return [p.x + 0.5, isFinite(p.gy) ? p.gy : 40, p.z + Math.floor(p.d / 2) + 3.5]; }

  // ------------------------------------------------------------------ the backpack
  VIEWS.pack = function (b) {
    var all = Q.items(); if (!all.length) { add(b, say('背包是空的。你还没有任何概念、问题和工具。'), btn('去发现第一个问题', function () { api.startLevel1(); }, 'gold')); return; }
    Object.keys(KIND).forEach(function (k) { var a = Q.items(k); if (!a.length) return; add(b, el('h4', '', KIND[k] + ' · ' + a.length));
      a.forEach(function (it) { var c = el('div', 'piq-card');
        if (k === 'concept') { add(c, add(el('div'), el('b', '', it.title), el('span', 'dim', it.en ? '　' + it.en : ''), pips(it.level)), el('p', 'dim', '理解：' + Core.LEVELS[it.level] + '　用过 ' + it.uses + ' 次' + (it.corrections.length ? '　修正过 ' + it.corrections.length + ' 个误解' : '')));
          if (it.def) add(c, el('p', '', it.def));
          var m = el('input', 'piq-in'), fb = el('div'); m.placeholder = '用我自己的话说（不照搬参考说法）……'; m.value = it.mine || ''; m.addEventListener('keydown', function (e) { e.stopPropagation(); }); m.onchange = function () { var val = m.value.trim(), ev = Q.evalDefinition(val, it); fb.innerHTML = ''; if (!ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } Q.addItem('concept', { id: it.id, mine: val }); if (ev.level3 && it.level === 2) Q.setLevel(it.id, 3, '在背包里用自己的话准确表述'); if (ev.feedback) fb.appendChild(say(ev.feedback, 'good')); mirror(); }; c.appendChild(m); c.appendChild(fb);
          it.corrections.forEach(function (x) { c.appendChild(say('修正过的误解：' + x.wrong + ' → ' + x.right, 'bad')); });
          it.links.forEach(function (l) { c.appendChild(el('p', 'dim', '→ ' + (l.note || (REL.filter(function (r) { return r[0] === l.type; })[0] || [0, l.type])[1]) + ' → ' + ((Q.item(l.to) || {}).title || l.to))); });
        } else add(c, el('b', '', it.title || KIND[k]), it.text ? el('p', '', it.text) : null, it.own ? el('span', 'dim', '我自己提的') : null);
        b.appendChild(c); }); });
    add(b, el('h4', '', '同步与带走'),
      api.syncPKB ? btn('⚡ 直接同步到个人知识库 5.0', function () { api.syncPKB(false); }, 'gold') : null,
      api.openPKB ? btn('🧠 打开个人知识库 5.0', function () { api.openPKB('pages', '查看已同步的知识页'); }) : null,
      btn('导出 Markdown', function () { download('philosophy-island-backpack.md', Q.markdown()); }),
      btn('导出完整记录 JSON', function () { download('philosophy-island-record.json', Q.exportJSON()); }),
      btn('清空，重新从零开始', function () { if (root.confirm('清空全部学习记录和背包？这一步不能撤销。')) { Q.reset(); render(); } }));
  };
  function download(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name; a.click(); }

  // ------------------------------------------------------------------ abilities
  VIEWS.ability = function (b) {
    var ab = Q.abilities(); add(b, el('p', 'dim', '这里没有经验值。每一格都对应你在任务里实际做过的一件事，点开可以看到是哪一件。打开面板、点按钮、花了多少时间都不算。'));
    Core.ABILITIES.forEach(function (a) { var o = ab[a.id], c = el('div', 'piq-card'); add(c, add(el('div'), el('b', '', a.zh), el('span', 'dim', '　' + a.en + '　' + o.levelName), pips(o.level)), el('p', 'dim', a.what));
      var bar = el('div', 'piq-bar'), u = el('u'); u.style.width = Math.min(100, o.score / 16 * 100) + '%'; bar.appendChild(u); c.appendChild(bar);
      if (!o.evidence.length) c.appendChild(el('p', 'dim', '还没有证据。')); else { var d = el('details'), s = el('summary', 'dim', o.evidence.length + ' 条证据'); d.appendChild(s); o.evidence.slice().reverse().forEach(function (e) { d.appendChild(el('p', 'dim', '· ' + e.text)); }); c.appendChild(d); }
      b.appendChild(c); });
  };

  // ------------------------------------------------------------------ the network, drawn (replay and builder share it)
  function layout(nodes, links, w, h) {
    var pos = {}, groups = { observation: 0.14, question: 0.32, reasoning: 0.5, tool: 0.5, concept: 0.72, transfer: 0.9, reflection: 0.9, framework: 0.72 }, count = {};
    nodes.forEach(function (n) { var k = n.kind, i = count[k] = (count[k] || 0) + 1, col = groups[k] != null ? groups[k] : 0.5, off = (k === 'tool' || k === 'reflection') ? 0.62 : 0; pos[n.id] = { x: col * w + ((i % 2) ? -18 : 18), y: h * (off ? off + 0.09 * i : 0.12 + 0.1 * i) }; if (pos[n.id].y > h - 24) pos[n.id].y = h - 24 - (i % 3) * 22; });
    for (var it = 0; it < 60; it++) nodes.forEach(function (a) { nodes.forEach(function (b2) { if (a === b2) return; var p = pos[a.id], q = pos[b2.id], dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1; if (d < 62) { p.x += dx / d * 2.2; p.y += dy / d * 2.2; } }); var p2 = pos[a.id]; p2.x = Math.max(46, Math.min(w - 46, p2.x)); p2.y = Math.max(24, Math.min(h - 24, p2.y)); });
    return pos;
  }
  function draw(cv, nodes, links, o) {
    o = o || {}; var w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, root.devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; var x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    if (!nodes.length) { x.fillStyle = '#6f7a6c'; x.font = '15px sans-serif'; x.textAlign = 'center'; x.fillText(o.empty || '一片空白', w / 2, h / 2); return {}; }
    var pos = layout(nodes, links, w, h), LAB = { 'leads-to': '引出', supports: '支持', refutes: '反驳', 'belongs-to': '属于', 'applies-to': '应用于', related: '相关', tests: '检验', revises: '修正', applied: '用于', answers: '回答', about: '', from: '' };
    links.forEach(function (l) { var a = pos[l.from], b2 = pos[l.to]; if (!a || !b2) return; var fresh = o.fresh != null && l.born === o.fresh; x.strokeStyle = fresh ? '#fff3c9' : l.type === 'refutes' ? 'rgba(255,143,143,.7)' : 'rgba(243,236,214,.32)'; x.lineWidth = fresh ? 2.4 : 1.2; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b2.x, b2.y); x.stroke(); if (LAB[l.type]) { x.fillStyle = 'rgba(243,236,214,.75)'; x.font = '11px sans-serif'; x.textAlign = 'center'; x.fillText(LAB[l.type], (a.x + b2.x) / 2, (a.y + b2.y) / 2 - 4); } });
    nodes.forEach(function (n) { var p = pos[n.id], r = n.kind === 'concept' ? 9 + (n.level || 0) * 2.5 : 7, fresh = o.fresh != null && n.born === o.fresh; x.beginPath(); x.arc(p.x, p.y, r + (fresh ? 5 : 0), 0, 7); x.fillStyle = fresh ? 'rgba(255,243,201,.35)' : 'rgba(0,0,0,0)'; x.fill(); x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fillStyle = KCOL[n.kind] || '#ccc'; x.globalAlpha = o.sel === n.id ? 1 : 0.9; x.fill(); x.globalAlpha = 1; if (o.sel === n.id) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); } x.fillStyle = '#f3ecd6'; x.font = (n.kind === 'concept' ? '600 13px' : '12px') + ' sans-serif'; x.textAlign = 'center'; x.fillText(String(n.label || '').slice(0, 10), p.x, p.y + r + 14); });
    return pos;
  }

  // ------------------------------------------------------------------ the growth replay
  var playT = 0; function stopReplay() { clearInterval(playT); playT = 0; }
  VIEWS.replay = function (b) {
    var st = Q.state(), runs = Object.keys(st.runs).map(function (k) { return st.runs[k]; }), runId = null, frames = Q.replay(), i = frames.length - 1;
    var cv = el('canvas', 'piq-canvas'), cap = el('div', 'piq-say'), logEl = el('div', 'piq-log'), sl = el('input'); sl.type = 'range'; sl.min = 0; sl.style.width = '100%';
    var sel = el('select', 'piq-in'); sel.style.width = 'auto'; add(sel, new Option('全部记录', '')); runs.forEach(function (r, k) { var q = D.QUESTS.filter(function (x) { return x.id === r.quest; })[0]; sel.appendChild(new Option('第 ' + (k + 1) + ' 次 · ' + (q ? q.title : r.quest) + (r.finishedAt ? '' : '（未完成）'), r.id)); });
    sel.onchange = function () { runId = sel.value || null; frames = Q.replay(runId); i = 0; list(); show(); };
    function list() { logEl.innerHTML = ''; frames.forEach(function (f, k) { var d = el('div'); add(d, el('em', '', f.title), f.text, f.first ? el('i', '', '★ ' + f.first) : null); d.onclick = function () { i = k; show(); }; logEl.appendChild(d); }); sl.max = frames.length - 1; }
    function show() { var f = frames[i]; sl.value = i; draw(cv, f.nodes, f.links, { fresh: i, empty: '登岛时：一片空白' }); cap.textContent = (i + 1) + ' / ' + frames.length + '　' + f.title + (f.text ? '：' + f.text : '') + (f.first ? '　★ ' + f.first : ''); [].forEach.call(logEl.children, function (d, k) { d.classList.toggle('on', k === i); if (k === i) d.scrollIntoView({ block: 'nearest' }); }); }
    sl.oninput = function () { i = +sl.value; show(); };
    var play = btn('▶ 从头回放', function () { if (playT) { stopReplay(); play.textContent = '▶ 从头回放'; return; } i = 0; show(); play.textContent = '⏸ 暂停'; playT = setInterval(function () { if (i >= frames.length - 1) { stopReplay(); play.textContent = '▶ 从头回放'; return; } i++; show(); }, 900); }, 'gold');
    add(b, add(el('div'), sel, ' ', play, btn('◀', function () { i = Math.max(0, i - 1); show(); }), btn('▶', function () { i = Math.min(frames.length - 1, i + 1); show(); })), cv, sl, cap);
    var leg = el('p', 'dim'); Object.keys(KCOL).forEach(function (k) { var s = el('span', '', '● ' + (KIND[k] || k) + '　'); s.style.color = KCOL[k]; leg.appendChild(s); }); add(b, leg, el('h4', '', '每一步'), logEl, el('h4', '', '里程碑'));
    Q.firsts().forEach(function (f) { add(b, el('p', f.event ? '' : 'dim', (f.event ? '★ ' : '☆ ') + f.title + (f.event ? '：' + new Date(f.event.t).toLocaleString() : '：还没有发生'))); });
    list(); setTimeout(show, 30);
  };

  // ------------------------------------------------------------------ the knowledge builder
  VIEWS.builder = function (b) {
    var cs = Q.items('concept'); if (!cs.length) { add(b, say('还没有概念可以整理。知识构建是把学到的东西连成你自己的体系，所以要先学到一点。'), btn('去第一关', function () { api.startLevel1(); }, 'gold')); return; }
    var cv = el('canvas', 'piq-canvas'), pick = null, pos = {}, info = el('div');
    function nodes() { return Q.items('concept').map(function (c) { return { id: c.id, kind: 'concept', label: c.title, level: c.level }; }); }
    function links() { var L = []; Q.items('concept').forEach(function (c) { c.links.forEach(function (l) { L.push({ from: c.id, to: l.to, type: l.type }); }); }); return L; }
    function paint() { pos = draw(cv, nodes(), links(), { sel: pick }); }
    cv.onclick = function (e) { var r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, hit = null; Object.keys(pos).forEach(function (k) { if (Math.hypot(pos[k].x - mx, pos[k].y - my) < 22) hit = k; });
      if (!hit) { pick = null; info.innerHTML = ''; paint(); return; }
      if (pick && pick !== hit) { var a = pick, c2 = hit; info.innerHTML = ''; add(info, el('p', '', '「' + Q.item(a).title + '」和「' + Q.item(c2).title + '」是什么关系？')); var note = el('input', 'piq-in'); note.placeholder = '用一句话说说为什么（可以不填）'; note.addEventListener('keydown', function (ev) { ev.stopPropagation(); }); REL.forEach(function (rl) { info.appendChild(btn(Q.item(a).title + ' ' + rl[1] + ' ' + Q.item(c2).title, function () { if (Q.link(a, c2, rl[0], note.value.trim() || rl[1])) { toast('连上了'); mirror(); } else toast('这条联系已经有了'); pick = null; info.innerHTML = ''; paint(); })); }); info.appendChild(note); pick = hit; paint(); return; }
      pick = hit; var c = Q.item(hit); info.innerHTML = ''; add(info, add(el('p'), el('b', '', c.title), pips(c.level), '　' + Core.LEVELS[c.level]), el('p', 'dim', c.mine || c.def || ''), el('p', 'dim', '再点另一个概念，把它们连起来。')); paint(); };
    var nw = el('input', 'piq-in'); nw.placeholder = '加一个你自己的概念……'; nw.addEventListener('keydown', function (e) { e.stopPropagation(); });
    add(b, el('p', 'dim', '点一个概念，再点另一个，把它们连起来，并说出是什么关系。圆越大，表示理解得越深。'), cv, info, el('h4', '', '扩展'), nw, btn('加进来', function () { var t = nw.value.trim(); if (t.length < 1) return; Q.gainConcept('my:' + t, { title: t, how: '自己加的', level: 1 }); mirror(); render(); }, 'gold'),
      el('h4', '', '在五张卡片里继续'), btn('知识图谱：看全部联系', function () { openCard('graph'); }), btn('知识框架：排成大纲', function () { openCard('framework'); }), btn('导出 Markdown', function () { download('philosophy-island-backpack.md', Q.markdown()); }));
    setTimeout(paint, 30);
  };

  // ------------------------------------------------------------------ the bridge to Minest's five cards
  var TKURLS = ['/tools/toolkit/index.html', '/toolkit.html', '../tools/toolkit/index.html'], tk = { frame: null, ready: false, failed: false, ko: null, waiters: [] };
  try { tk.ko = root.localStorage.getItem('minest.pi.quest.ko') || null; } catch (e) {}
  function resolveTKUrl() {
    var head = function (u) { return fetch(u, { method: 'HEAD' }).then(function (r) { return r.ok; }).catch(function () { return false; }); };   /* the deployed site carries the cards as one built page, /toolkit.html */
    return head(TKURLS[0]).then(function (ok) { return ok ? TKURLS[0] : head(TKURLS[1]).then(function (ok2) { return ok2 ? TKURLS[1] : TKURLS[2]; }); });
  }
  function toolkit(cb) {   // cb(TK or null): the toolkit's own window.MinestToolkit, loaded once in a frame
    if (tk.ready) return cb(tk.frame.contentWindow.MinestToolkit); if (tk.failed) return cb(null); tk.waiters.push(cb); if (tk.frame) return;
    tk.frame = el('iframe'); tk.frame.title = 'Minest 五张卡片'; ui.frame.appendChild(tk.frame); var n = 0;
    var done = function (ok) { if (tk.ready || tk.failed) return; tk.ready = ok; tk.failed = !ok; var w = tk.waiters; tk.waiters = []; w.forEach(function (f) { f(ok ? tk.frame.contentWindow.MinestToolkit : null); }); };
    var poll = setInterval(function () { n++; var TK = null; try { TK = tk.frame.contentWindow.MinestToolkit; } catch (e) {} var up = false; try { up = !!(TK && TK.ks && TK.cards && Object.keys(TK.cards).length >= 5 && TK.data && TK.data.models && TK.data.templates && TK.data.labs && TK.C && TK.C.node && TK.C.node('philosophy')); } catch (e) {}   /* the cards and their data (taxonomy, models, labs) are all in */
      if (up) { clearInterval(poll); done(true); } else if (n > 55) { clearInterval(poll); done(false); } }, 200);
    resolveTKUrl().then(function (u) { tk.frame.src = u; });
  }
  function ensureKo(TK, title) { var ko = tk.ko && TK.ks.object(tk.ko); if (!ko) { ko = TK.createFromInput(title || '我看到的，就是我知道的吗？') || TK.ks.createObject(title || '哲学岛', {}); tk.ko = ko.id; try { root.localStorage.setItem('minest.pi.quest.ko', ko.id); } catch (e) {} } return ko; }
  /** open one of the five cards, as it is. o: { input } starts a new thought; otherwise the island's own object is used */
  function openCard(card, o, onClose) {
    o = o || {}; var c = D.CARDS.filter(function (x) { return x.id === card; })[0];
    toolkit(function (TK) {
      if (!TK) { toast('五张卡片没有加载出来：请用项目根目录或 serve.py 打开小岛'); Q.log('card.fail', { card: card }); if (onClose) onClose({ failed: true }); return; }
      if (ui.pkbFrame) ui.pkbFrame.style.display = 'none';
      tk.frame.style.display = '';
      var ko; try { ko = ensureKo(TK, o.input);   /* one object for the island: the first question starts it, later ones join it as notes */
        if (o.input && ko.original_input !== o.input && !(ko.notes || []).some(function (n) { return n.text === o.input; })) TK.ks.addNote(ko.id, o.input, { kind: 'question', source: '哲学岛' });
        TK.open(card, { objectId: ko.id, model: o.model, lab: o.lab }); } catch (e) { Q.log('card.fail', { card: card, error: String(e).slice(0, 120) }); if (root.console) console.warn('PIQuest card', e); if (onClose) onClose({ failed: true, error: String(e) }); return; }
      ui.frameTitle.textContent = 'Minest · ' + c.zh + ' ' + c.en + '　—　' + c.does; ui.frame.classList.add('on');
      ui.frameDone.onclick = function () { ui.frame.classList.remove('on'); var k = TK.ks.object(ko.id), pl = TK.placement(k) || {}, res = { ko: k, placement: pl, concepts: TK.ks.conceptsOf(k.id).length, relations: TK.ks.relations({ ko: k.id }).length };
        Q.log('card.use', { card: card, name: c.zh, ko: k.id, result: card === 'compass' ? (pl.primary ? '定位在 ' + pl.primary + (pl.confirmed ? '（你确认的）' : '（建议，还没确认）') : '还没有定位') : (res.concepts + ' 个概念，' + res.relations + ' 条联系'), confirmed: !!pl.confirmed });
        if (onClose) onClose(res); else if (isOpen()) render(); };
    });
  }
  /** what the explorer knows, written into the cards' own store so all five cards show it (provenance: user) */
  function mirror() {
    if (!tk.ready && !tk.ko) return;   // only once the cards have been used
    toolkit(function (TK) { if (!TK) return; try { var ks = TK.ks, ko = ensureKo(TK), ids = {};
      Q.items('concept').forEach(function (c) { var id = ks.concept({ zh: c.title, en: c.en || '' }, { kind: 'concept', provenance: 'user', definition: c.mine || c.def || '' }); ids[c.id] = id; ks.addToObject(ko.id, id); if (c.mine) ks.updateConcept(id, { definition: c.mine }); });
      Q.items('concept').forEach(function (c) { c.links.forEach(function (l) { if (ids[c.id] && ids[l.to]) ks.relate('cc:' + ids[c.id], 'cc:' + ids[l.to], l.type, { ko: ko.id, provenance: 'user', note: l.note || '', source_ref: 'pi-quest' }); }); });
      var have = {}; (ks.object(ko.id).notes || []).forEach(function (n) { have[n.text] = 1; });
      Q.items().forEach(function (it) { var kind = it.kind === 'question' ? 'question' : it.kind === 'observation' ? 'evidence' : it.kind === 'reflection' || it.kind === 'reasoning' ? 'view' : null, text = it.kind === 'question' ? it.title : (it.title ? it.title + (it.text ? '：' + it.text : '') : it.text); if (kind && text && !have[text]) ks.addNote(ko.id, text, { kind: kind, source: '哲学岛' }); });
    } catch (e) { if (root.console) console.warn('PIQuest mirror', e); } });
  }
  VIEWS.cards = function (b) {
    add(b, el('p', '', '这五张卡片是 Minest 原有的工具，这里不改它们，只是让你在岛上随手拿来用。你在任务里学到的概念、联系、观察和问题，会同时写进卡片自己的知识库，所以五张卡片里都看得到。'));
    D.CARDS.forEach(function (c) { var card = el('div', 'piq-card go'); add(card, el('b', '', c.zh + ' ' + c.en), el('p', '', c.does)); card.onclick = function () { openCard(c.id); }; b.appendChild(card); });
    var uses = Q.state().events.filter(function (e) { return e.type === 'card.use'; }); add(b, el('p', 'dim', uses.length ? '你在岛上用过 ' + uses.length + ' 次默认工具/卡片。最近一次：' + uses[uses.length - 1].data.name + ' · ' + uses[uses.length - 1].data.result : '你还没有在岛上用过卡片。'));
  };

  VIEWS.pkb = function (b) {
    add(b, el('p', '', '个人知识库 5.0 是哲学岛的另一套默认核心工具。你在岛上习得的概念、自己写的定义、误解修正、概念连线和思想工具推演，都会通过受检门控（planWrite）直接同步进它的本机知识库，随时可以用八引擎一键整理或进概念工具箱推演。'));
    var entries = [
      ['', '🧠 三步大脑 · 首页', '01 摄入 → 02 八引擎一键整理 → 03 巡检自愈，把哲学岛笔记织成知识网'],
      ['forge', '⚙️ 概念工具箱（Forge）', '60fps 拟物化思想仪器：最小可行行动、康德道德律、奥卡姆剃刀、机会成本天平、无知之幕'],
      ['pages', '📄 知识页（Pages）', '查看你在岛上获得并同步过来的每一个概念页、[[双向链接]]与版本历史'],
      ['decisions', '🧭 决策线（Decisions）', '审阅并确认你在思想工具箱里做出的推演与行动提议'],
      ['graph2d', '🕸 2D 知识图谱', '全屏力导向图查看个人知识库的全部节点与关联']
    ];
    entries.forEach(function (e) {
      var card = el('div', 'piq-card go');
      add(card, el('b', '', e[1]), el('p', '', e[2]));
      card.onclick = function () { if (api.openPKB) api.openPKB(e[0], e[1]); };
      b.appendChild(card);
    });
    var st = api.pkbStatus ? api.pkbStatus() : {};
    add(b, el('h4', '', '数据互通'),
      api.syncPKB ? btn('⚡ 立即把背包写入个人知识库 5.0', function () { api.syncPKB(false).then(function () { render(); }); }, 'gold') : null,
      btn('导出 Markdown 备份', function () { download('philosophy-island-backpack.md', Q.markdown()); }),
      el('p', 'dim', st.syncedAt ? ('最近直连同步：' + new Date(st.syncedAt).toLocaleTimeString() + '（新增/更新 ' + st.pages + ' 页、' + st.relations + ' 条关系、' + st.decisions + ' 条推演）') : (st.err ? '同步状态：' + st.err : '完成任意关卡步骤或点击上方按钮即自动直连写入。')));
  };

  // ------------------------------------------------------------------ start
  function build() {
    ui.key = el('button', 'piq-key', '思'); ui.key.type = 'button'; ui.key.title = '思想之旅（Q）'; ui.key.appendChild(el('i', '', '!')); ui.key.onclick = function () { isOpen() ? close() : open(Q.items().length ? 'modes' : 'modes'); }; document.body.appendChild(ui.key);
    ui.pack = el('button', 'piq-key piq-pack'); ui.pack.type = 'button'; ui.pack.title = '知识背包（Z）'; ui.pack.setAttribute('aria-label', '知识背包');
    ui.pack.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6"/><path d="M6 9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v9.5a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 18.5z"/><path d="M9 14h6v3.5H9zM6 11h12"/></svg><span>背包</span><i></i>';
    ui.pack.onclick = function () { if (isOpen() && view === 'pack') close(); else open('pack'); }; document.body.appendChild(ui.pack);
    var badge = function () { var n = Q.items('concept').length + Object.keys(Q.tools()).length, b = ui.pack.lastChild; b.textContent = n; b.style.display = n ? 'block' : 'none'; }; badge(); Q.on(badge);
    ui.root = el('div', 'piq'); var box = el('div', 'piq-box'), top = el('div', 'piq-top'), h = el('h2'); ui.title = el('span'); ui.sub = el('small'); add(h, ui.title, ui.sub); var x = el('button', 'piq-x', '✕'); x.type = 'button'; x.onclick = close; add(top, h, x);
    var main = el('div', 'piq-main'); ui.nav = el('div', 'piq-nav'); ui.body = el('div', 'piq-body'); add(main, ui.nav, ui.body); add(box, top, main); ui.root.appendChild(box); document.body.appendChild(ui.root);
    ui.root.addEventListener('mousedown', function (e) { if (e.target === ui.root && !sideMode) close(); });
    ui.frame = el('div', 'piq-frame'); var hd = el('header'); ui.frameTitle = el('span'); ui.frameDone = btn('✓ 用完了，回到小岛', function () {}, 'gold'); ui.frameDone.style.margin = '0'; add(hd, ui.frameTitle, ui.frameDone); ui.frame.appendChild(hd); document.body.appendChild(ui.frame);
    ui.toast = el('div', 'piq-toast'); document.body.appendChild(ui.toast);
    root.addEventListener('keydown', function (e) { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === 'KeyZ' && V && !V.S.cine) { if (isOpen() && view === 'pack') close(); else if (isOpen() || !V.S.ui) open('pack'); e.preventDefault(); } if (e.code === 'KeyQ' && V && !V.S.cine) { if (isOpen()) close(); else if (!V.S.ui) open('modes'); e.preventDefault(); } if (e.code === 'Escape' && isOpen() && !ui.frame.classList.contains('on')) { close(); e.stopPropagation(); } }, true);
    if (!Q.state().events.length) ui.key.classList.add('new');
  }
  var api = root.PIQuest = { Q: Q, D: D, open: open, close: close, isOpen: isOpen, go: go, render: render, openCard: openCard, mirror: mirror, runTool: runTool, toast: toast, el: el, btn: btn, add: add, say: say, pips: pips, ui: ui, game: { pack: 1, make: 1 }, views: VIEWS, nav: NAV, titles: {}, view: function () { return view; }, startLevel1: function () { toast('第一关还没有加载'); }, island: function () { return V; }, onClose: null, toolkitState: tk };
  (function wait() { V = root.__philosophersIsland; if (!V || !V.world || !document.body) return setTimeout(wait, 300); build(); if (api.onIsland) api.onIsland(V); })();
})(window);
