/* Minest 个人知识库 4.0 · 纸面图解 (window.MinestLKPaper)
   An interactive broadsheet & architectural ink plate:
     图 1  Three-layer live architecture diagram (raw/ ⇄ 规则 + Minest 管家 + 你 ⇄ wiki/) with animated ink arrows
     图 2  60fps HiDPI Ink-on-Paper Morphing Plate across 9 lenses (全貌图 + 8 local engines) + non-overlapping Margin Inspector
     图 3  Live append-only log.md terminal + operational narrative
     图 4  Four live telemetry counters */
(function () {
  'use strict';
  var M = window.MinestLKModel, E = window.MinestLKEngines;
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var KIND = { note: '笔记', markdown: 'md', web: '网页', card: '卡片', chat: '对话', pdf: 'pdf' };
  var TYPE_NAME = { concept: '概念', topic: '主题', howto: '方法', project: '项目', person: '人物', event: '事件', note: '笔记' };
  var LINT = { contradiction: '互相矛盾', stale: '来源有新版', missing: '待建页面', unsourced: '缺少出处', duplicate: '同名页面', orphan: '孤立页面', pending: '待你确认' };
  var BOT = { idle: '待命', organize: '八引擎整理中', ingest: '读取拆解中', query: '检索作答中', lint: '巡检核对中' };
  // Editorial ink palette on cream paper
  var REL_INK = {
    part_of: ['属于', '#1e50d8'], topic_point: ['要点', '#0d7490'], derived_from: ['来源于', '#6d28d9'],
    applied_to: ['应用于', '#b45309'], supports: ['支持', '#15803d'], contradicts: ['矛盾', '#c83c28'],
    evolved_from: ['演变自', '#be185d'], related: ['相关', '#475569']
  };
  var INK_PAL = ['#1e50d8', '#6d28d9', '#15803d', '#b45309', '#be185d', '#0f766e', '#c2410c'];
  var LENSES = [
    ['overview', '全貌图'], ['links', '关联'], ['clusters', '归类'], ['outline', '提纲'],
    ['time', '时间'], ['synth', '综合'], ['coverage', '覆盖'], ['conflicts', '矛盾'], ['dups', '查重']
  ];
  var ENG_ORDER = ['links', 'clusters', 'outline', 'time', 'synth', 'coverage', 'conflicts', 'dups'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function short(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function ymd(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function hm(t) { if (!t) return '—'; var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function hexAlpha(hex, a) {
    if (!hex || hex[0] !== '#') return 'rgba(30,80,216,' + a + ')';
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  var FILE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/></svg>';
  var FACE = '<svg viewBox="0 0 48 32" aria-hidden="true"><rect x="2" y="2" width="44" height="28" rx="9" fill="none" stroke="currentColor" stroke-width="3"/><rect class="eye" x="15" y="10" width="5" height="12" rx="2.5" fill="currentColor"/><rect class="eye" x="28" y="10" width="5" height="12" rx="2.5" fill="currentColor"/></svg>';

  function create(root, host) {
    var store = host.store();
    var RULES = (function () { var d = M.defaultSchema(); return [['结构', d.naming], ['规则', d.updateRules.join(' ')], ['引用', d.citation], ['冲突', d.conflicts]]; })();
    var s = {
      dead: false, op: 'idle', busy: false, touring: false, tab: 'index', rule: 0,
      lens: 'overview', w: 720, h: 430, t: 0, t0: 0, raf: 0,
      data: { pages: [], sources: [], relations: [], decisions: [], insights: [], runs: [] },
      hist: {}, log: [], fresh: {}, hits: {}, bad: {}, last: null,
      computed: { clusters: { groups: [], alone: [], umbrellas: [] }, outline: { roots: [], count: 0, placed: 0, maxDepth: 0 }, coverage: { source: null, items: [], groups: [], full: 0, part: 0, none: 0 }, conflicts: [], duplicates: [], temporal: { totalEvents: 0, multiSource: [], multiRev: [], events: [] }, lint: null },
      nodes: [], byId: {}, edges: [], hullData: [], treeLinks: [], radarSegs: [],
      cam: { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1 },
      hover: null, sel: null, synthPicks: [], pipe: {}, pipeMsg: {}, pipeText: '',
      timeT: 1, timePlay: false, tMin: 0, tMax: 1, bursts: []
    };

    root.innerHTML =
      '<article class="pp pp4">' +
        '<header class="pp-head"><span>第二大脑工程 · 个人知识库 5.0</span><span>LLM WIKI · MINEST · 八引擎真写入架构</span><span>卷 05</span></header>' +
        '<h1>会<mark>自己写</mark>的 Wiki</h1>' +
        '<p class="pp-sub">Karpathy 的 LLM Wiki 模式 · 丢进原始资料，八引擎本机自动成库与动态演进图谱</p>' +
        '<div class="pp4-bar">' +
          '<nav class="pp-steps" aria-label="核心三步">' +
            '<button type="button" data-step="ingest" aria-pressed="true"><i>01</i>摄入资料</button>' +
            '<button type="button" data-step="organize" aria-pressed="false"><i>02</i>一键整理</button>' +
            '<button type="button" data-step="lint" aria-pressed="false"><i>03</i>巡检自愈</button>' +
          '</nav>' +
          '<div class="pp4-opts">' +
            (host.runEC ? '<button type="button" class="pp4-tour" data-tour>▶ 用 EC-6 大纲跑一遍全流程</button>' : '') +
            '<label><input type="checkbox" id="pp-autoorg" checked> 摄入后自动整理</label>' +
            '<label><input type="checkbox" id="pp-auto"> 实证自动入库</label>' +
          '</div>' +
        '</div>' +
        /* 图 1: Live Three-Layer Architecture */
        '<figure class="pp-fig">' +
          '<div class="pp-grid">' +
            '<section class="pp-box pp-raw" tabindex="0" aria-label="raw：把文件拖到这里"><h4>raw/<small>你拥有 · 原文</small></h4><ul></ul><p class="pp-foot">只读 · 永不覆盖</p><div class="pp-drop">松手，交给管家读取并整理</div></section>' +
            '<div class="pp-gut l"><i class="ar r" data-a="read">读取</i><i class="ar l" data-a="add">添加</i></div>' +
            '<div class="pp-mid">' +
              '<section class="pp-box pp-rules"><h4>规则<small>SCHEMA</small></h4><div class="pp-tabs"></div><p></p></section>' +
              '<i class="ar d" data-a="rule">遵循</i>' +
              '<section class="pp-bot"><div class="face">' + FACE + '</div><b>Minest 管家</b><span class="state">待命</span></section>' +
              '<i class="ar u" data-a="ask">指令</i>' +
              '<form class="pp-box pp-you"><b>你</b><input type="text" id="pp-in" autocomplete="off" aria-label="粘贴资料、提问或输入指令" placeholder="粘贴笔记回车摄入 · 问号结尾提问 · 输入 lint"><input type="file" id="pp-file" multiple hidden accept=".txt,.md,.markdown,.html,.htm,text/*"><small>策展 · 确认 · 提问</small></form>' +
            '</div>' +
            '<div class="pp-gut r"><i class="ar r" data-a="write">写入</i><i class="ar l" data-a="answer">反馈</i></div>' +
            '<section class="pp-box pp-wiki"><h4>wiki/<small>管家维护</small></h4><div class="pp-wtabs"><button type="button" data-w="index">index.md<small>目录</small></button><button type="button" data-w="log">log.md<small>只追加</small></button></div><div class="pp-tiles"></div><p class="pp-foot">E 概念 · T 主题 · D 决定 · I 洞察</p></section>' +
          '</div>' +
          '<figcaption>图 1. 三层运转架构：raw/ 保存原始资料，管家遵循规则自动写入 wiki/。</figcaption>' +
        '</figure>' +
        /* 图 2: 60fps Ink-on-Paper Morphing Plate + Editorial Margin Inspector */
        '<section class="pp4-plate-wrap">' +
          '<div class="pp4-lenses" role="group" aria-label="图 2 视角">' +
            '<span class="pp4-figname">图 2 · 动态图谱</span>' +
            LENSES.map(function (l) {
              return '<button type="button" class="pp4-lens" data-plens="' + l[0] + '" aria-pressed="' + (l[0] === 'overview') + '"><span>' + l[1] + '</span><em data-pbadge="' + l[0] + '"></em></button>';
            }).join('') +
          '</div>' +
          '<div class="pp4-plate">' +
            '<div class="pp4-canvas-box">' +
              '<canvas></canvas>' +
              '<div class="pp4-caption-hud" aria-live="polite"></div>' +
              '<div class="pp4-timebar" hidden>' +
                '<button type="button" data-pact="time-play">▶ 回放</button>' +
                '<input type="range" id="pp4-tslider" min="0" max="1000" value="1000" aria-label="时间进度">' +
                '<span class="pp4-tlabel">现在</span>' +
              '</div>' +
              '<div class="pp4-zoom">' +
                '<button type="button" data-pact="zoom-in" aria-label="放大">＋</button>' +
                '<button type="button" data-pact="zoom-out" aria-label="缩小">－</button>' +
                '<button type="button" data-pact="zoom-reset" aria-label="复位">⟲</button>' +
              '</div>' +
            '</div>' +
            '<aside class="pp4-side" aria-label="纸面批阅旁注栏"></aside>' +
          '</div>' +
          '<p class="pp-capc">图 2. 八引擎实时演化墨线图（支持拖拽节点、滚轮缩放、点击任意节点或大纲环段在右侧批阅）。</p>' +
        '</section>' +
        /* 图 3: Narrative & Log */
        '<div class="pp-cols">' +
          '<section class="pp-text"><div class="pp-out"></div></section>' +
          '<section class="pp-logbox"><h4>log.md<small>只追加</small></h4><pre></pre><p class="pp-cap">图 3. 每次摄入、整理与巡检留下的可追溯记录。</p></section>' +
        '</div>' +
        /* 图 4: Telemetry Cards */
        '<div class="pp-stats"></div>' +
        '<p class="pp-capc">图 4. 个人知识库 4.0 核心运转指标。</p>' +
      '</article>';

    var $ = function (q) { return root.querySelector(q); };
    var raw = $('.pp-raw'), input = $('#pp-in'), out = $('.pp-out');
    var cbox = $('.pp4-canvas-box'), cv = cbox.querySelector('canvas'), ctx = cv.getContext('2d');
    var pside = $('.pp4-side'), hud = $('.pp4-caption-hud'), timeBar = $('.pp4-timebar'), timeSlider = $('#pp4-tslider'), timeLabel = $('.pp4-tlabel');
    var autoChk = $('#pp-auto'), autoOrgChk = $('#pp-autoorg');
    autoChk.checked = host.auto();

    function spawnInkRipple(x, y, color, maxR) {
      if (reduce) return;
      s.bursts.push({ x: x, y: y, r: 6, maxR: maxR || 85, a: 0.7, color: color || '#1e50d8' });
    }
    function flow(op) {
      var on = { organize: ['rule', 'write', 'answer'], ingest: ['add', 'read', 'rule', 'write'], query: ['ask', 'answer', 'rule'], lint: ['rule', 'write', 'answer'] }[op] || [];
      Array.prototype.forEach.call(root.querySelectorAll('.ar'), function (a) { a.classList.toggle('on', on.indexOf(a.getAttribute('data-a')) >= 0); });
      $('.pp-bot .state').textContent = BOT[op] || BOT.idle;
      $('.pp-bot').classList.toggle('busy', !!BOT[op] && op !== 'idle');
      $('.pp-raw').classList.toggle('act', op === 'ingest');
      $('.pp-wiki').classList.toggle('act', op === 'ingest' || op === 'organize' || op === 'lint');
      $('.pp-you').classList.toggle('act', op === 'query');
      Array.prototype.forEach.call(root.querySelectorAll('.pp-steps [data-step]'), function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-step') === op));
      });
    }
    function say(html) {
      out.innerHTML = html;
      if (!reduce && out.animate) out.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    }
    function intro() {
      say('<h3>三步自动成库</h3>' +
        '<p><b>01 摄入。</b>把资料拖进左上角 <code>raw/</code> 或粘入输入框，管家逐句拆出结构化概念、章节归属与原文引证。</p>' +
        '<p><b>02 一键整理。</b>八个本机引擎依次运行：连通有实证的类型化关联、剥离总纲聚成学科分区、排出多层提纲树、提炼簇洞察卡、比对大纲覆盖度，并捕获数值出入与重复说法。</p>' +
        '<p><b>03 巡检体检。</b>核查矛盾、过期来源、孤立页与缺失双链，确保知识库长期健康。</p>');
    }

    // ---------------------------------------------------------------- Load & Compute
    function load() {
      return Promise.all([
        store.list('page'), store.list('source'), store.list('relation'),
        store.list('decision'), store.list('insight'), store.list('run'),
        store.history ? store.history() : Promise.resolve({}), host.log()
      ]).then(function (r) {
        if (s.dead) return;
        s.data = { pages: r[0], sources: r[1], relations: r[2], decisions: r[3], insights: r[4], runs: r[5] };
        s.hist = r[6] || {}; s.log = r[7] || [];
        var lib = { pages: r[0], decisions: r[3], sources: r[1], relations: r[2], insights: r[4] };
        if (E) {
          s.computed.clusters = E.clusters(lib);
          s.computed.outline = E.outline(lib);
          s.computed.coverage = E.coverage(lib);
          s.computed.conflicts = E.conflicts(lib);
          s.computed.duplicates = E.duplicates(lib);
          s.computed.temporal = E.temporal(lib, s.hist);
        }
        if (window.MinestLKLint) s.computed.lint = window.MinestLKLint.lint(lib);
        rebuildPlate();
        computePlateTargets();
        paintTopAndBottom();
        paintLensStrip();
        paintMargin();
        requestPaint();
      });
    }

    function rebuildPlate() {
      var d = s.data, old = s.byId, nodes = [], byId = {};
      var clMap = {}, clIdx = {};
      (s.computed.clusters.groups || []).forEach(function (g, idx) {
        var col = INK_PAL[idx % INK_PAL.length];
        g.ids.forEach(function (id) { clMap[id] = col; clIdx[id] = idx; });
      });
      var addNode = function (rawN) {
        var prev = old[rawN.id];
        rawN.x = prev ? prev.x : (Math.random() - 0.5) * 60;
        rawN.y = prev ? prev.y : (Math.random() - 0.5) * 60;
        rawN.tx = rawN.x; rawN.ty = rawN.y; rawN.alpha = prev ? prev.alpha : 0.15; rawN.targetAlpha = 1;
        rawN.r = rawN.kind === 'insight' ? 13 : rawN.subType === 'topic' ? 12 : Math.min(11, 7.5 + (rawN.claimsCount || 0) * 0.7);
        nodes.push(rawN); byId[rawN.id] = rawN;
      };
      d.pages.forEach(function (p) {
        addNode({
          id: p.id, kind: 'page', subType: p.type || 'concept', title: p.title, label: short(p.title, 10),
          claimsCount: (p.claims || []).length, rev: p.rev || 1, sourcesCount: (p.sourceIds || []).length,
          at: p.createdAt || p.updatedAt || Date.now(), clusterIdx: clIdx[p.id] != null ? clIdx[p.id] : -1,
          color: clMap[p.id] || (p.type === 'topic' ? '#1e50d8' : '#181510'), doc: p
        });
      });
      d.decisions.forEach(function (dc) {
        if (dc.state === 'Rejected') return;
        addNode({ id: dc.id, kind: 'decision', subType: dc.state || 'Proposed', title: dc.title, label: short(dc.title, 9), claimsCount: (dc.reasons || []).length, rev: dc.rev || 1, sourcesCount: (dc.sourceIds || []).length, at: dc.createdAt || Date.now(), clusterIdx: -1, color: '#b45309', doc: dc });
      });
      d.insights.forEach(function (ins) {
        if (ins.status === 'Rejected') return;
        addNode({ id: ins.id, kind: 'insight', subType: ins.status || 'Draft', title: ins.title, label: short(ins.title, 10), claimsCount: (ins.points || []).length, rev: ins.rev || 1, sourcesCount: 0, at: ins.createdAt || Date.now(), clusterIdx: -1, color: '#b45309', doc: ins });
      });
      s.nodes = nodes; s.byId = byId;

      var edges = [], pairSeen = {};
      d.relations.forEach(function (rel) {
        var st = M.relationStatus(rel);
        if (st === 'rejected' || !byId[rel.from] || !byId[rel.to] || rel.from === rel.to) return;
        var pk = rel.from < rel.to ? rel.from + '|' + rel.to : rel.to + '|' + rel.from;
        pairSeen[pk] = (pairSeen[pk] || 0) + 1;
        var meta = REL_INK[rel.type] || REL_INK.related;
        edges.push({ id: rel.id, from: rel.from, to: rel.to, type: rel.type, typeLabel: meta[0], color: meta[1], status: st, bend: pairSeen[pk], rel: rel });
      });
      d.pages.forEach(function (p) {
        (p.links || []).forEach(function (tid) {
          if (!byId[p.id] || !byId[tid] || p.id === tid) return;
          var pk = p.id < tid ? p.id + '|' + tid : tid + '|' + p.id;
          if (pairSeen[pk]) return;
          pairSeen[pk] = 1;
          edges.push({ id: 'wk:' + p.id + '>' + tid, from: p.id, to: tid, type: 'related', typeLabel: '双链', color: '#6e675a', status: 'confirmed', bend: 1, wiki: true });
        });
      });
      d.insights.forEach(function (ins) {
        if (!byId[ins.id]) return;
        (ins.supportingNodeIds || []).forEach(function (sid) {
          if (byId[sid]) edges.push({ id: 'in:' + ins.id + '>' + sid, from: sid, to: ins.id, type: 'supports', typeLabel: '支撑', color: '#b45309', status: 'confirmed', bend: 1, insightTie: true });
        });
      });
      s.edges = edges;
      var times = nodes.map(function (n) { return n.at; }).filter(Boolean);
      s.tMin = times.length ? Math.min.apply(null, times) : Date.now() - 60000;
      s.tMax = times.length ? Math.max.apply(null, times) : Date.now();
      if (s.tMax <= s.tMin) s.tMax = s.tMin + 60000;
    }

    function relax(list, minW, minH) {
      for (var iter = 0; iter < 26; iter++) {
        for (var i = 0; i < list.length; i++) {
          var a = list[i];
          for (var j = i + 1; j < list.length; j++) {
            var b = list[j], dx = a.tx - b.tx, dy = a.ty - b.ty;
            var ox = minW - Math.abs(dx), oy = minH - Math.abs(dy);
            if (ox > 0 && oy > 0) {
              if (ox < oy) { var sx = (dx >= 0 ? 1 : -1) * ox * 0.35; a.tx += sx; b.tx -= sx; }
              else { var sy = (dy >= 0 ? 1 : -1) * oy * 0.4; a.ty += sy; b.ty -= sy; }
            }
          }
        }
      }
    }

    function computePlateTargets() {
      var W = Math.max(480, s.w), H = Math.max(340, s.h), nodes = s.nodes;
      s.hullData = []; s.treeLinks = []; s.radarSegs = [];
      nodes.forEach(function (n) { n.targetAlpha = 1; });
      if (!nodes.length) return;
      var lens = s.lens, cl = s.computed.clusters;

      if (lens === 'overview' || lens === 'links') {
        var gs = cl.groups || [], placed = {};
        (cl.umbrellas || []).forEach(function (u, i) { var un = s.byId[u.id]; if (un) { un.tx = i * 50; un.ty = 0; placed[un.id] = 1; } });
        gs.forEach(function (g, gi) {
          var baseA = -Math.PI / 2 + (gi / Math.max(1, gs.length)) * Math.PI * 2;
          var cx = Math.cos(baseA) * W * 0.27, cy = Math.sin(baseA) * H * 0.27;
          g.ids.forEach(function (id, idx) {
            var nd = s.byId[id]; if (!nd || placed[id]) return;
            placed[id] = 1;
            if (!idx) { nd.tx = cx; nd.ty = cy; }
            else {
              var sa = baseA + ((idx - 1) / Math.max(1, g.ids.length - 1) - 0.5) * 1.45 + idx * 0.5;
              nd.tx = cx + Math.cos(sa) * 62; nd.ty = cy + Math.sin(sa) * 52;
            }
          });
        });
        var rest = nodes.filter(function (n) { return !placed[n.id]; });
        rest.forEach(function (nd, i) {
          var a = -Math.PI / 2 + (i / Math.max(1, rest.length)) * Math.PI * 2;
          nd.tx = Math.cos(a) * W * 0.39; nd.ty = Math.sin(a) * H * 0.39;
        });
        relax(nodes, 88, 30);
      } else if (lens === 'clusters') {
        var cgs = cl.groups || [], used = {}, G = cgs.length;
        (cl.umbrellas || []).forEach(function (u) { var un = s.byId[u.id]; if (un) { un.tx = 0; un.ty = 0; used[un.id] = 1; } });
        cgs.forEach(function (g, gi) {
          var a = -Math.PI / 2 + (gi / Math.max(1, G)) * Math.PI * 2;
          var gx = G === 1 ? 0 : Math.cos(a) * W * 0.32, gy = G === 1 ? 0 : Math.sin(a) * H * 0.31;
          var col = INK_PAL[gi % INK_PAL.length], mR = Math.max(40, Math.min(62, 26 + g.ids.length * 4.4));
          g.ids.forEach(function (id, idx) {
            var nd = s.byId[id]; if (!nd) return;
            used[id] = 1;
            if (!idx) { nd.tx = gx; nd.ty = gy; }
            else {
              var ma = -Math.PI / 2 + ((idx - 1) / Math.max(1, g.ids.length - 1)) * Math.PI * 2;
              nd.tx = gx + Math.cos(ma) * mR * 1.12; nd.ty = gy + Math.sin(ma) * mR * 0.88;
            }
          });
          s.hullData.push({ name: g.name, count: g.ids.length, x: gx, y: gy, rx: mR * 1.12 + 30, ry: mR * 0.88 + 24, color: col, hubId: g.hubId });
        });
        var orp = nodes.filter(function (n) { return !used[n.id]; });
        orp.forEach(function (nd, i) { nd.tx = -W * 0.36 + i * 74; nd.ty = H * 0.41; });
        relax(nodes, 78, 28);
      } else if (lens === 'outline') {
        var ol = s.computed.outline, pTree = {}, lIdx = 0;
        var roots = (ol.roots || []).filter(function (r) { return r.children && r.children.length; });
        if (!roots.length) roots = (ol.roots || []).slice(0, 10);
        var cLeaves = function (n) { return (!n.children || !n.children.length) ? 1 : n.children.reduce(function (a, c) { return a + cLeaves(c); }, 0); };
        var totL = Math.max(1, roots.reduce(function (a, r) { return a + cLeaves(r); }, 0));
        var maxD = Math.max(1, ol.maxDepth || 1), xL = -W * 0.4, xS = W * 0.68, yT = -H * 0.4, yS = H * 0.78;
        var walk = function (tn, d) {
          var nd = s.byId[tn.id], isL = !tn.children || !tn.children.length, ord = lIdx, myY;
          pTree[tn.id] = 1;
          if (isL) { myY = yT + (lIdx + 0.5) / totL * yS; lIdx++; }
          else { var ys = tn.children.map(function (c) { var cy = walk(c, d + 1); s.treeLinks.push({ from: tn.id, to: c.id }); return cy; }); myY = (ys[0] + ys[ys.length - 1]) / 2; }
          if (nd) { nd.tx = xL + (d / maxD) * xS + (isL && totL > 10 ? (ord % 2 ? 54 : -12) : 0); nd.ty = myY; }
          return myY;
        };
        roots.forEach(function (r) { walk(r, 0); });
        nodes.filter(function (n) { return !pTree[n.id]; }).forEach(function (nd, i) { nd.tx = xL + i * 76; nd.ty = H * 0.42; nd.targetAlpha = 0.55; });
      } else if (lens === 'time') {
        var srt = nodes.slice().sort(function (a, b) { return a.at - b.at; });
        srt.forEach(function (nd, i) {
          nd.tx = -W * 0.39 + (srt.length > 1 ? i / (srt.length - 1) : 0.5) * W * 0.78;
          nd.ty = ((nd.clusterIdx >= 0 ? nd.clusterIdx % 5 : i % 5) - 2) * Math.min(52, H * 0.13);
        });
        relax(nodes, 74, 28);
      } else if (lens === 'synth') {
        var ins = nodes.filter(function (n) { return n.kind === 'insight'; }), supS = {};
        ins.forEach(function (x, ii) {
          var ix = ins.length === 1 ? 0 : (ii - (ins.length - 1) / 2) * Math.min(240, W * 0.33);
          x.tx = ix; x.ty = -12;
          var sups = (x.doc.supportingNodeIds || []).filter(function (id) { return s.byId[id]; });
          sups.forEach(function (sid, si) { supS[sid] = 1; var a = -Math.PI / 2 + (si / Math.max(1, sups.length)) * Math.PI * 2; s.byId[sid].tx = ix + Math.cos(a) * 106; s.byId[sid].ty = -12 + Math.sin(a) * 94; });
        });
        nodes.filter(function (n) { return n.kind !== 'insight' && !supS[n.id]; }).forEach(function (nd, i, arr) {
          var pi = s.synthPicks.indexOf(nd.id);
          if (pi >= 0) { var pa = -Math.PI / 2 + (pi / Math.max(1, s.synthPicks.length)) * Math.PI * 2; nd.tx = Math.cos(pa) * 84; nd.ty = Math.sin(pa) * 84; }
          else { var oa = -Math.PI / 2 + (i / Math.max(1, arr.length)) * Math.PI * 2; nd.tx = Math.cos(oa) * W * 0.4; nd.ty = Math.sin(oa) * H * 0.39; nd.targetAlpha = ins.length ? 0.45 : 0.9; }
        });
      } else if (lens === 'coverage') {
        var cov = s.computed.coverage, R = Math.min(W, H) * 0.31;
        if (cov && cov.items.length) {
          var nS = cov.items.length, gap = 0.07, totA = Math.PI * 2 - gap * cov.groups.length, stA = totA / nS, cA = -Math.PI / 2, k = 0, mN = {};
          cov.groups.forEach(function (g) {
            var cnt = g.full + g.part + g.none, sA = cA;
            for (var j = 0; j < cnt; j++, k++) {
              var it = cov.items[k], a0 = cA + 0.008, a1 = cA + stA - 0.008, mid = (a0 + a1) / 2;
              s.radarSegs.push({ idx: k, item: it, a0: a0, a1: a1, mid: mid, r: R });
              if (it.pageId && s.byId[it.pageId] && !mN[it.pageId]) { mN[it.pageId] = 1; s.byId[it.pageId].tx = Math.cos(mid) * R * 0.55; s.byId[it.pageId].ty = Math.sin(mid) * R * 0.55; }
              cA += stA;
            }
            s.radarSegs[s.radarSegs.length - 1].groupLabel = { text: short(g.head, 6) + ' ' + g.full + '/' + cnt, mid: (sA + cA) / 2 };
            cA += gap;
          });
          nodes.filter(function (n) { return !mN[n.id]; }).forEach(function (nd, i, arr) { var a = -Math.PI / 2 + (i / Math.max(1, arr.length)) * Math.PI * 2; nd.tx = Math.cos(a) * W * 0.42; nd.ty = Math.sin(a) * H * 0.41; nd.targetAlpha = 0.28; });
          relax(nodes.filter(function (n) { return mN[n.id]; }), 68, 24);
        }
      } else if (lens === 'conflicts' || lens === 'dups') {
        var lst = lens === 'conflicts' ? s.computed.conflicts : s.computed.duplicates, hIds = {};
        lst.slice(0, 4).forEach(function (pr, pi) {
          var na = s.byId[pr.a.pageId], nb = s.byId[pr.b.pageId], py = (pi - (Math.min(4, lst.length) - 1) / 2) * 80, sep = lens === 'conflicts' ? 132 : 88;
          if (na && !hIds[na.id]) { na.tx = na === nb ? 0 : -sep; na.ty = py; hIds[na.id] = 1; }
          if (nb && !hIds[nb.id]) { nb.tx = sep; nb.ty = py; hIds[nb.id] = 1; }
        });
        nodes.filter(function (n) { return !hIds[n.id]; }).forEach(function (nd, i, arr) { var a = -Math.PI / 2 + (i / Math.max(1, arr.length)) * Math.PI * 2; nd.tx = Math.cos(a) * W * 0.41; nd.ty = Math.sin(a) * H * 0.4; nd.targetAlpha = lst.length ? 0.2 : 0.8; });
      }
      if (reduce) nodes.forEach(function (n) { n.x = n.tx; n.y = n.ty; n.alpha = n.targetAlpha; });
    }

    // ---------------------------------------------------------------- Ink-on-Paper 60fps Renderer
    function stepPlate() {
      var k = reduce ? 1 : 0.12;
      s.cam.x += (s.cam.tx - s.cam.x) * 0.16; s.cam.y += (s.cam.ty - s.cam.y) * 0.16; s.cam.z += (s.cam.tz - s.cam.z) * 0.16;
      s.nodes.forEach(function (n) { if (!n.dragging) { n.x += (n.tx - n.x) * k; n.y += (n.ty - n.y) * k; } n.alpha += (n.targetAlpha - n.alpha) * 0.15; });
      if (s.timePlay && s.lens === 'time') {
        s.timeT += 0.0045;
        if (s.timeT >= 1) { s.timeT = 1; s.timePlay = false; syncTimeHud(); } else syncTimeHud(true);
      }
    }

    function drawPlate(t) {
      var w = s.w, h = s.h;
      ctx.clearRect(0, 0, w, h);

      // Architectural drafting dot grid on cream stock
      ctx.fillStyle = 'rgba(24,21,16,0.12)';
      for (var gx = 20; gx < w; gx += 24) for (var gy = 20; gy < h; gy += 24) ctx.fillRect(gx, gy, 1.2, 1.2);

      ctx.save();
      ctx.translate(w / 2, h / 2); ctx.scale(s.cam.z, s.cam.z); ctx.translate(s.cam.x, s.cam.y);

      var lens = s.lens, cutoff = lens === 'time' ? (s.tMin + s.timeT * (s.tMax - s.tMin)) : Infinity;

      if (!s.nodes.length) {
        ctx.font = '600 14px "Songti SC", Georgia, serif'; ctx.fillStyle = '#6e675a'; ctx.textAlign = 'center';
        ctx.fillText('图谱尚空 —— 请在上方拖入资料，或点击「▶ 用 EC-6 大纲跑一遍全流程」', 0, 4);
        ctx.restore();
        return;
      }

      if (lens === 'clusters') {
        s.hullData.forEach(function (hl, hi) {
          ctx.fillStyle = hexAlpha(hl.color, 0.08);
          ctx.beginPath(); ctx.ellipse(hl.x, hl.y, hl.rx, hl.ry, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = hexAlpha(hl.color, 0.65); ctx.lineWidth = 1.4; ctx.setLineDash([5, 5]);
          if (!reduce) ctx.lineDashOffset = -t * 9 * (hi % 2 ? 1 : -1);
          ctx.beginPath(); ctx.ellipse(hl.x, hl.y, hl.rx, hl.ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '700 12px "Songti SC", Georgia, serif'; ctx.fillStyle = hl.color; ctx.textAlign = 'center';
          ctx.fillText(hl.name + '（' + hl.count + ' 页）', hl.x, hl.y - hl.ry - 7);
        });
      }
      if (lens === 'outline') {
        s.treeLinks.forEach(function (tl, ti) {
          var a = s.byId[tl.from], b = s.byId[tl.to]; if (!a || !b) return;
          var mx = (a.x + b.x) / 2;
          ctx.strokeStyle = hexAlpha(b.color, 0.55); ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y); ctx.stroke();
          if (!reduce) {
            var u = (t * 0.4 + ti * 0.14) % 1, iu = 1 - u;
            var px = iu * iu * iu * a.x + 3 * iu * iu * u * mx + 3 * iu * u * u * mx + u * u * u * b.x;
            var py = iu * iu * iu * a.y + 3 * iu * iu * u * a.y + 3 * iu * u * u * b.y + u * u * u * b.y;
            ctx.fillStyle = '#1e50d8'; ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
          }
        });
      }
      if (lens === 'time') {
        var tx0 = -Math.max(480, w) * 0.39, txW = Math.max(480, w) * 0.78, swX = tx0 + s.timeT * txW;
        ctx.strokeStyle = 'rgba(24,21,16,0.28)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(tx0, 0); ctx.lineTo(tx0 + txW, 0); ctx.stroke();
        ctx.strokeStyle = '#1e50d8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(swX, -h * 0.43); ctx.lineTo(swX, h * 0.43); ctx.stroke();
      }
      if (lens === 'coverage' && s.radarSegs.length) {
        s.radarSegs.forEach(function (seg) {
          var isSel = s.sel && s.sel.kind === 'cov' && s.sel.idx === seg.idx;
          var col = seg.item.level === 'full' ? '#15803d' : seg.item.level === 'part' ? '#b45309' : '#d6cfc0';
          ctx.strokeStyle = col; ctx.lineWidth = isSel ? 22 : 15;
          ctx.beginPath(); ctx.arc(0, 0, seg.r, seg.a0, seg.a1); ctx.stroke();
          if (seg.item.pageId && s.byId[seg.item.pageId]) {
            var nd = s.byId[seg.item.pageId], sx = Math.cos(seg.mid) * (seg.r - 9), sy = Math.sin(seg.mid) * (seg.r - 9);
            ctx.strokeStyle = hexAlpha(col, 0.55); ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx * 0.4, sy * 0.4, nd.x, nd.y); ctx.stroke();
          }
          if (seg.groupLabel) {
            var gl = seg.groupLabel, lx = Math.cos(gl.mid) * (seg.r + 24), ly = Math.sin(gl.mid) * (seg.r + 24);
            ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = '#181510';
            ctx.textAlign = Math.cos(gl.mid) > 0.25 ? 'left' : Math.cos(gl.mid) < -0.25 ? 'right' : 'center';
            ctx.fillText(gl.text, lx, ly + 4);
          }
        });
        var cov = s.computed.coverage, pct = cov.items.length ? Math.round(cov.full / cov.items.length * 100) : 0;
        ctx.font = '900 28px Georgia, serif'; ctx.fillStyle = '#181510'; ctx.textAlign = 'center'; ctx.fillText(pct + '%', 0, -2);
        ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = '#6e675a'; ctx.fillText(cov.full + ' / ' + cov.items.length + ' 考点', 0, 15);
      }

      // Edges
      if (lens !== 'outline' && lens !== 'coverage') {
        var fId = s.hover && s.hover.kind === 'node' ? s.hover.id : (s.sel && s.sel.kind === 'node' ? s.sel.id : '');
        s.edges.forEach(function (e, ei) {
          var a = s.byId[e.from], b = s.byId[e.to]; if (!a || !b) return;
          if (lens === 'time' && (a.at > cutoff || b.at > cutoff)) return;
          if (lens === 'synth' && !e.insightTie && a.kind !== 'insight' && b.kind !== 'insight') return;
          var isSelE = (s.sel && s.sel.kind === 'edge' && s.sel.id === e.id) || (s.hover && s.hover.kind === 'edge' && s.hover.id === e.id);
          var conn = !fId || e.from === fId || e.to === fId;
          var al = isSelE ? 0.95 : !conn ? 0.08 : (lens === 'conflicts' || lens === 'dups') ? 0.12 : 0.55;
          var dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1, ck = Math.min(32, dist * 0.14) * (e.bend % 2 ? 1 : -1);
          var mx = (a.x + b.x) / 2 - (dy / dist) * ck, my = (a.y + b.y) / 2 + (dx / dist) * ck;
          e.mx = (a.x + b.x) * 0.25 + mx * 0.5; e.my = (a.y + b.y) * 0.25 + my * 0.5;
          ctx.strokeStyle = hexAlpha(e.color, al); ctx.lineWidth = isSelE ? 2.6 : 1.4;
          if (e.status === 'suggested') { ctx.setLineDash([4, 4]); if (!reduce) ctx.lineDashOffset = -t * 14; }
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
          if (!reduce && e.status === 'confirmed' && conn && al > 0.3 && !e.wiki) {
            var u = (t * 0.36 + ei * 0.17) % 1, iu = 1 - u;
            ctx.fillStyle = e.color; ctx.beginPath();
            ctx.arc(iu * iu * a.x + 2 * iu * u * mx + u * u * b.x, iu * iu * a.y + 2 * iu * u * my + u * u * b.y, 2.2, 0, Math.PI * 2); ctx.fill();
          }
          if (isSelE || (lens === 'links' && !e.wiki && s.edges.length <= 42 && conn)) {
            ctx.font = '700 10px ui-monospace, monospace';
            var tw = ctx.measureText(e.typeLabel).width + 8;
            ctx.fillStyle = '#fbf8f0'; roundRect(ctx, e.mx - tw / 2, e.my - 7.5, tw, 15, 4); ctx.fill();
            ctx.strokeStyle = e.color; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = e.color; ctx.textAlign = 'center'; ctx.fillText(e.typeLabel, e.mx, e.my + 3.5);
          }
        });
      }

      if (lens === 'conflicts') {
        s.computed.conflicts.slice(0, 4).forEach(function (cf) {
          var a = s.byId[cf.a.pageId], b = s.byId[cf.b.pageId]; if (!a || !b) return;
          ctx.strokeStyle = '#c83c28'; ctx.lineWidth = 2.2;
          if (a === b) { ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 13 + Math.sin(t * 6) * 2.5, 0, Math.PI * 2); ctx.stroke(); }
          else {
            ctx.beginPath(); ctx.moveTo(a.x, a.y);
            for (var sp = 1; sp < 12; sp++) { var k2 = sp / 12; ctx.lineTo(a.x + (b.x - a.x) * k2, a.y + (b.y - a.y) * k2 + Math.sin(k2 * 18 + t * 12) * 7); }
            ctx.lineTo(b.x, b.y); ctx.stroke();
          }
          ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = '#c83c28'; ctx.textAlign = 'center';
          ctx.fillText('⚡ ' + cf.why, (a.x + b.x) / 2, (a.y + b.y) / 2 - 18);
        });
      }
      if (lens === 'dups') {
        s.computed.duplicates.slice(0, 4).forEach(function (dp) {
          var a = s.byId[dp.a.pageId], b = s.byId[dp.b.pageId]; if (!a || !b) return;
          ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = '#b45309'; ctx.textAlign = 'center';
          ctx.fillText('⇄ ' + Math.round(dp.score * 100) + '%', (a.x + b.x) / 2, (a.y + b.y) / 2 - 12);
        });
      }

      for (var bi = s.bursts.length - 1; bi >= 0; bi--) {
        var br = s.bursts[bi]; br.r += (br.maxR - br.r) * 0.12; br.a *= 0.9;
        if (br.a < 0.03) { s.bursts.splice(bi, 1); continue; }
        ctx.strokeStyle = hexAlpha(br.color, br.a); ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(br.x, br.y, br.r, 0, Math.PI * 2); ctx.stroke();
      }

      // Nodes: Crisp Ink Stamps
      var fNId = s.hover && s.hover.kind === 'node' ? s.hover.id : (s.sel && s.sel.kind === 'node' ? s.sel.id : ''), nbM = {};
      if (fNId) { nbM[fNId] = 1; s.edges.forEach(function (e) { if (e.from === fNId) nbM[e.to] = 1; if (e.to === fNId) nbM[e.from] = 1; }); }
      s.nodes.forEach(function (n) {
        var unb = lens === 'time' && n.at > cutoff;
        var al = unb ? 0.12 : (fNId && !nbM[n.id] ? Math.min(n.alpha, 0.22) : n.alpha);
        var isSel = (s.sel && s.sel.kind === 'node' && s.sel.id === n.id) || s.synthPicks.indexOf(n.id) >= 0;
        ctx.save(); ctx.globalAlpha = Math.max(0.1, Math.min(1, al));
        ctx.fillStyle = isSel ? '#cdd9ff' : '#fbf8f0';
        ctx.strokeStyle = isSel ? '#1e50d8' : n.color;
        ctx.lineWidth = isSel ? 2.6 : 1.8;
        if (n.kind === 'insight') {
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          for (var si = 0; si < 8; si++) { var sa = si * Math.PI / 4 - Math.PI / 2, sr = si % 2 ? n.r * 0.48 : n.r * 1.15; if (!si) ctx.moveTo(n.x + Math.cos(sa) * sr, n.y + Math.sin(sa) * sr); else ctx.lineTo(n.x + Math.cos(sa) * sr, n.y + Math.sin(sa) * sr); }
          ctx.closePath(); ctx.fill(); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = n.color; ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 0.45, 0, Math.PI * 2); ctx.fill();
        }
        ctx.font = (n.subType === 'topic' ? '700 ' : '600 ') + '11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        var lw = ctx.measureText(n.label).width + 10, ly = n.y + n.r + 12;
        ctx.fillStyle = isSel ? '#cdd9ff' : 'rgba(251,248,240,0.92)';
        roundRect(ctx, n.x - lw / 2, ly - 9, lw, 16.5, 4); ctx.fill();
        ctx.strokeStyle = isSel ? '#1e50d8' : 'rgba(24,21,16,0.35)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#181510'; ctx.textAlign = 'center'; ctx.fillText(n.label, n.x, ly + 3);
        ctx.restore();
      });

      ctx.restore();
    }

    function frame(now) {
      s.raf = 0; if (s.dead) return;
      if (!s.t0) s.t0 = now; s.t = (now - s.t0) / 1000;
      if (document.visibilityState === 'visible') { stepPlate(); drawPlate(s.t); }
      if (!reduce) s.raf = requestAnimationFrame(frame);
    }
    function requestPaint() {
      if (reduce) { stepPlate(); drawPlate(0); }
      else if (!s.raf) s.raf = requestAnimationFrame(frame);
    }

    // ---------------------------------------------------------------- Plate Pointer Interaction
    function s2w(sx, sy) { return { x: (sx - s.w / 2) / s.cam.z - s.cam.x, y: (sy - s.h / 2) / s.cam.z - s.cam.y }; }
    function hitAt(sx, sy) {
      var p = s2w(sx, sy);
      for (var i = s.nodes.length - 1; i >= 0; i--) {
        var n = s.nodes[i];
        if (Math.hypot(p.x - n.x, p.y - n.y) <= n.r + 9 || (Math.abs(p.x - n.x) <= 36 && Math.abs(p.y - (n.y + n.r + 12)) <= 9)) return { kind: 'node', id: n.id, node: n };
      }
      if (s.lens === 'coverage' && s.radarSegs.length) {
        var rr = Math.hypot(p.x, p.y), ang = Math.atan2(p.y, p.x); if (ang < -Math.PI / 2) ang += Math.PI * 2;
        if (Math.abs(rr - s.radarSegs[0].r) <= 16) {
          for (var k = 0; k < s.radarSegs.length; k++) if (ang >= s.radarSegs[k].a0 && ang <= s.radarSegs[k].a1) return { kind: 'cov', idx: s.radarSegs[k].idx };
        }
      }
      if (s.lens !== 'outline' && s.lens !== 'coverage') {
        for (var j = 0; j < s.edges.length; j++) if (s.edges[j].mx != null && Math.hypot(p.x - s.edges[j].mx, p.y - s.edges[j].my) <= 15) return { kind: 'edge', id: s.edges[j].id };
      }
      return null;
    }
    var ptr = null;
    cv.addEventListener('pointerdown', function (ev) {
      var rect = cv.getBoundingClientRect(), sx = ev.clientX - rect.left, sy = ev.clientY - rect.top, h = hitAt(sx, sy);
      ptr = { sx: sx, sy: sy, moved: false, id: ev.pointerId, hit: h, cx: s.cam.tx, cy: s.cam.ty };
      if (h && h.kind === 'node') { var wp = s2w(sx, sy); ptr.node = h.node; ptr.ox = h.node.x - wp.x; ptr.oy = h.node.y - wp.y; }
      try { cv.setPointerCapture(ev.pointerId); } catch (x) {}
    });
    cv.addEventListener('pointermove', function (ev) {
      var rect = cv.getBoundingClientRect(), sx = ev.clientX - rect.left, sy = ev.clientY - rect.top;
      if (!ptr) { var h = hitAt(sx, sy); if ((h && h.id) !== (s.hover && s.hover.id) || (h && h.idx) !== (s.hover && s.hover.idx)) { s.hover = h; cv.style.cursor = h ? 'pointer' : 'grab'; requestPaint(); } return; }
      if (!ptr.moved && Math.hypot(sx - ptr.sx, sy - ptr.sy) > 5) ptr.moved = true;
      if (!ptr.moved) return;
      if (ptr.node) { var wp = s2w(sx, sy); ptr.node.dragging = true; ptr.node.x = ptr.node.tx = wp.x + ptr.ox; ptr.node.y = ptr.node.ty = wp.y + ptr.oy; }
      else { s.cam.tx = ptr.cx + (sx - ptr.sx) / s.cam.z; s.cam.ty = ptr.cy + (sy - ptr.sy) / s.cam.z; }
      requestPaint();
    });
    var upPtr = function (ev) {
      if (!ptr) return; var was = ptr; ptr = null; if (was.node) was.node.dragging = false;
      try { cv.releasePointerCapture(ev.pointerId); } catch (x) {}
      if (!was.moved) {
        if (was.hit && was.hit.kind === 'node' && s.lens === 'synth' && was.hit.node.kind !== 'insight') {
          var i = s.synthPicks.indexOf(was.hit.id); if (i >= 0) s.synthPicks.splice(i, 1); else if (s.synthPicks.length < 6) s.synthPicks.push(was.hit.id);
          computePlateTargets();
        }
        s.sel = was.hit; paintMargin(); requestPaint();
      }
    };
    cv.addEventListener('pointerup', upPtr); cv.addEventListener('pointercancel', upPtr);
    cv.addEventListener('wheel', function (ev) { ev.preventDefault(); s.cam.tz = Math.max(0.45, Math.min(2.5, s.cam.tz * (ev.deltaY < 0 ? 1.12 : 0.89))); requestPaint(); }, { passive: false });

    // ---------------------------------------------------------------- UI Painters
    function setLens(k) {
      s.lens = k; s.sel = null; s.cam.tx = 0; s.cam.ty = 0; s.cam.tz = 1;
      timeBar.hidden = k !== 'time';
      if (k === 'time') { s.timeT = 1; s.timePlay = false; syncTimeHud(); }
      computePlateTargets(); paintLensStrip(); paintMargin(); requestPaint();
    }
    function syncTimeHud(fromAnim) {
      timeSlider.value = String(Math.round(s.timeT * 1000));
      timeLabel.textContent = s.timeT >= 0.995 ? '现在' : hm(s.tMin + s.timeT * (s.tMax - s.tMin));
      var b = timeBar.querySelector('[data-pact="time-play"]'); if (b) b.textContent = s.timePlay ? '⏸ 暂停' : '▶ 回放';
      if (fromAnim) return;
    }

    function paintLensStrip() {
      var d = s.data, c = s.computed;
      var confL = d.relations.filter(function (r) { return M.relationStatus(r) === 'confirmed'; }).length + d.pages.reduce(function (n, p) { return n + (p.links || []).length; }, 0);
      var sugL = d.relations.filter(function (r) { return M.relationStatus(r) === 'suggested'; }).length;
      var badges = {
        overview: d.pages.length || '', links: confL + (sugL ? '+' + sugL : ''), clusters: c.clusters.groups.length || '',
        outline: c.outline.placed ? c.outline.placed + '/' + c.outline.count : '', time: c.temporal.totalEvents || '',
        synth: d.insights.filter(function (x) { return x.status !== 'Rejected'; }).length || '',
        coverage: c.coverage.source ? c.coverage.full + '/' + c.coverage.items.length : '',
        conflicts: c.conflicts.length || '', dups: c.duplicates.length || ''
      };
      Array.prototype.forEach.call(root.querySelectorAll('.pp4-lens'), function (btn) {
        var k = btn.getAttribute('data-plens'), p = s.pipe[k];
        btn.setAttribute('aria-pressed', String(s.lens === k));
        btn.classList.toggle('running', p === 'run');
        btn.classList.toggle('done', p === 'done');
        btn.querySelector('em').textContent = badges[k] ? String(badges[k]) : '';
      });
      hud.textContent = s.pipeText || ('当前图版：' + LENSES.filter(function (l) { return l[0] === s.lens; })[0][1]);
    }

    function paintMargin() {
      var d = s.data, c = s.computed;
      if (s.busy && Object.keys(s.pipe).length) {
        pside.innerHTML = '<h4>八引擎批注流水</h4><ul class="pp4-pipe">' + ENG_ORDER.map(function (k) {
          var nm = LENSES.filter(function (l) { return l[0] === k; })[0][1], st = s.pipe[k] || 'wait';
          return '<li class="' + st + '"><b>' + (st === 'done' ? '✓ ' : st === 'run' ? '▸ ' : '· ') + nm + '</b><span>' + esc(s.pipeMsg[k] || '') + '</span></li>';
        }).join('') + '</ul>';
        return;
      }
      if (!d.pages.length && !d.sources.length) {
        pside.innerHTML = '<h4>旁注 · 快速开始</h4><p>点击上方「▶ 用 EC-6 大纲跑一遍全流程」，或在下方选一份样本立即编译：</p>' +
          (host.samples ? host.samples().map(function (x, i) { return '<button type="button" class="pp4-btn" data-sample="' + i + '">试读：' + esc(x.label) + '</button>'; }).join('') : '');
        return;
      }
      if (s.sel) {
        if (s.sel.kind === 'node' && s.byId[s.sel.id]) {
          var nd = s.byId[s.sel.id], doc = nd.doc;
          if (nd.kind === 'insight') {
            pside.innerHTML = '<div class="pp4-hd"><b>洞察 · ' + esc(doc.status) + '</b><button type="button" data-pact="clear-sel">✕</button></div>' +
              '<h5>' + esc(doc.title) + '</h5><p>' + esc(short(doc.insight, 140)) + '</p>' +
              '<div class="pp4-acts">' + (doc.status !== 'Confirmed' ? '<button type="button" class="pp4-btn pri" data-ins-st="Confirmed" data-id="' + esc(doc.id) + '">✓ 确认洞察</button>' : '') +
              '<button type="button" class="pp4-btn" data-id="' + esc(doc.id) + '">↗ 详情</button></div>';
            return;
          }
          var cls = (doc.claims || []).slice(0, 3).map(function (cl) { return '<li>' + esc(short(cl.text, 80)) + '</li>'; }).join('');
          pside.innerHTML = '<div class="pp4-hd"><b>' + esc(TYPE_NAME[nd.subType] || nd.kind) + ' · v' + nd.rev + '</b><button type="button" data-pact="clear-sel">✕</button></div>' +
            '<h5>' + esc(nd.title) + '</h5>' + (cls ? '<ul class="pp4-list">' + cls + '</ul>' : '<p>' + esc(short(doc.markdown || '', 110)) + '</p>') +
            '<button type="button" class="pp4-btn pri" data-id="' + esc(nd.id) + '">↗ 打开原页</button>';
          return;
        }
        if (s.sel.kind === 'edge') {
          var ed = s.edges.filter(function (x) { return x.id === s.sel.id; })[0];
          if (ed) {
            pside.innerHTML = '<div class="pp4-hd"><b>' + esc(ed.typeLabel) + '</b><button type="button" data-pact="clear-sel">✕</button></div>' +
              '<h5>' + esc(s.byId[ed.from].title) + ' → ' + esc(s.byId[ed.to].title) + '</h5><p>' + esc((ed.rel && ed.rel.explanation) || '正文双链') + '</p>' +
              (ed.rel ? '<div class="pp4-acts">' + (ed.status === 'suggested' ? '<button type="button" class="pp4-btn pri" data-link-dec="confirmed" data-id="' + esc(ed.id) + '">✓ 确认</button>' : '') +
              '<button type="button" class="pp4-btn" data-link-dec="rejected" data-id="' + esc(ed.id) + '">✕ 否决</button></div>' : '');
            return;
          }
        }
        if (s.sel.kind === 'cov' && s.radarSegs[s.sel.idx]) {
          var it = s.radarSegs[s.sel.idx].item;
          pside.innerHTML = '<div class="pp4-hd"><b>' + esc(it.head) + '</b><button type="button" data-pact="clear-sel">✕</button></div>' +
            '<h5>' + esc(it.keyTerm) + '</h5><p>' + esc(it.text) + '</p>' +
            (it.pageId ? '<button type="button" class="pp4-btn pri" data-id="' + esc(it.pageId) + '">打开“' + esc(it.by) + '”</button>'
              : '<button type="button" class="pp4-btn pri" data-new-stub="' + esc(it.keyTerm) + '" data-stub-md="' + esc('大纲考点：' + it.text) + '">＋ 建立考点页</button>');
          return;
        }
      }

      if (s.lens === 'dups') {
        var dps = c.duplicates || [];
        pside.innerHTML = '<h4>同义查重 · ' + dps.length + ' 处</h4>' + (dps.length ? '<ul class="pp4-list">' + dps.slice(0, 5).map(function (dp, di) {
          return '<li><b>' + esc(dp.a.title) + ' ↔ ' + esc(dp.b.title) + '</b><small>' + esc(short(dp.a.text, 44)) + '</small>' +
            (dp.kind === 'claim' ? '<button type="button" class="pp4-mini" data-merge-idx="' + di + '">⇄ 一键合并出处</button>' : '') + '</li>';
        }).join('') + '</ul>' : '<p>没有发现重复冗余说法。</p>');
        return;
      }
      if (s.lens === 'conflicts') {
        var cfs = c.conflicts || [];
        pside.innerHTML = '<h4>矛盾裁决 · ' + cfs.length + ' 处</h4>' + (cfs.length ? '<ul class="pp4-list">' + cfs.slice(0, 5).map(function (cf, ci) {
          return '<li><b class="rd">⚡ ' + esc(cf.why) + '</b><small>' + esc(short(cf.a.text, 44)) + ' / ' + esc(short(cf.b.text, 44)) + '</small>' +
            '<div class="pp4-acts" style="margin-top:4px"><button type="button" class="pp4-mini" data-res-cf="' + ci + '" data-how="keep-a">存左</button><button type="button" class="pp4-mini" data-res-cf="' + ci + '" data-how="keep-b">存右</button><button type="button" class="pp4-mini" data-res-cf="' + ci + '" data-how="coexist">并存</button></div></li>';
        }).join('') + '</ul>' : '<p>未发现数值或正反冲突。</p>');
        return;
      }
      if (s.lens === 'coverage' && c.coverage.source) {
        var gaps = c.coverage.items.filter(function (i) { return i.level === 'none'; });
        pside.innerHTML = '<h4>待补齐考点 (' + gaps.length + ')</h4>' +
          (gaps.length && host.scaffoldGaps ? '<button type="button" class="pp4-btn pri" data-pact="scaffold">＋ 一键生成前 5 个脚手架</button>' : '') +
          '<ul class="pp4-list">' + gaps.slice(0, 5).map(function (g) {
          return '<li><b>' + esc(g.keyTerm) + '</b><button type="button" class="pp4-mini" data-new-stub="' + esc(g.keyTerm) + '" data-stub-md="' + esc('大纲考点：' + g.text) + '">＋ 建页</button></li>';
        }).join('') + '</ul>';
        return;
      }
      if (s.lens === 'synth' && s.synthPicks.length >= 2) {
        pside.innerHTML = '<h4>洞察合成</h4><p>已在图上选定 ' + s.synthPicks.length + ' 个节点：</p><button type="button" class="pp4-btn pri" data-pact="synth-picked">✦ 立即合成洞察卡</button>';
        return;
      }

      pside.innerHTML = '<h4>批阅索引</h4><ul class="pp4-kv">' +
        '<li data-plens="clusters"><span>学科主题簇</span><b>' + c.clusters.groups.length + ' 组</b></li>' +
        '<li data-plens="outline"><span>提纲归位</span><b>' + c.outline.placed + ' / ' + c.outline.count + '</b></li>' +
        '<li data-plens="coverage"><span>大纲覆盖</span><b>' + (c.coverage.source ? c.coverage.full + ' / ' + c.coverage.items.length : '—') + '</b></li>' +
        '<li data-plens="conflicts"><span>冲突红线</span><b class="' + (c.conflicts.length ? 'rd' : '') + '">' + c.conflicts.length + ' 处</b></li>' +
        '<li data-plens="dups"><span>同义重复</span><b>' + c.duplicates.length + ' 处</b></li>' +
      '</ul>';
    }

    function paintTopAndBottom() {
      var d = s.data, lt = s.computed.lint;
      var src = d.sources.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      raw.querySelector('ul').innerHTML = src.length ? src.slice(0, 6).map(function (x, i) {
        return '<li' + (i === 0 && s.fresh.src === x.id ? ' class="on"' : '') + ' data-src="' + esc(x.id) + '">' + FILE + '<span>' + esc(short(x.title || x.id, 18)) + '</span><em>' + (KIND[x.kind] || x.kind) + '</em></li>';
      }).join('') + (src.length > 6 ? '<li class="more">… 另有 ' + (src.length - 6) + ' 份</li>' : '')
        : '<li class="none">把文件拖进来，或在“你”处粘贴笔记。</li>' + (host.samples ? host.samples().map(function (x, i) { return '<li class="try"><button type="button" data-sample="' + i + '">试读：' + esc(x.label) + '</button></li>'; }).join('') : '');

      $('.pp-tabs').innerHTML = RULES.map(function (x, i) { return '<button type="button" data-rule="' + i + '" aria-pressed="' + (i === s.rule) + '">' + x[0] + '</button>'; }).join('');
      $('.pp-rules p').textContent = RULES[s.rule][1];

      Array.prototype.forEach.call(root.querySelectorAll('.pp-wtabs button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-w') === s.tab)); });
      var allN = d.pages.map(function (p) { return { id: p.id, t: p.title, k: p.type === 'topic' ? 'T' : 'E', up: p.updatedAt }; })
        .concat(d.decisions.map(function (x) { return { id: x.id, t: x.title, k: 'D', up: x.updatedAt }; }))
        .concat(d.insights.filter(function (n) { return n.status !== 'Rejected'; }).map(function (n) { return { id: n.id, t: n.title, k: 'I', up: n.updatedAt }; }));
      allN.sort(function (a, b) { return (b.up || 0) - (a.up || 0); });
      $('.pp-tiles').innerHTML = s.tab === 'log' ? '<ol class="pp-mini">' + (s.log.slice(-7).reverse().map(function (l) { return '<li><b>' + esc(l.op) + '</b>' + esc(short(l.text, 24)) + '</li>'; }).join('') || '<li>尚无记录</li>') + '</ol>'
        : allN.length ? allN.slice(0, 12).map(function (n) {
          var cls = s.hits[n.id] ? ' hit' : s.fresh[n.id] ? ' new' : s.bad[n.id] ? ' bad' : s.op === 'lint-done' ? ' ok' : '';
          return '<button type="button" class="tile' + cls + '" data-id="' + esc(n.id) + '" title="' + esc(n.t) + '"><i>' + n.k + '</i>' + FILE + '<span>' + esc(short(n.t, 6)) + '</span></button>';
        }).join('') + (allN.length > 12 ? '<span class="tile more">+' + (allN.length - 12) + '</span>' : '')
        : '<p class="none">wiki/ 尚无页面。</p>';

      $('.pp-logbox pre').innerHTML = '<span class="cmd">$ grep "^## \\[" log.md | tail -' + Math.min(6, Math.max(1, s.log.length)) + '</span>\n' +
        (s.log.length ? s.log.slice(-6).map(function (l, i, a) {
          return '<span class="ln' + (i === a.length - 1 ? ' last' : '') + '">## [' + ymd(l.at) + ' ' + hm(l.at) + '] <b class="' + esc(l.op) + '">' + esc(l.op) + '</b> | ' + esc(short(l.text, 34)) + '</span>';
        }).join('\n') : '<span class="ln dim"># 每次操作自动追加一行</span>') + '<span class="caret">▍</span>';

      var runs = d.runs.slice().sort(function (a, b) { return (b.startedAt || 0) - (a.startedAt || 0); }), touched = runs[0] ? (runs[0].proposals || []).length : 0;
      var autoL = d.relations.filter(function (r) { return r.origin !== 'user' && M.relationStatus(r) !== 'rejected'; }).length;
      var dots = function (n, of) { var o = ''; for (var i = 0; i < of; i++) o += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return '<span class="dots">' + o + '</span>'; };
      $('.pp-stats').innerHTML =
        '<div><h5>(a) 最近一份资料触及</h5><b>' + touched + '<small>个页面</small></b>' + dots(Math.min(touched, 16), 16) + '<p>概念提取、定义归档、章节挂载</p></div>' +
        '<div><h5>(b) 学科星云与归位</h5><b>' + s.computed.clusters.groups.length + '<small>组 / ' + s.computed.outline.placed + ' 页归树</small></b><span class="bar"><i style="transform:scaleX(' + (d.pages.length ? Math.min(1, s.computed.outline.placed / d.pages.length) : 0) + ')"></i></span><p>总纲自动剥离，多层提纲成型</p></div>' +
        '<div><h5>(c) 巡检健康度</h5><b>' + (lt ? lt.score : 100) + '<small>/ 100</small></b><span class="week">' + ['矛盾', '过期', '孤页', '缺页'].map(function (x, i) { var k = ['contradiction', 'stale', 'orphan', 'missing'][i], n = lt ? lt.counts[k] || 0 : 0; return '<i' + (n ? ' class="on"' : '') + '>' + x + (n ? ' ' + n : '') + '</i>'; }).join('') + '</span><p>数值出入与缺失引用实时监测</p></div>' +
        '<div><h5>(d) 自动发现关联</h5><b>' + autoL + '<small>条</small></b><span class="spark"><i>已确认 ' + d.relations.filter(function (r) { return M.relationStatus(r) === 'confirmed'; }).length + ' 条</i></span><p>本机句法识别 7 类语义关系</p></div>';
    }

    // ---------------------------------------------------------------- Operations
    function runIngest(inputs, label, skipAutoOrg) {
      if (s.busy || !inputs || !inputs.length) return Promise.resolve();
      s.busy = true; s.fresh = {}; flow('ingest');
      say('<h3>01 摄入</h3><p class="run">正在拆解 “' + esc(short(label, 24)) + '”…</p>');
      var before = {}; s.data.pages.forEach(function (p) { before[p.id] = p.rev; });
      return host.ingest(inputs, function (msg) { var p = out.querySelector('.run'); if (p) p.textContent = msg; }).then(function (rep) {
        s.busy = false; s.op = 'ingest-done'; flow('idle');
        return load().then(function () {
          s.data.pages.forEach(function (p) { if (before[p.id] !== p.rev) s.fresh[p.id] = 1; });
          var top = s.data.sources.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); })[0];
          if (top && rep.sources) s.fresh.src = top.id;
          paintTopAndBottom();
          spawnInkRipple(0, 0, '#1e50d8', 110);
          say('<h3>01 摄入 <em>' + (rep.failed ? '失败' : '已入库') + '</em></h3><p>' +
            (rep.failed ? esc(rep.error) : '读完《' + esc(short(label, 20)) + '》：写入 <b>' + rep.pages + '</b> 页、<b>' + rep.claims + '</b> 条说法。') + '</p>');
          if (!skipAutoOrg && autoOrgChk.checked && !rep.failed && rep.wrote && host.organize) return runOrganize();
        });
      }, function (err) { s.busy = false; flow('idle'); say('<h3>01 摄入 <em>失败</em></h3><p>' + esc(err && err.message || err) + '</p>'); });
    }

    function runOrganize() {
      if (s.busy || !host.organize) return Promise.resolve();
      s.busy = true; s.pipe = {}; s.pipeMsg = {}; s.sel = null;
      ENG_ORDER.forEach(function (k) { s.pipe[k] = 'wait'; });
      flow('organize'); paintLensStrip(); paintMargin();
      say('<h3>02 一键整理</h3><p class="run">八引擎依次运行，图 2 正在实时变形…</p>');
      return host.organize(function (k, st, n, text) {
        s.pipe[k] = st; if (text) s.pipeMsg[k] = text;
        if (st === 'run') {
          s.lens = k; s.pipeText = '02 整理 · ' + LENSES.filter(function (l) { return l[0] === k; })[0][1] + '：' + (text || '');
          var p = out.querySelector('.run'); if (p && text) p.textContent = text;
          load(); spawnInkRipple(0, 0, '#1e50d8', 95);
        } else { paintLensStrip(); paintMargin(); }
      }).then(function (res) {
        s.busy = false; s.op = 'organize-done'; flow('idle');
        s.lens = s.computed.coverage && s.computed.coverage.source ? 'clusters' : 'overview';
        s.pipeText = '八引擎整理完毕 · 连通 ' + (res.links ? res.links.n : 0) + ' 条关联，聚成 ' + (res.clusters ? res.clusters.n : 0) + ' 组';
        say('<h3>02 一键整理 <em>八引擎完成</em></h3><p>已自动连通实证关联 <b>' + (res.links ? res.links.n : 0) + '</b> 条、聚成 <b>' + (res.clusters ? res.clusters.n : 0) + '</b> 个学科分区、归位提纲 <b>' + (res.outline ? res.outline.n : 0) + '</b> 页，并生成 <b>' + (res.synth ? res.synth.n : 0) + '</b> 张洞察卡。点击上方图 2 各视角按钮可随时切换图版。</p>');
        return load();
      }, function (err) { s.busy = false; flow('idle'); say('<h3>02 整理 <em>未完成</em></h3><p>' + esc(err && err.message || err) + '</p>'); return load(); });
    }

    function runLint() {
      if (s.busy) return Promise.resolve();
      s.busy = true; s.bad = {}; flow('lint');
      say('<h3>03 巡检体检</h3><p class="run">逐页核查矛盾、过期来源、孤页与缺链…</p>');
      return host.lint().then(function (rep) {
        s.busy = false; s.op = 'lint-done'; flow('idle'); s.computed.lint = rep;
        rep.items.forEach(function (it) { if (it.level !== 'low') it.ids.forEach(function (id) { s.bad[id] = 1; }); });
        s.pipeText = '体检完成 · 健康度 ' + rep.score + ' / 100';
        say('<h3>03 巡检体检 <em>健康 ' + rep.score + ' / 100</em></h3>' +
          (rep.items.length ? '<ul class="lint">' + rep.items.slice(0, 5).map(function (it) {
            return '<li class="' + it.level + '"><b>' + esc(LINT[it.kind] || it.kind) + '</b> ' +
              (it.ids[0] ? '<button type="button" data-id="' + esc(it.ids[0]) + '">' + esc(short(it.title, 20)) + '</button>' : esc(short(it.title, 20))) +
              '<span>' + esc(short(it.text, 54)) + '</span></li>';
          }).join('') + '</ul>' + (host.heal ? '<p class="acts"><button type="button" data-pact="heal">🩹 一键自愈修复可自动处理项</button></p>' : '') : '<p>检查了 ' + rep.checked.pages + ' 页，未发现异常。</p>'));
        return load();
      }, function () { s.busy = false; flow('idle'); return load(); });
    }
    function runHeal() {
      if (s.busy || !host.heal) return Promise.resolve();
      s.busy = true; flow('lint'); say('<h3>03 巡检自愈</h3><p class="run">正在自动补建缺失双链页、连接孤立页并确认实证关联…</p>');
      return host.heal().then(function (rep) {
        s.busy = false; s.op = 'lint-done'; flow('idle');
        say('<h3>03 巡检自愈 <em>健康 ' + rep.beforeScore + ' → ' + rep.afterScore + ' / 100</em></h3><p>已自动修复 <b>' + rep.fixedTotal + '</b> 项（补建缺页 ' + rep.createdMissing + ' · 挂载孤页 ' + rep.linkedOrphans + ' · 确认实证关联 ' + rep.confirmedLinks + '）。</p>');
        return load();
      }, function () { s.busy = false; flow('idle'); return load(); });
    }

    function tour(ec) {
      if (s.touring || !ec) return Promise.resolve();
      s.touring = true; root.classList.add('touring');
      var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, reduce ? 60 : ms); }); };
      return runIngest([{ text: ec.outline.text, title: ec.outline.title }], ec.outline.title, true)
        .then(function () { return wait(500); })
        .then(function () { return runIngest([{ text: ec.notes.text, title: ec.notes.title }], ec.notes.title, true); })
        .then(function () { return wait(600); })
        .then(function () { return runOrganize(); })
        .then(function () { return wait(750); })
        .then(function () { return host.heal ? runHeal() : runLint(); })
        .then(function () {
          s.touring = false; root.classList.remove('touring');
          s.lens = 'clusters'; computePlateTargets(); paintLensStrip(); paintMargin(); requestPaint();
        }, function () { s.touring = false; root.classList.remove('touring'); });
    }

    function submit(rawText) {
      var text = String(rawText || '').trim(); if (!text || s.busy) return;
      input.value = '';
      if (/^(lint|体检|check)\b/i.test(text)) return runLint();
      if (/^(organize|整理)\b/i.test(text)) return runOrganize();
      if (/[?？]\s*$/.test(text) && host.ask) {
        s.busy = true; s.hits = {}; flow('query'); say('<h3>提问检索</h3><p class="run">正在查阅 index.md 与相关页面…</p>');
        return host.ask(text).then(function (a) {
          s.busy = false; s.last = a; flow('idle');
          (a.points || []).forEach(function (p) { (p.pageIds || []).forEach(function (id) { s.hits[id] = 1; }); });
          say('<h3>提问作答 <em>' + (a.status === 'answered' ? '带引用作答' : '未命中') + '</em></h3><p class="q">“' + esc(short(text, 60)) + '”</p>' +
            (a.status === 'answered' ? '<ol class="pts">' + (a.points || []).slice(0, 4).map(function (p) {
              return '<li>' + esc(short(p.text, 100)) + (p.pageIds || []).slice(0, 2).map(function (id) { return ' <button type="button" data-id="' + esc(id) + '">[[' + esc(short((a.titles || {})[id] || id, 10)) + ']]</button>'; }).join('') + '</li>';
            }).join('') + '</ol><p class="acts"><button type="button" data-save>存回成新页</button></p>' : '<p>知识库尚无相关记录。</p>'));
          return load();
        }, function () { s.busy = false; flow('idle'); });
      }
      var title = short(text.split('\n')[0].replace(/^#+\s*/, ''), 40) || '随手笔记';
      runIngest([{ text: text, title: title }], title, false);
    }

    // ---------------------------------------------------------------- Event Wiring
    function handleFiles(list) {
      var fs = Array.prototype.slice.call(list || []).slice(0, 8); if (!fs.length) return;
      Promise.all(fs.map(function (f) { return f.text().then(function (t) { return { name: f.name, content: t }; }); }))
        .then(function (inputs) { runIngest(inputs, fs.length > 1 ? fs.length + ' 份文件' : fs[0].name, false); });
    }
    $('.pp-you').addEventListener('submit', function (e) { e.preventDefault(); submit(input.value); });
    input.addEventListener('paste', function (e) { var t = (e.clipboardData || window.clipboardData).getData('text'); if (t && (t.length > 160 || t.indexOf('\n') >= 0)) { e.preventDefault(); submit(t); } });
    $('#pp-file').addEventListener('change', function (e) { handleFiles(e.target.files); e.target.value = ''; });
    raw.addEventListener('dragover', function (e) { if (Array.prototype.indexOf.call((e.dataTransfer && e.dataTransfer.types) || [], 'Files') >= 0) { e.preventDefault(); raw.classList.add('over'); } });
    raw.addEventListener('dragleave', function (e) { if (!raw.contains(e.relatedTarget)) raw.classList.remove('over'); });
    raw.addEventListener('drop', function (e) { e.preventDefault(); raw.classList.remove('over'); handleFiles(e.dataTransfer && e.dataTransfer.files); });
    autoChk.addEventListener('change', function () { host.setAuto(autoChk.checked); });
    timeSlider.addEventListener('input', function () { s.timePlay = false; s.timeT = +timeSlider.value / 1000; syncTimeHud(true); requestPaint(); });

    root.addEventListener('click', function (ev) {
      var t = ev.target, b;
      if (t.closest('[data-tour]')) { if (host.runEC) host.runEC(); return; }
      if ((b = t.closest('[data-step]'))) {
        var st = b.getAttribute('data-step'); if (s.busy || s.touring) return;
        if (st === 'ingest') return $('#pp-file').click();
        if (st === 'organize') return runOrganize();
        if (st === 'lint') return runLint();
      }
      if ((b = t.closest('[data-plens]'))) { if (!s.busy) setLens(b.getAttribute('data-plens')); return; }
      if ((b = t.closest('[data-pact]'))) {
        var act = b.getAttribute('data-pact');
        if (act === 'zoom-in') { s.cam.tz = Math.min(2.5, s.cam.tz * 1.2); return requestPaint(); }
        if (act === 'zoom-out') { s.cam.tz = Math.max(0.45, s.cam.tz / 1.2); return requestPaint(); }
        if (act === 'zoom-reset') { s.cam.tx = 0; s.cam.ty = 0; s.cam.tz = 1; return requestPaint(); }
        if (act === 'clear-sel') { s.sel = null; paintMargin(); return requestPaint(); }
        if (act === 'heal') return runHeal();
        if (act === 'scaffold' && host.scaffoldGaps) {
          return host.scaffoldGaps(5).then(function (rep) { if (rep && rep.created) { host.toast('已生成 ' + rep.created + ' 个薄弱考点脚手架'); load(); } });
        }
        if (act === 'time-play') { if (s.timeT >= 0.995) s.timeT = 0; s.timePlay = !s.timePlay; syncTimeHud(); return requestPaint(); }
        if (act === 'synth-picked' && s.synthPicks.length >= 2 && host.synthNodes) {
          s.busy = true;
          host.synthNodes(s.synthPicks.slice(), 'synthesize').then(function (res) {
            s.busy = false; s.synthPicks = []; spawnInkRipple(0, 0, '#b45309', 110);
            return load().then(function () { if (res && res.doc) { s.sel = { kind: 'node', id: res.doc.id }; paintMargin(); } });
          }, function (err) { s.busy = false; host.toast(err && err.message || String(err)); return load(); });
        }
        return;
      }
      if ((b = t.closest('[data-sample]'))) { var sm = host.samples()[+b.getAttribute('data-sample')]; if (sm) runIngest(sm.inputs, sm.inputs[0].title, false); return; }
      if ((b = t.closest('[data-rule]'))) { s.rule = +b.getAttribute('data-rule'); return paintTopAndBottom(); }
      if ((b = t.closest('[data-w]'))) { s.tab = b.getAttribute('data-w'); return paintTopAndBottom(); }
      if (t.closest('[data-save]') && s.last && host.save) return host.save(s.last);
      if ((b = t.closest('[data-link-dec]'))) {
        if (host.decideLink) host.decideLink(b.getAttribute('data-id'), b.getAttribute('data-link-dec')).then(function () { s.sel = null; return load(); });
        return;
      }
      if ((b = t.closest('[data-ins-st]'))) {
        if (host.setInsight) host.setInsight(b.getAttribute('data-id'), b.getAttribute('data-ins-st')).then(load);
        return;
      }
      if ((b = t.closest('[data-res-cf]'))) {
        var cf = s.computed.conflicts[+b.getAttribute('data-res-cf')];
        if (cf && host.resolveConflict) host.resolveConflict(cf, b.getAttribute('data-how')).then(function (w) { if (w && w.ok) { host.toast('已裁决该冲突'); load(); } });
        return;
      }
      if ((b = t.closest('[data-merge-idx]'))) {
        var pair = s.computed.duplicates[+b.getAttribute('data-merge-idx')];
        if (pair && host.mergeDup) host.mergeDup(pair).then(function (w) {
          if (w && w.ok) { host.toast('已合并重复说法并汇入出处'); spawnInkRipple(0, 0, '#b45309', 95); load(); }
        });
        return;
      }
      if ((b = t.closest('[data-new-stub]'))) {
        if (host.newPage) host.newPage(b.getAttribute('data-new-stub'), b.getAttribute('data-stub-md'));
        return;
      }
      if ((b = t.closest('[data-src]'))) return host.open(b.getAttribute('data-src'));
      if ((b = t.closest('[data-id]'))) return host.open(b.getAttribute('data-id'));
    });

    function measure() {
      var r = cbox.getBoundingClientRect(); if (r.width < 40) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var changed = Math.abs(s.w - r.width) > 4 || Math.abs(s.h - r.height) > 4;
      s.w = r.width; s.h = r.height;
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (changed && s.nodes.length) computePlateTargets();
      requestPaint();
    }
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(cbox);
    var tm = null, off = store.onChange(function (what) {
      if (!what || s.busy) return;
      clearTimeout(tm); tm = setTimeout(function () { if (!s.dead && !s.busy) load(); }, 220);
    });

    intro(); flow('idle'); measure(); load().then(requestPaint);

    return {
      tour: tour,
      submit: submit,
      organize: runOrganize,
      setLens: setLens,
      destroy: function () {
        s.dead = true;
        if (off) off();
        if (ro) ro.disconnect();
        if (s.raf) cancelAnimationFrame(s.raf);
        clearTimeout(tm);
      }
    };
  }

  window.MinestLKPaper = { create: create };
})();
