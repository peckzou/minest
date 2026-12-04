/* Minest · Cognitive Toolkit — School City skill cards walking through the five cards (tools/toolkit/skills.js)
   The table of skill cards is tools/knowledge/skill-knowledge.js (window.MinestSkillKnowledge, read from
   school-city/skills.json). This file shows one card in the toolkit:
     · a read-only reference (#skill=<id>&card=<card>, MinestToolkit.openSkill(id, card)): the card's art, name, school,
       grade band, lesson and the learner's stars, then each of the five cards on it —
         Compass: its place in the taxonomy on the rings · Framework: its strand ladder (K-2 → college) ·
         Thinking Models: the models matched to its place, why, and their steps · Thinking Lab: 亲手试一试 plays its
         School City activity · Knowledge Graph: its rungs, cards at the same place and its models;
     · inside a knowledge object made from it (sources [{kind:'school-skill', id}]): the same parts in the cards, plus
       the learner's evidence (★ from wins, first try, reflections) read from 'uv:school:learner' when shown;
     · the reverse way: a thought placed by the Compass gets "去学校之城练一练" — skill cards that fit.
   Nothing is written on its own. A skill card enters the toolkit store only through "Add to my knowledge", once
   (addSkill guards against a second copy). Evidence is worked out each time it is shown and never written back;
   School City's own data is read through the Minest page (tools/toolkit/host.js 'school-learner'), read-only.
   The pure parts (addSkill, practice, modelWhy, evidenceHTML, ladderHTML, graphParts) are exported for Node tests. */
