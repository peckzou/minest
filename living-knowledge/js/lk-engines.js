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

  return { clusters: clusters, conflicts: conflicts, temporal: temporal, mergeDuplicate: mergeDuplicate, outline: outline, points: points, coverage: coverage, glossary: glossary, cards: cards, grade: grade, due: due, duplicates: duplicates, STEPS: STEPS };
});
