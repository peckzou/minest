/* Philosophers' Island · Quest — the codex in the backpack (window.PICodex; the view 'codex').
   Every tool of the Thought Toolbox (10), every concept tool (100) and every thinking model (106) as a small picture
   — a still frame of its own scene — on three shelves. Taking one out opens a card: the scene alive, with a beacon
   on each of its parts, and what it says in words under it.
   The pictures are scenes of the live stage (quest-stage.js): 'q:<tool>' from quest-figures.js, and 'tk:<model>' /
   'cc:<concept>' from the generated quest-codex-figures.js, which is loaded with quest-codex-data.js the first time
   the codex is opened. A thumbnail is drawn when its tile comes into view, a few per frame, and kept for the session.
   Nothing is stored. A scene is shown with made-up entries (so there is something to see); the card says so. */
(function (root) {
  'use strict';
  var P = root.PIQuest, FX = root.MinestFxStage; if (!P) return;
  var Q = P.Q, D = P.D, el = P.el, btn = P.btn, add = P.add, doc = root.document;
  var KIND = { tool: ['工具', '思想工具箱里的十件', '#e9c46a'], concept: ['概念', '一百个可以拿来问问题的概念', '#8fd0ff'], model: ['模型', '一百零六个一步一步的思考方法', '#ff9f8a'] };
  var ui = { tab: 'tool', group: '', open: null, q: '' }, loaded = 0, waiting = [], thumbs = {}, queue = [], busy = false, live = null, io = null;

  // ------------------------------------------------------------------ what is on the shelves
  function data() { return root.PICodexData || { models: [], concepts: [], angles: {}, fields: {} }; }
  var PART = [['definition', '定义'], ['example', '例子'], ['use', '用它来问'], ['misuse', '别这样用']];
  function items(kind) {
    if (kind === 'tool') return D.TOOLS.map(function (t) { return { kind: 'tool', id: t.id, key: 'q:' + t.id, title: t.name, sub: t.en, group: '', text: t.when, limits: t.limits, raw: t,
      steps: t.steps.map(function (s, k) { return { id: s.id, name: s.label.replace(/[（(].*$/, '').replace(/[：:].*$/, ''), summary: s.label, order: k, options: s.options, input: s.type }; }) }; });
    if (kind === 'concept') return data().concepts.map(function (c) { return { kind: 'concept', id: c.id, key: 'cc:' + c.id, title: c.title, sub: c.thinker || c.en, group: c.field, text: c.definition, raw: c,
      steps: PART.map(function (p, k) { return { id: p[0], name: p[1], summary: c[p[0]], order: k }; }) }; });
    return data().models.map(function (m) { return { kind: 'model', id: m.id, key: 'tk:' + m.id, title: m.title, sub: m.en, group: m.angle, text: m.principle, limits: m.limits, raw: m,
      steps: m.steps.map(function (s, k) { return { id: s.id, name: s.title, summary: s.prompt, order: k, options: s.options, input: s.input }; }) }; });
  }
  function counts() { return { tool: D.TOOLS.length, concept: data().concepts.length || 100, model: data().models.length || 106 }; }
  function has(it) { return !!(FX && FX.models && FX.models[it.key]); }
  /** made-up entries, so the scene has something in it: a line of text, three lines in a list, the second choice */
  function sample(it) { var o = {}; it.steps.forEach(function (s) { var t = s.input;
    if (t === 'choice') o[s.id] = ((s.options || [])[it.kind === 'tool' ? 0 : 1] || (s.options || [])[0] || [])[0];
    else if (t === 'multi') o[s.id] = (s.options || []).slice(0, 2).map(function (x) { return x[0]; });
    else if (t === 'list') o[s.id] = ['一', '二', '三'];
    else if (t === 'matrix') o[s.id] = { '一': ['x'] };
    else if (t === 'links') o[s.id] = [{ from: '一', to: '二', sign: '+' }, { from: '二', to: '一', sign: '-' }];
    else if (t === 'cases') o[s.id] = [{ label: '一', a: true, b: false }, { label: '二', a: true, b: true }];
    else o[s.id] = '示例'; }); return o; }
  function stageOpt(it) { var v = sample(it); return { model: it.key, type: 'cycle', color: KIND[it.kind][2], title: it.title, dark: true, concepts: it.steps, inputs: function () { return v; }, labels: ZH,
    hint: it.kind === 'model' ? '点画面上的光点，看这一步问的是什么' : it.kind === 'concept' ? '点画面上的光点：定义、例子、怎么用、别怎么用' : null }; }
  var ZH = { tour: '▶ 导览', pause: '❚❚ 暂停', seen: '%n 处都看过了' };

  // ------------------------------------------------------------------ the generated files, once
  function load(cb) {
    if (loaded === 2) return cb(); waiting.push(cb); if (loaded === 1) return; loaded = 1;
    var left = 2, done = function () { if (--left) return; loaded = 2; var w = waiting; waiting = []; w.forEach(function (f) { f(); }); };
    ['quest/quest-codex-data.js?v=1', 'quest/quest-codex-figures.js?v=1'].forEach(function (src) { var s = doc.createElement('script'); s.src = (root.PICodexBase || '') + src; s.onload = done; s.onerror = done; doc.head.appendChild(s); });
  }

  // ------------------------------------------------------------------ thumbnails: a still frame of the scene
  var TW = 264, TH = 190;
  function paint(cv, src) { cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); cv.classList.add('in'); }
  function emblem(cv, it) {   // no scene of its own (yet): its first character on its colour
    var c = cv.getContext('2d'), col = KIND[it.kind][2]; cv.width = TW; cv.height = TH; var g = c.createLinearGradient(0, 0, TW, TH); g.addColorStop(0, '#1a2030'); g.addColorStop(1, '#0c0f18'); c.fillStyle = g; c.fillRect(0, 0, TW, TH);
    c.fillStyle = col; c.globalAlpha = 0.9; c.font = '700 84px "Songti SC","Noto Serif SC",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(it.title.charAt(0), TW / 2, TH / 2 + 4); cv.classList.add('in');
  }
  function pump() {
    if (busy) return; busy = true;
    root.requestAnimationFrame(function step() {
      var n = 0, t0 = Date.now();
      while (queue.length && n < 3 && Date.now() - t0 < 14) { var job = queue.shift(); if (!job.cv.isConnected) continue; n++;
        try { if (!thumbs[job.it.key]) thumbs[job.it.key] = has(job.it) && FX.snapshot ? FX.snapshot(stageOpt(job.it), TW, TH) : null; } catch (e) { thumbs[job.it.key] = null; }
        if (thumbs[job.it.key]) paint(job.cv, thumbs[job.it.key]); else emblem(job.cv, job.it); }
      if (queue.length) root.requestAnimationFrame(step); else busy = false;
    });
  }
  function thumb(it, lazy) {
    var cv = el('canvas', 'cx-th'); cv.width = TW; cv.height = TH; cv.setAttribute('aria-hidden', 'true');
    if (thumbs[it.key]) { paint(cv, thumbs[it.key]); return cv; }
    cv._it = it;
    if (lazy && io) io.observe(cv); else { queue.push({ cv: cv, it: it }); pump(); }
    return cv;
  }

  // ------------------------------------------------------------------ the card: the scene alive, and what it says
  function dropLive() { if (live) { try { live.destroy(); } catch (e) {} live = null; } }
  function card(it, from) {
    var c = el('div', 'cx-card'), x = el('button', 'cx-x', '×'), host = el('div', 'cx-live'), body = el('div', 'cx-body'), parts = el('div', 'cx-parts'), k = KIND[it.kind];
    x.type = 'button'; x.title = '放回去'; x.onclick = function () { ui.open = null; P.render(); };
    c.style.setProperty('--c', k[2]);
    add(c, add(el('div', 'cx-head'), el('i', 'cx-kind', k[0]), el('b', '', it.title), el('span', '', it.sub || ''), x), host, body);
    add(body, el('p', 'cx-say', it.text));
    it.steps.forEach(function (s, i) { var b = el('button', 'cx-part'); b.type = 'button'; add(b, el('i', '', String(i + 1)), el('b', '', s.name), it.kind === 'concept' ? el('span', '', s.summary) : null);
      b.onclick = function () { if (live) { live.select(s.id); live.wake(); } mark(s.id); }; b.setAttribute('data-part', s.id); parts.appendChild(b); });
    function mark(id) { [].forEach.call(parts.children, function (b) { b.classList.toggle('on', b.getAttribute('data-part') === id); }); var t = it.steps.filter(function (s) { return s.id === id; })[0]; say.textContent = t && it.kind !== 'concept' ? t.summary : ''; }
    var say = el('p', 'cx-step'); add(body, parts, say);
    if (it.limits) add(body, el('p', 'bag-dim', '边界：' + it.limits));
    if (it.kind === 'concept' && it.raw.related && it.raw.related.length) { var rel = el('p', 'bag-chips'), all = items('concept').concat(items('model')); it.raw.related.forEach(function (id) { var o = all.filter(function (z) { return z.id === id; })[0]; if (!o) return; var r = el('button', '', o.title); r.type = 'button'; r.onclick = function () { ui.tab = o.kind; ui.group = ''; ui.open = o.key; P.render(); }; rel.appendChild(r); }); if (rel.children.length) add(body, el('p', 'bag-dim', '相关'), rel); }
    if (it.kind === 'tool') { var o = Q.tools()[it.id]; add(body, o ? btn('用它想一件事', function () { P.runTool(it.id, { context: 'free', back: 'codex' }); }, 'gold go') : el('p', 'bag-dim', '完成对应的一关后解锁，现在可以先看它是怎么回事。')); }
    if (it.kind === 'model') add(body, btn('在「思维模型」卡片里用它', function () { P.openCard('models', { model: it.id }); }, 'gold'));
    add(body, el('p', 'bag-dim', '画面里的内容是示意：' + (it.kind === 'concept' ? '点画面上的光点，或点上面的四项。' : '实际使用时，它会跟着你写下的东西变化。')));
    dropLive();
    if (has(it) && FX.mount) { var o2 = stageOpt(it); o2.onSelect = function (id) { mark(id); }; live = FX.mount(host, o2); } else { var cv = el('canvas', 'cx-th in'); emblem(cv, it); host.appendChild(cv); }
    if (from && c.animate && !(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)) {   // it comes out of its place on the shelf
      var r = from.getBoundingClientRect(); root.requestAnimationFrame(function () { var t = c.getBoundingClientRect(); if (!t.width) return;
        c.animate([{ transformOrigin: '0 0', transform: 'translate(' + (r.left - t.left) + 'px,' + (r.top - t.top) + 'px) scale(' + (r.width / t.width) + ',' + (r.height / t.height) + ')', opacity: 0.4 }, { transformOrigin: '0 0', transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.23,1,.32,1)' }); });
    }
    return c;
  }

  // ------------------------------------------------------------------ the view
  var lastRect = null;
  P.game.codex = 1; P.titles.codex = ['图鉴', '工具、概念、模型'];
  P.views.codex = function (bd) {
    var bag = el('div', 'bag cx'), flap = el('div', 'bag-flap'), x = el('button', 'bag-ico', '×'), back = el('button', 'bag-ico', '‹'), tabs = el('div', 'cx-tabs'), chips = el('div', 'cx-chips'), grid = el('div', 'cx-grid'), n = counts();
    x.type = back.type = 'button'; x.title = '合上'; x.onclick = function () { P.close(); }; back.title = '回背包'; back.onclick = function () { ui.open = null; P.open('pack'); };
    add(flap, back, el('i', 'bag-buckle'), add(el('div', 'bag-name'), el('b', '', '图鉴'), el('span', '', '拿一张出来看')), x); bag.appendChild(flap);
    Object.keys(KIND).forEach(function (k) { var b = el('button', 'cx-tab' + (ui.tab === k ? ' on' : '')); b.type = 'button'; b.style.setProperty('--c', KIND[k][2]); add(b, el('b', '', KIND[k][0]), el('u', '', String(n[k]))); b.onclick = function () { ui.tab = k; ui.group = ''; ui.open = null; P.render(); }; tabs.appendChild(b); });
    add(bag, tabs, chips, grid); bd.appendChild(bag);
    if (io) io.disconnect(); io = root.IntersectionObserver ? new root.IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); queue.push({ cv: e.target, it: e.target._it }); }); pump(); }, { root: grid, rootMargin: '200px' }) : null;
    var fill = function () {
      var all = items(ui.tab), groups = ui.tab === 'concept' ? data().fields : ui.tab === 'model' ? data().angles : null;
      chips.innerHTML = ''; grid.innerHTML = '';
      if (groups) { var mk = function (id, label) { var c = el('button', ui.group === id ? 'on' : '', label); c.type = 'button'; c.onclick = function () { ui.group = id; ui.open = null; P.render(); }; chips.appendChild(c); }; mk('', '全部'); Object.keys(groups).forEach(function (g) { mk(g, groups[g].split('：')[0]); }); }
      if (!all.length) { grid.appendChild(el('p', 'bag-dim', '正在取出……')); return; }
      all.filter(function (it) { return !ui.group || it.group === ui.group; }).forEach(function (it, i) {
        var t = el('button', 'cx-tile' + (it.kind === 'tool' && !Q.tools()[it.id] ? ' dim' : '')); t.type = 'button'; t.style.setProperty('--c', KIND[it.kind][2]); t.style.setProperty('--i', String(Math.min(i, 14))); t.title = it.title + '：' + it.text;
        add(t, thumb(it, true), el('span', '', it.title)); t.onclick = function () { lastRect = t; ui.open = it.key; P.render(); }; t.setAttribute('data-key', it.key); grid.appendChild(t); });
      if (ui.open) { var it = all.filter(function (z) { return z.key === ui.open; })[0]; if (it) { var from = lastRect && lastRect.isConnected ? lastRect : grid.querySelector('[data-key="' + ui.open + '"]'); var veil = el('div', 'cx-veil'); veil.onclick = function (e) { if (e.target === veil) { ui.open = null; P.render(); } }; veil.appendChild(card(it, from)); bag.appendChild(veil); } }
      lastRect = null;
    };
    if (ui.tab === 'tool' && loaded !== 2) { fill(); load(function () {}); } else if (loaded === 2) fill(); else { grid.appendChild(el('p', 'bag-dim', '正在取出……')); load(function () { if (P.view() === 'codex') P.render(); }); }
  };
  var close0 = P.close; P.close = function () { dropLive(); ui.open = null; return close0.apply(this, arguments); };
  var render0 = P.render; P.render = function () { dropLive(); return render0.apply(this, arguments); };

  /** the row in the backpack: three stacks, each showing a few of what is in it */
  function shelf(inv) {
    var row = el('div', 'bag-row codex'), n = counts();
    Object.keys(KIND).forEach(function (k) { var b = el('button', 'cx-stack'), fan = el('span', 'cx-fan'); b.type = 'button'; b.style.setProperty('--c', KIND[k][2]); b.title = KIND[k][1];
      var show = k === 'tool' ? items('tool').slice(0, 3) : loaded === 2 ? items(k).filter(function (it, i) { return i % 37 === 3; }).slice(0, 3) : [];
      show.forEach(function (it, i) { var c = thumb(it, false); c.style.setProperty('--r', ((i - 1) * 7) + 'deg'); c.style.setProperty('--x', ((i - 1) * 22) + 'px'); fan.appendChild(c); });
      if (!show.length) for (var i = 0; i < 3; i++) { var g = el('i', 'cx-blank'); g.style.setProperty('--r', ((i - 1) * 7) + 'deg'); g.style.setProperty('--x', ((i - 1) * 22) + 'px'); fan.appendChild(g); }
      add(b, fan, el('b', '', KIND[k][0]), el('u', '', String(n[k]))); b.onclick = function () { ui.tab = k; ui.group = ''; ui.open = null; P.open('codex'); }; row.appendChild(b); });
    inv.appendChild(row);
    if (loaded !== 2) load(function () { if (P.view() === 'pack' && P.isOpen()) P.render(); });
  }
  if (P.nav) P.nav.push(['codex', '图鉴']);
  root.PICodex = { shelf: shelf, items: items, sample: sample, stageOpt: stageOpt, load: load, state: ui, has: has, _thumbs: thumbs };
})(window);
