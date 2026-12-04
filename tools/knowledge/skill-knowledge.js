/* Minest · School City skill cards as knowledge (window.MinestSkillKnowledge)
   One small reader shared by the Cognitive Toolkit's five cards and My World's Holo Lab 知识星图. It reads the table
   school-city/skills.json (written at build by tools/little-city/export-skills.mjs: every skill card with its domain,
   strand, grade band, lesson, place in the Compass taxonomy, the rungs before and after it, its matched thinking models
   and a poster thumbnail) and answers:
     load(url?) → Promise<table|null>     use(table) → table|null (an inlined copy)     table() → the loaded table or null
     skill(id)  place(id)  placeOf(skillId)  strand(id)  modelsFor(skillId)  ladderOf(skillId)  neighbours(skillId)
     skillsFor(place id | placement | text, opts) → skill cards that fit, best first (the toolkit's "去学校之城练一练")
     evidenceOf(skillId, learner, city) → what the learner did with the card, derived when asked (read-only)
     collected(learner, city) → { skillId: { stars, lastWin } } for every card with any star
     skillUrl(id)  thumbUrl(id)  dataUrl()  base()
   Read-only on purpose: nothing here writes to School City's data ('uv:school:learner', 'uv:city:skills') or to the
   toolkit store, and nothing is cached in localStorage; the table lives in memory for the page's life.
   Star rules are School City's own (little-city/src/school/skill-system.ts starsAll/starsOf): a win ★, a win without
   the hint ★★, a first-try win without the hint ★★★; a card learned (progress done) has at least ★. */
