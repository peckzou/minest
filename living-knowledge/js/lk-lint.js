/* Minest Living Knowledge · the health check (window.MinestLKLint; also a Node module for the tests).
   The third thing a wiki that keeps itself needs, after taking sources in and answering from them: looking itself over.
   lint() only reads, sends nothing, and changes nothing — it lists what a person should look at:
     contradiction  two claims marked as contradicting each other, or a confirmed "contradicts" link
     stale          a page that still cites a source of which a newer version was imported since
     orphan         a page nothing links to and that links to nothing
     missing        a [[link]] to a page that was never written (with the pages that ask for it)
     unsourced      a claim stated as fact or definition with no source, or a page with claims and no source at all
     duplicate      two pages that go by the same name (a title that is another page's alias)
     pending        what waits for the user: suggested links, draft insights, proposed decisions
   → { score (0–100), items: [{ kind, level: 'high' | 'mid' | 'low', title, text, ids }], counts: { kind: n }, checked } */
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var M = node ? require('./lk-model.js') : root.MinestLKModel;
  var X = factory(M);
  if (node) module.exports = X; else root.MinestLKLint = X;
})(typeof window !== 'undefined' ? window : this, function (M) {
  'use strict';
  var KINDS = { contradiction: ['互相矛盾', 'high', 12], stale: ['来源有新版本', 'mid', 6], missing: ['还没写的页', 'mid', 3], unsourced: ['没有出处', 'mid', 3], duplicate: ['重名', 'mid', 5], orphan: ['孤立的页', 'low', 2], pending: ['等你决定', 'low', 1] };

  function lint(d) {
    d = d || {};
    var pages = d.pages || [], decisions = d.decisions || [], sources = d.sources || [], relations = d.relations || [], insights = d.insights || [];
    var byId = {}, items = [], add = function (kind, title, text, ids) { items.push({ kind: kind, level: KINDS[kind][1], title: title, text: text, ids: ids || [] }); };
    pages.forEach(function (p) { byId[p.id] = p; });
    decisions.forEach(function (x) { byId[x.id] = x; }); insights.forEach(function (x) { byId[x.id] = x; });

    // contradictions: between claims (kept on both sides), and links the user confirmed as "contradicts"
    var seen = {};
    pages.forEach(function (p) {
      (p.claims || []).forEach(function (c) {
        (c.conflictsWith || []).forEach(function (other) {
          var key = [c.id, other].sort().join('|'); if (seen[key]) return; seen[key] = 1;
          var q = pages.filter(function (x) { return (x.claims || []).some(function (y) { return y.id === other; }); })[0];
          var oc = q && q.claims.filter(function (y) { return y.id === other; })[0];
          add('contradiction', p.title + (q && q.id !== p.id ? ' ↔ ' + q.title : ''), '“' + c.text + '”' + (oc ? ' 和 “' + oc.text + '”' : ''), q && q.id !== p.id ? [p.id, q.id] : [p.id]);
        });
      });
    });
    relations.forEach(function (r) {
      if (r.type === 'contradicts' && M.relationStatus(r) === 'confirmed' && byId[r.from] && byId[r.to]) add('contradiction', byId[r.from].title + ' ↔ ' + byId[r.to].title, r.explanation || '你确认过这两项互相矛盾。', [r.from, r.to]);
    });

    // a source that was imported again in a newer version: the pages that still cite the old one
    var newer = {};
    sources.forEach(function (s) { if (s.supersedes) newer[s.supersedes] = s; });
    pages.forEach(function (p) {
      var cited = {}; (p.sourceIds || []).forEach(function (id) { cited[id] = 1; });
      (p.claims || []).forEach(function (c) { (c.sources || []).forEach(function (x) { cited[x.sourceId] = 1; }); });
      var old = Object.keys(cited).filter(function (id) { return newer[id] && !cited[newer[id].id]; });
      if (old.length) add('stale', p.title, '引用的来源“' + (newer[old[0]].title || old[0]) + '”后来导入了新版本，这一页还没有对过。', [p.id]);
    });

    // links: what is asked for and not written, what stands alone
    var inbound = {}, want = {};
    pages.forEach(function (p) {
      (p.links || M.parseLinks(p.markdown).map(function (l) { return l.id; })).forEach(function (id) {
        if (byId[id]) inbound[id] = (inbound[id] || 0) + 1; else (want[id] = want[id] || []).push(p.id);
      });
    });
    var tied = {};
    relations.forEach(function (r) { if (M.relationStatus(r) === 'confirmed') { tied[r.from] = 1; tied[r.to] = 1; } });
    insights.forEach(function (n) { (n.supportingNodeIds || []).forEach(function (id) { tied[id] = 1; }); });
    Object.keys(want).forEach(function (id) {
      var title = id.replace(/^pg_/, ''), who = want[id];
      add('missing', title, who.length + ' 页写了 [[' + title + ']]，这一页还没有。', who.filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 6));
    });
    if (pages.length > 1) pages.forEach(function (p) {
      if (p.state === 'Superseded') return;
      var out = (p.links || []).filter(function (id) { return byId[id]; }).length;
      if (!out && !inbound[p.id] && !tied[p.id]) add('orphan', p.title, '没有任何页连到它，它也没有连到别的页。', [p.id]);
    });

    // claims without a source
    pages.forEach(function (p) {
      var cs = p.claims || [], bare = cs.filter(function (c) { return (c.kind === 'fact' || c.kind === 'definition' || !c.kind) && !(c.sources || []).length; });
      if (bare.length) add('unsourced', p.title, bare.length + ' 条说法当作事实写着，却没有出处。', [p.id]);
      else if (cs.length && !(p.sourceIds || []).length && cs.every(function (c) { return c.origin === 'ai_inferred'; })) add('unsourced', p.title, '这一页的说法全是 AI 的推断，没有一条有出处。', [p.id]);
    });

    // the same name twice
    var names = {};
    pages.forEach(function (p) { names[M.slug(p.title)] = p; });
    pages.forEach(function (p) { (p.aliases || []).forEach(function (a) { var o = names[M.slug(a)]; var key = [p.id, o && o.id].sort().join('|'); if (o && o.id !== p.id && !seen[key]) { seen[key] = 1; add('duplicate', p.title + ' / ' + o.title, '“' + a + '”既是一页的别名，又是另一页的标题：可能是同一件事。', [p.id, o.id]); } }); });

    // what waits for the user
    var sug = relations.filter(function (r) { return M.relationStatus(r) === 'suggested'; }), drafts = insights.filter(function (n) { return n.status === 'Draft'; }), prop = decisions.filter(function (x) { return x.state === 'Proposed'; });
    if (sug.length) add('pending', sug.length + ' 条关联', '找到了，还没有确认或否决。', sug.slice(0, 6).map(function (r) { return r.from; }));
    if (drafts.length) add('pending', drafts.length + ' 条洞察', '还是草稿，没有审阅。', drafts.slice(0, 6).map(function (n) { return n.id; }));
    if (prop.length) add('pending', prop.length + ' 个决定', '还是“提议中”。', prop.slice(0, 6).map(function (x) { return x.id; }));

    var counts = {}, cost = 0;
    items.forEach(function (it) { counts[it.kind] = (counts[it.kind] || 0) + 1; cost += KINDS[it.kind][2]; });
    var order = Object.keys(KINDS);
    items.sort(function (a, b) { return order.indexOf(a.kind) - order.indexOf(b.kind); });
    var size = pages.length + decisions.length;
    // the same number of problems weighs less in a large library than in a small one
    var score = size ? Math.max(0, Math.round(100 - cost * 100 / (cost + 12 + size * 3))) : 100;
    return { score: score, items: items, counts: counts, checked: { pages: pages.length, decisions: decisions.length, sources: sources.length, relations: relations.length, insights: insights.length } };
  }
  return { lint: lint, KINDS: KINDS };
});
