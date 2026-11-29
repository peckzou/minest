/* Minest Living Knowledge · the second brain on paper (window.MinestLKPaper) — the same three operations as the console
   (lk-brain.js), drawn as the figure of an article: raw/ on the left (sources, read-only), the rules and the agent in
   the middle with the reader below, wiki/ on the right (the pages, index and log). The arrows that are at work move;
   a page that was just written, cited or checked is marked on its tile. Everything shown is the real library, and the
   work is done by the same host functions (ingest / ask / lint in lk-app.js). */
(function () {
  'use strict';
  var M = window.MinestLKModel;
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var KIND = { note: '笔记', markdown: 'md', web: '网页', card: '卡片', chat: '对话', pdf: 'pdf' };
  var LINT = { contradiction: '互相矛盾', stale: '来源有新版', missing: '还没写的页', unsourced: '没有出处', duplicate: '重名', orphan: '孤立的页', pending: '等你决定' };
  var BOT = { idle: '待命', organize: '整理中', ingest: '读取中', query: '回答中', lint: '体检中' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function short(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function ymd(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function hm(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  var FILE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/></svg>';
  var FACE = '<svg viewBox="0 0 48 32" aria-hidden="true"><rect x="2" y="2" width="44" height="28" rx="9" fill="none" stroke="currentColor" stroke-width="3"/><rect class="eye" x="15" y="10" width="5" height="12" rx="2.5" fill="currentColor"/><rect class="eye" x="28" y="10" width="5" height="12" rx="2.5" fill="currentColor"/></svg>';

  function create(root, host) {
    var store = host.store(), s = { dead: false, op: 'idle', busy: false, data: null, log: [], lint: null, last: null, hits: {}, fresh: {}, bad: {}, tab: 'index', rule: 0 };
    root.innerHTML = '<article class="pp"><header class="pp-head"><span>第二大脑工程</span><span>LLM WIKI · MINEST · 个人知识库</span><span>卷 02</span></header>' +
      '<h1>会<mark>自己写</mark>的 Wiki</h1><p class="pp-sub">Karpathy 的 LLM Wiki 模式，放在 Minest 个人知识库里自己跑</p>' +
      '<p class="pp-chips"><span>' + FACE + '管家</span><span>你的知识库</span><span>LLM Wiki · A. Karpathy</span><span>raw/ + wiki/ + 规则</span></p>' +
      '<nav class="pp-steps" aria-label="三步">' + [['ingest', '摄入'], ['organize', '整理'], ['lint', '体检']].map(function (o, i) { return '<button type="button" data-step="' + o[0] + '" aria-pressed="' + (i === 0) + '"><i>' + ('0' + (i + 1)).slice(-2) + '</i>' + o[1] + '</button>'; }).join('') + '</nav>' +
      (host.runEC ? '<p class="pp-tour"><button type="button" data-tour>用 EC-6 大纲跑一遍三步</button></p>' : '') +
      '<figure class="pp-fig"><div class="pp-grid">' +
      '<section class="pp-box pp-raw" tabindex="0" aria-label="raw：把文件拖到这里"><h4>raw/<small>你拥有</small></h4><ul></ul><p class="pp-foot">只读 · 不可改</p><div class="pp-drop">松手，交给管家</div></section>' +
      '<div class="pp-gut l"><i class="ar r" data-a="read">读取</i><i class="ar l" data-a="add">添加</i></div>' +
      '<div class="pp-mid"><section class="pp-box pp-rules"><h4>规则<small>SCHEMA</small></h4><div class="pp-tabs"></div><p></p></section>' +
      '<i class="ar d" data-a="rule">遵循</i>' +
      '<section class="pp-bot"><div class="face">' + FACE + '</div><b>Minest 管家</b><span class="state">待命</span></section>' +
      '<i class="ar u" data-a="ask">提问</i>' +
      '<form class="pp-box pp-you"><b>你</b><input type="text" id="pp-in" autocomplete="off" aria-label="粘贴资料、提问，或者输入 lint" placeholder="粘贴资料读进去 · 输入 lint"><input type="file" id="pp-file" multiple hidden accept=".txt,.md,.markdown,.html,.htm,text/*"><small>策展 · 确认 · 阅读</small></form></div>' +
      '<div class="pp-gut r"><i class="ar r" data-a="write">写入</i><i class="ar l" data-a="answer">作答</i></div>' +
      '<section class="pp-box pp-wiki"><h4>wiki/<small>管家拥有</small></h4><div class="pp-wtabs"><button type="button" data-w="index">index.md<small>目录</small></button><button type="button" data-w="log">log.md<small>只追加</small></button></div><div class="pp-tiles"></div><p class="pp-foot">E 概念 · D 决定 · I 洞察</p></section>' +
      '</div><figcaption>图 1. 三层、三步。来源归你，wiki 归管家，规则由你们一起写。</figcaption></figure><section class="pp-eng" hidden></section>' +
      '<div class="pp-cols"><section class="pp-text"><div class="pp-out"></div></section>' +
      '<section class="pp-logbox"><h4>log.md<small>只追加</small></h4><pre></pre><p class="pp-cap">图 2. 每条一个前缀，整段历史都能 grep。</p></section></div>' +
      '<div class="pp-stats"></div><p class="pp-capc">图 3. 这套模式靠这几个数字运转。</p>' +
      '</article>';
    var $ = function (q) { return root.querySelector(q); }, input = $('#pp-in'), raw = $('.pp-raw'), out = $('.pp-out');
    var RULES = (function () { var d = M.defaultSchema(); return [['结构', d.naming], ['规则', d.updateRules.join(' ')], ['引用', d.citation], ['冲突', d.conflicts]]; })();


    // the eight engines under the picture: the stage itself (lk-stage.js), in this look's colours
    var engEl = root.querySelector('.pp-eng'), engStage = null;
    if (host.stage) { engEl.innerHTML = '<div class="st"></div><p class="pp-capc">图 1′. 八个引擎之一，直接在图上操作。<button type="button" data-step="back">回到图 1</button></p>'; engStage = host.stage(engEl.querySelector('.st')); }

    // ten steps: 摄入, the eight engines, 体检. An engine step shows the stage (lk-stage.js) in place of the picture.
    var STEPS = [['ingest', '摄入'], ['organize', '整理'], ['lint', '体检']], ENG = { links: 1, time: 1, synth: 1, clusters: 1, outline: 1, coverage: 1, conflicts: 1, dups: 1 };
    function stepShow(k) {
      s.step = k;
      Array.prototype.forEach.call(root.querySelectorAll('[data-step]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-step') === k)); });
      if (k === 'back') k = 'organize';
      var eng = !!ENG[k]; root.querySelector('.pp-fig').hidden = eng; engEl.hidden = !eng;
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
    /* 02 整理: all eight engines in a row; each is a tile that fills in as it finishes */
    function tiles(res, at) { return '<div class="pp-engs">' + SATS.map(function (x) { var r = res[x[0]]; return '<button type="button" class="' + (r ? 'done' : at === x[0] ? 'run' : '') + '" data-step="' + x[0] + '"><i>' + satIcon(x[0]) + '</i><b>' + (r ? r.n : '·') + '</b><span>' + x[1] + '</span></button>'; }).join('') + '</div>'; }
    function organize() {
      if (s.busy) return;
      stepShow('organize'); start('organize'); var res = {};
      say('<h3>02 整理</h3>' + tiles(res, '') + '<p class="run">八个引擎依次运行…</p>');
      return host.organize(function (k, state, n, text) { if (state === 'done') res[k] = { n: n }; var g = out.querySelector('.pp-engs'); if (g) g.outerHTML = tiles(res, state === 'run' ? k : ''); var q = out.querySelector('.run'); if (q && text) q.textContent = text; }).then(function () {
        done('organize'); s.lint = null;
        say('<h3>02 整理 <em>整理好了</em></h3>' + tiles(res, '') + '<p>点任意一格，看那个引擎做出来的东西。</p><p class="acts"><button type="button" data-go="review">看等你确认的</button><button type="button" data-intro>好</button></p>');
        return load();
      }, function (e) { done('organize'); say('<h3>02 整理 <em>没有整理成</em></h3><p>' + esc(e && e.message || e) + '</p>'); });
    }
    function load() {
      return Promise.all([store.list('page'), store.list('source'), store.list('relation'), store.list('decision'), store.list('insight'), store.list('run'), host.log()]).then(function (r) {
        if (s.dead) return;
        s.data = { pages: r[0], sources: r[1], relations: r[2], decisions: r[3], insights: r[4], runs: r[5] }; s.log = r[6] || [];
        if (!s.lint && window.MinestLKLint) s.lint = window.MinestLKLint.lint(s.data);
        paint();
      });
    }
    function paint() {
      var d = s.data; if (!d) return;
      // raw/
      var src = d.sources.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      raw.querySelector('ul').innerHTML = src.length ? src.slice(0, 7).map(function (x, i) { return '<li' + (i === 0 && s.fresh.src === x.id ? ' class="on"' : '') + ' data-src="' + esc(x.id) + '">' + FILE + '<span>' + esc(short(x.title || x.id, 18)) + '</span><em>' + (KIND[x.kind] || x.kind) + '</em></li>'; }).join('') + (src.length > 7 ? '<li class="more">… 还有 ' + (src.length - 7) + ' 份</li>' : '')
        : '<li class="none">还是空的。把文件拖进来，或者把文字粘到“你”那一格。</li>' + (host.samples ? host.samples().map(function (x, i) { return '<li class="try"><button type="button" data-sample="' + i + '">试一份：' + esc(x.label) + '</button></li>'; }).join('') : '');
      // rules
      $('.pp-tabs').innerHTML = RULES.map(function (x, i) { return '<button type="button" data-rule="' + i + '" aria-pressed="' + (i === s.rule) + '">' + x[0] + '</button>'; }).join('');
      $('.pp-rules p').textContent = RULES[s.rule][1];
      // wiki/
      Array.prototype.forEach.call(root.querySelectorAll('.pp-wtabs button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-w') === s.tab)); });
      var nodes = d.pages.map(function (p) { return { id: p.id, t: p.title, k: 'E', up: p.updatedAt }; }).concat(d.decisions.map(function (x) { return { id: x.id, t: x.title, k: 'D', up: x.updatedAt }; }), d.insights.filter(function (n) { return n.status !== 'Rejected'; }).map(function (n) { return { id: n.id, t: n.title, k: 'I', up: n.updatedAt }; }));
      nodes.sort(function (a, b) { return (b.up || 0) - (a.up || 0); });
      $('.pp-tiles').innerHTML = s.tab === 'log' ? '<ol class="pp-mini">' + (s.log.slice(-8).reverse().map(function (l) { return '<li><b>' + esc(l.op) + '</b>' + esc(short(l.text, 24)) + '</li>'; }).join('') || '<li>还没有记录</li>') + '</ol>'
        : nodes.length ? nodes.slice(0, 12).map(function (n) {
          var cls = s.hits[n.id] ? ' hit' : s.fresh[n.id] ? ' new' : s.bad[n.id] ? ' bad' : s.op === 'lint-done' ? ' ok' : '';
          return '<button type="button" class="tile' + cls + '" data-id="' + esc(n.id) + '" title="' + esc(n.t) + '"><i>' + n.k + '</i>' + FILE + '<span>' + esc(short(n.t, 7)) + '</span></button>'; }).join('') + (nodes.length > 12 ? '<span class="tile more">+' + (nodes.length - 12) + '</span>' : '')
          : '<p class="none">wiki/ 还没有页。丢进第一份资料，管家会写出来。</p>';
      // log.md
      $('.pp-logbox pre').innerHTML = '<span class="cmd">$ grep "^## \\[" log.md | tail -' + Math.min(6, Math.max(1, s.log.length)) + '</span>\n' + (s.log.length ? s.log.slice(-6).map(function (l, i, a) { return '<span class="ln' + (i === a.length - 1 ? ' last' : '') + '">## [' + ymd(l.at) + ' ' + hm(l.at) + '] <b class="' + esc(l.op) + '">' + esc(l.op) + '</b> | ' + esc(short(l.text, 34)) + '</span>'; }).join('\n') : '<span class="ln dim"># 每做一件事，这里追加一行</span>') + '<span class="caret">▍</span>';
      // the numbers
      var runs = d.runs.slice().sort(function (a, b) { return (b.startedAt || 0) - (a.startedAt || 0); }), touched = runs[0] ? (runs[0].proposals || []).length : 0;
      var hand = d.relations.filter(function (r) { return r.origin === 'user'; }).length, auto = d.relations.filter(function (r) { return r.origin !== 'user' && M.relationStatus(r) !== 'rejected'; }).length;
      var lastLint = s.log.filter(function (l) { return l.op === 'lint'; }).slice(-1)[0];
      var dots = function (n, of) { var o = ''; for (var i = 0; i < of; i++) o += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return '<span class="dots">' + o + '</span>'; };
      $('.pp-stats').innerHTML =
        '<div><h5>(a) 上一份来源碰到的页</h5><b>' + touched + '<small>个 wiki 页面</small></b>' + dots(Math.min(touched, 16), 16) + '<p>摘要、实体、交叉引用、日志</p></div>' +
        '<div><h5>(b) index.md 现在管着</h5><b>' + d.sources.length + '<small>份来源 / ' + nodes.length + ' 页</small></b><span class="bar"><i style="transform:scaleX(' + Math.min(1, d.sources.length / 100) + ')"></i></span><p>约 100 份来源以内不用向量检索</p></div>' +
        '<div><h5>(c) 体检</h5><b>' + (s.lint ? s.lint.score : '–') + '<small>/ 100</small></b><span class="week">' + ['矛盾', '过期', '孤页', '缺页'].map(function (x, i) { var k = ['contradiction', 'stale', 'orphan', 'missing'][i], n = s.lint ? s.lint.counts[k] || 0 : 0; return '<i' + (n ? ' class="on"' : '') + '>' + x + (n ? ' ' + n : '') + '</i>'; }).join('') + '</span><p>' + (lastLint ? '上次 ' + ymd(lastLint.at) + ' ' + hm(lastLint.at) : '还没有体检过，点 03') + '</p></div>' +
        '<div><h5>(d) 你手打的链接</h5><b>' + hand + '<small>条</small></b><span class="spark"><i>管家找到 ' + auto + ' 条</i></span><p>链接由管家提出，你只确认</p></div>';

    }
    // which arrows are at work, and what the agent says it is doing
    function flow(op) {
      var on = { organize: ['rule', 'write', 'answer'], ingest: ['add', 'read', 'rule', 'write'], query: ['ask', 'answer', 'rule'], lint: ['rule', 'write', 'answer'] }[op] || [];
      Array.prototype.forEach.call(root.querySelectorAll('.ar'), function (a) { a.classList.toggle('on', on.indexOf(a.getAttribute('data-a')) >= 0); });
      $('.pp-bot .state').textContent = BOT[op] || BOT.idle; $('.pp-bot').classList.toggle('busy', !!BOT[op] && op !== 'idle');
      $('.pp-raw').classList.toggle('act', op === 'ingest'); $('.pp-wiki').classList.toggle('act', op === 'ingest' || op === 'lint'); $('.pp-you').classList.toggle('act', op === 'query');
    }
    function say(html) { out.innerHTML = html; if (!reduce && out.animate) out.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }); }
    function intro() { say('<h3>三步</h3><p><b>01 摄入。</b>丢进一份来源，管家读完，写成知识页，追加日志。</p><p><b>02 整理。</b>点一下，八个引擎依次运行：连上有原话为证的关联，合成一条洞察，分组，排提纲，对照大纲，找矛盾和重复。</p>' + tiles({}, '') + '<p><b>03 体检。</b>找过期说法、孤页和缺失链接。</p>'); }
    // the arrows are seen at work for a moment even when the work itself takes no time (the device's own engine)
    function held(p, ms) { var t0 = Date.now(); return p.then(function (v) { return new Promise(function (ok) { setTimeout(function () { ok(v); }, Math.max(0, (reduce ? 0 : ms) - (Date.now() - t0))); }); }); }
    function start(op) { s.busy = true; s.op = op; s.hits = {}; s.bad = {}; s.fresh = {}; flow(op); paint(); }
    function done(op) { s.busy = false; s.op = op + '-done'; flow('idle'); }

    function ingest(inputs, label) {
      if (s.busy || !inputs.length) return;
      stepShow('ingest'); s.fresh = {}; start('ingest'); say('<h3>01 摄入</h3><p class="run">正在读 “' + esc(short(label, 24)) + '”…</p>');
      var before = {}; (s.data ? s.data.pages : []).forEach(function (p) { before[p.id] = p.rev; });
      return held(host.ingest(inputs, function (t) { var p = out.querySelector('.run'); if (p) p.textContent = t; }), 1300).then(function (rep) {
        done('ingest'); s.lint = null;
        return load().then(function () {
          s.data.pages.forEach(function (p) { if (before[p.id] !== p.rev) s.fresh[p.id] = 1; });
          var top = s.data.sources.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })[0]; if (top && rep.sources) s.fresh.src = top.id;
          paint();
          say('<h3>01 摄入 <em>' + (rep.failed ? '没有读成' : rep.dup && !rep.sources ? '读过了' : '写好了') + '</em></h3><p>' + (rep.failed ? esc(rep.error) : rep.dup && !rep.sources ? '这份资料以前读过，wiki 里没有要改的。' :
            '“' + esc(short(label, 20)) + '”读完了：写入 <b>' + rep.pages + '</b> 页、<b>' + rep.claims + '</b> 条说法' + (rep.links ? '，找到 <b>' + rep.links + '</b> 条可能的关联' : '') + (rep.pending ? '；另有 ' + rep.pending + ' 条没有原文出处，等你审核' : '') + '。右边标蓝的就是这次动过的页。') + '</p>' +
            '<p class="acts">' + (rep.pending || rep.links ? '<button type="button" data-go="review">去审核</button>' : '') + '<button type="button" data-intro>好</button></p>');
        });
      }, function (e) { done('ingest'); say('<h3>01 摄入 <em>没有读成</em></h3><p>' + esc(e && e.message || e) + '</p>'); });
    }
    function query(q) {
      if (s.busy) return;
      start('query'); say('<h3>02 提问</h3><p class="run">先读 index.md，再打开相关的页…</p>');
      held(host.ask(q), 1000).then(function (a) {
        done('query'); s.last = a;
        (a.points || []).forEach(function (p) { (p.pageIds || []).forEach(function (id) { s.hits[id] = 1; }); });
        say('<h3>02 提问 <em>' + (a.status === 'answered' ? '带引用作答' : 'wiki 里没有') + '</em></h3><p class="q">“' + esc(short(q, 60)) + '”</p>' + (a.status === 'answered' ? (a.summary ? '<p>' + esc(a.summary) + '</p>' : '') +
          '<ol class="pts">' + (a.points || []).slice(0, 4).map(function (p) { return '<li' + (p.grounded ? '' : ' class="u"') + '>' + esc(short(p.text, 100)) + (p.pageIds || []).slice(0, 2).map(function (id) { return ' <button type="button" data-id="' + esc(id) + '">[[' + esc(short((a.titles || {})[id] || id, 10)) + ']]</button>'; }).join('') + '</li>'; }).join('') + '</ol>'
          : '<p>wiki 里没有能回答这个问题的内容。丢一份相关的资料进来，再问。</p>') + '<p class="acts">' + (a.status === 'answered' ? '<button type="button" data-save>存回成一页</button>' : '') + '<button type="button" data-intro>好</button></p>');
        return load();
      }, function (e) { done('query'); say('<h3>02 提问 <em>没有答上来</em></h3><p>' + esc(e && e.message || e) + '</p>'); });
    }
    function lint() {
      if (s.busy) return;
      stepShow('lint'); start('lint'); say('<h3>03 体检</h3><p class="run">逐页检查：矛盾、过期、孤页、缺页…</p>');
      var t0 = Date.now();
      return host.lint().then(function (rep) { return new Promise(function (ok) { setTimeout(function () { ok(rep); }, Math.max(0, (reduce ? 0 : 1200) - (Date.now() - t0))); }); }).then(function (rep) {
        done('lint'); s.lint = rep;
        rep.items.forEach(function (it) { if (it.level !== 'low') it.ids.forEach(function (id) { s.bad[id] = 1; }); });
        say('<h3>03 体检 <em>健康 ' + rep.score + ' / 100</em></h3>' + (rep.items.length ? '<ul class="lint">' + rep.items.slice(0, 5).map(function (it) { return '<li class="' + it.level + '"><b>' + LINT[it.kind] + '</b> ' + (it.ids[0] ? '<button type="button" data-id="' + esc(it.ids[0]) + '">' + esc(short(it.title, 20)) + '</button>' : esc(short(it.title, 20))) + '<span>' + esc(short(it.text, 50)) + '</span></li>'; }).join('') + '</ul>' + (rep.items.length > 5 ? '<p class="dim">还有 ' + (rep.items.length - 5) + ' 处。</p>' : '')
          : '<p>检查了 ' + rep.checked.pages + ' 页，没有发现矛盾、过期或孤立的内容。右边每一页都打了勾。</p>') + '<p class="acts"><button type="button" data-intro>好</button></p>');
        return load();
      });
    }
    function submit(text) {
      text = String(text || '').trim(); if (!text) return;
      input.value = '';
      if (/^(lint|体检|check)\b/i.test(text)) return lint();
      var title = short(text.split('\n')[0].replace(/^#+\s*/, ''), 40);
      ingest([{ text: text, title: title }], title);
    }
    function files(list) {
      var fs = Array.prototype.slice.call(list || []).slice(0, 8); if (!fs.length) return;
      Promise.all(fs.map(function (f) { return f.text().then(function (t) { return { name: f.name, content: t }; }); })).then(function (inputs) { ingest(inputs, fs.length > 1 ? fs.length + ' 个文件' : fs[0].name); });
    }
    $('.pp-you').addEventListener('submit', function (e) { e.preventDefault(); submit(input.value); });
    input.addEventListener('paste', function (e) { var t = (e.clipboardData || window.clipboardData).getData('text'); if (t && (t.length > 200 || t.indexOf('\n') >= 0)) { e.preventDefault(); submit(t); } });
    $('#pp-file').addEventListener('change', function (e) { files(e.target.files); e.target.value = ''; });
    raw.addEventListener('dragover', function (e) { if (Array.prototype.indexOf.call((e.dataTransfer && e.dataTransfer.types) || [], 'Files') >= 0) { e.preventDefault(); raw.classList.add('over'); } });
    raw.addEventListener('dragleave', function (e) { if (!raw.contains(e.relatedTarget)) raw.classList.remove('over'); });
    raw.addEventListener('drop', function (e) { e.preventDefault(); raw.classList.remove('over'); files(e.dataTransfer && e.dataTransfer.files); });
    root.addEventListener('click', function (e) {
      var t = e.target, b;
      if (t.closest('.pp-eng') && !t.closest('[data-step]')) return;
      if (t.closest('[data-tour]')) return host.runEC();
      if ((b = t.closest('[data-step]'))) { var k = b.getAttribute('data-step'); if (s.busy || s.touring) return; if (k === 'lint') return lint(); if (k === 'organize') return organize(); stepShow(k); if (k === 'ingest') $('#pp-file').click(); return; }
      if ((b = t.closest('[data-sample]'))) { var x = host.samples()[+b.getAttribute('data-sample')]; return ingest(x.inputs, x.inputs[0].title); }
      if ((b = t.closest('[data-rule]'))) { s.rule = +b.getAttribute('data-rule'); return paint(); }
      if ((b = t.closest('[data-w]'))) { s.tab = b.getAttribute('data-w'); return paint(); }
      if (t.closest('[data-intro]')) { s.op = 'idle'; s.hits = {}; s.fresh = {}; s.bad = {}; paint(); return intro(); }
      if (t.closest('[data-save]')) return host.save(s.last);
      if ((b = t.closest('[data-go]'))) return host.go(b.getAttribute('data-go'));
      if ((b = t.closest('[data-src]'))) return host.open(b.getAttribute('data-src'));
      if ((b = t.closest('[data-id]'))) return host.open(b.getAttribute('data-id'));
    });
    var tm = null, off = store.onChange(function (what) { if (!what || s.busy) return; clearTimeout(tm); tm = setTimeout(function () { if (!s.dead && !s.busy) { s.lint = null; load(); } }, 250); });
    intro(); flow('idle'); load();
    return { tour: tour, destroy: function () { s.dead = true; if (engStage) engStage.destroy(); if (off) off(); clearTimeout(tm); }, submit: submit };
  }
  window.MinestLKPaper = { create: create };
})();
