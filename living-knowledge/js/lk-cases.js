/* Minest Living Knowledge · the cases (window.MinestLKCases; also a Node module for the tests).
   A case is a small library made up to show one thing the knowledge can do. Each is kept in a place of its own
   (IndexedDB 'minest.lk.v1:case-<id>', never in the cloud), so nothing of a case ever reaches the user's own knowledge.
   A case is written through the same gate as everything else (lk-model.js): pages and decisions as the user, links as
   suggestions, the insight as a draft. Its dates are spread over the days before it is opened, so the time slider has
   a history to show; its suggested links and its insight are written by hand and say so (engine "example").
     list      what the home page shows: id, title, line, mode (the view it opens in), art (a small drawing)
     build()   writes one case into a store made for it; → { pages, decisions, relations, insights } counts */
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var M = node ? require('./lk-model.js') : root.MinestLKModel;
  var A = node ? require('./lk-agent.js') : root.MinestLKAgent;
  var K = node ? require('./lk-link.js') : root.MinestLKLink;
  var C = factory(M, A, K);
  if (node) module.exports = C; else root.MinestLKCases = C;
})(typeof window !== 'undefined' ? window : this, function (M, A, K) {
  'use strict';

  var HOUR = 3600000, DAY = 24 * HOUR, PREFIX = 'case-';

  /* art: a few dots and lines on a 100 × 60 field — [x, y, colour index] and [from, to, dashed] */
  var list = [
    { id: 'spatial-home', title: '一个决定是怎么来的', line: '三座候选建筑，最后选了 Clun 住宅', mode: 'time',
      art: { dots: [[14, 30, 3], [34, 14, 0], [34, 46, 0], [56, 30, 0], [82, 30, 3]], lines: [[0, 1], [0, 2], [0, 3], [3, 4]] } },
    { id: 'kant', title: '哲学变成界面', line: '康德十二范畴和交互模型之间的线', mode: 'links',
      art: { dots: [[16, 18, 0], [16, 44, 0], [46, 30, 0], [74, 16, 1], [84, 44, 1]], lines: [[0, 2], [1, 2], [2, 3, 1], [2, 4, 1], [3, 4]] } },
    { id: 'ec6', title: '课堂知识变成游戏', line: '几条教学知识合成一个洞察', mode: 'synth',
      art: { dots: [[14, 14, 4], [14, 46, 4], [38, 30, 4], [86, 14, 1], [86, 46, 1], [62, 30, 5]], lines: [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5]] } },
    { id: 'journal', title: '日记里的想法', line: '随手记下的念头连到正在做的项目', mode: 'links',
      art: { dots: [[14, 12, 2], [12, 34, 2], [24, 52, 2], [62, 20, 1], [80, 44, 3]], lines: [[0, 3, 1], [1, 3, 1], [2, 4, 1], [3, 4]] } }
  ];
  function get(id) { return list.filter(function (c) { return c.id === id; })[0] || null; }
  function storeName(id) { return PREFIX + id; }
  function isCase(ns) { return String(ns || '').indexOf(PREFIX) === 0; }

  // the helpers a case is written with; every write goes through the store, at a moment of the case's own clock
  function kit(store, clock) {
    var k = {
      tick: function (h) { clock.t += (h == null ? 5 : h) * HOUR; },
      put: function (kind, doc, opts) { return store.put(kind, doc, opts || { baseRev: 0 }).then(function (r) { if (!r.ok) throw new Error(kind + ' ' + doc.id + ': ' + r.error); return r.doc; }); },
      page: function (title, type, markdown, claims, extra) {
        var id = M.pageId(title);
        k.tick();
        return k.put('page', Object.assign({ id: id, title: title, type: type, tags: ['案例'], aliases: [], markdown: markdown,
          claims: (claims || []).map(function (c) { return { id: A.claimId(id, c), text: c, kind: 'opinion', origin: 'user', sources: [] }; }) }, extra || {}));
      },
      decision: function (title, state, fields) { k.tick(); return k.put('decision', Object.assign({ id: M.decisionId(title), title: title, state: state, requirement: '', options: [], decision: '', reasons: [], openQuestions: [] }, fields || {})); },
      change: function (kind, doc, fields, reason, hours) { k.tick(hours == null ? 2 : hours); return k.put(kind, Object.assign({}, doc, fields), { baseRev: doc.rev, reason: reason }); },
      // a link somebody has to look at: written as a suggestion, by hand, with the words that show it
      suggest: function (from, type, to, explanation, quote, confidence) {
        k.tick(1);
        var doc = { id: M.relationId(from.id, type, to.id), from: from.id, to: to.id, type: type, origin: 'ai_inferred', status: 'suggested', engine: 'example',
          explanation: explanation, confidence: confidence || 0.8, evidence: quote ? [{ pageId: from.id, claimId: '', quote: quote }] : [], seen: { from: from.rev, to: to.rev } };
        return k.put('relation', doc, { actor: { type: 'agent', id: 'link' }, baseRev: 0, reason: '案例里写好的建议', source: 'example' });
      },
      confirm: function (rel) { k.tick(1); return K.decide(store, rel.id, 'confirmed').then(function (w) { return w.doc; }); },
      claim: function (page, i) { return page.claims[i].id; }
    };
    return k;
  }

  var builders = {
    // ------------------------------------------------------------ Temporal Memory: how a decision came to be
    'spatial-home': function (k) {
      var home, cands, hall, bib, clun, d1, d2;
      return k.page('Spatial Home', 'project', '把知识、日程和房间放进一座可以走进去的房子。原型建筑要结构清楚，容易改成空间布局。', ['原型建筑要结构清楚。', '每个房间对应一个知识板块。'])
        .then(function (p) { home = p; return k.page('候选建筑', 'topic', '为 [[Spatial Home]] 考虑过的三座建筑：[[Hallstatt 木屋]]、[[Bibury 石屋]]、[[Clun 住宅]]。', ['一共比较了三座建筑。']); })
        .then(function (p) { cands = p; return k.page('Hallstatt 木屋', 'concept', '奥地利湖边的多层木屋。好看，但楼层太多。', ['楼层太多，不好改成一层一层的空间布局。']); })
        .then(function (p) { hall = p; return k.page('Bibury 石屋', 'concept', '英国科茨沃尔德的石屋。房间小而多。', ['房间太小，放不下一个知识板块。']); })
        .then(function (p) { bib = p; return k.page('Clun 住宅', 'concept', '英国 Clun 的单层长屋。房间一字排开。', ['单层长屋，房间一字排开，结构最清楚。']); })
        .then(function (p) { clun = p; return k.decision('先比较三座候选建筑', 'Proposed', { requirement: 'Spatial Home 用哪座建筑做原型？', options: ['Hallstatt 木屋', 'Bibury 石屋', 'Clun 住宅'], decision: '三座 [[候选建筑]] 各做一个草模，再比较。', reasons: ['还不知道哪一座最容易改'], openQuestions: ['楼层多的建筑怎么处理？'] }); })
        .then(function (d) { d1 = d; k.tick(20); return k.change('page', hall, { state: 'Rejected' }, '状态：未标状态 → 已否决', 0); })
        .then(function (p) { hall = p; return k.change('page', bib, { state: 'Rejected' }, '状态：未标状态 → 已否决', 6); })
        .then(function (p) { bib = p; k.tick(18); return k.decision('选定 Clun 住宅做原型', 'Proposed', { requirement: 'Spatial Home 用哪座建筑做原型？', decision: '用 [[Clun 住宅]] 作为 Spatial Home 的原型。', reasons: ['单层长屋，房间一字排开', '三个草模里它最容易改'] }); })
        .then(function (d) { d2 = d; return k.change('decision', d2, { state: 'Confirmed' }, '确认决定', 8); })
        .then(function (d) { d2 = d; return k.change('decision', d1, { state: 'Superseded', supersededBy: d2.id }, '被“选定 Clun 住宅做原型”取代', 1); })
        .then(function () { return k.change('page', clun, { state: 'Confirmed' }, '状态：未标状态 → 已确认', 1); })
        .then(function (p) { clun = p; return k.suggest(clun, 'applied_to', home, 'Clun 住宅的单层长屋结构被用作 Spatial Home 的房间布局。', '单层长屋，房间一字排开', 0.86); })
        .then(function (r) { return k.confirm(r); })
        .then(function () { return k.suggest(hall, 'contradicts', home, '木屋楼层太多，和 Spatial Home 要的“结构清楚”相反。', '楼层太多', 0.7); });
    },
    // ------------------------------------------------------------ Semantic Linking: philosophy and an interface
    kant: function (k) {
      var kant, judge, aris, model, panel, card;
      return k.page('康德十二范畴', 'concept', '康德把知性的纯粹概念分成量、质、关系、模态四组，每组三个。', ['十二范畴分为量、质、关系、模态四组。', '范畴是知性用来整理经验的纯粹概念。'])
        .then(function (p) { kant = p; return k.page('判断表', 'concept', '康德从逻辑判断的十二种形式出发。', ['判断有十二种形式，同样分成四组。']); })
        .then(function (p) { judge = p; return k.page('亚里士多德十范畴', 'concept', '亚里士多德列出的十个范畴：实体、数量、性质、关系……', ['亚里士多德的范畴是从语言里收集来的，没有统一的原则。']); })
        .then(function (p) { aris = p; k.tick(30); return k.page('哲学交互模型', 'project', '把哲学概念做成可以操作的界面。', ['界面要让人动手摆弄概念，而不是只读。']); })
        .then(function (p) { model = p; return k.page('四个面板', 'howto', '交互模型的主界面分成四个面板，每个面板放三张卡片。', ['主界面分成四个面板，每个面板三张卡片。']); })
        .then(function (p) { panel = p; return k.page('概念卡片', 'howto', '可以拖动的卡片，一张卡片一个概念。', ['卡片可以在面板之间拖动。']); })
        .then(function (p) { card = p; return k.suggest(kant, 'derived_from', judge, '十二范畴是从判断表的十二种形式一一推出来的。', '分为量、质、关系、模态四组', 0.9); })
        .then(function (r) { return k.confirm(r); })
        .then(function () { return k.suggest(panel, 'part_of', model, '四个面板是交互模型的主界面。', '主界面分成四个面板', 0.92); })
        .then(function (r) { return k.confirm(r); })
        .then(function () { return k.suggest(kant, 'applied_to', panel, '四组范畴、每组三个，正好是四个面板、每个面板三张卡片。', '十二范畴分为量、质、关系、模态四组', 0.84); })
        .then(function () { return k.suggest(kant, 'evolved_from', aris, '康德的范畴表是对亚里士多德十范畴的重新整理。', '', 0.72); })
        .then(function () { return k.suggest(aris, 'contradicts', kant, '一个说范畴是从语言里收集来的，一个说范畴出自统一的原则。', '没有统一的原则', 0.66); })
        .then(function () { return k.suggest(card, 'part_of', panel, '卡片放在面板里。', '卡片可以在面板之间拖动', 0.8); })
        .then(function () { return k.suggest(card, 'related', judge, '两页都提到“十二”。', '', 0.35); });
    },
    // ------------------------------------------------------------ Knowledge Synthesis: classroom knowledge and games
    ec6: function (k, store) {
      var ec, one, fb, sp, curve, games, word;
      return k.page('EC-6 教学知识', 'topic', '幼儿园到六年级的教师要掌握的教学知识。', ['低年级学生一次只能专注一件事。'])
        .then(function (p) { ec = p; return k.page('一次只练一个技能', 'howto', '一节课只练一个技能。', ['一节课只练一个技能，学生学得更牢。', '技能混在一起练，学生分不清错在哪里。']); })
        .then(function (p) { one = p; return k.page('及时反馈', 'howto', '学生答完马上知道对错。', ['答完马上知道对错，错误的理解不会留下来。']); })
        .then(function (p) { fb = p; return k.page('间隔复习', 'howto', '隔一段时间再复习。', ['隔一段时间再复习，记得更久。']); })
        .then(function (p) { sp = p; return k.page('遗忘曲线', 'concept', '刚学完忘得最快，之后变慢。', ['刚学完的一天里忘得最快。']); })
        .then(function (p) { curve = p; k.tick(30); return k.page('Learning Games', 'project', '课堂上用的小游戏。', ['每个游戏只练一个技能。', '答完立刻给出反馈。']); })
        .then(function (p) { games = p; return k.page('单词闯关', 'project', '一个背单词的小游戏。', ['每一关十个词。', '现在没有复习关。']); })
        .then(function (p) { word = p; return k.suggest(one, 'part_of', ec, '“一次只练一个技能”是 EC-6 教学知识里的一条。', '', 0.9); })
        .then(function (r) { return k.confirm(r); })
        .then(function () { return k.suggest(sp, 'derived_from', curve, '间隔复习的做法来自遗忘曲线。', '隔一段时间再复习', 0.9); })
        .then(function (r) { return k.confirm(r); })
        .then(function () { return k.suggest(one, 'applied_to', games, '游戏照着“一次只练一个技能”来设计。', '一节课只练一个技能', 0.88); })
        .then(function (r) { return k.confirm(r); })
        .then(function () { return k.suggest(fb, 'applied_to', games, '游戏答完立刻给反馈，用的是“及时反馈”。', '答完马上知道对错', 0.86); })
        .then(function () { return k.suggest(word, 'part_of', games, '单词闯关是 Learning Games 里的一个游戏。', '', 0.8); })
        .then(function () {
          // an insight somebody has to look at: a draft, with the claims each point rests on, and one point that rests on none
          k.tick(12);
          var ids = [one.id, fb.id, sp.id, games.id, word.id], seen = {};
          [one, fb, sp, games, word].forEach(function (p) { seen[p.id] = p.rev; });
          var ev = function (p, i) { return { nodeId: p.id, claimId: k.claim(p, i), quote: p.claims[i].text }; };
          var doc = { id: M.insightId(ids, 'insight'), title: '游戏用上了两条教学知识，还差一条', status: 'Draft', mode: 'insight', origin: 'ai_inferred', engine: 'example',
            insight: 'Learning Games 已经做到了“一次只练一个技能”和“及时反馈”，但没有用上“间隔复习”：单词闯关没有复习关。',
            reasoning: '游戏的两条说法分别对应两条教学知识；间隔复习在游戏的说法里没有对应，单词闯关还明说了没有复习关。',
            supportingNodeIds: ids, seen: seen, relatedIds: [], themes: ['一次一个技能', '反馈', '复习'],
            points: [
              { text: '游戏和课堂用的是同一条规则：一次只练一个技能。', kind: 'supported', claimIds: [k.claim(one, 0), k.claim(games, 0)], nodeIds: [one.id, games.id] },
              { text: '游戏答完立刻反馈，和“及时反馈”一致。', kind: 'supported', claimIds: [k.claim(fb, 0), k.claim(games, 1)], nodeIds: [fb.id, games.id] },
              { text: '单词闯关没有复习关，间隔复习还没有用上。', kind: 'supported', claimIds: [k.claim(sp, 0), k.claim(word, 1)], nodeIds: [sp.id, word.id] },
              { text: '加一个隔天出现的复习关，学生会记得更久。', kind: 'hypothesis', claimIds: [], nodeIds: [word.id] }
            ],
            evidence: [ev(one, 0), ev(games, 0), ev(fb, 0), ev(games, 1), ev(sp, 0), ev(word, 1)],
            gaps: ['复习关隔多久出现最合适'], questions: ['复习关会不会让学生觉得重复？'] };
          return store.put('insight', doc, { actor: { type: 'agent', id: 'synth' }, baseRev: 0, reason: '案例里写好的洞察', source: 'example' }).then(function (r) { if (!r.ok) throw new Error(r.error); });
        });
    },
    // ------------------------------------------------------------ Semantic Linking across kinds: ideas, a decision, a project
    journal: function (k) {
      var walk, shelf, tired, home, routine, dec;
      return k.page('散步时想到的', 'note', '知识不应该是一张列表。它应该像一座房子，我走进哪个房间，就看到哪一类东西。', ['知识应该像一座房子，走进房间就看到那一类东西。'])
        .then(function (p) { walk = p; return k.page('整理书架那天', 'note', '按用途摆书比按字母摆书好找得多。', ['按用途摆比按字母摆好找。']); })
        .then(function (p) { shelf = p; return k.page('周三很累', 'note', '晚上不想打开任何复杂的东西，只想看今天还剩什么。', ['累的时候只想看今天还剩什么。']); })
        .then(function (p) { tired = p; k.tick(40); return k.page('Spatial Home', 'project', '把知识、日程和房间放进一座可以走进去的房子。', ['每个房间对应一个知识板块。']); })
        .then(function (p) { home = p; return k.page('Liquid Routine', 'project', '一天的日程，像水一样往下流。', ['首页只显示今天还没做完的事。']); })
        .then(function (p) { routine = p; return k.decision('房间按用途分，不按类型分', 'Confirmed', { requirement: 'Spatial Home 的房间怎么分？', decision: '按用途分房间：学习、计划、收藏。', reasons: ['找东西的时候想的是要用它做什么'] }); })
        .then(function (d) { dec = d; return k.suggest(home, 'derived_from', walk, 'Spatial Home 的想法最早出现在这篇日记里：知识像一座房子。', '知识不应该是一张列表', 0.88); })
        .then(function () { return k.suggest(shelf, 'supports', dec, '书架的经验支持“按用途分”的决定。', '按用途摆书比按字母摆书好找得多', 0.82); })
        .then(function () { return k.suggest(routine, 'derived_from', tired, '“只显示今天还没做完的事”和那天的感受是同一件事。', '只想看今天还剩什么', 0.8); })
        .then(function () { return k.suggest(dec, 'applied_to', home, '这条决定定了 Spatial Home 的房间怎么分。', '', 0.9); })
        .then(function (r) { return k.confirm(r); })
        .then(function () { return k.suggest(tired, 'related', shelf, '两篇日记写在同一周。', '', 0.3); });
    }
  };

  /* id: a case; store: one made for it (empty), whose clock is `clock` ({ t }): the case moves it as it writes.
     The case ends about "now" (opts.end, default Date.now()). */
  function build(id, store, clock, opts) {
    if (!builders[id]) return Promise.reject(new Error('没有这个案例'));
    var end = (opts && opts.end) || Date.now();
    clock.t = end - 12 * DAY;
    return builders[id](kit(store, clock), store).then(function () {
      return Promise.all([store.list('page'), store.list('decision'), store.list('relation'), store.list('insight')]);
    }).then(function (r) { return { pages: r[0].length, decisions: r[1].length, relations: r[2].length, insights: r[3].length }; });
  }

  return { list: list, get: get, storeName: storeName, isCase: isCase, build: build, PREFIX: PREFIX };
});