(function (root) {
  'use strict';
  var WEB = 'https://minest-app.vercel.app/';
  var TYPES = ['skill.open', 'hint.open', 'activity.miss', 'activity.win', 'reflect', 'transfer.attempt', 'place.find', 'school.visit'];
  var WIN = 3, REFLECT = 4, MAX_STARS = 3;
  var ID_RE = /^[\w-]{1,80}$/;
  var T = null, idx = null, pending = null;

  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function loc() { try { return root.location || null; } catch (e) { return null; } }
  /** where the Minest site is: this site on http(s) pages, the published one otherwise (file:// in the app, Node) */
  function base() {
    var l = loc();
    return l && /^https?:$/.test(l.protocol) && l.origin && l.origin !== 'null' ? l.origin + '/' : WEB;
  }
  function dataUrl() { return base() + 'school-city/skills.json'; }
  function skillUrl(id, opts) {
    if (!ID_RE.test(String(id || ''))) return null;
    var lang = opts && (opts.lang === 'en' || opts.lang === 'zh') ? '&lang=' + opts.lang : '';
    return base() + 'school-city/index.html?skill=' + encodeURIComponent(id) + lang;
  }
  function thumbUrl(id) { var k = skill(id); return k && k.th ? base() + 'school-city/' + k.th : null; }

  // ---- the table ----
  function valid(d) { return !!d && typeof d === 'object' && d.v >= 2 && Array.isArray(d.skills) && Array.isArray(d.strands); }
  function use(d) {
    if (!valid(d)) return null;
    var i = { skill: {}, order: {}, strand: {}, place: {}, model: {}, domain: {}, band: {} };
    d.skills.forEach(function (k, n) { if (k && ID_RE.test(String(k.id))) { i.skill[k.id] = k; i.order[k.id] = n; } });
    d.strands.forEach(function (s) { if (s && s.id) i.strand[s.id] = s; });
    (d.places || []).forEach(function (p) { if (p && p.id) i.place[p.id] = p; });
    (d.models || []).forEach(function (m) { if (m && m.id) i.model[m.id] = m; });
    (d.domains || []).forEach(function (x) { if (x && x.id) i.domain[x.id] = x; });
    (d.bands || []).forEach(function (b, n) { i.band[b] = n; });
    T = d; idx = i;
    return T;
  }
  /** fetches the table once (later calls share it); null when it cannot be had, and a later call tries again */
  function load(url) {
    if (T) return Promise.resolve(T);
    if (pending) return pending;
    if (typeof fetch !== 'function') return Promise.resolve(null);
    pending = fetch(url || dataUrl()).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { pending = null; return use(d); })
      .catch(function () { pending = null; return null; });
    return pending;
  }
  function table() { return T; }
  function skill(id) { return idx && own(idx.skill, id) ? idx.skill[id] : null; }
  function strand(id) { return idx && own(idx.strand, id) ? idx.strand[id] : null; }
  function place(id) { return idx && own(idx.place, id) ? idx.place[id] : null; }
  function domain(id) { return idx && own(idx.domain, id) ? idx.domain[id] : null; }

  /** a taxonomy place with its path from the top (only places the table knows: those of some strand, and above) */
  function pathOf(id) {
    var out = [], p = place(id), guard = 0;
    while (p && guard++ < 12) { out.unshift({ id: p.id, zh: p.zh, en: p.en }); p = p.parent ? place(p.parent) : null; }
    return out;
  }
  function placeOf(skillId) {
    var k = skill(skillId); if (!k) return null;
    var s = strand(k.st), p = place(k.place);
    return {
      id: k.place, zh: p ? p.zh : k.place, en: p ? p.en : k.place, path: pathOf(k.place),
      related: (s && s.related || []).map(function (r) { var q = place(r); return { id: r, zh: q ? q.zh : r, en: q ? q.en : r, path: pathOf(r) }; })
    };
  }
  /** the skill's matched thinking models (ids of tools/toolkit/data/models.json), best first, with zh/en titles */
  function modelsFor(skillId) {
    var k = skill(skillId); if (!k) return [];
    return (k.models || []).map(function (id) { var m = own(idx.model, id) ? idx.model[id] : null; return { id: id, zh: m ? m.zh : id, en: m ? m.en : id, angle: m ? m.angle : '' }; });
  }
  /** the skill's strand ladder (K-2 → 3-5 → 6-8 → 9-12 → college), the rung it is on and the ones around it */
  function ladderOf(skillId) {
    var k = skill(skillId); if (!k) return null;
    var s = strand(k.st); if (!s) return null;
    var rungs = (s.ladder || []).map(skill).filter(Boolean), at = -1;
    rungs.forEach(function (r, n) { if (r.id === k.id) at = n; });
    return {
      strand: { id: s.id, d: s.d, zh: s.zh, en: s.en, place: s.place },
      band: k.g, bands: (T.bands || []).slice(), rungs: rungs, at: at, of: rungs.length,
      prev: at > 0 ? rungs[at - 1] : null, next: at >= 0 && at < rungs.length - 1 ? rungs[at + 1] : null
    };
  }
  /** for the Knowledge Graph: same strand, the lower rungs (prerequisites), the higher ones, and cards of other strands
   *  that sit at the same place */
  function neighbours(skillId, opts) {
    var l = ladderOf(skillId); if (!l) return null;
    var k = skill(skillId), max = (opts && opts.samePlace) || 6;
    return {
      strand: l.rungs.filter(function (r) { return r.id !== k.id; }),
      below: l.at > 0 ? l.rungs.slice(0, l.at) : [],
      above: l.at >= 0 ? l.rungs.slice(l.at + 1) : [],
      samePlace: T.skills.filter(function (x) { return x.place === k.place && x.st !== k.st; }).slice(0, max)
    };
  }

  // ---- recommendations: which skill cards fit a place, a Compass placement or a piece of text ----
  var PLACE_RE = /^[a-z]+(\.[a-z-]+)*$/;
  function isUnder(a, b) { return b.indexOf(a + '.') === 0; }   // b is below a
  function idOf(p) { return typeof p === 'string' ? p : p && typeof p.id === 'string' ? p.id : ''; }
  function isPlace(q) { return typeof q === 'string' && PLACE_RE.test(q) && !!idx && (own(idx.place, q) || own(idx.place, q.split('.')[0])); }
  /** how well a skill's place answers place q: 3 the same, 2 above or below it, 1.5 a related place of the strand,
   *  1 above or below a related place; 0 otherwise (sharing only the top level is too broad to recommend) */
  function placeScore(k, q) {
    if (!q) return 0;
    if (k.place === q) return 3;
    if (isUnder(k.place, q) || isUnder(q, k.place)) return 2;
    var rel = (strand(k.st) || {}).related || [], s = 0;
    rel.forEach(function (r) { s = Math.max(s, r === q ? 1.5 : isUnder(r, q) || isUnder(q, r) ? 1 : 0); });
    return s;
  }
  function lower(s) { return String(s || '').toLowerCase(); }
  function words(en) { return lower(en).split(/[^a-z]+/).filter(function (w) { return w.length >= 4; }); }
  /** the text names the skill, its strand or its key words: 3 the card's name, 2.5 the strand, 0.5 a word (≤ 2) */
  function textScore(k, text) {
    if (!text) return 0;
    var s = 0, zh = String(k.zh || ''), core = zh.split(/[：:]/).pop(), st = strand(k.st) || {};
    if ((zh.length >= 2 && text.indexOf(zh) >= 0) || (core.length >= 2 && text.indexOf(core) >= 0) || (k.en && text.indexOf(lower(k.en)) >= 0)) s = 3;
    var head = zh.indexOf('：') > 0 ? zh.slice(0, zh.indexOf('：')) : '';
    if (s < 2.5 && ((head.length >= 2 && text.indexOf(head) >= 0) || (st.zh && text.indexOf(st.zh) >= 0) || (st.en && st.en.length >= 4 && new RegExp('(^|[^a-z])' + lower(st.en) + '($|[^a-z])').test(text)))) s = 2.5;
    if (s < 2.5) {
      var hits = 0;
      words(k.en).forEach(function (w) { if (new RegExp('(^|[^a-z])' + w + 's?($|[^a-z])').test(text)) hits++; });
      s = Math.max(s, 0.5 * Math.min(2, hits));
    }
    return s;
  }
  /**
   * skillsFor(query, opts) → [{ id, skill, score, why: 'place'|'near'|'related'|'text' }], best first.
   *   query: a taxonomy place id ('nature.biology'); a Compass placement ({ primary, related } with ids or {id} objects,
   *          as TK.placement(ko) or MinestCompass.classify() give); or text (the user's thought).
   *   opts:  limit (6), perStrand (2: a few strands rather than one ladder), placement (a placement to use with text),
   *          min (1: the lowest score kept), exclude (ids to leave out).
   * Ties go to the lower grade band, then the table's order.
   */
  function skillsFor(query, opts) {
    if (!T) return [];
    opts = opts || {};
    var limit = opts.limit || 6, per = opts.perStrand || 2, min = opts.min || 1, ex = opts.exclude || [];
    var prim = '', rel = [], text = '';
    if (typeof query === 'string' && isPlace(query)) prim = query;
    else if (query && typeof query === 'object') { prim = idOf(query.primary); rel = (query.related || []).map(idOf).filter(Boolean); }
    else if (typeof query === 'string') text = lower(query).trim();
    if (opts.placement) { prim = prim || idOf(opts.placement.primary); rel = rel.concat((opts.placement.related || []).map(idOf).filter(Boolean)); }
    var out = [];
    T.skills.forEach(function (k) {
      if (ex.indexOf(k.id) >= 0) return;
      var p = placeScore(k, prim), r = 0, t = textScore(k, text);
      rel.forEach(function (q) { r = Math.max(r, placeScore(k, q) / 2); });
      var s = Math.max(p, r, t), why = s === t && t > 0 ? 'text' : s === p ? (p === 3 ? 'place' : p === 2 ? 'near' : 'related') : 'related';
      // a card the text names and the placement also fits counts a little more
      if (t > 0 && Math.max(p, r) > 0) s += 0.25;
      if (s >= min) out.push({ id: k.id, skill: k, score: s, why: why });
    });
    out.sort(function (a, b) {
      return b.score - a.score || (idx.band[a.skill.g] || 0) - (idx.band[b.skill.g] || 0) || idx.order[a.id] - idx.order[b.id];
    });
    var seen = {}, res = [];
    for (var i = 0; i < out.length && res.length < limit; i++) {
      var st = out[i].skill.st;
      if ((seen[st] || 0) >= per) continue;
      seen[st] = (seen[st] || 0) + 1; res.push(out[i]);
    }
    return res;
  }

  // ---- evidence, from the learner's School City record (read-only; computed each time it is asked) ----
  function parse(v) {
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { return null; } }
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  }
  /** the 'uv:school:learner' bundle's events, checked like learner-sync.ts readBundle (anything malformed is skipped) */
  function events(b) {
    if (!b || b.v !== 1 || !Array.isArray(b.j)) return [];
    return b.j.filter(function (e) {
      return Array.isArray(e) && typeof e[0] === 'number' && isFinite(e[0]) && typeof e[1] === 'number' && !!TYPES[e[1]];
    });
  }
  function data(e) { var d = e[4]; return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; }
  /** a win's stars, as skill-system.ts starsAll: alone = no hint; first = no miss (or firstTry) */
  function winStars(d) {
    var alone = d.hinted !== true, first = d.misses === 0 || d.firstTry === true;
    return alone && first ? 3 : alone ? 2 : 1;
  }
  function rec(map, id) { var r = map && own(map, id) ? map[id] : null; return r && typeof r === 'object' ? r : null; }
  /**
   * evidenceOf(skillId, learner, city) → { id, available, stars, wins, firstTry, alone, lastWin, learned, tries,
   *   reflections: [text] }
   *   learner: the 'uv:school:learner' bundle (object or its JSON string); city: 'uv:city:skills' ({ id: {done, tries} },
   *   object or JSON string). available is false when neither was given (say "no record here", not "nothing done").
   *   stars = max over the card's wins (3 / 2 / 1 as above), at least 1 when it is learned (progress done) — starsOf.
   *   firstTry: some win had no miss; alone: some win without the hint; lastWin: time of the newest win (0: none).
   *   reflections: the texts the learner wrote after a win, oldest first.
   */
  function evidenceOf(skillId, learner, city) {
    var b = parse(learner), c = parse(city), id = String(skillId || '');
    var ev = { id: id, available: !!(b && b.v === 1) || !!c, stars: 0, wins: 0, firstTry: false, alone: false, lastWin: 0, learned: false, tries: 0, reflections: [] };
    if (!ID_RE.test(id)) return ev;
    var best = 0;
    events(b).forEach(function (e) {
      if (e[2] !== id) return;
      var d = data(e);
      if (e[1] === WIN) {
        ev.wins++;
        best = Math.max(best, winStars(d));
        if (d.misses === 0 || d.firstTry === true) ev.firstTry = true;
        if (d.hinted !== true) ev.alone = true;
        ev.lastWin = Math.max(ev.lastWin, e[0]);
      } else if (e[1] === REFLECT && typeof d.text === 'string' && d.text.trim()) {
        ev.reflections.push(d.text.trim().slice(0, 600));
      }
    });
    var p = b && b.v === 1 ? rec(b.p, id) : null, q = rec(c, id);
    ev.learned = !!(p && p.done === true) || !!(q && q.done === true);
    [p, q].forEach(function (r) { if (r && typeof r.tries === 'number' && isFinite(r.tries) && r.tries > ev.tries) ev.tries = Math.floor(r.tries); });
    ev.stars = Math.min(MAX_STARS, Math.max(best, ev.learned ? 1 : 0));
    return ev;
  }
  /** every card with a star: { id: { stars, lastWin } } (lastWin 0: learned, no win in the record) */
  function collected(learner, city) {
    var b = parse(learner), c = parse(city), out = {};
    events(b).forEach(function (e) {
      if (e[1] !== WIN || typeof e[2] !== 'string' || !ID_RE.test(e[2])) return;
      var o = out[e[2]] || (out[e[2]] = { stars: 0, lastWin: 0 });
      o.stars = Math.max(o.stars, winStars(data(e))); o.lastWin = Math.max(o.lastWin, e[0]);
    });
    [b && b.v === 1 ? b.p : null, c].forEach(function (m) {
      if (!m || typeof m !== 'object') return;
      Object.keys(m).forEach(function (id) {
        if (!ID_RE.test(id) || !m[id] || m[id].done !== true) return;
        var o = out[id] || (out[id] = { stars: 0, lastWin: 0 }); o.stars = Math.max(o.stars, 1);
      });
    });
    return out;
  }

  var api = {
    version: '1.0', WEB: WEB, MAX_STARS: MAX_STARS,
    load: load, use: use, table: table, base: base, dataUrl: dataUrl, skillUrl: skillUrl, thumbUrl: thumbUrl,
    skill: skill, strand: strand, place: place, domain: domain, pathOf: pathOf, placeOf: placeOf,
    modelsFor: modelsFor, ladderOf: ladderOf, neighbours: neighbours, skillsFor: skillsFor,
    evidenceOf: evidenceOf, collected: collected
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && !root.MinestSkillKnowledge) root.MinestSkillKnowledge = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
