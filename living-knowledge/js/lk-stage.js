/* Minest Living Knowledge · the stage (window.MinestLKStage) — the home page, where the knowledge is worked on by hand.
   One library, three scenes, each drawn the way its job is easiest to see:
     关联  a web of labelled blocks. A suggested link is a dashed curve that moves; press it and the reason comes up with
           ✓ and ✕. A link can also be made by hand: drag from a block's ＋ to another block, and pick what kind of link
           it is from the ring that opens. "找关联" runs the link finder (MinestLKLink.suggest).
     时间  one line per thing, from the day it was written: its colour changes where it was confirmed, replaced or
           rejected, a notch marks every revision (press it for the reason that was recorded), and a bar joins two lines
           where they were linked. Drag the hand across, or let it play. Read from the recorded history only.
     综合  a workbench: the cards on the shelf are dragged (or pressed) into the ring; the button in the middle melts
           them into an insight (MinestLKSynth.synthesize), whose card marks each point as resting on claims or not.
   Nothing is written here except through the same functions the lists use (lk-link.js, lk-synth.js, store.put as the
   user for a link made by hand). Motion answers the hand; the only things that move unasked are a suggested link
   (it is waiting for an answer) and the hand of time while it plays. With "reduce motion" on, nothing travels. */
(function () {
  'use strict';
  var M = window.MinestLKModel, K = window.MinestLKLink, Y = window.MinestLKSynth, SC = window.MinestLKScenes;
  var NS = 'http://www.w3.org/2000/svg', MAX_NODES = 60, MAX_ROWS = 40;
  var REL = { related: ['相关', '#8b93a7'], part_of: ['属于', '#38a8e8'], supports: ['支持', '#2fb574'], contradicts: ['矛盾', '#e5566b'], derived_from: ['来源于', '#a970f0'],
    applied_to: ['应用于', '#e0a020'], evolved_from: ['演变自', '#e868b0'], person_event: ['人物—事件', '#f08c2e'], project_decision: ['项目—决策', '#f5a524'], topic_point: ['主题—要点', '#14b8a6'] };
  var HAND = ['related', 'part_of', 'supports', 'contradicts', 'derived_from', 'applied_to', 'evolved_from'];
  var SYM = { related: 1, contradicts: 1 };
  var TYPE_COLOR = { concept: 'var(--c1)', person: 'var(--c4)', event: 'var(--c4)', project: 'var(--c2)', topic: 'var(--c5)', howto: 'var(--c3)', note: '#9aa0b8' };
  var STATE = { Proposed: '提议中', Confirmed: '已确认', Superseded: '已被取代', Rejected: '已否决', Disputed: '有争议', Draft: '草稿', Reviewed: '已审阅', suggested: '待确认', confirmed: '已确认' };
  var KIND = { page: '知识页', decision: '决策', insight: '洞察' };
  var SYNTH = [['synthesize', '综合'], ['themes', '共同主题'], ['compare', '比较'], ['connections', '找联系'], ['insight', '洞察']];
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var EASE = 'cubic-bezier(0.23, 1, 0.32, 1)', MOVE = 'cubic-bezier(0.77, 0, 0.175, 1)';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function svg(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); return e; }
  function short(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function day(t) { var d = new Date(t); return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日'; }
  function clock(t) { var d = new Date(t); return day(t) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x2e7f ? 13 : 7.2; return w; }
  function icon(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var IC = { links: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="12" r="3"/><path d="M9 12h1.5M13.5 12H15"/>', time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    synth: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="12" r="3"/><path d="M7 7l9 4M7 17l9-4"/>', yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>', plus: '<path d="M12 5v14M5 12h14"/>', scan: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    open: '<path d="M14 5h5v5M19 5l-8 8"/><path d="M19 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4"/>', graph: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M8.2 7.1l7.4.6M7 8.3l2.2 7.4M16.6 10l-5 6.3"/>',
    page: '<path d="M7 3h7l4 4v14H7z"/><path d="M10 12h5M10 16h4"/>', decision: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>', insight: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2h5c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"/>' };
  // the same three glyphs, small, inside an SVG block
  var GLYPH = { page: 'M-3.2-4.5h4l2.6 2.6v6.4h-6.6z', decision: 'M0-5l5 5-5 5-5-5z', insight: 'M0-5a3.6 3.6 0 0 0-2.2 6.5v1.7h4.4V1.5A3.6 3.6 0 0 0 0-5zM-1.6 5h3.2' };

  /* host: { store(), toast(text), open(id), go(what), opts() → { local, transport }, mode, autoplay, onMode(mode) } */
  function create(root, host) {
    var store = host.store();
    var s = { lib: null, mode: host.mode || 'links', nodes: [], edges: [], byId: {}, w: 800, h: 480, alpha: 0, raf: 0, focus: null, picks: [], synth: 'synthesize', busy: false,
      hist: {}, sel: null, card: null, dead: false, first: true, more: 0, T: null, t0: 0, t1: 1, tEnd: 0, playing: 0, built: '', plug: null };
    root.innerHTML = '<div class="st-scene"><div class="st-view"></div><div class="st-pop" hidden></div><div class="st-card" hidden></div></div>' +
      '<div class="st-dock"><div class="st-modes" role="group" aria-label="做什么">' +
      [['links', '关联'], ['time', '时间'], ['synth', '综合']].map(function (m) { return '<button type="button" data-mode="' + m[0] + '" aria-pressed="false">' + icon(IC[m[0]]) + '<span>' + m[1] + '</span></button>'; }).join('') +
      (SC ? '<i class="sep"></i>' + SC.NAMES.map(function (m) { return '<button type="button" data-mode="' + m[0] + '" aria-pressed="false">' + icon(SC.IC[m[0]]) + '<span>' + m[1] + '</span></button>'; }).join('') : '') +
      '</div><div class="st-tools"></div></div>';
    var scene = root.querySelector('.st-scene'), view = root.querySelector('.st-view'), tools = root.querySelector('.st-tools'), card = root.querySelector('.st-card'), pop = root.querySelector('.st-pop');
    var el = null, gE = null, gN = null, gX = null;      // the web's layers, when it is the scene

    // ---------------------------------------------------------------- the library, read once for all three scenes
    function load() {
      return Promise.all([store.list('page'), store.list('decision'), store.list('insight'), store.list('relation'), store.history(), store.list('source')]).then(function (r) {
        if (s.dead) return;
        s.lib = { pages: r[0], decisions: r[1], insights: r[2], relations: r[3], sources: r[5] };
        var old = s.byId, nodes = [], byId = {};
        var all = r[0].map(function (p) { return { id: p.id, kind: 'page', title: p.title, color: TYPE_COLOR[p.type] || TYPE_COLOR.note, state: p.state || '', at: p.createdAt, up: p.updatedAt, doc: p, n: (p.claims || []).length }; })
          .concat(r[1].map(function (d) { return { id: d.id, kind: 'decision', title: d.title, color: '#f5a524', state: d.state, at: d.createdAt, up: d.updatedAt, doc: d, n: (d.reasons || []).length }; }))
          .concat(r[2].filter(function (n) { return n.status !== 'Rejected'; }).map(function (n) { return { id: n.id, kind: 'insight', title: n.title, color: '#f2c230', state: n.status, at: n.createdAt, up: n.updatedAt, doc: n, n: (n.points || []).length }; }));
        all.sort(function (a, b) { return (b.up || 0) - (a.up || 0); });
        s.more = Math.max(0, all.length - MAX_NODES);
        all.slice(0, MAX_NODES).forEach(function (n) {
          var o = old[n.id]; if (o) { n.x = o.x; n.y = o.y; n.vx = 0; n.vy = 0; }
          n.label = short(n.title, 11); n.w = Math.round(textW(n.label)) + 40; n.hw = n.w / 2;
          nodes.push(n); byId[n.id] = n;
        });
        var edges = [], seen = {};
        var edge = function (e) { if (!byId[e.a] || !byId[e.b] || e.a === e.b) return; var k = e.a < e.b ? e.a + '|' + e.b : e.b + '|' + e.a; if (seen[k] && !e.rel) return; seen[k] = (seen[k] || 0) + 1; e.bend = seen[k]; edges.push(e); };
        r[3].forEach(function (x) { var st = M.relationStatus(x); if (st !== 'rejected') edge({ id: x.id, a: x.from, b: x.to, rel: x, status: st, type: x.type, at: x.createdAt }); });
        r[2].forEach(function (n) { (n.supportingNodeIds || []).forEach(function (id) { edge({ id: 'i:' + n.id + '>' + id, a: n.id, b: id, cls: 'ins', at: n.createdAt }); }); });
        r[0].forEach(function (p) { (p.links || []).forEach(function (id) { edge({ id: 'w:' + p.id + '>' + id, a: p.id, b: id, cls: 'wiki' }); }); });
        r[1].forEach(function (d) { M.parseLinks([d.requirement, d.decision].concat(d.reasons || []).join('\n')).forEach(function (l) { edge({ id: 'w:' + d.id + '>' + l.id, a: d.id, b: l.id, cls: 'wiki' }); }); });
        s.nodes = nodes; s.edges = edges; s.byId = byId; s.hist = r[4] || {};
        s.picks = s.picks.filter(function (id) { return byId[id]; });
        if (s.focus && !edges.some(function (e) { return e.id === s.focus && e.status === 'suggested'; })) s.focus = null;
        span(); paint();
        if (s.first) { s.first = false; if (host.autoplay && s.mode === 'time' && s.tEnd > s.t0) setTimeout(function () { if (!s.dead && s.mode === 'time') play(true); }, 600); }
      });
    }
    function events(n) { return (s.hist[n.kind] || {})[n.id] || []; }
    function span() {
      var lo = Infinity, hi = 0, add = function (t) { if (t > 0) { if (t < lo) lo = t; if (t > hi) hi = t; } };
      s.nodes.forEach(function (n) { add(n.at); events(n).forEach(function (e) { add(e.at); }); });
      s.edges.forEach(function (e) { if (e.rel) { add(e.at); ((s.hist.relation || {})[e.id] || []).forEach(function (x) { add(x.at); }); } });
      if (!hi) { lo = hi = Date.now(); }
      var pad = Math.max(hi - lo, 3600000) * 0.07;
      var atEnd = s.T == null || s.T >= s.tEnd;
      s.t0 = lo - pad * 0.3; s.tEnd = hi; s.t1 = hi + pad;
      if (atEnd) s.T = s.tEnd; else s.T = Math.max(s.t0, Math.min(s.tEnd, s.T));
    }
    function paint() {
      if (s.built !== s.mode) { build(); s.built = s.mode; }
      if (s.mode === 'links') { place(); drawWeb(); paintWeb(); } else if (s.mode === 'time') drawTime(); else if (s.mode === 'synth') drawBench();
      else SC.render(s.mode, view.querySelector('.sc'), s.lib, { open: host.open, newPage: function (t) { host.go('new', t); }, states: host.cards, grade: host.grade });
      paintTools();
      root.setAttribute('data-mode', s.mode);
      Array.prototype.forEach.call(root.querySelectorAll('.st-modes button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === s.mode)); });
    }
    function build() {
      stopPlay(); el = gE = gN = gX = null; pop.hidden = true;
      if (s.mode === 'links') {
        view.innerHTML = '<svg class="st-svg" role="img" aria-label="知识和它们之间的关联"><g class="st-edges"></g><g class="st-extra"></g><g class="st-nodes"></g></svg>' +
          '<div class="st-scan" hidden><i></i><i></i><i></i></div><div class="st-petals" hidden></div><div class="st-empty" hidden></div>';
        el = view.querySelector('.st-svg'); gE = view.querySelector('.st-edges'); gN = view.querySelector('.st-nodes'); gX = view.querySelector('.st-extra');
        s.nodes.forEach(function (n) { n.el = null; }); s.edges.forEach(function (e) { e.el = null; });
        bindWeb();
      } else if (s.mode === 'time') view.innerHTML = '<div class="tl"></div>';
      else if (s.mode === 'synth') view.innerHTML = '<div class="wb"></div>';
      else view.innerHTML = '<div class="sc"></div>';
      view.className = 'st-view v-' + (SC && SC.is(s.mode) ? 'scene' : s.mode) + (reduce ? '' : ' fresh');
      measure();
    }
    function emptyHtml() { return '<p>这里还是空的。</p><p class="st-sub">先看上面的一个案例，或者写下你的第一页。</p><div><button type="button" class="lk-btn" data-do="new">' + icon(IC.plus) + '写第一页</button><button type="button" class="lk-btn ghost" data-do="import">导入资料</button></div>'; }

    // ================================================================== 关联: the web
    function place() {
      var cx = s.w / 2, cy = s.h / 2, fresh = false;
      s.nodes.forEach(function (n, i) {
        if (n.x != null) return;
        fresh = true;
        var near = null;
        s.edges.forEach(function (e) { var o = e.a === n.id ? s.byId[e.b] : e.b === n.id ? s.byId[e.a] : null; if (o && o.x != null && !near) near = o; });
        var ang = i * 2.399963, rad = near ? 46 : Math.min(s.w, s.h) * (0.12 + 0.3 * Math.sqrt((i + 1) / (s.nodes.length + 1)));
        n.x = (near ? near.x : cx) + Math.cos(ang) * rad * 1.3; n.y = (near ? near.y : cy) + Math.sin(ang) * rad * 0.8; n.vx = 0; n.vy = 0;
      });
      if (fresh) { if (reduce) { for (var k = 0; k < 340; k++) tick(0.5); } else heat(0.9); }
    }
    function tick(a) {
      var ns = s.nodes, cx = s.w / 2, cy = s.h / 2, i, j, n, o, dx, dy, d2, f, d;
      var k = Math.sqrt((s.w * s.h) / Math.max(4, ns.length)) * 0.82;
      for (i = 0; i < ns.length; i++) {
        n = ns[i];
        for (j = i + 1; j < ns.length; j++) {
          o = ns[j]; dx = n.x - o.x; dy = n.y - o.y;
          // blocks are wide: two that overlap are pushed apart up and down first
          var ox = n.hw + o.hw + 10 - Math.abs(dx), oy = 36 - Math.abs(dy);
          if (ox > 0 && oy > 0) { var push = oy * 0.22 * a + 0.2; if (dy >= 0) { n.vy += push; o.vy -= push; } else { n.vy -= push; o.vy += push; } }
          d2 = dx * dx + dy * dy || 0.01;
          if (d2 > k * k * 9) continue;
          f = (k * k) / d2 * 0.5 * a; d = Math.sqrt(d2); dx /= d; dy /= d;
          n.vx += dx * f; n.vy += dy * f; o.vx -= dx * f; o.vy -= dy * f;
        }
        n.vx += (cx - n.x) * 0.006 * a; n.vy += (cy - n.y) * 0.014 * a;
      }
      s.edges.forEach(function (e) {
        var p = s.byId[e.a], q = s.byId[e.b], ex = q.x - p.x, ey = q.y - p.y, dist = Math.sqrt(ex * ex + ey * ey) || 0.01, want = k * (e.status === 'suggested' ? 1.0 : 0.8) + 30;
        var g = (dist - want) / dist * 0.05 * a; ex *= g; ey *= g;
        p.vx += ex; p.vy += ey; q.vx -= ex; q.vy -= ey;
      });
      ns.forEach(function (m) {
        if (m.held) { m.vx = m.vy = 0; return; }
        m.vx *= 0.8; m.vy *= 0.8;
        m.x = Math.max(m.hw + 8, Math.min(s.w - m.hw - 8, m.x + m.vx)); m.y = Math.max(24, Math.min(s.h - 24, m.y + m.vy));
      });
    }
    function heat(a) { s.alpha = Math.max(s.alpha, a); if (!s.raf && s.alpha > 0 && s.mode === 'links') s.raf = requestAnimationFrame(frame); }
    function frame() {
      s.raf = 0; if (s.dead || s.mode !== 'links') return;
      tick(Math.max(0.08, s.alpha)); s.alpha *= 0.965; position();
      if (s.alpha > 0.02 || s.nodes.some(function (n) { return n.held; })) s.raf = requestAnimationFrame(frame); else s.alpha = 0;
    }
    function drawWeb() {
      var keepN = {}, keepE = {}, few = s.edges.filter(function (e) { return e.rel; }).length <= 26;
      s.nodes.forEach(function (n, i) {
        keepN[n.id] = 1;
        if (!n.el || !n.el.isConnected) {
          var g = svg('g', { 'class': 'st-n', 'data-id': n.id, tabindex: '0', role: 'button' }), inner = svg('g', { 'class': 'st-ni' });
          inner.appendChild(svg('rect', { 'class': 'halo', rx: 19 })); inner.appendChild(svg('rect', { 'class': 'box', rx: 14, height: 28, y: -14 }));
          inner.appendChild(svg('circle', { 'class': 'gl', r: 9.5 })); inner.appendChild(svg('path', { 'class': 'gi', d: GLYPH[n.kind] }));
          inner.appendChild(svg('text', { y: 4.5 }));
          var badge = svg('g', { 'class': 'badge' }); badge.appendChild(svg('circle', { r: 7 })); badge.appendChild(svg('path', { d: 'M-3 0l2 2.2 4-4.4' })); inner.appendChild(badge);
          var plug = svg('g', { 'class': 'plug' }); plug.appendChild(svg('circle', { r: 9 })); plug.appendChild(svg('path', { d: 'M-4 0h8M0-4v8' })); inner.appendChild(plug);
          g.appendChild(inner); gN.appendChild(g); n.el = g;
          inner.style.transitionDelay = (reduce ? 0 : Math.min(500, i * 28)) + 'ms';
          requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.add('in'); }); });
        }
        var e = n.el, q = function (c) { return e.querySelector(c); };
        e.setAttribute('aria-label', KIND[n.kind] + '：' + n.title + (n.state ? '，' + (STATE[n.state] || n.state) : ''));
        e.style.setProperty('--nc', n.color); e.setAttribute('data-kind', n.kind); e.setAttribute('data-state', n.state || '');
        q('.box').setAttribute('x', -n.hw); q('.box').setAttribute('width', n.w);
        var h = q('.halo'); h.setAttribute('x', -n.hw - 5); h.setAttribute('y', -19); h.setAttribute('width', n.w + 10); h.setAttribute('height', 38);
        q('.gl').setAttribute('cx', -n.hw + 14); q('.gi').setAttribute('transform', 'translate(' + (-n.hw + 14) + ',0)');
        var t = q('text'); t.textContent = n.label; t.setAttribute('x', -n.hw + 28);
        q('.badge').setAttribute('transform', 'translate(' + (n.hw - 3) + ',-12)'); q('.plug').setAttribute('transform', 'translate(' + (n.hw + 4) + ',0)');
      });
      Array.prototype.slice.call(gN.children).forEach(function (g) { if (!keepN[g.getAttribute('data-id')]) g.remove(); });
      s.edges.forEach(function (e) {
        keepE[e.id] = 1;
        if (!e.el || !e.el.isConnected) {
          var g = gE.querySelector('[data-id="' + String(e.id).replace(/["\\]/g, '\\$&') + '"]');
          if (!g) {
            g = svg('g', { 'class': 'st-e', 'data-id': e.id });
            g.appendChild(svg('path', { 'class': 'ln' })); g.appendChild(svg('path', { 'class': 'hit' }));
            if (e.rel) { var lab = svg('g', { 'class': 'lab' }); lab.appendChild(svg('rect', { rx: 8, height: 16, y: -8 })); lab.appendChild(svg('text', { y: 3.8, 'text-anchor': 'middle' })); g.appendChild(lab); }
            gE.appendChild(g);
            if (reduce) g.classList.add('in'); else requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.add('in'); }); });
          }
          e.el = g;
        }
        var g2 = e.el, meta = REL[e.type] || REL.related;
        g2.setAttribute('data-st', e.cls || e.status);
        g2.style.setProperty('--ec', e.rel ? meta[1] : e.cls === 'ins' ? '#f2c230' : 'var(--mute)');
        g2.classList.toggle('named', few);
        if (e.rel) { var tx = g2.querySelector('.lab text'), rc = g2.querySelector('.lab rect'), lw = textW(meta[0]) * 0.86 + 14; tx.textContent = meta[0]; rc.setAttribute('x', -lw / 2); rc.setAttribute('width', lw); }
        if (e.status === 'suggested') { g2.setAttribute('tabindex', '0'); g2.setAttribute('role', 'button'); g2.setAttribute('aria-label', '待确认的关联：' + s.byId[e.a].title + ' ' + meta[0] + ' ' + s.byId[e.b].title); }
        else { g2.removeAttribute('tabindex'); g2.removeAttribute('role'); }
      });
      Array.prototype.slice.call(gE.children).forEach(function (g) { if (!keepE[g.getAttribute('data-id')]) g.remove(); });
      var empty = view.querySelector('.st-empty'); empty.hidden = s.nodes.length > 0; if (!s.nodes.length) empty.innerHTML = emptyHtml();
      position();
    }
    function curve(p, q, bend) {
      var dx = q.x - p.x, dy = q.y - p.y, len = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.min(46, len * 0.16) * (bend % 2 ? 1 : -1) * Math.ceil(bend / 2);
      var mx = (p.x + q.x) / 2 - dy / len * k, my = (p.y + q.y) / 2 + dx / len * k;
      return { d: 'M' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + q.x.toFixed(1) + ' ' + q.y.toFixed(1), x: (p.x + q.x) / 4 + mx / 2, y: (p.y + q.y) / 4 + my / 2 };
    }
    function position() {
      if (!gN) return;
      s.nodes.forEach(function (n) { if (n.el) n.el.setAttribute('transform', 'translate(' + n.x.toFixed(1) + ',' + n.y.toFixed(1) + ')'); });
      s.edges.forEach(function (e) {
        if (!e.el) return;
        var c = curve(s.byId[e.a], s.byId[e.b], e.bend || 1), ch = e.el.children;
        ch[0].setAttribute('d', c.d); ch[1].setAttribute('d', c.d);
        if (ch[2]) ch[2].setAttribute('transform', 'translate(' + c.x.toFixed(1) + ',' + c.y.toFixed(1) + ')');
      });
      if (s.sel && !pop.hidden) placePop();
    }
    function paintWeb() {
      if (!gN) return;
      var fe = s.focus && s.edges.filter(function (e) { return e.id === s.focus; })[0], lit = null;
      if (fe) { lit = {}; lit[fe.a] = lit[fe.b] = 1; }
      else if (s.card && s.card.kind === 'insight' && s.byId[s.card.id]) { lit = {}; lit[s.card.id] = 1; (s.byId[s.card.id].doc.supportingNodeIds || []).forEach(function (id) { lit[id] = 1; }); }
      else if (s.sel && s.byId[s.sel]) { lit = {}; lit[s.sel] = 1; s.edges.forEach(function (e) { if (e.a === s.sel) lit[e.b] = 1; if (e.b === s.sel) lit[e.a] = 1; }); }
      s.nodes.forEach(function (n) { if (!n.el) return; var c = n.el.classList; c.toggle('dim', !!lit && !lit[n.id]); c.toggle('sel', s.sel === n.id); });
      s.edges.forEach(function (e) { if (!e.el) return; var c = e.el.classList; c.toggle('dim', !!lit && !(lit[e.a] && lit[e.b])); c.toggle('focus', s.focus === e.id); c.toggle('wait', e.status === 'suggested'); });
    }
    function pulse(n) {
      if (reduce || !n || !n.el || !n.el.animate) return;
      n.el.querySelector('.halo').animate([{ opacity: 0.5, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.35)' }], { duration: 650, easing: EASE });
    }
    function waiting() { return s.edges.filter(function (e) { return e.status === 'suggested'; }).sort(function (a, b) { return (b.rel.confidence || 0) - (a.rel.confidence || 0); }); }
    function focusEdge(id) {
      closeCard(true); s.focus = id; s.sel = null; pop.hidden = true;
      var e = s.edges.filter(function (x) { return x.id === id; })[0]; if (!e) { paintWeb(); paintTools(); return; }
      var r = e.rel, a = s.byId[e.a], b = s.byId[e.b], meta = REL[e.type] || REL.related, list = waiting(), at = list.indexOf(e);
      var q = (r.evidence || []).filter(function (x) { return x.quote; })[0];
      showCard({ kind: 'link', id: id }, '<div class="st-pair">' + chip(a, 16) + '<span class="st-rel" style="--ec:' + meta[1] + '"><b>' + meta[0] + '</b></span>' + chip(b, 16) + '</div>' +
        '<p class="st-why">' + esc(r.explanation || '') + '</p>' + (q ? '<blockquote>' + esc(q.quote) + '</blockquote>' : '<p class="st-sub">没有可以逐字核对的出处，需要你自己判断。</p>') +
        '<div class="st-sure" title="把握 ' + Math.round((r.confidence || 0) * 100) + '%"><i style="transform:scaleX(' + (r.confidence || 0) + ')"></i></div>' +
        '<div class="st-acts"><button type="button" class="st-big no" data-do="reject" aria-label="不是，否决这条关联">' + icon(IC.no) + '</button>' +
        '<span class="st-dots">' + list.slice(0, 14).map(function (x, i) { return '<i' + (i === at ? ' class="on"' : '') + '></i>'; }).join('') + '<small>' + (r.engine === 'example' ? '案例里写好的建议' : r.engine === 'local' ? '这台设备找到的' : 'AI 的推断') + '</small></span>' +
        '<button type="button" class="st-big yes" data-do="confirm" aria-label="是，确认这条关联">' + icon(IC.yes) + '</button></div>');
      paintWeb(); paintTools();
    }
    function chip(n, len, sm) { return '<button type="button" class="st-chip' + (sm ? ' sm' : '') + '" data-do="' + (sm ? 'lit' : 'open') + '" data-id="' + esc(n.id) + '" style="--nc:' + n.color + '"><i></i>' + esc(short(n.title, len)) + '</button>'; }
    function drawLine(path) { if (reduce || !path || !path.animate || !path.getTotalLength) return; var L = path.getTotalLength(); path.animate([{ strokeDasharray: L + ' ' + L, strokeDashoffset: L }, { strokeDasharray: L + ' ' + L, strokeDashoffset: 0 }], { duration: 460, easing: EASE }); }
    function decide(to) {
      var e = s.edges.filter(function (x) { return x.id === s.focus; })[0]; if (!e || s.busy) return;
      s.busy = true;
      var list = waiting(), next = list[(list.indexOf(e) + 1) % list.length];
      K.decide(store, e.id, to).then(function (w) {
        if (!w.ok) { host.toast('没有保存：' + w.error); return; }
        if (to === 'confirmed') { e.status = 'confirmed'; e.el.setAttribute('data-st', 'confirmed'); e.el.classList.remove('wait'); drawLine(e.el.querySelector('.ln')); pulse(s.byId[e.a]); pulse(s.byId[e.b]); }
        else e.el.classList.add('gone');
        return new Promise(function (ok) { setTimeout(ok, reduce ? 0 : 460); });
      }, function (err) { host.toast('没有保存：' + (err && err.message || err)); }).then(function () {
        s.busy = false; s.focus = null;
        return load().then(function () {
          var still = next && next !== e && s.edges.filter(function (x) { return x.id === next.id && x.status === 'suggested'; })[0];
          if (still && s.mode === 'links') focusEdge(still.id); else { closeCard(); if (!waiting().length) host.toast('这些关联都看完了'); }
        });
      });
    }
    function runScan() {
      if (s.busy) return;
      var sc = view.querySelector('.st-scan'); s.busy = true; if (sc) sc.hidden = false; paintTools();
      var o = host.opts(), before = waiting().length;
      K.suggest(store, { transport: o.transport, local: o.local }).then(function (rep) {
        host.toast(rep.suggested.length ? '找到 ' + rep.suggested.length + ' 条可能的关联，流动的虚线就是' : rep.status === 'failed' ? '没有找成功' + (rep.errors[0] ? '：' + rep.errors[0] : '') : '这次没有找到新的关联');
      }, function (e) { host.toast(e && e.code === 'ai-not-allowed' ? '还没有允许使用 Minest AI（在“权限”里打开），或者改用本机查找' : '没有找成功：' + (e && e.message || e)); })
        .then(function () { s.busy = false; if (sc) sc.hidden = true; return load(); }).then(function () { if (waiting().length > before) heat(0.5); });
    }
    // a link made by hand: the ring of kinds opens where the line was dropped
    function petals(from, to) {
      var box = view.querySelector('.st-petals'); if (!box) return;
      var x = Math.max(110, Math.min(s.w - 110, to.x)), y = Math.max(104, Math.min(s.h - 104, to.y));
      box.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      box.innerHTML = '<span class="pt-mid">' + esc(short(from.title, 6)) + '<br>和它是…</span>' + HAND.map(function (t, i) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / HAND.length;
        return '<button type="button" data-do="tie" data-t="' + t + '" style="--ec:' + REL[t][1] + ';--x:' + Math.round(Math.cos(a) * 80) + 'px;--y:' + Math.round(Math.sin(a) * 80) + 'px;--d:' + i * 22 + 'ms">' + REL[t][0] + '</button>';
      }).join('');
      box.hidden = false; s.plug = { from: from.id, to: to.id }; el.classList.add('tying');
      requestAnimationFrame(function () { box.classList.add('in'); });
    }
    function closePetals() { var box = view.querySelector('.st-petals'); if (box) { box.classList.remove('in'); box.hidden = true; } s.plug = null; if (el) el.classList.remove('tying'); if (gX) gX.innerHTML = ''; }
    function tie(type) {
      var p = s.plug; if (!p) return; closePetals();
      var from = p.from, to = p.to; if (SYM[type] && to < from) { from = p.to; to = p.from; }
      var id = M.relationId(from, type, to);
      store.get('relation', id).then(function (cur) {
        var doc = Object.assign({}, cur || {}, { id: id, from: from, to: to, type: type, origin: cur ? cur.origin : 'user', status: 'confirmed', decidedAt: Date.now() });
        if (!cur) doc.explanation = '你自己连的线。';
        return store.put('relation', doc, { baseRev: cur ? cur.rev : 0, reason: cur ? '确认关联' : '手动连线' });
      }).then(function (w) {
        if (!w.ok) return host.toast('没有连上：' + w.error);
        host.toast(w.noop ? '这条线已经有了' : '连上了：' + REL[type][0]);
        return load().then(function () { var e = s.edges.filter(function (x) { return x.id === id; })[0]; if (e && e.el) { drawLine(e.el.querySelector('.ln')); pulse(s.byId[e.a]); pulse(s.byId[e.b]); } });
      }, function (e) { host.toast('没有连上：' + (e && e.message || e)); });
    }
    function bindWeb() {
      var drag = null;
      el.addEventListener('pointerdown', function (e) {
        var g = e.target.closest && e.target.closest('.st-n'); if (!g) return;
        var n = s.byId[g.getAttribute('data-id')]; if (!n) return;
        var box = el.getBoundingClientRect(), plug = !!e.target.closest('.plug');
        drag = { n: n, x0: e.clientX, y0: e.clientY, moved: false, ox: n.x - (e.clientX - box.left), oy: n.y - (e.clientY - box.top), box: box, plug: plug };
        if (plug) { closePetals(); drag.line = svg('path', { 'class': 'st-rubber' }); gX.appendChild(drag.line); }
        try { el.setPointerCapture(e.pointerId); } catch (x) {}
      });
      el.addEventListener('pointermove', function (e) {
        if (!drag) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;
        drag.moved = true;
        var px = e.clientX - drag.box.left, py = e.clientY - drag.box.top;
        if (drag.plug) {
          drag.line.setAttribute('d', 'M' + drag.n.x + ' ' + drag.n.y + 'L' + px + ' ' + py);
          var over = hit(px, py, drag.n.id);
          if (over !== drag.over) { if (drag.over) drag.over.el.classList.remove('drop'); if (over) over.el.classList.add('drop'); drag.over = over; }
          return;
        }
        drag.n.held = true;
        drag.n.x = Math.max(drag.n.hw + 4, Math.min(s.w - drag.n.hw - 4, px + drag.ox)); drag.n.y = Math.max(20, Math.min(s.h - 20, py + drag.oy));
        heat(0.3); position();
      });
      var up = function (e) {
        if (!drag) return;
        var d = drag; drag = null; d.n.held = false;
        try { el.releasePointerCapture(e.pointerId); } catch (x) {}
        if (d.plug) {
          if (d.over) { d.over.el.classList.remove('drop'); d.line.setAttribute('d', 'M' + d.n.x + ' ' + d.n.y + 'L' + d.over.x + ' ' + d.over.y); petals(d.n, d.over); }
          else { gX.innerHTML = ''; if (!d.moved) host.toast('按住 ＋ 拖到另一块上，就能自己连一条线'); }
          return;
        }
        if (!d.moved) tap(d.n.id); else heat(0.25);
      };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('click', function (e) {
        var g = e.target.closest && e.target.closest('.st-e');
        if (g && g.getAttribute('data-st') === 'suggested') return focusEdge(g.getAttribute('data-id'));
        if (!e.target.closest('.st-n')) { if (s.plug) closePetals(); if (s.sel || (s.card && s.card.kind === 'link')) { s.sel = null; pop.hidden = true; closeCard(); } }
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && s.plug) return closePetals();
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var g = e.target.closest && e.target.closest('.st-n, .st-e'); if (!g) return;
        e.preventDefault();
        if (g.classList.contains('st-n')) tap(g.getAttribute('data-id')); else if (g.getAttribute('data-st') === 'suggested') focusEdge(g.getAttribute('data-id'));
      });
    }
    function hit(x, y, not) { var best = null; s.nodes.forEach(function (n) { if (n.id !== not && Math.abs(x - n.x) < n.hw + 8 && Math.abs(y - n.y) < 24) best = n; }); return best; }
    function tap(id) {
      var n = s.byId[id]; if (!n) return;
      if (s.sel === id) { s.sel = null; pop.hidden = true; return paintWeb(); }
      if (n.kind === 'insight') return showInsight(id);
      closeCard(true); s.sel = id;
      pop.innerHTML = '<b>' + esc(short(n.title, 22)) + '</b><span>' + KIND[n.kind] + (n.state ? ' · ' + (STATE[n.state] || n.state) : '') + '</span><button type="button" class="lk-btn" data-do="open" data-id="' + esc(id) + '">打开</button>';
      pop.hidden = false; placePop(); paintWeb();
    }
    function placePop() { var n = s.byId[s.sel]; if (!n) { pop.hidden = true; return; } pop.style.transform = 'translate(' + Math.round(Math.min(s.w - 190, Math.max(8, n.x - 90))) + 'px,' + Math.round(n.y > s.h - 130 ? n.y - 112 : n.y + 26) + 'px)'; }

    // ================================================================== 时间: one line per thing
    var tl = null;
    function X(t) { return (t - s.t0) / (s.t1 - s.t0); }
    function drawTime() {
      var box = view.querySelector('.tl'); if (!box) return;
      if (!s.nodes.length) { box.innerHTML = '<div class="st-empty">' + emptyHtml() + '</div>'; tl = null; return; }
      var rows = s.nodes.slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).slice(0, MAX_ROWS), idx = {};
      rows.forEach(function (n, i) { idx[n.id] = i; });
      var pct = function (t) { return (X(t) * 100).toFixed(2) + '%'; };
      var html = rows.map(function (n, i) {
        var ev = events(n).slice().sort(function (a, b) { return a.rev - b.rev; }), segs = [], cur = { from: n.at, state: n.kind === 'page' ? '' : (ev[0] && ev[0].state) || n.state };
        ev.forEach(function (e) { if (e.rev > 1 && (e.state || '') !== cur.state && (e.state || n.kind === 'page')) { cur.to = e.at; segs.push(cur); cur = { from: e.at, state: e.state || '' }; } });
        cur.to = s.t1; segs.push(cur);
        return '<div class="tl-row" data-id="' + esc(n.id) + '" style="--nc:' + n.color + ';--i:' + i + '"><button type="button" class="tl-name" data-do="open" data-id="' + esc(n.id) + '" title="' + esc(n.title) + '">' + icon(IC[n.kind]) + '<span>' + esc(n.title) + '</span></button>' +
          '<div class="tl-lane">' + segs.map(function (g) { return '<i class="seg s-' + (g.state || 'none') + '" style="left:' + pct(g.from) + ';width:' + ((X(g.to) - X(g.from)) * 100).toFixed(2) + '%"' + (g.state ? ' title="' + (STATE[g.state] || g.state) + '"' : '') + '></i>'; }).join('') +
          '<u style="left:' + pct(n.at) + '"></u>' +
          ev.filter(function (e) { return e.rev > 1; }).map(function (e) { return '<button type="button" class="mk" data-do="mark" data-id="' + esc(n.id) + '" data-rev="' + e.rev + '" style="left:' + pct(e.at) + '" aria-label="第 ' + e.rev + ' 版，' + clock(e.at) + '"></button>'; }).join('') +
          '</div></div>';
      }).join('');
      // where two things were linked: a bar from one line to the other, at the moment it was made
      var ties = s.edges.filter(function (e) { return e.rel && idx[e.a] != null && idx[e.b] != null && e.at; }).map(function (e) {
        var a = Math.min(idx[e.a], idx[e.b]), b = Math.max(idx[e.a], idx[e.b]), meta = REL[e.type] || REL.related;
        return '<i class="tie ' + e.status + '" data-at="' + e.at + '" style="--ec:' + meta[1] + ';left:' + pct(e.at) + ';top:calc(' + a + ' * var(--rh) + var(--rh) / 2);height:calc(' + (b - a) + ' * var(--rh))" title="' + esc(s.byId[e.a].title + ' ' + meta[0] + ' ' + s.byId[e.b].title + (e.status === 'suggested' ? '（待确认）' : '')) + '"></i>';
      }).join('');
      var days = [], d0 = new Date(s.t0); d0.setHours(0, 0, 0, 0);
      for (var t = d0.getTime() + 86400000, k = 0; t < s.t1 && k < 40; t += 86400000, k++) days.push(t);
      var every = Math.ceil(days.length / Math.max(2, Math.floor((s.w - (s.w < 560 ? 120 : 184)) / 76))) || 1;
      box.innerHTML = '<div class="tl-scroll"><div class="tl-axis"><span class="tl-corner"></span><div class="tl-days">' + days.map(function (t, i) { return '<b style="left:' + pct(t) + '"' + (i % every ? ' class="minor"' : '') + '>' + (i % every ? '' : day(t)) + '</b>'; }).join('') + '</div></div>' +
        '<div class="tl-rows">' + html + '<div class="tl-over"><div class="tl-ties">' + ties + '</div><div class="tl-veil"></div><div class="tl-hand"><span></span></div></div></div></div>' +
        '<p class="tl-key"><i class="seg s-none"></i>写下<i class="seg s-Proposed"></i>提议中<i class="seg s-Confirmed"></i>已确认<i class="seg s-Superseded"></i>被取代<i class="seg s-Rejected"></i>已否决<b class="mk"></b>改过一次<i class="tie confirmed"></i>连上了' +
        (s.nodes.length > MAX_ROWS ? '<span>只画了最早的 ' + MAX_ROWS + ' 条</span>' : '') + '</p>';
      tl = { over: box.querySelector('.tl-over'), hand: box.querySelector('.tl-hand'), veil: box.querySelector('.tl-veil'), label: box.querySelector('.tl-hand span'), rows: rows,
        rowEls: Array.prototype.slice.call(box.querySelectorAll('.tl-row')), ties: Array.prototype.slice.call(box.querySelectorAll('.tie')) };
      var grab = false, set = function (e) { var r = tl.over.getBoundingClientRect(); setT(s.t0 + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (s.t1 - s.t0), true); };
      tl.over.addEventListener('pointerdown', function (e) { if (e.target.closest('.mk')) return; grab = true; stopPlay(); try { tl.over.setPointerCapture(e.pointerId); } catch (x) {} set(e); });
      tl.over.addEventListener('pointermove', function (e) { if (grab) set(e); });
      var end = function () { grab = false; }; tl.over.addEventListener('pointerup', end); tl.over.addEventListener('pointercancel', end);
      setT(s.T, false);
    }
    // the hand of time: everything to its right has not happened yet
    function setT(t, fromHand) {
      s.T = Math.max(s.t0, Math.min(s.t1, t));
      if (!tl) return;
      var x = X(s.T) * 100, now = s.T >= s.tEnd;
      tl.hand.style.left = x + '%'; tl.veil.style.left = x + '%';
      var last = null;
      tl.rows.forEach(function (n, i) {
        var born = (n.at || 0) <= s.T; tl.rowEls[i].classList.toggle('unborn', !born);
        if (born && (!last || n.at > last.t)) last = { t: n.at, text: '写下“' + short(n.title, 10) + '”' };
        events(n).forEach(function (e, j, all) { if (e.rev > 1 && e.at <= s.T && (!last || e.at > last.t)) last = { t: e.at, text: '“' + short(n.title, 8) + '”' + (e.state && (!all[j - 1] || all[j - 1].state !== e.state) ? (STATE[e.state] || e.state) : '改了一次') }; });
      });
      tl.ties.forEach(function (i) { i.classList.toggle('unborn', +i.getAttribute('data-at') > s.T); });
      tl.label.innerHTML = '<b>' + (now ? '现在' : clock(s.T)) + '</b>' + (last && !now ? '<small>' + esc(last.text) + '</small>' : '');
      tl.label.classList.toggle('flip', x > 62);
      if (fromHand) { var w = tools.querySelector('.st-when'); if (w) w.textContent = now ? '现在' : clock(s.T); }
    }
    function stopPlay() { if (s.playing) { cancelAnimationFrame(s.playing); s.playing = 0; } }
    function play(fromStart) {
      if (s.playing) { stopPlay(); return paintTools(); }
      var from = fromStart || s.T >= s.tEnd ? s.t0 : s.T, dur = 9000 * (s.tEnd - from) / (s.tEnd - s.t0 || 1), t0 = 0;
      if (reduce) { setT(s.tEnd, true); return paintTools(); }
      var step = function (now) {
        if (s.dead || s.mode !== 'time') { s.playing = 0; return; }
        if (!t0) t0 = now;
        var k = Math.min(1, (now - t0) / Math.max(400, dur));
        setT(from + (s.tEnd - from) * k, true);
        if (k < 1) s.playing = requestAnimationFrame(step); else { s.playing = 0; paintTools(); }
      };
      s.playing = requestAnimationFrame(step); paintTools();
    }
    function showMark(id, rev, at) {
      var n = s.byId[id]; if (!n) return;
      store.versions(n.kind, id).then(function (vs) {
        var v = vs.filter(function (x) { return x.rev === rev; })[0], who = v && /^user:/.test(v.by) ? '你' : v && /^agent:/.test(v.by) ? '自动整理' : '';
        var r = at.getBoundingClientRect(), b = scene.getBoundingClientRect();
        pop.innerHTML = '<b>' + esc(short(n.title, 18)) + ' · 第 ' + rev + ' 版</b><span>' + (v ? esc(clock(v.at)) + (who ? ' · ' + who : '') : '这一版的内容不在这台设备上') + '</span>' + (v && v.reason ? '<p>' + esc(v.reason) + '</p>' : '') +
          '<button type="button" class="lk-btn" data-do="open" data-id="' + esc(id) + '">打开</button>';
        pop.hidden = false; s.sel = null;
        pop.style.transform = 'translate(' + Math.round(Math.max(8, Math.min(b.width - 196, r.left - b.left - 90))) + 'px,' + Math.round(r.top - b.top + (r.top - b.top > b.height - 150 ? -120 : 22)) + 'px)';
      });
    }

    // ================================================================== 综合: the workbench
    function drawBench() {
      var box = view.querySelector('.wb'); if (!box) return;
      if (!s.nodes.length) { box.innerHTML = '<div class="st-empty">' + emptyHtml() + '</div>'; return; }
      var tile = function (n) {
        var out = s.picks.indexOf(n.id) >= 0, ins = n.kind === 'insight';
        return '<button type="button" class="wb-tile' + (out ? ' out' : '') + '" data-id="' + esc(n.id) + '" data-kind="' + n.kind + '" data-state="' + esc(n.state || '') + '" style="--nc:' + n.color + '"' + (out ? ' aria-pressed="true"' : '') + '>' +
          '<i>' + icon(IC[n.kind]) + '</i><b>' + esc(short(n.title, 20)) + '</b><small>' + (ins ? (STATE[n.state] || n.state) : n.kind === 'decision' ? (STATE[n.state] || n.state) : n.n ? n.n + ' 条说法' : '还没有说法') + '</small></button>';
      };
      var things = s.nodes.filter(function (n) { return n.kind !== 'insight'; }), made = s.nodes.filter(function (n) { return n.kind === 'insight'; });
      var k = s.picks.length;
      box.innerHTML = '<div class="wb-shelf">' + (made.length ? '<div class="wb-made">' + made.map(tile).join('') + '</div>' : '') + '<div class="wb-things">' + things.map(tile).join('') + '</div></div>' +
        '<div class="wb-table"><svg class="wb-lines" aria-hidden="true"></svg><div class="wb-ring"></div>' +
        s.picks.map(function (id, i) { var n = s.byId[id]; return '<button type="button" class="wb-pick" data-id="' + esc(id) + '" style="--nc:' + n.color + ';--i:' + i + '" aria-label="拿回去：' + esc(n.title) + '"><i>' + icon(IC[n.kind]) + '</i><b>' + esc(short(n.title, 9)) + '</b></button>'; }).join('') +
        '<button type="button" class="wb-go" data-do="synth"' + (k < 2 || s.busy ? ' disabled' : '') + '>' + icon(IC.synth) + '<span>' + (k < 2 ? '放进 ' + (2 - k) + ' 张' : (SYNTH.filter(function (m) { return m[0] === s.synth; })[0] || SYNTH[0])[1]) + '</span></button>' +
        (k ? '' : '<p class="wb-hint">把左边的卡片拖进这个圈，或者点一下</p>') + '</div>';
      seat();
      if (!box.__bound) { box.__bound = true; bindBench(box); }
    }
    // the picked cards sit round the ring; a line ties each to the middle
    function seat() {
      var table = view.querySelector('.wb-table'); if (!table) return;
      var r = table.getBoundingClientRect(), R = Math.min(r.width, r.height) * 0.36, k = s.picks.length, lines = '';
      Array.prototype.forEach.call(table.querySelectorAll('.wb-pick'), function (b, i) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / Math.max(k, 1), x = Math.cos(a) * R * (r.width > r.height ? 1.25 : 1), y = Math.sin(a) * R;
        b.style.setProperty('--x', Math.round(x) + 'px'); b.style.setProperty('--y', Math.round(y) + 'px');
        lines += '<line x1="' + (r.width / 2 + x) + '" y1="' + (r.height / 2 + y) + '" x2="' + r.width / 2 + '" y2="' + r.height / 2 + '"/>';
      });
      var sv = table.querySelector('.wb-lines'); sv.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height); sv.innerHTML = lines;
      table.querySelector('.wb-ring').style.setProperty('--r', Math.round(R) + 'px');
    }
    function pick(id) {
      var n = s.byId[id], i = s.picks.indexOf(id); if (!n || s.busy) return;
      if (i >= 0) s.picks.splice(i, 1);
      else {
        if (n.kind === 'insight' && n.state !== 'Reviewed' && n.state !== 'Confirmed') return showInsight(id);
        if (s.picks.length >= Y.MAX_NODES) return host.toast('一次最多放 ' + Y.MAX_NODES + ' 张');
        s.picks.push(id);
      }
      closeCard(true); drawBench(); paintTools();
    }
    function bindBench(box) {
      var d = null, tbl = function () { return box.querySelector('.wb-table'); };
      box.addEventListener('pointerdown', function (e) {
        var t = e.target.closest('.wb-tile'); if (!t || t.classList.contains('out') || s.busy) return;
        d = { t: t, id: t.getAttribute('data-id'), x: e.clientX, y: e.clientY, pid: e.pointerId };
      });
      box.addEventListener('pointermove', function (e) {
        if (!d) return;
        if (!d.ghost) {
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return;
          var r = d.t.getBoundingClientRect();
          d.ghost = d.t.cloneNode(true); d.ghost.className = 'wb-tile wb-ghost'; d.ghost.style.width = r.width + 'px'; d.ghost.style.left = r.left + 'px'; d.ghost.style.top = r.top + 'px';
          document.body.appendChild(d.ghost); d.t.classList.add('lifted'); d.ox = r.left - d.x; d.oy = r.top - d.y;
          try { box.setPointerCapture(d.pid); } catch (x) {}
        }
        d.ghost.style.transform = 'translate(' + (e.clientX - d.x) + 'px,' + (e.clientY - d.y) + 'px) rotate(-3deg) scale(1.04)';
        var table = tbl(), tr = table.getBoundingClientRect(), over = e.clientX > tr.left && e.clientX < tr.right && e.clientY > tr.top && e.clientY < tr.bottom;
        table.classList.toggle('over', over); d.over = over;
      });
      var up = function (e) {
        if (!d) return; var was = d; d = null;
        var table = tbl(); if (table) table.classList.remove('over');
        if (was.ghost) { was.ghost.remove(); was.t.classList.remove('lifted'); if (was.over) pick(was.id); was.t.setAttribute('data-dragged', '1'); setTimeout(function () { was.t.removeAttribute('data-dragged'); }, 50); }
      };
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      box.addEventListener('click', function (e) {
        var t = e.target.closest('.wb-tile'); if (t && !t.getAttribute('data-dragged')) return t.getAttribute('data-kind') === 'insight' && !t.classList.contains('out') ? showInsight(t.getAttribute('data-id')) : pick(t.getAttribute('data-id'));
        var p = e.target.closest('.wb-pick'); if (p) pick(p.getAttribute('data-id'));
      });
    }
    function runSynth() {
      if (s.busy || s.picks.length < 2) return;
      s.busy = true; closeCard(true); paintTools();
      var table = view.querySelector('.wb-table'), go = table && table.querySelector('.wb-go');
      if (table) table.classList.add('fuse'); if (go) go.disabled = true;
      var o = host.opts(), t0 = Date.now();
      Y.synthesize(store, s.picks.slice(), s.synth, { transport: o.transport, local: o.local }).then(function (res) {
        return new Promise(function (ok) { setTimeout(function () { ok(res); }, Math.max(0, (reduce ? 0 : 900) - (Date.now() - t0))); });
      }).then(function (res) {
        s.picks = []; s.busy = false;
        return load().then(function () { showInsight(res.doc.id, true); });
      }, function (e) {
        s.busy = false; if (table) table.classList.remove('fuse'); drawBench();
        if (e && e.id && s.byId[e.id]) { host.toast(e.message); showInsight(e.id); }
        else host.toast(e && e.code === 'ai-not-allowed' ? '还没有允许使用 Minest AI（在“权限”里打开），或者改用本机综合' : '没有综合成功：' + (e && e.message || e));
      }).then(function () { s.busy = false; paintTools(); });
    }

    // ================================================================== the insight card, the tools, the card and the label
    function showInsight(id, born) {
      var n = s.byId[id]; if (!n) return;
      var d = n.doc, st = d.status;
      s.focus = null; s.sel = null; pop.hidden = true;
      var pts = (d.points || []).map(function (p) {
        return '<li class="' + (p.kind === 'supported' ? (p.basis === 'inference' ? 'soft' : 'solid') : 'hollow') + '"><i></i><div><p>' + esc(p.text) + '</p><span>' +
          (p.kind === 'supported' ? (p.nodeIds || []).map(function (x) { return s.byId[x] ? chip(s.byId[x], 9, true) : ''; }).join('') : '<em>假设，没有依据</em>') + '</span></div></li>';
      }).join('');
      var b = function (act, label, cls) { return '<button type="button" class="lk-btn' + (cls ? ' ' + cls : '') + '" data-do="' + act + '">' + label + '</button>'; };
      var ok = st === 'Reviewed' || st === 'Confirmed';
      var acts = (st === 'Draft' ? b('ins-Rejected', '否决', 'ghost') + b('ins-Reviewed', '审阅过了', 'ghost') + b('ins-Confirmed', '确认') : st === 'Reviewed' ? b('ins-Rejected', '否决', 'ghost') + b('ins-Confirmed', '确认') : '') +
        (ok && s.mode === 'synth' && s.picks.indexOf(id) < 0 ? b('ins-use', '放进圈里', 'ghost') : '');
      showCard({ kind: 'insight', id: id }, '<div class="st-ih"><span class="st-state ' + st + '">' + (STATE[st] || st) + '</span><span class="st-sub">' + (st === 'Confirmed' ? '你确认的洞察' : '推断，不是事实') + '</span><span class="sp"></span>' +
        '<button type="button" class="st-x" data-do="close" aria-label="关上">' + icon(IC.no) + '</button></div>' +
        '<h3>' + esc(d.title) + '</h3><p class="st-core">' + esc(d.insight || '') + '</p>' + (pts ? '<ul class="st-pts">' + pts + '</ul>' : '') +
        '<div class="st-legend"><span><i class="solid"></i>有依据</span><span><i class="hollow"></i>假设</span></div>' +
        '<div class="st-acts row"><button type="button" class="lk-btn ghost" data-do="open" data-id="' + esc(id) + '">' + icon(IC.open) + '完整的卡</button><span class="sp"></span>' + acts + '</div>', 'wide' + (born ? ' born' : ''));
      if (s.mode === 'links') paintWeb();
    }
    function setInsight(status) {
      var id = s.card && s.card.id; if (!id) return;
      if (status === 'use') { closeCard(true); return pick(id); }
      Y.setStatus(store, id, status).then(function (w) {
        if (!w.ok) return host.toast('没有保存：' + w.error);
        host.toast(status === 'Confirmed' ? '已确认。AI 不能再修改它' : status === 'Reviewed' ? '已标为审阅过' : '已否决，内容不变就不会再生成');
        return load().then(function () { if (status === 'Rejected') closeCard(); else showInsight(id); });
      }, function (e) { host.toast('没有保存：' + (e && e.message || e)); });
    }
    function paintTools() {
      var h = '';
      if (s.mode === 'links') {
        var w = waiting().length, done = s.edges.filter(function (e) { return e.rel && e.status === 'confirmed'; }).length;
        h = '<span class="st-count"><i class="dash"></i><b>' + w + '</b> 条待确认</span><span class="st-count"><i class="solid"></i><b>' + done + '</b> 条已连上</span>' +
          '<span class="st-hint tip">' + icon(IC.plus) + '从一块的 ＋ 拖到另一块，自己连线</span><span class="sp"></span>' +
          (w ? '<button type="button" class="lk-btn" data-do="next">' + (s.focus ? '下一条' : '逐条看') + '</button>' : '') +
          '<button type="button" class="lk-btn ghost" data-do="scan"' + (s.busy || s.nodes.length < 2 ? ' disabled' : '') + '>' + icon(IC.scan) + (s.busy ? '正在找…' : '找关联') + '</button>';
      } else if (s.mode === 'time') {
        h = s.tEnd > s.t0 && s.nodes.length ? '<button type="button" class="st-round" data-do="play" aria-label="' + (s.playing ? '暂停' : '从头播放') + '">' + icon(s.playing ? IC.pause : IC.play) + '</button>' +
          '<span class="st-when">' + (s.T >= s.tEnd ? '现在' : clock(s.T)) + '</span><span class="st-hint">拖动图上的指针回到过去；点线上的小刻度，看那一次为什么改</span><span class="sp"></span>' +
          '<button type="button" class="lk-btn ghost" data-do="now">回到现在</button>' : '<span class="st-hint">写下或修改内容之后，这里会长出一条条时间线。</span>';
      } else if (SC && SC.is(s.mode)) {
        h = '<span class="st-hint">' + { clusters: '连在一起的页自己成一组', conflicts: '一句肯定、一句否定的说法', outline: '知识页排成的树：谁属于谁', coverage: '大纲的每个要点，其他资料讲到了没有', glossary: '知识页里定义过的词', review: '把说法挖掉一个词，隔几天再问你', dups: '不同的页里说了两遍的话' }[s.mode] + ' · 在这台设备上算，不联网</span>';
      } else {
        h = '<div class="st-seg" role="group" aria-label="怎么综合">' + SYNTH.map(function (m) { return '<button type="button" data-do="smode" data-v="' + m[0] + '" aria-pressed="' + (s.synth === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div>' +
          '<span class="st-hint">' + (s.picks.length ? '圈里有 ' + s.picks.length + ' 张，点圈里的卡片可以拿回去' : '选 2 到 ' + Y.MAX_NODES + ' 张卡片') + '</span><span class="sp"></span>' +
          (s.picks.length ? '<button type="button" class="lk-btn ghost" data-do="clear">清空</button>' : '');
      }
      if (s.more) h += '<button type="button" class="st-more" data-do="graph" title="打开完整图谱">' + icon(IC.graph) + '还有 ' + s.more + ' 个没画</button>';
      tools.innerHTML = h;
    }
    function showCard(what, html, cls) {
      s.card = what; card.className = 'st-card' + (cls ? ' ' + cls : ''); card.innerHTML = html; card.hidden = false;
      requestAnimationFrame(function () { card.classList.add('in'); });
    }
    function closeCard(quiet) { s.card = null; s.focus = null; card.classList.remove('in'); card.hidden = true; if (!quiet) { if (s.mode === 'links') paintWeb(); paintTools(); } }

    root.addEventListener('click', function (e) {
      var m = e.target.closest('.st-modes button'); if (m) return setMode(m.getAttribute('data-mode'));
      var b = e.target.closest('[data-do]'); if (!b) { if (!pop.hidden && !e.target.closest('.st-pop, .st-n')) pop.hidden = true; return; }
      var act = b.getAttribute('data-do'), id = b.getAttribute('data-id');
      if (act === 'open') return host.open(id);
      if (act === 'new') return host.go('new'); if (act === 'import') return host.go('import'); if (act === 'graph') return host.go('graph');
      if (act === 'next') { var list = waiting(), cur = list.filter(function (x) { return x.id === s.focus; })[0]; return focusEdge(list[(list.indexOf(cur) + 1) % list.length].id); }
      if (act === 'scan') return runScan();
      if (act === 'confirm') return decide('confirmed'); if (act === 'reject') return decide('rejected');
      if (act === 'tie') return tie(b.getAttribute('data-t'));
      if (act === 'play') return play();
      if (act === 'now') { stopPlay(); setT(s.tEnd, true); return paintTools(); }
      if (act === 'mark') return showMark(id, +b.getAttribute('data-rev'), b);
      if (act === 'smode') { s.synth = b.getAttribute('data-v'); paintTools(); return drawBench(); }
      if (act === 'clear') { s.picks = []; drawBench(); return paintTools(); }
      if (act === 'synth') return runSynth();
      if (act === 'close') return closeCard();
      if (act === 'lit') { var n = s.byId[id]; if (n) { pulse(n); var t = view.querySelector('.wb-tile[data-id="' + String(id).replace(/["\\]/g, '\\$&') + '"]'); if (t && t.animate && !reduce) t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 300, easing: EASE }); } return; }
      if (act.indexOf('ins-') === 0) return setInsight(act.slice(4));
    });
    function setMode(m) {
      if (m === s.mode) return;
      s.mode = m; s.sel = null; s.focus = null; pop.hidden = true; closeCard(true);
      if (m === 'time') s.T = s.tEnd;
      paint();
      if (m === 'links') heat(0.4);
      if (host.onMode) host.onMode(m);
    }
    function measure() { var r = scene.getBoundingClientRect(); if (r.width < 40) return; s.w = r.width; s.h = r.height; if (el) el.setAttribute('viewBox', '0 0 ' + s.w.toFixed(0) + ' ' + s.h.toFixed(0)); }
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(function () {
      var w = s.w, h = s.h; measure(); if (Math.abs(w - s.w) + Math.abs(h - s.h) < 5) return;
      if (s.mode === 'links' && s.nodes.length) { if (reduce) { for (var k = 0; k < 200; k++) tick(0.4); position(); } else heat(0.5); } else if (s.mode === 'synth') seat();
    }) : null;
    if (ro) ro.observe(scene);
    var t = null, off = store.onChange(function (what) { if (!what || s.busy) return; clearTimeout(t); t = setTimeout(function () { if (!s.dead && !s.busy) load(); }, 180); });
    measure(); load();
    return { destroy: function () { s.dead = true; if (off) off(); if (ro) ro.disconnect(); if (s.raf) cancelAnimationFrame(s.raf); stopPlay(); clearTimeout(t); var g = document.querySelector('.wb-ghost'); if (g) g.remove(); }, mode: function () { return s.mode; }, setMode: setMode };
  }

  // the small drawing on a case's tile
  function art(a) {
    var COL = ['var(--c1)', 'var(--c2)', '#9aa0b8', '#f5a524', 'var(--c3)', '#f2c230'];
    return '<svg viewBox="0 0 100 60" aria-hidden="true">' + a.lines.map(function (l) { var p = a.dots[l[0]], q = a.dots[l[1]]; return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"' + (l[2] ? ' class="d"' : '') + '/>'; }).join('') +
      a.dots.map(function (d) { return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="' + (d[2] === 5 ? 6 : 4.5) + '" fill="' + COL[d[2]] + '"/>'; }).join('') + '</svg>';
  }

  window.MinestLKStage = { create: create, art: art, icon: icon, IC: IC };
})();