(function (root) {
  'use strict';
  var KIND = 'school-skill', ID_RE = /^[\w-]{1,80}$/, DATA_KEY = '../../school-city/skills.json';
  // every new English string of this file, for the toolkit's one-tap Chinese (i18n.js translates text nodes by exact match)
  var UI = {
    'School City · skill card': '学校之城 · 技能卡', 'Play in School City': '去学校之城玩', '▶ Play the activity': '▶ 开始这个活动',
    'Add to my knowledge': '放进我的知识', 'Already in your knowledge': '已经在你的知识里了', 'Added to your knowledge': '已放进你的知识',
    'A read-only reference: nothing is saved until you press “Add to my knowledge”.': '只读参考：按下“放进我的知识”之前，什么都不会保存。',
    'Grade band': '学段', 'Strand': '分支', 'Lesson': '要点', 'School': '学校', 'This card': '这张卡',
    'Reading your School City record…': '正在读取你的学校之城记录…',
    'No School City record is readable here — open the toolkit inside Minest to see your stars and reflections.': '这里读不到学校之城的记录——在 Minest 里打开工具箱，才能看到你的星星和反思。',
    'Not played yet in School City.': '还没有在学校之城里玩过。', 'First try': '一次做对', 'Without the hint': '没看提示', 'Wins': '通关次数', 'Last win': '最近通关',
    'Your reflections': '你的反思', 'From your School City record · read-only, worked out now': '来自你的学校之城记录 · 只读，现场计算',
    'Strand ladder': '分支阶梯', 'K-2 → 3-5 → 6-8 → 9-12 → college: the cards of this strand in School City’s order.': 'K-2 → 3-5 → 6-8 → 9-12 → 大学：这个分支在学校之城里的卡片顺序。',
    'Previous': '上一张', 'Next': '下一张', 'Collected ★ from your School City record': '★ 表示你在学校之城里已收集',
    'Where this skill sits': '这张技能卡的位置', 'From School City’s strand table — the same place for every card of the strand.': '来自学校之城的分支对照表——同一分支的卡片位置相同。',
    'Also near': '也靠近', 'Ways of thinking this strand asks for': '这个分支用到的思考角度', 'Cards at the same place': '同一位置的卡片',
    'Go on with this skill': '用这张卡继续', 'Practise in School City': '去学校之城练一练', 'Skill cards that fit this thought — each opens in the five cards, ▶ plays it.': '和这个想法相合的技能卡——点开可在五张卡里看，▶ 直接去玩。',
    'Play': '玩', 'Models for this skill': '适合这张技能卡的模型', 'Matched by place — best first': '按位置匹配——最合适的在前',
    'Why recommended:': '为什么推荐：', 'the same place': '同一位置', 'a broader place': '更大的范围', 'a narrower place': '更细的分类', 'a related place of the strand': '分支的相关位置', 'a place near it': '相近的位置',
    'Also fits': '也适合', 'Steps': '步骤', 'Add to my knowledge and work through it': '放进我的知识，然后一步步做',
    'Matched models are for reading here. To fill in the steps and save the analysis, add the card to your knowledge first.': '在这里可以先读模型。要填写步骤并保存分析，请先把这张卡放进你的知识。',
    'Try it yourself · School City activity': '亲手试一试 · 学校之城活动', 'Activity': '活动',
    'Playing inside the toolkit — progress made here may not reach your Minest account.': '正在工具箱里玩——在这里的进度可能不会记入你的 Minest 账号。',
    'Open in School City ↗': '在学校之城打开 ↗', 'Close': '关闭', 'Opening School City…': '正在打开学校之城…',
    'Experiments and interactive models run inside a knowledge object — add this card to your knowledge to use them with it.': '实验和交互模型要在知识对象里运行——把这张卡放进你的知识，就能和它一起用。',
    'Prerequisites (lower rungs)': '先学的（更低的台阶）', 'Next on the ladder': '阶梯上的下一步', 'Same strand': '同一分支', 'Same place': '同一位置', 'Thinking models': '思维模型', 'Compass place': '罗盘位置',
    'Read-only links from School City’s tables — not saved in your graph.': '来自学校之城数据表的只读连接——不会存进你的图谱。',
    'School City skill card': '学校之城技能卡', 'Thinking model (matched)': '思维模型（匹配）', 'Read-only reference from School City — not saved as a link.': '来自学校之城的只读参考——不会存成连接。',
    'School City skill card for this object': '这个对象对应的学校之城技能卡', 'Lower rung on the strand ladder (comes before)': '分支阶梯上更低的一级（先学）', 'Higher rung on the strand ladder (comes after)': '分支阶梯上更高的一级（后学）',
    'Another card at the same place': '同一位置的另一张卡', 'Thinking model matched to this card’s place': '和这张卡位置匹配的思维模型', 'Where the strand sits in the Compass': '这个分支在罗盘里的位置',
    'Open this skill card': '打开这张技能卡', 'Open this model': '打开这个模型', 'Show on the Compass': '在罗盘上看',
    'Loading the skill card…': '正在载入技能卡…', 'This skill card could not be found here.': '这里找不到这张技能卡。',
    'Rung': '台阶', 'of': '/', 'cards in this strand': '张同分支卡片', 'at the same place': '张同位置卡片', 'Play:': '去玩：', 'college': '大学'
  };
  var BAND = { 'K-2': 'K-2', '3-5': '3-5', '6-8': '6-8', '9-12': '9-12', college: 'college' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function isZh() { try { return !!(root.MinestI18n && root.MinestI18n.lang() === 'zh'); } catch (e) { return false; } }
  function nm(k, zh) { return !k ? '' : zh ? k.zh || k.en || '' : k.en || k.zh || ''; }
  function bandName(b, zh) { return zh && b === 'college' ? '大学' : BAND[b] || b || ''; }
  function stars(n, only) { n = Math.max(0, Math.min(3, n | 0)); return only ? new Array(n + 1).join('★') : new Array(n + 1).join('★') + new Array(4 - n).join('☆'); }

  // ------------------------------------------------------------------ pure: which skill a knowledge object is about
  function skillIdOf(ko) {
    var s = ko && Array.isArray(ko.sources) ? ko.sources.filter(function (x) { return x && x.kind === KIND && typeof x.id === 'string' && ID_RE.test(x.id); })[0] : null;
    return s ? s.id : null;
  }
  function koForSkill(ks, id) { return ks.objects().filter(function (o) { return skillIdOf(o) === id; })[0] || null; }
  function placementOf(SK, id) {
    var p = SK.placeOf(id);
    return p ? { primary: p.id, related: p.related.map(function (r) { return r.id; }) } : { primary: null, related: [] };
  }
  /** "Add to my knowledge": ONE knowledge object for the skill (title = its name, root concept = the skill, placement =
   *  its strand's place as a library suggestion, sources [{kind:'school-skill', id}]). A second call returns the first. */
  function addSkill(ks, SK, id, o) {
    o = o || {};
    var k = SK && SK.skill(id); if (!k) return { ko: null, created: false };
    var have = koForSkill(ks, id); if (have) return { ko: have, created: false };
    var st = SK.strand(k.st) || {}, pl = placementOf(SK, id);
    var ko = ks.createObject(k.zh + (k.en ? ' · ' + k.en : ''), { title: o.zh ? k.zh : k.en || k.zh, content_type: 'concept', topic: { en: k.en || k.zh, zh: k.zh }, topicProvenance: 'library' });
    ks.updateObject(ko.id, {
      sources: [{ kind: KIND, id: k.id, title: k.zh, school: k.sc || '' }], seed: null, suggested_frameworks: [], suggested_labs: [],
      placement: { suggested: { primary: pl.primary, related: pl.related, uncertain: false, reasons: ['School City skill card · strand: ' + (st.en || k.se || '') + ' / ' + (st.zh || k.s || '')], engine: 'school-skill-table', type: { id: 'concept', label: 'Concept / term' } }, confirmed: null }
    });
    return { ko: ks.object(ko.id), created: true };
  }
  /** "去学校之城练一练": skill cards that fit a Compass placement and / or the text of a thought, best first */
  function practice(SK, o) {
    if (!SK || !SK.table()) return [];
    o = o || {};
    var p = o.placement, pl = p && (p.primary || (p.related || []).length) ? { primary: p.primary || null, related: p.related || [] } : null;
    var text = String(o.text || '').trim(), q = text || pl, limit = o.limit || 4, ex = (o.exclude || []).slice();
    if (!q) return [];
    // cards the words name (a card, its topic or its strand) come first; then the cards at the thought's place
    var named = text ? SK.skillsFor(text, { limit: limit, perStrand: 2, min: 2.5, exclude: ex }) : [];
    named.forEach(function (x) { ex.push(x.id); });
    return named.concat(SK.skillsFor(q, { placement: text ? pl : null, limit: limit, perStrand: 2, exclude: ex })).slice(0, limit);
  }
  /** why a matched model fits the card: the model's place that is nearest the card's place */
  function modelWhy(SK, skillId, modelId) {
    var k = SK.skill(skillId), t = SK.table(); if (!k || !t) return null;
    var m = (t.models || []).filter(function (x) { return x.id === modelId; })[0]; if (!m) return null;
    var rel = (SK.strand(k.st) || {}).related || [], best = null;
    function under(a, b) { return b.indexOf(a + '.') === 0; }
    function take(kind, rank, id) { if (!best || rank > best.rank) best = { kind: kind, rank: rank, place: id }; }
    (m.places || []).forEach(function (p) {
      if (p === k.place) take('same', 5, p);
      else if (under(p, k.place)) take('broader', 4, p);
      else if (under(k.place, p)) take('narrower', 3, p);
      rel.forEach(function (r) { if (p === r || under(p, r) || under(r, p)) take('related', 2, r); });
      if (p.split('.')[0] === k.place.split('.')[0]) take('near', 1, p);
    });
    if (!best) return null;
    var q = SK.place(best.place) || { id: best.place, zh: best.place, en: best.place };
    return { kind: best.kind, place: { id: q.id, zh: q.zh, en: q.en } };
  }
  var WHY = { same: 'the same place', broader: 'a broader place', narrower: 'a narrower place', related: 'a related place of the strand', near: 'a place near it' };
  function whyHTML(w, zh) {
    if (!w) return '';
    return '<small class="sk-why"><span>Why recommended:</span> <span>' + WHY[w.kind] + '</span> · <b data-noi18n>' + esc(nm(w.place, zh)) + '</b></small>';
  }
  /** the learner's evidence (MinestSkillKnowledge.evidenceOf) as HTML; "available false" says so instead of "0 stars" */
  function evidenceHTML(ev) {
    if (!ev || !ev.available) return '<p class="sk-none dim">No School City record is readable here — open the toolkit inside Minest to see your stars and reflections.</p>';
    if (!ev.stars && !ev.wins && !(ev.reflections || []).length) return '<p class="sk-none dim">Not played yet in School City.</p>';
    var d = ev.lastWin ? new Date(ev.lastWin) : null;
    return '<div class="sk-evrow"><span class="sk-stars" role="img" aria-label="' + ev.stars + ' / 3" data-noi18n>' + stars(ev.stars) + '</span>' +
      (ev.firstTry ? '<span class="pill ok">First try</span>' : '') + (ev.alone ? '<span class="pill">Without the hint</span>' : '') +
      (ev.wins ? '<span class="dim"><span>Wins</span> <b data-noi18n>' + ev.wins + '</b></span>' : '') +
      (d ? '<span class="dim"><span>Last win</span> <b data-noi18n>' + esc(d.toLocaleDateString()) + '</b></span>' : '') + '</div>' +
      ((ev.reflections || []).length ? '<details class="sk-refl" open><summary>Your reflections</summary><ul>' + ev.reflections.slice(-5).map(function (t) { return '<li data-noi18n>' + esc(t) + '</li>'; }).join('') + '</ul></details>' : '') +
      '<p class="dim sk-src">From your School City record · read-only, worked out now</p>';
  }
  /** the strand ladder as a read-only outline: bands → cards, this card marked, collected ones ★ (got: collected()) */
  function ladderHTML(SK, id, got, zh) {
    var L = SK.ladderOf(id); if (!L) return '';
    var by = {};
    L.rungs.forEach(function (r) { (by[r.g] = by[r.g] || []).push(r); });
    function rung(r) {
      var s = got && got[r.id] ? got[r.id].stars : 0, me = r.id === id;
      return '<li><button type="button" class="sk-rung' + (me ? ' cur' : '') + (s ? ' got' : '') + '" data-skopen="' + esc(r.id) + '"' + (me ? ' aria-current="true"' : '') + '><span class="sk-ri" aria-hidden="true">' + esc(r.icon || '') + '</span><span class="sk-rn" data-noi18n>' + esc(nm(r, zh)) + '</span>' +
        (s ? '<i class="sk-st" data-noi18n>' + stars(s, true) + '</i>' : '') + (me ? '<em>This card</em>' : '') + '</button></li>';
    }
    return '<section class="sk-ladder"><h3><span>Strand ladder</span> · <span data-noi18n>' + esc(nm(L.strand, zh)) + '</span></h3><p class="dim">K-2 → 3-5 → 6-8 → 9-12 → college: the cards of this strand in School City’s order.</p><ol class="sk-bands">' +
      L.bands.map(function (b) { var rs = by[b] || []; return '<li class="sk-band' + (rs.length ? '' : ' empty') + (b === L.band ? ' at' : '') + '"><b class="sk-bn" data-noi18n>' + esc(bandName(b, zh)) + '</b>' + (rs.length ? '<ul>' + rs.map(rung).join('') + '</ul>' : '<span class="dim" data-noi18n>—</span>') + '</li>'; }).join('') + '</ol>' +
      (L.prev || L.next ? '<div class="sk-pn">' + (L.prev ? '<button type="button" class="small" data-skopen="' + esc(L.prev.id) + '">← <span>Previous</span> <span data-noi18n>' + esc(nm(L.prev, zh)) + '</span></button>' : '') +
        (L.next ? '<button type="button" class="small" data-skopen="' + esc(L.next.id) + '"><span>Next</span> <span data-noi18n>' + esc(nm(L.next, zh)) + '</span> →</button>' : '') + '</div>' : '') +
      (got ? '<p class="dim sk-src">Collected ★ from your School City record</p>' : '') + '</section>';
  }
  /** the Knowledge Graph's read-only part for a knowledge object made from a skill: nodes (skill:, model:, place: refs)
   *  and virtual links (provenance 'library', virtual: true) — kept in memory, never stored as kr: records */
  function graphParts(SK, ko, zh) {
    var id = skillIdOf(ko), k = id && SK && SK.skill(id); if (!k) return null;
    var me = 'skill:' + id, nodes = [], edges = [], seen = {};
    function N(ref, label, kind, x) { if (seen[ref]) return; seen[ref] = 1; nodes.push(Object.assign({ ref: ref, label: label, kind: kind, virtual: true }, x || {})); }
    function E(from, to, type, note) { edges.push({ id: 'v:' + edges.length + ':' + from + '>' + to, from: from, to: to, type: type, provenance: 'library', note: note, source_ref: 'school:' + id, virtual: true }); }
    function sk(r) { return (r.icon ? r.icon + ' ' : '') + nm(r, zh); }
    N(me, sk(k), 'skill', { skill: id });
    if (ko.root_concept) E('cc:' + ko.root_concept, me, 'related', 'School City skill card for this object');
    var nb = SK.neighbours(id) || { below: [], above: [], samePlace: [] };
    nb.below.slice(-2).forEach(function (r) { N('skill:' + r.id, sk(r), 'skill', { skill: r.id }); E('skill:' + r.id, me, 'related', 'Lower rung on the strand ladder (comes before)'); });
    nb.above.slice(0, 1).forEach(function (r) { N('skill:' + r.id, sk(r), 'skill', { skill: r.id }); E(me, 'skill:' + r.id, 'related', 'Higher rung on the strand ladder (comes after)'); });
    nb.samePlace.slice(0, 2).forEach(function (r) { N('skill:' + r.id, sk(r), 'skill', { skill: r.id }); E(me, 'skill:' + r.id, 'related', 'Another card at the same place'); });
    SK.modelsFor(id).forEach(function (m) { N('model:' + m.id, nm(m, zh), 'tmodel', { model: m.id }); E('model:' + m.id, me, 'applies-to', 'Thinking model matched to this card’s place'); });
    var p = SK.place(k.place); if (p) { N('place:' + p.id, nm(p, zh), 'place', { place: p.id }); E(me, 'place:' + p.id, 'belongs-to', 'Where the strand sits in the Compass'); }
    return { nodes: nodes, edges: edges };
  }

  var pure = { KIND: KIND, UI: UI, skillIdOf: skillIdOf, koForSkill: koForSkill, placementOf: placementOf, addSkill: addSkill, practice: practice, modelWhy: modelWhy, evidenceHTML: evidenceHTML, ladderHTML: ladderHTML, graphParts: graphParts, stars: stars };
  if (typeof module === 'object' && module.exports) module.exports = pure;

  // ================================================================== in the toolkit page
  var TK = root.MinestToolkit, SK = root.MinestSkillKnowledge, doc = root.document;
  if (!TK || !doc) return;
  if (root.MinestI18n) root.MinestI18n.add(UI);
  TK.skillKit = pure; TK.SK = SK || null; TK.skillIdOf = skillIdOf;
  if (SK && !SK.table() && root.__TK_DATA && root.__TK_DATA[DATA_KEY]) SK.use(root.__TK_DATA[DATA_KEY]);   // the one-file build carries the table
  function $(s, r) { return (r || doc).querySelector(s); }

  /** the table: the copy inlined in toolkit.html, else fetched once (null when it cannot be had) */
  TK.skillsReady = function () {
    if (!SK) return Promise.resolve(null);
    if (SK.table()) return Promise.resolve(SK.table());
    var inl = root.__TK_DATA && root.__TK_DATA[DATA_KEY];
    if (inl && SK.use(inl)) return Promise.resolve(SK.table());
    return SK.load();
  };
  TK.skillPractice = function (placement, text, limit, exclude) { return practice(SK, { placement: placement, text: text, limit: limit, exclude: exclude }); };

  // ---- the learner's School City record, through the Minest page (read-only; a few seconds' memo, never stored)
  var lw = null, lt = 0;
  TK.schoolLearner = function () {
    if (lw && Date.now() - lt < 5000) return lw;
    lt = Date.now();
    lw = !TK.embed ? Promise.resolve({ available: false }) :
      TK.host('school-learner').then(function (d) {
        if (!d || !d.available) return { available: false };
        // the page can read the record but it is empty: an empty bundle says "not played yet", not "no record"
        return { available: true, learner: d.learner || (d.city ? null : { v: 1, j: [], p: {} }), city: d.city || null };
      }).catch(function () { return { available: false }; });
    return lw;
  };
  TK.skillEvidence = function (id) { return TK.schoolLearner().then(function (d) { return SK.evidenceOf(id, d.available ? d.learner : null, d.available ? d.city : null); }); };
  function fillEvidence(scope) {
    [].forEach.call((scope || doc).querySelectorAll('[data-skev]'), function (el) {
      var id = el.getAttribute('data-skev');
      TK.skillEvidence(id).then(function (ev) { if (el.isConnected) el.innerHTML = evidenceHTML(ev); });
    });
  }
  function fillLadder(box, id) {
    if (!box) return;
    box.innerHTML = ladderHTML(SK, id, null, isZh());
    TK.schoolLearner().then(function (d) {
      if (!d.available || !box.isConnected) return;
      box.innerHTML = ladderHTML(SK, id, SK.collected(d.learner, d.city), isZh());
    });
  }
  TK.skillLadderInto = function (host, id) {
    if (!host || !SK || !SK.skill(id)) return;
    var box = doc.createElement('div'); box.className = 'sk-ladder-box'; host.insertBefore(box, host.firstChild); fillLadder(box, id);
  };

  // ---- play the card's own School City activity
  TK.playSkill = function (id, slot) {
    if (!ID_RE.test(String(id || '')) || !SK) return;
    function inline() {
      var url = SK.skillUrl(id, { lang: isZh() ? 'zh' : 'en' }); if (!url) return;
      if (!slot) { root.open(url, '_blank', 'noopener'); return; }
      slot.hidden = false;
      slot.innerHTML = '<div class="sk-playhd"><span>Playing inside the toolkit — progress made here may not reach your Minest account.</span> <a href="' + esc(url) + '" target="_blank" rel="noopener">Open in School City ↗</a> <button type="button" class="small ghost" data-skstop>Close</button></div>' +
        '<iframe class="sk-frame" title="School City" src="' + esc(url) + '"></iframe>';
      try { slot.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
    // inside Minest: School City opens in the page itself (its own learner link saves to the account); a frame here would not
    if (TK.embed) { TK.toast('Opening School City…'); TK.host('school', { skill: id }).then(function (r) { if (!r || !r.ok) inline(); }).catch(inline); }
    else inline();
  };

  // ---- "Add to my knowledge" (the only write) and the reference view's navigation
  TK.addSkill = function (id, card, o) {
    var r = null; TK.silently(function () { r = addSkill(TK.ks, SK, id, { zh: isZh() }); });
    if (!r || !r.ko) return;
    TK.toast(r.created ? 'Added to your knowledge' : 'Already in your knowledge');
    TK.open(card || null, Object.assign({ objectId: r.ko.id }, o || {}));
  };
  TK.openSkill = function (id, card, o) {
    id = String(id || '');
    if (!ID_RE.test(id)) return TK.home();
    var have = koForSkill(TK.ks, id);
    if (have) return TK.open(card || null, Object.assign({ objectId: have.id }, o || {}));   // already the user's: their object (it shows the card too)
    TK.ko = null; TK.skill = id; TK.card = card && TK.cards[card] ? card : null; TK.opts = o || {};
    var h = '#' + (TK.embed ? 'embed=1&' : '') + 'skill=' + id + (TK.card ? '&card=' + TK.card : '') + (TK.opts.model ? '&model=' + TK.opts.model : '');
    if (root.location.hash !== h) try { root.history.replaceState(null, '', h); } catch (e) {}
    TK.render();
  };

  // ---- the card's header: art, school, band, strand, lesson, evidence (reference view and objects made from it)
  function heroBox() {
    var b = $('#tk-skillhero');
    if (!b) { b = doc.createElement('section'); b.id = 'tk-skillhero'; b.className = 'sk-hero'; var obj = $('#tk-object .tk-obj'); if (obj) obj.parentNode.insertBefore(b, obj.nextSibling); }
    return b;
  }
  function art(k, big) {
    var u = SK.thumbUrl(k.id), d = SK.domain(k.d) || {};
    return '<span class="sk-art' + (big ? ' big' : '') + '" style="--dc:' + esc(d.color || '#c9c0b3') + '"><span class="sk-ic" aria-hidden="true">' + esc(k.icon || '') + '</span>' + (u ? '<img class="sk-img" src="' + esc(u) + '" alt="" loading="lazy">' : '') + '</span>';
  }
  TK.skillHero = function (ko) {
    var box = heroBox(), id = ko ? skillIdOf(ko) : TK.skill, k = id && SK && SK.skill(id), zh = isZh();
    if (!id) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    if (!k) { box.innerHTML = '<p class="dim">Loading the skill card…</p>'; TK.skillsReady().then(function (t) { if (t && SK.skill(id)) TK.skillHero(ko); else box.innerHTML = '<p class="dim">This skill card could not be found here.</p>'; }); return; }
    var st = SK.strand(k.st) || {}, d = SK.domain(k.d) || {};
    box.style.setProperty('--dc', d.color || '#c9c0b3');
    box.innerHTML = art(k, true) + '<div class="sk-info">' + (ko ? '<small>School City · skill card</small>' : '') +
      (ko ? '<p class="sk-name" data-noi18n>' + esc(k.icon + ' ' + nm(k, zh)) + '</p>' : '') +
      '<p class="sk-sub" data-noi18n>' + esc(zh ? k.en : k.zh) + '</p>' +
      '<p class="sk-meta"><span><span>School</span> <b data-noi18n>' + esc(zh ? k.school : k.sce || k.school) + '</b></span><span><span>Grade band</span> <b data-noi18n>' + esc(bandName(k.g, zh)) + '</b></span><span><span>Strand</span> <b data-noi18n>' + esc((d.icon || '') + ' ' + nm(st, zh)) + '</b></span></p>' +
      '<p class="sk-lesson" data-noi18n>' + esc(zh ? k.lz : k.le || k.lz) + '</p>' +
      '<div class="sk-ev" data-skev="' + esc(id) + '"><p class="dim">Reading your School City record…</p></div></div>' +
      '<div class="sk-act"><button type="button" class="primary" data-skplay="' + esc(id) + '">▶ Play the activity</button>' +
      (ko ? '' : '<button type="button" data-skadd="' + esc(id) + '">Add to my knowledge</button><p class="dim sk-ro">A read-only reference: nothing is saved until you press “Add to my knowledge”.</p>') + '</div>' +
      '<div class="sk-slot" hidden></div>';
    fillEvidence(box);
  };

  // ---- the reference view: the five cards on one skill card (no knowledge object, nothing stored)
  var CARDS = ['compass', 'framework', 'models', 'lab', 'graph'];
  function fake(id) { var k = SK.skill(id); return { id: null, title: k.zh, original_input: k.zh + ' ' + (k.en || ''), content_type: 'concept', placement: { suggested: placementOf(SK, id), confirmed: null }, suggested_labs: [] }; }
  function pathText(P, zh) { return P.path.map(function (x) { return nm(x, zh); }).join(' › '); }
  function previewOf(card, id, zh) {
    var k = SK.skill(id), P = SK.placeOf(id), L = SK.ladderOf(id), nb = SK.neighbours(id);
    if (card === 'compass') return '<span class="pv-compass" data-noi18n>' + esc(pathText(P, zh)) + '</span>';
    if (card === 'framework') return '<span class="dim"><span>Rung</span> <b data-noi18n>' + (L.at + 1) + ' / ' + L.of + '</b> · <span data-noi18n>' + esc(nm(L.strand, zh)) + '</span></span>';
    if (card === 'models') return '<span class="pv-list" data-noi18n>' + SK.modelsFor(id).map(function (m) { return '<i>' + esc(nm(m, zh)) + '</i>'; }).join('') + '</span>';
    if (card === 'lab') return '<span class="pv-lab"><span>Play:</span> <b data-noi18n>' + esc(k.icon + ' ' + nm(k, zh)) + '</b></span>';
    return '<span class="pv-graph"><b>' + (nb ? nb.strand.length : 0) + '</b> <span>cards in this strand</span> · <b>' + (nb ? nb.samePlace.length : 0) + '</b> <span>at the same place</span></span>';
  }
  TK.renderSkill = function (tabs, stage) {
    var id = TK.skill, k = SK && SK.skill(id), zh = isZh();
    var title = $('#tk-title');
    if (!k) {
      tabs.innerHTML = ''; title.innerHTML = '<small>School City · skill card</small>';
      stage.className = 'tk-stage'; stage.innerHTML = '<p class="dim sk-wait">Loading the skill card…</p>';
      TK.skillsReady().then(function (t) { if (TK.skill !== id) return; if (t && SK.skill(id)) TK.render(); else stage.innerHTML = '<p class="dim sk-wait">This skill card could not be found here.</p>'; });
      return null;
    }
    title.innerHTML = '<small>School City · skill card</small><span data-noi18n>' + esc(k.icon + ' ' + nm(k, zh)) + '</span>';
    tabs.innerHTML = '<button type="button" data-skgo="" class="' + (!TK.card ? 'on' : '') + '">' + TK.icon('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>') + '<span>Five cards</span></button>' +
      CARDS.map(function (c) { var d = TK.cards[c]; return d ? '<button type="button" data-skgo="' + c + '" class="' + (TK.card === c ? 'on' : '') + '" style="--cc:' + d.color + '">' + d.icon + '<span>' + esc(d.en) + '</span></button>' : ''; }).join('');
    stage.innerHTML = ''; stage.className = 'tk-stage sk-stage' + (TK.card ? ' card-' + TK.card : ' grid');
    if (!TK.card) {
      stage.innerHTML = CARDS.map(function (c, i) {
        var d = TK.cards[c]; if (!d) return '';
        return '<button type="button" class="tk-card" data-skgo="' + c + '" style="--cc:' + d.color + ';--i:' + i + '"><span class="tk-num">0' + (i + 1) + '</span><span class="tk-ic">' + d.icon + '</span>' +
          '<span class="tk-names"><b>' + esc(d.en) + '</b><em>' + esc(d.zh) + '</em></span><span class="tk-line">' + esc(d.line) + '</span><span class="tk-pv">' + previewOf(c, id, zh) + '</span><span class="tk-open">Open →</span></button>';
      }).join('');
      return null;
    }
    return VIEW[TK.card](stage, id, zh, TK.opts || {}) || null;
  };

  function goRow(id) {
    return '<section class="cp-sec cp-jump"><h3>Go on with this skill</h3><div class="row">' + ['framework', 'models', 'lab', 'graph'].map(function (c) { var d = TK.cards[c]; return d ? '<button type="button" data-skgo="' + c + '" style="--cc:' + d.color + '">' + d.icon + esc(d.en) + '</button>' : ''; }).join('') + '</div></section>';
  }
  function chips(list, zh) { return list.map(function (r) { return '<button type="button" class="chip sk-chip" data-skopen="' + esc(r.id) + '"><span aria-hidden="true">' + esc(r.icon || '') + '</span> <span data-noi18n>' + esc(nm(r, zh)) + '</span></button>'; }).join(''); }
  function modelData(id) { return (TK.data.models || []).filter(function (m) { return m.id === id; })[0] || null; }

  var VIEW = {
    compass: function (stage, id, zh) {
      var k = SK.skill(id), P = SK.placeOf(id), st = SK.strand(k.st) || {}, nb = SK.neighbours(id) || { samePlace: [] };
      var angles = (TK.data.angles || []).filter(function (a) { return (st.angles || []).indexOf(a.id) >= 0; });
      stage.innerHTML = '<div class="cp-wrap sk-cp"><div class="cp-instrument sk-inst">' + (TK.compassRings ? TK.compassRings({ primary: P.id, related: P.related.map(function (r) { return r.id; }), angles: st.angles || [], core: nm(P, zh) }) : '') + '</div><aside class="cp-panel">' +
        '<section class="cp-sec"><h3>Where this skill sits</h3><p class="cp-path" data-noi18n>' + esc(pathText(P, zh)) + '</p><p class="dim">From School City’s strand table — the same place for every card of the strand.</p>' +
        (P.related.length ? '<p><span class="dim">Also near</span> ' + P.related.map(function (r) { return '<span class="tag" data-noi18n>' + esc(pathText(r, zh)) + '</span>'; }).join('') + '</p>' : '') + '</section>' +
        (angles.length ? '<section class="cp-sec"><h3>Ways of thinking this strand asks for</h3>' + angles.map(function (a) { return '<p><b>' + esc(a.label) + '</b> <small class="dim">' + esc(a.hint) + '</small></p>'; }).join('') + '</section>' : '') +
        (nb.samePlace.length ? '<section class="cp-sec"><h3>Cards at the same place</h3><div class="chips">' + chips(nb.samePlace, zh) + '</div></section>' : '') +
        goRow(id) + '</aside></div>';
    },
    framework: function (stage, id, zh) {
      var k = SK.skill(id), d = SK.domain(k.d) || {};
      stage.innerHTML = '<div class="sk-fw"><div class="sk-ladder-box"></div><aside class="cp-sec"><h3 data-noi18n>' + esc((d.icon || '') + ' ' + nm(d, zh)) + '</h3><p class="dim" data-noi18n>' + esc(nm(d, zh) + ' › ' + nm(SK.strand(k.st), zh) + ' › ' + bandName(k.g, zh)) + '</p></aside>' + goRow(id) + '</div>';
      fillLadder(stage.querySelector('.sk-ladder-box'), id);
    },
    models: function (stage, id, zh, opts) {
      var ms = SK.modelsFor(id).map(function (m) { return modelData(m.id); }).filter(Boolean), have = ms.map(function (m) { return m.id; });
      var extra = (TK.recommendModels ? TK.recommendModels(fake(id)) : []).filter(function (m) { return have.indexOf(m.id) < 0; }).slice(0, 3);
      var cur = (opts.model && modelData(opts.model)) || ms[0] || extra[0] || null;
      stage.innerHTML = '<div class="md-wrap"><aside class="md-side"><h3>Models for this skill</h3><p class="dim">Matched by place — best first</p><div class="sk-mlist"></div><h3>Also fits</h3><div class="sk-mextra"></div></aside><section class="md-main"></section></div>';
      var main = stage.querySelector('.md-main');
      function btn(m) { return '<button type="button" class="md-m' + (cur && cur.id === m.id ? ' on' : '') + '" data-skm="' + m.id + '"><b>' + esc(m.title) + '</b>' + whyHTML(modelWhy(SK, id, m.id), zh) + '</button>'; }
      function paint() {
        stage.querySelector('.sk-mlist').innerHTML = ms.map(btn).join('');
        stage.querySelector('.sk-mextra').innerHTML = extra.map(function (m) { return '<button type="button" class="md-m' + (cur && cur.id === m.id ? ' on' : '') + '" data-skm="' + m.id + '"><b>' + esc(m.title) + '</b></button>'; }).join('');
        if (!cur) { main.innerHTML = ''; return; }
        var name = nm(SK.skill(id), zh), w = modelWhy(SK, id, cur.id);
        main.innerHTML = '<header class="md-hd"><h2>' + esc(cur.title) + '</h2><p>' + esc(cur.principle) + '</p>' + (w ? '<p>' + whyHTML(w, zh) + '</p>' : '') + '<p class="dim"><b>Limits:</b> ' + esc(cur.limits) + '</p></header>' +
          '<h3>Steps</h3><ol class="md-steps sk-steps">' + cur.steps.map(function (s, i) { return '<li class="md-step"><h4><span>' + (i + 1) + '</span>' + esc(s.title) + '</h4><p class="dim">' + esc(String(s.prompt || '').replace(/\bX\b/g, name)) + '</p></li>'; }).join('') + '</ol>' +
          '<p class="dim">Matched models are for reading here. To fill in the steps and save the analysis, add the card to your knowledge first.</p>' +
          '<div class="row"><button type="button" class="primary" data-skadd="' + esc(id) + '" data-skmodel="' + esc(cur.id) + '">Add to my knowledge and work through it</button></div>';
      }
      stage.addEventListener('click', function (e) { var b = e.target.closest('[data-skm]'); if (!b) return; cur = modelData(b.getAttribute('data-skm')); paint(); });
      paint();
    },
    lab: function (stage, id) {
      stage.innerHTML = '<div class="lb-wrap">' + TK.skillTryHTML(id) + '<p class="dim">Experiments and interactive models run inside a knowledge object — add this card to your knowledge to use them with it.</p><div class="row"><button type="button" data-skadd="' + esc(id) + '" data-skcard="lab">Add to my knowledge</button></div></div>';
    },
    graph: function (stage, id, zh) {
      var k = SK.skill(id), nb = SK.neighbours(id) || { below: [], above: [], strand: [], samePlace: [] }, ms = SK.modelsFor(id), P = SK.placeOf(id);
      var groups = [
        ['Prerequisites (lower rungs)', nb.below.slice(-3), 'skill', '#5e9cff'], ['Next on the ladder', nb.above.slice(0, 2), 'skill', '#5e9cff'],
        ['Same place', nb.samePlace.slice(0, 3), 'skill', '#e07a3f'], ['Thinking models', ms, 'model', '#1f9d55'], ['Compass place', [{ id: P.id, zh: P.zh, en: P.en }], 'place', '#9b5de5']
      ];
      var all = []; groups.forEach(function (g) { g[1].forEach(function (x) { all.push({ g: g, x: x }); }); });
      var n = all.length || 1, svg = '<svg class="sk-graph" viewBox="-260 -200 520 400" role="img" aria-label="Skill card links">';
      all.forEach(function (a, i) { var ang = -Math.PI / 2 + i * 2 * Math.PI / n; a.px = Math.cos(ang) * 175; a.py = Math.sin(ang) * 140; });
      all.forEach(function (a) { svg += '<line class="sk-gl" x1="0" y1="0" x2="' + a.px.toFixed(1) + '" y2="' + a.py.toFixed(1) + '" stroke="' + a.g[3] + '"/>'; });
      all.forEach(function (a) {
        var lab = a.g[2] === 'skill' ? (a.x.icon || '') + ' ' + nm(a.x, zh) : nm(a.x, zh); lab = lab.length > 22 ? lab.slice(0, 21) + '…' : lab;
        var attr = a.g[2] === 'skill' ? 'data-skopen="' + esc(a.x.id) + '"' : a.g[2] === 'model' ? 'data-skgo="models" data-skmodel="' + esc(a.x.id) + '"' : 'data-skgo="compass"';
        svg += '<g class="sk-gn" ' + attr + ' transform="translate(' + a.px.toFixed(1) + ' ' + a.py.toFixed(1) + ')"><circle r="11" fill="' + a.g[3] + '"/><text y="25" data-noi18n>' + esc(lab) + '</text></g>';
      });
      svg += '<g class="sk-gn me"><circle r="26" fill="' + esc((SK.domain(k.d) || {}).color || '#e07a3f') + '"/><text class="sk-gi" y="7">' + esc(k.icon || '') + '</text><text y="44" data-noi18n>' + esc(nm(k, zh)) + '</text></g></svg>';
      stage.innerHTML = '<div class="gr-wrap sk-gr"><div class="gr-canvas">' + svg + '</div><aside class="gr-side"><section class="gr-sec"><p class="dim">Read-only links from School City’s tables — not saved in your graph.</p>' +
        groups.map(function (g) { if (!g[1].length) return ''; return '<h4><i class="sk-dot" style="background:' + g[3] + '"></i>' + esc(g[0]) + '</h4><div class="chips">' + g[1].map(function (x) {
          return g[2] === 'skill' ? chips([x], zh) : g[2] === 'model' ? '<button type="button" class="chip" data-skgo="models" data-skmodel="' + esc(x.id) + '" data-noi18n>' + esc(nm(x, zh)) + '</button>' : '<button type="button" class="chip" data-skgo="compass" data-noi18n>' + esc(pathText(P, zh)) + '</button>';
        }).join('') + '</div>'; }).join('') + '</section>' + '<section class="gr-sec"><div class="row"><button type="button" class="primary" data-skadd="' + esc(id) + '" data-skcard="graph">Add to my knowledge</button></div></section></aside></div>';
    }
  };

  // ---- parts the five cards show inside a knowledge object (compass.js, framework.js, models.js, lab.js, graph.js call these)
  TK.skillTryHTML = function (id) {
    var k = SK && SK.skill(id); if (!k) return '';
    var zh = isZh();
    return '<article class="lb-tile rec sk-try"><div class="sk-tryrow">' + art(k) + '<div><h3>Try it yourself · School City activity</h3><p class="lb-sub" data-noi18n>' + esc(k.icon + ' ' + nm(k, zh)) + '</p>' +
      '<p data-noi18n>' + esc(zh ? k.lz : k.le || k.lz) + '</p><p class="dim"><span>Activity</span> <span data-noi18n>' + esc(k.kind || '') + '</span> · <span data-noi18n>' + esc(zh ? k.school : k.sce || k.school) + '</span></p>' +
      '<div class="row"><button type="button" class="primary" data-skplay="' + esc(id) + '">▶ Play the activity</button></div></div></div><div class="sk-slot" hidden></div></article>';
  };
  TK.skillPracticeHTML = function (ko) {
    if (!SK || !SK.table() || !ko) return '';
    var own = skillIdOf(ko), pl = TK.placement(ko), list = practice(SK, { placement: pl, text: own ? '' : ko.original_input || ko.title, limit: 4, exclude: own ? [own] : [] }), zh = isZh();
    if (!list.length) return '';
    return '<section class="cp-sec sk-practice"><h3>Practise in School City</h3><p class="dim">Skill cards that fit this thought — each opens in the five cards, ▶ plays it.</p><ul class="sk-plist">' + list.map(function (x) {
      var k = x.skill;
      return '<li><button type="button" class="sk-pcard" data-skopen="' + esc(k.id) + '"><span aria-hidden="true">' + esc(k.icon || '') + '</span><span data-noi18n>' + esc(nm(k, zh)) + '<small>' + esc(bandName(k.g, zh) + ' · ' + nm(SK.strand(k.st), zh)) + '</small></span></button><button type="button" class="small" data-skplay="' + esc(k.id) + '" aria-label="Play" title="Play">▶</button></li>';
    }).join('') + '</ul></section>';
  };
  TK.skillModelsHTML = function (id, curId) {
    if (!SK || !SK.skill(id)) return '';
    var zh = isZh();
    return SK.modelsFor(id).map(function (m) { var d = modelData(m.id); if (!d) return ''; return '<button type="button" class="md-m' + (curId === d.id ? ' on' : '') + '" data-model="' + d.id + '"><b>' + esc(d.title) + '</b>' + whyHTML(modelWhy(SK, id, d.id), zh) + '</button>'; }).join('');
  };
  TK.skillGraph = function (ko) { return SK && SK.table() ? graphParts(SK, ko, isZh()) : null; };

  // ---- clicks anywhere in the toolkit
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-skgo],[data-skopen],[data-skplay],[data-skstop],[data-skadd]'); if (!b) return;
    if (b.hasAttribute('data-skplay')) { var tile = b.closest('.sk-try,.sk-hero'); return TK.playSkill(b.getAttribute('data-skplay'), tile ? tile.querySelector('.sk-slot') : null); }
    if (b.hasAttribute('data-skstop')) { var sl = b.closest('.sk-slot'); if (sl) { sl.innerHTML = ''; sl.hidden = true; } return; }
    if (b.hasAttribute('data-skadd')) { var m = b.getAttribute('data-skmodel'); return TK.addSkill(b.getAttribute('data-skadd'), m ? 'models' : b.getAttribute('data-skcard') || TK.card, m ? { model: m } : null); }
    if (b.hasAttribute('data-skopen')) { e.preventDefault(); return TK.openSkill(b.getAttribute('data-skopen'), TK.card, null); }
    if (b.hasAttribute('data-skgo') && TK.skill) { e.preventDefault(); var mm = b.getAttribute('data-skmodel'); return TK.openSkill(TK.skill, b.getAttribute('data-skgo') || null, mm ? { model: mm } : null); }
  });
  // a thumbnail that cannot load (offline, not deployed yet): the icon on the domain colour stays
  doc.addEventListener('error', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('sk-img')) t.remove(); }, true);
})(typeof window !== 'undefined' ? window : this);
