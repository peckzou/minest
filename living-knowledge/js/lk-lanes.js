/* Minest Living Knowledge · the lanes knowledge comes in by (window.MinestLKLanes; also a Node module for the tests).
   Fast Lane — capture(): something the user decided in a Minest AI conversation is kept at once, as it was said.
     · the words themselves become a Source (kind "chat": never changed afterwards; the same words twice are one source)
     · a decision is written from them, as the user, in state Proposed, naming that source — the user confirms it with
       one tap, and edits the title or the wording whenever they like. Nothing else is touched: no page is rewritten.
     encode() / decode() carry a capture in a link (#capture=…) for the app, where Living Knowledge is a page of its own.
   Slow Lane — slowPlan() / slowRun(): while the page is open and idle, links are looked for without being asked,
     within a small budget, and only when the knowledge has changed since the last time. What is found is a suggestion
     like any other: it waits in 审核 and is not a link until the user confirms it.
     · off when the user turned it off (permissions.autoLink)
     · Minest AI only when the user allowed AI and chose the cloud engine; otherwise the device's own comparison
     · at most SLOW.calls calls and SLOW.pairs pairs a run, not more often than SLOW.gap, and not at all while
       SLOW.backlog suggestions are still waiting to be looked at
   Review Lane is not here: it is the gate in lk-model.js (AI suggests, drafts and proposes; the user decides). */
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var M = node ? require('./lk-model.js') : root.MinestLKModel;
  var IM = node ? require('./lk-import.js') : root.MinestLKImport;
  var K = node ? require('./lk-link.js') : root.MinestLKLink;
  var N = factory(M, IM, K);
  if (node) module.exports = N; else root.MinestLKLanes = N;
})(typeof window !== 'undefined' ? window : this, function (M, IM, K) {
  'use strict';

  var MAX_TEXT = 6000, MAX_CONTEXT = 1500, MAX_LINK = 7000;
  var SLOW = { gap: 30 * 60000, calls: 2, pairs: 24, backlog: 20 };

  function flat(s) { return String(s || '').replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1').replace(/[#*`>_]/g, '').replace(/\s+/g, ' ').trim(); }
  function clipText(s, n) { s = M.normalizeText(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  // a title from the words themselves: the first sentence, cut at a word
  function titleOf(text) {
    var t = flat(String(text || '').split('\n').filter(function (l) { return l.trim(); })[0] || '');
    var m = /^(.{6,}?[。！？!?]|.{6,}?\.(?=\s|$))/.exec(t);
    if (m) t = m[1].replace(/[。！？!?.]+$/, '');
    if (t.length > 60) { var cut = t.lastIndexOf(' ', 60); t = t.slice(0, cut > 30 ? cut : 60).replace(/[，,、；;：:\s]+$/, '') + '…'; }
    return t;
  }
  function stamp(t) { var d = new Date(t), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }

  /* payload: { text (what was decided, as it was said), context (the question before it), role: 'assistant' | 'user',
               title (optional), at, from (default 'minest-ai-chat') }
     → { ok: true, source, decision, existed } · { ok: false, code, error } */
  function capture(store, payload, opts) {
    opts = opts || {};
    payload = payload || {};
    var now = opts.now || Date.now;
    var text = clipText(payload.text, MAX_TEXT), context = clipText(payload.context, MAX_CONTEXT);
    if (flat(text).length < 4) return Promise.resolve({ ok: false, code: 'invalid', error: '没有可以记下来的内容' });
    var title = (flat(payload.title).slice(0, 80) || titleOf(text)) || '一个决定';
    var role = payload.role === 'user' ? 'user' : 'assistant', from = String(payload.from || 'minest-ai-chat').slice(0, 40), at = +payload.at || now();
    var said = (context ? '问：' + context + '\n\n' : '') + (role === 'user' ? '我：' : 'Minest AI：') + text;
    var prepared = { kind: 'chat', title: ('对话 · ' + title).slice(0, 200), text: said, origin: { module: from, role: role, at: at } };
    return IM.importAll(store, [{ prepared: prepared }], { via: 'fast-lane' }).then(function (rep) {
      var src = rep.added[0] || (rep.duplicates[0] && rep.duplicates[0].source);
      if (!src) return { ok: false, code: 'source', error: rep.errors[0] || '原话没有保存成功' };
      return store.list('decision').then(function (all) {
        // the same words recorded before: that decision is the record, nothing is written twice
        var same = all.filter(function (d) { return (d.sourceIds || []).indexOf(src.id) >= 0; })[0];
        if (same) return { ok: true, source: src, decision: same, existed: true };
        var id = M.decisionId(title), name = title;
        if (all.some(function (d) { return d.id === id; })) { name = (title.slice(0, 60) + ' · ' + stamp(at)); id = M.decisionId(name); }
        var doc = { id: id, title: name, state: 'Proposed', requirement: context, options: [], decision: clipText(text, 2000), reasons: [], openQuestions: [], sourceIds: [src.id], capturedFrom: from };
        return store.put('decision', doc, { baseRev: 0, reason: '从 Minest AI 对话记为决定', source: 'fast-lane:' + from }).then(function (w) {
          if (!w.ok) return { ok: false, code: w.code, error: w.error, source: src };
          return { ok: true, source: src, decision: w.doc, existed: false };
        });
      });
    });
  }

  // a capture as the end of a link: #capture=<url-encoded JSON>; long texts are cut so the link stays usable
  function encode(payload) {
    var p = { text: clipText(payload && payload.text, MAX_TEXT), context: clipText(payload && payload.context, MAX_CONTEXT), role: payload && payload.role === 'user' ? 'user' : 'assistant', at: (payload && +payload.at) || Date.now() };
    if (payload && payload.title) p.title = String(payload.title).slice(0, 80);
    var enc = encodeURIComponent(JSON.stringify(p));
    while (enc.length > MAX_LINK && p.text.length > 200) {
      p.text = p.text.slice(0, Math.floor(p.text.length * 0.8)) + '…'; p.context = p.context.slice(0, 300); p.cut = true;
      enc = encodeURIComponent(JSON.stringify(p));
    }
    return 'capture=' + enc;
  }
  function decode(hash) {
    var m = /(?:^|[#&])capture=([^&]+)/.exec(String(hash || ''));
    if (!m) return null;
    try {
      var p = JSON.parse(decodeURIComponent(m[1]));
      if (!p || typeof p.text !== 'string' || !p.text.trim()) return null;
      return { text: p.text, context: typeof p.context === 'string' ? p.context : '', role: p.role === 'user' ? 'user' : 'assistant', title: typeof p.title === 'string' ? p.title : '', at: +p.at || 0, cut: !!p.cut };
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ Slow Lane
  // what the knowledge looks like now: it changes whenever a node is added or edited
  function signature(nodes) { return M.hash((nodes || []).map(function (n) { return n.id + '@' + n.rev; }).sort().join(',')) + ':' + (nodes || []).length; }

  /* state: { at, sig } of the last run on this device (null: never) → { due, why, sig, engine }
     why: 'off' | 'few' | 'backlog' | 'unchanged' | 'recent' | 'changed' */
  function slowPlan(store, state, opts) {
    opts = opts || {};
    var now = (opts.now || Date.now)();
    return Promise.all([store.permissions(), store.list('page'), store.list('decision'), store.list('insight'), store.list('relation')]).then(function (r) {
      var perms = r[0], nodes = K.linkable(r[1], r[2], r[3]), sig = signature(nodes);
      var engine = !opts.local && perms.allowAI && opts.transport ? 'cloud' : 'local';
      var out = function (due, why) { return { due: due, why: why, sig: sig, engine: engine }; };
      if (perms.autoLink === false) return out(false, 'off');
      if (nodes.length < 2) return out(false, 'few');
      if (K.pendingCount(r[4]) >= SLOW.backlog) return out(false, 'backlog');
      if (state && state.sig === sig) return out(false, 'unchanged');
      if (state && now - (state.at || 0) < SLOW.gap) return out(false, 'recent');
      return out(true, 'changed');
    });
  }
  /* one quiet run. opts: { transport, local (the engine the user chose), signal, now }
     → { ran, why, engine, sig, rep (see MinestLKLink.suggest) } */
  function slowRun(store, state, opts) {
    opts = opts || {};
    return slowPlan(store, state, opts).then(function (plan) {
      if (!plan.due) return { ran: false, why: plan.why, engine: plan.engine, sig: plan.sig };
      return K.suggest(store, { transport: opts.transport, local: plan.engine === 'local', signal: opts.signal, now: opts.now, auto: true, maxCalls: SLOW.calls, max: SLOW.pairs }).then(function (rep) {
        return { ran: true, why: plan.why, engine: plan.engine, sig: plan.sig, rep: rep };
      });
    });
  }

  return { SLOW: SLOW, capture: capture, encode: encode, decode: decode, titleOf: titleOf, signature: signature, slowPlan: slowPlan, slowRun: slowRun };
});
