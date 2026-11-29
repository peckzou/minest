/* Minest Living Knowledge · the stage (window.MinestLKStage) — the home page as a picture you work on.
   The knowledge is drawn as dots and lines, and the three things it can do are done on the picture itself:
     关联  a suggested link is a dashed line that moves; press it and the two things it joins come forward with the reason
           between them; ✓ draws the line solid, ✕ lets it go. "找关联" looks for new ones (MinestLKLink.suggest).
     时间  a slider under the picture: things appear when they were written, and change colour when they were confirmed,
           replaced or rejected — read from the recorded history only (store.history()).
     综合  press the dots to pick them; "综合" draws them together into a new dot, the insight, and shows its card: each
           point with a solid mark (it rests on claims) or a hollow one (a hypothesis) (MinestLKSynth.synthesize).
   It writes nothing by itself: every decision goes through the same functions as the lists do (lk-link.js, lk-synth.js).
   Motion: lines are drawn and dots settle when something changes; the only thing that moves unasked is a suggested
   line, because it is waiting for an answer. With "reduce motion" on, positions are set at once and nothing travels. */
(function () {
  'use strict';
  var M = window.MinestLKModel, K = window.MinestLKLink, Y = window.MinestLKSynth;
  var NS = 'http://www.w3.org/2000/svg', MAX_NODES = 70;
  var REL = { related: ['相关', '#8b93a7'], part_of: ['属于', '#38a8e8'], supports: ['支持', '#2fb574'], contradicts: ['矛盾', '#e5566b'], derived_from: ['来源于', '#a970f0'],
    applied_to: ['应用于', '#e0a020'], evolved_from: ['演变自', '#e868b0'], person_event: ['人物—事件', '#f08c2e'], project_decision: ['项目—决策', '#f5a524'], topic_point: ['主题—要点', '#14b8a6'] };
  var TYPE_COLOR = { concept: 'var(--c1)', person: 'var(--c4)', event: 'var(--c4)', project: 'var(--c2)', topic: 'var(--c5)', howto: 'var(--c3)', note: '#9aa0b8' };
  var STATE = { Proposed: '提议中', Confirmed: '已确认', Superseded: '已被取代', Rejected: '已否决', Disputed: '有争议', Draft: '草稿', Reviewed: '已审阅' };
  var KIND = { page: '知识页', decision: '决策', insight: '洞察' };
  var SYNTH = [['synthesize', '综合'], ['themes', '共同主题'], ['compare', '比较'], ['connections', '找联系'], ['insight', '洞察']];
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function svg(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); return e; }
  function short(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function day(t) { var d = new Date(t); return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function icon(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var IC = { links: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="12" r="3"/><path d="M9 12h1.5M13.5 12H15"/>', time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    synth: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="12" r="3"/><path d="M7 7l9 4M7 17l9-4"/>', yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>', plus: '<path d="M12 5v14M5 12h14"/>', scan: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    open: '<path d="M14 5h5v5M19 5l-8 8"/><path d="M19 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4"/>', graph: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M8.2 7.1l7.4.6M7 8.3l2.2 7.4M16.6 10l-5 6.3"/>' };

  /* host: { store(), toast(text), open(id), go(tab), opts() → { local, transport }, mode, autoplay, onMode(mode) } */
  function create(root, host) {
    var store = host.store();
    var s = { mode: host.mode || 'links', nodes: [], edges: [], byId: {}, w: 800, h: 480, alpha: 0, raf: 0, focus: null, picks: [], synth: 'synthesize', busy: false,
      steps: [], step: -1, playing: null, hist: {}, sel: null, card: null, dead: false, first: true, more: 0 };
    root.innerHTML = '<div class="st-scene"><svg class="st-svg" role="img" aria-label="知识的图"><g class="st-edges"></g><g class="st-beams"></g><g class="st-nodes"></g></svg>' +
      '<div class="st-scan" hidden><i></i><i></i><i></i></div><div class="st-empty" hidden></div><div class="st-pop" hidden></div><div class="st-card" hidden></div><div class="st-cap" aria-live="polite"></div></div>' +
      '<div class="st-dock"><div class="st-modes" role="group" aria-label="看什么">' +
      [['links', '关联'], ['time', '时间'], ['synth', '综合']].map(function (m) { return '<button type="button" data-mode="' + m[0] + '" aria-pressed="false">' + icon(IC[m[0]]) + '<span>' + m[1] + '</span></button>'; }).join('') +
      '</div><div class="st-tools"></div></div>';
    var scene = root.querySelector('.st-scene'), el = root.querySelector('.st-svg'), gE = root.querySelector('.st-edges'), gN = root.querySelector('.st-nodes'), gB = root.querySelector('.st-beams');
    var tools = root.querySelector('.st-tools'), card = root.querySelector('.st-card'), pop = root.querySelector('.st-pop'), cap = root.querySelector('.st-cap'), empty = root.querySelector('.st-empty'), scan = root.querySelector('.st-scan');

    // ---------------------------------------------------------------- the picture's data
    function load() {
      return Promise.all([store.list('page'), store.list('decision'), store.list('insight'), store.list('relation'), store.history()]).then(function (r) {
        if (s.dead) return;
        var old = s.byId, nodes = [], byId = {};
        var add = function (n) { var o = old[n.id]; if (o) { n.x = o.x; n.y = o.y; n.vx = 0; n.vy = 0; n.el = o.el; n.shown = true; } nodes.push(n); byId[n.id] = n; };
        var all = r[0].map(function (p) { return { id: p.id, kind: 'page', title: p.title, color: TYPE_COLOR[p.type] || TYPE_COLOR.note, state: p.state || '', at: p.createdAt, up: p.updatedAt, doc: p }; })
          .concat(r[1].map(function (d) { return { id: d.id, kind: 'decision', title: d.title, color: '#f5a524', state: d.state, at: d.createdAt, up: d.updatedAt, doc: d }; }))
          .concat(r[2].filter(function (n) { return n.status !== 'Rejected'; }).map(function (n) { return { id: n.id, kind: 'insight', title: n.title, color: '#f2c230', state: n.status, at: n.createdAt, up: n.updatedAt, doc: n }; }));
        all.sort(function (a, b) { return (b.up || 0) - (a.up || 0); });
        s.more = Math.max(0, all.length - MAX_NODES);
        all.slice(0, MAX_NODES).forEach(add);
        var edges = [], seen = {};
        var edge = function (e) { if (!byId[e.a] || !byId[e.b] || e.a === e.b) return; var k = e.a < e.b ? e.a + '|' + e.b : e.b + '|' + e.a; if (seen[k] && !e.rel) return; seen[k] = 1; edges.push(e); };
        r[3].forEach(function (x) { var st = M.relationStatus(x); if (st !== 'rejected') edge({ id: x.id, a: x.from, b: x.to, rel: x, status: st, type: x.type, at: x.createdAt }); });
        r[2].forEach(function (n) { (n.supportingNodeIds || []).forEach(function (id) { edge({ id: 'i:' + n.id + '>' + id, a: n.id, b: id, cls: 'ins', at: n.createdAt }); }); });
        r[0].forEach(function (p) { (p.links || []).forEach(function (id) { edge({ id: 'w:' + p.id + '>' + id, a: p.id, b: id, cls: 'wiki' }); }); });
        r[1].forEach(function (d) { M.parseLinks([d.requirement, d.decision].concat(d.reasons || []).join('\n')).forEach(function (l) { edge({ id: 'w:' + d.id + '>' + l.id, a: d.id, b: l.id, cls: 'wiki' }); }); });
        var deg = {}; edges.forEach(function (e) { deg[e.a] = (deg[e.a] || 0) + 1; deg[e.b] = (deg[e.b] || 0) + 1; });
        nodes.forEach(function (n) { n.r = 9 + Math.min(8, (deg[n.id] || 0) * 1.4) + (n.kind === 'insight' ? 2 : 0); });
        s.nodes = nodes; s.edges = edges; s.byId = byId; s.hist = r[4] || {};
        s.picks = s.picks.filter(function (id) { return byId[id]; });
        if (s.focus && !edges.some(function (e) { return e.id === s.focus && e.status === 'suggested'; })) s.focus = null;
        buildSteps(); place(); draw(); paintTools(); paintState();
        if (s.first) { s.first = false; if (host.autoplay && s.mode === 'time' && s.steps.length > 1) setTimeout(function () { if (!s.dead) play(true); }, 500); }
      });
    }
    // new dots start beside something they are tied to (or near the middle), so they grow out of the picture
    function place() {
      var cx = s.w / 2, cy = s.h / 2, fresh = false;
      s.nodes.forEach(function (n, i) {
        if (n.x != null) return;
        fresh = true;
        var near = null;
        s.edges.forEach(function (e) { var o = e.a === n.id ? s.byId[e.b] : e.b === n.id ? s.byId[e.a] : null; if (o && o.x != null && !near) near = o; });
        var ang = i * 2.399963, rad = near ? 30 : Math.min(s.w, s.h) * (0.12 + 0.3 * Math.sqrt((i + 1) / (s.nodes.length + 1)));
        n.x = (near ? near.x : cx) + Math.cos(ang) * rad; n.y = (near ? near.y : cy) + Math.sin(ang) * rad * 0.8; n.vx = 0; n.vy = 0;
      });
      if (n0() && pendingBirth) { var b = s.byId[pendingBirth.id]; if (b && !b.shown) { b.x = pendingBirth.x; b.y = pendingBirth.y; } pendingBirth = null; }
      if (fresh) heat(reduce ? 0 : 0.9);
      if (reduce && fresh) { for (var k = 0; k < 320; k++) tick(0.5); }
    }
    function n0() { return s.nodes.length > 0; }
    var pendingBirth = null;

    // ---------------------------------------------------------------- a small force layout (at most MAX_NODES dots)
    function tick(a) {
      var ns = s.nodes, cx = s.w / 2, cy = s.h / 2, i, j, n, o, dx, dy, d2, f;
      var k = Math.sqrt((s.w * s.h) / Math.max(4, ns.length)) * 0.62;
      for (i = 0; i < ns.length; i++) {
        n = ns[i];
        for (j = i + 1; j < ns.length; j++) {
          o = ns[j]; dx = n.x - o.x; dy = n.y - o.y; d2 = dx * dx + dy * dy || 0.01;
          if (d2 > k * k * 9) continue;
          f = (k * k) / d2 * 0.5 * a; var d = Math.sqrt(d2); dx /= d; dy /= d;
          n.vx += dx * f; n.vy += dy * f; o.vx -= dx * f; o.vy -= dy * f;
        }
        n.vx += (cx - n.x) * 0.012 * a; n.vy += (cy - n.y) * 0.02 * a;
      }
      s.edges.forEach(function (e) {
        var p = s.byId[e.a], q = s.byId[e.b], ex = q.x - p.x, ey = q.y - p.y, dist = Math.sqrt(ex * ex + ey * ey) || 0.01, want = k * (e.status === 'suggested' ? 1.05 : 0.8);
        var g = (dist - want) / dist * 0.09 * a; ex *= g; ey *= g;
        p.vx += ex; p.vy += ey; q.vx -= ex; q.vy -= ey;
      });
      var pad = 34;
      ns.forEach(function (m) {
        if (m.held) { m.vx = m.vy = 0; return; }
        m.vx *= 0.82; m.vy *= 0.82;
        m.x = Math.max(pad, Math.min(s.w - pad, m.x + m.vx)); m.y = Math.max(pad, Math.min(s.h - pad - 14, m.y + m.vy));
      });
    }
    function heat(a) { s.alpha = Math.max(s.alpha, a); if (!s.raf && s.alpha > 0) s.raf = requestAnimationFrame(frame); }
    function frame() {
      s.raf = 0; if (s.dead) return;
      tick(Math.max(0.08, s.alpha)); s.alpha *= 0.965; position();
      if (s.alpha > 0.02 || s.nodes.some(function (n) { return n.held; })) s.raf = requestAnimationFrame(frame); else s.alpha = 0;
    }

    // ---------------------------------------------------------------- drawing
    function draw() {
      var keepN = {}, keepE = {};
      s.nodes.forEach(function (n, i) {
        keepN[n.id] = 1;
        if (!n.el) {
          var g = svg('g', { 'class': 'st-n', 'data-id': n.id, tabindex: '0', role: 'button' });
          var inner = svg('g', { 'class': 'st-ni' });
          inner.appendChild(svg('circle', { 'class': 'halo', r: n.r + 7 })); inner.appendChild(svg('circle', { 'class': 'ring', r: n.r + 3.5 })); inner.appendChild(svg('circle', { 'class': 'dot', r: n.r }));
          var t = svg('text', { y: n.r + 17, 'text-anchor': 'middle' }); inner.appendChild(t);
          g.appendChild(inner); gN.appendChild(g); n.el = g;
          inner.style.transitionDelay = (n.shown || reduce ? 0 : Math.min(600, i * 35)) + 'ms';
          requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.add('in'); }); });
        }
        var e = n.el;
        e.setAttribute('aria-label', KIND[n.kind] + '：' + n.title + (n.state ? '，' + (STATE[n.state] || n.state) : ''));
        e.style.setProperty('--nc', n.color);
        e.querySelector('.dot').setAttribute('r', n.r); e.querySelector('.ring').setAttribute('r', n.r + 3.5); e.querySelector('.halo').setAttribute('r', n.r + 7);
        var tx = e.querySelector('text'); tx.textContent = short(n.title, 13); tx.setAttribute('y', n.r + 17);
        e.setAttribute('data-kind', n.kind);
      });
      Array.prototype.slice.call(gN.children).forEach(function (g) { if (!keepN[g.getAttribute('data-id')]) g.remove(); });
      s.edges.forEach(function (e) {
        keepE[e.id] = 1;
        var g = gE.querySelector('[data-id="' + cssId(e.id) + '"]');
        if (!g) {
          g = svg('g', { 'class': 'st-e', 'data-id': e.id });
          g.appendChild(svg('line', { 'class': 'ln' })); g.appendChild(svg('line', { 'class': 'hit' }));
          gE.appendChild(g);
          if (!reduce) requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.add('in'); }); }); else g.classList.add('in');
        }
        e.el = g;
        g.setAttribute('data-st', e.cls || e.status);
        g.style.setProperty('--ec', e.rel ? (REL[e.type] || REL.related)[1] : e.cls === 'ins' ? '#f2c230' : 'var(--line)');
        if (e.status === 'suggested') { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', '待确认的关联：' + s.byId[e.a].title + ' ' + (REL[e.type] || REL.related)[0] + ' ' + s.byId[e.b].title); }
        else { g.removeAttribute('tabindex'); g.removeAttribute('role'); }
      });
      Array.prototype.slice.call(gE.children).forEach(function (g) { if (!keepE[g.getAttribute('data-id')]) g.remove(); });
      empty.hidden = n0();
      if (!n0()) empty.innerHTML = '<p>这里还是空的。</p><p class="st-sub">先看上面的一个案例，或者写下你的第一页。</p><div><button type="button" class="lk-btn" data-do="new">' + icon(IC.plus) + '写第一页</button><button type="button" class="lk-btn ghost" data-do="import">导入资料</button></div>';
      position();
    }
    function cssId(id) { return String(id).replace(/["\\]/g, '\\$&'); }
    function position() {
      s.nodes.forEach(function (n) { if (n.el) n.el.setAttribute('transform', 'translate(' + n.x.toFixed(1) + ',' + n.y.toFixed(1) + ')'); });
      s.edges.forEach(function (e) {
        if (!e.el) return;
        var p = s.byId[e.a], q = s.byId[e.b], ls = e.el.children;
        for (var i = 0; i < 2; i++) { ls[i].setAttribute('x1', p.x.toFixed(1)); ls[i].setAttribute('y1', p.y.toFixed(1)); ls[i].setAttribute('x2', q.x.toFixed(1)); ls[i].setAttribute('y2', q.y.toFixed(1)); }
      });
      if (s.sel && !pop.hidden) placePop();
    }

    // ---------------------------------------------------------------- what is lit, dimmed or hidden, by mode
    function paintState() {
      var T = s.mode === 'time' && s.step >= 0 ? s.steps[s.step] : null, prev = T != null && s.step > 0 ? s.steps[s.step - 1] : 0;
      var fe = s.focus && s.edges.filter(function (e) { return e.id === s.focus; })[0];
      var lit = null;
      if (fe) { lit = {}; lit[fe.a] = lit[fe.b] = 1; }
      else if (s.card && s.card.kind === 'insight' && s.byId[s.card.id]) { lit = {}; lit[s.card.id] = 1; (s.byId[s.card.id].doc.supportingNodeIds || []).forEach(function (id) { lit[id] = 1; }); }
      else if (s.sel && s.byId[s.sel]) { lit = {}; lit[s.sel] = 1; s.edges.forEach(function (e) { if (e.a === s.sel) lit[e.b] = 1; if (e.b === s.sel) lit[e.a] = 1; }); }
      s.nodes.forEach(function (n) {
        var st = n.state, hidden = false, mark = '';
        if (T != null) {
          hidden = (n.at || 0) > T;
          var ev = (s.hist[n.kind] || {})[n.id] || [], last = null;
          ev.forEach(function (x) { if (x.at <= T && (!last || x.rev > last.rev)) last = x; });
          st = last ? last.state || '' : n.kind === 'page' ? '' : st;
          if (!hidden && (n.at || 0) > prev) mark = 'new'; else if (!hidden && ev.some(function (x) { return x.rev > 1 && x.at > prev && x.at <= T; })) mark = 'chg';
        }
        n.now = st; n.hidden = hidden;
        var c = n.el.classList;
        c.toggle('gone', hidden); c.toggle('dim', !hidden && !!lit && !lit[n.id]); c.toggle('pick', s.mode === 'synth' && s.picks.indexOf(n.id) >= 0);
        c.toggle('sel', s.sel === n.id);
        n.el.setAttribute('data-state', st || '');
        if (mark && n.mark !== mark + s.step) { n.mark = mark + s.step; pulse(n); } else if (!mark) n.mark = '';
      });
      s.edges.forEach(function (e) {
        var hidden = s.byId[e.a].hidden || s.byId[e.b].hidden, st = e.cls || e.status;
        if (T != null && e.rel) {
          hidden = hidden || (e.at || 0) > T;
          var ev = (s.hist.relation || {})[e.id] || [], last = null;
          ev.forEach(function (x) { if (x.at <= T && (!last || x.rev > last.rev)) last = x; });
          if (last && last.state) st = last.state;
          if (st === 'rejected') hidden = true;
        } else if (T != null && e.cls === 'ins') hidden = hidden || (e.at || 0) > T;
        var c = e.el.classList;
        e.el.setAttribute('data-st', st);
        c.toggle('gone', !!hidden); c.toggle('dim', !hidden && !!lit && !(lit[e.a] && lit[e.b])); c.toggle('focus', s.focus === e.id);
        c.toggle('wait', st === 'suggested' && s.mode !== 'time');
      });
      root.setAttribute('data-mode', s.mode);
      Array.prototype.forEach.call(root.querySelectorAll('.st-modes [data-mode]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === s.mode)); });
    }
    function pulse(n) {
      if (reduce || !n.el.animate) return;
      n.el.querySelector('.halo').animate([{ transform: 'scale(1)', opacity: 0.55 }, { transform: 'scale(2.1)', opacity: 0 }], { duration: 700, easing: EASE });
    }

    // ---------------------------------------------------------------- the tools under the picture
    function waiting() { return s.edges.filter(function (e) { return e.status === 'suggested'; }).sort(function (a, b) { return (b.rel.confidence || 0) - (a.rel.confidence || 0); }); }
    function paintTools() {
      var h = '';
      if (s.mode === 'links') {
        var w = waiting().length, done = s.edges.filter(function (e) { return e.rel && e.status === 'confirmed'; }).length;
        h = '<span class="st-count"><i class="dash"></i><b>' + w + '</b> 条待确认</span><span class="st-count"><i class="solid"></i><b>' + done + '</b> 条已确认</span><span class="sp"></span>' +
          (w ? '<button type="button" class="lk-btn" data-do="next">' + (s.focus ? '下一条' : '逐条看') + '</button>' : '') +
          '<button type="button" class="lk-btn ghost" data-do="scan"' + (s.busy || s.nodes.length < 2 ? ' disabled' : '') + '>' + icon(IC.scan) + (s.busy ? '正在找…' : '找关联') + '</button>';
      } else if (s.mode === 'time') {
        var n = s.steps.length;
        h = n > 1 ? '<button type="button" class="st-round" data-do="play" aria-label="' + (s.playing ? '暂停' : '播放') + '">' + icon(s.playing ? IC.pause : IC.play) + '</button>' +
          '<div class="st-track"><input type="range" min="0" max="' + (n - 1) + '" step="1" value="' + s.step + '" aria-label="时间" aria-valuetext="' + esc(day(s.steps[s.step])) + '"><div class="st-ticks">' +
          s.steps.map(function (t, i) { return '<i style="left:' + (n > 1 ? i / (n - 1) * 100 : 0) + '%"' + (i <= s.step ? ' class="on"' : '') + '></i>'; }).join('') + '</div></div>' +
          '<span class="st-when">' + esc(s.step >= n - 1 ? '现在' : day(s.steps[s.step])) + '</span>'
          : '<span class="st-hint">还没有可以回看的历史。写下或修改内容之后，这里会多出一条时间轴。</span>';
      } else {
        var k = s.picks.length;
        h = '<div class="st-picks">' + (k ? s.picks.map(function (id) { var n2 = s.byId[id]; return '<button type="button" data-do="unpick" data-id="' + esc(id) + '" style="--nc:' + n2.color + '" aria-label="取消选择 ' + esc(n2.title) + '"><i></i>' + esc(short(n2.title, 8)) + '</button>'; }).join('') : '<span class="st-hint">点图上的圆点，选 2 到 8 个</span>') + '</div><span class="sp"></span>' +
          '<div class="st-seg" role="group" aria-label="怎么综合">' + SYNTH.map(function (m) { return '<button type="button" data-do="smode" data-v="' + m[0] + '" aria-pressed="' + (s.synth === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div>' +
          '<button type="button" class="lk-btn" data-do="synth"' + (k < 2 || s.busy ? ' disabled' : '') + '>' + icon(IC.synth) + (s.busy ? '正在综合…' : '综合') + '</button>';
      }
      if (s.more) h += '<button type="button" class="st-more" data-do="graph" title="打开完整图谱">' + icon(IC.graph) + '还有 ' + s.more + ' 个</button>';
      tools.innerHTML = h;
    }

    // ---------------------------------------------------------------- 关联: one suggested link at a time
    function focusEdge(id) {
      closeCard(true); s.focus = id; s.sel = null; pop.hidden = true;
      var e = s.edges.filter(function (x) { return x.id === id; })[0]; if (!e) { paintState(); paintTools(); return; }
      var r = e.rel, a = s.byId[e.a], b = s.byId[e.b], meta = REL[e.type] || REL.related, list = waiting(), at = list.indexOf(e);
      var q = (r.evidence || []).filter(function (x) { return x.quote; })[0];
      showCard({ kind: 'link', id: id }, '<div class="st-pair"><button type="button" class="st-chip" data-do="open" data-id="' + esc(a.id) + '" style="--nc:' + a.color + '"><i></i>' + esc(short(a.title, 16)) + '</button>' +
        '<span class="st-rel" style="--ec:' + meta[1] + '"><b>' + meta[0] + '</b></span>' +
        '<button type="button" class="st-chip" data-do="open" data-id="' + esc(b.id) + '" style="--nc:' + b.color + '"><i></i>' + esc(short(b.title, 16)) + '</button></div>' +
        '<p class="st-why">' + esc(r.explanation || '') + '</p>' + (q ? '<blockquote>' + esc(q.quote) + '</blockquote>' : '<p class="st-sub">没有可以逐字核对的出处，需要你自己判断。</p>') +
        '<div class="st-sure" title="把握 ' + Math.round((r.confidence || 0) * 100) + '%"><i style="transform:scaleX(' + (r.confidence || 0) + ')"></i></div>' +
        '<div class="st-acts"><button type="button" class="st-big no" data-do="reject" aria-label="不是，否决这条关联">' + icon(IC.no) + '</button>' +
        '<span class="st-dots">' + list.map(function (x, i) { return '<i' + (i === at ? ' class="on"' : '') + '></i>'; }).join('') + '<small>' + (r.engine === 'example' ? '案例里写好的建议' : r.engine === 'local' ? '这台设备找到的' : 'AI 的推断') + '</small></span>' +
        '<button type="button" class="st-big yes" data-do="confirm" aria-label="是，确认这条关联">' + icon(IC.yes) + '</button></div>');
      paintState(); paintTools();
    }
    function decide(to) {
      var e = s.edges.filter(function (x) { return x.id === s.focus; })[0]; if (!e || s.busy) return;
      s.busy = true;
      var line = e.el.querySelector('.ln'), list = waiting(), next = list[(list.indexOf(e) + 1) % list.length];
      K.decide(store, e.id, to).then(function (w) {
        if (!w.ok) { host.toast('没有保存：' + w.error); return; }
        if (to === 'confirmed') {
          e.status = 'confirmed'; e.el.setAttribute('data-st', 'confirmed'); e.el.classList.remove('wait');
          if (!reduce && line.animate) { var L = line.getTotalLength ? line.getTotalLength() : 200; line.animate([{ strokeDasharray: L + ' ' + L, strokeDashoffset: L }, { strokeDasharray: L + ' ' + L, strokeDashoffset: 0 }], { duration: 420, easing: EASE }); }
          pulse(s.byId[e.a]); pulse(s.byId[e.b]);
        } else e.el.classList.add('gone');
        return new Promise(function (ok) { setTimeout(ok, reduce ? 0 : 440); });
      }, function (err) { host.toast('没有保存：' + (err && err.message || err)); }).then(function () {
        s.busy = false; s.focus = null;
        return load().then(function () {
          var still = next && next !== e && s.edges.filter(function (x) { return x.id === next.id && x.status === 'suggested'; })[0];
          if (still) focusEdge(still.id); else { closeCard(); if (!waiting().length) host.toast('这些关联都看完了'); }
        });
      });
    }
    function runScan() {
      if (s.busy) return;
      s.busy = true; scan.hidden = false; paintTools();
      var o = host.opts(), before = waiting().length;
      K.suggest(store, { transport: o.transport, local: o.local }).then(function (rep) {
        host.toast(rep.suggested.length ? '找到 ' + rep.suggested.length + ' 条可能的关联，虚线就是' : rep.status === 'failed' ? '没有找成功' + (rep.errors[0] ? '：' + rep.errors[0] : '') : '这次没有找到新的关联');
      }, function (e) { host.toast(e && e.code === 'ai-not-allowed' ? '还没有允许使用 Minest AI（在“权限”里打开），或者改用本机查找' : '没有找成功：' + (e && e.message || e)); })
        .then(function () { s.busy = false; scan.hidden = true; return load(); }).then(function () { if (waiting().length > before) heat(0.5); });
    }

    // ---------------------------------------------------------------- 时间
    function buildSteps() {
      var ts = [], add = function (t) { if (t > 0) ts.push(t); };
      s.nodes.forEach(function (n) { add(n.at); ((s.hist[n.kind] || {})[n.id] || []).forEach(function (e) { add(e.at); }); });
      s.edges.forEach(function (e) { if (e.rel) { add(e.at); ((s.hist.relation || {})[e.id] || []).forEach(function (x) { add(x.at); }); } });
      ts.sort(function (a, b) { return a - b; });
      var steps = [], began = 0;
      ts.forEach(function (t) { if (steps.length && t - began < 30000) steps[steps.length - 1] = t; else { steps.push(t); began = t; } });
      var was = s.steps.length, atEnd = s.step < 0 || s.step >= was - 1;
      s.steps = steps; if (atEnd || s.step >= steps.length) s.step = steps.length - 1;
    }
    function setStep(i, quiet) {
      s.step = Math.max(0, Math.min(s.steps.length - 1, i));
      paintState(); caption();
      if (!quiet) paintTools(); else {
        var inp = tools.querySelector('input[type=range]'); if (inp) { inp.value = s.step; inp.setAttribute('aria-valuetext', day(s.steps[s.step])); }
        Array.prototype.forEach.call(tools.querySelectorAll('.st-ticks i'), function (t, k) { t.classList.toggle('on', k <= s.step); });
        var w = tools.querySelector('.st-when'); if (w) w.textContent = s.step >= s.steps.length - 1 ? '现在' : day(s.steps[s.step]);
      }
    }
    // what happened at this step, in a few words on the picture
    function caption() {
      if (s.mode !== 'time' || s.step < 0) { cap.innerHTML = ''; return; }
      var T = s.steps[s.step], prev = s.step > 0 ? s.steps[s.step - 1] : 0, out = [];
      s.nodes.forEach(function (n) {
        if ((n.at || 0) > prev && (n.at || 0) <= T) out.push('<span style="--nc:' + n.color + '"><i></i>' + esc(short(n.title, 14)) + '</span>');
        ((s.hist[n.kind] || {})[n.id] || []).forEach(function (e, i, all) {
          if (e.rev > 1 && e.at > prev && e.at <= T && e.state && (!all[i - 1] || all[i - 1].state !== e.state)) out.push('<span class="chg" style="--nc:' + n.color + '"><i></i>' + esc(short(n.title, 12)) + '：' + (STATE[e.state] || e.state) + '</span>');
        });
      });
      s.edges.forEach(function (e) {
        if (!e.rel) return;
        ((s.hist.relation || {})[e.id] || []).forEach(function (x) { if (x.rev > 1 && x.at > prev && x.at <= T && x.state === 'confirmed') out.push('<span class="chg" style="--nc:' + (REL[e.type] || REL.related)[1] + '"><i></i>确认了一条关联</span>'); });
      });
      cap.innerHTML = out.slice(0, 4).join('') + (out.length > 4 ? '<span>等 ' + out.length + ' 处</span>' : '');
    }
    function play(fromStart) {
      if (s.playing) { clearInterval(s.playing); s.playing = null; paintTools(); return; }
      if (fromStart || s.step >= s.steps.length - 1) setStep(0);
      s.playing = setInterval(function () {
        if (s.dead || s.step >= s.steps.length - 1) { clearInterval(s.playing); s.playing = null; paintTools(); return; }
        setStep(s.step + 1, true);
      }, reduce ? 1400 : 1000);
      paintTools();
    }

    // ---------------------------------------------------------------- 综合
    function togglePick(id) {
      var n = s.byId[id], i = s.picks.indexOf(id);
      if (i >= 0) s.picks.splice(i, 1);
      else {
        if (n.kind === 'insight' && n.state !== 'Reviewed' && n.state !== 'Confirmed') return showInsight(id);
        if (s.picks.length >= Y.MAX_NODES) return host.toast('一次最多选 ' + Y.MAX_NODES + ' 个');
        s.picks.push(id);
      }
      paintState(); paintTools();
    }
    function runSynth() {
      if (s.busy || s.picks.length < 2) return;
      var ps = s.picks.map(function (id) { return s.byId[id]; }), cx = 0, cy = 0;
      ps.forEach(function (n) { cx += n.x; cy += n.y; }); cx /= ps.length; cy /= ps.length;
      s.busy = true; paintTools(); closeCard(true);
      gB.innerHTML = '';
      ps.forEach(function (n, i) {
        var l = svg('line', { x1: n.x, y1: n.y, x2: cx, y2: cy, 'class': 'beam' }); gB.appendChild(l);
        if (!reduce && l.animate) { var L = Math.hypot(cx - n.x, cy - n.y); l.animate([{ strokeDasharray: L + ' ' + L, strokeDashoffset: L }, { strokeDasharray: L + ' ' + L, strokeDashoffset: 0 }], { duration: 520, delay: i * 60, easing: EASE, fill: 'backwards' }); }
      });
      var core = svg('circle', { cx: cx, cy: cy, r: 9, 'class': 'core' }); gB.appendChild(core);
      var o = host.opts(), t0 = Date.now();
      Y.synthesize(store, s.picks.slice(), s.synth, { transport: o.transport, local: o.local }).then(function (res) {
        return new Promise(function (ok) { setTimeout(function () { ok(res); }, Math.max(0, (reduce ? 0 : 700) - (Date.now() - t0))); });
      }).then(function (res) {
        pendingBirth = { id: res.doc.id, x: cx, y: cy }; s.picks = [];
        return load().then(function () { gB.innerHTML = ''; showInsight(res.doc.id); });
      }, function (e) {
        gB.innerHTML = '';
        if (e && e.id && s.byId[e.id]) { host.toast(e.message); showInsight(e.id); }
        else host.toast(e && e.code === 'ai-not-allowed' ? '还没有允许使用 Minest AI（在“权限”里打开），或者改用本机综合' : '没有综合成功：' + (e && e.message || e));
      }).then(function () { s.busy = false; paintTools(); });
    }
    function showInsight(id) {
      var n = s.byId[id]; if (!n) return;
      var d = n.doc, st = d.status;
      s.focus = null; s.sel = null; pop.hidden = true;
      var chip = function (x) { var m = s.byId[x]; return m ? '<button type="button" class="st-chip sm" data-do="lit" data-id="' + esc(x) + '" style="--nc:' + m.color + '"><i></i>' + esc(short(m.title, 9)) + '</button>' : ''; };
      var pts = (d.points || []).map(function (p) {
        return '<li class="' + (p.kind === 'supported' ? (p.basis === 'inference' ? 'soft' : 'solid') : 'hollow') + '"><i></i><div><p>' + esc(p.text) + '</p><span>' + (p.kind === 'supported' ? (p.nodeIds || []).map(chip).join('') : '<em>假设，没有依据</em>') + '</span></div></li>';
      }).join('');
      var b = function (act, label, cls) { return '<button type="button" class="lk-btn' + (cls ? ' ' + cls : '') + '" data-do="' + act + '">' + label + '</button>'; };
      var acts = st === 'Draft' ? b('ins-Rejected', '否决', 'ghost') + b('ins-Reviewed', '审阅过了', 'ghost') + b('ins-Confirmed', '确认') : st === 'Reviewed' ? b('ins-Rejected', '否决', 'ghost') + b('ins-Confirmed', '确认') : '';
      showCard({ kind: 'insight', id: id }, '<div class="st-ih"><span class="st-state ' + st + '">' + (STATE[st] || st) + '</span><span class="st-sub">' + (st === 'Confirmed' ? '你确认的洞察' : '推断，不是事实') + '</span><span class="sp"></span>' +
        '<button type="button" class="st-x" data-do="close" aria-label="关上">' + icon(IC.no) + '</button></div>' +
        '<h3>' + esc(d.title) + '</h3><p class="st-core">' + esc(d.insight || '') + '</p>' + (pts ? '<ul class="st-pts">' + pts + '</ul>' : '') +
        '<div class="st-legend"><span><i class="solid"></i>有依据</span><span><i class="hollow"></i>假设</span></div>' +
        '<div class="st-acts row">' + '<button type="button" class="lk-btn ghost" data-do="open" data-id="' + esc(id) + '">' + icon(IC.open) + '完整的卡</button><span class="sp"></span>' + acts + '</div>', 'wide');
      paintState();
    }
    function setInsight(status) {
      var id = s.card && s.card.id; if (!id) return;
      Y.setStatus(store, id, status).then(function (w) {
        if (!w.ok) return host.toast('没有保存：' + w.error);
        host.toast(status === 'Confirmed' ? '已确认。AI 不能再修改它' : status === 'Reviewed' ? '已标为审阅过' : '已否决，内容不变就不会再生成');
        return load().then(function () { if (status === 'Rejected') closeCard(); else showInsight(id); });
      }, function (e) { host.toast('没有保存：' + (e && e.message || e)); });
    }

    // ---------------------------------------------------------------- the card and the small label beside a dot
    function showCard(what, html, cls) {
      s.card = what; card.className = 'st-card' + (cls ? ' ' + cls : ''); card.innerHTML = html; card.hidden = false;
      requestAnimationFrame(function () { card.classList.add('in'); });
    }
    function closeCard(quiet) { s.card = null; s.focus = null; card.classList.remove('in'); card.hidden = true; if (!quiet) { paintState(); paintTools(); } }
    function select(id) {
      var n = s.byId[id]; if (!n) return;
      if (n.kind === 'insight') return showInsight(id);
      closeCard(true); s.sel = id;
      pop.innerHTML = '<b>' + esc(short(n.title, 22)) + '</b><span>' + KIND[n.kind] + (n.now || n.state ? ' · ' + (STATE[n.now || n.state] || n.state) : '') + '</span><button type="button" class="lk-btn" data-do="open" data-id="' + esc(id) + '">打开</button>';
      pop.hidden = false; placePop(); paintState();
    }
    function placePop() { var n = s.byId[s.sel]; if (!n) { pop.hidden = true; return; } pop.style.transform = 'translate(' + Math.round(Math.min(s.w - 190, Math.max(8, n.x - 90))) + 'px,' + Math.round(n.y > s.h - 120 ? n.y - n.r - 96 : n.y + n.r + 22) + 'px)'; }

    // ---------------------------------------------------------------- hands
    var drag = null;
    el.addEventListener('pointerdown', function (e) {
      var g = e.target.closest && e.target.closest('.st-n'); if (!g) return;
      var n = s.byId[g.getAttribute('data-id')]; if (!n) return;
      var box = el.getBoundingClientRect();
      drag = { n: n, x0: e.clientX, y0: e.clientY, moved: false, ox: n.x - (e.clientX - box.left), oy: n.y - (e.clientY - box.top), box: box };
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;
      drag.moved = true; drag.n.held = true;
      drag.n.x = Math.max(20, Math.min(s.w - 20, e.clientX - drag.box.left + drag.ox)); drag.n.y = Math.max(20, Math.min(s.h - 30, e.clientY - drag.box.top + drag.oy));
      heat(0.3); position();
    });
    var up = function (e) {
      if (!drag) return;
      var d = drag; drag = null; d.n.held = false;
      try { el.releasePointerCapture(e.pointerId); } catch (x) {}
      if (!d.moved) nodeTap(d.n.id); else heat(0.25);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    function nodeTap(id) { if (s.mode === 'synth') togglePick(id); else if (s.sel === id) { s.sel = null; pop.hidden = true; paintState(); } else select(id); }
    el.addEventListener('click', function (e) {
      var g = e.target.closest && e.target.closest('.st-e');
      if (g && g.getAttribute('data-st') === 'suggested' && s.mode !== 'time') { if (s.mode !== 'links') setMode('links'); return focusEdge(g.getAttribute('data-id')); }
      if (!e.target.closest('.st-n') && (s.sel || (s.card && s.card.kind === 'link'))) { s.sel = null; pop.hidden = true; closeCard(); }
    });
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var g = e.target.closest && e.target.closest('.st-n, .st-e'); if (!g) return;
      e.preventDefault();
      if (g.classList.contains('st-n')) nodeTap(g.getAttribute('data-id')); else if (g.getAttribute('data-st') === 'suggested') focusEdge(g.getAttribute('data-id'));
    });
    root.addEventListener('click', function (e) {
      var m = e.target.closest('.st-modes button'); if (m) return setMode(m.getAttribute('data-mode'));
      var b = e.target.closest('[data-do]'); if (!b) return;
      var act = b.getAttribute('data-do'), id = b.getAttribute('data-id');
      if (act === 'open') return host.open(id);
      if (act === 'new') return host.go('new'); if (act === 'import') return host.go('import'); if (act === 'graph') return host.go('graph');
      if (act === 'next') { var list = waiting(), cur = list.filter(function (x) { return x.id === s.focus; })[0]; return focusEdge(list[(list.indexOf(cur) + 1) % list.length].id); }
      if (act === 'scan') return runScan();
      if (act === 'confirm') return decide('confirmed'); if (act === 'reject') return decide('rejected');
      if (act === 'play') return play();
      if (act === 'unpick') return togglePick(id);
      if (act === 'smode') { s.synth = b.getAttribute('data-v'); return paintTools(); }
      if (act === 'synth') return runSynth();
      if (act === 'close') return closeCard();
      if (act === 'lit') { var n = s.byId[id]; if (n) pulse(n); return; }
      if (act.indexOf('ins-') === 0) return setInsight(act.slice(4));
    });
    tools.addEventListener('input', function (e) { if (e.target.type === 'range') { if (s.playing) { clearInterval(s.playing); s.playing = null; } setStep(+e.target.value, true); } });
    function setMode(m) {
      if (m === s.mode) return;
      if (s.playing) { clearInterval(s.playing); s.playing = null; }
      s.mode = m; s.sel = null; pop.hidden = true; closeCard(true); gB.innerHTML = '';
      if (m === 'time') s.step = s.steps.length - 1;
      paintState(); paintTools(); caption();
      if (host.onMode) host.onMode(m);
    }

    // ---------------------------------------------------------------- size, changes from elsewhere, the end
    function measure() { var r = scene.getBoundingClientRect(); if (r.width < 40) return; s.w = r.width; s.h = r.height; el.setAttribute('viewBox', '0 0 ' + s.w.toFixed(0) + ' ' + s.h.toFixed(0)); }
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(function () { var w = s.w, h = s.h; measure(); if (Math.abs(w - s.w) + Math.abs(h - s.h) > 4 && n0()) { heat(0.5); if (reduce) { for (var k = 0; k < 200; k++) tick(0.4); position(); } } }) : null;
    if (ro) ro.observe(scene);
    var t = null, off = store.onChange(function (what) { if (!what || s.busy) return; clearTimeout(t); t = setTimeout(function () { if (!s.dead && !s.busy) load(); }, 180); });
    measure(); load();
    return { destroy: function () { s.dead = true; if (off) off(); if (ro) ro.disconnect(); if (s.raf) cancelAnimationFrame(s.raf); if (s.playing) clearInterval(s.playing); clearTimeout(t); }, mode: function () { return s.mode; }, setMode: setMode, focusNext: function () { var w = waiting(); if (w.length) focusEdge(w[0].id); } };
  }

  // the small drawing on a case's tile
  function art(a) {
    var COL = ['var(--c1)', 'var(--c2)', '#9aa0b8', '#f5a524', 'var(--c3)', '#f2c230'];
    return '<svg viewBox="0 0 100 60" aria-hidden="true">' + a.lines.map(function (l) { var p = a.dots[l[0]], q = a.dots[l[1]]; return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"' + (l[2] ? ' class="d"' : '') + '/>'; }).join('') +
      a.dots.map(function (d) { return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="' + (d[2] === 5 ? 6 : 4.5) + '" fill="' + COL[d[2]] + '"/>'; }).join('') + '</svg>';
  }

  window.MinestLKStage = { create: create, art: art, icon: icon, IC: IC };
})();
