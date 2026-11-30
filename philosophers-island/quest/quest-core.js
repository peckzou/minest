/* Philosophers' Island · Quest — the learner's record (window.PIQuestCore; also a Node module for the tests).
   No DOM and no three.js here: this file keeps what the explorer did and what they came to know, and reads it back.
     events    an append-only learning log: { id, t, type, run, quest, mode, data } — every observation, question, card or
               tool use, hypothesis, mistake, revision, concept, link, transfer and reflection, in the order they happened
     backpack  the personal knowledge base: items of kind concept · question · observation · reasoning · framework · tool ·
               reflection. A concept carries its understanding level (0–4), how often it was applied, every correction
               of a misunderstanding, and its links to other concepts — it is never just "collected".
     tools     the thought toolbox: which tools are unlocked, and how often each was used
     firsts    the milestones of the growth replay (first concept, question, tool, error, revision, link, transfer)
   Abilities (observation, conceptualization, reasoning, critical thinking, reflection, application) are read from the
   log's evidence — what was actually done in a task — never from clicks or time played.
   Storage: anything with getItem / setItem (localStorage in the page, a plain object in the tests), key minest.pi.quest.v1. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PIQuestCore = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var KEY = 'minest.pi.quest.v1';
  var LEVELS = ['还没接触', '见过', '能辨认', '能用自己的话解释', '能用到新问题上'];
  var ABILITIES = [
    { id: 'observation', zh: '观察', en: 'Observation', what: '先看清有什么，再下结论；用不止一种方式去看' },
    { id: 'conceptualization', zh: '概念理解', en: 'Conceptualization', what: '分得清相近的概念，能用自己的话说出来' },
    { id: 'reasoning', zh: '逻辑推理', en: 'Reasoning', what: '从前提走到结论，每一步都站得住' },
    { id: 'critical', zh: '批判性思考', en: 'Critical Thinking', what: '先提问再相信；证据不合时肯改' },
    { id: 'reflection', zh: '反思', en: 'Reflection', what: '回头看自己是怎么想的、错在哪里' },
    { id: 'application', zh: '思想应用', en: 'Application', what: '把学到的工具用到没见过的问题上' }
  ];
  var ABILITY_LEVELS = ['还没有证据', '萌芽', '形成中', '稳定', '能迁移'];
  var FIRSTS = [
    ['first_question', '第一次提出哲学问题', function (e) { return e.type === 'question.ask'; }],
    ['first_tool', '第一次使用思想工具', function (e) { return e.type === 'tool.use' || e.type === 'card.use'; }],
    ['first_error', '第一次推理错误', function (e) { return e.type === 'reasoning.error'; }],
    ['first_revision', '第一次修正观点', function (e) { return e.type === 'judgement.revise' && e.data && e.data.changed; }],
    ['first_concept', '第一次发现概念', function (e) { return e.type === 'concept.gain'; }],
    ['first_link', '第一次建立概念联系', function (e) { return e.type === 'link.make'; }],
    ['first_transfer', '第一次成功迁移应用', function (e) { return e.type === 'transfer.attempt' && e.data && e.data.success; }]
  ];
  function rid(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function blank(now) { return { v: 1, createdAt: now, events: [], items: {}, tools: {}, runs: {}, firsts: {}, mode: 'story', seq: 0 }; }

  function create(storage, opts) {
    opts = opts || {};
    var clock = opts.now || function () { return Date.now(); }, subs = [], st;
    try { st = JSON.parse(storage.getItem(KEY) || 'null'); } catch (e) { st = null; }
    if (!st || st.v !== 1) st = blank(clock());
    function save() { try { storage.setItem(KEY, JSON.stringify(st)); } catch (e) {} subs.slice().forEach(function (f) { try { f(st); } catch (x) {} }); }
    var cur = { run: null, quest: null };

    // ------------------------------------------------------------ the log
    function log(type, data) {
      var e = { id: 'e' + (++st.seq), t: clock(), type: type, run: cur.run, quest: cur.quest, mode: st.mode, data: data || {} };
      st.events.push(e);
      FIRSTS.forEach(function (f) { if (!st.firsts[f[0]] && f[2](e)) st.firsts[f[0]] = e.id; });
      save(); return e;
    }
    function startRun(quest, mode) { var id = rid('r'); if (mode) st.mode = mode; cur = { run: id, quest: quest }; st.runs[id] = { id: id, quest: quest, mode: st.mode, startedAt: clock(), finishedAt: null, summary: null }; log('quest.start', { quest: quest }); return id; }
    function finishRun(summary) { var r = st.runs[cur.run]; if (!r) return null; r.finishedAt = clock(); r.summary = summary || null; log('quest.finish', { summary: summary || null }); var done = r; cur = { run: null, quest: null }; save(); return done; }
    function resume(runId) { var r = st.runs[runId]; if (r && !r.finishedAt) cur = { run: r.id, quest: r.quest }; return r || null; }

    // ------------------------------------------------------------ the backpack
    function item(id) { return st.items[id] || null; }
    function items(kind) { return Object.keys(st.items).map(function (k) { return st.items[k]; }).filter(function (it) { return !kind || it.kind === kind; }).sort(function (a, b) { return a.createdAt - b.createdAt; }); }
    function addItem(kind, o) {
      o = o || {}; var id = o.id || rid(kind.charAt(0)), old = st.items[id], t = clock();
      var it = old || { id: id, kind: kind, createdAt: t, quest: cur.quest, run: cur.run };
      Object.keys(o).forEach(function (k) { it[k] = o[k]; }); it.kind = kind; it.updatedAt = t;
      if (kind === 'concept' && !old) { it.level = it.level || 0; it.uses = it.uses || 0; it.corrections = it.corrections || []; it.links = it.links || []; it.history = [{ t: t, level: it.level }]; }
      st.items[id] = it;
      if (!old) log('backpack.add', { item: id, kind: kind, title: it.title || '' }); else save();
      return it;
    }
    /** a concept enters the backpack (or is met again); level only ever moves by evidence */
    function gainConcept(id, o) {
      o = o || {}; var had = st.items[id];
      var c = addItem('concept', { id: id, title: o.title || (had && had.title) || id, en: o.en || (had && had.en) || '', def: o.def != null ? o.def : (had && had.def) || '', mine: o.mine != null ? o.mine : (had && had.mine) || '' });
      if (!had) log('concept.gain', { concept: id, title: c.title, how: o.how || '' });
      if (o.level != null) setLevel(id, o.level, o.why || '');
      return st.items[id];
    }
    function setLevel(id, level, why) {
      var c = st.items[id]; if (!c || c.kind !== 'concept') return null; level = Math.max(0, Math.min(4, level));
      if (level !== c.level) { var from = c.level; c.level = level; c.history.push({ t: clock(), level: level, why: why || '' }); log('concept.level', { concept: id, from: from, to: level, why: why || '' }); }
      return c;
    }
    function useConcept(id, where) { var c = st.items[id]; if (!c || c.kind !== 'concept') return null; c.uses++; c.lastUsedAt = clock(); log('concept.use', { concept: id, where: where || '' }); return c; }
    function correct(id, wrong, right, why) { var c = st.items[id]; if (!c || c.kind !== 'concept') return null; c.corrections.push({ t: clock(), wrong: wrong, right: right, why: why || '' }); log('concept.correct', { concept: id, wrong: wrong, right: right, why: why || '' }); return c; }
    function link(a, b, type, note) {
      var A = st.items[a], B = st.items[b]; if (!A || !B || a === b) return null;
      if (A.links.some(function (l) { return l.to === b && l.type === type; })) return null;
      A.links.push({ to: b, type: type, note: note || '', t: clock() });
      return log('link.make', { from: a, to: b, type: type, note: note || '' });
    }
    function unlink(a, b, type) { var A = st.items[a]; if (!A) return; A.links = A.links.filter(function (l) { return !(l.to === b && l.type === type); }); log('link.remove', { from: a, to: b, type: type }); }

    // ------------------------------------------------------------ the toolbox
    function unlockTool(id, by) { if (st.tools[id]) return false; st.tools[id] = { unlockedAt: clock(), uses: 0, by: by || cur.quest || '' }; log('tool.unlock', { tool: id, by: by || cur.quest || '' }); return true; }
    function toolOpen(id) { return !!st.tools[id]; }
    function useTool(id, data) { if (!st.tools[id]) return null; st.tools[id].uses++; st.tools[id].lastUsedAt = clock(); return log('tool.use', Object.assign({ tool: id }, data || {})); }

    // ------------------------------------------------------------ abilities, read from evidence
    function abilities() {
      var ev = st.events, out = {}, byRun = {};
      ABILITIES.forEach(function (a) { out[a.id] = { id: a.id, zh: a.zh, en: a.en, what: a.what, score: 0, evidence: [] }; });
      function add(id, pts, e, text) { out[id].score += pts; out[id].evidence.push({ event: e.id, t: e.t, text: text, pts: pts }); }
      ev.forEach(function (e) { var r = byRun[e.run || '-'] || (byRun[e.run || '-'] = { methods: {}, hyp: false, asked: false, wrong: 0 }), d = e.data || {};
        if (e.type === 'observe') { if (!r.methods[d.method]) { r.methods[d.method] = 1; var n = Object.keys(r.methods).length; if (n <= 4) add('observation', n === 1 ? 0.5 : 1, e, '用了一种新的方式去看：' + (d.label || d.method)); } if (d.discrepancy && !r.disc) { r.disc = 1; add('observation', 1.5, e, '注意到两次观察对不上：' + d.discrepancy); } if (!r.hyp && !r.before) { r.before = 1; add('observation', 0.5, e, '下结论之前先去观察'); } }
        if (e.type === 'question.ask') { if (!r.asked) { r.asked = 1; add('critical', r.hyp ? 0.5 : 1.5, e, (r.hyp ? '提出了问题' : '在下结论之前先提出了问题') + '：' + (d.text || '')); } if (d.own) add('critical', 1, e, '用自己的话提出了问题'); }
        if (e.type === 'hypothesis.set') r.hyp = true;
        if (e.type === 'classify.answer') { if (d.first && d.correct) add('conceptualization', 0.25, e, '一次分对：「' + (d.text || '') + '」是' + (d.answer === 'fact' ? '观察到的事实' : '推测')); if (!d.correct) r.wrong++; }
        if (e.type === 'reasoning.error') add('reflection', 0.25, e, '出了一个错，并被记下来：' + (d.what || ''));
        if (e.type === 'tool.use') { if (d.sound) add('reasoning', d.context === 'story' ? 1.5 : 2, e, '用「' + (d.name || d.tool) + '」完成了一次站得住的推理'); if (d.context && d.context !== 'story') add('application', d.sound ? 1.5 : 0.5, e, '在任务之外主动使用了「' + (d.name || d.tool) + '」'); }
        if (e.type === 'predict') add('reasoning', d.correct ? 1 : 0.25, e, d.correct ? '预测对了检验的结果' : '预测没有中，但做了检验');
        if (e.type === 'judgement.revise') { if (d.changed && d.towardEvidence) add('critical', 2, e, '证据和原来的想法不合，改了判断'); if (d.calibrated) add('critical', 1, e, '把握度跟着证据调整了'); if (!d.changed && d.wasRight) add('critical', 0.5, e, '原来的判断经住了检验'); }
        if (e.type === 'concept.gain') add('conceptualization', 0.25, e, '认识了概念「' + (d.title || d.concept) + '」');
        if (e.type === 'concept.level' && d.to >= 3 && d.from < 3) add('conceptualization', 1, e, '能用自己的话解释「' + ((st.items[d.concept] || {}).title || d.concept) + '」');
        if (e.type === 'concept.correct') add('reflection', 1, e, '修正了一个误解：' + (d.wrong || ''));
        if (e.type === 'link.make') add('conceptualization', 0.5, e, '把两个概念连了起来');
        if (e.type === 'reflect') { if ((d.text || '').length >= 12) add('reflection', 1.5, e, '写下了反思'); if (d.namedError) add('reflection', 1, e, '说出了自己错在哪一步'); }
        if (e.type === 'transfer.attempt') { add('application', d.success ? (d.hints ? 1.5 : 3) : 0.5, e, d.success ? ('把工具用到了新问题上' + (d.hints ? '（看了提示）' : '（没有提示）') + '：' + (d.title || '')) : '尝试迁移，还没有成功：' + (d.title || '')); if (d.success) add('reasoning', 0.5, e, '在新情境里推理正确'); }
      });
      ABILITIES.forEach(function (a) { var o = out[a.id], s = o.score; o.level = s >= 16 ? 4 : s >= 9 ? 3 : s >= 4 ? 2 : s >= 1 ? 1 : 0; o.levelName = ABILITY_LEVELS[o.level]; o.next = [1, 4, 9, 16][o.level] || null;   /* one quest cannot fill a bar: 'stable' needs evidence from several */ });
      return out;
    }

    // ------------------------------------------------------------ the growth replay
    /** frames: the log replayed into a knowledge network that grows from nothing. Each frame is one event with the
        network as it stood right after it: nodes { id, kind, label, level } and links { from, to, type }. */
    function replay(runId) {
      var nodes = {}, links = [], frames = [], lastQ = null, lastH = null, names = {};
      FIRSTS.forEach(function (f) { names[f[0]] = f[1]; });
      var firstOf = {}; Object.keys(st.firsts).forEach(function (k) { firstOf[st.firsts[k]] = names[k]; });
      function node(id, kind, label, level) { if (!nodes[id]) nodes[id] = { id: id, kind: kind, label: label, level: level || 0, born: frames.length }; else { if (label) nodes[id].label = label; if (level != null) nodes[id].level = level; } return nodes[id]; }
      function edge(a, b, type) { if (!nodes[a] || !nodes[b] || a === b) return; if (!links.some(function (l) { return l.from === a && l.to === b && l.type === type; })) links.push({ from: a, to: b, type: type, born: frames.length }); }
      frames.push({ i: 0, t: st.createdAt, type: 'initial', title: '登岛时：一片空白', text: '还没有任何概念、问题和工具。', nodes: [], links: [], first: '初始知识状态' });
      st.events.forEach(function (e) {
        if (runId && e.run !== runId) return; var d = e.data || {}, title = null, text = '';
        if (e.type === 'quest.start') { title = '开始任务'; text = d.quest || ''; lastQ = lastH = null; }
        else if (e.type === 'anomaly.found') { title = '发现异常'; text = d.text || ''; node('an:' + e.id, 'observation', d.short || '异常'); lastQ = 'an:' + e.id; }
        else if (e.type === 'observe') { title = '观察'; text = (d.label || '') + '：' + (d.result || ''); node('ob:' + e.id, 'observation', d.short || d.label || '观察'); if (lastQ) edge('ob:' + e.id, lastQ, 'about'); if (lastH && d.bearing) edge('ob:' + e.id, lastH, d.bearing); }
        else if (e.type === 'question.ask') { title = '提问'; text = d.text || ''; node('qu:' + e.id, 'question', d.short || d.text || '问题'); if (lastQ) edge('qu:' + e.id, lastQ, 'about'); lastQ = 'qu:' + e.id; }
        else if (e.type === 'card.use') { title = '使用卡片 · ' + (d.name || d.card); text = d.result || ''; node('tool:card:' + d.card, 'tool', d.name || d.card); if (lastQ) edge('tool:card:' + d.card, lastQ, 'applied'); }
        else if (e.type === 'hypothesis.set') { title = '形成假设'; text = (d.text || '') + (d.confidence != null ? '（把握 ' + d.confidence + '%）' : ''); node('hy:' + e.id, 'reasoning', d.short || '假设'); if (lastQ) edge('hy:' + e.id, lastQ, 'answers'); lastH = 'hy:' + e.id; }
        else if (e.type === 'tool.use') { title = '使用工具 · ' + (d.name || d.tool); text = d.result || ''; node('tool:' + d.tool, 'tool', d.name || d.tool); if (lastH) edge('tool:' + d.tool, lastH, 'tests'); else if (lastQ) edge('tool:' + d.tool, lastQ, 'applied'); }
        else if (e.type === 'predict') { title = '预测'; text = (d.text || '') + (d.correct ? ' → 预测对了' : ' → 没有中'); }
        else if (e.type === 'classify.answer') { title = d.correct ? '分类' : '分类（错了）'; text = '「' + (d.text || '') + '」→ ' + (d.answer === 'fact' ? '观察到的事实' : '推测') + (d.correct ? '' : '　✗'); }
        else if (e.type === 'reasoning.error') { title = '推理错误'; text = d.what || ''; }
        else if (e.type === 'judgement.revise') { title = d.changed ? '修正判断' : '保持判断'; text = (d.text || '') + (d.confidence != null ? '（把握 ' + d.confidence + '%）' : ''); if (d.changed) { node('hy:' + e.id, 'reasoning', d.short || '新的判断'); if (lastH) edge('hy:' + e.id, lastH, 'revises'); lastH = 'hy:' + e.id; } }
        else if (e.type === 'concept.gain') { title = '获得概念'; text = d.title || d.concept; node('c:' + d.concept, 'concept', d.title || d.concept, 1); if (lastQ) edge('c:' + d.concept, lastQ, 'from'); }
        else if (e.type === 'concept.level') { title = '理解加深'; text = ((nodes['c:' + d.concept] || {}).label || d.concept) + '：' + LEVELS[d.from] + ' → ' + LEVELS[d.to]; node('c:' + d.concept, 'concept', null, d.to); }
        else if (e.type === 'concept.correct') { title = '修正误解'; text = '原来以为：' + (d.wrong || '') + '；现在：' + (d.right || ''); }
        else if (e.type === 'link.make') { title = '建立联系'; text = ((nodes['c:' + d.from] || {}).label || d.from) + ' —' + (d.note || d.type) + '→ ' + ((nodes['c:' + d.to] || {}).label || d.to); edge('c:' + d.from, 'c:' + d.to, d.type); }
        else if (e.type === 'tool.unlock') { title = '解锁工具'; text = d.name || d.tool; node('tool:' + d.tool, 'tool', d.name || d.tool); }
        else if (e.type === 'transfer.attempt') { title = d.success ? '迁移成功' : '迁移尝试'; text = d.title || ''; node('tr:' + e.id, 'transfer', d.short || '新问题'); (d.concepts || []).forEach(function (c) { edge('c:' + c, 'tr:' + e.id, 'applied'); }); }
        else if (e.type === 'reflect') { title = '反思'; text = d.text || ''; node('rf:' + e.id, 'reflection', '反思'); if (lastH) edge('rf:' + e.id, lastH, 'about'); }
        else if (e.type === 'quest.finish') { title = '完成任务'; text = ''; }
        if (!title) return;
        frames.push({ i: frames.length, t: e.t, type: e.type, event: e.id, title: title, text: text, first: firstOf[e.id] || null,
          nodes: Object.keys(nodes).map(function (k) { var n = nodes[k]; return { id: n.id, kind: n.kind, label: n.label, level: n.level, born: n.born }; }), links: links.slice() });
      });
      return frames;
    }
    function firsts() { return FIRSTS.map(function (f) { var id = st.firsts[f[0]], e = id && st.events.filter(function (x) { return x.id === id; })[0]; return { id: f[0], title: f[1], event: e || null }; }); }

    // ------------------------------------------------------------ out
    /** the backpack as one Markdown page — readable anywhere, and importable into 活知识 Living Knowledge as a source */
    function markdown() {
      var L = ['# 哲学岛 · 我的知识背包', '', '导出时间：' + new Date(clock()).toISOString(), ''], ab = abilities();
      var sec = function (h, kind, f) { var a = items(kind); if (!a.length) return; L.push('## ' + h, ''); a.forEach(function (it) { L.push(f(it)); }); L.push(''); };
      sec('概念', 'concept', function (c) { var s = '- **' + c.title + '**' + (c.en ? '（' + c.en + '）' : '') + ' · 理解：' + LEVELS[c.level] + ' · 用过 ' + c.uses + ' 次'; if (c.mine) s += '\n  - 我的话：' + c.mine; if (c.def) s += '\n  - 参考说法：' + c.def; c.corrections.forEach(function (x) { s += '\n  - 修正过的误解：' + x.wrong + ' → ' + x.right; }); c.links.forEach(function (l) { s += '\n  - ' + (l.note || l.type) + ' → ' + ((st.items[l.to] || {}).title || l.to); }); return s; });
      sec('问题', 'question', function (q) { return '- ' + q.title + (q.own ? '（我自己提的）' : ''); });
      sec('观察', 'observation', function (o) { return '- ' + o.title + (o.text ? '：' + o.text : ''); });
      sec('推理', 'reasoning', function (o) { return '- ' + o.title + (o.text ? '：' + o.text : ''); });
      sec('框架', 'framework', function (o) { return '- ' + o.title + (o.text ? '：' + o.text : ''); });
      sec('工具', 'tool', function (o) { return '- ' + o.title + ' · 用过 ' + ((st.tools[o.tool] || {}).uses || 0) + ' 次'; });
      sec('反思', 'reflection', function (o) { return '- ' + (o.text || o.title); });
      L.push('## 思考能力（来自实际表现）', ''); ABILITIES.forEach(function (a) { L.push('- ' + a.zh + '：' + ab[a.id].levelName + '（' + ab[a.id].evidence.length + ' 条证据）'); });
      return L.join('\n') + '\n';
    }
    function reset() { st = blank(clock()); cur = { run: null, quest: null }; save(); }
    return { KEY: KEY, LEVELS: LEVELS, ABILITIES: ABILITIES, state: function () { return st; }, on: function (f) { subs.push(f); }, setMode: function (m) { st.mode = m; save(); }, mode: function () { return st.mode; },
      log: log, startRun: startRun, finishRun: finishRun, resume: resume, current: function () { return cur; },
      item: item, items: items, addItem: addItem, gainConcept: gainConcept, setLevel: setLevel, useConcept: useConcept, correct: correct, link: link, unlink: unlink,
      unlockTool: unlockTool, toolOpen: toolOpen, useTool: useTool, tools: function () { return st.tools; },
      abilities: abilities, replay: replay, firsts: firsts, markdown: markdown, exportJSON: function () { return JSON.stringify(st, null, 1); }, reset: reset };
  }
  return { create: create, KEY: KEY, LEVELS: LEVELS, ABILITIES: ABILITIES, ABILITY_LEVELS: ABILITY_LEVELS };
});
