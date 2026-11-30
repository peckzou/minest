/* Minest 个人知识库 · five engines that run on the device (window.MinestLKEngines; also a Node module for the tests).
   Plain algorithms over the library as it is: nothing is sent anywhere, nothing is written, and the same library always
   gives the same result. They only arrange and compare what is there — none of them understands meaning.
     outline()     提纲   the library as a tree: what is part of what (confirmed "part_of" links), what a topic links to, and a page
                          whose name holds another page's name
     coverage()    覆盖   a syllabus (a source whose lines are the points to know) against the rest of the knowledge:
                          which points other sources already speak to, which only in part, which not at all
     glossary()    术语   the terms the library defines ("X 是…", "X is…", claims marked as definitions), each with its page
     cards()       复习   recall cards made from the claims (a key word left blank); grade() and due() keep a simple
                          spaced-repetition schedule (the user's answers are kept by the page, not here)
     duplicates()  查重   claims on different pages that say nearly the same thing, and pages that go by the same name */
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var M = node ? require('./lk-model.js') : root.MinestLKModel;
  var A = node ? require('./lk-agent.js') : root.MinestLKAgent;
  var E = factory(M, A);
  if (node) module.exports = E; else root.MinestLKEngines = E;
})(typeof window !== 'undefined' ? window : this, function (M, A) {
  'use strict';
  var DAY = 86400000, STEPS = [1, 3, 7, 16, 35, 80];
  function flat(s) { return String(s || '').replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1').replace(/[#*`>]/g, '').replace(/\s+/g, ' ').trim(); }
  function confirmed(r) { return M.relationStatus(r) === 'confirmed'; }

  // ------------------------------------------------------------------ 提纲
  /* → { roots: [node], count, placed, maxDepth }   node: { id, title, kind, n (claims), depth, children: [node] }
     A page stands under the page it is "part_of" (or that names it as a part), under its syllabus section heading,
     under what it derives from, or under a shorter page name it contains; a page nothing holds is a root. */
  function outline(d) {
    var pages = (d.pages || []).slice(), byId = {}, byTitle = {}, parent = {}, kids = {};
    pages.forEach(function (p) { byId[p.id] = p; byTitle[flat(p.title).toLowerCase()] = p; });
    var put = function (child, par) { if (child === par || !byId[child] || !byId[par] || parent[child]) return; for (var x = par, n = 0; x && n < 50; x = parent[x], n++) if (x === child) return; parent[child] = par; (kids[par] = kids[par] || []).push(child); };
    (d.relations || []).filter(confirmed).forEach(function (r) { if (r.type === 'part_of' || r.type === 'topic_point') put(r.from, r.to); });
    // syllabus provenance: if a source has section headings and "- Term：…" bullets, place Term under its section heading
    (d.sources || []).forEach(function (s) {
      var pts = points(s.text); if (pts.length < 3) return;
      pts.forEach(function (pt) {
        if (!pt.head) return;
        var par = byTitle[pt.head.toLowerCase()];
        var term = pt.text.split(/[:：]/)[0].trim().toLowerCase(), child = byTitle[term];
        if (par && child) put(child.id, par.id);
        // sub-concepts mentioned inside the bullet (e.g. "- 经济：供给与需求、稀缺…") stand under the bullet's page (or section)
        var holder = child || par;
        if (holder) pages.forEach(function (p) { if (p.id !== holder.id && p.type !== 'topic' && !parent[p.id] && pt.text.indexOf(p.title) >= 0) put(p.id, holder.id); });
      });
    });
    // derived_from / supports: when a concept builds on another (e.g. 字母原则 建立在 音素意识 之上), nest under its foundation
    (d.relations || []).filter(confirmed).forEach(function (r) {
      if (r.type === 'derived_from' && byId[r.from] && byId[r.to] && byId[r.from].type !== 'topic') put(r.from, r.to);
    });
    // then links: a topic or a project holds the pages it links to that have no place yet
    pages.filter(function (p) { return p.type === 'topic' || p.type === 'project'; }).forEach(function (p) { (p.links || []).forEach(function (id) { put(id, p.id); }); });
    // then names: "阅读流利度" stands under "阅读" — a page whose name holds another page's name (the longest such name)
    pages.forEach(function (p) {
      if (parent[p.id]) return;
      var t = flat(p.title).toLowerCase(), best = null;
      pages.forEach(function (o) { var n = flat(o.title).toLowerCase(); if (o.id !== p.id && n.length >= 2 && n.length < t.length && t.indexOf(n) >= 0 && (!best || n.length > flat(best.title).length)) best = o; });
      if (best) put(p.id, best.id);
    });
    var maxDepth = 0;
    var make = function (id, depth) {
      var p = byId[id]; if (depth > maxDepth) maxDepth = depth;
      return { id: id, title: p.title, kind: p.type || 'note', n: (p.claims || []).length, depth: depth, children: depth > 6 ? [] : (kids[id] || []).map(function (k) { return make(k, depth + 1); }).sort(function (a, b) { return b.children.length - a.children.length || a.title.localeCompare(b.title); }) };
    };
    var roots = pages.filter(function (p) { return !parent[p.id]; }).map(function (p) { return make(p.id, 0); })
      .sort(function (a, b) { return b.children.length - a.children.length || b.n - a.n || a.title.localeCompare(b.title); });
    return { roots: roots, count: pages.length, placed: Object.keys(parent).length, maxDepth: maxDepth };
  }

  // ------------------------------------------------------------------ 覆盖
  /* the points of a syllabus: its lines that are list items ("- …", "1. …", "· …"), each under the heading before it */
  function points(text) {
    var out = [], head = '';
    String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach(function (line) {
      var l = line.trim(); if (!l) return;
      var h = /^(#{1,4}\s+|第?[一二三四五六七八九十\d]+[、.．章节部分]\s*|科目[一二三四五六七八九十\d]+[:：]\s*)(.+)$/.exec(l), li = /^(?:[-*·•]|\d+[.)、])\s+(.{4,})$/.exec(l);
      if (li) out.push({ head: head, text: flat(li[1]) }); else if (h) head = flat(h[2]).replace(/[:：].*$/, '');
    });
    return out;
  }
  /* d: the library; sourceId: the syllabus (default: the source with the most points)
     → { source, items: [{ head, text, level: 'full' | 'part' | 'none', score, pageId, by }], groups: [{ head, full, part, none }], full, part, none } */
  function coverage(d, sourceId) {
    var srcs = (d.sources || []).map(function (s) { return { s: s, pts: points(s.text) }; }).filter(function (x) { return x.pts.length >= 3; });
    var pick = sourceId ? srcs.filter(function (x) { return x.s.id === sourceId; })[0] : srcs.sort(function (a, b) { return b.pts.length - a.pts.length; })[0];
    if (!pick) return { source: null, items: [], groups: [], full: 0, part: 0, none: 0 };
    // what the rest of the knowledge says: claims that rest on another source, and text the user wrote
    var said = [];
    (d.pages || []).forEach(function (p) {
      (p.claims || []).forEach(function (c) {
        var ss = (c.sources || []).map(function (x) { return x.sourceId; });
        if (ss.length && ss.every(function (id) { return id === pick.s.id; })) return;
        said.push({ pageId: p.id, title: p.title, text: c.text, t: A.terms(c.text) });
      });
      if (!(p.sourceIds || []).length && flat(p.markdown).length > 12) said.push({ pageId: p.id, title: p.title, text: flat(p.markdown).slice(0, 600), t: A.terms(flat(p.markdown).slice(0, 600)) });
    });
    var items = pick.pts.map(function (pt) {
      var t = A.terms(pt.text), colon = pt.text.indexOf('：') >= 0 ? pt.text.indexOf('：') : pt.text.indexOf(':');
      var headName = colon > 0 && colon <= 16 ? pt.text.slice(0, colon).trim() : '';
      var best = null;
      said.forEach(function (x) {
        var set = {}; x.t.forEach(function (w) { set[w] = 1; });
        var hit = t.filter(function (w) { return set[w]; }).length, sc = t.length ? hit / t.length : 0;
        // if a note explicitly defines or is titled after the syllabus item's head term, boost slightly; prefer the matching page title
        if (headName && x.title === headName && sc >= 0.25) sc = Math.max(sc, 0.55);
        var rankSc = sc + (headName && x.title === headName ? 0.15 : 0);
        if (!best || rankSc > best.rankSc) best = { sc: sc, rankSc: rankSc, x: x };
      });
      var sc = best ? best.sc : 0;
      return { head: pt.head, keyTerm: headName || pt.text.slice(0, 14), text: pt.text, score: Math.round(sc * 100) / 100, level: sc >= 0.5 ? 'full' : sc >= 0.25 ? 'part' : 'none', pageId: best && sc >= 0.25 ? best.x.pageId : '', by: best && sc >= 0.25 ? best.x.title : '' };
    });
    var groups = [], gi = {};
    items.forEach(function (it) { var g = gi[it.head]; if (!g) { g = gi[it.head] = { head: it.head || '（没有标题）', full: 0, part: 0, none: 0 }; groups.push(g); } g[it.level]++; });
    var n = function (k) { return items.filter(function (it) { return it.level === k; }).length; };
    return { source: { id: pick.s.id, title: pick.s.title }, items: items, groups: groups, full: n('full'), part: n('part'), none: n('none') };
  }

  // ------------------------------------------------------------------ 术语
  var DEF = /^(.{2,24}?)(?:（[^）]{1,40}）|\([^)]{1,40}\))?\s*(?:是指|指的是|是|指|即|means|is|are|refers to)\s*(.{6,})$/i;
  /* → [{ term, def, pageId, title, also: [aliases] }], by term */
  function glossary(d) {
    var out = [], seen = {}, names = {};
    (d.pages || []).forEach(function (p) { [p.title].concat(p.aliases || []).forEach(function (n) { names[flat(n).toLowerCase()] = p; }); });
    var add = function (term, def, p) { var k = flat(term).toLowerCase(); if (!k || seen[k] || k.length < 2) return; seen[k] = 1; out.push({ term: flat(term), def: flat(def).slice(0, 200), pageId: p.id, title: p.title, also: (names[k] && names[k].aliases) || [] }); };
    (d.pages || []).forEach(function (p) {
      var lines = (p.claims || []).map(function (c) { return { text: c.text, def: c.kind === 'definition' }; }).concat(flat(p.markdown).split(/(?<=[。！？!?])/).slice(0, 2).map(function (s) { return { text: s }; }));
      lines.forEach(function (l) {
        var m = DEF.exec(flat(l.text)); if (!m) return;
        var term = m[1].replace(/^[“"「]|[”"」]$/g, '').trim();
        // a term is something the library has a page for, or what a claim marked as a definition defines
        if (names[term.toLowerCase()] || l.def) add(term, flat(l.text), names[term.toLowerCase()] || p);
      });
    });
    return out.sort(function (a, b) { return a.term.localeCompare(b.term, 'zh'); });
  }

  // ------------------------------------------------------------------ 复习
  /* → [{ id, pageId, title, front, answer, full }] — a claim with one key word left blank: a page's own name where the
     claim says it, else another page's name, else a number. A claim with none of these makes no card. */
  function cards(d) {
    var names = [];
    (d.pages || []).forEach(function (p) { [p.title].concat(p.aliases || []).forEach(function (n) { n = flat(n); if (n.length >= 2) names.push(n); }); });
    names.sort(function (a, b) { return b.length - a.length; });
    var out = [];
    (d.pages || []).forEach(function (p) {
      (p.claims || []).forEach(function (c) {
        var text = flat(c.text); if (text.length < 8 || text.length > 220) return;
        var own = [p.title].concat(p.aliases || []).map(flat).filter(function (n) { return n.length >= 2 && text.indexOf(n) >= 0; })[0];
        var other = names.filter(function (n) { return n !== own && text.indexOf(n) >= 0; })[0], num = /\d+(?:\.\d+)?\s*(?:%|％|个|道|分钟|小时|年|题)?/.exec(text);
        // the page's name is the question when the claim starts with it; then what is asked for is the other thing it names
        var ans = own && text.indexOf(own) > 0 ? own : other || (num && num[0].trim()) || (own && text.length > own.length + 6 ? own : '');
        if (!ans) return;
        out.push({ id: 'cd_' + M.hash(c.id || p.id + text), pageId: p.id, title: p.title, front: text.replace(ans, '____'), answer: ans, full: text });
      });
    });
    return out;
  }
  /* state: { n (times remembered in a row), due, last }; ok: remembered or not → the next state.
     Remembered: 1, 3, 7, 16, 35, 80 days. Forgotten: again in ten minutes, and the count starts over. */
  function grade(state, ok, now) { var n = ok ? Math.min(STEPS.length, ((state && state.n) || 0) + 1) : 0; return { n: n, last: now, due: now + (ok ? STEPS[n - 1] * DAY : 600000) }; }
  // the cards to look at now: never seen first (at most `fresh`), then the ones whose time has come, the longest overdue first
  function due(all, states, now, fresh) {
    states = states || {};
    var old = all.filter(function (c) { return states[c.id] && states[c.id].due <= now; }).sort(function (a, b) { return states[a.id].due - states[b.id].due; });
    var neu = all.filter(function (c) { return !states[c.id]; }).slice(0, fresh == null ? 10 : fresh);
    return old.concat(neu);
  }

  // ------------------------------------------------------------------ 查重
  /* → [{ kind: 'claim' | 'page', score, a: { pageId, title, text, claimId }, b: { … } }], the most alike first */
  function duplicates(d, min) {
    min = min || 0.6;
    var cs = [], out = [];
    (d.pages || []).forEach(function (p) { (p.claims || []).forEach(function (c) { var t = A.terms(c.text); if (t.length >= 4) cs.push({ pageId: p.id, title: p.title, text: flat(c.text), t: t, id: c.id }); }); });
    var idx = {};
    cs.forEach(function (c, i) { c.t.forEach(function (w) { (idx[w] = idx[w] || []).push(i); }); });
    var share = {};
    Object.keys(idx).forEach(function (w) { var l = idx[w]; if (l.length > 40) return; for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++) { var k = l[i] + '|' + l[j]; share[k] = (share[k] || 0) + 1; } });
    Object.keys(share).forEach(function (k) {
      var ij = k.split('|'), a = cs[+ij[0]], b = cs[+ij[1]]; if (a.id === b.id && a.pageId === b.pageId) return;
      // skip pairs that actually have opposite numbers (those belong in 矛盾, not 查重)
      var na = /(\d+(?:\.\d+)?)\s*(题|分钟|小时|天|周|年|个|%|％)/.exec(a.text), nb = /(\d+(?:\.\d+)?)\s*(题|分钟|小时|天|周|年|个|%|％)/.exec(b.text);
      if (na && nb && na[2] === nb[2] && na[1] !== nb[1]) return;
      var sc = share[k] / (a.t.length + b.t.length - share[k]);
      if (sc >= min) out.push({ kind: 'claim', score: Math.round(sc * 100) / 100, a: { pageId: a.pageId, title: a.title, text: a.text, claimId: a.id }, b: { pageId: b.pageId, title: b.title, text: b.text, claimId: b.id }, same: a.pageId === b.pageId });
    });
    var names = {};
    (d.pages || []).forEach(function (p) { [p.title].concat(p.aliases || []).forEach(function (n) { var k = M.slug(n); if (!k) return; if (names[k] && names[k].id !== p.id) out.push({ kind: 'page', score: 1, a: { pageId: names[k].id, title: names[k].title, text: '同名：' + flat(n) }, b: { pageId: p.id, title: p.title, text: '同名：' + flat(n) } }); else names[k] = p; }); });
    return out.sort(function (x, y) { return y.score - x.score; }).slice(0, 40);
  }
  /* Safely merges a duplicate claim pair: moves supporting sources from b's claim onto a's claim (so no provenance is lost)
     and removes the redundant duplicate claim from b (unless b is locked/Confirmed). Written as the user, with a version. */
  function mergeDuplicate(store, dup) {
    if (!dup || dup.kind !== 'claim' || !dup.a || !dup.b) return Promise.resolve({ ok: false, error: '只能合并重复的说法' });
    return Promise.all([store.get('page', dup.a.pageId), store.get('page', dup.b.pageId)]).then(function (r) {
      var pa = r[0], pb = r[1]; if (!pa || !pb) return { ok: false, error: '找不到对应的知识页' };
      var ca = (pa.claims || []).filter(function (c) { return c.id === dup.a.claimId; })[0];
      var cb = (pb.claims || []).filter(function (c) { return c.id === dup.b.claimId; })[0];
      if (!ca || !cb) return { ok: false, error: '这条重复说法已经处理过了' };
      var nextA = M.clone(pa), target = nextA.claims.filter(function (c) { return c.id === ca.id; })[0];
      target.sources = target.sources || [];
      (cb.sources || []).forEach(function (s) {
        if (!target.sources.some(function (x) { return x.sourceId === s.sourceId && x.quote === s.quote; })) target.sources.push(s);
      });
      if (pa.id === pb.id) {
        nextA.claims = nextA.claims.filter(function (c) { return c.id !== cb.id; });
        return store.put('page', nextA, { baseRev: pa.rev, reason: '查重合并：合并同页重复说法' });
      }
      return store.put('page', nextA, { baseRev: pa.rev, reason: '查重合并：汇入“' + pb.title + '”的出处' }).then(function (w1) {
        if (!w1.ok) return w1;
        var nextB = M.clone(pb);
        nextB.claims = (nextB.claims || []).filter(function (c) { return c.id !== cb.id; });
        if ((nextB.markdown || '').indexOf('[[' + pa.title + ']]') < 0) nextB.markdown = (String(nextB.markdown || '').trim() + '\n\n参见 [[' + pa.title + ']]。').trim();
        return store.put('page', nextB, { baseRev: pb.rev, reason: '查重合并：归并重复说法至“' + pa.title + '”' });
      });
    });
  }

  // ------------------------------------------------------------------ 归类
  /* pages that are tied together (confirmed links, [[links]]) or strongly share domain terms with a hub form a group,
     named after the topic / hub with the most ties. Also returns bridgeSuggestions so isolated pages can be linked in.
     → { groups: [{ name, hubId, ids, pages: [{ id, title, kind, deg }], ties }], alone: [page], bridges: [{ from, to }] } */
  function clusters(d) {
    var pages = d.pages || [], byId = {}, par = {}, deg = {}, rawDeg = {}, bridges = [];
    pages.forEach(function (p) { byId[p.id] = p; par[p.id] = p.id; });
    var edges = [];
    (d.relations || []).filter(confirmed).forEach(function (r) { if (byId[r.from] && byId[r.to] && r.from !== r.to) { edges.push([r.from, r.to, r.type === 'part_of' ? 2 : 1]); rawDeg[r.from] = (rawDeg[r.from] || 0) + 1; rawDeg[r.to] = (rawDeg[r.to] || 0) + 1; } });
    pages.forEach(function (p) { (p.links || []).forEach(function (id) { if (byId[id] && id !== p.id) { edges.push([p.id, id, 1]); rawDeg[p.id] = (rawDeg[p.id] || 0) + 1; rawDeg[id] = (rawDeg[id] || 0) + 1; } }); });
    // an umbrella root tied to >=3 topics (and >25% of a medium+ library) stays its own overview hub instead of collapsing all sub-topics into one giant blob
    var umbrella = {};
    if (pages.length >= 8) pages.forEach(function (p) {
      var topicNb = edges.filter(function (e) { var o = e[0] === p.id ? e[1] : e[1] === p.id ? e[0] : ''; return o && byId[o].type === 'topic'; }).length;
      if (topicNb >= 3 && (rawDeg[p.id] || 0) >= 4) umbrella[p.id] = 1;
    });
    var find = function (x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    var tie = function (a, b, w) { if (!byId[a] || !byId[b] || a === b) return; deg[a] = (deg[a] || 0) + (w || 1); deg[b] = (deg[b] || 0) + (w || 1); if (!umbrella[a] && !umbrella[b]) par[find(a)] = find(b); };
    edges.forEach(function (e) { tie(e[0], e[1], e[2]); });
    var byTitle = {}; pages.forEach(function (p) { byTitle[flat(p.title).toLowerCase()] = p; });
    (d.sources || []).forEach(function (s) {
      var pts = points(s.text); if (pts.length < 3) return;
      pts.forEach(function (pt) {
        var hub = pt.head && byTitle[pt.head.toLowerCase()]; if (!hub || umbrella[hub.id]) return;
        pages.forEach(function (p) {
          if (p.id === hub.id || umbrella[p.id] || par[find(p.id)] !== p.id) return;
          if (pt.text.indexOf(p.title) >= 0) { tie(p.id, hub.id, 1); bridges.push({ from: p.id, to: hub.id, quote: pt.text.slice(0, 180) }); }
        });
      });
    });
    var g = {}; pages.forEach(function (p) { if (!umbrella[p.id]) (g[find(p.id)] = g[find(p.id)] || []).push(p); });
    var groups = [], alone = [];
    Object.keys(g).forEach(function (k) {
      var ps = g[k].sort(function (a, b) { return ((b.type === 'topic' ? 3 : 0) + (deg[b.id] || 0)) - ((a.type === 'topic' ? 3 : 0) + (deg[a.id] || 0)) || a.title.localeCompare(b.title); });
      if (ps.length < 2) return alone.push({ id: ps[0].id, title: ps[0].title, kind: ps[0].type || 'note' });
      groups.push({ name: ps[0].title, hubId: ps[0].id, ids: ps.map(function (p) { return p.id; }), pages: ps.map(function (p) { return { id: p.id, title: p.title, kind: p.type || 'note', deg: deg[p.id] || 0 }; }), ties: Math.max(1, Math.round(ps.reduce(function (n, p) { return n + (deg[p.id] || 0); }, 0) / 2)) });
    });
    groups.sort(function (a, b) { return b.pages.length - a.pages.length || a.name.localeCompare(b.name); });
    return { groups: groups, alone: alone, bridges: bridges, umbrellas: Object.keys(umbrella).map(function (id) { return byId[id]; }) };
  }
  // ------------------------------------------------------------------ 矛盾
  var NEG = /不|没|無|无|非|未|\b(?:not|no|never|cannot|without)\b|n't\b/i;
  /* claims that may disagree: marked so already (conflictsWith, a confirmed "contradicts" link), negation polarity clashes,
     or numeric discrepancies on the same subject and unit. Every pair is for the user to judge.
     → [{ kind: 'marked' | 'link' | 'number' | 'maybe', score, why, a: { pageId, title, text, claimId }, b: { … } }] */
  function conflicts(d) {
    var out = [], seen = {}, cs = [], byId = {};
    var numOf = function (s) { var m = /(\d+(?:\.\d+)?)\s*(题|分钟|小时|天|周|年|%|％)/.exec(s); return m ? [m[1], m[2]] : null; };
    (d.pages || []).forEach(function (p) { byId[p.id] = p; (p.claims || []).forEach(function (c) { var tx = flat(c.text); cs.push({ pageId: p.id, title: p.title, text: tx, id: c.id, t: A.terms(tx), neg: NEG.test(tx), num: numOf(tx), cw: c.conflictsWith || [] }); }); });
    var side = function (c) { return { pageId: c.pageId, title: c.title, text: c.text, claimId: c.id }; };
    cs.forEach(function (c) { c.cw.forEach(function (o) { var k = [c.id, o].sort().join('|'), x = cs.filter(function (y) { return y.id === o; })[0]; if (x && !seen[k]) { seen[k] = 1; out.push({ kind: 'marked', score: 1, why: '已标为互相矛盾', a: side(c), b: side(x) }); } }); });
    (d.relations || []).forEach(function (r) { if (r.type === 'contradicts' && confirmed(r) && byId[r.from] && byId[r.to]) out.push({ kind: 'link', score: 1, why: r.explanation || '你确认的矛盾关联', a: { pageId: r.from, title: byId[r.from].title, text: r.explanation || '' }, b: { pageId: r.to, title: byId[r.to].title, text: '' } }); });
    for (var i = 0; i < cs.length && i < 600; i++) for (var j = i + 1; j < cs.length && j < 600; j++) {
      var a = cs[i], b = cs[j], pk = [a.id, b.id].sort().join('|');
      if (seen[pk] || a.t.length < 3 || b.t.length < 3) continue;
      var set = {}, hit = 0; a.t.forEach(function (w) { set[w] = 1; }); b.t.forEach(function (w) { if (set[w]) hit++; });
      var sc = hit / Math.min(a.t.length, b.t.length);
      if (a.pageId === b.pageId && a.num && b.num && a.num[1] === b.num[1] && a.num[0] !== b.num[0] && sc >= 0.42) {
        seen[pk] = 1; out.push({ kind: 'number', score: Math.round(Math.max(0.82, sc) * 100) / 100, why: '数值不一致：' + a.num[0] + a.num[1] + ' vs ' + b.num[0] + b.num[1], a: side(a), b: side(b) });
      } else if (a.neg !== b.neg && a.t.length >= 4 && b.t.length >= 4 && sc >= 0.6) {
        seen[pk] = 1; out.push({ kind: 'maybe', score: Math.round(sc * 100) / 100, why: '一句肯定、一句否定', a: side(a), b: side(b) });
      }
    }
    return out.sort(function (x, y) { return y.score - x.score; }).slice(0, 30);
  }
  // ------------------------------------------------------------------ 时间演变统计
  function temporal(d, hist) {
    hist = hist || {};
    var events = [], multiSource = [], multiRev = [];
    ['page', 'decision', 'relation', 'insight'].forEach(function (k) {
      Object.keys(hist[k] || {}).forEach(function (id) { (hist[k][id] || []).forEach(function (e) { events.push({ kind: k, id: id, rev: e.rev, at: e.at, state: e.state }); }); });
    });
    (d.pages || []).forEach(function (p) {
      if ((p.sourceIds || []).length >= 2) multiSource.push({ id: p.id, title: p.title, sources: p.sourceIds.length, rev: p.rev });
      if ((p.rev || 1) >= 2) multiRev.push({ id: p.id, title: p.title, rev: p.rev });
    });
    events.sort(function (a, b) { return a.at - b.at; });
    return { totalEvents: events.length, multiSource: multiSource, multiRev: multiRev, events: events };
  }

  function escRe(s) { return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function canAutoWrite(p) { return p && p.lockedBy !== 'user' && p.state !== 'Confirmed'; }
  function isAutoBody(p) {
    if (!p) return false;
    if (p.autoCompiled) return true;
    var md = String(p.markdown || '').trim();
    if (!md) return true;
    if (/^agent:/.test(p.updatedBy || '')) return true;
    // a single short summary line generated at ingest
    return md.indexOf('\n') < 0 && md.length <= 420 && (p.claims || []).length > 0;
  }

  // ------------------------------------------------------------------ 5.0 引擎 1 · 双向正文织链 (weavePages)
  /* Compiles structured Markdown from accepted claims on auto-managed pages and weaves [[wiki links]] to other pages. */
  function weavePages(store) {
    var CJK_RE = /[\u3400-\u9fff]/;
    return store.list('page').then(function (pages) {
      var names = pages.map(function (p) { return { id: p.id, title: String(p.title || '').trim() }; })
        .filter(function (x) { return x.title.length >= 2; })
        .sort(function (a, b) { return b.title.length - a.title.length; });
      var woven = 0, addedLinks = 0;
      return pages.reduce(function (chain, p) {
        return chain.then(function () {
          if (!canAutoWrite(p) || !isAutoBody(p) || !(p.claims || []).length) return;
          var linked = {};
          var linkLine = function (line) {
            var holds = [];
            var clean = String(line || '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, function (_, target, alias) { return alias || target; });
            names.forEach(function (nm) {
              if (nm.id === p.id || linked[nm.title]) return;
              var re = CJK_RE.test(nm.title) ? new RegExp(escRe(nm.title)) : new RegExp('\\b' + escRe(nm.title).replace(/\s+/g, '\\s+') + '(?:s|es)?\\b', 'i');
              clean = clean.replace(re, function (m) {
                linked[nm.title] = 1;
                holds.push(m === nm.title ? '[[' + nm.title + ']]' : '[[' + nm.title + '|' + m + ']]');
                return '\u0000' + (holds.length - 1) + '\u0000';
              });
            });
            return clean.replace(/\u0000(\d+)\u0000/g, function (_, i) { return holds[+i]; });
          };
          var cs = p.claims || [];
          var defs = cs.filter(function (c) { return c.kind === 'definition' && !(c.conflictsWith || []).length; });
          var facts = cs.filter(function (c) { return c.kind !== 'definition' && c.kind !== 'opinion' && !(c.conflictsWith || []).length; });
          var ops = cs.filter(function (c) { return c.kind === 'opinion' && !(c.conflictsWith || []).length; });
          var disp = cs.filter(function (c) { return (c.conflictsWith || []).length > 0; });
          var lead = defs[0] || facts[0] || ops[0] || cs[0];
          var lines = [linkLine(lead.text)];
          var restDefs = defs.filter(function (c) { return c !== lead; });
          var restFacts = facts.filter(function (c) { return c !== lead; });
          var restOps = ops.filter(function (c) { return c !== lead; });
          if (restDefs.length) { lines.push('', '## 定义'); restDefs.forEach(function (c) { lines.push('- ' + linkLine(c.text)); }); }
          if (restFacts.length) { lines.push('', '## 核心要点'); restFacts.forEach(function (c) { lines.push('- ' + linkLine(c.text)); }); }
          if (restOps.length) { lines.push('', '## 观点与方法'); restOps.forEach(function (c) { lines.push('- ' + linkLine(c.text)); }); }
          if (disp.length) { lines.push('', '## 待核对冲突'); disp.forEach(function (c) { lines.push('- ⚠️ ' + linkLine(c.text)); }); }
          // preserve existing compiled sub-directory block if present
          var dirMatch = /\n## 下属目录[\s\S]*$/.exec(String(p.markdown || ''));
          var nextMd = lines.join('\n').trim() + (dirMatch ? '\n' + dirMatch[0].trim() : '');
          var prevLinks = (p.links || []).length;
          var nextDoc = M.clone(p);
          nextDoc.markdown = nextMd;
          nextDoc.autoCompiled = true;
          var newLinksCount = M.parseLinks(nextMd).length;
          if (nextDoc.markdown === p.markdown) return;
          return store.put('page', nextDoc, { actor: { type: 'agent', id: 'weave' }, baseRev: p.rev, reason: '自动织链与正文排版', source: 'organize:weave' }).then(function (w) {
            if (w && w.ok && !w.noop) { woven++; addedLinks += Math.max(0, newLinksCount - prevLinks); }
          });
        });
      }, Promise.resolve()).then(function () { return { wovenPages: woven, addedLinks: addedLinks }; });
    });
  }

  // ------------------------------------------------------------------ 5.0 引擎 2 · 主题归类自动打标 (applyClusterTags)
  function applyClusterTags(store) {
    return Promise.all([store.list('page'), store.list('relation'), store.list('source')]).then(function (r) {
      var pages = r[0], byId = {}; pages.forEach(function (p) { byId[p.id] = p; });
      var cl = clusters({ pages: pages, relations: r[1], sources: r[2] });
      var wantTag = {};
      cl.groups.forEach(function (g) { g.ids.forEach(function (id) { wantTag[id] = '主题:' + g.name; }); });
      (cl.umbrellas || []).forEach(function (u) { wantTag[u.id] = '总纲'; });
      var tagged = 0;
      return Object.keys(wantTag).reduce(function (chain, id) {
        return chain.then(function () {
          var p = byId[id]; if (!canAutoWrite(p)) return;
          var kept = (p.tags || []).filter(function (t) { return !/^主题:/.test(t) && t !== '总纲'; });
          kept.push(wantTag[id]);
          if (JSON.stringify(kept) === JSON.stringify(p.tags || [])) return;
          var next = M.clone(p); next.tags = kept;
          return store.put('page', next, { actor: { type: 'agent', id: 'cluster' }, baseRev: p.rev, reason: '自动归类打标：' + wantTag[id], source: 'organize:cluster' }).then(function (w) {
            if (w && w.ok && !w.noop) tagged++;
          });
        });
      }, Promise.resolve()).then(function () { return { groups: cl.groups.length, alone: cl.alone.length, tagged: tagged }; });
    });
  }

  // ------------------------------------------------------------------ 5.0 引擎 3 · 提纲挂载与目录编译 (compileOutlines)
  function compileOutlines(store, autoConfirmStructural) {
    return Promise.all([store.list('page'), store.list('relation'), store.list('source')]).then(function (r) {
      var pages = r[0], rels = r[1], srcs = r[2], byId = {};
      pages.forEach(function (p) { byId[p.id] = p; });
      var ol = outline({ pages: pages, relations: rels, sources: srcs });
      var pairs = [], hubs = [];
      var walk = function (node) {
        if (node.children && node.children.length) {
          hubs.push(node);
          node.children.forEach(function (ch) { pairs.push([ch.id, node.id]); walk(ch); });
        }
      };
      ol.roots.forEach(walk);
      var linked = 0, compiledHubs = 0;
      return pairs.slice(0, 40).reduce(function (chain, pr) {
        return chain.then(function () {
          var id = M.relationId(pr[0], 'part_of', pr[1]);
          return store.get('relation', id).then(function (cur) {
            if (cur) return;
            var fp = byId[pr[0]], tp = byId[pr[1]]; if (!fp || !tp) return;
            return store.put('relation', { id: id, from: pr[0], to: pr[1], type: 'part_of', origin: 'ai_inferred', status: 'suggested', engine: 'local', confidence: 0.76,
              explanation: '提纲结构中“' + fp.title + '”归属在“' + tp.title + '”之下。', evidence: [], seen: { from: fp.rev, to: tp.rev } },
              { actor: { type: 'agent', id: 'outline' }, baseRev: 0, reason: '提纲层级挂载', source: 'organize:outline' }).then(function (w) {
                if (w && w.ok && autoConfirmStructural) {
                  return store.put('relation', Object.assign({}, w.doc, { status: 'confirmed', decidedAt: Date.now() }), { baseRev: w.doc.rev, reason: '自动确认提纲层级' }).then(function () { linked++; });
                }
              });
          });
        });
      }, Promise.resolve()).then(function () {
        return hubs.reduce(function (chain, hb) {
          return chain.then(function () {
            return store.get('page', hb.id).then(function (p) {
              if (!canAutoWrite(p) || !isAutoBody(p) || hb.children.length < 2) return;
              var baseMd = String(p.markdown || '').replace(/\n*## 下属目录[\s\S]*$/, '').trim();
              var dirLines = ['', '## 下属目录', ''].concat(hb.children.map(function (ch) { return '- [[' + ch.title + ']]' + (ch.children.length ? '（含 ' + ch.children.length + ' 项）' : ''); }));
              var nextMd = (baseMd + '\n' + dirLines.join('\n')).trim();
              if (nextMd === String(p.markdown || '').trim()) return;
              var next = M.clone(p); next.markdown = nextMd; next.autoCompiled = true;
              return store.put('page', next, { actor: { type: 'agent', id: 'outline' }, baseRev: p.rev, reason: '编译章节下属目录', source: 'organize:outline' }).then(function (w) {
                if (w && w.ok && !w.noop) compiledHubs++;
              });
            });
          });
        }, Promise.resolve());
      }).then(function () { return { placed: ol.placed, count: ol.count, maxDepth: ol.maxDepth, compiledHubs: compiledHubs, linked: linked }; });
    });
  }

  // ------------------------------------------------------------------ 5.0 引擎 4 · 时间演进与多源印证标记 (enrichTemporal)
  function enrichTemporal(store) {
    return Promise.all([store.list('page'), store.list('source'), store.history ? store.history() : Promise.resolve({})]).then(function (r) {
      var pages = r[0], srcs = r[1], hist = r[2] || {};
      var tm = temporal({ pages: pages }, hist);
      var newer = {}; srcs.forEach(function (s) { if (s.supersedes) newer[s.supersedes] = s.id; });
      var corroborated = 0, staleMarked = 0;
      return pages.reduce(function (chain, p) {
        return chain.then(function () {
          if (!canAutoWrite(p)) return;
          var sids = p.sourceIds || [], tags = (p.tags || []).filter(function (t) { return t !== '多源印证' && t !== '来源有新版'; });
          if (sids.length >= 2) { tags.push('多源印证'); corroborated++; }
          var hasStale = sids.some(function (id) { return newer[id] && sids.indexOf(newer[id]) < 0; });
          if (hasStale) { tags.push('来源有新版'); staleMarked++; }
          if (JSON.stringify(tags) === JSON.stringify(p.tags || [])) return;
          var next = M.clone(p); next.tags = tags;
          return store.put('page', next, { actor: { type: 'agent', id: 'time' }, baseRev: p.rev, reason: '时间演进与多源印证标记', source: 'organize:time' });
        });
      }, Promise.resolve()).then(function () { return { totalEvents: tm.totalEvents, multiSource: tm.multiSource.length, corroborated: corroborated, staleMarked: staleMarked }; });
    });
  }

  // ------------------------------------------------------------------ 5.0 引擎 5 · 洞察转正归档为专题页 (promoteInsight)
  function promoteInsight(store, insightId) {
    return Promise.all([store.get('insight', insightId), store.list('page')]).then(function (r) {
      var ins = r[0], pages = r[1];
      if (!ins) return { ok: false, error: '找不到这张洞察卡' };
      var byId = {}; pages.forEach(function (p) { byId[p.id] = p; });
      var title = '专题综述：' + String(ins.title || '').slice(0, 60), pid = M.pageId(title);
      var sups = (ins.supportingNodeIds || []).map(function (id) { return byId[id] ? '[[' + byId[id].title + ']]' : ''; }).filter(Boolean);
      var md = [
        ins.insight || '',
        '',
        '## 核心脉络要点',
        ''
      ].concat((ins.points || []).map(function (pt) {
        var refs = (pt.nodeIds || []).map(function (id) { return byId[id] ? '[[' + byId[id].title + ']]' : ''; }).filter(Boolean);
        return '- ' + pt.text + (refs.length ? '（关联：' + refs.join('、') + '）' : '');
      })).concat(sups.length ? ['', '## 依据页面', '', sups.join(' · ')] : []).join('\n').trim();
      return store.get('page', pid).then(function (cur) {
        var doc = Object.assign({}, cur || {}, { id: pid, title: title, type: 'topic', tags: ['专题综述'], markdown: md });
        return store.put('page', doc, { baseRev: cur ? cur.rev : 0, reason: '由洞察卡转存专题综述' });
      }).then(function (w) {
        if (!w || !w.ok) return w;
        if (ins.status !== 'Confirmed') {
          var nextIns = M.clone(ins); nextIns.status = 'Confirmed';
          return store.put('insight', nextIns, { baseRev: ins.rev, reason: '确认并转存为专题综述页' }).then(function () { return { ok: true, pageId: pid, title: title }; });
        }
        return { ok: true, pageId: pid, title: title };
      });
    });
  }

  // ------------------------------------------------------------------ 5.0 引擎 6 · 薄弱考点脚手架生成 (scaffoldGaps)
  function scaffoldGaps(store, maxCount) {
    maxCount = Math.max(1, Math.min(12, maxCount || 5));
    return Promise.all([store.list('page'), store.list('source')]).then(function (r) {
      var pages = r[0], srcs = r[1], byTitle = {};
      pages.forEach(function (p) { byTitle[flat(p.title).toLowerCase()] = p; });
      var cov = coverage({ pages: pages, sources: srcs });
      if (!cov.source) return { ok: false, created: 0, titles: [], error: '尚未导入大纲类来源' };
      // prioritise gaps in sections where the learner already has some progress, then the rest
      var groupProg = {}; cov.groups.forEach(function (g) { groupProg[g.head] = g.full * 2 + g.part; });
      var gaps = cov.items.filter(function (it) { return it.level === 'none'; })
        .sort(function (a, b) { return (groupProg[b.head] || 0) - (groupProg[a.head] || 0); });
      var created = [];
      return gaps.slice(0, maxCount).reduce(function (chain, g) {
        return chain.then(function () {
          var title = String(g.keyTerm || '').trim().slice(0, 40);
          if (!title) return;
          var pid = M.pageId(title);
          return store.get('page', pid).then(function (cur) {
            var hub = g.head && byTitle[g.head.toLowerCase()];
            var md = '## 大纲考点要求\n\n- ' + g.text + (hub ? '\n\n所属科目：[[' + hub.title + ']]' : '') + '\n\n## 我的学习笔记\n\n- （待补充核心定义、例题与易错点）';
            if (cur) {
              if (!canAutoWrite(cur) || (cur.claims || []).length > 1) return;
              var next = M.clone(cur);
              if ((next.tags || []).indexOf('待补齐考点') < 0) next.tags = (next.tags || []).concat(['待补齐考点']);
              if (!String(next.markdown || '').trim()) next.markdown = md;
              return store.put('page', next, { baseRev: cur.rev, reason: '补充考点脚手架' }).then(function (w) { if (w && w.ok) created.push(title); });
            }
            var doc = { id: pid, title: title, type: 'concept', tags: ['待补齐考点'].concat(g.head ? ['主题:' + g.head] : []), sourceIds: [cov.source.id],
              markdown: md, claims: [{ id: 'cl_' + M.hash(pid + '|' + g.text), text: g.text, kind: 'definition', origin: 'verified', confidence: 0.75, sources: [{ sourceId: cov.source.id, quote: g.text.slice(0, 180) }] }] };
            return store.put('page', doc, { baseRev: 0, reason: '一键生成薄弱考点脚手架' }).then(function (w) {
              if (!w || !w.ok) return;
              created.push(title);
              if (!hub) return;
              var rid = M.relationId(pid, 'part_of', hub.id);
              return store.put('relation', { id: rid, from: pid, to: hub.id, type: 'part_of', origin: 'user', status: 'confirmed', decidedAt: Date.now(), explanation: '大纲考点归属科目' }, { baseRev: 0, reason: '挂载考点脚手架至所属科目' });
            });
          });
        });
      }, Promise.resolve()).then(function () { return { ok: true, created: created.length, titles: created }; });
    });
  }

  // ------------------------------------------------------------------ 5.0 引擎 7 · 矛盾持久化标记与一键裁决 (markConflicts / resolveConflict)
  function markConflicts(store) {
    return Promise.all([store.list('page'), store.list('relation')]).then(function (r) {
      var pages = r[0], byId = {}; pages.forEach(function (p) { byId[p.id] = p; });
      var cfs = conflicts({ pages: pages, relations: r[1] }), marked = 0;
      return cfs.reduce(function (chain, cf) {
        return chain.then(function () {
          if (!cf.a.claimId || !cf.b.claimId) return;
          return store.get('page', cf.a.pageId).then(function (pa) {
            if (!canAutoWrite(pa)) return;
            var ca = (pa.claims || []).filter(function (c) { return c.id === cf.a.claimId; })[0];
            if (!ca || (ca.conflictsWith || []).indexOf(cf.b.claimId) >= 0) return;
            var nextA = M.clone(pa);
            var ta = nextA.claims.filter(function (c) { return c.id === cf.a.claimId; })[0];
            ta.conflictsWith = (ta.conflictsWith || []).concat([cf.b.claimId]);
            return store.put('page', nextA, { actor: { type: 'agent', id: 'conflict' }, baseRev: pa.rev, reason: '标记矛盾说法：' + cf.why, source: 'organize:conflict' }).then(function (w) {
              if (w && w.ok && !w.noop) marked++;
            });
          }).then(function () {
            if (cf.b.pageId === cf.a.pageId) {
              return store.get('page', cf.b.pageId).then(function (pb) {
                if (!canAutoWrite(pb)) return;
                var cb = (pb.claims || []).filter(function (c) { return c.id === cf.b.claimId; })[0];
                if (!cb || (cb.conflictsWith || []).indexOf(cf.a.claimId) >= 0) return;
                var nextB = M.clone(pb);
                var tb = nextB.claims.filter(function (c) { return c.id === cf.b.claimId; })[0];
                tb.conflictsWith = (tb.conflictsWith || []).concat([cf.a.claimId]);
                return store.put('page', nextB, { actor: { type: 'agent', id: 'conflict' }, baseRev: pb.rev, reason: '标记矛盾说法：' + cf.why, source: 'organize:conflict' });
              });
            }
          });
        });
      }, Promise.resolve()).then(function () { return { total: cfs.length, newlyMarked: marked }; });
    });
  }
  /* action: 'keep-a' | 'keep-b' | 'coexist' */
  function resolveConflict(store, cf, action) {
    if (!cf || !cf.a || !cf.b) return Promise.resolve({ ok: false, error: '无效的冲突项' });
    if (cf.kind === 'link') {
      var relsP = store.list('relation');
      return relsP.then(function (rels) {
        var hit = rels.filter(function (r) { return r.type === 'contradicts' && ((r.from === cf.a.pageId && r.to === cf.b.pageId) || (r.from === cf.b.pageId && r.to === cf.a.pageId)); })[0];
        if (!hit) return { ok: false, error: '未找到该矛盾关联' };
        var nextR = M.clone(hit); nextR.status = action === 'coexist' ? 'confirmed' : 'rejected'; nextR.type = action === 'coexist' ? 'related' : hit.type;
        return store.put('relation', nextR, { baseRev: hit.rev, reason: '裁决矛盾关联' });
      });
    }
    var keep = action === 'keep-b' ? cf.b : cf.a, drop = action === 'keep-b' ? cf.a : cf.b;
    if (cf.a.pageId === cf.b.pageId) {
      return store.get('page', cf.a.pageId).then(function (p) {
        if (!p) return { ok: false, error: '找不到页面' };
        var next = M.clone(p);
        if (action === 'coexist') {
          next.claims = (next.claims || []).map(function (c) {
            if (c.id === cf.a.claimId || c.id === cf.b.claimId) {
              c.conflictsWith = (c.conflictsWith || []).filter(function (id) { return id !== cf.a.claimId && id !== cf.b.claimId; });
              if (c.text.indexOf('（不同版本/语境并存）') < 0) c.text = c.text.replace(/[。.]?$/, '（不同版本/语境并存）。');
            }
            return c;
          });
        } else {
          next.claims = (next.claims || []).filter(function (c) { return c.id !== drop.claimId; }).map(function (c) {
            if (c.id === keep.claimId) c.conflictsWith = (c.conflictsWith || []).filter(function (id) { return id !== drop.claimId; });
            return c;
          });
        }
        return store.put('page', next, { baseRev: p.rev, reason: action === 'coexist' ? '矛盾裁决：标为不同语境并存' : '矛盾裁决：保留准确说法，剔除冲突项' });
      });
    }
    return Promise.all([store.get('page', keep.pageId), store.get('page', drop.pageId)]).then(function (r) {
      var pk = r[0], pd = r[1]; if (!pk || !pd) return { ok: false, error: '找不到对应页面' };
      var nk = M.clone(pk), nd = M.clone(pd);
      nk.claims = (nk.claims || []).map(function (c) {
        if (c.id === keep.claimId) {
          c.conflictsWith = (c.conflictsWith || []).filter(function (id) { return id !== drop.claimId; });
          if (action === 'coexist' && c.text.indexOf('（并存）') < 0) c.text = c.text.replace(/[。.]?$/, '（特定语境并存）。');
        }
        return c;
      });
      if (action === 'coexist') {
        nd.claims = (nd.claims || []).map(function (c) {
          if (c.id === drop.claimId) c.conflictsWith = (c.conflictsWith || []).filter(function (id) { return id !== keep.claimId; });
          return c;
        });
      } else {
        nd.claims = (nd.claims || []).filter(function (c) { return c.id !== drop.claimId; });
      }
      return store.put('page', nk, { baseRev: pk.rev, reason: '矛盾裁决：确认采用此说法' }).then(function (w1) {
        if (!w1 || !w1.ok) return w1;
        return store.put('page', nd, { baseRev: pd.rev, reason: action === 'coexist' ? '矛盾裁决：标为并存' : '矛盾裁决：移除冲突旧说法' });
      });
    });
  }

  // ------------------------------------------------------------------ 5.0 引擎 8 · 同义自动归并与同名页合并 (autoMergeDuplicates / mergePages)
  function mergePages(store, keepId, dropId) {
    if (!keepId || !dropId || keepId === dropId) return Promise.resolve({ ok: false, error: '需要两个不同的页面' });
    return Promise.all([store.get('page', keepId), store.get('page', dropId)]).then(function (r) {
      var pk = r[0], pd = r[1]; if (!pk || !pd) return { ok: false, error: '找不到页面' };
      var nk = M.clone(pk);
      var aliases = (nk.aliases || []).slice();
      [pd.title].concat(pd.aliases || []).forEach(function (al) { if (al && al !== nk.title && aliases.indexOf(al) < 0) aliases.push(al); });
      nk.aliases = aliases;
      var tags = (nk.tags || []).slice();
      (pd.tags || []).forEach(function (tg) { if (tg && tags.indexOf(tg) < 0) tags.push(tg); });
      nk.tags = tags;
      var sids = (nk.sourceIds || []).slice();
      (pd.sourceIds || []).forEach(function (sid) { if (sid && sids.indexOf(sid) < 0) sids.push(sid); });
      nk.sourceIds = sids;
      var existingTexts = {}; (nk.claims || []).forEach(function (c) { existingTexts[flat(c.text)] = 1; });
      (pd.claims || []).forEach(function (c) { if (!existingTexts[flat(c.text)]) (nk.claims = nk.claims || []).push(c); });
      return store.put('page', nk, { baseRev: pk.rev, reason: '合并同名页面“' + pd.title + '”' }).then(function (w1) {
        if (!w1 || !w1.ok) return w1;
        var nd = M.clone(pd);
        nd.state = 'Superseded'; nd.aliases = []; nd.claims = [];
        nd.markdown = '本页已归并至 [[' + nk.title + ']]。';
        return store.put('page', nd, { baseRev: pd.rev, reason: '归并至“' + nk.title + '”' });
      });
    });
  }
  function autoMergeDuplicates(store, minScore) {
    minScore = minScore || 0.82;
    return store.list('page').then(function (pages) {
      var dups = duplicates({ pages: pages.filter(function (p) { return p.state !== 'Superseded'; }) }, minScore);
      var claimDups = dups.filter(function (d) { return d.kind === 'claim'; }).slice(0, 6);
      var merged = 0;
      return claimDups.reduce(function (chain, dp) {
        return chain.then(function () {
          return mergeDuplicate(store, dp).then(function (w) { if (w && w.ok) merged++; });
        });
      }, Promise.resolve()).then(function () {
        return store.list('page').then(function (afterPages) {
          var remaining = duplicates({ pages: afterPages.filter(function (p) { return p.state !== 'Superseded'; }) }, 0.6);
          return { autoMerged: merged, remaining: remaining.length };
        });
      });
    });
  }

  // ------------------------------------------------------------------ 5.0 Step 03 · 巡检与一键自愈 (healLibrary)
  function healLibrary(store, opts) {
    opts = opts || {};
    var lintMod = typeof window !== 'undefined' && window.MinestLKLint ? window.MinestLKLint : (typeof require === 'function' ? require('./lk-lint.js') : null);
    var snapshot = function () {
      return Promise.all([store.list('page'), store.list('decision'), store.list('source'), store.list('relation'), store.list('insight')]).then(function (r) {
        return { pages: r[0], decisions: r[1], sources: r[2], relations: r[3], insights: r[4] };
      });
    };
    var report = { beforeScore: 100, afterScore: 100, createdMissing: 0, linkedOrphans: 0, mergedPages: 0, confirmedLinks: 0, fixedTotal: 0 };
    return snapshot().then(function (d0) {
      var l0 = lintMod ? lintMod.lint(d0) : { score: 100, items: [] };
      report.beforeScore = l0.score;
      // 1. Create missing [[referenced]] pages
      var missing = l0.items.filter(function (it) { return it.kind === 'missing'; }).slice(0, 6);
      return missing.reduce(function (chain, it) {
        return chain.then(function () {
          var title = String(it.title || '').trim(); if (!title) return;
          var pid = M.pageId(title);
          return store.get('page', pid).then(function (cur) {
            if (cur) return;
            var backRefs = (it.ids || []).map(function (id) { var p = d0.pages.filter(function (x) { return x.id === id; })[0]; return p ? '[[' + p.title + ']]' : ''; }).filter(Boolean);
            return store.put('page', { id: pid, title: title, type: 'concept', tags: ['自动补全'], markdown: '由巡检自愈自动补建的概念页。' + (backRefs.length ? '\n\n引用来源页：' + backRefs.join('、') : ''), claims: [] },
              { baseRev: 0, reason: '巡检自愈：补建缺失双链页面' }).then(function (w) { if (w && w.ok) report.createdMissing++; });
          });
        });
      }, Promise.resolve()).then(function () {
        // 2. Connect orphan pages to their closest topic/hub
        return snapshot().then(function (d1) {
          var l1 = lintMod ? lintMod.lint(d1) : { items: [] };
          var orphans = l1.items.filter(function (it) { return it.kind === 'orphan' && it.ids[0]; }).slice(0, 8);
          var hubs = d1.pages.filter(function (p) { return p.type === 'topic' || p.type === 'project'; });
          if (!hubs.length) hubs = d1.pages.slice().sort(function (a, b) { return (b.claims || []).length - (a.claims || []).length; }).slice(0, 3);
          return orphans.reduce(function (chain, it) {
            return chain.then(function () {
              var op = d1.pages.filter(function (x) { return x.id === it.ids[0]; })[0];
              if (!op) return;
              var opTerms = A.terms(op.title + ' ' + (op.markdown || '') + ' ' + (op.claims || []).map(function (c) { return c.text; }).join(' '));
              var bestHub = null, bestSc = -1;
              d1.pages.forEach(function (cand) {
                if (cand.id === op.id || orphans.some(function (o) { return o.ids[0] === cand.id; })) return;
                var ct = A.terms(cand.title + ' ' + (cand.markdown || '')), set = {}, hit = 0;
                ct.forEach(function (w) { set[w] = 1; }); opTerms.forEach(function (w) { if (set[w]) hit++; });
                var sc = hit + (cand.type === 'topic' ? 0.5 : 0);
                if (sc > bestSc) { bestSc = sc; bestHub = cand; }
              });
              if (!bestHub && hubs[0] && hubs[0].id !== op.id) bestHub = hubs[0];
              if (!bestHub) return;
              var rid = M.relationId(op.id < bestHub.id ? op.id : bestHub.id, 'related', op.id < bestHub.id ? bestHub.id : op.id);
              return store.put('relation', { id: rid, from: op.id < bestHub.id ? op.id : bestHub.id, to: op.id < bestHub.id ? bestHub.id : op.id, type: 'related', origin: 'user', status: 'confirmed', decidedAt: Date.now(),
                explanation: '巡检自愈：将孤立页连入最相近的主题“' + bestHub.title + '”。' }, { baseRev: 0, reason: '巡检自愈：消除孤立页' }).then(function (w) { if (w && w.ok && !w.noop) report.linkedOrphans++; });
            });
          }, Promise.resolve());
        });
      }).then(function () {
        // 3. Merge duplicate title/alias pages
        return snapshot().then(function (d2) {
          var l2 = lintMod ? lintMod.lint(d2) : { items: [] };
          var dupPages = l2.items.filter(function (it) { return it.kind === 'duplicate' && it.ids.length >= 2; }).slice(0, 4);
          return dupPages.reduce(function (chain, it) {
            return chain.then(function () { return mergePages(store, it.ids[0], it.ids[1]).then(function (w) { if (w && w.ok) report.mergedPages++; }); });
          }, Promise.resolve());
        });
      }).then(function () {
        // 4. Confirm grounded high-confidence pending relations if allowed
        if (opts.confirmGrounded === false) return;
        return store.list('relation').then(function (rels) {
          var hi = rels.filter(function (r) { return M.relationStatus(r) === 'suggested' && (r.confidence || 0) >= 0.6 && ((r.evidence || []).length > 0 || r.type === 'part_of'); });
          return hi.reduce(function (chain, r) {
            return chain.then(function () {
              var nr = M.clone(r); nr.status = 'confirmed'; nr.decidedAt = Date.now();
              return store.put('relation', nr, { baseRev: r.rev, reason: '巡检自愈：确认实证关联' }).then(function (w) { if (w && w.ok && !w.noop) report.confirmedLinks++; });
            });
          }, Promise.resolve());
        });
      }).then(snapshot).then(function (dEnd) {
        var lEnd = lintMod ? lintMod.lint(dEnd) : { score: 100 };
        report.afterScore = lEnd.score;
        report.fixedTotal = report.createdMissing + report.linkedOrphans + report.mergedPages + report.confirmedLinks;
        return report;
      });
    });
  }

  return {
    clusters: clusters, conflicts: conflicts, temporal: temporal,
    weavePages: weavePages, applyClusterTags: applyClusterTags, compileOutlines: compileOutlines,
    enrichTemporal: enrichTemporal, promoteInsight: promoteInsight, scaffoldGaps: scaffoldGaps,
    markConflicts: markConflicts, resolveConflict: resolveConflict,
    mergeDuplicate: mergeDuplicate, mergePages: mergePages, autoMergeDuplicates: autoMergeDuplicates,
    healLibrary: healLibrary,
    outline: outline, points: points, coverage: coverage, glossary: glossary, cards: cards, grade: grade, due: due, duplicates: duplicates, STEPS: STEPS
  };
});
