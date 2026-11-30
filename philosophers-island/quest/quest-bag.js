/* Philosophers' Island · Quest — the backpack, opened (Z). Things, not paragraphs:
     eight sockets of thought material · ten tool tiles (the things you can build) · concepts as seals whose ring shows
     how well they are understood · five note pockets. Nothing is explained until you pick it up: one thing at a time
     is shown in the tray at the bottom. Sync, export and reset sit behind the ⋯ button. */
(function (root) {
  'use strict';
  var P = root.PIQuest, WD = root.PIWorldData, G = root.PIWorldGame; if (!P || !WD || !G) return;
  var Q = P.Q, D = P.D, Core = root.PIQuestCore, el = P.el, btn = P.btn, add = P.add, say = P.say, sel = null;
  var NOTES = [['question', '问', '问题'], ['observation', '察', '观察'], ['reasoning', '推', '推理'], ['framework', '架', '框架'], ['reflection', '思', '反思']];
  function hex(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  function tile(cls, on, onclick) { var b = el('button', cls + (on ? ' on' : '')); b.type = 'button'; b.onclick = onclick; return b; }
  function pick(kind, id) { sel = sel && sel.kind === kind && sel.id === id ? null : { kind: kind, id: id }; P.render(); }
  function is(kind, id) { return !!sel && sel.kind === kind && sel.id === id; }
  function row(name) { var r = el('div', 'bag-row'); r.setAttribute('aria-label', name); return r; }
  function philName(id) { var V = P.island(), p = V && (V.world.PHILOSOPHERS || []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : ''; }
  function download(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name; a.click(); }

  function tray(t) {
    var W = G.state(), s = sel;
    if (!s) { t.appendChild(el('p', 'bag-hint', '点一样东西，把它拿出来看。')); return; }
    if (s.kind === 'mat') { var m = WD.mat(s.id), n = W.mats[m.id] || 0; add(t, add(el('div', 'bag-th'), el('b', '', m.name), el('span', '', '× ' + n)), el('p', '', m.what + '。常见于' + m.halls.slice(0, 3).map(philName).filter(Boolean).join('、') + '门前。'), btn('带我去找', function () { P.close(); G.findMat(m.id); }, 'gold')); return; }
    if (s.kind === 'tool') { var b = WD.bp(s.id), mine = G.made().filter(function (o) { return o.rec.bp === b.id; }), known = !!Q.tools()[b.tool], tl = D.tool(b.tool);
      add(t, add(el('div', 'bag-th'), el('b', '', b.name), el('span', '', tl.name)));
      if (mine.length) { var rec = mine[0].rec; add(t, el('p', '', rec.text ? '「' + rec.text + '」' : b.concept.def), el('p', 'bag-dim', '带着「' + rec.ctitle + '」，澄清过 ' + (rec.used || 0) + ' 团迷雾'), btn('去看它', function () { P.close(); G.goTo(rec.x, rec.y, rec.z, 3.5); }, 'gold'), btn('用它想一件事', function () { P.runTool(b.tool, { context: 'free', title: b.name, back: 'pack' }); })); }
      else { var need = el('p', 'bag-need'), cnt = {}; b.slots.forEach(function (x) { cnt[x.need] = (cnt[x.need] || 0) + 1; }); Object.keys(cnt).forEach(function (k) { var mt = WD.mat(k), ok = (W.mats[k] || 0) >= cnt[k], c = el('span', ok ? 'ok' : '', mt.name + ' ' + Math.min(W.mats[k] || 0, cnt[k]) + '/' + cnt[k]); c.style.setProperty('--c', hex(mt.color)); need.appendChild(c); });
        add(t, el('p', '', known ? '已经会用，还没造出来。' : b.concept.def), need, btn('去造', function () { P.open('make'); }, 'gold'), known ? btn('用它想一件事', function () { P.runTool(b.tool, { context: 'free', title: b.name, back: 'pack' }); }) : null); }
      return; }
    if (s.kind === 'concept') { var c = Q.item(s.id); if (!c) { sel = null; return tray(t); }
      add(t, add(el('div', 'bag-th'), el('b', '', c.title), el('span', '', Core.LEVELS[c.level] + (c.uses ? '，用过 ' + c.uses + ' 次' : ''))), c.def ? el('p', '', c.def) : null);
      var inp = el('input', 'piq-in'), fb = el('div'); inp.placeholder = '用我自己的话说……'; inp.value = c.mine || ''; inp.maxLength = 80; inp.addEventListener('keydown', function (e) { e.stopPropagation(); });
      inp.onchange = function () { var v = inp.value.trim(), ev = Q.evalDefinition(v, c); fb.innerHTML = ''; if (!ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } Q.addItem('concept', { id: c.id, mine: v }); if (ev.level3 && c.level < 3) Q.setLevel(c.id, 3, '用自己的话写了下来'); P.mirror(); P.render(); };
      add(t, inp, fb);
      if (c.links.length || c.corrections.length) { var ch = el('p', 'bag-chips'); c.links.forEach(function (l) { var o = Q.item(l.to); if (!o) return; var x = el('button', '', o.title); x.type = 'button'; x.onclick = function () { pick('concept', o.id); }; ch.appendChild(x); });
        if (c.corrections.length) { var fx = el('button', 'fix', '改过 ' + c.corrections.length + ' 次'); fx.type = 'button'; fx.onclick = function () { fb.innerHTML = ''; c.corrections.forEach(function (k) { fb.appendChild(say(k.wrong + ' → ' + k.right, 'bad')); }); }; ch.appendChild(fx); } t.appendChild(ch); }
      return; }
    if (s.kind === 'note') { var nt = NOTES.filter(function (x) { return x[0] === s.id; })[0], items = Q.items(s.id); add(t, add(el('div', 'bag-th'), el('b', '', nt[2]), el('span', '', '× ' + items.length)));
      if (!items.length) { t.appendChild(el('p', 'bag-dim', '这个口袋还是空的。')); return; } var ul = el('ul', 'bag-list'); items.slice().reverse().forEach(function (it) { var li = el('li', '', it.title || it.text || nt[2]); if (it.text && it.title) li.title = it.text; ul.appendChild(li); }); t.appendChild(ul); return; }
    if (s.kind === 'more') { add(t, add(el('div', 'bag-th'), el('b', '', '带走与同步')),
      P.syncPKB ? btn('同步到个人知识库', function () { P.syncPKB(false); }, 'gold') : null, P.openPKB ? btn('打开个人知识库', function () { P.openPKB('pages', '查看已同步的知识页'); }) : null,
      btn('导出 Markdown', function () { download('philosophy-island-backpack.md', Q.markdown()); }), btn('导出 JSON', function () { download('philosophy-island-record.json', Q.exportJSON()); }),
      btn('清空背包', function () { if (root.confirm('清空全部学习记录和背包？这一步不能撤销。')) { Q.reset(); sel = null; P.render(); } })); }
  }

  P.views.pack = function (bd) {
    var W = G.state(), bag = el('div', 'bag'), flap = el('div', 'bag-flap'), concepts = Q.items('concept'), tools = Q.tools();
    var more = tile('bag-ico', is('more', 0), function () { pick('more', 0); }); more.textContent = '⋯'; more.title = '带走与同步'; var x = tile('bag-ico', false, function () { P.close(); }); x.textContent = '×'; x.title = '合上背包';
    add(flap, el('i', 'bag-buckle'), add(el('div', 'bag-name'), el('b', '', (W.me && W.me.name ? W.me.name + '的' : '') + '背包'), el('span', '', '澄清迷雾 ' + Object.keys(W.solved).length + ' / ' + WD.WISPS.length)), more, x); bag.appendChild(flap);
    var r1 = row('素材'); WD.MATS.forEach(function (m) { var n = W.mats[m.id] || 0, b = tile('bag-gem' + (n ? '' : ' none'), is('mat', m.id), function () { pick('mat', m.id); }); b.title = m.name; b.style.setProperty('--c', hex(m.color)); add(b, el('i', 'g-' + m.shape), el('span', '', m.name), n ? el('u', '', String(n)) : null); r1.appendChild(b); }); bag.appendChild(r1);
    var r2 = row('工具'); r2.className += ' tools'; WD.BLUEPRINTS.forEach(function (b) { var n = W.made.filter(function (m) { return m.bp === b.id; }).length, st = n ? 'made' : tools[b.tool] ? 'known' : 'none', t = tile('bag-tool ' + st, is('tool', b.id), function () { pick('tool', b.id); }); t.title = b.name; add(t, el('b', '', b.glyph), el('span', '', b.name.slice(0, 2) + b.name.slice(-1)), n > 1 ? el('u', '', String(n)) : null); r2.appendChild(t); }); bag.appendChild(r2);
    var r3 = row('概念'); r3.className += ' seals'; if (!concepts.length) r3.appendChild(el('p', 'bag-dim', '还没有概念。造出第一件东西，它会带来一个。'));
    concepts.forEach(function (c) { var t = tile('bag-seal', is('concept', c.id), function () { pick('concept', c.id); }); t.style.setProperty('--p', (c.level / 4 * 100) + '%'); t.title = c.title + ' · ' + Core.LEVELS[c.level]; add(t, el('i', '', c.title.charAt(0)), el('span', '', c.title.length > 5 ? c.title.slice(0, 4) + '…' : c.title)); r3.appendChild(t); }); bag.appendChild(r3);
    var r4 = row('纸条'); r4.className += ' notes'; NOTES.forEach(function (n) { var k = Q.items(n[0]).length, t = tile('bag-note' + (k ? '' : ' none'), is('note', n[0]), function () { pick('note', n[0]); }); t.title = n[2]; add(t, el('b', '', n[1]), el('u', '', String(k))); r4.appendChild(t); }); bag.appendChild(r4);
    var t = el('div', 'bag-tray'); tray(t); bag.appendChild(t); bd.appendChild(bag);
  };
})(window);
