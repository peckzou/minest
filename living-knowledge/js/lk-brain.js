/* Minest Living Knowledge · the second brain (window.MinestLKBrain) — the wiki that keeps itself, as one screen.
   After Karpathy's LLM wiki: raw sources go in, an agent reads each one once and folds it into the wiki, and the wiki
   is asked and looked over. Three operations, all on the real library:
     摄入 ingest   drop a file on the brain, or paste text in the line below: it becomes a source (never changed), is
                   organised into claims and pages, linked to what is there, and logged
     提问 query    type a question: answered from the wiki's own pages, every point with the page it rests on; a good
                   answer can be filed back as a page
     体检 lint     the wiki looks itself over: contradictions, stale pages, orphans, pages asked for and not written
   The picture: the brain in the middle counts the pages; the cards round it are the pages themselves; the eight panels
   are the vault (raw sources), the index, the log, the last answer, the links, the kinds, the agent and the health.
   This file only draws and asks: the work is done by host.ingest / host.ask / host.lint (lk-app.js), through the same
   gate as everywhere else. The cards drift by themselves; with "reduce motion" on they stand still. */
(function () {
  'use strict';
  var M = window.MinestLKModel;
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var MAX_CARDS = 26, TYPE = { concept: '概念', person: '人物', event: '事件', project: '项目', topic: '主题', howto: '方法', note: '笔记' };
  var LINT = { contradiction: '互相矛盾', stale: '来源有新版', missing: '还没写的页', unsourced: '没有出处', duplicate: '重名', orphan: '孤立的页', pending: '等你决定' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function short(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function hm(t) { var d = new Date(t); return (d.getMonth() + 1) + '-' + ('0' + d.getDate()).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function slugName(t) { return short(String(t || '').toLowerCase().replace(/\s+/g, '-'), 18) + '.md'; }
  var GEM = '<svg viewBox="-60 -80 120 160" aria-hidden="true"><defs><linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9ddff"/><stop offset=".5" stop-color="#a98bff"/><stop offset="1" stop-color="#5b3fd6"/></linearGradient>' +
    '<linearGradient id="bg2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f6dff"/><stop offset="1" stop-color="#3a2499"/></linearGradient></defs>' +
    '<g stroke="#f3ecff" stroke-width=".9" stroke-linejoin="round"><path d="M0-74 34-26 0 0-34-26z" fill="url(#bg1)"/><path d="M34-26 46 14 0 0z" fill="url(#bg2)"/><path d="M-34-26-46 14 0 0z" fill="#b9a2ff"/>' +
    '<path d="M46 14 0 74 0 0z" fill="#6a4be0"/><path d="M-46 14 0 74 0 0z" fill="url(#bg2)"/><path d="M0-74 0 0M-34-26 34-26M-46 14 46 14" fill="none" opacity=".7"/></g>' +
    '<path class="glint" d="M-2-58l2-10 2 10 10 2-10 2-2 10-2-10-10-2z" fill="#fff"/></svg>';

  /* host: { store(), toast, open(id), go(tab), ingest(inputs, onStep) → Promise<report>, ask(q) → Promise<answer>, lint() → Promise<report>,
             save(answer), engine() → 'local' | 'cloud', auto() → bool, setAuto(bool), log() → Promise<[line]> } */
  function create(root, host) {
    var store = host.store(), s = { dead: false, cards: [], data: null, op: '', status: 'idle', busy: false, lint: null, answer: null, call: null, log: [], t: 0, raf: 0, w: 800, h: 500, hover: false };
    root.innerHTML = '<div class="br"><header class="br-top"><span class="br-tag">BRAIN</span><div class="br-h"><b>SECOND BRAIN · LLM WIKI</b><small>你只管丢资料；读、连、归档、巡检由它来做</small></div>' +
      '<dl class="br-stats"><div><dt>知识页</dt><dd data-k="pages">0</dd></div><div><dt>来源</dt><dd data-k="sources">0</dd></div><div><dt>关联</dt><dd data-k="links">0</dd></div><div><dt>健康</dt><dd data-k="score" class="hl">–</dd></div></dl></header>' +
      '<nav class="br-ops" aria-label="三步">' + [['ingest', '摄入'], ['organize', '整理'], ['lint', '体检']].map(function (o, i) { return '<button type="button" data-step="' + o[0] + '" aria-pressed="' + (i === 0) + '"><i>' + ('0' + (i + 1)).slice(-2) + '</i><b>' + o[1] + '</b></button>'; }).join('') +
      (host.runEC ? '<button type="button" class="br-tour" data-tour>用 EC-6 大纲跑一遍三步</button>' : '') +
      '<label class="br-auto"><input type="checkbox" id="br-auto"> <span>有原文出处的说法直接写入</span></label></nav>' +
      '<div class="br-scene" tabindex="0" aria-label="第二大脑：把文件拖到这里"><canvas></canvas><div class="br-cards"></div><div class="br-sats"></div>' +
      '<div class="br-core"><div class="br-gem">' + GEM + '</div><b>SECOND BRAIN</b><span data-k="notes">0 页</span></div>' +
      '<div class="br-call" hidden></div><div class="br-drop">松手，把它交给大脑</div></div><section class="br-eng" hidden></section><button type="button" class="br-back" data-step="back" hidden>回到大脑</button>' +
      '<form class="br-term"><span class="br-ps">~/minest ›</span><input type="text" id="br-in" autocomplete="off" spellcheck="false" aria-label="命令行：粘贴资料、提问，或者输入 lint" placeholder="粘贴一段资料读进去 · 输入 lint 体检">' +
      '<input type="file" id="br-file" multiple hidden accept=".txt,.md,.markdown,.html,.htm,text/*"><span class="br-status" role="status">EMPTY BRAIN</span></form>' +
      '<div class="br-panels">' + [['query', '1/ 引擎', 'local'], ['vault', '2/ 来源库', 'raw/'], ['index', '3/ 索引', 'index.md'], ['log', '4/ 日志', 'log.md'], ['graph', '5/ 关联', 'graph'], ['kinds', '6/ 分类', 'types'], ['agent', '7/ 管家', 'agent'], ['health', '8/ 体检', 'lint']].map(function (p) {
        return '<section class="br-p" data-p="' + p[0] + '"><h4>' + p[1] + '<small>' + p[2] + '</small></h4><div></div></section>'; }).join('') + '</div></div>';
    var $ = function (q) { return root.querySelector(q); }, scene = $('.br-scene'), cv = $('canvas'), ctx = cv.getContext('2d'), cardsEl = $('.br-cards'), call = $('.br-call'), input = $('#br-in'), statusEl = $('.br-status'), auto = $('#br-auto');
    auto.checked = host.auto();

    // the eight engines under the picture: the stage itself (lk-stage.js), in this look's colours
    var engEl = root.querySelector('.br-eng'), engStage = null;
    if (host.stage) { engEl.innerHTML = '<div class="st"></div>'; engStage = host.stage(engEl.querySelector('.st')); }


    // ten steps: 摄入, the eight engines, 体检. An engine step shows the stage (lk-stage.js) in place of the picture.
    var STEPS = [['ingest', '摄入'], ['organize', '整理'], ['lint', '体检']], ENG = { links: 1, time: 1, synth: 1, clusters: 1, outline: 1, coverage: 1, conflicts: 1, dups: 1 };
    function stepShow(k) {
      s.step = k;
      Array.prototype.forEach.call(root.querySelectorAll('[data-step]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-step') === k)); });
      if (k === 'back') k = 'organize';
      var eng = !!ENG[k]; root.querySelector('.br-scene').hidden = eng; engEl.hidden = !eng; root.querySelector('.br-back').hidden = !eng;
      if (eng && engStage) engStage.setMode(k);
    }
    function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
    /* all ten steps on two sources, one after the other: read both, look at each engine for a moment, then the check */
    function tour(ec) {
      if (s.touring) return; s.touring = true; root.classList.add('touring');
      stepShow('ingest');
      return Promise.resolve(ingest([{ text: ec.outline.text, title: ec.outline.title }], ec.outline.title)).then(function () { return wait(900); })
        .then(function () { return ingest([{ text: ec.notes.text, title: ec.notes.title }], ec.notes.title); }).then(function () { return wait(1100); })
        .then(function () { if (!s.dead) return organize(); }).then(function () { return wait(1600); })
        .then(function () { if (s.dead) return; stepShow('lint'); return lint(); })
        .then(function () { s.touring = false; root.classList.remove('touring'); }, function () { s.touring = false; root.classList.remove('touring'); });
    }

    var SATS = [['links', '关联'], ['time', '时间'], ['synth', '综合'], ['clusters', '归类'], ['outline', '提纲'], ['coverage', '覆盖'], ['conflicts', '矛盾'], ['dups', '查重']];
    function satIcon(k) { var SC = window.MinestLKScenes, ST = window.MinestLKStage; return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ((SC && SC.IC[k]) || (ST && ST.IC[k]) || '') + '</svg>'; }
    // the eight engines stand round the brain; while it organises, each lights up in turn and shows what it made
    var satsEl = root.querySelector('.br-sats');
    satsEl.innerHTML = SATS.map(function (x) { return '<button type="button" class="br-sat" data-step="' + x[0] + '" aria-label="' + x[1] + '"><i>' + satIcon(x[0]) + '</i><b>' + x[1] + '</b><em></em></button>'; }).join('');
    function placeSats() {
      var R = Math.min(s.w, s.h) * 0.2 + 26 + (s.w < 560 ? 30 : 46), kx = s.w > s.h ? 1.25 : 1;
      Array.prototype.forEach.call(satsEl.children, function (b, i) { var a = -Math.PI / 2 + i * Math.PI / 4, x = s.w / 2 + Math.cos(a) * R * kx, y = s.h / 2 + Math.sin(a) * R; b.__x = x; b.__y = y; b.style.left = (x - 30).toFixed(0) + 'px'; b.style.top = (y - 30).toFixed(0) + 'px'; });
    }
    function satSet(k, state, n) { var b = satsEl.querySelector('[data-step="' + k + '"]'); if (!b) return; b.className = 'br-sat ' + state; if (n != null) b.querySelector('em').textContent = n; s.beam = state === 'run' ? b : null; if (reduce) paint(0); }
    /* 02 整理: all eight engines, one after the other, on the whole library (host.organize in lk-app.js) */
    function organize() {
      if (s.busy) return;
      stepShow('organize'); setOp('organize'); busy(true); setStatus('ORGANIZING', 'run'); type('organize --all');
      Array.prototype.forEach.call(satsEl.children, function (b) { b.className = 'br-sat'; b.querySelector('em').textContent = ''; });
      show('<small>02/03 · 整理</small><h3>八个引擎依次运行</h3><p class="step">准备…</p>');
      return host.organize(function (k, state, n, text) { satSet(k, state, n); var p = call.querySelector('.step'); if (p && text) p.textContent = text; }).then(function (out) {
        busy(false); s.beam = null; s.lint = null; setStatus('ORGANIZED', 'done');
        show('<small>02/03 · 整理</small><h3>整理好了<em>' + (out.links ? out.links.n : 0) + '<u>条新连上</u></em></h3><p>点大脑周围任意一个引擎，看它做出来的东西。</p><div class="br-acts"><button type="button" data-x>好</button></div>');
        input.value = ''; return load();
      }, function (e) { busy(false); s.beam = null; setStatus('FAILED', 'warn'); show('<small>整理</small><h3>没有整理成</h3><p>' + esc(e && e.message || e) + '</p><div class="br-acts"><button type="button" data-x>好</button></div>'); });
    }
    function load() {
      return Promise.all([store.list('page'), store.list('source'), store.list('relation'), store.list('decision'), store.list('insight'), store.list('run'), host.log()]).then(function (r) {
        if (s.dead) return;
        s.data = { pages: r[0], sources: r[1], relations: r[2], decisions: r[3], insights: r[4], runs: r[5] }; s.log = r[6] || [];
        if (!s.lint && window.MinestLKLint) s.lint = window.MinestLKLint.lint(s.data);
        var seenAt = {}; s.cards.forEach(function (c) { seenAt[c.id] = c; });
        var items = r[0].map(function (p) { return { id: p.id, kind: 'page', title: p.title, up: p.updatedAt, lines: (p.claims || []).slice(0, 2).map(function (c) { return '- ' + short(c.text, 20); }).concat((p.links || []).slice(0, 1).map(function (l) { return '[[' + short(l.replace(/^pg_/, ''), 12) + ']]'; })) }; })
          .concat(r[3].map(function (d) { return { id: d.id, kind: 'decision', title: d.title, up: d.updatedAt, lines: ['state: ' + d.state, short(d.decision, 20)] }; }))
          .concat(r[4].filter(function (n) { return n.status !== 'Rejected'; }).map(function (n) { return { id: n.id, kind: 'insight', title: n.title, up: n.updatedAt, lines: ['insight · ' + n.status, short(n.insight, 20)] }; }));
        items.sort(function (a, b) { return (b.up || 0) - (a.up || 0); });
        var fresh = Date.now() - 90000;
        s.cards = items.slice(0, MAX_CARDS).map(function (it, i) { var o = seenAt[it.id]; it.i = i; it.el = o ? o.el : null; it.born = o ? o.born : (s.data.pages.length && s.cards.length ? Date.now() : 0); it.hot = (it.up || 0) > fresh; return it; });
        drawCards(); paintStats(); paintPanels(); place(0);
        if (!r[0].length && !r[1].length && !s.call && host.samples) show('<small>从这里开始</small><h3>先丢一份资料</h3><p>把文件拖到大脑上，或者把文字粘进下面那一行。也可以先用一份现成的试试：</p><div class="br-acts">' +
          host.samples().map(function (x, i) { return '<button type="button" data-sample="' + i + '">' + esc(x.label) + '</button>'; }).join('') + '</div>');
        if (!s.busy && (s.status === 'idle' || s.status === 'EMPTY BRAIN' || s.status === 'VAULT READY')) setStatus(r[0].length ? 'VAULT READY' : 'EMPTY BRAIN', r[0].length ? '' : 'warn');
      });
    }
    function drawCards() {
      var keep = {};
      s.cards.forEach(function (c) {
        keep[c.id] = 1;
        if (!c.el || !c.el.isConnected) {
          c.el = document.createElement('button'); c.el.type = 'button'; c.el.className = 'br-card'; c.el.setAttribute('data-id', c.id);
          cardsEl.appendChild(c.el);
          if (c.born && !reduce && c.el.animate) c.el.firstChild || c.el.animate([{ opacity: 0, filter: 'brightness(2.2)' }, { opacity: 1, filter: 'brightness(1)' }], { duration: 700, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
        }
        c.el.setAttribute('data-kind', c.kind); c.el.classList.toggle('hot', !!c.hot);
        c.el.setAttribute('aria-label', '打开 ' + c.title);
        c.el.innerHTML = '<span>' + esc(slugName(c.title)) + '</span>' + c.lines.filter(Boolean).slice(0, 3).map(function (l) { return '<i>' + esc(l) + '</i>'; }).join('');
      });
      Array.prototype.slice.call(cardsEl.children).forEach(function (e) { if (!keep[e.getAttribute('data-id')]) e.remove(); });
    }
    // the cards go round the brain on three rings, each ring its own way and pace
    function place(t) {
      var cx = s.w / 2, cy = s.h / 2, base = Math.min(s.w * 0.2, s.h * 0.34) + 50;
      s.cards.forEach(function (c) {
        var ring = c.i % 3, a = c.i / Math.max(3, s.cards.length) * 6.2832 - 0.6 + t * (ring === 1 ? -0.035 : 0.05) / (1 + ring * 0.5), rx = Math.min(s.w / 2 - 70, base * (1 + ring * 0.3) * (s.w > s.h ? 1.2 : 0.9)), ry = Math.min(s.h / 2 - 34, base * (0.74 + ring * 0.2));
        c.x = cx + Math.cos(a) * rx; c.y = cy + Math.sin(a) * ry;
        var k = 1 - ring * 0.13;
        c.el.style.transform = 'translate(' + (c.x - 62).toFixed(1) + 'px,' + (c.y - 26).toFixed(1) + 'px) scale(' + k + ')';
        c.el.style.opacity = c.el.matches(':hover') ? 1 : (0.95 - ring * 0.22);
        c.el.style.zIndex = 3 - ring;
      });
    }
    function paint(t) {
      var w = s.w, h = s.h, cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.2 + 26;
      ctx.clearRect(0, 0, w, h);
      // threads from the brain to its pages
      ctx.lineWidth = 1;
      s.cards.forEach(function (c) { ctx.strokeStyle = c.hot ? 'rgba(255,110,199,.5)' : 'rgba(150,130,255,' + (0.16 - (c.i % 3) * 0.04) + ')'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(c.x, c.y); ctx.stroke(); });
      // the rings, and the ticks that turn
      [1, 1.5, 2.1, 2.8].forEach(function (k, i) { ctx.strokeStyle = 'rgba(140,160,255,' + (0.22 - i * 0.045) + ')'; ctx.setLineDash(i % 2 ? [2, 7] : []); ctx.beginPath(); ctx.ellipse(cx, cy, R * k * (w > h ? 1.2 : 1), R * k, 0, 0, 6.2832); ctx.stroke(); });
      ctx.setLineDash([]);
      for (var i = 0; i < 96; i++) {
        var a = i / 96 * 6.2832 + t * 0.02, r1 = R * 1.06, r2 = R * (i % 8 ? 1.12 : 1.2);
        ctx.strokeStyle = 'rgba(190,170,255,' + (i % 8 ? 0.28 : 0.6) + ')'; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
      }
      ctx.strokeStyle = s.busy ? 'rgba(255,110,199,.95)' : 'rgba(255,110,199,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.stroke();
      // the engine at work: a beam from it into the brain, with a spark running along it
      if (s.beam) { var bx = s.beam.__x, by = s.beam.__y, k2 = (t * 1.4) % 1; ctx.strokeStyle = 'rgba(255,110,199,.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(cx, cy); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx + (cx - bx) * k2, by + (cy - by) * k2, 4, 0, 6.2832); ctx.fill(); ctx.lineWidth = 1; }
      // while it works: a sweep goes round
      if (s.busy) { var sa = t * 1.6; var g = ctx.createConicGradient ? ctx.createConicGradient(sa, cx, cy) : null; if (g) { g.addColorStop(0, 'rgba(255,110,199,.28)'); g.addColorStop(0.12, 'rgba(255,110,199,0)'); g.addColorStop(1, 'rgba(255,110,199,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 2.9, 0, 6.2832); ctx.fill(); } }
      // small squares drifting: one for each source
      var n = Math.min(60, 10 + (s.data ? s.data.sources.length * 3 + s.data.relations.length : 0));
      for (var j = 0; j < n; j++) {
        var pa = j * 1.7 + t * (0.03 + (j % 5) * 0.008), pr = R * (1.3 + ((j * 37) % 100) / 55), px = cx + Math.cos(pa) * pr * (w > h ? 1.3 : 1), py = cy + Math.sin(pa * 1.13) * pr * 0.82;
        ctx.fillStyle = j % 4 === 0 ? 'rgba(255,110,199,.85)' : j % 4 === 1 ? 'rgba(96,215,255,.6)' : 'rgba(150,130,255,.45)'; ctx.fillRect(px, py, j % 3 ? 4 : 7, 3);
      }
    }
    function frame(now) {
      s.raf = 0; if (s.dead) return;
      if (!s.t0) s.t0 = now; s.t = (now - s.t0) / 1000;
      if (document.visibilityState === 'visible') { place(s.t); paint(s.t); }
      s.raf = requestAnimationFrame(frame);
    }
    function measure() {
      var r = scene.getBoundingClientRect(); if (r.width < 40) return;
      var d = Math.min(2, window.devicePixelRatio || 1); s.w = r.width; s.h = r.height;
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      placeSats();
      if (reduce) { place(0); paint(0); }
    }

    function paintStats() {
      var d = s.data, links = d.relations.filter(function (r) { return M.relationStatus(r) === 'confirmed'; }).length + d.pages.reduce(function (n, p) { return n + (p.links || []).length; }, 0);
      var set = function (k, v) { var e = root.querySelector('[data-k="' + k + '"]'); if (e && e.textContent !== String(v)) { e.textContent = v; if (!reduce && e.animate) e.animate([{ color: '#ff6ec7' }, { color: '' }], { duration: 900 }); } };
      set('pages', d.pages.length); set('sources', d.sources.length); set('links', links); set('score', s.lint ? s.lint.score : '–'); set('notes', d.pages.length + ' 页');
    }
    function bars(rows, max) { return '<ul class="br-bars">' + rows.map(function (r) { return '<li' + (r.id ? ' data-id="' + esc(r.id) + '"' : '') + (r.tab ? ' data-tab="' + r.tab + '"' : '') + '><span>' + esc(short(r.name, 16)) + '</span><i><u style="transform:scaleX(' + Math.max(0.03, Math.min(1, r.v / (max || 1))) + ')"' + (r.cls ? ' class="' + r.cls + '"' : '') + '></u></i><em>' + esc(r.label == null ? r.v : r.label) + '</em></li>'; }).join('') + '</ul>'; }
    function paintPanels() {
      var d = s.data, P = function (k, html, on) { var e = root.querySelector('.br-p[data-p="' + k + '"]'); e.querySelector('div').innerHTML = html; e.classList.toggle('on', !!on); };
      var a = s.answer;
      var EG = window.MinestLKEngines, eg = EG ? [{ name: '待确认的关联', v: d.relations.filter(function (r) { return M.relationStatus(r) === 'suggested'; }).length, step: 'links' }, { name: '洞察', v: d.insights.length, step: 'synth' }, { name: '分组', v: EG.clusters(d).groups.length, step: 'clusters' }, { name: '可能矛盾', v: EG.conflicts(d).length, step: 'conflicts' }, { name: '重复', v: EG.duplicates(d).length, step: 'dups' }] : [];
      P('query', eg.length ? '<ul class="br-bars">' + eg.map(function (r) { var mx = Math.max.apply(null, eg.map(function (x) { return x.v; }).concat([1])); return '<li data-step="' + r.step + '"><span>' + r.name + '</span><i><u style="transform:scaleX(' + Math.max(0.03, r.v / mx) + ')"></u></i><em>' + r.v + '</em></li>'; }).join('') + '</ul>' : '', !!ENG[s.step]);
      P('vault', d.sources.length ? '<ul class="br-list">' + d.sources.slice().sort(function (x, y) { return (y.createdAt || 0) - (x.createdAt || 0); }).slice(0, 6).map(function (x) { return '<li data-src="' + esc(x.id) + '"><b>' + esc(x.kind) + '</b>' + esc(short(x.title || x.id, 22)) + '</li>'; }).join('') + '</ul><p class="dim">' + d.sources.length + ' 份 · 只读，永不修改</p>' : '<p class="dim">raw/ 是空的。把文件拖到大脑上。</p>', s.op === 'ingest');
      var byType = {}; d.pages.forEach(function (p) { byType[p.type || 'note'] = (byType[p.type || 'note'] || 0) + 1; });
      P('index', d.pages.length ? '<ul class="br-list">' + d.pages.slice().sort(function (x, y) { return (y.updatedAt || 0) - (x.updatedAt || 0); }).slice(0, 6).map(function (p) { return '<li data-id="' + esc(p.id) + '"><b>' + esc(TYPE[p.type] || '笔记') + '</b>' + esc(short(p.title, 20)) + '</li>'; }).join('') + '</ul><p class="dim">' + d.pages.length + ' 页 · ' + d.decisions.length + ' 个决定 · ' + d.insights.length + ' 条洞察</p>' : '<p class="dim">index.md 还没有内容。</p>');
      P('log', s.log.length ? '<ol class="br-log">' + s.log.slice(-6).reverse().map(function (l) { return '<li class="' + esc(l.op) + '"><time>' + hm(l.at) + '</time><b>' + esc(l.op) + '</b>' + esc(short(l.text, 30)) + '</li>'; }).join('') + '</ol>' : '<p class="dim">每做一件事，这里追加一行。</p>');
      var conf = d.relations.filter(function (r) { return M.relationStatus(r) === 'confirmed'; }).length, sug = d.relations.filter(function (r) { return M.relationStatus(r) === 'suggested'; }).length, wiki = d.pages.reduce(function (n, p) { return n + (p.links || []).length; }, 0);
      P('graph', bars([{ name: '[[双链]]', v: wiki, tab: 'graph' }, { name: '已确认的关联', v: conf, tab: 'graph' }, { name: '等你确认', v: sug, cls: 'pink', tab: 'review' }], Math.max(wiki, conf, sug, 1)));
      var kinds = Object.keys(byType).map(function (k) { return { name: TYPE[k] || k, v: byType[k] }; }).sort(function (x, y) { return y.v - x.v; }).slice(0, 5);
      P('kinds', kinds.length ? bars(kinds, kinds[0].v) : '<p class="dim">还没有分类。</p>');
      var runs = d.runs.slice().sort(function (x, y) { return (y.startedAt || 0) - (x.startedAt || 0); }), pend = runs.reduce(function (n, r) { return n + (r.proposals || []).reduce(function (m, g) { return m + g.items.filter(function (it) { return it.status === 'pending'; }).length; }, 0); }, 0);
      P('agent', '<ul class="br-kv"><li><span>引擎</span><b>' + (host.engine() === 'cloud' ? 'Minest AI' : '本机算法') + '</b></li><li><span>写入</span><b>' + (auto.checked ? '有出处的自动' : '全部先审核') + '</b></li><li data-tab="review"><span>待审核</span><b' + (pend ? ' class="pink"' : '') + '>' + pend + ' 条</b></li><li><span>上次整理</span><b>' + (runs[0] ? hm(runs[0].startedAt) : '—') + '</b></li></ul>', s.busy);
      var L = s.lint;
      P('health', L ? (L.items.length ? bars(Object.keys(L.counts).map(function (k) { return { name: LINT[k], v: L.counts[k], cls: k === 'contradiction' ? 'pink' : '' }; }), Math.max.apply(null, Object.keys(L.counts).map(function (k) { return L.counts[k]; }))) : '<p class="ok">没有发现问题</p>') + '<p class="dim">健康 ' + L.score + ' / 100</p>' : '<p class="dim">输入 lint 体检。</p>', s.op === 'lint');
    }
    function setStatus(text, cls) { s.status = text; statusEl.textContent = text; statusEl.className = 'br-status' + (cls ? ' ' + cls : ''); }
    function setOp(op) { s.op = op; Array.prototype.forEach.call(root.querySelectorAll('.br-ops [data-op]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-op') === op)); }); if (s.data) paintPanels(); }
    function show(html, side) { s.call = html; call.innerHTML = html; call.className = 'br-call ' + (side || 'left'); call.hidden = false; requestAnimationFrame(function () { call.classList.add('in'); }); }
    function hide() { call.classList.remove('in'); call.hidden = true; s.call = null; }
    function type(text) { input.value = ''; input.placeholder = ''; if (reduce) { input.value = text; return; } var i = 0; (function step() { if (s.dead || i > text.length) return; input.value = text.slice(0, i++); setTimeout(step, 14); })(); }
    function busy(on) { s.busy = on; scene.classList.toggle('busy', on); root.querySelector('.br-gem').classList.toggle('busy', on); if (reduce) paint(0); }

    // ---------------------------------------------------------------- the three operations
    function ingest(inputs, label) {
      if (s.busy || !inputs.length) return;
      stepShow('ingest'); setOp('ingest'); busy(true); setStatus('READING', 'run'); type('ingest ' + label);
      show('<small>01/03 · 摄入</small><h3>' + esc(short(label, 26)) + '</h3><p class="step">正在读…</p>');
      return host.ingest(inputs, function (text) { var p = call.querySelector('.step'); if (p) p.textContent = text; }).then(function (rep) {
        busy(false); s.lint = null;
        setStatus(rep.failed ? 'FAILED' : rep.wrote ? 'INDEXED' : rep.pending ? 'TO REVIEW' : 'NOTHING NEW', rep.failed ? 'warn' : 'done');
        show('<small>01/03 · 摄入</small><h3>' + esc(short(label, 22)) + '<em>' + (rep.claims + rep.pending) + '<u>条说法</u></em></h3>' +
          '<p>' + (rep.failed ? esc(rep.error) : rep.dup && !rep.sources ? '这份资料以前读过，没有新的内容。' : '写入 ' + rep.pages + ' 页、' + rep.claims + ' 条说法' + (rep.links ? '，找到 ' + rep.links + ' 条可能的关联' : '') + (rep.pending ? '；另有 ' + rep.pending + ' 条等你审核' : '') + '。') + '</p>' +
          '<div class="br-acts">' + (rep.pending ? '<button type="button" data-go="review">去审核</button>' : '') + (rep.links ? '<button type="button" data-go="review">看关联</button>' : '') + '<button type="button" data-x>好</button></div>');
        input.value = ''; input.placeholder = '再丢一份，或者点上面的任一步';
        return load();
      }, function (e) { busy(false); setStatus('FAILED', 'warn'); show('<small>摄入</small><h3>没有读成</h3><p>' + esc(e && e.message || e) + '</p><div class="br-acts"><button type="button" data-x>好</button></div>'); });
    }
    function query(q) {
      if (s.busy) return;
      setOp('query'); busy(true); setStatus('RUNNING', 'run');
      show('<small>2/3 · 提问</small><h3>' + esc(short(q, 30)) + '</h3><p class="step">在 wiki 里找…</p>', 'right');
      host.ask(q).then(function (a) {
        busy(false);
        var hits = {}; (a.points || []).forEach(function (p) { (p.pageIds || []).forEach(function (id) { hits[id] = (hits[id] || 0) + 1; }); });
        s.answer = { question: q, hits: Object.keys(hits).map(function (id) { return { id: id, name: (a.titles || {})[id] || id, v: hits[id] }; }).sort(function (x, y) { return y.v - x.v; }).slice(0, 5) };
        setStatus(a.status === 'answered' ? 'ANSWERED' : 'NOT IN WIKI', a.status === 'answered' ? 'done' : 'warn');
        show('<small>2/3 · 提问</small><h3>' + esc(short(q, 30)) + '</h3>' + (a.status === 'answered' ? (a.summary ? '<p>' + esc(a.summary) + '</p>' : '') +
          '<ul class="pts">' + (a.points || []).slice(0, 4).map(function (p) { return '<li class="' + (p.grounded ? 'g' : 'u') + '">' + esc(short(p.text, 90)) + (p.pageIds || []).slice(0, 2).map(function (id) { return '<button type="button" data-id="' + esc(id) + '">' + esc(short((a.titles || {})[id] || id, 10)) + '</button>'; }).join('') + '</li>'; }).join('') + '</ul>'
          : '<p>wiki 里没有能回答这个问题的内容。丢一份相关的资料进来，再问。</p>') +
          '<div class="br-acts">' + (a.status === 'answered' ? '<button type="button" data-save>存成一页</button>' : '') + '<button type="button" data-x>好</button></div>', 'right');
        s.lastAnswer = a; s.cards.forEach(function (c) { c.el.classList.toggle('lit', !!hits[c.id]); });
        input.value = ''; return load();
      }, function (e) { busy(false); setStatus('FAILED', 'warn'); show('<small>提问</small><h3>没有答上来</h3><p>' + esc(e && e.message || e) + '</p><div class="br-acts"><button type="button" data-x>好</button></div>', 'right'); });
    }
    function lint() {
      if (s.busy) return;
      stepShow('lint'); setOp('lint'); busy(true); setStatus('CHECKING', 'run'); type('lint --all');
      show('<small>03/03 · 体检</small><h3>逐页检查</h3><p class="step">矛盾、过期、孤立、缺页…</p>');
      var t0 = Date.now();
      return host.lint().then(function (rep) { return new Promise(function (ok) { setTimeout(function () { ok(rep); }, Math.max(0, (reduce ? 0 : 1100) - (Date.now() - t0))); }); }).then(function (rep) {
        busy(false); s.lint = rep;
        setStatus('HEALTH ' + rep.score, rep.score >= 80 ? 'done' : 'warn');
        show('<small>03/03 · 体检</small><h3>健康<em>' + rep.score + '<u>/ 100</u></em></h3>' + (rep.items.length ? '<ul class="lint">' + rep.items.slice(0, 5).map(function (it) {
          return '<li class="' + it.level + '"><b>' + LINT[it.kind] + '</b><button type="button"' + (it.ids[0] ? ' data-id="' + esc(it.ids[0]) + '"' : '') + '>' + esc(short(it.title, 22)) + '</button><span>' + esc(short(it.text, 46)) + '</span></li>'; }).join('') + '</ul>' + (rep.items.length > 5 ? '<p class="dim">还有 ' + (rep.items.length - 5) + ' 处</p>' : '')
          : '<p>检查了 ' + rep.checked.pages + ' 页，没有发现矛盾、过期或孤立的内容。</p>') + '<div class="br-acts"><button type="button" data-x>好</button></div>');
        var bad = {}; rep.items.forEach(function (it) { if (it.level !== 'low') it.ids.forEach(function (id) { bad[id] = 1; }); });
        s.cards.forEach(function (c) { c.el.classList.toggle('bad', !!bad[c.id]); });
        input.value = ''; input.placeholder = '粘贴一段资料读进去 · 输入 lint 体检'; return load();
      });
    }
    function submit(text) {
      text = String(text || '').trim(); if (!text) return;
      if (/^(lint|体检|check)\b/i.test(text)) return lint();
      // a line that ends like a question, or is short and has no line break, is a question; anything longer is a source
      var title = short(text.split('\n')[0].replace(/^#+\s*/, ''), 40);
      ingest([{ text: text, title: title }], title);
    }

    // ---------------------------------------------------------------- hands
    $('.br-term').addEventListener('submit', function (e) { e.preventDefault(); submit(input.value); });
    input.addEventListener('paste', function (e) { var t = (e.clipboardData || window.clipboardData).getData('text'); if (t && (t.length > 200 || t.indexOf('\n') >= 0)) { e.preventDefault(); submit(t); } });
    $('#br-file').addEventListener('change', function (e) { files(e.target.files); e.target.value = ''; });
    function files(list) {
      var fs = Array.prototype.slice.call(list || []).slice(0, 8); if (!fs.length) return;
      Promise.all(fs.map(function (f) { return f.text().then(function (t) { return { name: f.name, content: t }; }); })).then(function (inputs) { ingest(inputs, fs.length > 1 ? fs.length + ' 个文件' : fs[0].name); });
    }
    scene.addEventListener('dragover', function (e) { if (Array.prototype.indexOf.call((e.dataTransfer && e.dataTransfer.types) || [], 'Files') >= 0) { e.preventDefault(); scene.classList.add('over'); } });
    scene.addEventListener('dragleave', function (e) { if (!scene.contains(e.relatedTarget)) scene.classList.remove('over'); });
    scene.addEventListener('drop', function (e) { e.preventDefault(); scene.classList.remove('over'); files(e.dataTransfer && e.dataTransfer.files); });
    auto.addEventListener('change', function () { host.setAuto(auto.checked); if (s.data) paintPanels(); });
    root.addEventListener('click', function (e) {
      if (e.target.closest('.br-eng')) return;
      if (e.target.closest('[data-tour]')) return host.runEC();
      var sp = e.target.closest('[data-step]');
      if (sp) { var k = sp.getAttribute('data-step'); if (s.busy || s.touring) return; hide(); if (k === 'lint') return lint(); if (k === 'organize') return organize(); stepShow(k); if (k === 'ingest' && sp.closest('.br-ops')) $('#br-file').click(); return; }
      if (e.target.closest('[data-x]')) return hide();
      var sm = e.target.closest('[data-sample]'); if (sm) { var x = host.samples()[+sm.getAttribute('data-sample')]; return ingest(x.inputs, x.inputs[0].title); }
      if (e.target.closest('[data-save]')) return host.save(s.lastAnswer);
      var go = e.target.closest('[data-go], [data-tab]'); if (go) return host.go(go.getAttribute('data-go') || go.getAttribute('data-tab'));
      var src = e.target.closest('[data-src]'); if (src) return host.open(src.getAttribute('data-src'));
      var id = e.target.closest('[data-id]'); if (id) return host.open(id.getAttribute('data-id'));
      var p = e.target.closest('.br-p'); if (p) { var t = { vault: 'sources', index: 'pages', graph: 'graph', kinds: 'pages', agent: 'perms', log: 'home' }[p.getAttribute('data-p')]; if (t) return host.go(t); if (p.getAttribute('data-p') === 'health') return lint(); if (p.getAttribute('data-p') === 'query') return input.focus(); }
    });
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null; if (ro) ro.observe(scene);
    var tm = null, off = store.onChange(function (what) { if (!what || s.busy) return; clearTimeout(tm); tm = setTimeout(function () { if (!s.dead && !s.busy) { s.lint = null; load(); } }, 250); });
    measure(); load().then(function () { if (reduce) { place(0); paint(0); } else s.raf = requestAnimationFrame(frame); });
    return { tour: tour, destroy: function () { s.dead = true; if (engStage) engStage.destroy(); if (off) off(); if (ro) ro.disconnect(); if (s.raf) cancelAnimationFrame(s.raf); clearTimeout(tm); }, submit: submit };
  }
  window.MinestLKBrain = { create: create };
})();
