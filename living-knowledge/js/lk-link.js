/* Minest Living Knowledge · Semantic Linking (window.MinestLKLink; also a Node module for the tests).
   Finds links between pages that are not linked yet, and keeps what the user decided about each one.
   A "page" here is any node of the knowledge: a knowledge page, a decision (not a rejected one), or an insight the user
   reviewed or confirmed — so an idea, the decision it led to and the page it belongs to can be tied together.
     0 key terms     with Minest AI only: each node gets 5–8 key terms in Chinese and English (/api/minest/lk-terms), asked
                     once per revision and remembered (lk_meta/key-terms). Two nodes that share a key term are a candidate
                     even when their words differ — another language, another way of saying it. Never a link by itself.
     1 candidates()  on the device, nothing is sent: pairs of pages that mention each other by name, share rare words,
                     sources or link targets. Ranked; at most PER_NODE open suggestions per page.
     2 suggest()     the candidates are judged — by Minest AI (/api/minest/lk-link, within the user's budget, only when
                     AI is allowed) or by the device (opts.local: only what can be shown word for word). Each link that
                     comes back is saved as a relation with status "suggested", its reason and its evidence.
     3 decide()      the user confirms or rejects. Both are kept: a rejected link is never written over by AI
                     (lk-model.js refuses), and its pair is not judged again while the two pages stay as they were.
   A pair judged "no link" is remembered too (lk_meta/link-memo), so it is not sent again until one of its pages changes. */
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var M = node ? require('./lk-model.js') : root.MinestLKModel;
  var A = node ? require('./lk-agent.js') : root.MinestLKAgent;
  var K = factory(M, A);
  if (node) module.exports = K; else root.MinestLKLink = K;
})(typeof window !== 'undefined' ? window : this, function (M, A) {
  'use strict';

  var PER_NODE = 5, BATCH = 12, MAX_PAIRS = 60, MIN_SCORE = 1, MEMO_ID = 'link-memo', MEMO_MAX = 3000;
  var TERMS_ID = 'key-terms', TERM_BATCH = 20, TERMS_MAX = 2500;
  var SYMMETRIC = { related: 1, contradicts: 1 };

  function norm(s) { s = String(s || ''); return (s.normalize ? s.normalize('NFKC') : s).toLowerCase(); }
  function pairKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function flat(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function short(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function isWordy(name) { return /^[\x00-\x7f]+$/.test(name); }

  /* a decision or an insight in the shape the rest of this file reads a page in: a title, a text, and "claims" — what was
     decided and why, or the points of the insight — each with an id, so a link can quote them word for word.
     tied: nodes it is bound to already (the nodes an insight rests on, the decision that replaced this one). */
  function asNode(d) {
    var kind = M.kindOfId(d && d.id), line = function (x) { return flat(typeof x === 'string' ? x : (x && x.text) || ''); };
    if (kind === 'page') return d;
    if (kind === 'decision') {
      var parts = [];
      if (d.decision) parts.push({ id: 's_' + M.hash(d.id + '|d'), text: short('决定：' + flat(d.decision), 300) });
      (d.reasons || []).slice(0, 6).forEach(function (r, i) { if (line(r)) parts.push({ id: 's_' + M.hash(d.id + '|r' + i), text: short('理由：' + line(r), 300) }); });
      var text = [d.requirement, d.decision].concat((d.reasons || []).map(line), (d.options || []).map(line)).filter(Boolean).join('\n');
      return { id: d.id, title: d.title, aliases: [], tags: [], type: 'decision', nodeKind: 'decision', markdown: text, claims: parts, rev: d.rev, updatedAt: d.updatedAt,
        links: M.parseLinks(text).map(function (l) { return l.id; }), sourceIds: d.sourceIds || [], tied: d.supersededBy ? [String(d.supersededBy)] : [] };
    }
    if (kind === 'insight') {
      return { id: d.id, title: d.title, aliases: [], tags: d.themes || [], type: 'insight', nodeKind: 'insight', markdown: [d.insight, d.reasoning].filter(Boolean).join('\n'), rev: d.rev, updatedAt: d.updatedAt,
        claims: (d.points || []).map(function (pt, i) { return { id: 's_' + M.hash(d.id + '|p' + i), text: short(flat(pt.text), 300) }; }).filter(function (c) { return c.text; }),
        links: [], sourceIds: [], tied: (d.supportingNodeIds || []).concat(d.relatedIds || []) };
    }
    return null;
  }
  // everything a link can start or end at: pages and decisions that are not rejected, insights the user reviewed or confirmed
  function linkable(pages, decisions, insights) {
    return (pages || []).filter(function (p) { return p && p.state !== 'Rejected'; })
      .concat((decisions || []).filter(function (d) { return d && d.state !== 'Rejected'; }).map(asNode))
      .concat((insights || []).filter(function (n) { return n && (n.status === 'Reviewed' || n.status === 'Confirmed'); }).map(asNode)).filter(Boolean);
  }

  // where a name appears in a text: whole words for Latin names, anywhere for Chinese / Japanese / Korean ones
  function findName(text, name) {
    if (!isWordy(name)) return text.indexOf(name);
    var m = new RegExp('(^|[^a-z0-9])' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').exec(text);
    return m ? m.index + m[1].length : -1;
  }
  function names(p) {
    return [p.title].concat(p.aliases || []).map(norm).map(function (n) { return n.trim(); })
      .filter(function (n) { return n.length >= (isWordy(n) ? 3 : 2); });
  }
  // the first place page `from` names page `to`: in a claim (the whole claim is the quote) or in the text (the sentence)
  function mention(from, to) {
    var ns = names(to), cs = from.claims || [];
    for (var i = 0; i < cs.length; i++) {
      for (var j = 0; j < ns.length; j++) if (findName(norm(cs[i].text), ns[j]) >= 0) return { name: ns[j], claimId: cs[i].id, quote: short(flat(cs[i].text), 300) };
    }
    var raw = flat(from.markdown), text = norm(raw);
    if (text.length !== raw.length) return null;                               // normalising changed the length: positions would be wrong
    for (var k = 0; k < ns.length; k++) {
      var at = findName(text, ns[k]);
      if (at < 0) continue;
      // the sentence around it; a very long sentence is cut at a word, and the cut is shown
      var s0 = Math.max(text.lastIndexOf('。', at), text.lastIndexOf('. ', at), text.lastIndexOf('！', at), text.lastIndexOf('？', at)) + 1;
      var ends = ['。', '. ', '！', '？'].map(function (e) { return text.indexOf(e, at); }).filter(function (x) { return x >= 0; });
      var e0 = ends.length ? Math.min.apply(null, ends) + 1 : text.length, pre = '', post = '';
      if (at - s0 > 140) { var sp = text.indexOf(' ', at - 140); s0 = sp >= 0 && sp < at ? sp + 1 : at - 140; pre = '…'; }
      if (e0 - at > 160) { var ep = text.lastIndexOf(' ', at + 160); e0 = ep > at + ns[k].length ? ep : at + 160; post = '…'; }
      return { name: ns[k], claimId: '', quote: pre + raw.slice(s0, e0).trim() + post };
    }
    return null;
  }

  /* pages (nodes: see linkable()), relations, opts: { perNode, max, minScore, memo: { pairKey: [revA, revB] }, keyTerms: { id: [term] } }
     → [{ key, a, b, score, reasons: [{ kind: 'mention', from, to, name, claimId, quote } | { kind: 'terms', terms } |
                                      { kind: 'keyterms', terms } | { kind: 'sources', n } | { kind: 'links', n }] }], best first */
  function candidates(pages, relations, opts) {
    opts = opts || {};
    var perNode = opts.perNode || PER_NODE, max = opts.max || MAX_PAIRS, minScore = opts.minScore == null ? MIN_SCORE : opts.minScore;
    pages = (pages || []).filter(function (p) { return p && p.id; });
    var byId = {}, N = pages.length;
    pages.forEach(function (p) { byId[p.id] = p; });
    if (N < 2) return [];

    // pairs that are settled: linked or suggested already, rejected (until both pages have changed), judged "no link" (until one has)
    var blocked = {}, open = {};
    (relations || []).forEach(function (r) {
      var a = byId[r.from], b = byId[r.to];
      if (!a || !b) return;
      var st = M.relationStatus(r), key = pairKey(r.from, r.to);
      if (st === 'suggested') { open[r.from] = (open[r.from] || 0) + 1; open[r.to] = (open[r.to] || 0) + 1; }
      if (st !== 'rejected' || !r.seen || r.seen.from === a.rev || r.seen.to === b.rev) blocked[key] = 1;
    });
    Object.keys(opts.memo || {}).forEach(function (key) {
      var ids = key.split('|'), a = byId[ids[0]], b = byId[ids[1]], revs = opts.memo[key] || [];
      if (a && b && revs[0] === a.rev && revs[1] === b.rev) blocked[key] = 1;
    });
    pages.forEach(function (p) { (p.links || []).concat(p.tied || []).forEach(function (id) { if (byId[id]) blocked[pairKey(p.id, id)] = 1; }); });

    // rare words: an inverted index, so only pairs that share something are looked at
    var terms = pages.map(function (p) {
      return A.terms([p.title].concat(p.aliases || [], p.tags || [], (p.claims || []).map(function (c) { return c.text; }), [String(p.markdown || '').slice(0, 4000)]).join(' '));
    });
    var index = {};
    terms.forEach(function (ts, i) { ts.forEach(function (t) { (index[t] = index[t] || []).push(i); }); });
    var rare = Math.max(3, Math.ceil(N * 0.25)), idf = {}, weight = pages.map(function () { return 0; });
    Object.keys(index).forEach(function (t) {
      var df = index[t].length;
      idf[t] = Math.log(1 + N / df);
      if (df <= rare) index[t].forEach(function (i) { weight[i] += idf[t]; });
    });
    var found = {};
    var pair = function (i, j) { var key = pairKey(pages[i].id, pages[j].id); return found[key] || (found[key] = { i: Math.min(i, j), j: Math.max(i, j), key: key, shared: [], w: 0 }); };
    Object.keys(index).forEach(function (t) {
      var list = index[t];
      if (list.length < 2 || list.length > rare) return;
      for (var x = 0; x < list.length; x++) for (var y = x + 1; y < list.length; y++) { var c = pair(list[x], list[y]); c.shared.push(t); c.w += idf[t]; }
    });
    // a name can be a common word here (the page about "学习" in a library all about 学习): look for mentions in every pair
    var nameIdx = {};
    pages.forEach(function (p, i) { names(p).forEach(function (n) { (nameIdx[n] = nameIdx[n] || []).push(i); }); });
    pages.forEach(function (p, i) {
      var text = norm(flat(p.markdown) + ' ' + (p.claims || []).map(function (c) { return c.text; }).join(' '));
      Object.keys(nameIdx).forEach(function (n) { if (findName(text, n) >= 0) nameIdx[n].forEach(function (j) { if (j !== i) pair(i, j); }); });
    });
    // key terms (from Minest AI, in two languages): a term only a few nodes carry puts them side by side
    var kt = opts.keyTerms || {}, ktIdx = {}, ktMax = Math.max(4, Math.ceil(N * 0.2));
    pages.forEach(function (p, i) { var seenT = {}; (kt[p.id] || []).forEach(function (t) { t = norm(t).trim(); if (t.length >= 2 && !seenT[t]) { seenT[t] = 1; (ktIdx[t] = ktIdx[t] || []).push(i); } }); });
    Object.keys(ktIdx).forEach(function (t) {
      var l = ktIdx[t]; if (l.length < 2 || l.length > ktMax) return;
      for (var x = 0; x < l.length; x++) for (var y = x + 1; y < l.length; y++) { var c = pair(l[x], l[y]); (c.keys = c.keys || []).push(t); }
    });
    var bySource = {};
    pages.forEach(function (p, i) { (p.sourceIds || []).forEach(function (s) { (bySource[s] = bySource[s] || []).push(i); }); });
    Object.keys(bySource).forEach(function (s) { var l = bySource[s]; if (l.length > 12) return; for (var x = 0; x < l.length; x++) for (var y = x + 1; y < l.length; y++) pair(l[x], l[y]); });

    var out = [];
    Object.keys(found).forEach(function (key) {
      if (blocked[key]) return;
      var c = found[key], a = pages[c.i], b = pages[c.j], reasons = [], score = 0;
      var ab = mention(a, b), ba = mention(b, a);
      if (ab) { score += 3; reasons.push({ kind: 'mention', from: a.id, to: b.id, name: ab.name, claimId: ab.claimId, quote: ab.quote }); }
      if (ba) { score += 3; reasons.push({ kind: 'mention', from: b.id, to: a.id, name: ba.name, claimId: ba.claimId, quote: ba.quote }); }
      if (c.shared.length >= 3 && weight[c.i] && weight[c.j]) {
        score += 6 * c.w / Math.sqrt(weight[c.i] * weight[c.j]);
        reasons.push({ kind: 'terms', terms: c.shared.slice().sort(function (x, y) { return idf[y] - idf[x] || y.length - x.length || (x < y ? -1 : 1); }).slice(0, 6) });
      }
      if (c.keys && c.keys.length) { score += Math.min(3, 1.25 * c.keys.length); reasons.push({ kind: 'keyterms', terms: c.keys.slice(0, 6) }); }
      var src = (a.sourceIds || []).filter(function (s) { return (b.sourceIds || []).indexOf(s) >= 0; }).length;
      if (src) { score += 0.75 * Math.min(2, src); reasons.push({ kind: 'sources', n: src }); }
      var both = (a.links || []).filter(function (id) { return id !== b.id && (b.links || []).indexOf(id) >= 0 && byId[id]; }).length;
      if (both) { score += 0.75 * Math.min(2, both); reasons.push({ kind: 'links', n: both }); }
      if (score >= minScore) out.push({ key: key, a: a.id, b: b.id, score: Math.round(score * 100) / 100, reasons: reasons });
    });
    out.sort(function (x, y) { return y.score - x.score || (x.key < y.key ? -1 : 1); });
    // no page gets more than perNode open suggestions, counting the ones still waiting
    var count = {}, kept = [];
    Object.keys(open).forEach(function (id) { count[id] = open[id]; });
    out.forEach(function (c) {
      if (kept.length >= max || (count[c.a] || 0) >= perNode || (count[c.b] || 0) >= perNode) return;
      count[c.a] = (count[c.a] || 0) + 1; count[c.b] = (count[c.b] || 0) + 1; kept.push(c);
    });
    return kept;
  }

  // what is sent about one page of a pair: title, the start of its text, and the claims closest to the other page
  function material(p, other, cand) {
    var ts = A.terms([other.title].concat(other.aliases || []).join(' ') + ' ' + (other.claims || []).map(function (c) { return c.text; }).join(' '));
    var said = cand.reasons.filter(function (r) { return r.kind === 'mention' && r.from === p.id; })[0];
    var claims = (p.claims || []).map(function (c, i) {
      var t = norm(c.text), n = 0; ts.forEach(function (x) { if (t.indexOf(x) >= 0) n++; });
      return { c: c, s: n + (said && said.claimId === c.id ? 1000 : 0), i: i };
    }).sort(function (x, y) { return y.s - x.s || x.i - y.i; }).slice(0, 6).map(function (x) { return { id: x.c.id, text: flat(x.c.text).slice(0, 300) }; });
    var summary = flat(p.markdown).slice(0, 400);
    if (said && !said.claimId && summary.indexOf(said.quote.replace(/^…|…$/g, '')) < 0) summary = (summary + ' … ' + said.quote).slice(0, 700);
    return { id: p.id, title: p.title, type: p.type || 'note', summary: summary, claims: claims };
  }

  /* Key terms for the nodes that have none for their current revision — asked of Minest AI, at most `budget` calls, the
     most recently changed first — and remembered in lk_meta/key-terms ({ nodes: { id: { rev, terms } } }).
     → { map: { id: [term] } (older terms are still used until new ones come), calls, used, error, stopped, failed } */
  function ensureTerms(store, nodes, opts, budget, maxTokens) {
    var out = { map: {}, calls: 0, used: { input: 0, output: 0 }, error: '', stopped: false, failed: false };
    return store.get('meta', TERMS_ID).then(function (doc) {
      var cache = M.clone((doc && doc.nodes) || {}), changed = false, byId = {};
      nodes.forEach(function (n) { byId[n.id] = n; });
      var need = nodes.filter(function (n) { return !(cache[n.id] && cache[n.id].rev === n.rev); }).sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
      var batches = [];
      if (!opts.local && opts.transport) for (var i = 0; i < need.length && batches.length < budget; i += TERM_BATCH) batches.push(need.slice(i, i + TERM_BATCH));
      var k = 0;
      function next() {
        if (k >= batches.length) return Promise.resolve();
        if (opts.signal && opts.signal.aborted) { out.stopped = true; return Promise.resolve(); }
        var batch = batches[k++];
        out.calls++;
        var body = { nodes: batch.map(function (n) { return { id: n.id, title: n.title, summary: flat(n.markdown).slice(0, 400), claims: (n.claims || []).slice(0, 6).map(function (c) { return flat(c.text).slice(0, 200); }) }; }), maxTokens: Math.min(1500, maxTokens || 1500) };
        return opts.transport('lk-terms', body, opts.signal).then(function (res) {
          if (res.usage) { out.used.input += res.usage.input || 0; out.used.output += res.usage.output || 0; }
          var got = {};
          (res.nodes || []).forEach(function (x) { if (x && byId[x.id] && Array.isArray(x.terms)) got[x.id] = x.terms.map(function (t) { return norm(t).trim().slice(0, 40); }).filter(function (t) { return t.length >= 2; }).slice(0, 8); });
          // a node the answer left out is remembered with no terms, so it is not asked about again until it changes
          batch.forEach(function (n) { cache[n.id] = { rev: n.rev, terms: got[n.id] || [] }; changed = true; });
          return next();
        }, function (e) {
          if (e && e.name === 'AbortError') { out.stopped = true; return; }
          out.error = '关键词：' + (e && e.message || e);
          if (e && (e.status === 401 || e.status === 403 || e.status === 503 || e.status === 429)) out.failed = true;
        });
      }
      return next().then(function () {
        Object.keys(cache).forEach(function (id) { if (byId[id] && (cache[id].terms || []).length) out.map[id] = cache[id].terms; });
        if (!changed) return out;
        var keep = {}, ids = Object.keys(cache).filter(function (id) { return byId[id]; });
        ids.slice(Math.max(0, ids.length - TERMS_MAX)).forEach(function (id) { keep[id] = cache[id]; });
        return store.put('meta', { id: TERMS_ID, kind: 'meta', nodes: keep }, { baseRev: doc ? doc.rev : 0, reason: '记下节点的关键词' }).then(function () { return out; });
      });
    });
  }

  /* the device's own judge (no AI, nothing sent): it only suggests what it can show —
     one page naming the other (with the sentence), or a strong overlap of rare words (said as such).
     When the quoted sentence itself states the kind of relation in plain words, that type is used; otherwise "related". */
  function inferLocalType(quote, from, to) {
    var q = String(quote || '');
    var ia = q.toLowerCase().indexOf(from.title.toLowerCase()), ib = q.toLowerCase().indexOf(to.title.toLowerCase());
    var fromFirst = ia >= 0 && (ib < 0 || ia <= ib);
    var A = fromFirst ? from : to, B = fromFirst ? to : from;
    if (/\b(part of|belongs? to)\b|属于|是.{0,12}的一部分|是.{0,16}的第[一二三四五六七八九十1-9]个/i.test(q)) return { from: A, to: B, type: 'part_of', conf: 0.8, why: '“' + A.title + '”在原文里归入“' + B.title + '”。' };
    if (/\b(deriv\w+|based on)\b|来自|源于|建立在.{0,14}之上|依据是|依据就是|基于/i.test(q)) return { from: A, to: B, type: 'derived_from', conf: 0.78, why: '原文写明“' + A.title + '”建立在“' + B.title + '”之上或来源于它。' };
    if (/\b(applied to|used (?:in|for))\b|应用于|用于|都用.{0,12}来/i.test(q)) {
      var um = /用([^，。]{2,14})(?:来|帮|去)/.exec(q);
      if (um && um[1].indexOf(B.title) >= 0) return { from: B, to: A, type: 'applied_to', conf: 0.76, why: '原文写明把“' + B.title + '”应用在“' + A.title + '”上。' };
      return { from: A, to: B, type: 'applied_to', conf: 0.76, why: '原文写明“' + A.title + '”应用于“' + B.title + '”。' };
    }
    if (/\b(supports?|foundation of)\b|是.{0,14}的基础|是连接.{0,14}的桥|有助于/i.test(q)) return { from: A, to: B, type: 'supports', conf: 0.76, why: '原文写明“' + A.title + '”支撑或衔接“' + B.title + '”。' };
    if (/\b(contradicts?|contrary to)\b|矛盾|相反|不一致/i.test(q)) return { from: from, to: to, type: 'contradicts', conf: 0.74, why: '原文指出“' + from.title + '”与“' + to.title + '”之间存在不一致或相反说法。' };
    if (/\b(evolved from|replaced)\b|演变自|取代了/i.test(q)) return { from: A, to: B, type: 'evolved_from', conf: 0.75, why: '原文写明“' + A.title + '”演变自或取代了“' + B.title + '”。' };
    return null;
  }
  function localJudge(body) {
    var links = [], none = [];
    (body.pairs || []).forEach(function (p) {
      var hint = p.hint || { reasons: [], score: 0 }, said = hint.reasons.filter(function (r) { return r.kind === 'mention'; });
      var words = hint.reasons.filter(function (r) { return r.kind === 'terms'; })[0];
      if (said.length) {
        var from = said[0].from === p.a.id ? p.a : p.b, to = from === p.a ? p.b : p.a;
        var typed = inferLocalType(said[0].quote, from, to);
        var f = typed ? typed.from : from, t = typed ? typed.to : to;
        links.push({ key: p.key, from: f.id, to: t.id, type: typed ? typed.type : 'related', grounded: true, downgraded: false,
          confidence: typed ? typed.conf : (said.length > 1 ? 0.7 : 0.6),
          explanation: typed ? typed.why : ('“' + from.title + '”里提到了“' + to.title + '”' + (said.length > 1 ? '，“' + to.title + '”里也提到了“' + from.title + '”' : '') + '。'),
          evidence: said.map(function (r) { return { pageId: r.from, claimId: r.claimId || '', quote: r.quote }; }) });
      } else if (words && hint.score >= 2.5) {
        links.push({ key: p.key, from: p.a.id, to: p.b.id, type: 'related', grounded: false, downgraded: false, confidence: 0.35, evidence: [],
          explanation: '两页都谈到：' + words.terms.join('、') + '。这是按字面比较出来的，没有理解含义。' });
      } else none.push(p.key);
    });
    return { links: links, none: none, model: 'local', usage: null };
  }

  /* opts: { transport(op, body, signal) → Promise, local, signal, onProgress({ done, total }), now, max,
             maxCalls (a smaller budget than the user's own: the Slow Lane), auto (true when nobody asked: the Slow Lane) }
     → { status: 'review' | 'empty' | 'stopped' | 'failed', engine, candidates, judged, calls (all calls, key terms included),
         termCalls, suggested: [relation], none, errors, used } */
  function suggest(store, opts) {
    opts = opts || {};
    var now = opts.now || function () { return Date.now(); };
    var rep = { status: 'empty', engine: opts.local ? 'local' : 'cloud', candidates: 0, judged: 0, calls: 0, termCalls: 0, suggested: [], none: 0, errors: [], used: { input: 0, output: 0 } };
    return store.permissions().then(function (perms) {
      if (!perms.allowAI && !opts.local) throw Object.assign(new Error('还没有允许把知识库内容发给 Minest AI（在“权限”里打开）'), { code: 'ai-not-allowed' });
      return Promise.all([store.list('page'), store.list('relation'), store.get('meta', MEMO_ID), store.list('decision'), store.list('insight')]).then(function (r) {
        var pages = linkable(r[0], r[3], r[4]), rels = r[1], memoDoc = r[2], memo = M.clone((memoDoc && memoDoc.pairs) || {}), memoChanged = false;
        var byId = {}, relIds = {};
        pages.forEach(function (p) { byId[p.id] = p; });
        rels.forEach(function (x) { relIds[x.id] = 1; });
        var budget = Math.max(1, Math.min(perms.maxCallsPerRun || 12, opts.maxCalls || Infinity));
        var maxCalls = opts.local ? Infinity : budget;
        // key terms first, with at most a third of the budget; the rest is for judging the pairs
        return ensureTerms(store, pages, opts, opts.local ? 0 : Math.max(1, Math.ceil(budget / 3)), perms.maxTokensPerCall).then(function (kt) {
        rep.termCalls = kt.calls; rep.calls += kt.calls; rep.used.input += kt.used.input; rep.used.output += kt.used.output;
        if (kt.error) rep.errors.push(kt.error);
        if (kt.stopped) { rep.stopped = true; return; }
        if (kt.failed) { rep.failed = true; return; }
        if (!opts.local) maxCalls = Math.max(1, budget - kt.calls);
        var cands = candidates(pages, rels, { memo: memo, keyTerms: kt.map, max: Math.min(opts.max || MAX_PAIRS, maxCalls * BATCH) });
        rep.candidates = cands.length;
        var batches = [];
        for (var i = 0; i < cands.length; i += BATCH) batches.push(cands.slice(i, i + BATCH));
        var send = opts.local ? function (op, body) { return Promise.resolve(localJudge(body)); } : opts.transport;
        var remember = function (c) { memo[c.key] = [byId[c.key.split('|')[0]].rev, byId[c.key.split('|')[1]].rev]; memoChanged = true; };
        var n = 0;
        function next() {
          if (n >= batches.length) return Promise.resolve();
          if (opts.signal && opts.signal.aborted) { rep.stopped = true; return Promise.resolve(); }
          var batch = batches[n++], byKey = {};
          var pairs = batch.map(function (c, k) {
            var key = 'p' + ((n - 1) * BATCH + k + 1); byKey[key] = c;
            return { key: key, a: material(byId[c.a], byId[c.b], c), b: material(byId[c.b], byId[c.a], c), hint: opts.local ? { reasons: c.reasons, score: c.score } : undefined };
          });
          rep.calls++;
          if (opts.onProgress) opts.onProgress({ done: (n - 1) * BATCH, total: cands.length });
          return send('lk-link', { pairs: pairs, maxTokens: perms.maxTokensPerCall || 3000 }, opts.signal).then(function (res) {
            if (res.usage) { rep.used.input += res.usage.input || 0; rep.used.output += res.usage.output || 0; }
            rep.judged += batch.length;
            var linked = {};
            return (res.links || []).reduce(function (q, l) {
              return q.then(function () {
                var c = byKey[l.key];
                if (!c || linked[l.key] || M.RELATION_TYPES.indexOf(l.type) < 0 || !String(l.explanation || '').trim()) return;
                if (!((l.from === c.a && l.to === c.b) || (l.from === c.b && l.to === c.a))) return;      // only about the pair that was sent
                var from = l.from, to = l.to;
                if (SYMMETRIC[l.type] && to < from) { from = l.to; to = l.from; }                          // one id whichever way it was said
                var id = M.relationId(from, l.type, to);
                if (relIds[id] || (SYMMETRIC[l.type] && relIds[M.relationId(to, l.type, from)])) return;   // already known (a rejected one stays rejected)
                var doc = { id: id, from: from, to: to, type: l.type, origin: 'ai_inferred', status: 'suggested', engine: rep.engine,
                  explanation: String(l.explanation).slice(0, 400), confidence: Math.max(0, Math.min(1, Number(l.confidence) || 0)),
                  evidence: (l.evidence || []).filter(function (e) { return e && byId[e.pageId] && e.quote; }).slice(0, 4).map(function (e) { return { pageId: e.pageId, claimId: e.claimId || '', quote: String(e.quote).slice(0, 300) }; }),
                  seen: { from: byId[from].rev, to: byId[to].rev } };
                if (l.downgraded) doc.downgraded = true;
                return store.put('relation', doc, { actor: { type: 'agent', id: 'link' }, baseRev: 0, reason: (opts.auto ? '后台整理：' : '') + (opts.local ? '本机发现关联' : 'AI 发现关联'), source: opts.auto ? 'slow-lane:' + rep.engine : 'link:' + rep.engine }).then(function (w) {
                  if (w.ok) { linked[l.key] = 1; relIds[id] = 1; rep.suggested.push(w.doc); } else rep.errors.push(byId[from].title + ' → ' + byId[to].title + '：' + w.error);
                });
              });
            }, Promise.resolve()).then(function () {
              batch.forEach(function (c, k) { if (!linked['p' + ((n - 1) * BATCH + k + 1)]) { rep.none++; remember(c); } });
              return next();
            });
          }, function (e) {
            if (e && e.name === 'AbortError') { rep.stopped = true; return; }
            rep.errors.push('第 ' + n + ' 批：' + (e && e.message || e));
            if (e && (e.status === 401 || e.status === 403 || e.status === 503)) { rep.failed = true; return; }
            return next();
          });
        }
        return next().then(function () {
          if (!memoChanged) return;
          var keys = Object.keys(memo), keep = {};
          keys.slice(Math.max(0, keys.length - MEMO_MAX)).forEach(function (k) { keep[k] = memo[k]; });
          return store.put('meta', { id: MEMO_ID, kind: 'meta', pairs: keep }, { baseRev: memoDoc ? memoDoc.rev : 0, reason: '记下判断过的页面对', now: now() });
        });
        });
      });
    }).then(function () {
      rep.status = rep.suggested.length ? 'review' : rep.stopped ? 'stopped' : (rep.failed || (rep.errors.length && !rep.judged)) ? 'failed' : 'empty';
      return rep;
    });
  }

  /* the user's decision: to = 'confirmed' | 'rejected' | 'suggested' (take a decision back). Written as the user, with a version. */
  function decide(store, id, to) {
    if (M.RELATION_STATUS.indexOf(to) < 0) return Promise.reject(new Error('未知的状态'));
    return store.get('relation', id).then(function (cur) {
      if (!cur) throw new Error('没有这条关联');
      return Promise.all([store.get(M.kindOfId(cur.from) || 'page', cur.from), store.get(M.kindOfId(cur.to) || 'page', cur.to)]).then(function (p) {
        var doc = M.clone(cur);
        doc.status = to;
        if (to === 'suggested') { delete doc.decidedAt; } else doc.decidedAt = Date.now();
        // what the two pages looked like when it was rejected: the pair is left alone until both have changed
        if (to === 'rejected' && p[0] && p[1]) doc.seen = { from: p[0].rev, to: p[1].rev };
        return store.put('relation', doc, { baseRev: cur.rev, reason: to === 'confirmed' ? '确认关联' : to === 'rejected' ? '否决关联' : '恢复为待确认' });
      });
    });
  }

  function pendingCount(relations) { return (relations || []).filter(function (r) { return M.relationStatus(r) === 'suggested'; }).length; }

  return { PER_NODE: PER_NODE, BATCH: BATCH, TERMS_ID: TERMS_ID, asNode: asNode, linkable: linkable, ensureTerms: ensureTerms, candidates: candidates, material: material, localJudge: localJudge, suggest: suggest, decide: decide, pendingCount: pendingCount, pairKey: pairKey };
});
