/* Minest 个人知识库 5.0 · 概念工具箱 (window.MinestLKForge)
   Turns philosophical, ethical, behavioral, economic and systems concepts into tactile, skeuomorphic 60fps mechanical &
   optical instruments you directly manipulate on a real problem — plus a bidirectional Minest Ecosystem Dock connecting
   Search 5 卡 (`minest.lab.kw.*` / `/toolkit.html`) and Minest Knowledge (`minest.knowledge.v1` / Kanban / Golden Frameworks). */
(function () {
  'use strict';
  var M = window.MinestLKModel, B = window.MinestLKBridge, E = window.MinestLKEngines;
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var TOOLS = [
    {
      id: 'mva',
      name: '最小可行行动',
      en: 'Minimum Viable Action',
      field: '行为科学 · 启动摩擦切削台',
      color: '#34d399',
      definition: '最小可行行动是指把庞大的目标切削到启动阻力低于当前意志力阈值的两分钟微动作，先让系统产生真实位移。',
      dilemma: '想写完一份完整的年度复盘与新项目架构方案，但觉得工程太大，已经拖延了一周迟迟没动笔。'
    },
    {
      id: 'kant',
      name: '康德道德律',
      en: 'Categorical Imperative',
      field: '伦理学 · 普遍化光学棱镜',
      color: '#e2b462',
      definition: '康德定言令式要求：只按照你同时能够愿意它成为一条普遍法则的准则去行动，且永远把人当作目的而不仅是手段。',
      dilemma: '项目临近交付发现一处隐蔽边界瑕疵，如果隐瞒不说大概率没人发现且能按时上线，我该暂时隐瞒吗？'
    },
    {
      id: 'occam',
      name: '奥卡姆剃刀',
      en: "Occam's Razor",
      field: '认识论 · 冗余假设剃刀摆',
      color: '#38bdf8',
      definition: '如无必要，勿增实体：在解释同一现象的多个竞争假设中，优先保留未经证实前提最少、因果链最直接的解释。',
      dilemma: '产品新功能上线后转化率突然下跌 30%，团队同时猜了季节波动、竞品暗改、渠道变差、按钮文案、接口超时五个原因。'
    },
    {
      id: 'opcost',
      name: '机会成本天平',
      en: 'Opportunity Cost',
      field: '经济学 · 隐性代价精密天平',
      color: '#f59e0b',
      definition: '一项选择的真实成本不是账面支出，而是为了它所放弃的最高价值次优选项（Next-Best Alternative）与不可逆时间。',
      dilemma: '周末花两天时间接一个报酬 2000 元的零散外包，还是用这两天推进自己长期作品集的核心模块？'
    },
    {
      id: 'antifragile',
      name: '反脆弱杠铃台',
      en: 'Antifragile Barbell',
      field: '系统论 · 塔勒布冲击液压机',
      color: '#a855f7',
      definition: '反脆弱结构不靠预测黑天鹅，而靠杠铃配置（90% 极高安全垫守住底线 + 10% 低成本高赔率探索）从波动与冲击中获益。',
      dilemma: '手头有一笔积蓄和业余时间，是全部押注一个高风险创业方向，还是配置成稳健主业加多个小成本产品试错？'
    },
    {
      id: 'rawls',
      name: '无知之幕转盘',
      en: 'Veil of Ignorance',
      field: '政治哲学 · 罗尔斯盲抽轮盘',
      color: '#f472b6',
      definition: '无知之幕要求在不知道自己将处于规则中哪个位置（最强者或最弱者）的前提下制定制度，优先抬高最不利者的底线（Maximin）。',
      dilemma: '为跨职能小组制定新的绩效分配与容错制度，怎样避免偏向资深成员而让新人与支持岗承担过大风险？'
    }
  ];

  var DILEMMAS = [
    '拖延一周迟迟没动笔的长方案，怎么立刻破局启动？',
    '临近上线发现隐蔽瑕疵，为赶工期要不要暂时隐瞒？',
    '接短期外包赚快钱，还是投入长期核心能力建设？',
    '制定团队新分配制度，如何兼顾效率与最弱势成员底线？'
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function short(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function hexA(hex, a) {
    if (!hex || hex[0] !== '#') return 'rgba(226,180,98,' + a + ')';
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
      dead: false, w: 720, h: 460, t: 0, t0: 0, raf: 0,
      toolId: 'mva', customPage: null, libPages: [],
      problem: host.initialProblem || TOOLS[0].dilemma,
      actionNote: '打开文档只写下 3 行最丑的大纲标题（限时 2 分钟）',
      // Instrument physical parameters
      mva: { cut: 0.78, energy: 0.42, pos: 0, vel: 0 },
      kant: { univ: 0.85, selfContradict: true, asMeansOnly: true },
      occam: { gears: [
        { label: '核心日志证据', proven: true, cut: false },
        { label: '直接改动记录', proven: true, cut: false },
        { label: '未经证实猜想 A', proven: false, cut: false },
        { label: '阴谋论归因 B', proven: false, cut: true },
        { label: '小概率巧合 C', proven: false, cut: false },
        { label: '多重附带假设 D', proven: false, cut: true }
      ], bladeAnim: 0 },
      opcost: { gain: 62, nextBest: 74, timeCost: 22, angle: 0, aVel: 0 },
      antifragile: { shock: 0.68, barbell: 0.82, crystalScale: 1, hammerY: 0 },
      rawls: { floor: 0.68, inequality: 0.45, wheelA: 0, wheelV: 0.8, landed: 0 },
      lensRay: { focus: 0.72 },
      sparks: [], eco: { search5: { objects: 0, concepts: 0 }, knowledge: { boards: 0, cards: 0, courses: 0 } }
    };

    root.innerHTML =
      '<div class="fg">' +
        /* 1. Minest Ecosystem Dock: Search 5 卡 + Minest Knowledge */
        '<section class="fg-eco" aria-label="Minest 生态互通坞">' +
          '<div class="fg-eco-brand"><span class="fg-badge">5.0 互通坞</span><b>Search 5 卡 ⇄ 个人知识库 ⇄ Knowledge</b></div>' +
          '<div class="fg-eco-btns">' +
            '<span class="fg-stat" id="fg-eco-stat">扫描本机生态中…</span>' +
            '<button type="button" data-fg="pull-s5" title="从 Search 5 卡 (minest.lab.kw.*) 导入课题、概念与关系">↙ 拉取 5 卡</button>' +
            '<button type="button" data-fg="push-s5" title="把个人知识库同步到 Search 5 卡并可打开思想罗盘/框架卡">↗ 推送 5 卡</button>' +
            '<button type="button" data-fg="open-s5" title="打开 Search 5 卡工作台">打开 5 卡 ↗</button>' +
            '<i class="sep"></i>' +
            '<button type="button" data-fg="pull-kn" title="从 Minest Knowledge 看板与课程导入卡片">↙ 拉取看板/课程</button>' +
            '<button type="button" data-fg="import-fw" data-col="philosophy" title="从 Minest 黄金框架库导入哲学思维框架">＋哲学框架</button>' +
            '<button type="button" data-fg="import-fw" data-col="psychology" title="从 Minest 黄金框架库导入心理学与认知框架">＋心理框架</button>' +
            '<button type="button" data-fg="push-kn" title="把整理好的学科主题同步回 Minest Knowledge 课程门户">↗ 同步至 Knowledge</button>' +
          '</div>' +
        '</section>' +
        /* 2. Problem Clamp Bar */
        '<section class="fg-clamp">' +
          '<div class="fg-clamp-row">' +
            '<span class="fg-clamp-tag">待解问题夹持台</span>' +
            '<input type="text" id="fg-prob" value="' + esc(s.problem) + '" placeholder="输入你正在面对的真实问题、卡点或两难选择…">' +
            '<select id="fg-from-lib" aria-label="从知识库载入问题"><option value="">从知识库载入页面/决策…</option></select>' +
          '</div>' +
          '<div class="fg-presets">' +
            '<span>典型情境：</span>' +
            DILEMMAS.map(function (d, i) { return '<button type="button" data-dilemma="' + i + '">' + esc(short(d, 18)) + '</button>'; }).join('') +
          '</div>' +
        '</section>' +
        /* 3. Instrument Rack + 60fps Mechanical/Optical Bench + Readout Forge */
        '<div class="fg-body">' +
          '<aside class="fg-rack" aria-label="概念器具挂架">' +
            '<h4>内置哲学与社科仪器</h4>' +
            '<div class="fg-tools">' +
              TOOLS.map(function (t) {
                return '<button type="button" class="fg-tool" data-tool="' + t.id + '" aria-pressed="' + (t.id === s.toolId) + '" style="--tc:' + t.color + '">' +
                  '<span class="dot"></span><div><b>' + esc(t.name) + '</b><small>' + esc(t.field) + '</small></div></button>';
              }).join('') +
            '</div>' +
            '<h4>库内概念投射透镜 <small id="fg-lib-cnt">0</small></h4>' +
            '<div class="fg-lib-lenses" id="fg-lib-lenses"></div>' +
          '</aside>' +
          '<div class="fg-bench">' +
            '<canvas></canvas>' +
            '<div class="fg-hud-head" id="fg-hud-head"></div>' +
            '<div class="fg-controls" id="fg-controls"></div>' +
          '</div>' +
          '<aside class="fg-out" id="fg-out" aria-live="polite"></aside>' +
        '</div>' +
      '</div>';

    var $ = function (q) { return root.querySelector(q); };
    var bench = $('.fg-bench'), cv = bench.querySelector('canvas'), ctx = cv.getContext('2d');
    var probIn = $('#fg-prob'), libSel = $('#fg-from-lib'), libLenses = $('#fg-lib-lenses');
    var hudHead = $('#fg-hud-head'), controlsEl = $('#fg-controls'), outEl = $('#fg-out'), ecoStat = $('#fg-eco-stat');

    function emitSparks(x, y, col, n) {
      if (reduce) return;
      for (var i = 0; i < (n || 14); i++) {
        var a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 4.5;
        s.sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color: col || '#e2b462' });
      }
    }

    function activeTool() {
      if (s.toolId === 'custom' && s.customPage) {
        return {
          id: 'custom', name: s.customPage.title, en: 'Custom Concept Lens',
          field: '库内概念投射透镜 · ' + ((s.customPage.tags || [])[0] || '个人知识库'),
          color: '#60d7ff',
          definition: ((s.customPage.claims || [])[0] && s.customPage.claims[0].text) || short(s.customPage.markdown || s.customPage.title, 140)
        };
      }
      return TOOLS.filter(function (t) { return t.id === s.toolId; })[0] || TOOLS[0];
    }

    function refreshEcoAndLib() {
      if (B) {
        s.eco = B.status();
        ecoStat.textContent = '5卡：' + s.eco.search5.objects + ' 课题 / ' + s.eco.search5.concepts + ' 概念 · 看板：' + s.eco.knowledge.boards + ' 个 (' + s.eco.knowledge.cards + ' 卡)';
      }
      return Promise.all([store.list('page'), store.list('decision')]).then(function (r) {
        if (s.dead) return;
        var pages = r[0].filter(function (p) { return p.state !== 'Superseded'; });
        var decs = r[1];
        s.libPages = pages;
        $('#fg-lib-cnt').textContent = String(pages.length);
        libSel.innerHTML = '<option value="">从知识库载入页面/决策…</option>' +
          decs.slice(0, 15).map(function (d) { return '<option value="dc:' + esc(d.id) + '">决策 · ' + esc(short(d.title, 22)) + '</option>'; }).join('') +
          pages.slice(0, 25).map(function (p) { return '<option value="pg:' + esc(p.id) + '">页面 · ' + esc(short(p.title, 22)) + '</option>'; }).join('');
        var conceptPages = pages.filter(function (p) { return (p.claims || []).length > 0 || (p.markdown || '').length > 10; }).slice(0, 12);
        libLenses.innerHTML = conceptPages.length ? conceptPages.map(function (p) {
          var on = s.toolId === 'custom' && s.customPage && s.customPage.id === p.id;
          return '<button type="button" class="fg-lens-chip' + (on ? ' on' : '') + '" data-lib-lens="' + esc(p.id) + '">' + esc(short(p.title, 12)) + '</button>';
        }).join('') : '<p class="fg-empty">在整理台读入资料或点击上方「＋哲学框架」后，你的概念会自动铸成透镜出现在这里。</p>';
      });
    }

    // ---------------------------------------------------------------- Evaluate Active Instrument Verdict
    function evaluate() {
      var tl = activeTool(), prob = short(s.problem, 64) || '当前问题';
      if (s.toolId === 'mva') {
        var mass = Math.round((1 - s.mva.cut * 0.92) * 100);
        var friction = Math.round(mass * 0.85);
        var thrust = Math.round(s.mva.energy * 100);
        var moving = thrust > friction;
        return {
          ok: moving,
          badge: moving ? '已突破静摩擦 · 立即启动' : '静摩擦过大 · 请继续右推切削刀',
          metrics: [['剩余任务体量', mass + '%'], ['启动静摩擦', friction + ' N'], ['当前意志推力', thrust + ' N']],
          conclusion: moving
            ? '针对「' + prob + '」，已将体量切削至 ' + mass + '%（阻力 ' + friction + 'N < 推力 ' + thrust + 'N）。不要追求一次做完，立刻执行微动作：「' + s.actionNote + '」。'
            : '针对「' + prob + '」，当前设想的动作体量仍达 ' + mass + '%（阻力 ' + friction + 'N ≥ 推力 ' + thrust + 'N），大脑会本能逃避。继续向右拖动切削滑块，砍到 2 分钟内可完成为止。',
          actionStep: s.actionNote,
          disclaimer: '行为科学工具：用于降低启动惯性，启动后再逐步迭代完整质量。'
        };
      }
      if (s.toolId === 'kant') {
        var uPct = Math.round(s.kant.univ * 100);
        var collapse = s.kant.selfContradict && s.kant.univ >= 0.5;
        var meansFail = s.kant.asMeansOnly;
        var pass = !collapse && !meansFail;
        return {
          ok: pass,
          badge: pass ? '通过普遍化与目的检验' : (collapse ? '普遍化逻辑坍缩' : '违背「人是目的」准则'),
          metrics: [['普遍化投射度', uPct + '%'], ['法则自洽性', collapse ? '自毁断裂' : '自洽谐振'], ['待人准则', meansFail ? '仅作工具' : '尊重自主']],
          conclusion: pass
            ? '针对「' + prob + '」，当该准则被投射为全员普遍法则时依然自洽，且尊重了相关方的知情与自主权，可作为正当行动原则确立。'
            : '针对「' + prob + '」，在康德普遍化棱镜下无法成立：' + (collapse ? '一旦人人都按此破例行事，信任或制度本身将彻底失效；' : '') + (meansFail ? '且把他人当成了达成短期目标的单纯手段。应改为公开透明的替代方案。' : ''),
          actionStep: pass ? '按公开、可普遍化的准则执行并留存记录' : '放弃隐瞒或破例侥幸，改用可公开对人言说的透明方案',
          disclaimer: '哲学伦理分析框架（康德义务论视角），非自然科学事实，可与后果论对照权衡。'
        };
      }
      if (s.toolId === 'occam') {
        var activeGears = s.occam.gears.filter(function (g) { return !g.cut; });
        var extra = activeGears.filter(function (g) { return !g.proven; }).length;
        var eff = Math.max(28, 98 - extra * 22);
        return {
          ok: extra === 0,
          badge: extra === 0 ? '最简充分因果链（效率 ' + eff + '%）' : '仍含 ' + extra + ' 个未证实附加假设',
          metrics: [['保留齿轮', activeGears.length + ' 个'], ['未证实假设', extra + ' 个'], ['传动解释效率', eff + '%']],
          conclusion: extra === 0
            ? '针对「' + prob + '」，已剃除所有未经证实的附加猜想，仅凭现有直接证据齿轮即可闭环解释，优先验证这条最短因果链。'
            : '针对「' + prob + '」，当前解释链里仍混有 ' + extra + ' 个未经证实的附加假设（点击画布中的紫色虚线齿轮将其剃除），避免在低概率猜想上空耗排查精力。',
          actionStep: '先只验证已证实证据指向的唯一主因，其余假设暂存待查',
          disclaimer: '认识论启发式工具：优先排查最简解释，但若最简解释被新证据证伪，再逐一引回备选假设。'
        };
      }
      if (s.toolId === 'opcost') {
        var realCost = s.opcost.nextBest + Math.round(s.opcost.timeCost * 0.6);
        var net = s.opcost.gain - realCost;
        return {
          ok: net >= 0,
          badge: net >= 0 ? '经济净值为正（+' + net + '）' : '隐性机会成本倒挂（' + net + '）',
          metrics: [['当前显性收益', s.opcost.gain], ['次优放弃价值+时间', realCost], ['真实经济净值', (net >= 0 ? '+' : '') + net]],
          conclusion: net >= 0
            ? '针对「' + prob + '」，计入所放弃的次优选项与不可逆时间配重后，当前选项仍具正净值（+' + net + '），值得投入。'
            : '针对「' + prob + '」，表面有收益（' + s.opcost.gain + '），但放弃的次优长期价值与时间代价高达 ' + realCost + '，天平发生倒挂（' + net + '），应果断舍弃眼前小利转向高复利选项。',
          actionStep: net >= 0 ? '锁定当前方案并设定明确交付边界' : '拒绝低复利消耗，将整块时间投入次优高价值主线',
          disclaimer: '经济学决策工具：估值依赖你对长期复利的主观权重。'
        };
      }
      if (s.toolId === 'antifragile') {
        var bb = Math.round(s.antifragile.barbell * 100), shk = Math.round(s.antifragile.shock * 100);
        var anti = s.antifragile.barbell >= 0.65;
        return {
          ok: anti,
          badge: anti ? '反脆弱杠铃结构（从冲击中增益）' : '脆弱单押结构（高冲击易碎）',
          metrics: [['外部黑天鹅冲击', shk + '%'], ['安全垫+高赔率杠铃度', bb + '%'], ['压力响应', anti ? '吸收冲击生长' : '结构受损']],
          conclusion: anti
            ? '针对「' + prob + '」，已建立 ' + bb + '% 杠铃配比（约 85–90% 极安全底线锁死下行风险 + 10–15% 小成本高上限试错），即使遭遇 ' + shk + '% 随机冲击也能转化成认知与期权增益。'
            : '针对「' + prob + '」，当前杠铃配比仅 ' + bb + '%（中等风险单押），一旦遇到 ' + shk + '% 级别的突发冲击极易伤及根本。请调高杠铃配比，先把生存底线与高赔率小试错彻底分开。',
          actionStep: '用 85% 资源守住确定性现金流/基本盘，用 15% 独立小筹码做高赔率探索',
          disclaimer: '系统风险工具（塔勒布反脆弱框架）：核心在于截断最大下行损失、保留开放上行期权。'
        };
      }
      if (s.toolId === 'rawls') {
        var fl = Math.round(s.rawls.floor * 100);
        var roles = ['处境最弱者', '新加入成员', '一线执行岗', '普通协作者', '规则制定者'];
        var fair = fl >= 60;
        return {
          ok: fair,
          badge: fair ? '通过无知之幕（最弱处境有保障）' : '最弱势槽位跌破尊严底线',
          metrics: [['盲抽落点身份', roles[s.rawls.landed % roles.length]], ['最弱者底线保障', fl + '%'], ['制度公允度', fair ? '稳健可接受' : '底线过低']],
          conclusion: fair
            ? '针对「' + prob + '」，即使盲抽落入「' + roles[0] + '」位置，底线保障仍达 ' + fl + '%，任何理性参与者揭开帷幕后都能接受这套规则。'
            : '针对「' + prob + '」，当前底线保障仅 ' + fl + '%——若你自己盲抽落入「' + roles[0] + '」槽位将难以承受。请先上调最弱处境兜底条款再颁布规则。',
          actionStep: '在规则中增设最弱处境兜底与容错保护线，再放开激励差距',
          disclaimer: '政治哲学分配分析框架（罗尔斯差异原则视角），非唯一分配标准。'
        };
      }
      // Custom concept lens from user's own library
      var pg = s.customPage;
      var claims = (pg && pg.claims || []).slice(0, 3).map(function (c) { return c.text; });
      return {
        ok: true,
        badge: '库内概念投射 · ' + (pg ? pg.title : ''),
        metrics: [['引用原页说法', claims.length + ' 条'], ['透镜聚焦度', Math.round(s.lensRay.focus * 100) + '%'], ['知识库版本', 'v' + ((pg && pg.rev) || 1)]],
        conclusion: '将知识库中的「' + (pg ? pg.title : '') + '」（' + short(tl.definition, 65) + '）投射到「' + prob + '」：用该概念的核心结构检验当前问题的关键约束与下一步行动。',
        actionStep: s.actionNote || ('依据「' + (pg ? pg.title : '') + '」制定可执行方案'),
        disclaimer: '来自你个人知识库的自定义概念透镜，应用后将在图谱中建立「应用于 (applied_to)」实线关联。'
      };
    }

    // ---------------------------------------------------------------- Controls & Readout Painters
    function paintControls() {
      var tl = activeTool();
      hudHead.innerHTML = '<span class="fg-hud-pill" style="--tc:' + tl.color + '">' + esc(tl.field) + '</span><b>' + esc(tl.name) + ' <small>' + esc(tl.en) + '</small></b>';
      var html = '';
      if (s.toolId === 'mva') {
        html =
          '<label><span>切削推刀（砍掉多余体量）</span><input type="range" data-p="mva.cut" min="0" max="95" value="' + Math.round(s.mva.cut * 100) + '"></label>' +
          '<label><span>当前可用精力推力</span><input type="range" data-p="mva.energy" min="10" max="90" value="' + Math.round(s.mva.energy * 100) + '"></label>' +
          '<label class="wide"><span>切削后的 2 分钟微动作：</span><input type="text" data-p="actionNote" value="' + esc(s.actionNote) + '"></label>';
      } else if (s.toolId === 'kant') {
        html =
          '<label><span>普遍化旋钮（1人破例 → 全人类自然法则）</span><input type="range" data-p="kant.univ" min="10" max="100" value="' + Math.round(s.kant.univ * 100) + '"></label>' +
          '<label class="chk"><input type="checkbox" data-p="kant.selfContradict"' + (s.kant.selfContradict ? ' checked' : '') + '><span>若人人效仿会导致制度/信任自毁</span></label>' +
          '<label class="chk"><input type="checkbox" data-p="kant.asMeansOnly"' + (s.kant.asMeansOnly ? ' checked' : '') + '><span>把相关方仅当成达成目标的工具（隐瞒/欺骗）</span></label>';
      } else if (s.toolId === 'occam') {
        html = '<span class="fg-ctrl-tip">点击画布中的紫色虚线「附加假设齿轮」挥动剃刀将其剔除，或点此：</span>' +
          '<button type="button" class="fg-mini-btn" data-fg="occam-cut-all">⚡ 一刀剃除全部未证实假设</button>' +
          '<button type="button" class="fg-mini-btn" data-fg="occam-reset">↺ 恢复全部齿轮对比</button>';
      } else if (s.toolId === 'opcost') {
        html =
          '<label><span>当前选项显性收益</span><input type="range" data-p="opcost.gain" min="10" max="100" value="' + s.opcost.gain + '"></label>' +
          '<label><span>次优放弃项长期价值</span><input type="range" data-p="opcost.nextBest" min="10" max="100" value="' + s.opcost.nextBest + '"></label>' +
          '<label><span>不可逆时间沉没权重</span><input type="range" data-p="opcost.timeCost" min="0" max="60" value="' + s.opcost.timeCost + '"></label>';
      } else if (s.toolId === 'antifragile') {
        html =
          '<label><span>外部随机冲击强度（黑天鹅锤）</span><input type="range" data-p="antifragile.shock" min="10" max="100" value="' + Math.round(s.antifragile.shock * 100) + '"></label>' +
          '<label><span>杠铃配比（单押脆弱 → 90/10 安全垫+高赔率）</span><input type="range" data-p="antifragile.barbell" min="5" max="95" value="' + Math.round(s.antifragile.barbell * 100) + '"></label>' +
          '<button type="button" class="fg-mini-btn" data-fg="strike-hammer">🔨 释放冲击压测</button>';
      } else if (s.toolId === 'rawls') {
        html =
          '<label><span>最弱处境底线保障（Maximin Floor）</span><input type="range" data-p="rawls.floor" min="15" max="95" value="' + Math.round(s.rawls.floor * 100) + '"></label>' +
          '<button type="button" class="fg-mini-btn" data-fg="spin-veil">🎲 旋转无知之幕盲抽身份</button>';
      } else {
        html =
          '<label><span>概念透镜聚焦度</span><input type="range" data-p="lensRay.focus" min="20" max="100" value="' + Math.round(s.lensRay.focus * 100) + '"></label>' +
          '<label class="wide"><span>应用此概念得出的行动方案：</span><input type="text" data-p="actionNote" value="' + esc(s.actionNote) + '"></label>';
      }
      controlsEl.innerHTML = html;
    }

    function paintOut() {
      var tl = activeTool(), ev = evaluate(), vkey = s.toolId + (s.customPage ? s.customPage.id : '');
      if (s.lastV && s.lastV.key === vkey && s.lastV.ok !== ev.ok) { s.flash = { at: s.t, ok: ev.ok }; if (ev.ok) emitSparks(s.w / 2, s.h * 0.45, '#34d399', 26); }
      var fresh = !s.lastV || s.lastV.key !== vkey || s.lastV.ok !== ev.ok;
      s.lastV = { key: vkey, ok: ev.ok };
      outEl.classList.toggle('fresh', false); if (fresh) { void outEl.offsetWidth; outEl.classList.add('fresh'); }
      outEl.innerHTML =
        '<div class="fg-card">' +
          '<span class="fg-verdict ' + (ev.ok ? 'ok' : 'warn') + '">' + esc(ev.badge) + '</span>' +
          '<h3>' + esc(tl.name) + ' · 诊断读数</h3>' +
          '<p class="fg-def">' + esc(tl.definition) + '</p>' +
          '<dl class="fg-metrics">' +
            ev.metrics.map(function (m) { return '<div><dt>' + esc(m[0]) + '</dt><dd>' + esc(String(m[1])) + '</dd></div>'; }).join('') +
          '</dl>' +
          '<div class="fg-conc"><b>推演结论</b><p>' + esc(ev.conclusion) + '</p></div>' +
          '<p class="fg-disc">' + esc(ev.disclaimer) + '</p>' +
          '<div class="fg-save-btns">' +
            '<button type="button" class="fg-cta" data-fg="save-decision">✓ 铸入知识库「决策」并建立应用连线</button>' +
            '<button type="button" class="fg-sec" data-fg="save-to-s5">⇄ 同步此推演至 Search 5 卡</button>' +
            '<button type="button" class="fg-sec" data-fg="save-concept-page">＋ 将「' + esc(tl.name) + '」存为概念工具页</button>' +
          '</div>' +
        '</div>';
    }

    // ---------------------------------------------------------------- 60fps Skeuomorphic Apparatus Canvas Renderer
    function drawBench(t) {
      var w = s.w, h = s.h;
      ctx.clearRect(0, 0, w, h);

      // Precision instrument calibration grid & corner crosshairs
      ctx.strokeStyle = 'rgba(148,163,208,0.06)';
      ctx.lineWidth = 1;
      for (var gx = 32; gx < w; gx += 32) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (var gy = 32; gy < h; gy += 32) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

      var cx = w / 2, cy = h * 0.45, tlc = activeTool().color;

      // Bench light: a spotlight in the tool's colour, a slow scan line and drifting dust
      var spot = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.55);
      spot.addColorStop(0, hexA(tlc, 0.16)); spot.addColorStop(0.55, hexA(tlc, 0.04)); spot.addColorStop(1, hexA(tlc, 0));
      ctx.fillStyle = spot; ctx.fillRect(0, 0, w, h);
      if (!reduce) {
        var scanY = (t * 46) % (h + 120) - 60, sgr = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 2);
        sgr.addColorStop(0, hexA(tlc, 0)); sgr.addColorStop(1, hexA(tlc, 0.09));
        ctx.fillStyle = sgr; ctx.fillRect(0, scanY - 40, w, 42);
        for (var di = 0; di < 26; di++) {
          var dx0 = ((di * 137.5 + t * (4 + di % 5)) % w + w) % w, dy0 = ((di * 71.3 - t * (3 + di % 4) * 1.4) % h + h) % h;
          ctx.fillStyle = hexA(di % 4 ? '#94a3d0' : tlc, 0.12 + 0.16 * Math.abs(Math.sin(t * 0.8 + di)));
          ctx.fillRect(dx0, dy0, 1.6, 1.6);
        }
      }
      // corner registration marks, like a measuring instrument's reticle
      ctx.strokeStyle = hexA(tlc, 0.5); ctx.lineWidth = 1.4;
      [[14, 14, 1, 1], [w - 14, 14, -1, 1], [14, h - 14, 1, -1], [w - 14, h - 14, -1, -1]].forEach(function (c) {
        ctx.beginPath(); ctx.moveTo(c[0] + 16 * c[2], c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + 16 * c[3]); ctx.stroke();
      });

      // The instrument comes in from slightly small and soft when it is picked up (ease-out, 420ms)
      var kin = reduce ? 1 : Math.min(1, (t - (s.switchAt || -9)) / 0.42); kin = 1 - Math.pow(1 - kin, 3);
      ctx.save();
      ctx.globalAlpha = kin;
      ctx.translate(cx, cy); ctx.scale(0.9 + 0.1 * kin, 0.9 + 0.1 * kin); ctx.translate(-cx, -cy);

      if (s.toolId === 'mva') drawMVA(ctx, w, h, cx, cy, t);
      else if (s.toolId === 'kant') drawKant(ctx, w, h, cx, cy, t);
      else if (s.toolId === 'occam') drawOccam(ctx, w, h, cx, cy, t);
      else if (s.toolId === 'opcost') drawOpCost(ctx, w, h, cx, cy, t);
      else if (s.toolId === 'antifragile') drawAntifragile(ctx, w, h, cx, cy, t);
      else if (s.toolId === 'rawls') drawRawls(ctx, w, h, cx, cy, t);
      else drawCustomLens(ctx, w, h, cx, cy, t);
      ctx.restore();

      // Verdict flash: one ring when the reading crosses from failing to passing, or back
      if (s.flash) {
        var fk = (t - s.flash.at) / 0.7;
        if (fk >= 1) s.flash = null;
        else {
          var fe = 1 - Math.pow(1 - fk, 3), fc = s.flash.ok ? '#34d399' : '#f43f5e';
          ctx.strokeStyle = hexA(fc, (1 - fk) * 0.8); ctx.lineWidth = 3 * (1 - fk) + 1;
          ctx.beginPath(); ctx.arc(cx, cy, 40 + fe * Math.min(w, h) * 0.42, 0, Math.PI * 2); ctx.stroke();
        }
      }

      // Kinetic sparks
      for (var i = s.sparks.length - 1; i >= 0; i--) {
        var sp = s.sparks[i];
        sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.12; sp.life -= 0.035;
        if (sp.life <= 0) { s.sparks.splice(i, 1); continue; }
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = hexA(sp.color, sp.life * 0.8); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(sp.x - sp.vx * 2.4, sp.y - sp.vy * 2.4); ctx.stroke();
        ctx.fillStyle = hexA(sp.color, sp.life);
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    function drawMVA(ctx, w, h, cx, cy, t) {
      var railY = cy + 44, x0 = 64, x1 = w - 64;
      // Brass machined track
      ctx.strokeStyle = '#e2b462'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x0, railY); ctx.lineTo(x1, railY); ctx.stroke();
      for (var tx = x0; tx <= x1; tx += 18) {
        ctx.strokeStyle = 'rgba(226,180,98,0.35)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(tx, railY); ctx.lineTo(tx - 6, railY + 9); ctx.stroke();
      }

      var massRatio = 1 - s.mva.cut * 0.9;
      var bw = 36 + massRatio * 120, bh = 30 + massRatio * 68;
      var friction = massRatio * 0.85, moving = s.mva.energy > friction;
      if (moving && !reduce) {
        s.mva.vel = Math.min(3.4, s.mva.vel + (s.mva.energy - friction) * 0.18);
        s.mva.pos = (s.mva.pos + s.mva.vel) % Math.max(80, x1 - x0 - bw - 60);
      } else {
        s.mva.vel = 0; s.mva.pos *= 0.85;
      }

      var bx = x0 + 48 + s.mva.pos, by = railY - bh;
      // Ghost of sliced-off burden
      var fullW = 156, ghostW = fullW - bw;
      if (ghostW > 8) {
        ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4;
        ctx.strokeRect(bx + bw + 8, railY - (30 + 68), ghostW, 98);
        ctx.setLineDash([]);
        ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = 'rgba(148,163,184,0.6)'; ctx.textAlign = 'center';
        ctx.fillText('已削去冗余负担 -' + Math.round(s.mva.cut * 92) + '%', bx + bw + 8 + ghostW / 2, railY - 106);
      }

      // Active task block
      ctx.fillStyle = moving ? 'rgba(52,211,153,0.22)' : 'rgba(244,63,94,0.18)';
      ctx.strokeStyle = moving ? '#34d399' : '#f43f5e'; ctx.lineWidth = 2.2;
      roundRect(ctx, bx, by, bw, bh, 8); ctx.fill(); ctx.stroke();
      ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
      ctx.fillText(moving ? '微行动启动!' : '任务过重卡死', bx + bw / 2, by + bh / 2 + 4);

      // Slicer guillotine blade marker
      var bladeX = bx + bw;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bladeX, railY - 122); ctx.lineTo(bladeX, railY + 4); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(bladeX - 7, railY - 122); ctx.lineTo(bladeX + 7, railY - 122); ctx.lineTo(bladeX, railY - 108); ctx.closePath(); ctx.fill();

      // Thrust vector arrow on left of block
      var arrowLen = 28 + s.mva.energy * 65;
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx - arrowLen, by + bh / 2); ctx.lineTo(bx - 6, by + bh / 2); ctx.stroke();
      ctx.fillStyle = '#34d399';
      ctx.beginPath(); ctx.moveTo(bx - 4, by + bh / 2); ctx.lineTo(bx - 13, by + bh / 2 - 6); ctx.lineTo(bx - 13, by + bh / 2 + 6); ctx.closePath(); ctx.fill();
      if (moving && !reduce && Math.random() < 0.35) emitSparks(bx + 6, railY, '#34d399', 2);
    }

    function drawKant(ctx, w, h, cx, cy, t) {
      var R = Math.min(w, h) * 0.32;
      var collapse = s.kant.selfContradict && s.kant.univ >= 0.5;
      var pass = !collapse && !s.kant.asMeansOnly;
      var col = pass ? '#e2b462' : '#f43f5e';
      var mirrors = Math.max(1, Math.round(s.kant.univ * 12));

      // Outer universalization mirror ring
      ctx.strokeStyle = hexA(col, 0.3); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

      for (var i = 0; i < 12; i++) {
        var a = -Math.PI / 2 + (i / 12) * Math.PI * 2 + (reduce ? 0 : t * 0.08);
        var mx = cx + Math.cos(a) * R, my = cy + Math.sin(a) * R;
        var active = i < mirrors;
        ctx.save();
        ctx.translate(mx, my); ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = active ? col : 'rgba(148,163,184,0.25)';
        ctx.fillRect(-11, -3, 22, 6);
        ctx.restore();

        if (active) {
          ctx.strokeStyle = hexA(col, pass ? 0.65 : 0.45);
          ctx.lineWidth = pass ? 1.8 : 1.3;
          if (collapse) ctx.setLineDash([4, 5]);
          ctx.beginPath(); ctx.moveTo(cx, cy);
          var jitter = collapse && !reduce ? Math.sin(t * 18 + i * 2) * 14 : 0;
          ctx.quadraticCurveTo((cx + mx) / 2 + jitter, (cy + my) / 2 - jitter, mx, my);
          ctx.stroke(); ctx.setLineDash([]);
        }
      }

      // Dignity polarizer ring (Means vs End)
      ctx.strokeStyle = s.kant.asMeansOnly ? 'rgba(244,63,94,0.75)' : 'rgba(52,211,153,0.75)';
      ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);

      // Central equilateral prism
      ctx.fillStyle = hexA(col, 0.22); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 28); ctx.lineTo(cx + 26, cy + 18); ctx.lineTo(cx - 26, cy + 18); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.font = '700 11.5px -apple-system, sans-serif'; ctx.fillStyle = col; ctx.textAlign = 'center';
      ctx.fillText(pass ? '普遍法则谐振' : (collapse ? '普遍化自毁!' : '违背人是目的'), cx, cy + R + 24);
    }

    function drawOccam(ctx, w, h, cx, cy, t) {
      var gears = s.occam.gears;
      var extra = gears.filter(function (g) { return !g.cut && !g.proven; }).length;
      var speed = reduce ? 0 : t * (2.2 - extra * 0.42);
      var startX = 95, spanX = w - 190;

      gears.forEach(function (g, i) {
        var gx = startX + (i / (gears.length - 1)) * spanX;
        var gy = cy + (i % 2 ? 22 : -18);
        g.__x = gx; g.__y = gy; g.__r = g.proven ? 30 : 25;
        if (g.cut) {
          ctx.globalAlpha = 0.18;
        }
        ctx.save();
        ctx.translate(gx, gy);
        if (!g.cut) ctx.rotate((i % 2 ? -1 : 1) * speed);
        ctx.strokeStyle = g.proven ? '#38bdf8' : '#c084fc';
        ctx.fillStyle = g.proven ? 'rgba(56,189,248,0.16)' : 'rgba(192,132,252,0.12)';
        ctx.lineWidth = 2;
        if (!g.proven) ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.arc(0, 0, g.__r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.setLineDash([]);
        for (var k = 0; k < 8; k++) {
          var a = (k / 8) * Math.PI * 2;
          ctx.strokeStyle = g.proven ? '#38bdf8' : '#c084fc'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * g.__r, Math.sin(a) * g.__r);
          ctx.lineTo(Math.cos(a) * (g.__r + 5), Math.sin(a) * (g.__r + 5)); ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = g.cut ? 0.3 : 1;
        ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillStyle = g.cut ? '#64748b' : '#e2e8f0'; ctx.textAlign = 'center';
        ctx.fillText((g.cut ? '✕ ' : '') + g.label, gx, gy + g.__r + 20);
        ctx.globalAlpha = 1;
      });
    }

    function drawOpCost(ctx, w, h, cx, cy, t) {
      var realCost = s.opcost.nextBest + s.opcost.timeCost * 0.6;
      var targetAngle = Math.max(-0.38, Math.min(0.38, (realCost - s.opcost.gain) * 0.0065));
      if (reduce) s.opcost.angle = targetAngle;
      else {
        s.opcost.aVel = (s.opcost.aVel + (targetAngle - s.opcost.angle) * 0.09) * 0.84;
        s.opcost.angle += s.opcost.aVel;
      }
      // Brass pillar
      ctx.strokeStyle = '#e2b462'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx, cy - 55); ctx.lineTo(cx, cy + 92); ctx.stroke();
      ctx.fillStyle = '#e2b462'; roundRect(ctx, cx - 48, cy + 90, 96, 10, 4); ctx.fill();

      var arm = Math.min(165, w * 0.28);
      ctx.save();
      ctx.translate(cx, cy - 45);
      ctx.rotate(s.opcost.angle);
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-arm, 0); ctx.lineTo(arm, 0); ctx.stroke();

      // Left pan (Chosen Option) & Right pan (Foregone Best Alternative + Time)
      [[-arm, s.opcost.gain, '#34d399', '当前显性收益 ' + s.opcost.gain], [arm, Math.round(realCost), '#f59e0b', '机会成本 ' + Math.round(realCost)]].forEach(function (p) {
        ctx.save();
        ctx.translate(p[0], 0);
        ctx.rotate(-s.opcost.angle);
        ctx.strokeStyle = 'rgba(226,180,98,0.6)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, 48); ctx.moveTo(0, 0); ctx.lineTo(26, 48); ctx.stroke();
        ctx.fillStyle = hexA(p[2], 0.24); ctx.strokeStyle = p[2]; ctx.lineWidth = 2;
        var boxH = 16 + p[1] * 0.36;
        roundRect(ctx, -28, 48 - boxH, 56, boxH, 6); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-36, 50); ctx.lineTo(36, 50); ctx.stroke();
        ctx.font = '700 11.5px -apple-system, sans-serif'; ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
        ctx.fillText(p[3], 0, 68);
        ctx.restore();
      });
      ctx.restore();
    }

    function drawAntifragile(ctx, w, h, cx, cy, t) {
      var anti = s.antifragile.barbell >= 0.65;
      var beat = reduce ? 0 : Math.abs(Math.sin(t * 2.6)) * s.antifragile.shock * 34;
      var baseScale = anti ? 1 + s.antifragile.shock * 0.28 : Math.max(0.62, 1 - s.antifragile.shock * 0.32);

      // Overhead shock hammer
      var hy = cy - 95 + beat;
      ctx.fillStyle = '#334155'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
      roundRect(ctx, cx - 38, hy - 28, 76, 28, 5); ctx.fill(); ctx.stroke();
      ctx.font = '700 10.5px ui-monospace, monospace'; ctx.fillStyle = '#e2e8f0'; ctx.textAlign = 'center';
      ctx.fillText('波动冲击 ' + Math.round(s.antifragile.shock * 100) + '%', cx, hy - 10);

      // Specimen crystal
      ctx.save();
      ctx.translate(cx, cy + 16);
      ctx.scale(baseScale, baseScale);
      var col = anti ? '#34d399' : '#f43f5e';
      ctx.fillStyle = hexA(col, 0.24); ctx.strokeStyle = col; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -36); ctx.lineTo(32, -8); ctx.lineTo(22, 32); ctx.lineTo(-22, 32); ctx.lineTo(-32, -8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (!anti && s.antifragile.shock > 0.45) {
        ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-6, -22); ctx.lineTo(4, 0); ctx.lineTo(-8, 18); ctx.stroke();
      }
      ctx.restore();

      // Barbell counterweight bar below
      var barY = cy + 88, bw = Math.min(240, w * 0.38);
      ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - bw / 2, barY); ctx.lineTo(cx + bw / 2, barY); ctx.stroke();
      var safeR = 10 + s.antifragile.barbell * 16, optR = 6 + s.antifragile.barbell * 9;
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx - bw / 2, barY, safeR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(cx + bw / 2, barY, optR, 0, Math.PI * 2); ctx.fill();
      ctx.font = '11px -apple-system, sans-serif'; ctx.fillStyle = '#cbd5e1';
      ctx.fillText('90% 安全底线', cx - bw / 2, barY + safeR + 15);
      ctx.fillText('10% 高赔率期权', cx + bw / 2, barY + optR + 15);
    }

    function drawRawls(ctx, w, h, cx, cy, t) {
      var roles = ['处境最弱者', '新加入成员', '一线执行岗', '普通协作者', '规则制定者'];
      if (!reduce && s.rawls.wheelV > 0.002) {
        s.rawls.wheelA += s.rawls.wheelV * 0.08;
        s.rawls.wheelV *= 0.965;
        s.rawls.landed = Math.floor(((s.rawls.wheelA % (Math.PI * 2)) + Math.PI * 2) / (Math.PI * 2 / roles.length)) % roles.length;
      }
      var R = Math.min(w, h) * 0.29;
      roles.forEach(function (rl, i) {
        var a0 = s.rawls.wheelA + (i / roles.length) * Math.PI * 2, a1 = a0 + (Math.PI * 2 / roles.length), mid = (a0 + a1) / 2;
        var isWeakest = i === 0;
        ctx.fillStyle = isWeakest ? (s.rawls.floor >= 0.6 ? 'rgba(52,211,153,0.24)' : 'rgba(244,63,94,0.25)') : 'rgba(168,85,247,0.12)';
        ctx.strokeStyle = isWeakest ? (s.rawls.floor >= 0.6 ? '#34d399' : '#f43f5e') : 'rgba(244,114,182,0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath(); ctx.fill(); ctx.stroke();
        var lx = cx + Math.cos(mid) * R * 0.64, ly = cy + Math.sin(mid) * R * 0.64;
        ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
        ctx.fillText(rl, lx, ly + 4);
      });
      // Pointer at top
      ctx.fillStyle = '#e2b462';
      ctx.beginPath(); ctx.moveTo(cx - 8, cy - R - 14); ctx.lineTo(cx + 8, cy - R - 14); ctx.lineTo(cx, cy - R + 2); ctx.closePath(); ctx.fill();
    }

    function drawCustomLens(ctx, w, h, cx, cy, t) {
      var pg = s.customPage, focus = s.lensRay.focus;
      var lx = cx - 40;
      // Biconvex optical lens
      ctx.fillStyle = 'rgba(56,189,248,0.18)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(lx - 42, cy, 78, -0.72, 0.72);
      ctx.arc(lx + 42, cy, 78, Math.PI - 0.72, Math.PI + 0.72);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      var focalX = lx + 80 + (1 - focus) * 90;
      [-34, 0, 34].forEach(function (dy, i) {
        ctx.strokeStyle = 'rgba(226,180,98,0.7)'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(40, cy + dy); ctx.lineTo(lx, cy + dy); ctx.lineTo(focalX, cy); ctx.stroke();
      });
      ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(focalX, cy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 12px -apple-system, sans-serif'; ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
      ctx.fillText(pg ? pg.title : '概念透镜', lx, cy - 64);
      ctx.fillText('问题焦点', focalX, cy + 24);
    }

    function frame(now) {
      s.raf = 0; if (s.dead) return;
      if (!s.t0) s.t0 = now; s.t = (now - s.t0) / 1000;
      if (document.visibilityState === 'visible') drawBench(s.t);
      if (!reduce) s.raf = requestAnimationFrame(frame);
    }
    function requestPaint() {
      if (reduce) drawBench(0);
      else if (!s.raf) s.raf = requestAnimationFrame(frame);
    }

    // Canvas click for Occam gears & Rawls wheel
    cv.addEventListener('click', function (ev) {
      var r = cv.getBoundingClientRect(), sx = ev.clientX - r.left, sy = ev.clientY - r.top;
      if (s.toolId === 'occam') {
        s.occam.gears.forEach(function (g) {
          if (!g.proven && g.__x != null && Math.hypot(sx - g.__x, sy - g.__y) <= g.__r + 10) {
            g.cut = !g.cut;
            emitSparks(g.__x, g.__y, '#38bdf8', 16);
            paintOut(); requestPaint();
          }
        });
      } else if (s.toolId === 'rawls') {
        s.rawls.wheelV = 3.2; paintOut(); requestPaint();
      }
    });

    // ---------------------------------------------------------------- Save & Ecosystem Actions
    function ensureConceptToolPage(tl) {
      var pid = M.pageId(tl.name);
      var sid = 'src_tool_' + M.hash(tl.name).slice(0, 10);
      return store.get('source', sid).then(function (sc) {
        if (sc) return sid;
        return store.put('source', { id: sid, kind: 'note', title: '概念工具 · ' + tl.name, text: tl.definition, contentHash: M.hash(tl.definition) }, { baseRev: 0, reason: '写入概念工具定义' }).then(function () { return sid; });
      }).then(function (srcId) {
        return store.get('page', pid).then(function (cur) {
          if (cur) return cur;
          var doc = {
            id: pid, title: tl.name, type: 'howto',
            tags: ['概念工具', tl.field.split('·')[0].trim()],
            aliases: tl.en ? [tl.en] : [],
            sourceIds: [srcId],
            markdown: tl.definition + '\n\n## 适用情境\n\n- 在「概念工具箱」中作为可操作思维仪器应用于真实决策问题。',
            claims: [{ id: 'cl_' + M.hash(pid + '|' + tl.definition), text: tl.definition, kind: 'definition', origin: 'verified', confidence: 0.92, sources: [{ sourceId: srcId, quote: tl.definition.slice(0, 180) }] }]
          };
          return store.put('page', doc, { baseRev: 0, reason: '保存概念工具页' }).then(function (w) { return w.doc; });
        });
      });
    }

    function saveForgeDecision() {
      var tl = activeTool(), ev = evaluate(), prob = String(s.problem || '').trim() || tl.dilemma;
      return ensureConceptToolPage(tl).then(function (cPage) {
        var did = 'dc_fg_' + M.hash(tl.name + '|' + prob).slice(0, 12);
        return store.get('decision', did).then(function (curD) {
          var dDoc = Object.assign({}, curD || {}, {
            id: did,
            title: '应用「' + tl.name + '」：' + short(prob, 28),
            state: curD ? curD.state : 'Proposed',
            requirement: prob,
            decision: ev.actionStep + '（' + ev.badge + '）',
            reasons: [ev.conclusion, '使用概念工具：[[' + tl.name + ']]']
          });
          return store.put('decision', dDoc, { baseRev: curD ? curD.rev : 0, reason: '由概念工具箱推演生成' });
        }).then(function (w) {
          if (!w || !w.ok) { host.toast('未能保存决策'); return; }
          var rid0 = M.relationId(cPage.id, 'applied_to', did);
          return store.get('relation', rid0).then(function (curR) {
            if (curR) return;
            return store.put('relation', { id: rid0, from: cPage.id, to: did, type: 'applied_to', origin: 'user', status: 'confirmed', decidedAt: Date.now(), explanation: '使用概念工具「' + tl.name + '」推演该决策' }, { baseRev: 0, reason: '概念工具应用于决策' });
          }).then(function () {
            emitSparks(s.w / 2, s.h / 2, tl.color, 24);
            host.toast('已铸入「决策」并建立 applied_to 关联！');
            refreshEcoAndLib();
          });
        });
      });
    }

    // ---------------------------------------------------------------- Event Listeners
    probIn.addEventListener('input', function () { s.problem = probIn.value; paintOut(); });
    libSel.addEventListener('change', function () {
      var v = libSel.value; if (!v) return;
      var parts = v.split(':'), kind = parts[0] === 'dc' ? 'decision' : 'page', id = parts.slice(1).join(':');
      store.get(kind, id).then(function (doc) {
        if (!doc) return;
        s.problem = doc.requirement || doc.title + (doc.markdown ? '：' + short(doc.markdown, 50) : '');
        probIn.value = s.problem;
        paintOut();
      });
    });

    controlsEl.addEventListener('input', function (ev) {
      var p = ev.target.getAttribute('data-p'); if (!p) return;
      if (p === 'actionNote') { s.actionNote = ev.target.value; paintOut(); return; }
      var seg = p.split('.'), grp = s[seg[0]], key = seg[1];
      if (ev.target.type === 'checkbox') grp[key] = ev.target.checked;
      else if (seg[0] === 'opcost') grp[key] = +ev.target.value;
      else grp[key] = +ev.target.value / 100;
      paintOut(); requestPaint();
    });

    root.addEventListener('click', function (ev) {
      var t = ev.target, b;
      if ((b = t.closest('[data-tool]'))) {
        s.toolId = b.getAttribute('data-tool'); s.customPage = null; s.switchAt = s.t;
        var tl = activeTool();
        if (tl.dilemma && (!s.problem || TOOLS.some(function (x) { return x.dilemma === s.problem; }))) {
          s.problem = tl.dilemma; probIn.value = s.problem;
        }
        Array.prototype.forEach.call(root.querySelectorAll('.fg-tool'), function (el) { el.setAttribute('aria-pressed', String(el.getAttribute('data-tool') === s.toolId)); });
        Array.prototype.forEach.call(root.querySelectorAll('.fg-lens-chip'), function (el) { el.classList.remove('on'); });
        paintControls(); paintOut(); requestPaint();
        return;
      }
      if ((b = t.closest('[data-lib-lens]'))) {
        var pid = b.getAttribute('data-lib-lens');
        var pg = s.libPages.filter(function (x) { return x.id === pid; })[0];
        if (!pg) return;
        s.toolId = 'custom'; s.customPage = pg; s.switchAt = s.t;
        Array.prototype.forEach.call(root.querySelectorAll('.fg-tool'), function (el) { el.setAttribute('aria-pressed', 'false'); });
        Array.prototype.forEach.call(root.querySelectorAll('.fg-lens-chip'), function (el) { el.classList.toggle('on', el.getAttribute('data-lib-lens') === pid); });
        paintControls(); paintOut(); requestPaint();
        return;
      }
      if ((b = t.closest('[data-dilemma]'))) {
        s.problem = DILEMMAS[+b.getAttribute('data-dilemma')];
        probIn.value = s.problem;
        paintOut();
        return;
      }
      if ((b = t.closest('[data-fg]'))) {
        var act = b.getAttribute('data-fg');
        if (act === 'occam-cut-all') {
          s.occam.gears.forEach(function (g) { if (!g.proven) g.cut = true; });
          emitSparks(s.w / 2, s.h * 0.45, '#38bdf8', 22);
          paintOut(); requestPaint(); return;
        }
        if (act === 'occam-reset') { s.occam.gears.forEach(function (g) { g.cut = false; }); paintOut(); requestPaint(); return; }
        if (act === 'strike-hammer') { emitSparks(s.w / 2, s.h * 0.45, '#a855f7', 22); requestPaint(); return; }
        if (act === 'spin-veil') { s.rawls.wheelV = 3.6; setTimeout(paintOut, 600); requestPaint(); return; }
        if (act === 'save-decision') return saveForgeDecision();
        if (act === 'save-concept-page') {
          var tl0 = activeTool();
          ensureConceptToolPage(tl0).then(function (pg0) {
            host.toast('已保存概念工具页《' + pg0.title + '》');
            refreshEcoAndLib();
          });
          return;
        }
        if (act === 'save-to-s5' && B) {
          var tl2 = activeTool(), ev2 = evaluate();
          ensureConceptToolPage(tl2).then(function () {
            return B.pushSearch5(store, {
              title: tl2.name + ' · ' + short(s.problem, 24),
              input: s.problem,
              forgeRun: { toolId: tl2.id, inputs: { problem: s.problem }, conclusion: ev2.conclusion, actionStep: ev2.actionStep }
            });
          }).then(function (res) {
            host.toast('已同步至 Search 5 卡（写入 ' + res.concepts + ' 个概念与推演记录）');
            refreshEcoAndLib();
          });
          return;
        }
        if (act === 'pull-s5' && B) {
          B.pullSearch5(store).then(function (rep) {
            host.toast(rep.pages || rep.relations ? '从 Search 5 卡导入 ' + rep.pages + ' 页、' + rep.relations + ' 条关系' : '本机 Search 5 卡暂无新内容（可先推送或去 5 卡创建）');
            refreshEcoAndLib();
          });
          return;
        }
        if (act === 'push-s5' && B) {
          B.pushSearch5(store, { title: '个人知识库 5.0 同步课题' }).then(function (res) {
            host.toast('已推送 ' + res.concepts + ' 个概念与 ' + res.relations + ' 条关系到 Search 5 卡');
            refreshEcoAndLib();
          });
          return;
        }
        if (act === 'open-s5' && B) {
          B.pushSearch5(store, { title: activeTool().name + ' · ' + short(s.problem, 20), input: s.problem }).then(function (res) {
            B.openSearch5({ koId: res.koId, input: s.problem });
          });
          return;
        }
        if (act === 'pull-kn' && B) {
          B.pullKnowledge(store).then(function (rep) {
            host.toast(rep.pages ? '从 Minest Knowledge 同步 ' + rep.pages + ' 页、' + rep.relations + ' 条层级关系' : '当前浏览器暂无看板或课程数据，可点右侧「＋哲学框架」');
            refreshEcoAndLib();
          });
          return;
        }
        if (act === 'import-fw' && B) {
          var col = b.getAttribute('data-col') || 'philosophy';
          fetch('/tools/knowledge/frameworks/' + col + '.json').then(function (r) { return r.json(); }).then(function (json) {
            return B.importFrameworkCollection(store, json);
          }).then(function (rep) {
            host.toast('已从黄金框架库导入 ' + rep.frameworks + ' 套框架（' + rep.pages + ' 页）');
            refreshEcoAndLib();
          }).catch(function (err) { host.toast('框架读取失败：' + (err && err.message || err)); });
          return;
        }
        if (act === 'push-kn' && B) {
          B.pushKnowledge(store, E).then(function (rep) {
            host.toast('已同步 ' + rep.subjects + ' 个主题（' + rep.items + ' 页）至 Minest Knowledge 门户');
            refreshEcoAndLib();
          });
        }
      }
    });

    function measure() {
      var r = bench.getBoundingClientRect(); if (r.width < 40) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      s.w = r.width; s.h = r.height;
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      requestPaint();
    }
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(bench);

    paintControls();
    paintOut();
    measure();
    refreshEcoAndLib().then(requestPaint);

    return {
      setProblem: function (txt) { s.problem = txt; probIn.value = txt; paintOut(); },
      destroy: function () {
        s.dead = true;
        if (ro) ro.disconnect();
        if (s.raf) cancelAnimationFrame(s.raf);
      }
    };
  }

  window.MinestLKForge = { create: create, TOOLS: TOOLS };
})();
