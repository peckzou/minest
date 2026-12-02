/* Philosophers' Island · Quest — the two game screens: the backpack (Z) and the workbench (the 造 key).
   Backpack   you on the left (your figure in your colours, six abilities as a hexagon); on the right eight sockets of
              thought material, ten tools as pictures of the real things, concepts as seals whose ring shows how well
              they are understood, five note pockets. Nothing is explained until you pick it up: one thing at a time
              is shown in the tray. The journey (Q), sync, export and reset sit behind ⋯.
   Workbench  ten blueprints as pictures; under each, one dot per piece of material it needs, lit when you have it. */
(function (root) {
  'use strict';
  var P = root.PIQuest, WD = root.PIWorldData, G = root.PIWorldGame; if (!P || !WD || !G) return;
  var Q = P.Q, D = P.D, Core = root.PIQuestCore, el = P.el, btn = P.btn, add = P.add, say = P.say, sel = null, mk = null, fresh = true, last = { v: '', t: 0 };
  function begin(v) { if (last.v !== v || (P.closedAt || 0) >= last.t) fresh = true; last = { v: v, t: Date.now() + 1 }; }
  var NOTES = [['question', '问', '问题'], ['observation', '察', '观察'], ['reasoning', '推', '推理'], ['framework', '架', '框架'], ['reflection', '思', '反思']];
  function hex(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  function tile(cls, on, onclick) { var b = el('button', cls + (on ? ' on' : '')); b.type = 'button'; b.onclick = onclick; return b; }
  function pick(kind, id) { sel = sel && sel.kind === kind && sel.id === id ? null : { kind: kind, id: id }; fresh = false; popNext = !!sel; P.render(); }
  function is(kind, id) { return !!sel && sel.kind === kind && sel.id === id; }
  function row(cls) { return el('div', 'bag-row ' + cls); }
  function philName(id) { var V = P.island(), p = V && (V.world.PHILOSOPHERS || []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : ''; }
  function download(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name; a.click(); }
  function pic(id, cls) { var i = el('img', cls || ''); i.alt = ''; i.draggable = false; var src = G.previews()[id]; if (src) i.src = src; return i; }
  function needs(b) { var n = {}; b.slots.forEach(function (s) { n[s.need] = (n[s.need] || 0) + 1; }); return n; }
  function needChips(b) { var W = G.state(), p = el('p', 'bag-need'), n = needs(b); Object.keys(n).forEach(function (k) { var mt = WD.mat(k), c = el('span', (W.mats[k] || 0) >= n[k] ? 'ok' : '', mt.name + ' ' + Math.min(W.mats[k] || 0, n[k]) + '/' + n[k]); c.style.setProperty('--c', hex(mt.color)); p.appendChild(c); }); return p; }
  function ready(b) { var W = G.state(), n = needs(b); return Object.keys(n).every(function (k) { return (W.mats[k] || 0) >= n[k]; }); }
  function flap(title, sub, extra) { var f = el('div', 'bag-flap'), x = tile('bag-ico', false, function () { P.close(); }); x.textContent = '×'; x.title = '合上'; add(f, el('i', 'bag-buckle'), add(el('div', 'bag-name'), el('b', '', title), el('span', '', sub)), extra || null, x); return f; }
  /* the five cards of the toolkit, as things: a colour and an emblem each */
  var CARD = {
    compass: ['#2f6fb3', '<circle cx="24" cy="24" r="17"/><path d="M24 10l5 14-5 14-5-14z" class="f"/><path d="M24 4v4M24 40v4M4 24h4M40 24h4"/>'],
    framework: ['#2e7d5b', '<rect x="9" y="8" width="30" height="8" rx="2" class="f"/><rect x="9" y="20" width="13" height="8" rx="2"/><rect x="26" y="20" width="13" height="8" rx="2"/><rect x="9" y="32" width="30" height="8" rx="2"/>'],
    models: ['#b8493c', '<path d="M24 6l15.6 9v18L24 42 8.4 33V15z"/><path d="M24 15l7.8 4.5v9L24 33l-7.8-4.5v-9z" class="f"/>'],
    lab: ['#7c3aed', '<path d="M19 6h10M21 6v12L10 38a3 3 0 0 0 2.7 4.4h22.6A3 3 0 0 0 38 38L27 18V6"/><path d="M15 31h18l4 8H11z" class="f"/><circle cx="22" cy="26" r="1.6" class="f"/>'],
    graph: ['#d97706', '<path d="M12 14l12 8 12-9M24 22l-9 14M24 22l11 13"/><circle cx="12" cy="14" r="4.5" class="f"/><circle cx="36" cy="13" r="4.5" class="f"/><circle cx="24" cy="22" r="5.5" class="f"/><circle cx="15" cy="36" r="4.5" class="f"/><circle cx="35" cy="35" r="4.5" class="f"/>']
  };
  var calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches, ac = null, popNext = false;
  function whoosh() { try { var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return; ac = ac || new AC(); var t = ac.currentTime, n = Math.floor(ac.sampleRate * 0.32), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(380, t); f.frequency.exponentialRampToValueAtTime(3400, t + 0.26); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.07); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.31); src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t); } catch (e) {} }
  /* lift a thing off the page, spin it into the middle of the screen, then do what it is for */
  function fly(src, fill, then) { if (calm || !src || !src.animate) { then(); return; } var r = src.getBoundingClientRect(), g = src.cloneNode(true), fl = el('div', 'bag-flash'); g.className += ' bag-fly'; g.style.cssText += ';left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    document.body.appendChild(fl); document.body.appendChild(g); whoosh(); var sc = Math.min(root.innerWidth / r.width, root.innerHeight / r.height) * fill, dx = root.innerWidth / 2 - (r.left + r.width / 2), dy = root.innerHeight / 2 - (r.top + r.height / 2);
    fl.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.7 }, { opacity: 0 }], { duration: 760, easing: 'ease-out' }).onfinish = function () { fl.remove(); };
    g.animate([{ transform: 'translate(0,0) rotateY(0) scale(1)' }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 70) + 'px) rotateY(200deg) scale(' + (1 + (sc - 1) * 0.3) + ')', offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotateY(360deg) scale(' + sc + ')' }], { duration: 560, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'forwards' }).onfinish = function () {
      then(); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }).onfinish = function () { g.remove(); }; }; }
  function svg(html, w, h, cls) { var d = el('div', cls); d.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + html + '</svg>'; return d; }

  // ------------------------------------------------------------------ you
  function avatarSvg(me) { var r = hex(me.robe), sk = hex(me.skin), hr = hex(me.hair);
    return '<ellipse cx="60" cy="140" rx="34" ry="7" fill="rgba(0,0,0,.4)"/><g class="av-all"><rect x="26" y="58" width="68" height="58" rx="16" fill="#7a4a22"/><rect x="30" y="52" width="60" height="18" rx="9" fill="#8a5629"/>' +
      '<path d="M38 132 L44 70 Q60 58 76 70 L82 132 Z" fill="' + r + '"/><path d="M44 70 Q60 58 76 70 L77 84 Q60 74 43 84 Z" fill="rgba(255,255,255,.14)"/><rect x="46" y="68" width="5" height="46" rx="2.5" fill="#54310f"/><rect x="69" y="68" width="5" height="46" rx="2.5" fill="#54310f"/><rect x="42" y="104" width="36" height="6" rx="3" fill="rgba(0,0,0,.3)"/><circle cx="60" cy="107" r="4" fill="#e9c46a"/>' +
      '<g class="av-head"><rect x="55" y="54" width="10" height="10" fill="' + sk + '"/><circle cx="60" cy="40" r="21" fill="' + sk + '"/><path d="M38 40 Q38 15 60 15 Q82 15 82 40 Q74 26 60 27 Q46 26 38 40 Z" fill="' + hr + '"/><g class="av-eyes"><circle cx="52" cy="43" r="2.6" fill="#1f2937"/><circle cx="68" cy="43" r="2.6" fill="#1f2937"/></g><path d="M54 51 Q60 55 66 51" stroke="#1f2937" stroke-width="1.6" fill="none" stroke-linecap="round"/></g></g>'; }
  function avatar(me, cls) { return svg(avatarSvg(me), 120, 150, cls + ' av'); }
  /* a framed page with the picture of a made thing on top (used by quest-world.js for "built" and "your thing") */
  function frame(bd, title, sub, bpId, party) { var bag = el('div', 'bag doc' + (fresh || party ? ' open' : '')), stage = el('div', 'doc-stage' + (party ? ' party' : '')), body = el('div', 'bag-docbody'); add(stage, el('i', 'rays'), pic(bpId, 'pop')); add(bag, flap(title, sub, null), stage, body); bd.appendChild(bag); if (party) whoosh(); return body; }
  root.PIBag = { frame: frame, avatar: avatar, pic: pic, fly: function (a, b, c) { fly(a, b, c); } };
  P.game.me = P.game.journal = P.game.attach = P.game.thing = 1;
  function hero(W) {
    var me = W.me || { name: '探索者', robe: 0x2f6fb3, hair: 0x4a3524, skin: 0xf0c8a0 }, h = el('div', 'bag-hero'), r = hex(me.robe), sk = hex(me.skin), hr = hex(me.hair);
    h.appendChild(avatar(me, 'bag-me'));
    var solved = Object.keys(W.solved).length, bar = el('div', 'bag-prog'), u = el('i'); u.style.width = (solved / WD.WISPS.length * 100) + '%'; bar.appendChild(u); bar.title = '澄清的迷雾 ' + solved + ' / ' + WD.WISPS.length;
    add(h, el('b', 'bag-who', me.name), bar, el('span', 'bag-dim', '迷雾 ' + solved + ' / ' + WD.WISPS.length));
    var ab = Q.abilities(), cx = 80, cy = 74, pts = [], web = '', lab = '';
    [1, 2, 3, 4].forEach(function (k) { var p = []; for (var i = 0; i < 6; i++) { var a = -Math.PI / 2 + i * Math.PI / 3, rr = 8 + k * 10.5; p.push((cx + Math.cos(a) * rr).toFixed(1) + ',' + (cy + Math.sin(a) * rr).toFixed(1)); } web += '<polygon points="' + p.join(' ') + '" fill="none" stroke="rgba(243,236,214,' + (k === 4 ? .4 : .14) + ')"/>'; });
    Core.ABILITIES.forEach(function (a, i) { var ang = -Math.PI / 2 + i * Math.PI / 3, rr = 8 + ab[a.id].level * 10.5; pts.push((cx + Math.cos(ang) * rr).toFixed(1) + ',' + (cy + Math.sin(ang) * rr).toFixed(1)); var lx = cx + Math.cos(ang) * 64, ly = cy + Math.sin(ang) * 60 + 4; lab += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle"' + (ab[a.id].level ? ' class="on"' : '') + '>' + ({ reasoning: '推理', application: '应用' }[a.id] || a.zh.slice(0, 2)) + '</text>'; });
    var rad = svg(web + '<polygon class="fill" points="' + pts.join(' ') + '"/>' + lab, 160, 150, 'bag-radar'); rad.title = '六项思考能力，来自你实际做过的事'; rad.onclick = function () { P.open('ability'); }; h.appendChild(rad); return h;
  }

  // ------------------------------------------------------------------ the tray: one thing at a time
  function tray(t) {
    var W = G.state(), s = sel;
    if (!s) { t.appendChild(el('p', 'bag-hint', '点一样东西，把它拿出来看。')); return; }
    if (s.kind === 'mat') { var m = WD.mat(s.id), n = W.mats[m.id] || 0; add(t, add(el('div', 'bag-th'), el('b', '', m.name), el('span', '', '× ' + n)), el('p', '', m.what + '。常见于' + m.halls.slice(0, 3).map(philName).filter(Boolean).join('、') + '门前。'), btn('带我去找', function () { P.close(); G.findMat(m.id); }, 'gold')); return; }
    if (s.kind === 'tool') { var b = WD.bp(s.id), mine = G.made().filter(function (o) { return o.rec.bp === b.id; }), known = !!Q.tools()[b.tool], tl = D.tool(b.tool), side = el('div', 'bag-side'), body = el('div');
      var big = pic(b.id, (mine.length ? '' : 'ghost') + (popNext ? ' pop' : '')), think = function () { fly(big, 0.6, function () { P.runTool(b.tool, { context: 'free', title: b.name, back: 'pack' }); }); }; popNext = false;
      add(t, add(side, big, body)); add(body, add(el('div', 'bag-th'), el('b', '', b.name), el('span', '', tl.name)));
      if (mine.length) { var rec = mine[0].rec; add(body, el('p', '', rec.text ? '「' + rec.text + '」' : b.concept.def), el('p', 'bag-dim', '带着「' + rec.ctitle + '」，澄清过 ' + (rec.used || 0) + ' 团迷雾'), btn('去看它', function () { P.close(); G.goTo(rec.x, rec.y, rec.z, 3.5); }, 'gold'), btn('用它想一件事', think)); }
      else add(body, el('p', '', known ? '已经会用，还没造出来。' : b.concept.def), needChips(b), btn('去工坊', function () { mk = b.id; P.open('make'); }, 'gold'), known ? btn('用它想一件事', think) : null);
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
    if (s.kind === 'more') add(t, add(el('div', 'bag-th'), el('b', '', '更多')),
      btn('思想之旅（Q）', function () { P.open('modes'); }, 'gold'), btn('任务', function () { P.open('journal'); }), btn('我是谁', function () { P.open('me'); }), btn('成长回放', function () { P.open('replay'); }), btn('再坐一次船', function () { var V = P.island(); P.close(); if (V && V.startArrival) V.startArrival(); }), el('br'),
      P.syncPKB ? btn('同步到个人知识库', function () { P.syncPKB(false); }) : null, P.openPKB ? btn('打开个人知识库', function () { P.openPKB('pages', '查看已同步的知识页'); }) : null,
      btn('导出 Markdown', function () { download('philosophy-island-backpack.md', Q.markdown()); }), btn('导出 JSON', function () { download('philosophy-island-record.json', Q.exportJSON()); }),
      btn('清空背包', function () { if (root.confirm('清空全部学习记录和背包？这一步不能撤销。')) { Q.reset(); sel = null; P.render(); } }));
  }

  P.views.pack = function (bd) {
    begin('pack');
    var W = G.state(), bag = el('div', 'bag' + (fresh ? ' open' : '')), concepts = Q.items('concept'), tools = Q.tools(), main = el('div', 'bag-main'), inv = el('div', 'bag-inv');
    var more = tile('bag-ico', is('more', 0), function () { pick('more', 0); }); more.textContent = '⋯'; more.title = '更多';
    bag.appendChild(flap('背包', '按 Z 合上', more));
    var r1 = row('gems'); WD.MATS.forEach(function (m) { var n = W.mats[m.id] || 0, b = tile('bag-gem' + (n ? '' : ' none'), is('mat', m.id), function () { pick('mat', m.id); }); b.title = m.name; b.style.setProperty('--c', hex(m.color)); add(b, el('i', 'g-' + m.shape), el('span', '', m.name), n ? el('u', '', String(n)) : null); r1.appendChild(b); }); inv.appendChild(r1);
    var r2 = row('tools'); WD.BLUEPRINTS.forEach(function (b) { var n = W.made.filter(function (m) { return m.bp === b.id; }).length, st = n ? 'made' : tools[b.tool] ? 'known' : 'none', t = tile('bag-tool ' + st, is('tool', b.id), function () { pick('tool', b.id); }); t.title = b.name; add(t, pic(b.id), el('span', '', b.name), n > 1 ? el('u', '', String(n)) : null); r2.appendChild(t); }); inv.appendChild(r2);
    var rc = row('cards'); D.CARDS.forEach(function (c, i) { var k = CARD[c.id] || ['#6b7280', ''], b = tile('bag-card', false, function () { fly(b, 0.82, function () { P.openCard(c.id); }); }); b.title = c.zh + '：' + c.does; b.style.setProperty('--c', k[0]); b.style.setProperty('--r', ((i - 2) * 5) + 'deg'); b.style.setProperty('--d', (-i * 0.7) + 's'); b.style.setProperty('--y', (Math.abs(i - 2) * 5) + 'px');
      var f = el('span', 'face'); f.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + k[1] + '</svg>'; add(f, el('b', '', c.zh)); b.appendChild(f); rc.appendChild(b); }); inv.appendChild(rc);
    var r3 = row('seals'); if (!concepts.length) r3.appendChild(el('p', 'bag-dim', '还没有概念。造出第一件东西，它会带来一个。'));
    concepts.forEach(function (c) { var t = tile('bag-seal' + (c.level >= 4 ? ' full' : ''), is('concept', c.id), function () { pick('concept', c.id); }); t.style.setProperty('--p', (c.level / 4 * 100) + '%'); t.title = c.title + '：' + Core.LEVELS[c.level]; add(t, el('i', '', c.title.charAt(0)), el('span', '', c.title.length > 5 ? c.title.slice(0, 4) + '…' : c.title)); r3.appendChild(t); }); inv.appendChild(r3);
    if (root.PICodex) root.PICodex.shelf(inv);   // tools, concepts and models as pictures (quest-codex.js)
    var r4 = row('notes'); NOTES.forEach(function (n) { var k = Q.items(n[0]).length, t = tile('bag-note' + (k ? '' : ' none'), is('note', n[0]), function () { pick('note', n[0]); }); t.title = n[2]; add(t, el('b', '', n[1]), el('u', '', String(k))); r4.appendChild(t); }); inv.appendChild(r4);
    add(main, hero(W), inv); bag.appendChild(main); var t = el('div', 'bag-tray'); tray(t); bag.appendChild(t); bd.appendChild(bag); fresh = false;
  };

  // ------------------------------------------------------------------ who you are: a figure that changes as you choose
  var draft = null, ICON = { robe: '<path d="M8 4l4 2 4-2 5 4-3 4-2-1v9H8v-9l-2 1-3-4z"/>', hair: '<path d="M4 14a8 8 0 0 1 16 0c-2-4-5-5-8-5s-6 1-8 5z"/><path d="M6 14v4M18 14v4"/>', skin: '<circle cx="12" cy="12" r="8"/><circle cx="9" cy="11" r=".8"/><circle cx="15" cy="11" r=".8"/><path d="M9 15q3 2 6 0"/>' };
  P.views.me = function (bd) {
    begin('me'); var W = G.state(), X = G._, first = !W.me; if (fresh || !draft) draft = W.me ? JSON.parse(JSON.stringify(W.me)) : { name: '', robe: X.ROBES[0], hair: X.HAIRS[0], skin: X.SKINS[0], likes: [] };
    var me = draft, bag = el('div', 'bag who' + (fresh ? ' open' : '')), main = el('div', 'bag-main'), stage = el('div', 'who-stage'), right = el('div', 'who-pick'), fig = avatar(me, 'who-fig'), name = el('input', 'who-name');
    name.placeholder = '你的名字'; name.maxLength = 12; name.value = me.name; name.addEventListener('keydown', function (e) { e.stopPropagation(); }); name.oninput = function () { me.name = name.value; };
    add(stage, el('i', 'rays'), el('i', 'ring'), fig, name); var redraw = function () { fig.firstChild.innerHTML = avatarSvg(me); fig.classList.remove('hop'); void fig.offsetWidth; fig.classList.add('hop'); if (P.island() && P.island().setExplorerLook) P.island().setExplorerLook({ robe: me.robe, hair: me.hair, skin: me.skin }); };
    [['robe', X.ROBES, '衣服'], ['hair', X.HAIRS, '头发'], ['skin', X.SKINS, '肤色']].forEach(function (k) { var r = el('div', 'who-sw'), ic = svg(ICON[k[0]], 24, 24, 'who-ic'); ic.title = k[2]; r.appendChild(ic);
      k[1].forEach(function (c) { var x = tile('', me[k[0]] === c, function () { me[k[0]] = c; [].forEach.call(r.querySelectorAll('button'), function (y) { y.classList.toggle('on', y === x); }); redraw(); }); x.style.setProperty('--c', hex(c)); x.setAttribute('aria-label', k[2]); r.appendChild(x); }); right.appendChild(r); });
    var pips = el('div', 'who-pips'), grid = el('div', 'who-likes'), setPips = function () { pips.innerHTML = ''; add(pips, el('span', '', '你对什么好奇')); for (var i = 0; i < 3; i++) pips.appendChild(el('i', i < me.likes.length ? 'on' : '')); }; setPips();
    WD.INTERESTS.forEach(function (it) { var x = tile('who-like', me.likes.indexOf(it.id) >= 0, function () { var k = me.likes.indexOf(it.id); if (k >= 0) me.likes.splice(k, 1); else if (me.likes.length < 3) me.likes.push(it.id); else { grid.classList.remove('full'); void grid.offsetWidth; grid.classList.add('full'); return; } x.classList.toggle('on', me.likes.indexOf(it.id) >= 0); setPips(); }); add(x, pic(it.bps[0]), el('span', '', it.name)); grid.appendChild(x); });
    add(right, pips, grid); add(main, stage, right);
    var t = el('div', 'bag-tray who-go'), go = btn(first ? '上岛' : '保存', function () { if (!me.likes.length) { P.toast('至少选一样你好奇的事。'); return; } me.name = name.value.trim() || '探索者'; W.me = me; draft = null; X.look();
      if (first) { var got = {}; me.likes.forEach(function (id) { WD.INTERESTS.filter(function (i) { return i.id === id; })[0].bps.forEach(function (b) { if (!got[b] && Object.keys(got).length < 3) { got[b] = 1; X.accept(X.offered(WD.bp(b))); } }); }); X.gain('q', 1, '上岛时带着的'); X.gain('ob', 1, '上岛时带着的'); Q.log('explorer.set', { name: me.name, likes: me.likes }); }
      X.save(); fly(fig, 0.7, function () { jsel = null; P.open('journal'); }); }, 'gold go'); t.appendChild(go);
    add(bag, flap('你是谁', first ? '船靠岸了，岛上的人还不认识你' : '随时可以改', null), main, t); bd.appendChild(bag); fresh = false;
  };

  // ------------------------------------------------------------------ quests: yours as cards, the island's as posters
  var jsel = null, STEP = { build: '造', inscribe: '刻', talk: '谈', clear: '雾' };
  P.views.journal = function (bd) {
    begin('journal'); var W = G.state(), X = G._, bag = el('div', 'bag jour' + (fresh ? ' open' : '')), mine = el('div', 'q-mine'), posts = el('div', 'shop-grid q-posts'), t = el('div', 'bag-tray'), V = P.island();
    var likes = (W.me && W.me.likes) || [], liked = function (b) { return WD.INTERESTS.some(function (i) { return likes.indexOf(i.id) >= 0 && i.bps.indexOf(b.id) >= 0; }); };
    var off = WD.BLUEPRINTS.filter(function (b) { return !X.quest('o:' + b.id); }).sort(function (a, b) { return (liked(a) ? 0 : 1) - (liked(b) ? 0 : 1); });
    if (!jsel || (jsel.k === 'q' && !X.quest(jsel.id)) || (jsel.k === 'o' && X.quest('o:' + jsel.id))) jsel = W.active && X.quest(W.active) ? { k: 'q', id: W.active } : W.quests.length ? { k: 'q', id: W.quests[W.quests.length - 1].id } : off.length ? { k: 'o', id: off[0].id } : { k: 'new' };
    var pickJ = function (k, id) { jsel = { k: k, id: id }; fresh = false; popNext = true; P.render(); };
    W.quests.slice().reverse().forEach(function (q) { var ss = X.steps(q), n = ss.filter(function (s) { return s.done; }).length, c = tile('q-card' + (q.done ? ' done' : '') + (W.active === q.id ? ' act' : ''), jsel.k === 'q' && jsel.id === q.id, function () { pickJ('q', q.id); }), ring = el('i', 'q-ring'); ring.style.setProperty('--p', (n / ss.length * 100) + '%'); ring.appendChild(pic(q.bp));
      add(c, ring, el('span', '', q.own ? '我的任务' : philName(q.giver) || '任务'), q.done ? el('u', '', '✓') : null); mine.appendChild(c); });
    if (!W.quests.length) mine.appendChild(el('p', 'bag-dim', '还没有任务。下面的告示里挑一张。'));
    off.forEach(function (b) { var c = tile('shop-card q-post', jsel.k === 'o' && jsel.id === b.id, function () { pickJ('o', b.id); }); add(c, pic(b.id), el('span', '', philName(b.giver)), liked(b) ? el('u', '', '★') : null); posts.appendChild(c); });
    var plus = tile('shop-card q-post q-new', jsel.k === 'new', function () { pickJ('new', 0); }); add(plus, el('b', '', '+'), el('span', '', '自己定一个')); posts.appendChild(plus);
    if (jsel.k === 'q') { var q = X.quest(jsel.id), ss = X.steps(q), nx = ss.filter(function (s) { return !s.done; })[0], side = el('div', 'bag-side'), body = el('div'), row = el('p', 'q-steps');
      ss.forEach(function (s) { var c = el('span', (s.done ? 'done' : '') + (s === nx ? ' next' : ''), s.t === 'collect' ? s.text.replace('找到', '') : s.text); if (s.t === 'collect') { c.className += ' gem'; c.style.setProperty('--c', hex(WD.mat(s.k).color)); } else c.setAttribute('data-i', STEP[s.t]); row.appendChild(c); });
      add(body, add(el('div', 'bag-th'), el('b', '', q.title), el('span', '', q.done ? '完成了' : '')), q.ask ? el('p', 'q-say', q.ask) : q.pitch ? el('p', 'q-say', q.pitch) : null, row,
        !q.done && nx ? btn('带我去', function () { P.close(); X.goStep(q, nx); }, 'gold go') : null, !q.done && W.active !== q.id ? btn('设为当前', function () { W.active = q.id; X.save(); P.render(); }) : null,
        !q.done ? btn('放弃', function () { W.quests.splice(W.quests.indexOf(q), 1); if (W.active === q.id) W.active = (W.quests.filter(function (x) { return !x.done; })[0] || {}).id || null; jsel = null; X.save(); P.render(); }) : null);
      add(t, add(side, pic(q.bp, popNext ? 'pop' : ''), body)); }
    else if (jsel.k === 'o') { var b = WD.bp(jsel.id), o = X.offered(b), side2 = el('div', 'bag-side'), body2 = el('div'), big = pic(b.id, popNext ? 'pop' : '');
      add(body2, add(el('div', 'bag-th'), el('b', '', philName(b.giver)), el('span', '', '想要一件' + b.name)), el('p', 'q-say', b.pitch), needChips(b),
        btn('接下', function () { fly(big, 0.5, function () { X.accept(o); jsel = { k: 'q', id: o.id }; P.render(); }); }, 'gold go'), btn('去见见他', function () { var d = X.door(b.giver); if (d) { P.close(); G.goTo(d.x, X.ground(d.x, d.z), d.z, 2.5); } }));
      add(t, add(side2, big, body2)); }
    else { var ask = el('input', 'piq-in'), fb = el('div'), pb = null, rowB = el('div', 'q-pickbp'), who = el('select', 'piq-in'); ask.placeholder = '我想弄明白……（写成一个问题）'; ask.addEventListener('keydown', function (e) { e.stopPropagation(); });
      WD.BLUEPRINTS.forEach(function (b) { var x = tile('', false, function () { pb = b.id; [].forEach.call(rowB.children, function (y) { y.classList.toggle('on', y === x); }); }); x.title = b.name; x.appendChild(pic(b.id)); rowB.appendChild(x); });
      ((V && V.world.PHILOSOPHERS) || []).forEach(function (p) { who.appendChild(new Option('请教' + p.name, p.id)); });
      add(t, ask, fb, rowB, who, btn('定下这个任务', function () { var tx = ask.value.trim(), ev = Q.evalQuestion(tx); fb.innerHTML = ''; if (!ev.ok) { fb.appendChild(say(ev.feedback, 'bad')); return; } if (!pb) { fb.appendChild(say('选一件要造的东西。', 'bad')); return; }
        var q2 = { id: 'my:' + (++W.seq), bp: pb, who: who.value, ask: tx, own: true, title: '我的任务：' + tx.slice(0, 16) }; X.accept(q2); W.active = q2.id; Q.log('question.ask', { text: tx, short: tx.slice(0, 12), own: true, philosophical: ev.philosophical }); Q.addItem('question', { title: tx, own: true }); X.save(); jsel = { k: 'q', id: q2.id }; P.render(); }, 'gold')); }
    popNext = false; var me = tile('bag-ico', false, function () { P.open('me'); }); me.textContent = '☺'; me.title = '我是谁';
    add(bag, flap('任务', '岛上的人有事相求，你也可以给自己定一个', me), mine, posts, t); bd.appendChild(bag); fresh = false;
  };

  // ------------------------------------------------------------------ the workbench
  P.views.make = function (bd) {
    begin('make');
    var W = G.state(), bag = el('div', 'bag shop' + (fresh ? ' open' : '')), grid = el('div', 'shop-grid'), gems = el('div', 'shop-gems');
    if (!mk || !WD.bp(mk)) mk = (WD.BLUEPRINTS.filter(ready)[0] || WD.BLUEPRINTS[0]).id;
    WD.MATS.forEach(function (m) { var n = W.mats[m.id] || 0, g = el('span', n ? '' : 'none'); g.title = m.name + '：' + m.what; g.style.setProperty('--c', hex(m.color)); add(g, el('i', 'g-' + m.shape), el('b', '', String(n))); gems.appendChild(g); });
    bag.appendChild(flap('工坊', '选一件，在你面前的空地上造', null)); bag.appendChild(gems);
    WD.BLUEPRINTS.forEach(function (b) { var n = W.made.filter(function (m) { return m.bp === b.id; }).length, ok = ready(b), c = tile('shop-card' + (ok ? ' ready' : '') + (n ? ' made' : ''), mk === b.id, function () { mk = b.id; fresh = false; popNext = true; P.render(); }), dots = el('div', 'shop-dots'), cnt = {};
      b.slots.forEach(function (s) { cnt[s.need] = (cnt[s.need] || 0) + 1; var d = el('i', (W.mats[s.need] || 0) >= cnt[s.need] ? 'on' : ''); d.style.setProperty('--c', hex(WD.mat(s.need).color)); d.title = s.n + '：' + WD.mat(s.need).name; dots.appendChild(d); });
      add(c, pic(b.id, ok || n ? '' : 'ghost'), el('span', '', b.name), dots, n ? el('u', '', '✓') : null); grid.appendChild(c); });
    bag.appendChild(grid);
    var b = WD.bp(mk), t = el('div', 'bag-tray'), side = el('div', 'bag-side big'), body = el('div'), ok = ready(b), n = needs(b), miss = Object.keys(n).filter(function (k) { return (W.mats[k] || 0) < n[k]; })[0], giver = philName(b.giver);
    add(body, add(el('div', 'bag-th'), el('b', '', b.name), el('span', '', D.tool(b.tool).name + (giver ? '，' + giver + '想要一件' : ''))), el('p', '', b.concept.def), needChips(b),
      ok ? btn('在这里造', function () { fly(bigp, 0.5, function () { fresh = true; G.startBuild(b.id); }); }, 'gold go') : btn('带我去找' + WD.mat(miss).name, function () { P.close(); G.findMat(miss); }, 'gold'));
    var bigp = pic(b.id, popNext ? 'pop' : ''); popNext = false; add(t, add(side, bigp, body)); bag.appendChild(t); bd.appendChild(bag); fresh = false;
  };
})(window);
