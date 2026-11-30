/* Minest 个人知识库 4.0 · 智能整理台 (window.MinestLKBrain)
   One unified, zero-overlap 60fps HiDPI canvas console with automated 8-engine pipeline & interactive morphing lenses:
     01 摄入  drop files or paste text → source particles stream in → concepts & claims extracted → optional auto-organise
     02 整理  one click runs all 8 local engines in sequence while morphing the live canvas through each formation:
              关联 (typed links) · 归类 (nebula clusters) · 提纲 (hierarchy tree) · 时间 (evolution river) ·
              综合 (insight crucible) · 覆盖 (syllabus radar) · 矛盾 (tension arcs) · 查重 (duplicate fusion)
     03 体检  scans contradictions, stale sources, orphans & missing links, spotlighting them on canvas & side inspector */
(function () {
  'use strict';
  var M = window.MinestLKModel, E = window.MinestLKEngines;
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var REL_META = {
    part_of: ['属于', '#38bdf8'], topic_point: ['要点', '#22d3ee'], derived_from: ['来源于', '#c084fc'],
    applied_to: ['应用于', '#fbbf24'], supports: ['支持', '#34d399'], contradicts: ['矛盾', '#fb7185'],
    evolved_from: ['演变自', '#f472b6'], person_event: ['人物事件', '#fb923c'], project_decision: ['项目决策', '#f59e0b'],
    related: ['相关', '#818cf8']
  };
  var CLUSTER_PAL = ['#38bdf8', '#a855f7', '#34d399', '#f59e0b', '#f472b6', '#22d3ee', '#fb923c', '#818cf8'];
  var TYPE_NAME = { concept: '概念', topic: '主题', howto: '方法', project: '项目', person: '人物', event: '事件', note: '笔记' };
  var LINT_NAME = { contradiction: '互相矛盾', stale: '来源有新版', missing: '待建页面', unsourced: '缺少出处', duplicate: '同名页面', orphan: '孤立页面', pending: '待你确认' };
  var LENSES = [
    ['overview', '全景星图', '<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="9" ry="4.2" transform="rotate(-25 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="4.2" transform="rotate(35 12 12)"/>'],
    ['links', '关联', '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="12" r="3"/><path d="M9 12h6"/>'],
    ['clusters', '归类', '<circle cx="8" cy="9" r="4.2"/><circle cx="16.5" cy="15" r="3.5"/><circle cx="17" cy="6.5" r="2.2"/>'],
    ['outline', '提纲', '<path d="M5 6h14M9 12h10M9 18h10"/><path d="M5 6v12h2M5 12h2"/>'],
    ['time', '时间', '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>'],
    ['synth', '综合', '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>'],
    ['coverage', '覆盖', '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 6"/>'],
    ['conflicts', '矛盾', '<path d="M13 3L6 13h5l-1 8 8-11h-5z"/>'],
    ['dups', '查重', '<rect x="4" y="4" width="10.5" height="10.5" rx="2.5"/><rect x="9.5" y="9.5" width="10.5" height="10.5" rx="2.5"/>']
  ];
  var ENG_ORDER = ['links', 'clusters', 'outline', 'time', 'synth', 'coverage', 'conflicts', 'dups'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function short(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function hm(t) { if (!t) return '—'; var d = new Date(t); return (d.getMonth() + 1) + '/' + ('0' + d.getDate()).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function svgIcon(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  function hexAlpha(hex, a) {
    if (!hex || hex[0] !== '#') return 'rgba(139,124,246,' + a + ')';
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function create(root, host) {
    var store = host.store();
    var s = {
      dead: false, w: 820, h: 520, t: 0, t0: 0, raf: 0,
      lens: 'overview', busy: false, touring: false, status: 'idle',
      autoOrg: true,
      data: { pages: [], sources: [], relations: [], decisions: [], insights: [], runs: [] },
      hist: {}, log: [],
      computed: { clusters: { groups: [], alone: [], umbrellas: [] }, outline: { roots: [], count: 0, placed: 0, maxDepth: 0 }, coverage: { source: null, items: [], groups: [], full: 0, part: 0, none: 0 }, conflicts: [], dups: [], temporal: { totalEvents: 0, multiSource: [], multiRev: [], events: [] }, lint: null },
      nodes: [], byId: {}, edges: [], hullData: [], treeLinks: [], radarSegs: [],
      cam: { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1 },
      hover: null, sel: null, synthPicks: [],
      pipe: {}, pipeText: '', lastAnswer: null,
      timeT: 1, timePlay: false, tMin: 0, tMax: 1,
      bursts: [], particles: []
    };

    root.innerHTML =
      '<div class="br br4">' +
        '<header class="br4-top">' +
          '<div class="br4-brand"><span class="br-tag">5.0</span><div class="br-h"><b>个人知识库 · 智能整理台</b><small>八引擎真写入整理 · 巡检一键自愈 · 与 Search 5 卡及概念工具箱互通</small></div></div>' +
          '<dl class="br-stats">' +
            '<div><dt>知识页</dt><dd data-k="pages">0</dd></div>' +
            '<div><dt>来源</dt><dd data-k="sources">0</dd></div>' +
            '<div><dt>关联</dt><dd data-k="links">0</dd></div>' +
            '<div><dt>洞察</dt><dd data-k="insights">0</dd></div>' +
            '<div><dt>健康</dt><dd data-k="score" class="hl">100</dd></div>' +
          '</dl>' +
        '</header>' +
        '<div class="br4-actions">' +
          '<div class="br4-steps" role="group" aria-label="核心三步">' +
            '<button type="button" class="br4-step" data-act4="ingest-pick"><i>01</i><b>摄入资料</b><small>拖入或粘贴</small></button>' +
            '<span class="br4-arr" aria-hidden="true">→</span>' +
            '<button type="button" class="br4-step pri" data-act4="organize"><i>02</i><b>一键整理</b><small>八引擎全自动</small></button>' +
            '<span class="br4-arr" aria-hidden="true">→</span>' +
            '<button type="button" class="br4-step" data-act4="lint"><i>03</i><b>巡检自愈</b><small>查缺口并自动修复</small></button>' +
          '</div>' +
          '<div class="br4-toggles">' +
            (host.runEC ? '<button type="button" class="br-tour" data-tour>▶ 用 EC-6 大纲跑一遍全流程</button>' : '') +
            '<label class="br-auto" title="摄入新资料后自动运行八引擎整理"><input type="checkbox" id="br-autoorg" checked><span>摄入后自动整理</span></label>' +
            '<label class="br-auto" title="有原文逐字出处的说法与高把握关联直接确认入库"><input type="checkbox" id="br-auto"><span>实证自动入库</span></label>' +
          '</div>' +
        '</div>' +
        '<nav class="br4-lenses" aria-label="引擎视角">' +
          LENSES.map(function (l) {
            return '<button type="button" class="br4-lens" data-lens="' + l[0] + '" aria-pressed="' + (l[0] === 'overview') + '">' +
              '<i>' + svgIcon(l[2]) + '</i><span>' + l[1] + '</span><em data-badge="' + l[0] + '"></em></button>';
          }).join('') +
        '</nav>' +
        '<div class="br4-body">' +
          '<div class="br-scene br4-stage" tabindex="0" aria-label="动态知识星图：支持拖拽节点、滚轮缩放、拖入文件">' +
            '<canvas></canvas>' +
            '<div class="br4-hud-top" aria-live="polite"></div>' +
            '<div class="br4-timebar" hidden>' +
              '<button type="button" class="br4-tbtn" data-act4="time-play">▶ 回放演变</button>' +
              '<input type="range" id="br4-tslider" min="0" max="1000" value="1000" aria-label="时间进度">' +
              '<span class="br4-tlabel">现在</span>' +
            '</div>' +
            '<div class="br4-zoom">' +
              '<button type="button" data-act4="zoom-in" title="放大" aria-label="放大">＋</button>' +
              '<button type="button" data-act4="zoom-out" title="缩小" aria-label="缩小">－</button>' +
              '<button type="button" data-act4="zoom-reset" title="居中复位" aria-label="居中复位">⟲</button>' +
            '</div>' +
            '<div class="br-drop">松手，自动摄入并运行八引擎整理</div>' +
          '</div>' +
          '<aside class="br4-side" aria-label="智能操作面板"></aside>' +
        '</div>' +
        '<form class="br-term">' +
          '<span class="br-ps">~/minest ›</span>' +
          '<input type="text" id="br-in" autocomplete="off" spellcheck="false" aria-label="命令行" placeholder="粘贴一段笔记回车自动摄入 · 输入问号结尾提问 · 输入 organize 或 lint">' +
          '<input type="file" id="br-file" multiple hidden accept=".txt,.md,.markdown,.html,.htm,text/*">' +
          '<span class="br-status" role="status">READY</span>' +
        '</form>' +
        '<div class="br-panels br4-panels">' +
          '<section class="br-p" data-p="vault"><h4>1/ 来源库<small>raw/</small></h4><div></div></section>' +
          '<section class="br-p" data-p="engines"><h4>2/ 八引擎状态<small>pipeline</small></h4><div></div></section>' +
          '<section class="br-p" data-p="insights"><h4>3/ 洞察与结构<small>wiki/</small></h4><div></div></section>' +
          '<section class="br-p" data-p="log"><h4>4/ 运行日志<small>log.md</small></h4><div></div></section>' +
        '</div>' +
      '</div>';

    var $ = function (q) { return root.querySelector(q); };
    var scene = $('.br4-stage'), cv = $('canvas'), ctx = cv.getContext('2d');
    var side = $('.br4-side'), hudTop = $('.br4-hud-top'), timeBar = $('.br4-timebar'), timeSlider = $('#br4-tslider'), timeLabel = $('.br4-tlabel');
    var input = $('#br-in'), statusEl = $('.br-status'), autoChk = $('#br-auto'), autoOrgChk = $('#br-autoorg');
    autoChk.checked = host.auto();

    s.ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    function setStatus(txt, cls) {
      s.status = txt;
      statusEl.textContent = txt;
      statusEl.className = 'br-status' + (cls ? ' ' + cls : '');
    }
    function spawnBurst(x, y, color, maxR) {
      if (reduce) return;
      s.bursts.push({ x: x, y: y, r: 8, maxR: maxR || 95, a: 0.85, color: color || '#ff6ec7' });
    }
    function spawnIngestStream(count) {
      if (reduce) return;
      for (var i = 0; i < (count || 18); i++) {
        s.particles.push({
          x: -s.w * 0.45, y: (Math.random() - 0.5) * s.h * 0.5,
          tx: 0, ty: 0, p: -i * 0.045, speed: 0.022 + Math.random() * 0.012,
          color: i % 2 ? '#60d7ff' : '#ff6ec7'
        });
      }
    }

    // ---------------------------------------------------------------- Load & Compute All 8 Engines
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
        rebuildGraph();
        computeTargets();
        paintChrome();
        paintSide();
        paintPanels();
        if (!s.busy) setStatus(r[0].length ? (s.status === 'ORGANIZED' || /^HEALTH/.test(s.status) || s.status === 'INDEXED' ? s.status : 'VAULT READY') : 'EMPTY BRAIN', r[0].length ? 'done' : 'warn');
      });
    }

    function rebuildGraph() {
      var d = s.data, old = s.byId, nodes = [], byId = {};
      // map cluster colors
      var clMap = {}, clIdx = {};
      (s.computed.clusters.groups || []).forEach(function (g, idx) {
        var col = CLUSTER_PAL[idx % CLUSTER_PAL.length];
        g.ids.forEach(function (id) { clMap[id] = col; clIdx[id] = idx; });
      });
      var addNode = function (raw) {
        var prev = old[raw.id];
        raw.x = prev ? prev.x : (Math.random() - 0.5) * 80;
        raw.y = prev ? prev.y : (Math.random() - 0.5) * 80;
        raw.tx = raw.x; raw.ty = raw.y; raw.alpha = prev ? prev.alpha : 0.1; raw.targetAlpha = 1;
        raw.r = raw.kind === 'insight' ? 15 : raw.subType === 'topic' ? 14 : Math.min(13, 8.5 + (raw.claimsCount || 0) * 0.9);
        nodes.push(raw); byId[raw.id] = raw;
        if (!prev && old && Object.keys(old).length) spawnBurst(raw.x, raw.y, raw.color, 65);
      };
      d.pages.forEach(function (p) {
        addNode({
          id: p.id, kind: 'page', subType: p.type || 'concept', title: p.title, label: short(p.title, 10),
          claimsCount: (p.claims || []).length, rev: p.rev || 1, sourcesCount: (p.sourceIds || []).length,
          at: p.createdAt || p.updatedAt || Date.now(), up: p.updatedAt || Date.now(),
          clusterIdx: clIdx[p.id] != null ? clIdx[p.id] : -1,
          color: clMap[p.id] || (p.type === 'topic' ? '#38bdf8' : '#a98bff'), doc: p
        });
      });
      d.decisions.forEach(function (dc) {
        if (dc.state === 'Rejected') return;
        addNode({
          id: dc.id, kind: 'decision', subType: dc.state || 'Proposed', title: dc.title, label: short(dc.title, 9),
          claimsCount: (dc.reasons || []).length, rev: dc.rev || 1, sourcesCount: (dc.sourceIds || []).length,
          at: dc.createdAt || Date.now(), up: dc.updatedAt || Date.now(),
          clusterIdx: -1, color: '#f59e0b', doc: dc
        });
      });
      d.insights.forEach(function (ins) {
        if (ins.status === 'Rejected') return;
        addNode({
          id: ins.id, kind: 'insight', subType: ins.status || 'Draft', title: ins.title, label: short(ins.title, 10),
          claimsCount: (ins.points || []).length, rev: ins.rev || 1, sourcesCount: 0,
          at: ins.createdAt || Date.now(), up: ins.updatedAt || Date.now(),
          clusterIdx: -1, color: '#facc15', doc: ins
        });
      });
      s.nodes = nodes; s.byId = byId;

      var edges = [], pairSeen = {};
      d.relations.forEach(function (rel) {
        var st = M.relationStatus(rel);
        if (st === 'rejected' || !byId[rel.from] || !byId[rel.to] || rel.from === rel.to) return;
        var pk = rel.from < rel.to ? rel.from + '|' + rel.to : rel.to + '|' + rel.from;
        pairSeen[pk] = (pairSeen[pk] || 0) + 1;
        var meta = REL_META[rel.type] || REL_META.related;
        edges.push({ id: rel.id, from: rel.from, to: rel.to, type: rel.type, typeLabel: meta[0], color: meta[1], status: st, bend: pairSeen[pk], rel: rel });
      });
      d.pages.forEach(function (p) {
        (p.links || []).forEach(function (tid) {
          if (!byId[p.id] || !byId[tid] || p.id === tid) return;
          var pk = p.id < tid ? p.id + '|' + tid : tid + '|' + p.id;
          if (pairSeen[pk]) return;
          pairSeen[pk] = 1;
          edges.push({ id: 'wk:' + p.id + '>' + tid, from: p.id, to: tid, type: 'related', typeLabel: '双链', color: '#64748b', status: 'confirmed', bend: 1, wiki: true });
        });
      });
      d.insights.forEach(function (ins) {
        if (!byId[ins.id]) return;
        (ins.supportingNodeIds || []).forEach(function (sid) {
          if (!byId[sid]) return;
          edges.push({ id: 'in:' + ins.id + '>' + sid, from: sid, to: ins.id, type: 'supports', typeLabel: '支撑洞察', color: '#facc15', status: 'confirmed', bend: 1, insightTie: true });
        });
      });
      s.edges = edges;

      // Time range
      var times = nodes.map(function (n) { return n.at; }).filter(Boolean);
      s.tMin = times.length ? Math.min.apply(null, times) : Date.now() - 60000;
      s.tMax = times.length ? Math.max.apply(null, times) : Date.now();
      if (s.tMax <= s.tMin) s.tMax = s.tMin + 60000;
    }

    // ---------------------------------------------------------------- 9 Spatial Formations on One Canvas
    function computeTargets() {
      var W = Math.max(520, s.w), H = Math.max(380, s.h);
      var nodes = s.nodes, N = nodes.length;
      s.hullData = []; s.treeLinks = []; s.radarSegs = [];
      nodes.forEach(function (n) { n.targetAlpha = 1; });
      if (!N) return;

      var lens = s.lens;
      var cl = s.computed.clusters;

      if (lens === 'overview' || lens === 'links') {
        // Balanced radial + force relaxation so labels never pile up
        var groups = cl.groups || [], placed = {};
        var innerR = lens === 'overview' ? Math.min(W, H) * 0.23 : Math.min(W, H) * 0.14;
        var outerR = Math.min(W * 0.41, H * 0.41);
        (cl.umbrellas || []).forEach(function (u, i) {
          var un = s.byId[u.id];
          if (un) { un.tx = i * 60; un.ty = lens === 'overview' ? -innerR * 0.82 : 0; placed[un.id] = 1; }
        });
        groups.forEach(function (g, gi) {
          var baseA = -Math.PI / 2 + (gi / Math.max(1, groups.length)) * Math.PI * 2;
          var cx = Math.cos(baseA) * (innerR + (outerR - innerR) * 0.48) * (W > H ? 1.18 : 1);
          var cy = Math.sin(baseA) * (innerR + (outerR - innerR) * 0.42);
          g.ids.forEach(function (id, idx) {
            var nd = s.byId[id]; if (!nd || placed[id]) return;
            placed[id] = 1;
            if (idx === 0) { nd.tx = cx; nd.ty = cy; }
            else {
              var subA = baseA + ((idx - 1) / Math.max(1, g.ids.length - 1) - 0.5) * 1.4 + idx * 0.55;
              var subR = 54 + Math.min(82, g.ids.length * 8) * ((idx % 2) ? 0.78 : 1.08);
              nd.tx = cx + Math.cos(subA) * subR; nd.ty = cy + Math.sin(subA) * subR * 0.85;
            }
          });
        });
        var rest = nodes.filter(function (n) { return !placed[n.id]; });
        rest.forEach(function (nd, i) {
          var a = -Math.PI / 2 + (i / Math.max(1, rest.length)) * Math.PI * 2 + 0.35;
          var rr = nd.kind === 'insight' ? outerR * 1.02 : outerR * 0.88;
          nd.tx = Math.cos(a) * rr * (W > H ? 1.22 : 1); nd.ty = Math.sin(a) * rr * 0.88;
        });
        relaxCollisions(nodes, 96, 36, lens === 'overview' ? 78 : 0);
      } else if (lens === 'clusters') {
        var gs = cl.groups || [], used = {};
        var G = gs.length;
        (cl.umbrellas || []).forEach(function (u) {
          var un = s.byId[u.id];
          if (un) { un.tx = 0; un.ty = 0; used[un.id] = 1; }
        });
        gs.forEach(function (g, gi) {
          var a = -Math.PI / 2 + (gi / Math.max(1, G)) * Math.PI * 2;
          var rxCluster = G === 1 ? 0 : W * 0.32, ryCluster = G === 1 ? 0 : H * 0.31;
          var gx = Math.cos(a) * rxCluster, gy = Math.sin(a) * ryCluster;
          var col = CLUSTER_PAL[gi % CLUSTER_PAL.length];
          var memberR = Math.max(42, Math.min(66, 28 + g.ids.length * 4.6));
          g.ids.forEach(function (id, idx) {
            var nd = s.byId[id]; if (!nd) return;
            used[id] = 1;
            if (idx === 0) { nd.tx = gx; nd.ty = gy; }
            else {
              var ma = -Math.PI / 2 + ((idx - 1) / Math.max(1, g.ids.length - 1)) * Math.PI * 2;
              nd.tx = gx + Math.cos(ma) * memberR * 1.12; nd.ty = gy + Math.sin(ma) * memberR * 0.88;
            }
          });
          s.hullData.push({ name: g.name, count: g.ids.length, x: gx, y: gy, rx: memberR * 1.12 + 32, ry: memberR * 0.88 + 26, color: col, hubId: g.hubId });
        });
        var orphans = nodes.filter(function (n) { return !used[n.id]; });
        orphans.forEach(function (nd, i) {
          nd.tx = -W * 0.38 + (i % 8) * (W * 0.76 / Math.max(1, Math.min(7, orphans.length - 1 || 1)));
          nd.ty = H * 0.42 - Math.floor(i / 8) * 34;
        });
        relaxCollisions(nodes, 82, 30, 0);
      } else if (lens === 'outline') {
        var ol = s.computed.outline, placedTree = {}, leafIdx = 0;
        var roots = (ol.roots || []).filter(function (r) { return r.children && r.children.length; });
        if (!roots.length) roots = (ol.roots || []).slice(0, 12);
        var countLeaves = function (node) {
          if (!node.children || !node.children.length) return 1;
          return node.children.reduce(function (acc, ch) { return acc + countLeaves(ch); }, 0);
        };
        var totalLeaves = Math.max(1, roots.reduce(function (acc, r) { return acc + countLeaves(r); }, 0));
        var maxD = Math.max(1, ol.maxDepth || 1);
        var xLeft = -W * 0.4, xSpan = W * 0.68, yTop = -H * 0.41, ySpan = H * 0.8;
        var layoutTree = function (tNode, depth) {
          var nd = s.byId[tNode.id];
          placedTree[tNode.id] = 1;
          var myY, isLeaf = !tNode.children || !tNode.children.length, ord = leafIdx;
          if (isLeaf) {
            myY = yTop + (leafIdx + 0.5) / totalLeaves * ySpan;
            leafIdx++;
          } else {
            var childYs = tNode.children.map(function (ch) {
              var cy = layoutTree(ch, depth + 1);
              s.treeLinks.push({ from: tNode.id, to: ch.id });
              return cy;
            });
            myY = (childYs[0] + childYs[childYs.length - 1]) / 2;
          }
          if (nd) {
            var stag = isLeaf && totalLeaves > 10 ? (ord % 2 ? 58 : -14) : 0;
            nd.tx = xLeft + (depth / maxD) * xSpan + stag;
            nd.ty = myY;
          }
          return myY;
        };
        roots.forEach(function (r) { layoutTree(r, 0); });
        var unplaced = nodes.filter(function (n) { return !placedTree[n.id]; });
        unplaced.forEach(function (nd, i) {
          nd.tx = xLeft + (i / Math.max(1, unplaced.length - 1 || 1)) * xSpan;
          nd.ty = H * 0.42;
          nd.targetAlpha = 0.65;
        });
      } else if (lens === 'time') {
        var sorted = nodes.slice().sort(function (a, b) { return a.at - b.at; });
        var x0 = -W * 0.39, xW = W * 0.78;
        sorted.forEach(function (nd, i) {
          var ratio = sorted.length > 1 ? i / (sorted.length - 1) : 0.5;
          nd.tx = x0 + ratio * xW;
          var lane = nd.clusterIdx >= 0 ? (nd.clusterIdx % 5) - 2 : (i % 5) - 2;
          nd.ty = lane * Math.min(58, H * 0.13) + ((i % 2) ? 14 : -14);
        });
        relaxCollisions(nodes, 78, 30, 0);
      } else if (lens === 'synth') {
        var insights = nodes.filter(function (n) { return n.kind === 'insight'; });
        var supSet = {};
        insights.forEach(function (ins, ii) {
          var ix = insights.length === 1 ? 0 : (ii - (insights.length - 1) / 2) * Math.min(260, W * 0.34);
          ins.tx = ix; ins.ty = -18;
          var sups = (ins.doc.supportingNodeIds || []).filter(function (id) { return s.byId[id]; });
          sups.forEach(function (sid, si) {
            supSet[sid] = 1;
            var a = -Math.PI / 2 + (si / Math.max(1, sups.length)) * Math.PI * 2;
            var sn = s.byId[sid];
            sn.tx = ix + Math.cos(a) * 118; sn.ty = -18 + Math.sin(a) * 105;
          });
        });
        var others = nodes.filter(function (n) { return n.kind !== 'insight' && !supSet[n.id]; });
        others.forEach(function (nd, i) {
          var picked = s.synthPicks.indexOf(nd.id) >= 0;
          if (picked) {
            var pi = s.synthPicks.indexOf(nd.id), pa = -Math.PI / 2 + (pi / Math.max(1, s.synthPicks.length)) * Math.PI * 2;
            nd.tx = Math.cos(pa) * 90; nd.ty = Math.sin(pa) * 90;
          } else {
            var oa = -Math.PI / 2 + (i / Math.max(1, others.length)) * Math.PI * 2;
            nd.tx = Math.cos(oa) * W * 0.4; nd.ty = Math.sin(oa) * H * 0.39;
            nd.targetAlpha = insights.length ? 0.55 : 0.9;
          }
        });
      } else if (lens === 'coverage') {
        var cov = s.computed.coverage, R = Math.min(W, H) * 0.31;
        if (cov && cov.items.length) {
          var nSeg = cov.items.length, gap = 0.07, totalA = Math.PI * 2 - gap * cov.groups.length, stepA = totalA / nSeg, curA = -Math.PI / 2, idx = 0;
          var matchedNode = {};
          cov.groups.forEach(function (g, gi) {
            var cnt = g.full + g.part + g.none, startA = curA;
            for (var j = 0; j < cnt; j++, idx++) {
              var it = cov.items[idx], a0 = curA + 0.008, a1 = curA + stepA - 0.008, mid = (a0 + a1) / 2;
              s.radarSegs.push({ idx: idx, item: it, a0: a0, a1: a1, mid: mid, r: R, groupIdx: gi });
              if (it.pageId && s.byId[it.pageId] && !matchedNode[it.pageId]) {
                matchedNode[it.pageId] = 1;
                var mn = s.byId[it.pageId];
                mn.tx = Math.cos(mid) * (R * 0.56); mn.ty = Math.sin(mid) * (R * 0.56);
              }
              curA += stepA;
            }
            s.radarSegs[s.radarSegs.length - 1].groupLabel = { text: short(g.head, 6) + ' ' + g.full + '/' + cnt, mid: (startA + curA) / 2 };
            curA += gap;
          });
          var restC = nodes.filter(function (n) { return !matchedNode[n.id]; });
          restC.forEach(function (nd, i) {
            var a = -Math.PI / 2 + (i / Math.max(1, restC.length)) * Math.PI * 2;
            nd.tx = Math.cos(a) * (W * 0.43); nd.ty = Math.sin(a) * (H * 0.42);
            nd.targetAlpha = 0.35;
          });
          relaxCollisions(nodes.filter(function (n) { return matchedNode[n.id]; }), 72, 26, 48);
        }
      } else if (lens === 'conflicts' || lens === 'dups') {
        var list = lens === 'conflicts' ? s.computed.conflicts : s.computed.duplicates;
        var hotIds = {};
        list.slice(0, 4).forEach(function (pair, pi) {
          var na = s.byId[pair.a.pageId], nb = s.byId[pair.b.pageId];
          var py = (pi - (Math.min(4, list.length) - 1) / 2) * 86;
          var sep = lens === 'conflicts' ? 145 : 92;
          if (na && !hotIds[na.id]) { na.tx = -sep; na.ty = py; hotIds[na.id] = 1; }
          if (nb && !hotIds[nb.id]) { nb.tx = nb === na ? 0 : sep; nb.ty = py; hotIds[nb.id] = 1; }
          if (na && nb && na === nb) { na.tx = 0; na.ty = py; }
        });
        var bg = nodes.filter(function (n) { return !hotIds[n.id]; });
        bg.forEach(function (nd, i) {
          var a = -Math.PI / 2 + (i / Math.max(1, bg.length)) * Math.PI * 2;
          nd.tx = Math.cos(a) * W * 0.41; nd.ty = Math.sin(a) * H * 0.4;
          nd.targetAlpha = list.length ? 0.22 : 0.75;
        });
      }

      if (reduce) {
        nodes.forEach(function (n) { n.x = n.tx; n.y = n.ty; n.alpha = n.targetAlpha; });
      }
    }

    function relaxCollisions(list, minW, minH, coreR) {
      for (var iter = 0; iter < 28; iter++) {
        for (var i = 0; i < list.length; i++) {
          var a = list[i];
          if (coreR > 0) {
            var dc = Math.hypot(a.tx, a.ty) || 1;
            if (dc < coreR) { a.tx = (a.tx / dc) * coreR; a.ty = (a.ty / dc) * coreR; }
          }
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

    // ---------------------------------------------------------------- 60fps Canvas Renderer
    function stepPhysics() {
      var k = reduce ? 1 : 0.11;
      s.cam.x += (s.cam.tx - s.cam.x) * 0.16;
      s.cam.y += (s.cam.ty - s.cam.y) * 0.16;
      s.cam.z += (s.cam.tz - s.cam.z) * 0.16;
      var since = s.t - (s.morphAt || 0);
      s.ptr.x += (s.ptr.tx - s.ptr.x) * 0.08; s.ptr.y += (s.ptr.ty - s.ptr.y) * 0.08;
      s.nodes.forEach(function (n) {
        if (!n.dragging) {
          if (reduce) { n.x = n.tx; n.y = n.ty; n.vx = n.vy = 0; }
          else if (since >= (n.delay || 0)) {
            // a damped spring: nodes leave in a wave from the centre, overshoot a little and settle
            n.vx = ((n.vx || 0) + (n.tx - n.x) * 0.075) * 0.8;
            n.vy = ((n.vy || 0) + (n.ty - n.y) * 0.075) * 0.8;
            n.x += n.vx; n.y += n.vy;
          }
        } else { n.vx = n.vy = 0; }
        n.alpha += (n.targetAlpha - n.alpha) * 0.14;
      });
      if (s.timePlay && s.lens === 'time') {
        s.timeT += 0.0045;
        if (s.timeT >= 1) { s.timeT = 1; s.timePlay = false; updateTimeBar(); }
        else updateTimeBar(true);
      }
    }

    function worldToScreen(wx, wy) {
      return { x: s.w / 2 + (wx + s.cam.x) * s.cam.z, y: s.h / 2 + (wy + s.cam.y) * s.cam.z };
    }
    function screenToWorld(sx, sy) {
      return { x: (sx - s.w / 2) / s.cam.z - s.cam.x, y: (sy - s.h / 2) / s.cam.z - s.cam.y };
    }

    function drawCanvas(t) {
      var w = s.w, h = s.h;
      ctx.clearRect(0, 0, w, h);

      // Backdrop: two slow nebulae and three depth layers of stars that drift against the camera and the pointer
      var LENS_TINT = { overview: '#a98bff', links: '#60a5fa', clusters: '#ff6ec7', outline: '#34d399', time: '#60d7ff', synth: '#fbbf24', coverage: '#38bdf8', conflicts: '#fb7185', dups: '#fbbf24' };
      var tint = LENS_TINT[s.lens] || '#a98bff';
      var nx = w * (0.5 + Math.sin(t * 0.07) * 0.22) - s.ptr.x * 30, ny = h * (0.42 + Math.cos(t * 0.05) * 0.18) - s.ptr.y * 30;
      var neb = ctx.createRadialGradient(nx, ny, 0, nx, ny, Math.max(w, h) * 0.62);
      neb.addColorStop(0, hexAlpha(tint, 0.16)); neb.addColorStop(0.5, hexAlpha(tint, 0.05)); neb.addColorStop(1, hexAlpha(tint, 0));
      ctx.fillStyle = neb; ctx.fillRect(0, 0, w, h);
      var nx2 = w * (0.72 + Math.cos(t * 0.06) * 0.16), ny2 = h * (0.7 + Math.sin(t * 0.08) * 0.14);
      var neb2 = ctx.createRadialGradient(nx2, ny2, 0, nx2, ny2, Math.max(w, h) * 0.45);
      neb2.addColorStop(0, 'rgba(96,165,250,0.10)'); neb2.addColorStop(1, 'rgba(96,165,250,0)');
      ctx.fillStyle = neb2; ctx.fillRect(0, 0, w, h);
      if (!s.stars) { s.stars = []; for (var si0 = 0; si0 < 150; si0++) { var sd = (si0 * 9301 + 49297) % 233280 / 233280, sd2 = (si0 * 4621 + 1013) % 7919 / 7919; s.stars.push({ x: sd, y: sd2, d: 0.25 + (si0 % 3) * 0.35, ph: si0 * 1.7, pk: si0 % 11 === 0 }); } }
      for (var gi = 0; gi < s.stars.length; gi++) {
        var stx = s.stars[gi], par = stx.d * 46;
        var gx = (((stx.x * w + s.cam.x * stx.d * 0.5 - s.ptr.x * par) % w) + w) % w;
        var gy = (((stx.y * h + s.cam.y * stx.d * 0.5 - s.ptr.y * par) % h) + h) % h;
        var tw = reduce ? 0.6 : 0.45 + 0.55 * Math.abs(Math.sin(t * (0.6 + stx.d) + stx.ph));
        ctx.fillStyle = stx.pk ? hexAlpha(tint, 0.75 * tw) : 'rgba(190,200,255,' + (0.1 + stx.d * 0.42) * tw + ')';
        var sz = 0.7 + stx.d * 1.5; ctx.fillRect(gx, gy, sz, sz);
      }

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(s.cam.z, s.cam.z);
      ctx.translate(s.cam.x, s.cam.y);

      var lens = s.lens;
      var cutoffTime = lens === 'time' ? (s.tMin + s.timeT * (s.tMax - s.tMin)) : Infinity;

      // 1. Formation-specific underlays
      if (lens === 'overview' || !s.nodes.length) {
        drawCoreGem(ctx, t, lens === 'overview' && s.nodes.length ? 0.88 : 1);
      }
      if (lens === 'clusters') {
        s.hullData.forEach(function (hl, hi) {
          var grad = ctx.createRadialGradient(hl.x, hl.y, 8, hl.x, hl.y, Math.max(hl.rx, hl.ry));
          grad.addColorStop(0, hexAlpha(hl.color, 0.2));
          grad.addColorStop(1, hexAlpha(hl.color, 0.02));
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.ellipse(hl.x, hl.y, hl.rx, hl.ry, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = hexAlpha(hl.color, 0.45); ctx.lineWidth = 1.3; ctx.setLineDash([5, 6]);
          ctx.lineDashOffset = -t * 10 * (hi % 2 ? 1 : -1);
          ctx.beginPath(); ctx.ellipse(hl.x, hl.y, hl.rx, hl.ry, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillStyle = hl.color; ctx.textAlign = 'center';
          ctx.fillText(hl.name + ' · ' + hl.count + ' 页', hl.x, hl.y - hl.ry - 8);
        });
      }
      if (lens === 'outline') {
        var maxD = Math.max(1, s.computed.outline.maxDepth || 1), xL = -Math.max(520, w) * 0.38, xS = Math.max(520, w) * 0.74;
        for (var dl = 0; dl <= maxD; dl++) {
          var colX = xL + (dl / maxD) * xS;
          ctx.strokeStyle = 'rgba(99,115,170,0.16)'; ctx.setLineDash([3, 6]);
          ctx.beginPath(); ctx.moveTo(colX, -h * 0.42); ctx.lineTo(colX, h * 0.38); ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '600 10.5px ui-monospace, monospace'; ctx.fillStyle = 'rgba(140,156,204,0.6)'; ctx.textAlign = 'center';
          ctx.fillText('L' + (dl + 1), colX, -h * 0.43);
        }
        s.treeLinks.forEach(function (tl, ti) {
          var a = s.byId[tl.from], b = s.byId[tl.to]; if (!a || !b) return;
          var mx = (a.x + b.x) / 2;
          ctx.strokeStyle = hexAlpha(b.color, 0.52); ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y); ctx.stroke();
          if (!reduce) {
            var u = (t * 0.45 + ti * 0.13) % 1, iu = 1 - u;
            var px = iu * iu * iu * a.x + 3 * iu * iu * u * mx + 3 * iu * u * u * mx + u * u * u * b.x;
            var py = iu * iu * iu * a.y + 3 * iu * iu * u * a.y + 3 * iu * u * u * b.y + u * u * u * b.y;
            ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(px, py, 2.3, 0, Math.PI * 2); ctx.fill();
          }
        });
      }
      if (lens === 'time') {
        var tx0 = -Math.max(520, w) * 0.39, txW = Math.max(520, w) * 0.78, sweepX = tx0 + s.timeT * txW;
        ctx.strokeStyle = 'rgba(96,215,255,0.22)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(tx0, 0); ctx.lineTo(tx0 + txW, 0); ctx.stroke();
        // glowing sweeper beam
        var bg = ctx.createLinearGradient(sweepX - 50, 0, sweepX, 0);
        bg.addColorStop(0, 'rgba(255,110,199,0)'); bg.addColorStop(1, 'rgba(255,110,199,0.2)');
        ctx.fillStyle = bg; ctx.fillRect(sweepX - 50, -h * 0.44, 50, h * 0.88);
        ctx.strokeStyle = '#ff6ec7'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sweepX, -h * 0.44); ctx.lineTo(sweepX, h * 0.44); ctx.stroke();
      }
      if (lens === 'coverage' && s.radarSegs.length) {
        s.radarSegs.forEach(function (seg) {
          var isSel = s.sel && s.sel.kind === 'cov' && s.sel.idx === seg.idx;
          var col = seg.item.level === 'full' ? '#34d399' : seg.item.level === 'part' ? '#fbbf24' : '#263354';
          ctx.strokeStyle = col; ctx.lineWidth = isSel ? 24 : 17;
          ctx.beginPath(); ctx.arc(0, 0, seg.r, seg.a0, seg.a1); ctx.stroke();
          if (seg.item.pageId && s.byId[seg.item.pageId]) {
            var nd = s.byId[seg.item.pageId];
            var sx = Math.cos(seg.mid) * (seg.r - 10), sy = Math.sin(seg.mid) * (seg.r - 10);
            ctx.strokeStyle = hexAlpha(col, 0.45); ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx * 0.4, sy * 0.4, nd.x, nd.y); ctx.stroke();
          }
          if (seg.groupLabel) {
            var gl = seg.groupLabel, lx = Math.cos(gl.mid) * (seg.r + 26), ly = Math.sin(gl.mid) * (seg.r + 26);
            ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
            ctx.fillStyle = '#cbd5ff';
            ctx.textAlign = Math.cos(gl.mid) > 0.25 ? 'left' : Math.cos(gl.mid) < -0.25 ? 'right' : 'center';
            ctx.fillText(gl.text, lx, ly + 4);
          }
        });
        var cov = s.computed.coverage, pct = cov.items.length ? Math.round(cov.full / cov.items.length * 100) : 0;
        ctx.font = '800 30px -apple-system, BlinkMacSystemFont, sans-serif'; ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
        ctx.fillText(pct + '%', 0, -4);
        ctx.font = '500 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif'; ctx.fillStyle = '#94a3b8';
        ctx.fillText('已掌握 ' + cov.full + ' / ' + cov.items.length, 0, 16);
      }

      // 2. Edges (on overview, links, clusters, time, synth)
      if (lens !== 'outline' && lens !== 'coverage') {
        var focusId = s.hover && s.hover.kind === 'node' ? s.hover.id : (s.sel && s.sel.kind === 'node' ? s.sel.id : '');
        s.edges.forEach(function (e, ei) {
          var a = s.byId[e.from], b = s.byId[e.to]; if (!a || !b) return;
          if (lens === 'time' && (a.at > cutoffTime || b.at > cutoffTime)) return;
          if (lens === 'synth' && !e.insightTie && a.kind !== 'insight' && b.kind !== 'insight') return;
          var isSelEdge = (s.sel && s.sel.kind === 'edge' && s.sel.id === e.id) || (s.hover && s.hover.kind === 'edge' && s.hover.id === e.id);
          var connected = !focusId || e.from === focusId || e.to === focusId;
          var alpha = isSelEdge ? 1 : !connected ? 0.08 : (lens === 'conflicts' || lens === 'dups') ? 0.12 : (e.status === 'suggested' ? 0.72 : 0.56);
          var dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1;
          var curveK = Math.min(36, dist * 0.15) * (e.bend % 2 ? 1 : -1);
          var mx = (a.x + b.x) / 2 - (dy / dist) * curveK, my = (a.y + b.y) / 2 + (dx / dist) * curveK;
          e.mx = (a.x + b.x) * 0.25 + mx * 0.5; e.my = (a.y + b.y) * 0.25 + my * 0.5;

          ctx.strokeStyle = hexAlpha(e.color, alpha);
          ctx.lineWidth = isSelEdge ? 3 : (e.status === 'suggested' ? 2 : 1.6);
          if (e.status === 'suggested') { ctx.setLineDash([5, 5]); if (!reduce) ctx.lineDashOffset = -t * 16; }
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
          ctx.setLineDash([]);

          // Travelling light pulse on confirmed typed edges
          if (!reduce && e.status === 'confirmed' && connected && alpha > 0.3 && !e.wiki) {
            var u = (t * 0.38 + ei * 0.19) % 1, iu = 1 - u;
            var px = iu * iu * a.x + 2 * iu * u * mx + u * u * b.x;
            var py = iu * iu * a.y + 2 * iu * u * my + u * u * b.y;
            ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2); ctx.fill();
          }

          // Relation pill on links lens or selected/hovered edge
          if (isSelEdge || (lens === 'links' && !e.wiki && s.edges.length <= 42 && connected)) {
            ctx.font = '600 10px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
            var tw = ctx.measureText(e.typeLabel).width + 10;
            ctx.fillStyle = 'rgba(8,12,26,0.9)';
            roundRect(ctx, e.mx - tw / 2, e.my - 8, tw, 16, 8); ctx.fill();
            ctx.strokeStyle = hexAlpha(e.color, 0.8); ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = e.color; ctx.textAlign = 'center';
            ctx.fillText(e.typeLabel, e.mx, e.my + 3.5);
          }
        });
      }

      // 3. Special Conflict Lightning & Duplicate Fusion Bridges
      if (lens === 'conflicts') {
        s.computed.conflicts.slice(0, 4).forEach(function (cf) {
          var a = s.byId[cf.a.pageId], b = s.byId[cf.b.pageId]; if (!a || !b) return;
          if (a === b) {
            ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 14 + Math.sin(t * 6) * 3, 0, Math.PI * 2); ctx.stroke();
            ctx.font = '700 11px -apple-system, sans-serif'; ctx.fillStyle = '#fb7185'; ctx.textAlign = 'center';
            ctx.fillText('⚡ ' + cf.why, a.x, a.y - a.r - 20);
          } else {
            ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(a.x, a.y);
            for (var stp = 1; stp < 12; stp++) {
              var k2 = stp / 12, lx = a.x + (b.x - a.x) * k2, ly = a.y + (b.y - a.y) * k2 + Math.sin(k2 * 18 + t * 14) * (reduce ? 5 : 9);
              ctx.lineTo(lx, ly);
            }
            ctx.lineTo(b.x, b.y); ctx.stroke();
            ctx.font = '700 11px -apple-system, sans-serif'; ctx.fillStyle = '#fda4af'; ctx.textAlign = 'center';
            ctx.fillText('⚡ ' + cf.why, (a.x + b.x) / 2, (a.y + b.y) / 2 - 14);
          }
        });
      }
      if (lens === 'dups') {
        s.computed.duplicates.slice(0, 4).forEach(function (dp) {
          var a = s.byId[dp.a.pageId], b = s.byId[dp.b.pageId]; if (!a || !b) return;
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.2; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
          var cx2 = (a.x + b.x) / 2, cy2 = (a.y + b.y) / 2 - 16;
          ctx.fillStyle = 'rgba(251,191,36,0.2)'; ctx.beginPath(); ctx.arc(cx2, cy2, 16, 0, Math.PI * 2); ctx.fill();
          ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = '#fde68a'; ctx.textAlign = 'center';
          ctx.fillText('⇄ ' + Math.round(dp.score * 100) + '%', cx2, cy2 + 4);
        });
      }

      // 4. Particles & Shockwaves (light adds up where they cross)
      ctx.globalCompositeOperation = 'lighter';
      for (var pi = s.particles.length - 1; pi >= 0; pi--) {
        var pt = s.particles[pi]; pt.p += pt.speed;
        if (pt.p >= 1) { spawnBurst(0, 0, pt.color, 55); s.particles.splice(pi, 1); continue; }
        if (pt.p < 0) continue;
        var px2 = pt.x + (pt.tx - pt.x) * pt.p, py2 = pt.y + (pt.ty - pt.y) * pt.p + Math.sin(pt.p * 9) * 14;
        ctx.fillStyle = hexAlpha(pt.color, 0.25); ctx.beginPath(); ctx.arc(px2, py2, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(px2, py2, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      for (var bi = s.bursts.length - 1; bi >= 0; bi--) {
        var br = s.bursts[bi]; br.r += (br.maxR - br.r) * 0.12; br.a *= 0.91;
        if (br.a < 0.03) { s.bursts.splice(bi, 1); continue; }
        ctx.strokeStyle = hexAlpha(br.color, br.a); ctx.lineWidth = 2 + br.a * 3;
        ctx.beginPath(); ctx.arc(br.x, br.y, br.r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = hexAlpha(br.color, br.a * 0.35); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(br.x, br.y, br.r * 0.62, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';

      // 5. Nodes (Crisp glowing orbs + readable pill labels)
      var focusNodeId = s.hover && s.hover.kind === 'node' ? s.hover.id : (s.sel && s.sel.kind === 'node' ? s.sel.id : '');
      var neighborMap = {};
      if (focusNodeId) {
        neighborMap[focusNodeId] = 1;
        s.edges.forEach(function (e) { if (e.from === focusNodeId) neighborMap[e.to] = 1; if (e.to === focusNodeId) neighborMap[e.from] = 1; });
      }
      s.nodes.forEach(function (n) {
        var unborn = lens === 'time' && n.at > cutoffTime;
        var a = unborn ? 0.1 : (focusNodeId && !neighborMap[n.id] ? Math.min(n.alpha, 0.22) : n.alpha);
        var isHover = s.hover && s.hover.kind === 'node' && s.hover.id === n.id;
        var isSel = (s.sel && s.sel.kind === 'node' && s.sel.id === n.id) || s.synthPicks.indexOf(n.id) >= 0;

        ctx.save();
        ctx.globalAlpha = Math.max(0.08, Math.min(1, a));

        // Comet streak while the node is travelling to its new place
        var spd = Math.hypot(n.vx || 0, n.vy || 0);
        if (spd > 1.2) {
          var sl = Math.min(4, 90 / spd), sxe = n.x - n.vx * sl, sye = n.y - n.vy * sl;   // never longer than 90px
          var sg = ctx.createLinearGradient(n.x, n.y, sxe, sye);
          sg.addColorStop(0, hexAlpha(n.color, 0.5)); sg.addColorStop(1, hexAlpha(n.color, 0));
          ctx.strokeStyle = sg; ctx.lineWidth = Math.min(n.r * 0.7, 2 + spd * 0.15); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(sxe, sye); ctx.stroke();
        }
        // Soft bloom, breathing out of phase so the field looks alive
        if (!unborn) {
          var bl = n.r * (2.1 + (reduce ? 0 : Math.sin(t * 1.3 + n.x * 0.01 + n.y * 0.013) * 0.25));
          var bg = ctx.createRadialGradient(n.x, n.y, n.r * 0.4, n.x, n.y, bl);
          bg.addColorStop(0, hexAlpha(n.color, 0.3)); bg.addColorStop(1, hexAlpha(n.color, 0));
          ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(n.x, n.y, bl, 0, Math.PI * 2); ctx.fill();
        }

        // Halo for multi-revision, insight, or selected node
        if (isSel || isHover || n.kind === 'insight' || (lens === 'time' && n.rev > 1 && !unborn)) {
          ctx.fillStyle = hexAlpha(n.color, isSel || isHover ? 0.32 : 0.16);
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r + (isSel ? 9 : 6), 0, Math.PI * 2); ctx.fill();
        }
        if (lens === 'time' && n.rev > 1 && !unborn) {
          ctx.strokeStyle = hexAlpha('#60d7ff', 0.75); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 5, 0, Math.PI * 2); ctx.stroke();
        }

        // Node shape: star-diamond for insight, diamond for decision, circle for page
        ctx.fillStyle = hexAlpha(n.color, 0.92);
        ctx.strokeStyle = isSel ? '#ffffff' : '#0b1022';
        ctx.lineWidth = isSel ? 2.4 : 1.6;
        if (n.kind === 'insight') {
          ctx.beginPath();
          for (var si = 0; si < 8; si++) {
            var sa = si * Math.PI / 4 - Math.PI / 2, sr = si % 2 ? n.r * 0.48 : n.r * 1.15;
            if (!si) ctx.moveTo(n.x + Math.cos(sa) * sr, n.y + Math.sin(sa) * sr);
            else ctx.lineTo(n.x + Math.cos(sa) * sr, n.y + Math.sin(sa) * sr);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (n.kind === 'decision') {
          ctx.beginPath();
          ctx.moveTo(n.x, n.y - n.r * 1.15); ctx.lineTo(n.x + n.r * 1.15, n.y);
          ctx.lineTo(n.x, n.y + n.r * 1.15); ctx.lineTo(n.x - n.r * 1.15, n.y);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.38)';
          ctx.beginPath(); ctx.arc(n.x - n.r * 0.32, n.y - n.r * 0.34, n.r * 0.3, 0, Math.PI * 2); ctx.fill();
        }

        // Crisp pill label beneath node
        ctx.font = (n.subType === 'topic' || n.kind === 'insight' ? '700 ' : '600 ') + '11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        var lw = ctx.measureText(n.label).width + 12, ly = n.y + n.r + 13;
        ctx.fillStyle = isSel ? 'rgba(30,41,82,0.95)' : 'rgba(9,13,28,0.84)';
        roundRect(ctx, n.x - lw / 2, ly - 9.5, lw, 18, 6); ctx.fill();
        if (isSel || n.subType === 'topic') {
          ctx.strokeStyle = hexAlpha(n.color, 0.7); ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.fillStyle = isSel ? '#ffffff' : '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.fillText(n.label, n.x, ly + 3.5);
        ctx.restore();
      });

      ctx.restore();
    }

    function drawCoreGem(ctx, t, scale) {
      ctx.save();
      ctx.scale(scale || 1, scale || 1);
      var pulse = reduce ? 0 : Math.sin(t * 2.2) * 3;
      var R = 52 + pulse * 0.4;
      var grad = ctx.createRadialGradient(0, 0, 4, 0, 0, R * 1.5);
      grad.addColorStop(0, s.busy ? 'rgba(255,110,199,0.42)' : 'rgba(169,139,255,0.32)');
      grad.addColorStop(1, 'rgba(169,139,255,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, R * 1.5, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = s.busy ? 'rgba(255,110,199,0.75)' : 'rgba(169,139,255,0.4)';
      ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();

      if (!reduce) {
        for (var oi = 0; oi < 3; oi++) {
          ctx.save(); ctx.rotate(t * (0.35 + oi * 0.22) * (oi % 2 ? -1 : 1) + oi * 1.1);
          ctx.strokeStyle = oi === 1 ? 'rgba(255,110,199,0.55)' : 'rgba(169,139,255,0.45)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(0, 0, R + 10 + oi * 9, (R + 10 + oi * 9) * (0.34 + oi * 0.12), 0, 0.2, Math.PI * (s.busy ? 1.7 : 1.15)); ctx.stroke();
          var oa = Math.PI * (s.busy ? 1.7 : 1.15), orx = R + 10 + oi * 9;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.cos(oa) * orx, Math.sin(oa) * orx * (0.34 + oi * 0.12), 2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      // Faceted crystal
      ctx.save();
      if (!reduce) ctx.translate(0, pulse);
      var pts = [[0, -34], [20, -10], [25, 8], [0, 34], [-25, 8], [-20, -10]];
      ctx.fillStyle = 'rgba(139,108,246,0.35)';
      ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 1.1;
      ctx.beginPath();
      pts.forEach(function (p, i) { if (!i) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.moveTo(-20, -10); ctx.lineTo(20, -10); ctx.moveTo(-25, 8); ctx.lineTo(25, 8);
      ctx.strokeStyle = 'rgba(233,213,255,0.5)'; ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    function frame(now) {
      s.raf = 0; if (s.dead) return;
      if (!s.t0) s.t0 = now;
      s.t = (now - s.t0) / 1000;
      if (document.visibilityState === 'visible') {
        stepPhysics();
        drawCanvas(s.t);
      }
      if (!reduce) s.raf = requestAnimationFrame(frame);
    }
    function requestPaint() {
      if (reduce) { stepPhysics(); drawCanvas(0); }
      else if (!s.raf) s.raf = requestAnimationFrame(frame);
    }

    // ---------------------------------------------------------------- Hit Testing & Canvas Pointer Interactions
    function hitAt(sx, sy) {
      var p = screenToWorld(sx, sy);
      for (var i = s.nodes.length - 1; i >= 0; i--) {
        var n = s.nodes[i];
        if (Math.hypot(p.x - n.x, p.y - n.y) <= n.r + 9 || (Math.abs(p.x - n.x) <= 38 && Math.abs(p.y - (n.y + n.r + 13)) <= 10)) {
          return { kind: 'node', id: n.id, node: n };
        }
      }
      if (s.lens === 'coverage' && s.radarSegs.length) {
        var rr = Math.hypot(p.x, p.y), ang = Math.atan2(p.y, p.x);
        if (ang < -Math.PI / 2) ang += Math.PI * 2;
        var seg0 = s.radarSegs[0];
        if (Math.abs(rr - seg0.r) <= 18) {
          for (var k = 0; k < s.radarSegs.length; k++) {
            var sg = s.radarSegs[k];
            if (ang >= sg.a0 && ang <= sg.a1) return { kind: 'cov', idx: sg.idx, seg: sg };
          }
        }
      }
      if (s.lens !== 'outline' && s.lens !== 'coverage') {
        for (var j = 0; j < s.edges.length; j++) {
          var e = s.edges[j];
          if (e.mx != null && Math.hypot(p.x - e.mx, p.y - e.my) <= 16) return { kind: 'edge', id: e.id, edge: e };
        }
      }
      return null;
    }

    var ptr = null;
    cv.addEventListener('pointerdown', function (ev) {
      var rect = cv.getBoundingClientRect(), sx = ev.clientX - rect.left, sy = ev.clientY - rect.top;
      var hit = hitAt(sx, sy);
      ptr = { sx: sx, sy: sy, moved: false, id: ev.pointerId, hit: hit, camX: s.cam.tx, camY: s.cam.ty };
      if (hit && hit.kind === 'node') {
        var wp = screenToWorld(sx, sy);
        ptr.node = hit.node; ptr.ox = hit.node.x - wp.x; ptr.oy = hit.node.y - wp.y;
      }
      try { cv.setPointerCapture(ev.pointerId); } catch (x) {}
    });
    cv.addEventListener('pointermove', function (ev) {
      var pr0 = cv.getBoundingClientRect(); s.ptr.tx = (ev.clientX - pr0.left) / pr0.width - 0.5; s.ptr.ty = (ev.clientY - pr0.top) / pr0.height - 0.5;
      var rect = cv.getBoundingClientRect(), sx = ev.clientX - rect.left, sy = ev.clientY - rect.top;
      if (!ptr) {
        var h = hitAt(sx, sy);
        if (JSON.stringify(h ? [h.kind, h.id, h.idx] : null) !== JSON.stringify(s.hover ? [s.hover.kind, s.hover.id, s.hover.idx] : null)) {
          s.hover = h; cv.style.cursor = h ? 'pointer' : 'grab'; requestPaint();
        }
        return;
      }
      if (!ptr.moved && Math.hypot(sx - ptr.sx, sy - ptr.sy) > 5) ptr.moved = true;
      if (!ptr.moved) return;
      if (ptr.node) {
        var wp = screenToWorld(sx, sy);
        ptr.node.dragging = true; ptr.node.x = ptr.node.tx = wp.x + ptr.ox; ptr.node.y = ptr.node.ty = wp.y + ptr.oy;
      } else {
        s.cam.tx = ptr.camX + (sx - ptr.sx) / s.cam.z;
        s.cam.ty = ptr.camY + (sy - ptr.sy) / s.cam.z;
      }
      requestPaint();
    });
    var endPtr = function (ev) {
      if (!ptr) return;
      var was = ptr; ptr = null;
      if (was.node) was.node.dragging = false;
      try { cv.releasePointerCapture(ev.pointerId); } catch (x) {}
      if (!was.moved) {
        if (was.hit && was.hit.kind === 'node' && s.lens === 'synth' && was.hit.node.kind !== 'insight') {
          var nid = was.hit.id, idx = s.synthPicks.indexOf(nid);
          if (idx >= 0) s.synthPicks.splice(idx, 1); else if (s.synthPicks.length < 6) s.synthPicks.push(nid);
          computeTargets();
        }
        s.sel = was.hit;
        paintSide();
        requestPaint();
      }
    };
    cv.addEventListener('pointerup', endPtr);
    cv.addEventListener('pointercancel', endPtr);
    cv.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var factor = ev.deltaY < 0 ? 1.12 : 0.89;
      s.cam.tz = Math.max(0.45, Math.min(2.6, s.cam.tz * factor));
      requestPaint();
    }, { passive: false });

    // ---------------------------------------------------------------- Chrome, Lenses, Right Smart Inspector & Telemetry
    function setLens(k) {
      var changed = s.lens !== k;
      s.lens = k; s.sel = null;
      s.cam.tx = 0; s.cam.ty = 0; s.cam.tz = 1;
      if (changed && !reduce) {
        s.morphAt = s.t; s.cam.z = Math.min(s.cam.z, 0.9);
        s.nodes.forEach(function (n) { n.delay = Math.min(0.42, Math.hypot(n.x, n.y) / 900); });
        spawnBurst(0, 0, '#a98bff', 260); setTimeout(function () { spawnBurst(0, 0, '#ff6ec7', 170); }, 110);
      }
      timeBar.hidden = k !== 'time';
      if (k === 'time') { s.timeT = 1; s.timePlay = false; updateTimeBar(); }
      computeTargets();
      paintChrome();
      paintSide();
      requestPaint();
    }
    function updateTimeBar(fromAnim) {
      if (!fromAnim) timeSlider.value = String(Math.round(s.timeT * 1000));
      else timeSlider.value = String(Math.round(s.timeT * 1000));
      var curT = s.tMin + s.timeT * (s.tMax - s.tMin);
      timeLabel.textContent = s.timeT >= 0.995 ? '现在' : hm(curT);
      var btn = timeBar.querySelector('[data-act4="time-play"]');
      if (btn) btn.textContent = s.timePlay ? '⏸ 暂停' : '▶ 回放演变';
    }

    function paintChrome() {
      var d = s.data, c = s.computed;
      var confLinks = d.relations.filter(function (r) { return M.relationStatus(r) === 'confirmed'; }).length +
        d.pages.reduce(function (n, p) { return n + (p.links || []).length; }, 0);
      var sugLinks = d.relations.filter(function (r) { return M.relationStatus(r) === 'suggested'; }).length;
      var activeIns = d.insights.filter(function (x) { return x.status !== 'Rejected'; }).length;
      var setStat = function (k, val) {
        var el = root.querySelector('[data-k="' + k + '"]');
        if (el && el.textContent !== String(val)) {
          el.textContent = String(val);
          if (!reduce && el.animate) el.animate([{ color: '#ff6ec7', transform: 'translateY(-2px)' }, { color: '', transform: 'none' }], { duration: 420 });
        }
      };
      setStat('pages', d.pages.length);
      setStat('sources', d.sources.length);
      setStat('links', confLinks);
      setStat('insights', activeIns);
      setStat('score', c.lint ? c.lint.score : 100);

      var badges = {
        overview: d.pages.length || '',
        links: confLinks + (sugLinks ? '+' + sugLinks : ''),
        clusters: c.clusters.groups.length || '',
        outline: c.outline.placed ? c.outline.placed + '/' + c.outline.count : '',
        time: c.temporal.totalEvents || '',
        synth: activeIns || '',
        coverage: c.coverage.source ? c.coverage.full + '/' + c.coverage.items.length : '',
        conflicts: c.conflicts.length || '',
        dups: c.duplicates.length || ''
      };
      Array.prototype.forEach.call(root.querySelectorAll('.br4-lens'), function (btn) {
        var k = btn.getAttribute('data-lens'), p = s.pipe[k];
        btn.setAttribute('aria-pressed', String(s.lens === k));
        btn.classList.toggle('running', p === 'run');
        btn.classList.toggle('done', p === 'done');
        var em = btn.querySelector('em');
        if (em) em.textContent = badges[k] ? String(badges[k]) : '';
      });

      var lensDesc = {
        overview: '全景星图 · 拖拽节点或点击上方八个引擎切换动态阵型',
        links: '关联网络 · 实线为已确认关联，流动虚线为待确认建议（点击连线确认）',
        clusters: '主题归类 · 自动识别大纲总纲，将相连概念聚合成学科星云',
        outline: '层级提纲 · 从总纲到科目再到具体概念的多层知识树',
        time: '时间演变 · 拖动下方时间轴或点击回放，查看跨资料充实过程',
        synth: '洞察熔炉 · 点击画布节点加入熔炉，提炼有引文依据的洞察卡',
        coverage: '大纲覆盖雷达 · 外环对应考试大纲全部考点，内连已掌握的知识页',
        conflicts: '矛盾张力 · 自动捕获数值偏差与正反冲突说法',
        dups: '同义查重 · 自动识别跨资料重复说法，支持一键合并原文出处'
      }[s.lens] || '';
      hudTop.textContent = s.pipeText || lensDesc;
    }

    function paintSide() {
      var d = s.data, c = s.computed;
      if (s.busy && Object.keys(s.pipe).length) {
        side.innerHTML = '<div class="br4-card"><h3>⚡ 八引擎自动整理流水线</h3><p class="sub">' + esc(s.pipeText || '正在依次运行…') + '</p><ul class="br4-pipe">' +
          ENG_ORDER.map(function (k) {
            var nm = LENSES.filter(function (l) { return l[0] === k; })[0][1], st = s.pipe[k] || 'wait';
            return '<li class="' + st + '"><i>' + (st === 'done' ? '✓' : st === 'run' ? '●' : '·') + '</i><b>' + nm + '</b><span>' + esc(s.pipeMsg && s.pipeMsg[k] || (st === 'run' ? '运行中…' : '等待')) + '</span></li>';
          }).join('') + '</ul></div>';
        return;
      }

      if (!d.pages.length && !d.sources.length) {
        side.innerHTML = '<div class="br4-card"><h3>开始构建你的知识库</h3><p class="sub">把 Markdown / TXT / 网页文件直接拖进左侧星图，或点下面一键体验完整流程：</p>' +
          '<div class="br4-stack">' +
            (host.runEC ? '<button type="button" class="br4-cta" data-tour>▶ 运行 EC-6 考试大纲全流程演示</button>' : '') +
            (host.samples ? host.samples().map(function (x, i) { return '<button type="button" class="br4-ghost" data-sample="' + i + '">导入示例：' + esc(x.label) + '</button>'; }).join('') : '') +
          '</div></div>';
        return;
      }

      // Selected item inspector
      if (s.sel) {
        if (s.sel.kind === 'node' && s.byId[s.sel.id]) {
          var nd = s.byId[s.sel.id], doc = nd.doc;
          if (nd.kind === 'insight') {
            var pts = (doc.points || []).slice(0, 4).map(function (pt) {
              return '<li><span class="tag ' + (pt.kind === 'supported' ? 'ok' : 'warn') + '">' + (pt.kind === 'supported' ? '有依据' : '假设') + '</span>' + esc(short(pt.text, 90)) + '</li>';
            }).join('');
            side.innerHTML = '<div class="br4-card"><div class="br4-ch"><span class="pill gold">洞察 · ' + esc(doc.status) + '</span><button type="button" class="x" data-act4="clear-sel">✕</button></div>' +
              '<h3>' + esc(doc.title) + '</h3><p class="sub">' + esc(short(doc.insight, 160)) + '</p>' +
              (pts ? '<ul class="br4-list">' + pts + '</ul>' : '') +
              '<div class="br4-btns">' +
                (doc.status !== 'Confirmed' ? '<button type="button" class="br4-cta" data-ins-st="Confirmed" data-id="' + esc(doc.id) + '">✓ 确认洞察</button>' : '') +
                (host.promoteInsight ? '<button type="button" class="br4-ghost" data-act4="promote-ins" data-id="' + esc(doc.id) + '">✦ 转存专题页</button>' : '') +
                '<button type="button" class="br4-ghost" data-open="' + esc(doc.id) + '">↗ 完整卡片</button>' +
              '</div></div>';
            return;
          }
          var claims = (doc.claims || []).slice(0, 4).map(function (cl) {
            return '<li>' + esc(short(cl.text, 95)) + (cl.conflictsWith && cl.conflictsWith.length ? ' <span class="tag bad">有冲突</span>' : '') + '</li>';
          }).join('');
          var relCount = s.edges.filter(function (e) { return e.from === nd.id || e.to === nd.id; }).length;
          side.innerHTML = '<div class="br4-card"><div class="br4-ch"><span class="pill">' + esc(TYPE_NAME[nd.subType] || nd.kind) + ' · v' + nd.rev + '</span><button type="button" class="x" data-act4="clear-sel">✕</button></div>' +
            '<h3>' + esc(nd.title) + '</h3>' +
            '<p class="sub">' + nd.claimsCount + ' 条说法 · ' + relCount + ' 条关联' + (nd.sourcesCount ? ' · ' + nd.sourcesCount + ' 份来源' : '') + '</p>' +
            (claims ? '<ul class="br4-list">' + claims + '</ul>' : '<p class="sub">' + esc(short(doc.markdown || doc.decision || '', 120)) + '</p>') +
            '<div class="br4-btns"><button type="button" class="br4-cta" data-open="' + esc(nd.id) + '">↗ 打开完整页面</button>' +
            (host.openForge ? '<button type="button" class="br4-ghost" data-act4="to-forge" data-title="' + esc(nd.title) + '">⚙ 送入概念工具箱</button>' : '') + '</div></div>';
          return;
        }
        if (s.sel.kind === 'edge') {
          var ed = s.edges.filter(function (x) { return x.id === s.sel.id; })[0];
          if (ed) {
            var fa = s.byId[ed.from], tb = s.byId[ed.to], q = ed.rel && (ed.rel.evidence || [])[0];
            side.innerHTML = '<div class="br4-card"><div class="br4-ch"><span class="pill" style="color:' + ed.color + '">' + esc(ed.typeLabel) + ' · ' + (ed.status === 'suggested' ? '待确认' : '已确认') + '</span><button type="button" class="x" data-act4="clear-sel">✕</button></div>' +
              '<h3>' + esc(fa ? fa.title : ed.from) + ' → ' + esc(tb ? tb.title : ed.to) + '</h3>' +
              '<p class="sub">' + esc((ed.rel && ed.rel.explanation) || '页面正文双向链接') + '</p>' +
              (q && q.quote ? '<blockquote class="br4-q">“' + esc(short(q.quote, 120)) + '”</blockquote>' : '') +
              (ed.rel ? '<div class="br4-btns">' +
                (ed.status === 'suggested' ? '<button type="button" class="br4-cta" data-link-dec="confirmed" data-id="' + esc(ed.id) + '">✓ 确认关联</button>' : '') +
                '<button type="button" class="br4-ghost" data-link-dec="rejected" data-id="' + esc(ed.id) + '">✕ 否决</button>' +
              '</div>' : '') + '</div>';
            return;
          }
        }
        if (s.sel.kind === 'cov' && s.radarSegs[s.sel.idx]) {
          var it = s.radarSegs[s.sel.idx].item;
          var lvName = { full: '已掌握', part: '部分提到', none: '尚未覆盖' }[it.level];
          side.innerHTML = '<div class="br4-card"><div class="br4-ch"><span class="pill">' + esc(it.head) + ' · ' + lvName + '</span><button type="button" class="x" data-act4="clear-sel">✕</button></div>' +
            '<h3>' + esc(it.keyTerm) + '</h3><p class="sub">' + esc(it.text) + '</p>' +
            '<div class="br4-btns">' +
              (it.pageId ? '<button type="button" class="br4-cta" data-open="' + esc(it.pageId) + '">打开“' + esc(it.by) + '”</button>'
                : '<button type="button" class="br4-cta" data-new-stub="' + esc(it.keyTerm) + '" data-stub-md="' + esc('大纲考点：' + it.text) + '">＋ 一键建立考点页</button>') +
            '</div></div>';
          return;
        }
      }

      // Lens-specific actionable drawer
      if (s.lens === 'links') {
        var sugs = s.edges.filter(function (e) { return e.status === 'suggested'; });
        side.innerHTML = '<div class="br4-card"><h3>关联引擎 · ' + sugs.length + ' 条待确认</h3><p class="sub">有原文实证的高把握关联已在整理时自动连上；其余候选一键定夺：</p>' +
          (sugs.length ? '<ul class="br4-actions-list">' + sugs.slice(0, 6).map(function (e) {
            return '<li><div><b>' + esc(s.byId[e.from].title) + ' <em>' + esc(e.typeLabel) + '</em> ' + esc(s.byId[e.to].title) + '</b><small>' + esc(short(e.rel.explanation, 54)) + '</small></div>' +
              '<span><button type="button" title="确认" data-link-dec="confirmed" data-id="' + esc(e.id) + '">✓</button><button type="button" title="否决" data-link-dec="rejected" data-id="' + esc(e.id) + '">✕</button></span></li>';
          }).join('') + '</ul>' : '<p class="ok">当前没有待确认的虚线关联。</p>') + '</div>';
        return;
      }
      if (s.lens === 'clusters') {
        var gs = c.clusters.groups || [];
        side.innerHTML = '<div class="br4-card"><h3>主题星云 · ' + gs.length + ' 组</h3><p class="sub">自动剥离顶层总纲后，按关联与大纲章节聚出的学科模块：</p><ul class="br4-list">' +
          gs.map(function (g, i) { return '<li data-focus-node="' + esc(g.hubId) + '"><span class="dot" style="background:' + CLUSTER_PAL[i % CLUSTER_PAL.length] + '"></span><b>' + esc(g.name) + '</b> <small>· ' + g.pages.length + ' 页</small></li>'; }).join('') +
          '</ul></div>';
        return;
      }
      if (s.lens === 'synth') {
        var insList = d.insights.filter(function (x) { return x.status !== 'Rejected'; });
        side.innerHTML = '<div class="br4-card"><h3>洞察熔炉 · ' + insList.length + ' 张洞察卡</h3>' +
          '<p class="sub">' + (s.synthPicks.length ? '已选 ' + s.synthPicks.length + ' 个节点，点击下方按钮立即熔炼洞察：' : '点击左侧画布中的任意 2–6 个节点，可将它们合成为一张新洞察卡。') + '</p>' +
          (s.synthPicks.length >= 2 ? '<button type="button" class="br4-cta" data-act4="synth-picked">✦ 综合所选 ' + s.synthPicks.length + ' 个节点</button>' : '') +
          (insList.length ? '<ul class="br4-list" style="margin-top:10px">' + insList.slice(0, 5).map(function (ins) {
            return '<li data-focus-node="' + esc(ins.id) + '"><span class="tag gold">' + esc(ins.status) + '</span> <b>' + esc(short(ins.title, 20)) + '</b></li>';
          }).join('') + '</ul>' : '') + '</div>';
        return;
      }
      if (s.lens === 'coverage') {
        var cov = c.coverage, gaps = (cov.items || []).filter(function (i) { return i.level === 'none'; });
        side.innerHTML = '<div class="br4-card"><h3>考点覆盖与薄弱缺口</h3>' +
          (cov.source ? '<p class="sub">对照《' + esc(short(cov.source.title, 16)) + '》：已掌握 <b>' + cov.full + '</b>，部分 <b>' + cov.part + '</b>，缺口 <b>' + cov.none + '</b>。</p>' +
            (gaps.length && host.scaffoldGaps ? '<button type="button" class="br4-cta" data-act4="scaffold">＋ 一键生成前 5 个薄弱考点脚手架</button>' : '') +
            '<ul class="br4-actions-list">' + gaps.slice(0, 5).map(function (g) {
              return '<li><div><b>' + esc(g.keyTerm) + '</b><small>' + esc(short(g.text, 38)) + '</small></div>' +
                '<button type="button" data-new-stub="' + esc(g.keyTerm) + '" data-stub-md="' + esc('大纲考点：' + g.text) + '">＋建页</button></li>';
            }).join('') + '</ul>' : '<p class="sub">导入一份带“- 考点：说明”列表的大纲资料即可开启雷达比对。</p>') + '</div>';
        return;
      }
      if (s.lens === 'conflicts') {
        var cfs = c.conflicts || [];
        side.innerHTML = '<div class="br4-card"><h3>矛盾裁决 · ' + cfs.length + ' 处</h3><p class="sub">同一主题下的数值出入与正反冲突，一键定夺：</p>' +
          (cfs.length ? '<ul class="br4-list">' + cfs.slice(0, 5).map(function (cf, ci) {
            return '<li><span class="tag bad">' + esc(cf.why) + '</span><b>' + esc(cf.a.title) + '</b><small>左：“' + esc(short(cf.a.text, 44)) + '”<br>右：“' + esc(short(cf.b.text, 44)) + '”</small>' +
              '<div class="br4-btns" style="margin-top:6px"><button type="button" class="br4-ghost" data-res-cf="' + ci + '" data-how="keep-a">存左</button><button type="button" class="br4-ghost" data-res-cf="' + ci + '" data-how="keep-b">存右</button><button type="button" class="br4-ghost" data-res-cf="' + ci + '" data-how="coexist">并存</button></div></li>';
          }).join('') + '</ul>' : '<p class="ok">未发现数值或正反冲突。</p>') + '</div>';
        return;
      }
      if (s.lens === 'dups') {
        var dps = c.duplicates || [];
        side.innerHTML = '<div class="br4-card"><h3>同义查重 · ' + dps.length + ' 处</h3><p class="sub">跨来源高度重合的说法，可一键归并原文出处：</p>' +
          (dps.length ? '<ul class="br4-actions-list">' + dps.slice(0, 5).map(function (dp, di) {
            return '<li><div><b>' + esc(dp.a.title) + ' ↔ ' + esc(dp.b.title) + ' (' + Math.round(dp.score * 100) + '%)</b><small>' + esc(short(dp.a.text, 42)) + '</small></div>' +
              (dp.kind === 'claim' ? '<button type="button" data-merge-idx="' + di + '">⇄ 合并</button>' : '') + '</li>';
          }).join('') + '</ul>' : '<p class="ok">没有重复冗余说法。</p>') + '</div>';
        return;
      }

      // Default overview / outline / time summary + last Q&A or Lint summary
      if (s.lastAnswer) {
        var ans = s.lastAnswer;
        side.innerHTML = '<div class="br4-card"><div class="br4-ch"><span class="pill">知识库回答</span><button type="button" class="x" data-act4="clear-ans">✕</button></div>' +
          '<h3>' + esc(short(ans.q, 24)) + '</h3><p class="sub">' + esc(ans.a.summary || '') + '</p>' +
          '<ul class="br4-list">' + (ans.a.points || []).slice(0, 4).map(function (pt) { return '<li>' + esc(short(pt.text, 85)) + '</li>'; }).join('') + '</ul>' +
          (ans.a.status === 'answered' ? '<div class="br4-btns"><button type="button" class="br4-cta" data-act4="save-ans">存成知识页</button></div>' : '') + '</div>';
        return;
      }
      var lt = c.lint;
      side.innerHTML = '<div class="br4-card"><h3>智能管家总览</h3><p class="sub">点击画布任意节点查看引文，或点“02 一键整理”自动跑完八个本地引擎。</p>' +
        '<ul class="br4-kv">' +
          '<li data-lens="clusters"><span>学科主题簇</span><b>' + c.clusters.groups.length + ' 组</b></li>' +
          '<li data-lens="outline"><span>提纲归位率</span><b>' + c.outline.placed + ' / ' + c.outline.count + '</b></li>' +
          '<li data-lens="coverage"><span>大纲覆盖度</span><b>' + (c.coverage.source ? c.coverage.full + ' / ' + c.coverage.items.length : '—') + '</b></li>' +
          '<li data-lens="conflicts"><span>待核对冲突</span><b class="' + (c.conflicts.length ? 'pink' : '') + '">' + c.conflicts.length + ' 处</b></li>' +
          '<li data-lens="dups"><span>可合并重复</span><b>' + c.duplicates.length + ' 处</b></li>' +
        '</ul>' +
        (lt && lt.items.length ? '<h4 class="br4-sh">体检提醒 (' + lt.score + '分)</h4><ul class="br4-list">' + lt.items.slice(0, 3).map(function (it) {
          return '<li' + (it.ids[0] ? ' data-open="' + esc(it.ids[0]) + '"' : '') + '><span class="tag ' + (it.level === 'high' ? 'bad' : 'warn') + '">' + esc(LINT_NAME[it.kind] || it.kind) + '</span> ' + esc(short(it.title, 18)) + '</li>';
        }).join('') + '</ul>' + (host.heal ? '<button type="button" class="br4-cta" data-act4="heal">🩹 一键巡检自愈修复</button>' : '') : '') + '</div>';
    }

    function paintPanels() {
      var d = s.data, c = s.computed;
      var P = function (k, html) { var el = root.querySelector('.br-p[data-p="' + k + '"] div'); if (el) el.innerHTML = html; };
      P('vault', d.sources.length ? '<ul class="br-list">' + d.sources.slice().sort(function (x, y) { return (y.createdAt || 0) - (x.createdAt || 0); }).slice(0, 5).map(function (x) {
        return '<li data-src="' + esc(x.id) + '"><b>' + esc(x.kind) + '</b>' + esc(short(x.title || x.id, 22)) + '</li>';
      }).join('') + '</ul><p class="dim">' + d.sources.length + ' 份原始资料 · 永不覆盖</p>' : '<p class="dim">raw/ 为空 · 支持拖入 .md / .txt / .html</p>');

      var bars = [
        { k: 'clusters', n: '主题簇', v: c.clusters.groups.length, max: 8 },
        { k: 'outline', n: '提纲归位', v: c.outline.placed, max: Math.max(1, c.outline.count) },
        { k: 'coverage', n: '考点掌握', v: c.coverage.full, max: Math.max(1, c.coverage.items.length || 10) },
        { k: 'conflicts', n: '冲突检测', v: c.conflicts.length, max: 5, pink: !!c.conflicts.length }
      ];
      P('engines', '<ul class="br-bars">' + bars.map(function (b) {
        return '<li data-lens="' + b.k + '"><span>' + b.n + '</span><i><u class="' + (b.pink ? 'pink' : '') + '" style="transform:scaleX(' + Math.max(0.04, Math.min(1, b.v / b.max)) + ')"></u></i><em>' + b.v + '</em></li>';
      }).join('') + '</ul><p class="dim">引擎模式：' + (host.engine() === 'cloud' ? 'Minest AI' : '100% 本机确定性算法') + '</p>');

      var ins = d.insights.filter(function (x) { return x.status !== 'Rejected'; });
      P('insights', ins.length ? '<ul class="br-list">' + ins.slice(0, 3).map(function (x) {
        return '<li data-open="' + esc(x.id) + '"><b>' + esc(x.status) + '</b>' + esc(short(x.title, 22)) + '</li>';
      }).join('') + '</ul><p class="dim">共 ' + d.pages.length + ' 页 · ' + ins.length + ' 张洞察卡</p>'
        : (d.pages.length ? '<ul class="br-list">' + d.pages.slice(0, 4).map(function (p) { return '<li data-open="' + esc(p.id) + '"><b>' + esc(TYPE_NAME[p.type] || '概念') + '</b>' + esc(short(p.title, 20)) + '</li>'; }).join('') + '</ul>' : '<p class="dim">整理后自动提炼核心簇洞察卡</p>'));

      P('log', s.log.length ? '<ol class="br-log">' + s.log.slice(-5).reverse().map(function (l) {
        return '<li class="' + esc(l.op) + '"><time>' + hm(l.at) + '</time><b>' + esc(l.op) + '</b>' + esc(short(l.text, 28)) + '</li>';
      }).join('') + '</ol>' : '<p class="dim">每次摄入、整理与巡检自动追加日志</p>');
    }

    // ---------------------------------------------------------------- Operations: Ingest, 8-Engine Auto-Organize, Lint, Tour
    function runIngest(inputs, label, skipAutoOrg) {
      if (s.busy || !inputs || !inputs.length) return Promise.resolve();
      s.busy = true; s.pipeText = '01 摄入：正在解析“' + short(label, 20) + '”…';
      setStatus('INGESTING', 'run'); paintChrome(); paintSide();
      spawnIngestStream(20);
      requestPaint();
      return host.ingest(inputs, function (stepMsg) {
        s.pipeText = '01 摄入：' + stepMsg; paintChrome();
      }).then(function (rep) {
        s.busy = false; s.pipeText = '';
        setStatus(rep.failed ? 'FAILED' : 'INDEXED', rep.failed ? 'warn' : 'done');
        spawnBurst(0, 0, '#60d7ff', 130);
        return load().then(function () {
          if (!skipAutoOrg && autoOrgChk.checked && !rep.failed && rep.wrote && host.organize) {
            return runOrganize();
          }
        });
      }, function (err) {
        s.busy = false; s.pipeText = ''; setStatus('FAILED', 'warn');
        host.toast('摄入失败：' + (err && err.message || err));
        return load();
      });
    }

    function runOrganize() {
      if (s.busy || !host.organize) return Promise.resolve();
      s.busy = true; s.pipe = {}; s.pipeMsg = {}; s.sel = null;
      ENG_ORDER.forEach(function (k) { s.pipe[k] = 'wait'; });
      setStatus('ORGANIZING', 'run');
      paintChrome(); paintSide();
      return host.organize(function (k, state, n, text) {
        s.pipe[k] = state;
        if (text) s.pipeMsg[k] = text;
        if (state === 'run') {
          s.lens = k;
          s.pipeText = '02 整理 · ' + LENSES.filter(function (l) { return l[0] === k; })[0][1] + '：' + (text || '');
          load();
          spawnBurst(0, 0, '#ff6ec7', 110);
        } else if (state === 'done') {
          paintChrome(); paintSide();
        }
      }).then(function (out) {
        s.busy = false;
        s.lens = s.computed.coverage && s.computed.coverage.source ? 'clusters' : 'overview';
        s.pipeText = '八引擎整理完成 · 连通 ' + (out.links ? out.links.n : 0) + ' 条关联，聚成 ' + (out.clusters ? out.clusters.n : 0) + ' 个主题簇';
        setStatus('ORGANIZED', 'done');
        spawnBurst(0, 0, '#34d399', 150);
        return load();
      }, function (err) {
        s.busy = false; setStatus('FAILED', 'warn');
        host.toast('整理未完成：' + (err && err.message || err));
        return load();
      });
    }

    function runLint() {
      if (s.busy) return Promise.resolve();
      s.busy = true; s.pipeText = '03 体检：正在扫描矛盾、缺页、过期来源与孤立节点…';
      setStatus('CHECKING', 'run'); paintChrome();
      return host.lint().then(function (rep) {
        s.busy = false; s.computed.lint = rep;
        s.pipeText = '体检完成 · 健康度 ' + rep.score + ' / 100' + (rep.items.length ? '（发现 ' + rep.items.length + ' 项提醒）' : '');
        setStatus('HEALTH ' + rep.score, rep.score >= 80 ? 'done' : 'warn');
        if (s.computed.conflicts.length) s.lens = 'conflicts';
        else s.lens = 'overview';
        s.sel = null;
        return load();
      }, function () { s.busy = false; return load(); });
    }

    function runHeal() {
      if (s.busy || !host.heal) return Promise.resolve();
      s.busy = true; s.pipeText = '03 自愈：正在补建缺失双链页、连接孤立页并确认实证关联…';
      setStatus('HEALING', 'run'); paintChrome();
      return host.heal().then(function (rep) {
        s.busy = false;
        s.pipeText = '自愈完成 · 健康度 ' + rep.beforeScore + ' → ' + rep.afterScore + ' / 100（修复 ' + rep.fixedTotal + ' 项）';
        setStatus('HEALTH ' + rep.afterScore, 'done');
        spawnBurst(0, 0, '#34d399', 150);
        return load();
      }, function () { s.busy = false; return load(); });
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
        .then(function () { return wait(700); })
        .then(function () { return host.heal ? runHeal() : runLint(); })
        .then(function () {
          s.touring = false; root.classList.remove('touring');
          s.lens = 'clusters'; computeTargets(); paintChrome(); paintSide(); requestPaint();
        }, function () { s.touring = false; root.classList.remove('touring'); });
    }

    function submit(raw) {
      var text = String(raw || '').trim(); if (!text || s.busy) return;
      input.value = '';
      if (/^(lint|体检|check)\b/i.test(text)) return runLint();
      if (/^(organize|整理)\b/i.test(text)) return runOrganize();
      if (/[?？]\s*$/.test(text) && host.ask) {
        s.busy = true; setStatus('ASKING', 'run');
        return host.ask(text).then(function (a) {
          s.busy = false; s.lastAnswer = { q: text, a: a }; s.sel = null;
          setStatus(a.status === 'answered' ? 'ANSWERED' : 'NO MATCH', 'done');
          paintSide();
        }, function (e) { s.busy = false; setStatus('FAILED', 'warn'); host.toast(e && e.message || String(e)); });
      }
      var title = short(text.split('\n')[0].replace(/^#+\s*/, ''), 40) || '随手笔记';
      runIngest([{ text: text, title: title }], title, false);
    }

    // ---------------------------------------------------------------- DOM Event Wiring
    $('.br-term').addEventListener('submit', function (e) { e.preventDefault(); submit(input.value); });
    input.addEventListener('paste', function (e) {
      var t = (e.clipboardData || window.clipboardData).getData('text');
      if (t && (t.length > 160 || t.indexOf('\n') >= 0)) { e.preventDefault(); submit(t); }
    });
    function handleFiles(list) {
      var fs = Array.prototype.slice.call(list || []).slice(0, 8); if (!fs.length) return;
      Promise.all(fs.map(function (f) { return f.text().then(function (t) { return { name: f.name, content: t }; }); }))
        .then(function (inputs) { runIngest(inputs, fs.length > 1 ? fs.length + ' 份文件' : fs[0].name, false); });
    }
    $('#br-file').addEventListener('change', function (e) { handleFiles(e.target.files); e.target.value = ''; });
    scene.addEventListener('dragover', function (e) {
      if (Array.prototype.indexOf.call((e.dataTransfer && e.dataTransfer.types) || [], 'Files') >= 0) { e.preventDefault(); scene.classList.add('over'); }
    });
    scene.addEventListener('dragleave', function (e) { if (!scene.contains(e.relatedTarget)) scene.classList.remove('over'); });
    scene.addEventListener('drop', function (e) { e.preventDefault(); scene.classList.remove('over'); handleFiles(e.dataTransfer && e.dataTransfer.files); });
    autoChk.addEventListener('change', function () { host.setAuto(autoChk.checked); });
    timeSlider.addEventListener('input', function () { s.timePlay = false; s.timeT = +timeSlider.value / 1000; updateTimeBar(true); requestPaint(); });

    root.addEventListener('click', function (ev) {
      var t = ev.target, b;
      if (t.closest('[data-tour]')) { if (host.runEC) host.runEC(); return; }
      if ((b = t.closest('[data-lens]'))) { if (!s.busy) setLens(b.getAttribute('data-lens')); return; }
      if ((b = t.closest('[data-act4]'))) {
        var act = b.getAttribute('data-act4');
        if (act === 'ingest-pick') return $('#br-file').click();
        if (act === 'organize') return runOrganize();
        if (act === 'lint') return runLint();
        if (act === 'heal') return runHeal();
        if (act === 'scaffold' && host.scaffoldGaps) {
          return host.scaffoldGaps(5).then(function (rep) {
            if (rep && rep.created) { host.toast('已自动生成 ' + rep.created + ' 个薄弱考点脚手架'); spawnBurst(0, 0, '#38bdf8', 120); load(); }
          });
        }
        if (act === 'promote-ins' && host.promoteInsight) {
          return host.promoteInsight(b.getAttribute('data-id')).then(function (rep) {
            if (rep && rep.ok) { host.toast('已转存为专题页《' + rep.title + '》'); load(); }
          });
        }
        if (act === 'to-forge' && host.openForge) return host.openForge(b.getAttribute('data-title'));
        if (act === 'zoom-in') { s.cam.tz = Math.min(2.6, s.cam.tz * 1.2); return requestPaint(); }
        if (act === 'zoom-out') { s.cam.tz = Math.max(0.45, s.cam.tz / 1.2); return requestPaint(); }
        if (act === 'zoom-reset') { s.cam.tx = 0; s.cam.ty = 0; s.cam.tz = 1; return requestPaint(); }
        if (act === 'clear-sel') { s.sel = null; paintSide(); return requestPaint(); }
        if (act === 'clear-ans') { s.lastAnswer = null; return paintSide(); }
        if (act === 'save-ans' && s.lastAnswer && host.save) return host.save(s.lastAnswer.a);
        if (act === 'time-play') { if (s.timeT >= 0.995) s.timeT = 0; s.timePlay = !s.timePlay; updateTimeBar(); return requestPaint(); }
        if (act === 'synth-picked' && s.synthPicks.length >= 2 && host.synthNodes) {
          s.busy = true; setStatus('SYNTHESIZING', 'run');
          host.synthNodes(s.synthPicks.slice(), 'synthesize').then(function (res) {
            s.busy = false; s.synthPicks = []; setStatus('ORGANIZED', 'done');
            spawnBurst(0, 0, '#facc15', 130);
            return load().then(function () { if (res && res.doc) { s.sel = { kind: 'node', id: res.doc.id }; paintSide(); } });
          }, function (err) { s.busy = false; host.toast(err && err.message || String(err)); return load(); });
        }
        return;
      }
      if ((b = t.closest('[data-sample]'))) {
        var sm = host.samples()[+b.getAttribute('data-sample')];
        if (sm) runIngest(sm.inputs, sm.inputs[0].title, false);
        return;
      }
      if ((b = t.closest('[data-link-dec]'))) {
        if (!host.decideLink) return;
        var to = b.getAttribute('data-link-dec'), lid = b.getAttribute('data-id');
        host.decideLink(lid, to).then(function () {
          if (to === 'confirmed') spawnBurst(0, 0, '#34d399', 90);
          if (s.sel && s.sel.id === lid) s.sel = null;
          return load();
        });
        return;
      }
      if ((b = t.closest('[data-ins-st]'))) {
        if (host.setInsight) host.setInsight(b.getAttribute('data-id'), b.getAttribute('data-ins-st')).then(load);
        return;
      }
      if ((b = t.closest('[data-res-cf]'))) {
        var cf = s.computed.conflicts[+b.getAttribute('data-res-cf')];
        if (cf && host.resolveConflict) host.resolveConflict(cf, b.getAttribute('data-how')).then(function (w) {
          if (w && w.ok) { host.toast('已裁决该冲突并同步更新页面'); spawnBurst(0, 0, '#34d399', 110); load(); }
        });
        return;
      }
      if ((b = t.closest('[data-merge-idx]'))) {
        var pair = s.computed.duplicates[+b.getAttribute('data-merge-idx')];
        if (pair && host.mergeDup) host.mergeDup(pair).then(function (w) {
          if (w && w.ok) { host.toast('已合并重复说法并汇入出处'); spawnBurst(0, 0, '#fbbf24', 100); load(); }
          else host.toast('未能合并：' + ((w && w.error) || ''));
        });
        return;
      }
      if ((b = t.closest('[data-new-stub]'))) {
        if (host.newPage) host.newPage(b.getAttribute('data-new-stub'), b.getAttribute('data-stub-md'));
        return;
      }
      if ((b = t.closest('[data-focus-node]'))) {
        var fn = s.byId[b.getAttribute('data-focus-node')];
        if (fn) { s.sel = { kind: 'node', id: fn.id, node: fn }; s.cam.tx = -fn.x * 0.4; s.cam.ty = -fn.y * 0.4; paintSide(); requestPaint(); }
        return;
      }
      if ((b = t.closest('[data-open]'))) return host.open(b.getAttribute('data-open'));
      if ((b = t.closest('[data-src]'))) return host.open(b.getAttribute('data-src'));
    });

    function measure() {
      var r = scene.getBoundingClientRect(); if (r.width < 40) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var sizeChanged = Math.abs(s.w - r.width) > 4 || Math.abs(s.h - r.height) > 4;
      s.w = r.width; s.h = r.height;
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (sizeChanged && s.nodes.length) computeTargets();
      requestPaint();
    }

    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(scene);
    var tm = null, off = store.onChange(function (what) {
      if (!what || s.busy) return;
      clearTimeout(tm); tm = setTimeout(function () { if (!s.dead && !s.busy) load(); }, 220);
    });

    measure();
    load().then(function () { requestPaint(); });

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

  window.MinestLKBrain = { create: create };
})();
