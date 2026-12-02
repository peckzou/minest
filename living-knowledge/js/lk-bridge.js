/* Minest 个人知识库 5.0 · 生态互通桥 (window.MinestLKBridge; also a Node module for tests)
   Bidirectional bridge connecting:
     1. Search 5 卡 / Cognitive Toolkit (localStorage `minest.lab.kw.*` + `minest.toolkit.meta` + `/toolkit.html`)
     2. Minest Knowledge & Kanban Boards (`minest.knowledge.v1` + `minest_boards` + `/tools/knowledge/frameworks/*.json`)
     3. 个人知识库 5.0 (`MinestLKStore`, gated through `MinestLKModel.planWrite`) */
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var M = node ? require('./lk-model.js') : root.MinestLKModel;
  var B = factory(M, root);
  if (node) module.exports = B; else root.MinestLKBridge = B;
})(typeof window !== 'undefined' ? window : globalThis, function (M, root) {
  'use strict';
  var TK_PFX = 'minest.lab.kw.';
  var TK_META = 'minest.toolkit.meta';
  var KN_KEY = 'minest.knowledge.v1';
  var BOARD_KEYS = ['focusboard_boards_v7_2', 'minest_boards', 'focusboard_boards_v3'];

  var KR_TO_LK = {
    'belongs-to': 'part_of', related: 'related', supports: 'supports',
    refutes: 'contradicts', influences: 'derived_from', 'applies-to': 'applied_to',
    illustrates: 'related', 'leads-to': 'evolved_from'
  };
  var LK_TO_KR = {
    part_of: 'belongs-to', topic_point: 'belongs-to', related: 'related',
    supports: 'supports', contradicts: 'refutes', derived_from: 'influences',
    applied_to: 'applies-to', evolved_from: 'leads-to', person_event: 'related', project_decision: 'applies-to'
  };

  function defaultStorage() {
    if (typeof localStorage !== 'undefined') return localStorage;
    return null;
  }
  function sGet(st, k) {
    try { return st ? st.getItem(k) : null; } catch (e) { return null; }
  }
  function sSet(st, k, v) {
    try { if (st) st.setItem(k, v); } catch (e) {}
  }
  function sKeys(st) {
    var out = [];
    if (!st) return out;
    try {
      if (typeof st.length === 'number' && typeof st.key === 'function') {
        for (var i = 0; i < st.length; i++) { var k = st.key(i); if (k) out.push(k); }
      } else {
        Object.keys(st).forEach(function (k) { out.push(k); });
      }
    } catch (e) {}
    return out;
  }
  function jParse(s, fb) { try { var v = JSON.parse(s || 'null'); return v == null ? fb : v; } catch (e) { return fb; } }
  function rid(seed) { return M.hash(String(seed || Date.now() + Math.random())).slice(0, 12); }

  function readBoards(st) {
    for (var i = 0; i < BOARD_KEYS.length; i++) {
      var v = jParse(sGet(st, BOARD_KEYS[i]), null);
      if (Array.isArray(v) && v.length) return v;
      if (v && Array.isArray(v.boards) && v.boards.length) return v.boards;
    }
    return [];
  }
  function readKnowledgeV1(st) {
    var v = jParse(sGet(st, KN_KEY), null);
    if (v && typeof v === 'object') return { h: v.h || {}, off: v.off || {}, o: v.o || {}, m: v.m || {}, t: v.t || {}, x: v.x || {} };
    return { h: {}, off: {}, o: {}, m: {}, t: {}, x: {} };
  }

  /* Inspects what exists in Search 5 卡 and Minest Knowledge on this device */
  function status(opts) {
    var st = (opts && opts.storage) || defaultStorage();
    var keys = sKeys(st);
    var tk = { objects: 0, concepts: 0, relations: 0, modelRuns: 0, labRuns: 0, titles: [] };
    keys.forEach(function (k) {
      if (k.indexOf(TK_PFX) !== 0) return;
      var sub = k.slice(TK_PFX.length);
      if (sub.indexOf('ko:') === 0) {
        var o = jParse(sGet(st, k), null);
        if (o && o.title) { tk.objects++; if (tk.titles.length < 5) tk.titles.push({ id: o.id, title: o.title }); }
      } else if (sub.indexOf('cc:') === 0) tk.concepts++;
      else if (sub.indexOf('kr:') === 0) tk.relations++;
      else if (sub.indexOf('mr:') === 0) tk.modelRuns++;
      else if (sub.indexOf('mi:run:') === 0) tk.labRuns++;
    });
    var boards = readBoards(st), cardCount = 0;
    boards.forEach(function (b) {
      (b.columns || []).forEach(function (col) {
        (col.cards || []).forEach(function (c) {
          if (c && c.title) cardCount += 1 + (Array.isArray(c.stack) ? c.stack.length : 0);
        });
      });
    });
    var kn = readKnowledgeV1(st);
    var courses = Object.keys(kn.x || {}).filter(function (k) { return k.indexOf('kn:course:') === 0 && kn.x[k] && kn.x[k].v; });
    var headings = Object.keys(kn.h || {}).filter(function (k) { return kn.h[k] && kn.h[k].on; }).length;
    return {
      search5: tk,
      knowledge: { boards: boards.length, cards: cardCount, courses: courses.length, headings: headings, boardTitles: boards.slice(0, 5).map(function (b) { return { id: b.id, title: b.title }; }) }
    };
  }

  // ------------------------------------------------------------------ 1. Search 5 卡 ⇄ 个人知识库
  function ccName(c) {
    if (!c || !c.labels) return '';
    return String(c.labels.zh || c.labels.en || '').trim();
  }
  function pullSearch5(store, opts) {
    opts = opts || {};
    var st = opts.storage || defaultStorage();
    var keys = sKeys(st);
    var kos = [], ccs = {}, krs = [], mrs = [];
    keys.forEach(function (k) {
      if (k.indexOf(TK_PFX) !== 0) return;
      var sub = k.slice(TK_PFX.length), val = jParse(sGet(st, k), null);
      if (!val) return;
      if (sub.indexOf('ko:') === 0) kos.push(val);
      else if (sub.indexOf('cc:') === 0) ccs[val.id] = val;
      else if (sub.indexOf('kr:') === 0) krs.push(val);
      else if (sub.indexOf('mr:') === 0) mrs.push(val);
    });
    var rep = { objects: kos.length, pages: 0, relations: 0, decisions: 0 };
    var ccPageMap = {};

    // 1. Import concepts (`cc:*`)
    var ccIds = Object.keys(ccs);
    return ccIds.reduce(function (chain, cid) {
      return chain.then(function () {
        var c = ccs[cid], title = ccName(c);
        if (!title) return;
        var pid = M.pageId(title);
        ccPageMap['cc:' + cid] = pid;
        var aliases = [];
        if (c.labels && c.labels.en && c.labels.en !== title) aliases.push(c.labels.en);
        (c.aliases || []).forEach(function (al) { if (al && al !== title && aliases.indexOf(al) < 0) aliases.push(al); });
        var defText = String(c.definition || '').trim();
        var srcP = defText ? (function () {
          var sid = 'src_tkcc_' + rid(cid);
          return store.get('source', sid).then(function (sc) {
            if (sc) return sid;
            return store.put('source', { id: sid, kind: 'note', title: 'Search 5 卡概念：' + title, text: defText, contentHash: M.hash(defText) }, { baseRev: 0, reason: '同步自 Search 5 卡概念' }).then(function () { return sid; });
          });
        })() : Promise.resolve('');
        return srcP.then(function (sid) {
          return store.get('page', pid).then(function (cur) {
            var tags = ((cur && cur.tags) || []).slice();
            if (tags.indexOf('Search5卡') < 0) tags.push('Search5卡');
            var claims = ((cur && cur.claims) || []).slice();
            if (defText && sid && !claims.some(function (x) { return x.text === defText; })) {
              claims.push({ id: 'cl_' + M.hash(pid + '|' + defText), text: defText, kind: 'definition', origin: 'verified', confidence: 0.85, sources: [{ sourceId: sid, quote: defText.slice(0, 180) }] });
            }
            var sids = ((cur && cur.sourceIds) || []).slice();
            if (sid && sids.indexOf(sid) < 0) sids.push(sid);
            var doc = Object.assign({}, cur || {}, {
              id: pid, title: cur ? cur.title : title,
              type: (cur && cur.type) || (c.kind === 'philosopher' ? 'person' : c.kind === 'theory' ? 'topic' : 'concept'),
              tags: tags,
              aliases: ((cur && cur.aliases) || []).concat(aliases.filter(function (a) { return !cur || (cur.aliases || []).indexOf(a) < 0; })),
              markdown: (cur && cur.markdown) || defText || ('同步自 Search 5 卡概念「' + title + '」。'),
              claims: claims
            });
            if (sids.length) doc.sourceIds = sids;
            return store.put('page', doc, { baseRev: cur ? cur.rev : 0, reason: '同步 Search 5 卡概念' }).then(function (w) {
              if (w && w.ok && !w.noop) rep.pages++;
            });
          });
        });
      });
    }, Promise.resolve()).then(function () {
      // 2. Import KnowledgeObjects (`ko:*`) and ModelRuns (`mr:*`)
      return kos.reduce(function (chain, ko) {
        return chain.then(function () {
          var title = String(ko.title || ko.original_input || '').trim().slice(0, 80);
          if (!title) return;
          var pid = M.pageId(title);
          ccPageMap['ko:' + ko.id] = pid;
          var bodyText = [ko.original_input || title].concat((ko.notes || []).map(function (n) { return typeof n === 'string' ? n : (n && n.text) || ''; })).filter(Boolean).join('\n\n');
          var sid = 'src_tkko_' + rid(ko.id);
          return store.get('source', sid).then(function (sc) {
            if (sc) return sid;
            return store.put('source', { id: sid, kind: 'note', title: 'Search 5 卡课题：' + title, text: bodyText, contentHash: M.hash(bodyText) }, { baseRev: 0, reason: '同步自 Search 5 卡课题' }).then(function () { return sid; });
          }).then(function (srcId) {
            return store.get('page', pid).then(function (cur) {
              var cLinks = (ko.concept_ids || []).map(function (cid) { return ccs[cid] ? '[[' + ccName(ccs[cid]) + ']]' : ''; }).filter(Boolean);
              var md = (cur && cur.markdown) || (bodyText + (cLinks.length ? '\n\n关联概念：' + cLinks.join(' · ') : ''));
              var tags = ((cur && cur.tags) || []).slice();
              if (tags.indexOf('Search5卡') < 0) tags.push('Search5卡');
              var sids = ((cur && cur.sourceIds) || []).slice();
              if (sids.indexOf(srcId) < 0) sids.push(srcId);
              var doc = Object.assign({}, cur || {}, { id: pid, title: cur ? cur.title : title, type: (cur && cur.type) || 'topic', tags: tags, markdown: md, sourceIds: sids, claims: (cur && cur.claims) || [] });
              return store.put('page', doc, { baseRev: cur ? cur.rev : 0, reason: '同步 Search 5 卡知识对象' }).then(function (w) { if (w && w.ok && !w.noop) rep.pages++; });
            });
          });
        });
      }, Promise.resolve());
    }).then(function () {
      // 3. Import model runs (`mr:*`) as Proposed Decisions when they carry conclusions
      return mrs.slice(0, 20).reduce(function (chain, mr) {
        return chain.then(function () {
          var ko = kos.filter(function (x) { return x.id === mr.ko; })[0];
          var summary = typeof mr.result === 'string' ? mr.result : (mr.result && (mr.result.summary || mr.result.conclusion || JSON.stringify(mr.result).slice(0, 240))) || '';
          if (!summary) return;
          var did = 'dc_tkmr_' + rid(mr.id);
          return store.get('decision', did).then(function (cur) {
            if (cur) return;
            return store.put('decision', {
              id: did, title: (ko ? ko.title + ' · ' : '') + '思维模型推演（' + (mr.model_id || 'model') + '）',
              state: 'Proposed', requirement: ko ? ko.original_input : '', decision: summary.slice(0, 300),
              reasons: ['来自 Search 5 卡思维模型卡推演记录']
            }, { baseRev: 0, reason: '同步自 Search 5 卡思维模型运行' }).then(function (w) { if (w && w.ok) rep.decisions++; });
          });
        });
      }, Promise.resolve());
    }).then(function () {
      // 4. Import relations (`kr:*`)
      return krs.reduce(function (chain, kr) {
        return chain.then(function () {
          var fromId = ccPageMap[kr.from], toId = ccPageMap[kr.to];
          if (!fromId || !toId || fromId === toId) return;
          var lType = KR_TO_LK[kr.type] || 'related';
          var isUser = kr.provenance === 'user' || kr.provenance === 'ai-accepted';
          var rid0 = M.relationId(fromId, lType, toId);
          return store.get('relation', rid0).then(function (cur) {
            if (cur) return;
            var doc = {
              id: rid0, from: fromId, to: toId, type: lType,
              origin: isUser ? 'user' : 'ai_inferred',
              status: isUser ? 'confirmed' : 'suggested',
              confidence: isUser ? 0.9 : 0.72,
              explanation: kr.note || ('同步自 Search 5 卡关系（' + kr.type + '）')
            };
            if (isUser) doc.decidedAt = Date.now();
            return store.put('relation', doc, isUser ? { baseRev: 0, reason: '同步 Search 5 卡关系' } : { actor: { type: 'agent', id: 'bridge' }, baseRev: 0, reason: '同步 Search 5 卡建议关系' })
              .then(function (w) { if (w && w.ok && !w.noop) rep.relations++; });
          });
        });
      }, Promise.resolve());
    }).then(function () { return rep; });
  }

  /* Exports 个人知识库 pages & relations (or a focused Concept Forge run) into Search 5 卡 (`minest.lab.kw.*`) */
  function pushSearch5(store, opts) {
    opts = opts || {};
    var st = opts.storage || defaultStorage();
    var meta = jParse(sGet(st, TK_META), {});
    var writeTK = function (k, val) {
      sSet(st, TK_PFX + k, JSON.stringify(val));
      meta[k] = Date.now();
    };
    return Promise.all([store.list('page'), store.list('relation'), store.list('decision')]).then(function (r) {
      var pages = r[0].filter(function (p) { return p.state !== 'Superseded'; });
      var rels = r[1].filter(function (x) { return M.relationStatus(x) === 'confirmed'; });
      var decs = r[2];
      var koTitle = opts.title || '个人知识库 5.0 导出星图';
      var koInput = opts.input || ('包含 ' + pages.length + ' 个知识概念与 ' + rels.length + ' 条关联');
      var koId = opts.koId || ('lk_' + rid(koTitle));
      var now = Date.now();
      var pageToCc = {}, cIds = [], writtenConcepts = 0, writtenRels = 0;

      pages.slice(0, 60).forEach(function (p) {
        var cid = 'lkc_' + rid(p.id);
        pageToCc[p.id] = cid;
        cIds.push(cid);
        var enAlias = (p.aliases || []).filter(function (a) { return /^[A-Za-z0-9\s-]+$/.test(a); })[0] || '';
        var defClaim = (p.claims || [])[0];
        writeTK('cc:' + cid, {
          id: cid,
          labels: { zh: p.title, en: enAlias || p.title },
          aliases: p.aliases || [],
          kind: p.type === 'person' ? 'philosopher' : p.type === 'topic' ? 'theory' : 'concept',
          definition: defClaim ? defClaim.text : String(p.markdown || '').slice(0, 240),
          broader_ids: [],
          origin: 'user',
          provenance: 'user',
          created_at: p.createdAt || now
        });
        writtenConcepts++;
      });

      var mrIds = [];
      if (opts.forgeRun) {
        var mrid = 'lkmr_' + rid(koId + '|' + opts.forgeRun.toolId + '|' + now);
        mrIds.push(mrid);
        writeTK('mr:' + mrid, {
          id: mrid, ko: koId, model_id: opts.forgeRun.toolId,
          inputs: opts.forgeRun.inputs || {},
          result: { summary: opts.forgeRun.conclusion, action: opts.forgeRun.actionStep },
          at: now, updated_at: now
        });
      }

      writeTK('ko:' + koId, {
        id: koId, title: koTitle, original_input: koInput, content_type: 'concept',
        root_concept: cIds[0] || null, placement: null, concept_ids: cIds,
        framework_instance_ids: [], model_run_ids: mrIds, lab_run_ids: [],
        sources: [],
        notes: decs.slice(0, 6).map(function (d) { return { kind: 'view', text: d.title + '：' + (d.decision || '') }; }),
        created_at: now, updated_at: now, version: 1
      });

      rels.slice(0, 100).forEach(function (rel) {
        var fc = pageToCc[rel.from], tc = pageToCc[rel.to];
        if (!fc || !tc) return;
        var krid = 'lkkr_' + rid(rel.id);
        writeTK('kr:' + krid, {
          id: krid, from: 'cc:' + fc, to: 'cc:' + tc,
          type: LK_TO_KR[rel.type] || 'related',
          note: rel.explanation || '', provenance: 'user',
          source_ref: null, review: null, ko: koId,
          created_at: rel.createdAt || now, updated_at: now
        });
        writtenRels++;
      });

      sSet(st, TK_META, JSON.stringify(meta));
      return { ok: true, koId: koId, concepts: writtenConcepts, relations: writtenRels, url: '/toolkit.html#ko=' + encodeURIComponent(koId) };
    });
  }

  // ------------------------------------------------------------------ 2. Minest Knowledge & 黄金框架库 ⇄ 个人知识库
  function pullKnowledge(store, opts) {
    opts = opts || {};
    var st = opts.storage || defaultStorage();
    var boards = readBoards(st), kn = readKnowledgeV1(st);
    var rep = { boards: 0, pages: 0, relations: 0, courses: 0 };

    var targetBoards = opts.boardId ? boards.filter(function (b) { return b.id === opts.boardId; }) : boards.slice(0, 4);
    return targetBoards.reduce(function (chain, b) {
      return chain.then(function () {
        if (!b || !b.title || (kn.off[b.id] && kn.off[b.id].on)) return;
        rep.boards++;
        var bPid = M.pageId(b.title);
        return store.get('page', bPid).then(function (curB) {
          var bDoc = Object.assign({}, curB || {}, {
            id: bPid, title: curB ? curB.title : b.title, type: 'topic',
            tags: ((curB && curB.tags) || []).concat((curB && (curB.tags || []).indexOf('Minest看板') >= 0) ? [] : ['Minest看板']),
            markdown: (curB && curB.markdown) || ('同步自 Minest Knowledge 看板《' + b.title + '》。'),
            claims: (curB && curB.claims) || []
          });
          return store.put('page', bDoc, { baseRev: curB ? curB.rev : 0, reason: '同步 Minest 看板总览' });
        }).then(function () {
          var cards = [];
          (b.columns || []).forEach(function (col) {
            (col.cards || []).slice(0, 20).forEach(function (c) {
              if (c && (c.titleZh || c.title)) cards.push({ col: col.title, c: c });
            });
          });
          return cards.slice(0, 30).reduce(function (cChain, item) {
            return cChain.then(function () {
              var c = item.c, cTitle = String(c.titleZh || c.title || '').trim().slice(0, 80);
              if (!cTitle) return;
              var cPid = M.pageId(cTitle), desc = String(c.meaning || c.desc || cTitle).trim();
              var sid = 'src_knb_' + rid(b.id + '|' + c.id);
              return store.get('source', sid).then(function (sc) {
                if (sc) return sid;
                return store.put('source', { id: sid, kind: 'card', title: b.title + ' · ' + cTitle, text: desc, contentHash: M.hash(desc) }, { baseRev: 0, reason: '同步看板卡片来源' }).then(function () { return sid; });
              }).then(function (srcId) {
                return store.get('page', cPid).then(function (curC) {
                  var claims = ((curC && curC.claims) || []).slice();
                  var firstLine = desc.split('\n')[0].trim().slice(0, 240);
                  if (firstLine.length >= 6 && !claims.some(function (x) { return x.text === firstLine; })) {
                    claims.push({ id: 'cl_' + M.hash(cPid + '|' + firstLine), text: firstLine, kind: 'definition', origin: 'verified', confidence: 0.85, sources: [{ sourceId: srcId, quote: firstLine.slice(0, 180) }] });
                  }
                  var sids = ((curC && curC.sourceIds) || []).slice();
                  if (sids.indexOf(srcId) < 0) sids.push(srcId);
                  var aliases = ((curC && curC.aliases) || []).slice();
                  if (c.title && c.title !== cTitle && aliases.indexOf(c.title) < 0) aliases.push(c.title);
                  var isHead = !!(kn.h[c.id] && kn.h[c.id].on);
                  var doc = Object.assign({}, curC || {}, {
                    id: cPid, title: curC ? curC.title : cTitle, type: isHead ? 'topic' : 'concept',
                    tags: ((curC && curC.tags) || []).concat((curC && (curC.tags || []).indexOf('Minest看板') >= 0) ? [] : ['Minest看板']),
                    aliases: aliases, markdown: (curC && curC.markdown) || (firstLine + '\n\n所属看板：[[' + b.title + ']]'),
                    sourceIds: sids, claims: claims
                  });
                  return store.put('page', doc, { baseRev: curC ? curC.rev : 0, reason: '同步 Minest 看板卡片' }).then(function (w) {
                    if (w && w.ok && !w.noop) rep.pages++;
                    var rid0 = M.relationId(cPid, 'part_of', bPid);
                    return store.get('relation', rid0).then(function (curR) {
                      if (curR) return;
                      return store.put('relation', { id: rid0, from: cPid, to: bPid, type: 'part_of', origin: 'user', status: 'confirmed', decidedAt: Date.now(), explanation: '看板《' + b.title + '》下的卡片' }, { baseRev: 0, reason: '同步看板层级' })
                        .then(function (wr) { if (wr && wr.ok) rep.relations++; });
                    });
                  });
                });
              });
            });
          }, Promise.resolve());
        });
      });
    }, Promise.resolve()).then(function () {
      // Also import `kn:course:*` stored in `minest.knowledge.v1.x`
      var courseKeys = Object.keys(kn.x || {}).filter(function (k) { return k.indexOf('kn:course:') === 0 && kn.x[k] && kn.x[k].v && k !== 'kn:course:personal-kb'; });
      return courseKeys.slice(0, 4).reduce(function (chain, ck) {
        return chain.then(function () {
          var crs = kn.x[ck].v; if (!crs || !Array.isArray(crs.subjects)) return;
          rep.courses++;
          return crs.subjects.reduce(function (sChain, subj) {
            return sChain.then(function () {
              var sTitle = String(subj.title || '').trim(); if (!sTitle) return;
              var sPid = M.pageId(sTitle);
              return store.get('page', sPid).then(function (curS) {
                if (curS) return;
                return store.put('page', { id: sPid, title: sTitle, type: 'topic', tags: ['Knowledge课程'], markdown: subj.desc || sTitle, claims: [] }, { baseRev: 0, reason: '同步 Knowledge 课程科目' })
                  .then(function () { rep.pages++; });
              }).then(function () {
                return (subj.items || []).slice(0, 15).reduce(function (iChain, it) {
                  return iChain.then(function () {
                    var iTitle = String(it.title || '').trim(); if (!iTitle) return;
                    var iPid = M.pageId(iTitle), txt = String(it.desc || iTitle).trim();
                    var sid = 'src_knc_' + rid(ck + '|' + it.id);
                    return store.put('source', { id: sid, kind: 'note', title: sTitle + ' · ' + iTitle, text: txt, contentHash: M.hash(txt) }, { baseRev: 0, reason: '同步 Knowledge 课程条目' }).then(null, function () {})
                      .then(function () {
                        return store.get('page', iPid).then(function (curI) {
                          if (curI) return;
                          return store.put('page', { id: iPid, title: iTitle, type: 'concept', tags: ['Knowledge课程', '主题:' + sTitle], sourceIds: [sid], markdown: txt + '\n\n所属科目：[[' + sTitle + ']]',
                            claims: [{ id: 'cl_' + M.hash(iPid + '|' + txt), text: txt, kind: 'definition', origin: 'verified', confidence: 0.85, sources: [{ sourceId: sid, quote: txt.slice(0, 180) }] }] },
                            { baseRev: 0, reason: '同步 Knowledge 课程概念' }).then(function (w) { if (w && w.ok) rep.pages++; });
                        });
                      });
                  });
                }, Promise.resolve());
              });
            });
          }, Promise.resolve());
        });
      }, Promise.resolve());
    }).then(function () { return rep; });
  }

  /* Imports a Minest Golden Framework Collection JSON (`minest.framework-collection/1`) into 个人知识库 */
  function importFrameworkCollection(store, colJson) {
    if (!colJson || !Array.isArray(colJson.frameworks)) return Promise.resolve({ ok: false, pages: 0, relations: 0 });
    var rep = { ok: true, pages: 0, relations: 0, frameworks: 0 };
    return colJson.frameworks.slice(0, 8).reduce(function (chain, fw) {
      return chain.then(function () {
        if (!fw || !fw.name) return;
        rep.frameworks++;
        var fwTitle = String(fw.name).trim(), fwPid = M.pageId(fwTitle);
        var fwText = fwTitle + '\n\n' + (fw.summary || '') + '\n\n' + (fw.concepts || []).map(function (c) { return '- ' + c.name + '：' + (c.summary || ''); }).join('\n');
        var sid = 'src_fw_' + rid(fw.id || fwTitle);
        return store.get('source', sid).then(function (sc) {
          if (sc) return sid;
          return store.put('source', { id: sid, kind: 'note', title: '黄金框架 · ' + fwTitle, text: fwText, contentHash: M.hash(fwText) }, { baseRev: 0, reason: '导入 Minest 黄金知识框架' }).then(function () { return sid; });
        }).then(function (srcId) {
          return store.get('page', fwPid).then(function (curF) {
            var doc = Object.assign({}, curF || {}, {
              id: fwPid, title: curF ? curF.title : fwTitle, type: 'topic',
              tags: ['黄金框架', '集合:' + (colJson.title || colJson.collection || 'Frameworks')],
              sourceIds: [srcId],
              markdown: (fw.summary || fwTitle) + '\n\n## 核心维度\n\n' + (fw.concepts || []).map(function (c) { return '- [[' + c.name + ']]：' + (c.summary || ''); }).join('\n'),
              claims: fw.summary ? [{ id: 'cl_' + M.hash(fwPid + '|' + fw.summary), text: fw.summary, kind: 'definition', origin: 'verified', confidence: 0.9, sources: [{ sourceId: srcId, quote: fw.summary.slice(0, 180) }] }] : []
            });
            return store.put('page', doc, { baseRev: curF ? curF.rev : 0, reason: '导入黄金框架主页' }).then(function (w) { if (w && w.ok && !w.noop) rep.pages++; });
          }).then(function () {
            return (fw.concepts || []).slice(0, 10).reduce(function (cChain, c) {
              return cChain.then(function () {
                var cTitle = String(c.name || '').trim(); if (!cTitle) return;
                var cPid = M.pageId(cTitle), cSum = String(c.summary || cTitle).trim();
                return store.get('page', cPid).then(function (curC) {
                  if (!curC) {
                    return store.put('page', {
                      id: cPid, title: cTitle, type: 'concept', tags: ['黄金框架', '主题:' + fwTitle], sourceIds: [srcId],
                      aliases: c.myName && c.myName !== cTitle ? [c.myName] : [],
                      markdown: cSum + '\n\n所属框架：[[' + fwTitle + ']]',
                      claims: [{ id: 'cl_' + M.hash(cPid + '|' + cSum), text: cSum, kind: 'definition', origin: 'verified', confidence: 0.88, sources: [{ sourceId: srcId, quote: cSum.slice(0, 180) }] }]
                    }, { baseRev: 0, reason: '导入框架概念' }).then(function (w) { if (w && w.ok) rep.pages++; });
                  }
                }).then(function () {
                  var rid0 = M.relationId(cPid, 'part_of', fwPid);
                  return store.get('relation', rid0).then(function (curR) {
                    if (curR) return;
                    return store.put('relation', { id: rid0, from: cPid, to: fwPid, type: 'part_of', origin: 'user', status: 'confirmed', decidedAt: Date.now(), explanation: '属于框架《' + fwTitle + '》' }, { baseRev: 0, reason: '导入框架层级' })
                      .then(function (wr) { if (wr && wr.ok) rep.relations++; });
                  });
                });
              });
            }, Promise.resolve());
          });
        });
      });
    }, Promise.resolve()).then(function () { return rep; });
  }

  /* Pushes organised 个人知识库 clusters & pages into `minest.knowledge.v1` (`kn:course:personal-kb`) so MinestWiki/Hub sees them */
  function pushKnowledge(store, enginesMod, opts) {
    opts = opts || {};
    var st = opts.storage || defaultStorage();
    return Promise.all([store.list('page'), store.list('relation'), store.list('source')]).then(function (r) {
      var pages = r[0].filter(function (p) { return p.state !== 'Superseded'; });
      var cl = enginesMod && enginesMod.clusters ? enginesMod.clusters({ pages: pages, relations: r[1], sources: r[2] }) : { groups: [], alone: pages };
      var byId = {}; pages.forEach(function (p) { byId[p.id] = p; });
      var subjects = cl.groups.map(function (g, i) {
        return {
          id: 'subj-' + i,
          title: g.name,
          desc: g.pages.length + ' 个关联概念',
          items: g.ids.map(function (id) {
            var p = byId[id];
            return { id: id, title: p.title, desc: ((p.claims || [])[0] && p.claims[0].text) || String(p.markdown || '').slice(0, 200) };
          })
        };
      });
      if (!subjects.length && pages.length) {
        subjects.push({
          id: 'subj-all', title: '全部知识页', desc: pages.length + ' 页',
          items: pages.slice(0, 40).map(function (p) { return { id: p.id, title: p.title, desc: ((p.claims || [])[0] && p.claims[0].text) || String(p.markdown || '').slice(0, 200) }; })
        });
      }
      var course = {
        format: 'minest.knowledge/1', id: 'personal-kb', subject: '个人知识库 5.0', template: 'course',
        portal: { title: '个人知识库 5.0', intro: '由个人知识库八引擎自动整理的主题课程结构。' },
        subjects: subjects
      };
      var kn = readKnowledgeV1(st);
      kn.x['kn:course:personal-kb'] = { v: course, t: Date.now() };
      sSet(st, KN_KEY, JSON.stringify(kn));
      if (root && root.MinestKnowledge && root.MinestKnowledge._mergeCloud) {
        try { root.MinestKnowledge._mergeCloud(kn); } catch (e) {}
      }
      return { ok: true, subjects: subjects.length, items: pages.length };
    });
  }

  function openSearch5(opts) {
    opts = opts || {};
    try {
      if (root.parent && root.parent !== root && root.parent.MinestToolkitHost && root.parent.MinestToolkitHost.open) {
        root.parent.MinestToolkitHost.open({ objectId: opts.koId, card: opts.card, input: opts.input });
        return true;
      }
    } catch (e) {}
    var hash = [];
    if (opts.koId) hash.push('ko=' + encodeURIComponent(opts.koId));
    if (opts.card) hash.push('card=' + encodeURIComponent(opts.card));
    if (opts.input) hash.push('input=' + encodeURIComponent(opts.input));
    var url = '/toolkit.html' + (hash.length ? '#' + hash.join('&') : '');
    if (root && root.open) root.open(url, '_blank', 'noopener');
    return url;
  }

  return {
    status: status,
    pullSearch5: pullSearch5,
    pushSearch5: pushSearch5,
    pullKnowledge: pullKnowledge,
    importFrameworkCollection: importFrameworkCollection,
    pushKnowledge: pushKnowledge,
    openSearch5: openSearch5
  };
});
