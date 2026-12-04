/* Minest · Spatial Home — EC–6 Study Studio · the smart bulletin board (V1.0, Phase 1).
   "The Room Is the Interface. The Bulletin Board Is the Daily Learning Hub."

   Nothing here is a copy of Minest's data. Every piece on the board REFERENCES what already exists:
   · Daily 5 Anchor Charts  → cards of the EC–6 Anchor Charts board (MinestAI.boards()), one per subject per day.
                              Tap = MinestAI.openCard(id) (the card itself, not the Kanban home).
                              ✓ 掌握 = the card's own star rating set to 5 (MinestAI.rateCard, the same 1–5 stars the card
                              editor uses) + a history row here; ↶ puts the previous rating back. Nothing is deleted.
   · Today's Big Three      → real cards in the Kanban list you choose (auto: a list called To-do / Today / 今日 / 待办).
                              Typing writes the card title (MinestAI.patchCard), ☐ writes card.complete, a new task is a
                              new card at the top of that list with date = today (MinestAI.updateBoard). Each day keeps its
                              own three; earlier days stay in the list and in the record.
   · Today's Words          → a Kanban word list (the one CarPlay / GPT Study used last, or the one you choose). Swipe ←
                              = Known: `learned` in the GPT Study record (minest.gptstudy.v1), the same mark as
                              "✓ Mark Learned" on CarPlay. Swipe → = only the order changes (the next word comes up);
                              no mark is written. The word you stopped on is kept.
   · Countdown              → the exam date you set (default 2027-02-28), kept here.
   Kept here (this device, 'minest.ec6board.v1'): sources, the exam, today's picks, the mastery history, the Big Three
   card ids per date, the word order and position, the layout.
   The board shows itself two ways from the same layout: a flat board to work on (DOM, front-on, text in real inputs)
   and a live picture of it on the 3D cork (canvas texture). Text is never edited on the tilted 3D surface. */
(function (root) {
  'use strict';
  var THREE = root.THREE, KEY = 'minest.ec6board.v1', GKEY = 'minest.gptstudy.v1';

  /* ================================================================ helpers */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayNum(s) { var p = String(s).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plain(s) { return String(s || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*_`>|~]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function clip(s, n) { s = plain(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  var DEF = {
    v: 1, exam: { name: 'TExES Core Subjects EC–6', date: '2027-02-28' },
    src: { charts: null, todo: null, words: null },       // board id · {b, c} · list key 'b:<board>:<list>'
    picks: {}, skip: {}, mastered: [], opened: {},        // picks[date][subject] = cardId · skip[date][subject] = [ids]
    big3: {}, words: {}, layout: null, pins: []
  };
  function load() {
    var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    d = d && d.v === 1 ? d : JSON.parse(JSON.stringify(DEF));
    for (var k in DEF) if (d[k] === undefined) d[k] = JSON.parse(JSON.stringify(DEF[k]));
    return d;
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  /* keep a few weeks of day-keyed records (history of mastery is kept whole) */
  (function trim() {
    var keep = dayNum(today()) - 60;
    ['picks', 'skip', 'opened'].forEach(function (k) { Object.keys(S[k]).forEach(function (d) { if (dayNum(d) < keep) delete S[k][d]; }); });
  })();

  /* ================================================================ the Minest side (this page, or the standalone page's frame) */
  var HW = function () { var B = root.SpatialBridge; return B && B.hostWindow ? B.hostWindow() : root; };
  function AI() { var w = HW(); return w && w.MinestAI && w.MinestAI.boards ? w.MinestAI : null; }
  function boards() { var a = AI(); try { return a ? (a.boards() || []) : []; } catch (e) { return []; } }
  function boardById(id) { return boards().filter(function (b) { return b.id === id; })[0] || null; }
  function findCard(id) {
    var out = null;
    boards().some(function (b) { return (b.columns || []).some(function (c) { return (c.cards || []).some(function (k) { if (k.id === id) { out = { b: b, c: c, k: k }; return true; } return false; }); }); });
    return out;
  }

  /* ---------------------------------------------------------------- subjects */
  var SUBJECTS = [
    { id: 'ela', name: 'Language Arts', zh: '语言艺术', glyph: '📚', ink: '#2e4a6b', mark: 'M3 5.5c3-1.2 6-1.2 9 1 3-2.2 6-2.2 9-1v13c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6.5v13M5.5 9c1.6-.4 3.2-.2 4.5.5M5.5 12c1.6-.4 3.2-.2 4.5.5M14 9.5c1.3-.7 2.9-.9 4.5-.5M14 12.5c1.3-.7 2.9-.9 4.5-.5', re: /language\s*arts|\bela\b|英语语言|reading|writing/i },
    { id: 'math', name: 'Math', zh: '数学', glyph: '🔢', ink: '#7a2a2a', mark: 'M4 20.5h16.5L4 4zM7.5 17h4.6L7.5 12.4zM4 8h2M4 11.5h2M4 15h2M8 20.5v-2M11.5 20.5v-2M15 20.5v-2', re: /math/i },
    { id: 'sci', name: 'Science', zh: '科学', glyph: '🔬', ink: '#3f5f45', mark: 'M9 3h6M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.4-2.6L14 9.5V3M7 15h10M10.5 18a.6.6 0 1 0 0 .1M13.5 16.8a.5.5 0 1 0 0 .1', re: /science|科学/i },
    { id: 'ss', name: 'Social Studies', zh: '社会', glyph: '🗺️', ink: '#8a6a2a', mark: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c3.2 3 3.2 15 0 18M12 3c-3.2 3-3.2 15 0 18M4.5 7.5h15M4.5 16.5h15', re: /social\s*studies|社会|history|geograph/i },
    { id: 'other', name: 'Other', zh: '艺术 · 音乐 · 健康 · 体育', glyph: '🎨', ink: '#5e4466', mark: 'M9 18V5.5l11-2.2v12.5M9 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0zM20 15.8a3 3 0 1 1-6 0a3 3 0 1 1 6 0zM9 9.2l11-2.2', re: null }
  ];
  function subjectOf(col) { for (var i = 0; i < 4; i++) if (SUBJECTS[i].re.test(col.title || '')) return SUBJECTS[i].id; return 'other'; }
  function chartsScore(b) {
    var hit = {}; (b.columns || []).forEach(function (c) { var s = subjectOf(c); if (s !== 'other') hit[s] = 1; });
    return Object.keys(hit).length * 10 + (/anchor|ec\s*[-–]?\s*6/i.test(b.title || '') ? 5 : 0);
  }
  function chartsBoard() {
    if (S.src.charts) { var b = boardById(S.src.charts); if (b) return b; }
    var best = null, sc = 0; boards().forEach(function (b) { var v = chartsScore(b); if (v > sc) { sc = v; best = b; } });
    return sc >= 30 ? best : null;
  }
  function crossed(id) { return S.mastered.some(function (m) { return m.id === id && !m.undone; }); }
  function candidates(sub, b) {
    var day = today(), list = [];
    (b.columns || []).forEach(function (c) { if (subjectOf(c) !== sub) return; (c.cards || []).forEach(function (k) { list.push({ k: k, c: c }); }); });
    var skip = (S.skip[day] && S.skip[day][sub]) || [];
    return list.filter(function (x) { return !crossed(x.k.id) && (x.k.mastery || 1) < 5 && skip.indexOf(x.k.id) < 0; })
      .sort(function (a, z) {
        return ((a.k.mastery || 1) - (z.k.mastery || 1)) || ((a.k.lastReviewed || 0) - (z.k.lastReviewed || 0)) || (hash(day + a.k.id) - hash(day + z.k.id));
      });
  }
  /* today's chart for a subject: kept for the day once chosen */
  function pick(sub) {
    var b = chartsBoard(); if (!b) return null;
    var day = today(), P = S.picks[day] || (S.picks[day] = {}), id = P[sub], hit = id ? findCard(id) : null;
    if (hit && hit.b.id === b.id) return hit;
    var c = candidates(sub, b)[0]; if (!c) return null;
    P[sub] = c.k.id; save();
    return findCard(c.k.id);
  }
  function replace(sub) {
    var day = today(), P = S.picks[day] || (S.picks[day] = {}), K = S.skip[day] || (S.skip[day] = {});
    if (P[sub]) (K[sub] = K[sub] || []).push(P[sub]);
    delete P[sub]; save();
    return pick(sub);
  }
  function master(id) {
    var a = AI(), h = findCard(id); if (!a || !h) return false;
    S.mastered.push({ id: id, at: Date.now(), day: today(), prev: h.k.mastery || 1, title: h.k.title || '' }); save();
    a.rateCard(id, 5); return true;
  }
  function unmaster(id) {
    var a = AI(), m = null; for (var i = S.mastered.length - 1; i >= 0; i--) if (S.mastered[i].id === id && !S.mastered[i].undone) { m = S.mastered[i]; break; }
    if (!a || !m) return false;
    m.undone = Date.now(); save(); a.patchCard(id, { mastery: m.prev }); return true;
  }
  function opened(id) { var d = today(); (S.opened[d] = S.opened[d] || {})[id] = Date.now(); save(); }

  /* ---------------------------------------------------------------- Big Three */
  var TODO_RE = /to\s*-?\s*do|today|daily|big\s*three|今日|今天|待办|每日/i;
  function todoList() {
    if (S.src.todo) { var b = boardById(S.src.todo.b), c = b && (b.columns || []).filter(function (x) { return x.id === S.src.todo.c; })[0]; if (c) return { b: b, c: c }; }
    var out = null; boards().some(function (b) { return (b.columns || []).some(function (c) { if (TODO_RE.test(c.title || '')) { out = { b: b, c: c }; return true; } return false; }); });
    return out;
  }
  function big3() {
    var d = today(), ids = S.big3[d] || [null, null, null], L = todoList();
    return ids.map(function (id) { var h = id ? findCard(id) : null; return h ? h.k : null; }).concat([null, null, null]).slice(0, 3).map(function (k, i) { return { slot: i, card: k, list: L }; });
  }
  function setTask(slot, text) {
    text = String(text || '').trim(); var a = AI(), d = today(), ids = S.big3[d] || (S.big3[d] = [null, null, null]);
    var h = ids[slot] ? findCard(ids[slot]) : null;
    if (h) { if (!text) return; if (text !== h.k.title) a.patchCard(h.k.id, { title: text }); return; }
    if (!text) return;
    var L = todoList(); if (!a || !L) return 'nolist';
    var card = { id: 'ec6-' + d + '-' + uid(), title: text, desc: '', labels: [], complete: false, mastery: 1, createdAt: Date.now(), date: d, checklistItems: [], background: '#fbfaf7' };
    a.updateBoard(L.b.id, function (b) { return Object.assign({}, b, { columns: (b.columns || []).map(function (c) { return c.id === L.c.id ? Object.assign({}, c, { cards: [card].concat(c.cards || []) }) : c; }) }); });
    ids[slot] = card.id; save();
  }
  function toggleTask(slot) { var a = AI(), id = (S.big3[today()] || [])[slot], h = id ? findCard(id) : null; if (a && h) a.patchCard(id, { complete: !h.k.complete }); }
  function unlinkTask(slot) { var ids = S.big3[today()]; if (ids) { ids[slot] = null; save(); } }   // off today's three; the card stays in Kanban

  /* ---------------------------------------------------------------- Today's Words */
  function gs() { try { var d = JSON.parse(localStorage.getItem(GKEY) || 'null'); return d && d.lists ? d : null; } catch (e) { return null; } }
  function listByKey(key) {
    var m = /^b:(.+?):(.+)$/.exec(key || ''); if (!m) return null;
    var b = boardById(m[1]); if (!b) return null; var c = (b.columns || []).filter(function (x) { return x.id === m[2]; })[0];
    return c ? { b: b, c: c, key: key } : null;
  }
  function wordsList() {
    if (S.src.words) { var x = listByKey(S.src.words); if (x) return x; }
    var g = gs(), best = null, last = -1;                              // the list CarPlay / GPT Study used last
    if (g) Object.keys(g.lists).forEach(function (k) { var L = g.lists[k]; if ((L.last || 0) > last && listByKey(k)) { last = L.last || 0; best = k; } });
    if (best) return listByKey(best);
    var v = null;                                                       // never used on CarPlay yet: a vocabulary list
    boards().some(function (b) { if (!/vocab|word|词汇|单词/i.test(b.title || '')) return false; return (b.columns || []).some(function (c) { if ((c.cards || []).length) { v = 'b:' + b.id + ':' + c.id; return true; } return false; }); });
    return v ? listByKey(v) : null;
  }
  function wordState() {
    var L = wordsList(); if (!L) return null;
    var g = gs(), rec = g && g.lists[L.key], cards = (L.c.cards || []).filter(function (k) { return k && k.title; });
    var learned = function (id) { return !!(rec && rec.cards && rec.cards[id] && rec.cards[id].learned); };
    var W = S.words[L.key] || (S.words[L.key] = { order: [], cur: null, known: {} });
    var ids = cards.map(function (k) { return k.id; });
    W.order = W.order.filter(function (id) { return ids.indexOf(id) >= 0; });
    ids.forEach(function (id) { if (W.order.indexOf(id) < 0) W.order.push(id); });                  // new words go to the end
    var open = W.order.filter(function (id) { return !learned(id); });
    if (!W.cur || open.indexOf(W.cur) < 0) W.cur = open[0] || null;
    var byId = {}; cards.forEach(function (k) { byId[k.id] = k; });
    var knownToday = Object.keys(W.known || {}).filter(function (id) { return W.known[id] === today(); }).length;
    return { L: L, card: W.cur ? byId[W.cur] : null, left: open.length, total: cards.length, knownToday: knownToday, W: W, open: open };
  }
  function wordKnown() {
    var st = wordState(); if (!st || !st.card) return;
    var g = gs() || { version: 1, lists: {} }, L = g.lists[st.L.key];
    if (!L) L = g.lists[st.L.key] = { name: st.L.c.title || '', round: 1, rounds: [{ n: 1, start: Date.now(), passed: {} }], cards: {}, current: null, last: 0, history: [], nativeSeq: 0, mode: 'continue' };
    var c = L.cards[st.card.id] || (L.cards[st.card.id] = {});
    c.learned = 1; c.learnedAt = Date.now();
    L.history = L.history || []; L.history.push({ at: Date.now(), ev: 'learned', id: st.card.id, round: L.round, via: 'ec6-board' }); if (L.history.length > 400) L.history.splice(0, L.history.length - 400);
    try { localStorage.setItem(GKEY, JSON.stringify(g)); root.dispatchEvent(new Event('minest:cloud-dirty')); } catch (e) {}
    st.W.known = st.W.known || {}; st.W.known[st.card.id] = today();
    var i = st.open.indexOf(st.card.id); st.W.cur = st.open[i + 1] || st.open[0] || null; if (st.W.cur === st.card.id) st.W.cur = null;
    save();
  }
  function wordLater() {                                                  // order only: this word goes to the back
    var st = wordState(); if (!st || !st.card || st.open.length < 2) return;
    var W = st.W, id = st.card.id, i = st.open.indexOf(id), next = st.open[(i + 1) % st.open.length];
    W.order.splice(W.order.indexOf(id), 1); W.order.push(id); W.cur = next; save();
  }

  /* ---------------------------------------------------------------- countdown */
  function daysLeft() { return dayNum(S.exam.date) - dayNum(today()); }

  /* ================================================================ the layout (shared by the flat board and the 3D picture) */
  /* units: % of the cork area (x, y, w, h); z order = array order */
  /* 2026-12-02 (layout 2): the day's working pieces across the top, the five Anchor Chart posters standing along the bottom */
  function defaultLayout() {
    var L = [{ id: 'title', x: 2.5, y: 3, w: 38, h: 12 }, { id: 'progress', x: 43, y: 3, w: 24.5, h: 12 }, { id: 'countdown', x: 70.5, y: 3, w: 27, h: 21 }];
    L.push({ id: 'big3', x: 2.5, y: 18.5, w: 38, h: 27.5 });
    L.push({ id: 'words', x: 43, y: 18.5, w: 24.5, h: 27.5 });
    L.push({ id: 'note', x: 70.5, y: 27, w: 27, h: 19 });
    SUBJECTS.forEach(function (s, i) { L.push({ id: 'chart:' + s.id, x: 2.5 + i * 19.25, y: 50, w: 18, h: 47 }); });
    return L;
  }
  var LAYOUT_V = 2;
  function layout() {
    if (!S.layout) { S.layout = defaultLayout(); S.lv = LAYOUT_V; }
    if (S.lv !== LAYOUT_V) {                                   // once: the board's own pieces move to the new places; pinned cards and decorations stay where they were put
      var D = {}; defaultLayout().forEach(function (d) { D[d.id] = d; });
      S.layout.forEach(function (it) { var d = D[it.id]; if (d) { it.x = d.x; it.y = d.y; it.w = d.w; it.h = d.h; it.hidden = false; it.rot = 0; it.crop = null; } });
      S.lv = LAYOUT_V; save();
    }
    defaultLayout().forEach(function (d) { if (!S.layout.some(function (x) { return x.id === d.id; })) S.layout.push(d); });
    return S.layout;
  }

  /* ================================================================ the flat board (DOM) */
  var CSS = [
    '#sh-ec6{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:calc(10px + env(safe-area-inset-top)) 10px calc(10px + env(safe-area-inset-bottom));background:rgba(32,24,16,.38);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);opacity:0;transition:opacity .28s;font:13px/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;color:#2b2218}',
    '#sh-ec6.e6-on{opacity:1}',
    '#sh-ec6.e6-scroll{overflow:auto;align-items:flex-start;justify-content:flex-start}',
    '#sh-ec6 .e6-fit{flex:none;position:relative}',
    '#sh-ec6 .e6-frame{position:absolute;left:0;top:0;width:1100px;height:680px;transform-origin:0 0;padding:14px;box-sizing:border-box;border-radius:10px;background:linear-gradient(135deg,#7a4f2e,#5a3820 60%,#6b4428);box-shadow:0 24px 60px rgba(0,0,0,.45),inset 0 0 0 2px #8f633c,inset 0 0 0 5px #4a2e1a}',
    '#sh-ec6 .e6-cork{position:relative;width:100%;height:100%;border-radius:4px;overflow:hidden;background-color:#c9a273;background-image:radial-gradient(rgba(90,60,30,.22) 1px,transparent 1.4px),radial-gradient(rgba(255,240,210,.25) 1px,transparent 1.5px);background-size:7px 7px,11px 11px;background-position:0 0,3px 5px;box-shadow:inset 0 2px 10px rgba(0,0,0,.35)}',
    '#sh-ec6 .e6-bar{position:absolute;z-index:5;right:16px;top:-2px;transform:translateY(-100%);display:flex;gap:6px}',
    '#sh-ec6 .e6-bar button,#sh-ec6 .e6-tool{border:0;border-radius:10px;padding:6px 11px;font:600 12px/1.2 inherit;font-family:inherit;background:#f6ecd8;color:#3a2a1a;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.2)}',
    '#sh-ec6 .e6-bar button.e6-on{background:#2f6fd6;color:#fff}',
    '#sh-ec6 .e6-pc{position:absolute;box-sizing:border-box;touch-action:manipulation}',
    '#sh-ec6.e6-edit .e6-pc{outline:2px dashed rgba(47,111,214,.75);outline-offset:2px;cursor:grab;touch-action:none}',
    '#sh-ec6.e6-edit .e6-pc *{pointer-events:none}',
    '#sh-ec6.e6-edit .e6-pc .e6-rz,#sh-ec6.e6-edit .e6-pc .e6-x,#sh-ec6.e6-edit .e6-pc .e6-rot,#sh-ec6.e6-edit .e6-pc .e6-crop{pointer-events:auto}',
    '#sh-ec6 .e6-rz,#sh-ec6 .e6-x{display:none}',
    '#sh-ec6.e6-edit .e6-rz{display:block;position:absolute;right:-8px;bottom:-8px;width:18px;height:18px;border-radius:50%;background:#2f6fd6;border:2px solid #fff;cursor:nwse-resize;z-index:3}',
    '#sh-ec6.e6-edit .e6-x{display:block;position:absolute;right:-8px;top:-8px;width:20px;height:20px;border-radius:50%;background:#d9463e;color:#fff;border:2px solid #fff;font:700 11px/16px inherit;text-align:center;cursor:pointer;z-index:3}',
    '#sh-ec6 .e6-pin{position:absolute;left:50%;top:-6px;width:12px;height:12px;margin-left:-6px;border-radius:50%;box-shadow:0 2px 3px rgba(0,0,0,.35),inset -2px -2px 0 rgba(0,0,0,.18);z-index:2}',
    '#sh-ec6 .e6-paper{position:absolute;inset:0;border-radius:3px;background:#fbf6ea;box-shadow:0 3px 8px rgba(40,25,10,.35);overflow:hidden;display:flex;flex-direction:column}',
    /* title */
    '#sh-ec6 .e6-ttl{position:absolute;inset:0;display:flex;align-items:center;gap:10px;padding:0 14px;border-radius:4px;background:linear-gradient(180deg,#1d2b4f,#24386a);color:#f6ecd8;box-shadow:0 3px 8px rgba(0,0,0,.35)}',
    '#sh-ec6 .e6-ttl b{font:800 26px/1 Georgia,"Times New Roman",serif;letter-spacing:.04em}',
    '#sh-ec6 .e6-ttl span{font-size:13px;opacity:.75}',
    /* progress */
    '#sh-ec6 .e6-prog{position:absolute;inset:0;display:flex;gap:6px;align-items:stretch}',
    '#sh-ec6 .e6-prog div{flex:1;background:#fbf6ea;border-radius:3px;box-shadow:0 2px 6px rgba(40,25,10,.3);padding:4px 6px;display:flex;flex-direction:column;justify-content:center}',
    '#sh-ec6 .e6-prog small{font-size:10px;opacity:.65;white-space:nowrap}',
    '#sh-ec6 .e6-prog b{font-size:17px}',
    /* countdown */
    '#sh-ec6 .e6-cal{position:absolute;inset:0;border-radius:4px;overflow:hidden;background:#fffaf0;box-shadow:0 4px 10px rgba(40,25,10,.4);display:flex;flex-direction:column;text-align:center;cursor:pointer}',
    '#sh-ec6 .e6-cal .e6-top{background:#c0392b;color:#fff;font:700 10px/1.4 inherit;padding:3px 4px;letter-spacing:.05em;text-transform:uppercase}',
    '#sh-ec6 .e6-cal .e6-n{font:800 48px/1 Georgia,serif;color:#1d2b4f;margin-top:auto}',
    '#sh-ec6 .e6-cal .e6-u{font-size:11px;opacity:.7}',
    '#sh-ec6 .e6-cal .e6-d{font-size:11px;margin:auto 0 5px;opacity:.85}',
    '#sh-ec6 .e6-cal input{font:inherit;font-size:12px;margin:2px auto 6px;width:90%}',
    /* charts */
    '#sh-ec6 .e6-chart .e6-band{height:5px;flex:none}',
    '#sh-ec6 .e6-chart .e6-sub{display:flex;justify-content:space-between;align-items:center;padding:5px 7px 2px;font:700 10px/1.1 inherit;text-transform:uppercase;letter-spacing:.04em}',
    '#sh-ec6 .e6-chart .e6-art{flex:1 1 30%;min-height:0;margin:2px 7px;border-radius:3px;background:#efe6d3 center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:38px}',
    '#sh-ec6 .e6-chart h5{margin:3px 7px 2px;font:700 14px/1.2 Georgia,serif;cursor:pointer}',
    '#sh-ec6 .e6-chart p{margin:0 7px;font-size:11px;opacity:.75;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}',
    '#sh-ec6 .e6-chart .e6-acts{display:flex;gap:4px;padding:4px 6px 6px;margin-top:auto}',
    '#sh-ec6 .e6-chart .e6-acts button{flex:1;border:1px solid rgba(43,34,24,.15);background:#fff;border-radius:7px;font:600 10px/1.2 inherit;padding:4px 2px;cursor:pointer;color:#2b2218}',
    '#sh-ec6 .e6-chart .e6-st{font-size:9px;font-weight:600;opacity:.75;text-transform:none;letter-spacing:0}',
    '#sh-ec6 .e6-chart.e6-done h5,#sh-ec6 .e6-chart.e6-done p{text-decoration:line-through;text-decoration-thickness:2px;opacity:.55}',
    '#sh-ec6 .e6-chart.e6-empty .e6-paper{align-items:center;justify-content:center;text-align:center;padding:8px;font-size:11px;opacity:.85}',
    /* big three */
    '#sh-ec6 .e6-b3 .e6-paper{background:#fff8c9;background-image:repeating-linear-gradient(180deg,transparent 0 27px,rgba(47,111,214,.14) 27px 28px);padding:6px 10px 6px 12px}',
    '#sh-ec6 .e6-b3 h4{margin:0 0 4px;font:800 16px/1.2 Georgia,serif;display:flex;justify-content:space-between;align-items:baseline}',
    '#sh-ec6 .e6-b3 h4 small{font:500 10px/1 inherit;opacity:.6;font-family:-apple-system,sans-serif}',
    '#sh-ec6 .e6-b3 .e6-row{display:flex;align-items:center;gap:8px;min-height:0;flex:1}',
    '#sh-ec6 .e6-b3 .e6-row input[type=checkbox]{width:18px;height:18px;flex:none;accent-color:#2f9a5a;cursor:pointer}',
    '#sh-ec6 .e6-b3 .e6-row input[type=text]{flex:1;min-width:0;border:0;background:transparent;font:500 15px/1.3 "Bradley Hand","Segoe Print","Kaiti SC",cursive;color:#1d2b4f;padding:2px 0;outline:none;border-bottom:1px dashed transparent}',
    '#sh-ec6 .e6-b3 .e6-row input[type=text]:focus{border-bottom-color:rgba(47,111,214,.6)}',
    '#sh-ec6 .e6-b3 .e6-row.e6-done input[type=text]{text-decoration:line-through;text-decoration-thickness:2px;opacity:.55}',
    '#sh-ec6 .e6-b3 .e6-row .e6-n{font:800 13px/1 Georgia,serif;color:#c0392b;width:12px}',
    '#sh-ec6 .e6-b3 .e6-row .e6-un{border:0;background:none;opacity:.35;cursor:pointer;font-size:12px;padding:0 2px}',
    '#sh-ec6 .e6-b3 .e6-src,#sh-ec6 .e6-words .e6-src{font-size:10px;opacity:.6;margin-top:2px;cursor:pointer;text-decoration:underline dotted}',
    /* words */
    '#sh-ec6 .e6-words .e6-stack{position:absolute;inset:0}',
    '#sh-ec6 .e6-words .e6-back{position:absolute;inset:0;border-radius:6px;background:#f3ead6;box-shadow:0 2px 5px rgba(40,25,10,.3)}',
    '#sh-ec6 .e6-words .e6-card{position:absolute;inset:0;border-radius:6px;background:#fffdf7;box-shadow:0 4px 10px rgba(40,25,10,.38);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:8px;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;transition:transform .28s,opacity .28s}',
    '#sh-ec6 .e6-words .e6-card .e6-k{font:600 10px/1 inherit;text-transform:uppercase;letter-spacing:.06em;opacity:.55;position:absolute;top:8px;left:0;right:0}',
    '#sh-ec6 .e6-words .e6-card .e6-w{font:800 28px/1.15 Georgia,serif;color:#1d2b4f;word-break:break-word}',
    '#sh-ec6 .e6-words .e6-card .e6-m{font-size:11px;opacity:.7;margin-top:4px}',
    '#sh-ec6 .e6-words .e6-card .e6-hint{position:absolute;bottom:7px;left:6px;right:6px;display:flex;justify-content:space-between;font-size:9px;opacity:.55}',
    '#sh-ec6 .e6-words .e6-card .e6-cnt{position:absolute;top:22px;font-size:9px;opacity:.5}',
    /* note */
    '#sh-ec6 .e6-note .e6-paper{background:#dff0ff;padding:8px}',
    '#sh-ec6 .e6-note textarea{flex:1;border:0;background:transparent;resize:none;font:500 13px/1.35 "Bradley Hand","Kaiti SC",cursive;color:#1d2b4f;outline:none}',
    /* sheets */
    '#sh-ec6 .e6-sheet{position:absolute;z-index:30;left:50%;top:50%;transform:translate(-50%,-50%);width:min(380px,92%);max-height:80%;overflow:auto;background:#fbf7ee;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.4);padding:14px}',
    '#sh-ec6 .e6-sheet h4{margin:0 0 8px;font-size:15px}',
    '#sh-ec6 .e6-sheet input[type=search]{width:100%;box-sizing:border-box;padding:8px;border-radius:9px;border:1px solid rgba(0,0,0,.15);font:inherit;margin-bottom:8px}',
    '#sh-ec6 .e6-sheet ul{list-style:none;margin:0;padding:0}',
    '#sh-ec6 .e6-sheet li button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid rgba(0,0,0,.07);background:none;padding:8px 4px;font:inherit;cursor:pointer;color:inherit}',
    '#sh-ec6 .e6-sheet li small{opacity:.6;margin-left:6px}',
    '#sh-ec6 .e6-sheet .e6-end{margin-top:8px;width:100%}',
    /* craft: selection, rotation, crop, guides, tools, fixings, papers, decorations */
    '#sh-ec6 .e6-in{position:absolute;inset:0}',
    '#sh-ec6.e6-edit .e6-pc.e6-sel{outline:2px solid #2f6fd6;outline-offset:3px;z-index:50}',
    '#sh-ec6 .e6-rot,#sh-ec6 .e6-crop{display:none}',
    '#sh-ec6.e6-edit .e6-sel .e6-rot{display:block;position:absolute;left:50%;top:-34px;width:20px;height:20px;margin-left:-10px;border-radius:50%;background:#fff;border:2px solid #2f6fd6;cursor:grab;z-index:6;pointer-events:auto}',
    '#sh-ec6.e6-edit .e6-sel .e6-rot::after{content:"";position:absolute;left:8px;top:18px;width:2px;height:14px;background:#2f6fd6}',
    '#sh-ec6.e6-cropping .e6-sel .e6-crop{display:block;position:absolute;background:#f2c13d;border:2px solid #fff;z-index:6;border-radius:4px;pointer-events:auto;box-shadow:0 1px 4px rgba(0,0,0,.35)}',
    '#sh-ec6 .e6-crop[data-c=t]{left:50%;top:var(--ct);width:34px;height:12px;margin:-6px 0 0 -17px;cursor:ns-resize}',
    '#sh-ec6 .e6-crop[data-c=b]{left:50%;bottom:var(--cb);width:34px;height:12px;margin:0 0 -6px -17px;cursor:ns-resize}',
    '#sh-ec6 .e6-crop[data-c=l]{top:50%;left:var(--cl);width:12px;height:34px;margin:-17px 0 0 -6px;cursor:ew-resize}',
    '#sh-ec6 .e6-crop[data-c=r]{top:50%;right:var(--cr);width:12px;height:34px;margin:-17px -6px 0 0;cursor:ew-resize}',
    '#sh-ec6 .e6-guide{position:absolute;background:#e2569a;z-index:80;pointer-events:none}',
    '#sh-ec6 .e6-tools{position:absolute;z-index:90;display:flex;gap:3px;padding:4px;background:#1d2b4f;border-radius:10px;box-shadow:0 6px 16px rgba(0,0,0,.35);transform:translateY(-100%);white-space:nowrap}',
    '#sh-ec6 .e6-tools button{border:0;background:#2b3c66;color:#fff;border-radius:7px;font:600 11px/1 -apple-system,"PingFang SC",sans-serif;padding:6px 7px;cursor:pointer}',
    '#sh-ec6 .e6-tools button.e6-on{background:#f2c13d;color:#1d2b4f}',
    '#sh-ec6 .e6-tapeA,#sh-ec6 .e6-tapeB{position:absolute;top:-8px;width:46px;height:17px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.25) 0 4px,transparent 4px 8px),var(--tape,rgba(242,193,61,.72));z-index:4;box-shadow:0 1px 2px rgba(0,0,0,.15)}',
    '#sh-ec6 .e6-tapeA{left:-12px;transform:rotate(-32deg)}#sh-ec6 .e6-tapeB{right:-12px;transform:rotate(32deg)}',
    '#sh-ec6 .e6-clip{position:absolute;top:-12px;left:16%;width:12px;height:32px;border:3px solid #a7b0ba;border-radius:7px;z-index:4;box-shadow:1px 1px 2px rgba(0,0,0,.25)}',
    '#sh-ec6 .e6-pp-white .e6-paper{background:#fffdf8}#sh-ec6 .e6-pp-kraft .e6-paper{background:#d8bd8f}#sh-ec6 .e6-pp-yellow .e6-paper{background:#fff2a0}#sh-ec6 .e6-pp-blue .e6-paper{background:#dcecfb}',
    '#sh-ec6 .e6-pp-grid .e6-paper{background:#fffdf8;background-image:linear-gradient(rgba(47,111,214,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(47,111,214,.14) 1px,transparent 1px);background-size:14px 14px}',
    '#sh-ec6 .e6-dtape{position:absolute;inset:0;background:repeating-linear-gradient(45deg,rgba(255,255,255,.35) 0 6px,transparent 6px 12px),var(--c);opacity:.86;box-shadow:0 1px 3px rgba(0,0,0,.2)}',
    '#sh-ec6 .e6-dsticker{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:var(--fs,40px);filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))}',
    '#sh-ec6 .e6-dtag{position:absolute;inset:0;background:#d8bd8f;border-radius:4px 14px 14px 4px;box-shadow:0 2px 5px rgba(0,0,0,.3);display:flex;align-items:center;padding:0 8px 0 18px}',
    '#sh-ec6 .e6-dtag::before{content:"";position:absolute;left:6px;top:50%;width:7px;height:7px;margin-top:-4px;border-radius:50%;background:#6b4428}',
    '#sh-ec6 .e6-dtag input{width:100%;border:0;background:transparent;font:600 13px/1.2 "Bradley Hand","Kaiti SC",cursive;color:#2b2218;outline:none}',
    '#sh-ec6 .e6-darrow{position:absolute;inset:0}',
    '#sh-ec6 .e6-toast{position:absolute;z-index:40;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(29,43,79,.9);color:#fff;padding:7px 14px;border-radius:999px;font-size:12px;white-space:nowrap}',
    /* studio look (2026-11-19): natural cork, white sheets, pencil ink, black binder clips and muted pins */
    '#sh-ec6 .e6-frame{background:linear-gradient(135deg,#4a3526,#2f2219 60%,#3d2c20);box-shadow:0 24px 60px rgba(0,0,0,.45),inset 0 0 0 1px #5d4533,inset 0 0 0 4px #241911}',
    '#sh-ec6 .e6-cork{background-color:#c49a6b;background-image:radial-gradient(ellipse at 22% 18%,rgba(255,226,180,.30),transparent 55%),radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(60,34,14,.36)),url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22240%22 height=%22240%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%22.85%22 numOctaves=%222%22 seed=%224%22/%3E%3CfeColorMatrix values=%220 0 0 0 .30 0 0 0 0 .18 0 0 0 0 .08 3.2 0 0 0 -1.45%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E"),url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22240%22 height=%22240%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%22.7%22 numOctaves=%222%22 seed=%229%22/%3E%3CfeColorMatrix values=%220 0 0 0 1 0 0 0 0 .92 0 0 0 0 .78 3 0 0 0 -1.5%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E");background-size:100% 100%,100% 100%,240px 240px,240px 240px;background-position:0 0;box-shadow:inset 0 2px 12px rgba(0,0,0,.35)}',
    '#sh-ec6 .e6-paper,#sh-ec6 .e6-prog div,#sh-ec6 .e6-cal{background:#fbfaf6;border-radius:1px;box-shadow:0 1px 1px rgba(0,0,0,.12),3px 8px 16px rgba(30,18,8,.30);color:#2c2a27}',
    '#sh-ec6 .e6-ttl{background:#fbfaf6;color:#2c2a27;border-radius:1px;box-shadow:0 1px 1px rgba(0,0,0,.12),3px 8px 16px rgba(30,18,8,.30)}',
    '#sh-ec6 .e6-ttl b{font:400 26px/1 Georgia,"Times New Roman",serif;letter-spacing:.06em}',
    '#sh-ec6 .e6-ttl span{font-style:italic;color:#7b766d;opacity:1}',
    '#sh-ec6 .e6-prog small{color:#7b766d;opacity:1;text-transform:uppercase;letter-spacing:.08em;font-size:9px}',
    '#sh-ec6 .e6-prog b{font:400 18px/1.1 Georgia,serif}',
    '#sh-ec6 .e6-cal .e6-top{background:transparent;color:#7b766d;font-weight:600;letter-spacing:.14em;margin:4px 10px 0;border-bottom:1px solid rgba(44,42,39,.16)}',
    '#sh-ec6 .e6-cal .e6-n{font:400 50px/1 Georgia,serif;color:#2c2a27}',
    '#sh-ec6 .e6-cal .e6-u,#sh-ec6 .e6-cal .e6-d{color:#7b766d;opacity:1}',
    '#sh-ec6 .e6-chart .e6-band{height:0!important}',
    '#sh-ec6 .e6-chart .e6-sub{color:#7b766d!important;letter-spacing:.1em;font-weight:600;padding-top:8px}',
    '#sh-ec6 .e6-chart .e6-art{background-color:#f1efe9;filter:grayscale(.9) contrast(.95);border-radius:0;box-shadow:inset 0 0 0 1px rgba(44,42,39,.08)}',
    '#sh-ec6 .e6-chart h5{font-weight:400;color:#2c2a27}',
    '#sh-ec6 .e6-chart p{color:#5d5952}',
    '#sh-ec6 .e6-chart .e6-acts button{background:transparent;border-color:rgba(44,42,39,.18);color:#3a3835;border-radius:2px}',
    '#sh-ec6 .e6-b3 .e6-paper{background:#fbfaf6;background-image:repeating-linear-gradient(180deg,transparent 0 27px,rgba(44,42,39,.10) 27px 28px)}',
    '#sh-ec6 .e6-b3 h4{font-weight:400}',
    '#sh-ec6 .e6-b3 .e6-row input[type=checkbox]{accent-color:#3a3835}',
    '#sh-ec6 .e6-b3 .e6-row input[type=text]{color:#2c2a27}',
    '#sh-ec6 .e6-b3 .e6-row .e6-n{color:#7b766d}',
    '#sh-ec6 .e6-words .e6-back{background:#f1eee6;border-radius:1px;box-shadow:2px 5px 10px rgba(30,18,8,.25)}',
    '#sh-ec6 .e6-words .e6-card{background:#fbfaf6;border-radius:1px;box-shadow:0 1px 1px rgba(0,0,0,.12),3px 8px 16px rgba(30,18,8,.30)}',
    '#sh-ec6 .e6-words .e6-card .e6-w{font-weight:400;color:#2c2a27}',
    '#sh-ec6 .e6-note .e6-paper{background:#f7f4ec}',
    '#sh-ec6 .e6-note textarea{color:#3a3835}',
    '#sh-ec6 .e6-pin{width:13px;height:13px;filter:saturate(.3) brightness(.85);box-shadow:1px 3px 3px rgba(0,0,0,.4),inset -2px -2px 0 rgba(0,0,0,.25),inset 2px 2px 0 rgba(255,255,255,.35)}',
    '#sh-ec6 .e6-pp-auto .e6-paper,#sh-ec6 .e6-pp-white .e6-paper{background:#fbfaf6}',
  ].join('\n');

  var el = null, closeFn = null, editMode = false, liveTimer = 0, ctx = null, sel = null, cropMode = false, UNDO = [];
  function paperName(p) { return { auto: '原样', white: '白纸', kraft: '牛皮纸', yellow: '便利贴', blue: '淡蓝', grid: '方格' }[p || 'auto']; }
  function fixName(it) { return { auto: '图钉', red: '红钉', blue: '蓝钉', gold: '金钉', green: '绿钉', tape: '胶带', clip: '回形针', none: '不固定' }[it.pin || 'auto']; }
  function cycle(list, v) { return list[(list.indexOf(v || list[0]) + 1) % list.length]; }
  function snap() { UNDO.push(JSON.stringify({ layout: S.layout, theme: S.theme || null })); if (UNDO.length > 40) UNDO.shift(); }
  function undo() { var u = UNDO.pop(); if (!u) return false; u = JSON.parse(u); S.layout = u.layout; S.theme = u.theme; save(); return true; }
  function byId(id) { return layout().filter(function (x) { return x.id === id; })[0] || null; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function tidy() {
    var G = 2, M = 2.5, items = layout().filter(function (it) { return !it.hidden && it.id.indexOf('deco:') !== 0; })
      .sort(function (a, b) { return (Math.floor(a.y / 12) - Math.floor(b.y / 12)) || (a.x - b.x); });     // read the board in bands, left to right
    var x = M, y = M, rowH = 0;
    items.forEach(function (it) {
      if (x + it.w > 100 - M + 0.01 && x > M) { x = M; y += rowH + G; rowH = 0; }
      it.x = x; it.y = Math.min(y, 100 - it.h); it.rot = 0; x += it.w + G; rowH = Math.max(rowH, it.h);
    });
  }
  function natural() {
    var fx = ['auto', 'auto', 'red', 'blue', 'gold', 'tape', 'clip'];
    layout().forEach(function (it) {
      if (it.hidden) return;
      if (it.id.indexOf('deco:') === 0) { it.rot = it.id.indexOf('deco:tape') === 0 ? rnd(-18, 18) : rnd(-10, 10); return; }
      it.rot = it.id === 'title' ? +(rnd(-0.8, 0.8)).toFixed(1) : +(rnd(-2.6, 2.6)).toFixed(1);
      if (it.id !== 'title' && it.id !== 'progress') it.pin = fx[Math.floor(Math.random() * fx.length)];
    });
  }
  var THEMES = [
    { id: 'classic', name: '经典软木', paper: 'auto', pin: 'auto', rot: 0 },
    { id: 'journal', name: '手账风', paper: ['kraft', 'yellow', 'white', 'grid'], pin: ['tape', 'tape', 'clip', 'red'], rot: 2.2 },
    { id: 'minimal', name: '极简', paper: 'white', pin: 'none', rot: 0 }
  ];
  function theme() {
    var i = (THEMES.map(function (t) { return t.id; }).indexOf(S.theme || 'classic') + 1) % THEMES.length, T = THEMES[i]; S.theme = T.id;
    layout().forEach(function (it, k) {
      if (it.hidden || it.id.indexOf('deco:') === 0 || it.id === 'title') return;
      it.paper = Array.isArray(T.paper) ? T.paper[k % T.paper.length] : T.paper;
      if (it.id !== 'progress') it.pin = Array.isArray(T.pin) ? T.pin[(k * 3) % T.pin.length] : T.pin;
      it.rot = T.rot ? +(rnd(-T.rot, T.rot)).toFixed(1) : 0;
    });
    return T.name;
  }
  function addDeco(kind, extra) {
    var n = layout().filter(function (x) { return x.id.indexOf('deco:') === 0; }).length;                 // each new one a little apart
    var id = 'deco:' + kind + ':' + uid(), it = { id: id, x: 40 + (n % 5) * 4, y: 34 + (n % 4) * 6, w: 12, h: 5, rot: 0 };
    if (kind === 'tape') { it.w = 11; it.h = 4.5; it.rot = +(rnd(-20, 20)).toFixed(1); it.color = extra || 'sun'; }
    if (kind === 'sticker') { it.w = 6; it.h = 9; it.text = extra || '⭐'; it.rot = +(rnd(-12, 12)).toFixed(1); }
    if (kind === 'tag') { it.w = 14; it.h = 6; it.text = ''; it.rot = +(rnd(-6, 6)).toFixed(1); }
    if (kind === 'arrow') { it.w = 12; it.h = 7; it.rot = +(rnd(-15, 15)).toFixed(1); }
    layout().push(it); sel = id; return it;
  }
  var STICKERS = ['⭐', '💡', '✅', '❤️', '🍎', '🎯', '🌱', '📌', '🔥', '🌈'];
  function ensureCss() { if (document.getElementById('sh-ec6-css')) return; var st = document.createElement('style'); st.id = 'sh-ec6-css'; st.textContent = CSS; document.head.appendChild(st); }
  function tip(s) { if (!el) return; var t = el.querySelector('.e6-toast'); if (!t) { t = document.createElement('div'); t.className = 'e6-toast'; el.appendChild(t); } t.textContent = s; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(function () { t.hidden = true; }, 2600); }

  function coverOf(k) { var c = k && k.cover; if (!c) return null; if (typeof c === 'string') return /^(https?:|data:)/.test(c) ? { img: c } : null; if (c.type === 'image' && c.value) return { img: c.value }; if (c.type === 'color' && c.value) return { color: c.value }; return null; }
  function markSVG(sub) { return sub.mark ? '<svg class="e6-mk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + sub.mark + '"/></svg>' : ''; }
  function chartHTML(subId) {
    var sub = SUBJECTS.filter(function (s) { return s.id === subId; })[0], h = pick(subId), b = chartsBoard();
    if (!b) return '<div class="e6-paper"><b>' + sub.name + '</b><br>没有找到 EC–6 Anchor Charts 看板<br><span class="e6-src" data-a="src-charts">选择看板</span></div>';
    if (!h) return '<div class="e6-paper"><b>' + sub.name + '</b><br>这一科的海报都掌握了</div>';
    var k = h.k, done = crossed(k.id), cv = coverOf(k), m = k.mastery || 1, op = S.opened[today()] && S.opened[today()][k.id];
    var stat = done ? '已掌握' : (op ? '今天看过' : (m > 1 ? '★' + m : '待学习'));
    var art = cv && cv.img ? ' style="background-image:url(&quot;' + esc(cv.img) + '&quot;)"' : (cv && cv.color ? ' style="background:' + esc(cv.color) + '"' : '');
    return '<div class="e6-paper"><div class="e6-band" style="background:' + sub.ink + '"></div>' +
      '<div class="e6-sub" style="color:' + sub.ink + '"><span>' + esc(sub.name) + '</span><span class="e6-st">' + stat + '</span></div>' +
      '<div class="e6-art"' + art + ' style="color:' + sub.ink + '">' + (cv && cv.img ? '' : markSVG(sub)) + '</div>' +
      '<h5 data-a="open" data-id="' + esc(k.id) + '">' + esc(k.title || '') + '</h5>' +
      '<p>' + esc(clip(k.meaning || k.titleZh || k.desc || '', 110)) + '</p>' +
      '<div class="e6-acts"><button type="button" data-a="swap" data-s="' + subId + '" title="换一张">↻ 换</button>' +
      (done ? '<button type="button" data-a="unmaster" data-id="' + esc(k.id) + '" title="撤销">↶ 撤销</button>' : '<button type="button" data-a="master" data-id="' + esc(k.id) + '" title="已经掌握，划掉">✓ 掌握</button>') +
      '</div></div>';
  }
  function pinHTML(cardId) {
    var h = findCard(cardId); if (!h) return '<div class="e6-paper"><br>这张卡片已不在看板上</div>';
    var k = h.k, sub = SUBJECTS.filter(function (s) { return s.id === subjectOf(h.c); })[0] || SUBJECTS[4], cv = coverOf(k), done = crossed(k.id);
    var art = cv && cv.img ? ' style="background-image:url(&quot;' + esc(cv.img) + '&quot;)"' : '';
    return '<div class="e6-paper"><div class="e6-band" style="background:' + sub.ink + '"></div><div class="e6-sub" style="color:' + sub.ink + '"><span>' + esc(sub.name) + '</span><span class="e6-st">' + (done ? '已掌握' : '收藏') + '</span></div>' +
      '<div class="e6-art"' + art + ' style="color:' + sub.ink + '">' + (cv && cv.img ? '' : markSVG(sub)) + '</div><h5 data-a="open" data-id="' + esc(k.id) + '">' + esc(k.title || '') + '</h5><p>' + esc(clip(k.meaning || k.desc || '', 90)) + '</p></div>';
  }
  function big3HTML() {
    var L = todoList(), rows = big3();
    return '<div class="e6-paper"><h4>Today\'s Big Three <small>' + today() + '</small></h4>' +
      rows.map(function (r) {
        var k = r.card;
        return '<div class="e6-row' + (k && k.complete ? ' e6-done' : '') + '"><span class="e6-n">' + (r.slot + 1) + '</span>' +
          '<input type="checkbox" data-a="tick" data-slot="' + r.slot + '"' + (k && k.complete ? ' checked' : '') + (k ? '' : ' disabled') + ' aria-label="完成">' +
          '<input type="text" data-a="task" data-slot="' + r.slot + '" value="' + esc(k ? k.title : '') + '" placeholder="' + (L ? '写下今天第 ' + (r.slot + 1) + ' 件重要的事' : '先选择 Kanban 里的每日清单') + '"' + (L ? '' : ' disabled') + '>' +
          (k ? '<button type="button" class="e6-un" data-a="unlink" data-slot="' + r.slot + '" title="移出今天（卡片仍在 Kanban）">✕</button>' : '') + '</div>';
      }).join('') +
      '<div class="e6-src" data-a="src-todo">' + (L ? '同步到 ' + esc(L.b.title || '') + ' › ' + esc(L.c.title || '') : '选择每日清单') + '</div></div>';
  }
  function wordsHTML() {
    var st = wordState();
    if (!st) return '<div class="e6-stack"><div class="e6-card"><div class="e6-w" style="font-size:14px">Today\'s Words</div><div class="e6-m">还没有选单词清单</div><div class="e6-src" data-a="src-words">选择 Word List</div></div></div>';
    if (!st.card) return '<div class="e6-stack"><div class="e6-card"><span class="e6-k">Today\'s Words</span><div class="e6-w">✓</div><div class="e6-m">这份清单都认识了（' + st.total + '）</div><div class="e6-src" data-a="src-words">换一份清单</div></div></div>';
    var k = st.card;
    return '<div class="e6-stack">' + (st.left > 2 ? '<div class="e6-back" style="transform:translate(6px,6px) rotate(2deg)"></div>' : '') + (st.left > 1 ? '<div class="e6-back" style="transform:translate(3px,3px) rotate(1deg)"></div>' : '') +
      '<div class="e6-card" data-a="word" data-id="' + esc(k.id) + '"><span class="e6-k">Today\'s Words</span><span class="e6-cnt">还剩 ' + st.left + ' · 今天认识 ' + st.knownToday + '</span>' +
      '<div class="e6-w">' + esc(k.title) + '</div>' + (k.titleZh || k.meaning ? '<div class="e6-m">' + esc(clip(k.titleZh || k.meaning, 40)) + '</div>' : '') +
      '<div class="e6-hint"><span>← 认识</span><span>点开详情</span><span>换顺序 →</span></div></div></div>';
  }
  function countdownHTML() {
    var n = daysLeft(), d = S.exam.date.split('-');
    return '<div class="e6-cal" data-a="cal"><div class="e6-top">EC–6 Exam</div><div class="e6-n">' + (n >= 0 ? n : 0) + '</div><div class="e6-u">' + (n > 0 ? 'days to go' : (n === 0 ? 'today!' : 'done')) + '</div><div class="e6-d">' + esc(d[1] + '/' + d[2] + '/' + d[0]) + '</div></div>';
  }
  function progressHTML() {
    var r = big3(), done = r.filter(function (x) { return x.card && x.card.complete; }).length, have = r.filter(function (x) { return x.card; }).length;
    var day = today(), charts = 0; SUBJECTS.forEach(function (s) { var id = S.picks[day] && S.picks[day][s.id]; if (id && (crossed(id) || (S.opened[day] && S.opened[day][id]))) charts++; });
    var st = wordState();
    return '<div class="e6-prog"><div><small>Big Three</small><b>' + done + ' / ' + (have || 3) + '</b></div><div><small>Anchor Charts</small><b>' + charts + ' / 5</b></div><div><small>Words</small><b>+' + (st ? st.knownToday : 0) + '</b></div></div>';
  }
  var PINS = { red: '#7a2a2a', blue: '#2e4a6b', gold: '#b08d4a', green: '#3f5f45' };
  var PAPERS = ['auto', 'white', 'kraft', 'yellow', 'blue', 'grid'], FIXES = ['auto', 'red', 'blue', 'gold', 'green', 'tape', 'clip', 'none'];
  var TAPES = { sun: 'rgba(242,193,61,.75)', sea: 'rgba(99,170,230,.72)', rose: 'rgba(240,140,187,.72)', mint: 'rgba(127,200,160,.72)' };
  function decoHTML(it) {
    var p = it.id.split(':'), kind = p[1];
    if (kind === 'tape') return '<div class="e6-dtape" style="--c:' + (TAPES[it.color] || TAPES.sun) + '"></div>';
    if (kind === 'sticker') return '<div class="e6-dsticker" style="--fs:' + Math.round(Math.min(it.w * 11, it.h * 6.8) * 0.9) + 'px">' + esc(it.text || '⭐') + '</div>';
    if (kind === 'tag') return '<div class="e6-dtag"><input type="text" data-a="tag" data-p="' + esc(it.id) + '" value="' + esc(it.text || '') + '" placeholder="写点什么…"></div>';
    if (kind === 'arrow') return '<svg class="e6-darrow" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M4 30 C 30 6, 60 6, 88 20" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/><path d="M76 10 L 90 20 L 74 28" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return '';
  }
  function fixHTML(it, def) {
    var f = it.pin && it.pin !== 'auto' ? it.pin : null;
    if (f === 'none') return '';
    if (f === 'tape') return '<i class="e6-tapeA"></i><i class="e6-tapeB"></i>';
    if (f === 'clip') return '<i class="e6-clip"></i>';
    var c = f ? PINS[f] : def; return c ? '<i class="e6-pin" style="background:' + c + '"></i>' : '';
  }
  function pieceHTML(it) {
    var id = it.id, inner = '', pinC = null;
    if (id === 'title') inner = '<div class="e6-ttl"><b>EC–6 Exam</b><span>Study Studio · ' + today() + '</span></div>';
    else if (id === 'progress') inner = progressHTML();
    else if (id === 'countdown') inner = countdownHTML();
    else if (id === 'big3') { inner = big3HTML(); pinC = '#b08d4a'; }
    else if (id === 'words') inner = wordsHTML();
    else if (id === 'note') { inner = '<div class="e6-paper"><textarea data-a="note" placeholder="便签…">' + esc(S.note || '') + '</textarea></div>'; pinC = '#b08d4a'; }
    else if (id.indexOf('chart:') === 0) { inner = chartHTML(id.slice(6)); pinC = '#b08d4a'; }
    else if (id.indexOf('pin:') === 0) { inner = pinHTML(id.slice(4)); pinC = '#b08d4a'; }
    else if (id.indexOf('deco:') === 0) inner = decoHTML(it);
    var cls = id.indexOf('chart:') === 0 || id.indexOf('pin:') === 0 ? 'chart' : (id === 'big3' ? 'b3' : (id.indexOf('deco:') === 0 ? 'deco' : id));
    if (it.paper && it.paper !== 'auto') cls += ' pp-' + it.paper;
    if (sel === id) cls += ' sel';
    if (id.indexOf('chart:') === 0) { var h = pick(id.slice(6)); if (h && crossed(h.k.id)) cls += ' done'; if (!h) cls += ' empty'; }
    cls = ('pc ' + cls).split(' ').map(function (c) { return 'e6-' + c; }).join(' ');
    var c = it.crop || [0, 0, 0, 0], clip = (c[0] || c[1] || c[2] || c[3]) ? 'clip-path:inset(' + c[0] + '% ' + c[1] + '% ' + c[2] + '% ' + c[3] + '% round 3px);' : '';
    var vars = '--ct:' + c[0] + '%;--cr:' + c[1] + '%;--cb:' + c[2] + '%;--cl:' + c[3] + '%;';
    return '<div class="' + cls + '" data-p="' + esc(id) + '" style="left:' + it.x + '%;top:' + it.y + '%;width:' + it.w + '%;height:' + it.h + '%;transform:rotate(' + (it.rot || 0) + 'deg);' + vars + '">' +
      '<div class="e6-in" style="' + clip + '">' + inner + '</div>' + fixHTML(it, pinC) +
      '<i class="e6-rot" data-rot="1" title="拖动旋转"></i><i class="e6-crop" data-c="t"></i><i class="e6-crop" data-c="r"></i><i class="e6-crop" data-c="b"></i><i class="e6-crop" data-c="l"></i>' +
      '<i class="e6-rz" data-rz="1"></i>' + (/^(title)$/.test(id) ? '' : '<i class="e6-x" data-hide="1" title="从布告栏拿下">✕</i>') + '</div>';
  }

  function render() {
    if (!el) return;
    var cork = el.querySelector('.e6-cork'), f = document.activeElement, keepId = f && f.dataset && f.dataset.a === 'task' ? f.dataset.slot : null, caret = keepId != null ? f.selectionStart : 0;
    cork.innerHTML = layout().filter(function (it) { return !it.hidden; }).map(pieceHTML).join('');
    el.classList.toggle('e6-edit', editMode);
    el.querySelector('[data-b="edit"]').classList.toggle('e6-on', editMode);
    el.querySelector('[data-b="edit"]').textContent = editMode ? '✓ 完成排版' : '✥ 排版';
    ['add', 'reset', 'deco', 'tidy', 'natural', 'theme', 'undo'].forEach(function (b) { var x = el.querySelector('[data-b="' + b + '"]'); if (x) x.hidden = !editMode; });
    var ub = el.querySelector('[data-b="undo"]'); if (ub) ub.disabled = !UNDO.length;
    if (!editMode) { sel = null; cropMode = false; }
    el.classList.toggle('e6-cropping', editMode && cropMode && !!sel);
    var it = sel && layout().filter(function (x) { return x.id === sel && !x.hidden; })[0];
    if (editMode && it) {
      var tb = document.createElement('div'); tb.className = 'e6-tools'; tb.style.left = clamp(it.x, 0, 62) + '%'; tb.style.top = Math.max(6, it.y - 6.5) + '%';
      var deco = it.id.indexOf('deco:') === 0;
      tb.innerHTML = '<button data-tool="rotL" title="左转 3°">↺</button><button data-tool="rotR" title="右转 3°">↻</button><button data-tool="straight" title="摆正">⟂</button>' +
        (deco ? '' : '<button data-tool="crop" class="' + (cropMode ? 'e6-on' : '') + '" title="拖动黄色手柄裁剪">✂ 裁剪</button><button data-tool="uncrop" title="取消裁剪">⤢</button><button data-tool="paper" title="换纸张">纸 · ' + paperName(it.paper) + '</button>') +
        '<button data-tool="fix" title="换固定方式">' + fixName(it) + '</button>' + (it.id.indexOf('deco:tape') === 0 ? '<button data-tool="tapecolor">换色</button>' : '') +
        (it.id.indexOf('deco:sticker') === 0 ? '<button data-tool="sticker">换贴纸</button>' : '') +
        '<button data-tool="front" title="放到最上面">置顶</button><button data-tool="back" title="放到最下面">置底</button><button data-tool="dup" title="复制一份">复制</button><button data-tool="del" title="从布告栏拿下">拿下</button>';
      cork.appendChild(tb);
    }
    if (keepId != null) { var nf = cork.querySelector('[data-a="task"][data-slot="' + keepId + '"]'); if (nf) { nf.focus(); try { nf.setSelectionRange(caret, caret); } catch (e) {} } }
    paint();
  }

  /* ---------------------------------------------------------------- sheets: pick a source, pin a chart */
  function sheet(title, items, onPick, search) {
    var sh = document.createElement('div'); sh.className = 'e6-sheet';
    sh.innerHTML = '<h4>' + esc(title) + '</h4>' + (search ? '<input type="search" placeholder="搜索…">' : '') + '<ul></ul><button type="button" class="e6-tool e6-end">取消</button>';
    var ul = sh.querySelector('ul');
    function fill(q) {
      q = (q || '').toLowerCase();
      ul.innerHTML = items.filter(function (it) { return !q || (it.label + ' ' + (it.sub || '')).toLowerCase().indexOf(q) >= 0; }).slice(0, 200)
        .map(function (it, i) { return '<li><button type="button" data-i="' + items.indexOf(it) + '">' + esc(it.label) + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</button></li>'; }).join('') || '<li style="padding:8px;opacity:.6">没有可选的</li>';
    }
    fill('');
    if (search) sh.querySelector('input').addEventListener('input', function () { fill(this.value); });
    sh.addEventListener('click', function (e) {
      e.stopPropagation();
      var b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('e6-end')) { sh.remove(); return; }
      var it = items[+b.dataset.i]; sh.remove(); if (it) onPick(it);
    });
    el.appendChild(sh);
  }
  function allLists() { var out = []; boards().forEach(function (b) { (b.columns || []).forEach(function (c) { out.push({ label: c.title || '(未命名)', sub: (b.title || '') + ' · ' + (c.cards || []).length + ' 张', b: b.id, c: c.id }); }); }); return out; }
  function action(a, t) {
    if (a === 'src-charts') sheet('EC–6 Anchor Charts 看板', boards().map(function (b) { return { label: b.title || '(未命名)', sub: (b.columns || []).length + ' 列', b: b.id }; }), function (it) { S.src.charts = it.b; delete S.picks[today()]; save(); render(); });
    else if (a === 'src-todo') sheet('Today\'s Big Three 同步到哪个清单？', allLists(), function (it) { S.src.todo = { b: it.b, c: it.c }; save(); render(); tip('Big Three 会写进 ' + it.label); }, true);
    else if (a === 'src-words') sheet('Today\'s Words 用哪份 Word List？', allLists(), function (it) { S.src.words = 'b:' + it.b + ':' + it.c; save(); render(); }, true);
  }
  function addPin() {
    var b = chartsBoard(), items = [];
    (b ? [b] : boards()).forEach(function (bd) { (bd.columns || []).forEach(function (c) { (c.cards || []).forEach(function (k) { items.push({ label: k.title || '', sub: c.title || '', id: k.id }); }); }); });
    sheet('贴一张 Anchor Chart', items, function (it) {
      var id = 'pin:' + it.id; if (layout().some(function (x) { return x.id === id; })) { tip('已经在布告栏上'); return; }
      layout().push({ id: id, x: 40, y: 30, w: 14, h: 34 }); save(); render(); tip('已贴上 · 可以拖到合适的位置');
    }, true);
  }

  function decoSheet() {
    var items = [{ label: '🟨 和纸胶带 · 暖黄', k: 'tape', v: 'sun' }, { label: '🟦 和纸胶带 · 海蓝', k: 'tape', v: 'sea' }, { label: '🟪 和纸胶带 · 玫瑰', k: 'tape', v: 'rose' }, { label: '🟩 和纸胶带 · 薄荷', k: 'tape', v: 'mint' },
      { label: '🏷 手写标签', k: 'tag' }, { label: '➰ 手绘箭头', k: 'arrow' }].concat(STICKERS.map(function (s) { return { label: s + ' 贴纸', k: 'sticker', v: s }; }));
    sheet('＋ 装饰', items, function (it) { snap(); addDeco(it.k, it.v); save(); render(); tip('已贴上 · 拖到想要的位置'); });
  }

  /* ---------------------------------------------------------------- interaction */
  function bind() {
    var cork = el.querySelector('.e6-cork'), drag = null, swipe = null;
    el.querySelector('.e6-bar').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var w = b.dataset.b;
      if (w === 'close') close(null);
      else if (w === 'edit') { editMode = !editMode; render(); if (!editMode) { save(); tip('布局已保存'); } }
      else if (w === 'add') { snap(); addPin(); }
      else if (w === 'reset') { snap(); S.layout = defaultLayout(); S.theme = null; sel = null; save(); render(); tip('已恢复默认五学科布局（可撤销）'); }
      else if (w === 'undo') { if (undo()) { render(); tip('已撤销'); } }
      else if (w === 'tidy') { snap(); tidy(); save(); render(); tip('已排整齐（可撤销）'); }
      else if (w === 'natural') { snap(); natural(); save(); render(); tip('随手贴好了 · 再点一次换个样子'); }
      else if (w === 'theme') { snap(); var nm = theme(); save(); render(); tip('风格：' + nm); }
      else if (w === 'deco') decoSheet();
      else if (w === 'kanban') close({ feature: 'kanban', after: function () {} });
    });
    el.addEventListener('click', function (e) { if (e.target === el) close(null); });
    cork.addEventListener('click', function (e) {
      if (editMode) {
        var tool = e.target.closest('[data-tool]');
        if (tool && sel) { tools(tool.dataset.tool); return; }
        var hx = e.target.closest('[data-hide]'); if (hx) { takeDown(hx.closest('.e6-pc').dataset.p); return; }
        return;
      }
      var t = e.target.closest('[data-a]'); if (!t) return; var a = t.dataset.a;
      if (a === 'open') { opened(t.dataset.id); var id = t.dataset.id; close({ feature: 'kanban', after: function (w) { setTimeout(function () { try { w.MinestAI.openCard(id); } catch (er) {} }, 120); } }); }
      else if (a === 'swap') { var h = replace(t.dataset.s); render(); tip(h ? '换成：' + (h.k.title || '') : '这一科没有别的可选了'); }
      else if (a === 'master') { if (master(t.dataset.id)) { render(); tip('已划掉 · 记为已掌握（卡片星级设为 5，原卡片保留）'); } }
      else if (a === 'unmaster') { if (unmaster(t.dataset.id)) { render(); tip('已撤销，星级恢复'); } }
      else if (a === 'unlink') { unlinkTask(+t.dataset.slot); render(); }
      else if (a === 'cal') editDate(t);
      else if (/^src-/.test(a)) action(a, t);
    });
    cork.addEventListener('change', function (e) {
      var t = e.target; if (editMode) return;
      if (t.dataset.a === 'tick') { toggleTask(+t.dataset.slot); setTimeout(render, 80); }
    });
    cork.addEventListener('keydown', function (e) { var t = e.target; if (t.dataset.a === 'task' && e.key === 'Enter') { e.preventDefault(); commitTask(t); t.blur(); } e.stopPropagation(); });
    cork.addEventListener('focusout', function (e) { var t = e.target; if (t.dataset.a === 'task') commitTask(t); if (t.dataset.a === 'note') { S.note = t.value; save(); } if (t.dataset.a === 'tag') { var g = byId(t.dataset.p); if (g) { g.text = t.value; save(); paint(); } } });
    function commitTask(t) { var r = setTask(+t.dataset.slot, t.value); if (r === 'nolist') { tip('先选择 Kanban 里的每日清单'); action('src-todo'); } setTimeout(function () { if (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a === 'task') return; render(); }, 120); }

    /* drag / resize (layout mode) and swipe (the word card) — one pointer path, decided at pointerdown */
    cork.addEventListener('pointerdown', function (e) {
      if (editMode && e.target.closest('.e6-tools')) return;
      var pc = e.target.closest('.e6-pc');
      if (editMode && !pc) { if (sel) { sel = null; cropMode = false; render(); } return; }
      if (!pc) return;
      if (editMode) {
        if (e.target.closest('[data-hide]')) return;
        var it = byId(pc.dataset.p), r = cork.getBoundingClientRect(), pr = pc.getBoundingClientRect();
        var how = e.target.closest('[data-rot]') ? 'rot' : (e.target.closest('[data-c]') ? 'crop' : (e.target.closest('[data-rz]') ? 'rz' : 'move'));
        if (sel !== it.id) { sel = it.id; how = 'move'; cropMode = false; }
        drag = { it: it, pc: pc, how: how, side: how === 'crop' ? e.target.closest('[data-c]').dataset.c : null, sx: e.clientX, sy: e.clientY, x: it.x, y: it.y, w: it.w, h: it.h, W: r.width, H: r.height,
          cx: pr.left + pr.width / 2, cy: pr.top + pr.height / 2, rot0: it.rot || 0, crop0: (it.crop || [0, 0, 0, 0]).slice(), moved: false };
        drag.a0 = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
        [].forEach.call(cork.querySelectorAll('.e6-sel'), function (x) { if (x !== pc) x.classList.remove('e6-sel'); }); pc.classList.add('e6-sel');
        try { cork.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); return;
      }
      var card = e.target.closest('[data-a="word"]');
      if (card) { swipe = { card: card, sx: e.clientX, sy: e.clientY, dx: 0 }; try { card.setPointerCapture(e.pointerId); } catch (er) {} }
    });
    cork.addEventListener('pointermove', function (e) {
      if (drag) {
        var dx = (e.clientX - drag.sx) / drag.W * 100, dy = (e.clientY - drag.sy) / drag.H * 100, it = drag.it;
        if (!drag.moved) { if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) < 4) return; drag.moved = true; snap(); var tb = el.querySelector('.e6-tools'); if (tb) tb.remove(); }
        if (drag.how === 'rz') { it.w = clamp(drag.w + dx, 3, 100 - it.x); it.h = clamp(drag.h + dy, 3, 100 - it.y); }
        else if (drag.how === 'rot') {
          var a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx), deg = drag.rot0 + (a - drag.a0) * 180 / Math.PI;
          deg = ((deg + 540) % 360) - 180; [0, 90, -90, 180, -180].forEach(function (q) { if (Math.abs(deg - q) < 2.5) deg = q; });
          it.rot = +deg.toFixed(1); drag.pc.style.transform = 'rotate(' + it.rot + 'deg)'; return;
        }
        else if (drag.how === 'crop') {
          var c = drag.crop0.slice(), px = dx / drag.w * 100, py = dy / drag.h * 100;
          if (drag.side === 't') c[0] = clamp(drag.crop0[0] + py, 0, 90 - c[2]); if (drag.side === 'b') c[2] = clamp(drag.crop0[2] - py, 0, 90 - c[0]);
          if (drag.side === 'l') c[3] = clamp(drag.crop0[3] + px, 0, 90 - c[1]); if (drag.side === 'r') c[1] = clamp(drag.crop0[1] - px, 0, 90 - c[3]);
          it.crop = c.map(function (v) { return +v.toFixed(1); }); var inn = drag.pc.querySelector('.e6-in');
          inn.style.clipPath = 'inset(' + it.crop[0] + '% ' + it.crop[1] + '% ' + it.crop[2] + '% ' + it.crop[3] + '% round 3px)';
          ['t', 'r', 'b', 'l'].forEach(function (k, i) { drag.pc.style.setProperty('--c' + k, it.crop[i] + '%'); }); return;
        }
        else {
          var nx = clamp(drag.x + dx, 0, 100 - it.w), ny = clamp(drag.y + dy, 0, 100 - it.h), gx = null, gy = null, bx = 0.9, by = 0.9;
          layout().forEach(function (o) {
            if (o === it || o.hidden) return;
            [o.x, o.x + o.w, o.x + o.w / 2].forEach(function (v, qi) { [nx, nx + it.w, nx + it.w / 2].forEach(function (m, mi) { if ((qi === 2) !== (mi === 2)) return; var d = v - m; if (Math.abs(d) < bx) { bx = Math.abs(d); gx = { v: v, d: d }; } }); });
            [o.y, o.y + o.h, o.y + o.h / 2].forEach(function (v, qi) { [ny, ny + it.h, ny + it.h / 2].forEach(function (m, mi) { if ((qi === 2) !== (mi === 2)) return; var d = v - m; if (Math.abs(d) < by) { by = Math.abs(d); gy = { v: v, d: d }; } }); });
          });
          if (gx) nx += gx.d; else nx = Math.round(nx * 2) / 2; if (gy) ny += gy.d; else ny = Math.round(ny * 2) / 2;
          it.x = clamp(nx, 0, 100 - it.w); it.y = clamp(ny, 0, 100 - it.h);
          guides(gx && gx.v, gy && gy.v);
        }
        drag.pc.style.left = it.x + '%'; drag.pc.style.top = it.y + '%'; drag.pc.style.width = it.w + '%'; drag.pc.style.height = it.h + '%';
        return;
      }
      if (swipe) { swipe.dx = e.clientX - swipe.sx; swipe.card.style.transition = 'none'; swipe.card.style.transform = 'translateX(' + swipe.dx + 'px) rotate(' + (swipe.dx / 25) + 'deg)'; }
    });
    function up(e) {
      if (drag) { var was = drag.moved; drag = null; guides(null, null); if (was) save(); render(); return; }
      if (!swipe) return;
      var s = swipe; swipe = null; s.card.style.transition = '';
      if (e.type === 'pointercancel') { s.card.style.transform = ''; return; }
      if (s.dx < -70) { s.card.style.transform = 'translateX(-140%) rotate(-12deg)'; s.card.style.opacity = '0'; setTimeout(function () { wordKnown(); render(); tip('Known ✓ 已记为认识'); }, 220); }
      else if (s.dx > 70) { s.card.style.transform = 'translateX(140%) rotate(12deg)'; s.card.style.opacity = '0'; setTimeout(function () { wordLater(); render(); }, 220); }
      else if (Math.abs(s.dx) < 6) { s.card.style.transform = ''; var id = s.card.dataset.id; close({ feature: 'kanban', after: function (w) { setTimeout(function () { try { w.MinestAI.openCard(id); } catch (er) {} }, 120); } }); }
      else s.card.style.transform = '';
    }
    cork.addEventListener('pointerup', up); cork.addEventListener('pointercancel', up);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !/INPUT|TEXTAREA/.test(e.target.tagName)) close(null);
      else if (!/INPUT|TEXTAREA/.test(e.target.tagName) && !editMode) { if (e.key === 'ArrowLeft') { wordKnown(); render(); } else if (e.key === 'ArrowRight') { wordLater(); render(); } }
      e.stopPropagation();
    });
  }
  function guides(vx, vy) {
    if (!el) return; var cork = el.querySelector('.e6-cork');
    [].forEach.call(cork.querySelectorAll('.e6-guide'), function (g) { g.remove(); });
    if (vx != null) { var a = document.createElement('i'); a.className = 'e6-guide'; a.style.cssText = 'left:' + vx + '%;top:0;bottom:0;width:1px'; cork.appendChild(a); }
    if (vy != null) { var b = document.createElement('i'); b.className = 'e6-guide'; b.style.cssText = 'top:' + vy + '%;left:0;right:0;height:1px'; cork.appendChild(b); }
  }
  function takeDown(pid) {
    var it = byId(pid); if (!it) return; snap();
    if (pid.indexOf('pin:') === 0 || pid.indexOf('deco:') === 0) S.layout = layout().filter(function (x) { return x.id !== pid; }); else it.hidden = true;
    if (sel === pid) sel = null; save(); render(); tip('已拿下 · ↶ 撤销 或「恢复默认」可以放回');
  }
  function tools(t) {
    var it = byId(sel); if (!it) return;
    if (t === 'crop') { cropMode = !cropMode; render(); if (cropMode) tip('拖动四边的黄色手柄裁剪'); return; }
    if (t === 'del') { takeDown(sel); return; }
    snap();
    if (t === 'rotL') it.rot = +((it.rot || 0) - 3).toFixed(1);
    else if (t === 'rotR') it.rot = +((it.rot || 0) + 3).toFixed(1);
    else if (t === 'straight') it.rot = 0;
    else if (t === 'uncrop') { it.crop = [0, 0, 0, 0]; cropMode = false; }
    else if (t === 'paper') it.paper = cycle(PAPERS, it.paper);
    else if (t === 'fix') it.pin = cycle(FIXES, it.pin);
    else if (t === 'tapecolor') it.color = cycle(Object.keys(TAPES), it.color);
    else if (t === 'sticker') it.text = cycle(STICKERS, it.text);
    else if (t === 'front') { var L = layout(); L.splice(L.indexOf(it), 1); L.push(it); }
    else if (t === 'back') { var L2 = layout(); L2.splice(L2.indexOf(it), 1); L2.unshift(it); }
    else if (t === 'dup') {
      if (it.id.indexOf('deco:') !== 0) { tip('布告栏上的内容只贴一份；装饰可以复制'); UNDO.pop(); return; }
      var c = JSON.parse(JSON.stringify(it)); c.id = it.id.replace(/:[^:]+$/, ':' + uid()); c.x = Math.min(100 - c.w, c.x + 3); c.y = Math.min(100 - c.h, c.y + 3); layout().push(c); sel = c.id;
    }
    save(); render();
  }
  function editDate(t) {
    if (t.querySelector('input')) return;
    var inp = document.createElement('input'); inp.type = 'date'; inp.value = S.exam.date; t.appendChild(inp); inp.focus();
    try { inp.showPicker && inp.showPicker(); } catch (e) {}
    inp.addEventListener('click', function (e) { e.stopPropagation(); });
    inp.addEventListener('change', function () { if (/^\d{4}-\d\d-\d\d$/.test(inp.value)) { S.exam.date = inp.value; save(); tip('考试日期：' + inp.value); } render(); });
    inp.addEventListener('blur', function () { setTimeout(render, 150); });
  }

  /* ---------------------------------------------------------------- open / close (the room's panel contract) */
  function open(c) {
    ctx = c || {}; ensureCss(); editMode = false;
    return new Promise(function (resolve) {
      el = document.createElement('div'); el.id = 'sh-ec6'; el.tabIndex = -1;
      el.innerHTML = '<div class="e6-fit"><div class="e6-frame"><div class="e6-bar"><button type="button" data-b="undo" hidden title="撤销上一步">↶ 撤销</button><button type="button" data-b="add" hidden>＋ 贴一张</button><button type="button" data-b="deco" hidden>＋ 装饰</button><button type="button" data-b="tidy" hidden title="排成整齐的行">✨ 自动整理</button><button type="button" data-b="natural" hidden title="像真实布告栏那样随手贴">🍃 随手贴</button><button type="button" data-b="theme" hidden title="换整体风格">🎨 风格</button><button type="button" data-b="reset" hidden>恢复默认</button><button type="button" data-b="edit">✥ 排版</button><button type="button" data-b="kanban">Kanban</button><button type="button" data-b="close">回到房间</button></div><div class="e6-cork"></div></div></div>';
      (ctx.container || document.body).appendChild(el);
      closeFn = resolve; bind(); fit(); root.addEventListener('resize', fit);
      var go = function () { render(); requestAnimationFrame(function () { el && el.classList.add('e6-on'); try { el.focus(); } catch (e) {} }); };
      if (ctx.host) { el.querySelector('.e6-cork').innerHTML = '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#3a2a1a;font-weight:600">正在读取 Minest…</div>'; el.classList.add('e6-on'); ctx.host().then(function (w) { if (w) HW = function () { return w; }; go(); }); }
      else go();
      clearInterval(liveTimer); var day = today();
      liveTimer = setInterval(function () { if (today() !== day) { day = today(); render(); } }, 30000);       // midnight: a new day, a new count
    });
  }
  /* the board is drawn at 1100 × 680 and scaled to the screen; below 0.6 it keeps that size and scrolls */
  function fit() {
    if (!el) return;
    var aw = el.clientWidth - 24, ah = el.clientHeight - 24, s = Math.min(aw / 1100, (ah - 36) / 680), small = s < 0.6;
    s = Math.max(s, 0.6);
    var fr = el.querySelector('.e6-frame'), f = el.querySelector('.e6-fit');
    fr.style.transform = 'scale(' + s + ')'; f.style.width = Math.round(1100 * s) + 'px'; f.style.height = Math.round(680 * s) + 'px';
    f.style.marginTop = Math.round(36 * s) + 'px'; el.classList.toggle('e6-scroll', small);
  }
  function close(result) {
    if (!el) return; clearInterval(liveTimer); root.removeEventListener('resize', fit);
    var a = document.activeElement; if (a && a.dataset && a.dataset.a === 'task') a.blur();
    var e0 = el; el = null; e0.classList.remove('e6-on'); setTimeout(function () { e0.remove(); }, 280);
    save(); paint(); var f = closeFn; closeFn = null; if (f) f(result || null);
  }

  /* ================================================================ the 3D picture (canvas texture on the cork) */
  var CW = 1536, CH = 1024, canvas = null, tex = null, plane = null;
  function wrap(g, text, x, y, w, lh, maxLines) {
    var words = String(text || '').split(/(\s+)/), line = '', n = 0, out = [];
    if (/[㐀-鿿]/.test(text)) words = String(text).split('');
    for (var i = 0; i < words.length; i++) { var t = line + words[i]; if (g.measureText(t).width > w && line) { out.push(line); line = words[i].replace(/^\s+/, ''); } else line = t; }
    out.push(line);
    out.slice(0, maxLines).forEach(function (l, i) { if (i === maxLines - 1 && out.length > maxLines) l = l.replace(/.{0,2}$/, '…'); g.fillText(l.trim(), x, y + i * lh); n++; });
    return n;
  }
  /* study stationery (2026-12-02): ivory card stock, ruled borders, serif type, muted inks, brass tacks — no emoji, no rainbow */
  var INK = '#2a2420', LEAD = '#7a6e60', CLARET = '#7a2a2a', GILT = '#a8894a', IVORY = '#e4d8c0';
  var SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, "Songti SC", "STSong", serif';
  var HAND = '"Snell Roundhand", "Bradley Hand", "Kaiti SC", "STKaiti", cursive';
  var ZH = '"Songti SC", "STSong", "Noto Serif CJK SC", serif';
  function hashOf(t) { var h = 7; t = String(t || ''); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
  function fontFor(text, size, weight, style) { return (style || '') + ' ' + (weight || 400) + ' ' + Math.round(size) + 'px ' + (/[㐀-鿿]/.test(text || '') ? ZH : SERIF); }
  /* letter-spaced small capitals, drawn letter by letter (canvas letterSpacing is not everywhere) */
  function caps(g, text, x, y, size, col, track, align, weight) {
    text = String(text || '').toUpperCase(); g.save(); g.font = (weight || 600) + ' ' + Math.round(size) + 'px ' + SERIF; g.fillStyle = col; g.textAlign = 'left';
    var sp = size * (track == null ? 0.18 : track), wd = 0, i; for (i = 0; i < text.length; i++) wd += g.measureText(text[i]).width + (i < text.length - 1 ? sp : 0);
    var cx = align === 'center' ? x - wd / 2 : (align === 'right' ? x - wd : x);
    for (i = 0; i < text.length; i++) { g.fillText(text[i], cx, y); cx += g.measureText(text[i]).width + sp; }
    g.restore(); return wd;
  }
  function rule(g, x1, y1, x2, y2, col, lw) { g.strokeStyle = col; g.lineWidth = lw || 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  /* a brass upholstery tack: domed, lit from the upper left, with its shadow on the card */
  function tack(g, cx, cy, s, col) {
    s = s || 1; var R = 8.5 * s; g.save();
    g.fillStyle = 'rgba(20,12,4,.38)'; g.beginPath(); g.ellipse(cx + 4 * s, cy + 5 * s, R, R * 0.7, 0.5, 0, 6.3); g.fill();
    var gr = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    if (col) { gr.addColorStop(0, 'rgba(255,255,255,.7)'); gr.addColorStop(0.3, col); gr.addColorStop(1, 'rgba(0,0,0,.6)'); }
    else { gr.addColorStop(0, '#fff3c8'); gr.addColorStop(0.28, '#d8b867'); gr.addColorStop(0.7, '#8a6a2a'); gr.addColorStop(1, '#4a3510'); }
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(60,40,10,.45)'; g.lineWidth = 0.8; g.stroke(); g.restore();
  }
  function binder(g, cx, top, s) {
    s = s || 1; var w = 46 * s, h = 22 * s;
    g.save(); g.translate(cx, top);
    g.fillStyle = 'rgba(20,12,4,.32)'; g.fillRect(-w / 2 + 5, 6, w, h);
    g.strokeStyle = '#c9b27a'; g.lineWidth = 3 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-w * 0.32, 2); g.lineTo(-w * 0.26, -20 * s); g.lineTo(w * 0.26, -20 * s); g.lineTo(w * 0.32, 2); g.stroke();
    var gr = g.createLinearGradient(0, -2, 0, h); gr.addColorStop(0, '#3a3a3c'); gr.addColorStop(0.45, '#151516'); gr.addColorStop(1, '#0b0b0c');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-w / 2, h); g.lineTo(-w / 2 + 5 * s, -2); g.lineTo(w / 2 - 5 * s, -2); g.lineTo(w / 2, h); g.closePath(); g.fill();
    g.restore();
  }
  /* card stock: laid lines, a soft lamp sheen, a double rule just inside the edge */
  function grain(g, x, y, w, h, seed) {
    var r = SpatialVoxel.rng(seed || 3), n = Math.round(w * h / 320), i;
    for (i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,96,60,.05)' : 'rgba(255,255,255,.3)'; g.fillRect(x + r() * w, y + r() * h, 1.6, 1.6); }
    g.fillStyle = 'rgba(130,105,70,.035)'; for (i = 3; i < h; i += 5) g.fillRect(x, y + i, w, 1);
    var sh = g.createLinearGradient(x, y, x + w, y + h); sh.addColorStop(0, 'rgba(255,255,255,.22)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(70,50,25,.09)');
    g.fillStyle = sh; g.fillRect(x, y, w, h);
  }
  var CUR = null, PAPERC = { white: '#faf7f0', kraft: '#d6bb8c', yellow: '#f6e7a8', blue: '#dfe6ea', grid: '#f8f4ea' };
  function paper(g, x, y, w, h, col, pin, ruled) {
    if (CUR && CUR.paper && PAPERC[CUR.paper]) col = PAPERC[CUR.paper];
    if (CUR && CUR.pin && CUR.pin !== 'auto') pin = null;              // the chosen fixing is drawn after the piece
    g.save(); g.shadowColor = 'rgba(28,16,6,.45)'; g.shadowBlur = 18; g.shadowOffsetX = 3; g.shadowOffsetY = 8; g.fillStyle = col || IVORY; g.fillRect(x, y, w, h); g.restore();
    grain(g, x, y, w, h, (x * 7 + y) | 0);
    if (ruled !== false) { g.strokeStyle = 'rgba(122,42,42,.38)'; g.lineWidth = 1.4; g.strokeRect(x + 7.5, y + 7.5, w - 15, h - 15); g.strokeStyle = 'rgba(122,42,42,.16)'; g.lineWidth = 1; g.strokeRect(x + 11.5, y + 11.5, w - 23, h - 23); }
    if (pin === 'clip') binder(g, x + w / 2, y + 2, Math.max(0.8, Math.min(1.3, w / 260)));
    else if (pin) tack(g, x + w / 2, y + 2, Math.max(0.9, Math.min(1.3, w / 200)));
  }
  function icon(g, sub, cx, cy, size, col) {                           // the subject's engraved mark (the same paths the flat board draws)
    if (typeof Path2D === 'undefined' || !sub.mark) return;
    g.save(); g.translate(cx - size / 2, cy - size / 2); g.scale(size / 24, size / 24);
    g.strokeStyle = col; g.lineWidth = 1.15; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(sub.mark)); g.restore();
  }
  function studiedDays() {
    var on = {}; Object.keys(S.opened || {}).forEach(function (d) { if (Object.keys(S.opened[d] || {}).length) on[d] = 1; });
    (S.mastered || []).forEach(function (m) { if (m.day && !m.undone) on[m.day] = 1; });
    Object.keys(S.words || {}).forEach(function (k) { var kn = (S.words[k] || {}).known || {}; Object.keys(kn).forEach(function (id) { on[kn[id]] = 1; }); });
    return on;
  }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function longDate(s) { var p = String(s).split('-'); return (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; }
  function paint() {
    if (!canvas) return;
    var g = canvas.getContext('2d'), r = SpatialVoxel.rng(7), i;
    /* a Victorian memo board: claret baize, a gilt ribbon lattice with a brass stud at every crossing (2026-12-02) */
    g.fillStyle = '#3e1216'; g.fillRect(0, 0, CW, CH);
    var FELT = ['rgba(120,40,44,.22)', 'rgba(20,4,6,.3)', 'rgba(150,60,60,.12)', 'rgba(30,8,10,.2)'];
    for (i = 0; i < 70000; i++) { g.fillStyle = FELT[(r() * 4) | 0]; g.fillRect(r() * CW, r() * CH, 1 + r() * 1.5, 1 + r() * 1.5); }
    var STEP = 230, RW = 13, d;
    g.save(); g.lineCap = 'butt';
    [1, -1].forEach(function (sg) { for (d = -CH; d < CW + CH; d += STEP) {
      var x0 = d, y0 = 0, x1 = d + sg * CH, y1 = CH;
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = RW + 4; g.beginPath(); g.moveTo(x0 + 3, y0 + 5); g.lineTo(x1 + 3, y1 + 5); g.stroke();
      var rg = g.createLinearGradient(x0, 0, x0 + RW, 0); g.strokeStyle = '#9c7c3e'; g.lineWidth = RW; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = 'rgba(255,230,160,.28)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 - 3, y0); g.lineTo(x1 - 3, y1); g.stroke();
      g.strokeStyle = 'rgba(70,45,10,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + RW / 2 - 1, y0); g.lineTo(x1 + RW / 2 - 1, y1); g.stroke();
    } });
    g.restore();
    for (var a = -CH; a < CW + CH; a += STEP) for (var b2 = -CH; b2 < CW + CH; b2 += STEP) {     // crossings of x−y = a and x+y = b2
      var cx = (a + b2) / 2, cy = (b2 - a) / 2; if (cx > -10 && cx < CW + 10 && cy > -10 && cy < CH + 10 && (Math.round((b2 - a) / STEP) % 1 === 0)) tack(g, cx, cy, 1.05);
    }    var lamp = g.createRadialGradient(CW * 0.26, CH * 0.1, 30, CW * 0.3, CH * 0.2, CW * 0.8); lamp.addColorStop(0, 'rgba(255,200,150,.12)'); lamp.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = lamp; g.fillRect(0, 0, CW, CH);
    var vg = g.createRadialGradient(CW / 2, CH / 2, CH * 0.42, CW / 2, CH / 2, CW * 0.72); vg.addColorStop(0, 'rgba(40,20,6,0)'); vg.addColorStop(1, 'rgba(40,20,6,.5)'); g.fillStyle = vg; g.fillRect(0, 0, CW, CH);
    layout().filter(function (it) { return !it.hidden; }).forEach(function (it) {
      var x = it.x / 100 * CW, y = it.y / 100 * CH, w = it.w / 100 * CW, h = it.h / 100 * CH, id = it.id;
      CUR = it; g.save();
      /* hung by hand, but carefully: barely off true */
      var tilt = it.rot || (id.indexOf('deco:') === 0 ? 0 : ((hashOf(id) % 13) - 6) / (id === 'title' ? 24 : 9)); it._tilt = tilt;
      if (tilt) { g.translate(x + w / 2, y + h / 2); g.rotate(tilt * Math.PI / 180); g.translate(-(x + w / 2), -(y + h / 2)); }
      var cr = it.crop; if (cr && (cr[0] || cr[1] || cr[2] || cr[3])) { g.beginPath(); g.rect(x + w * cr[3] / 100, y + h * cr[0] / 100, w * (1 - (cr[1] + cr[3]) / 100), h * (1 - (cr[0] + cr[2]) / 100)); g.clip(); }
      try {
        if (id.indexOf('deco:') === 0) paintDeco(g, it, x, y, w, h);
        else if (id === 'title') paintTitle(g, x, y, w, h);
        else if (id === 'countdown') paintCountdown(g, x, y, w, h);
        else if (id === 'progress') paintProgress(g, x, y, w, h);
        else if (id.indexOf('chart:') === 0 || id.indexOf('pin:') === 0) paintChart(g, id, x, y, w, h);
        else if (id === 'big3') paintBig3(g, x, y, w, h);
        else if (id === 'words') paintWords(g, x, y, w, h);
        else if (id === 'note') paintNote(g, x, y, w, h);
      } catch (e) {}
      g.restore(); g.save();
      if (it._tilt) { g.translate(x + w / 2, y + h / 2); g.rotate(it._tilt * Math.PI / 180); g.translate(-(x + w / 2), -(y + h / 2)); }
      try { if (id.indexOf('deco:') !== 0) paintFix(g, it, x, y, w, h); } catch (e2) {}
      g.restore(); CUR = null;
    });
    if (tex) tex.needsUpdate = true;
  }
  function paintTitle(g, x, y, w, h) {
    paper(g, x, y, w, h, IVORY, 'k');
    var pad = 30, d = new Date();
    g.fillStyle = INK; g.font = '400 ' + Math.round(h * 0.4) + 'px ' + SERIF; g.textBaseline = 'alphabetic';
    g.fillText('EC–6 Exam', x + pad, y + h * 0.56);
    caps(g, 'TExES Core Subjects · Study Studio', x + pad + 2, y + h * 0.8, h * 0.095, LEAD, 0.2);
    /* the week, as seven small dots under the date */
    var rx = x + w - pad;
    g.font = 'italic 400 ' + Math.round(h * 0.14) + 'px ' + SERIF; g.fillStyle = LEAD; g.textAlign = 'right';
    g.fillText(WEEKDAYS[d.getDay()] + ', ' + longDate(today()), rx, y + h * 0.38); g.textAlign = 'left';
    var on = studiedDays(), L = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], step = h * 0.15, rd = h * 0.045;
    for (var i = 6; i >= 0; i--) {
      var dd = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i), cx = rx - rd - (i) * step, cy = y + h * 0.62, hit = on[today(dd)];
      g.beginPath(); g.arc(cx, cy, rd, 0, 6.3);
      if (hit) { g.fillStyle = CLARET; g.fill(); } else { g.strokeStyle = 'rgba(42,36,32,.4)'; g.lineWidth = 1.2; g.stroke(); }
      if (i === 0) { g.beginPath(); g.arc(cx, cy, rd + 4, 0, 6.3); g.strokeStyle = CLARET; g.lineWidth = 1; g.stroke(); }
      caps(g, L[dd.getDay()], cx, cy + rd + h * 0.11, h * 0.07, LEAD, 0, 'center');
    }
  }
  function paintCountdown(g, x, y, w, h) {
    paper(g, x, y, w, h, IVORY, null, false);
    var band = h * 0.2; g.fillStyle = CLARET; g.fillRect(x, y, w, band);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y, w, 2);
    [0.22, 0.78].forEach(function (f) { tack(g, x + w * f, y + band * 0.5, 0.75); });
    caps(g, 'Examination', x + w / 2, y + band * 0.64, band * 0.26, '#f1e4cc', 0.24, 'center');
    g.strokeStyle = 'rgba(122,42,42,.3)'; g.lineWidth = 1.2; g.strokeRect(x + 7.5, y + band + 6.5, w - 15, h - band - 14);
    var n = Math.max(0, daysLeft());
    g.fillStyle = n <= 7 ? CLARET : INK; g.textAlign = 'center'; g.font = '400 ' + Math.round(h * 0.4) + 'px ' + SERIF;
    g.fillText(String(n), x + w / 2, y + h * 0.66);
    g.font = 'italic 400 ' + Math.round(h * 0.085) + 'px ' + SERIF; g.fillStyle = LEAD;
    g.fillText(n === 1 ? 'day remains' : 'days remain', x + w / 2, y + h * 0.77);
    rule(g, x + w * 0.3, y + h * 0.83, x + w * 0.7, y + h * 0.83, 'rgba(122,42,42,.35)', 1);
    caps(g, longDate(S.exam.date), x + w / 2, y + h * 0.91, h * 0.055, LEAD, 0.14, 'center');
    g.textAlign = 'left';
  }
  function paintProgress(g, x, y, w, h) {
    paper(g, x, y, w, h, IVORY, null);
    var rr = big3(), dn = rr.filter(function (q) { return q.card && q.card.complete; }).length, hv = rr.filter(function (q) { return q.card; }).length;
    var ws = wordState(), cols = [['Big Three', dn, hv || 3], ['Charts', chartsDone(), 5], ['Words', (ws || {}).knownToday || 0, 0]];
    cols.forEach(function (c, j) {
      var cx = x + w * (j + 0.5) / 3;
      if (j) rule(g, x + w * j / 3, y + h * 0.22, x + w * j / 3, y + h * 0.78, 'rgba(122,42,42,.25)', 1);
      g.textAlign = 'center'; g.fillStyle = INK; g.font = '400 ' + Math.round(h * 0.36) + 'px ' + SERIF;
      g.fillText(c[2] ? c[1] + '/' + c[2] : '+' + c[1], cx, y + h * 0.56);
      caps(g, c[0], cx, y + h * 0.78, h * 0.1, LEAD, 0.2, 'center');
    });
    g.textAlign = 'left';
  }
  function paintChart(g, id, x, y, w, h) {
    var sub, hk;
    if (id.indexOf('chart:') === 0) { sub = SUBJECTS.filter(function (s) { return 'chart:' + s.id === id; })[0]; hk = pick(sub.id); }
    else { hk = findCard(id.slice(4)); sub = hk ? (SUBJECTS.filter(function (s) { return s.id === subjectOf(hk.c); })[0] || SUBJECTS[4]) : SUBJECTS[4]; }
    paper(g, x, y, w, h, IVORY, 'k', false);
    /* a small poster: the subject's colour as a head band, the mark in a medallion, the chart's title, its gist, its state */
    g.fillStyle = sub.ink; g.fillRect(x, y, w, h * 0.012 + 3);
    g.strokeStyle = 'rgba(42,36,32,.2)'; g.lineWidth = 1; g.strokeRect(x + 7.5, y + 12.5, w - 15, h - 20);
    var pad = 16, top = y + h * 0.085;
    caps(g, 'Anchor Chart', x + w / 2, top, w * 0.036, LEAD, 0.24, 'center');
    caps(g, sub.name, x + w / 2, top + w * 0.075, w * 0.054, sub.ink, 0.14, 'center', 700);
    var mc = y + h * 0.3, mr = w * 0.17;
    g.beginPath(); g.arc(x + w / 2, mc, mr, 0, 6.3); g.fillStyle = 'rgba(42,36,32,.035)'; g.fill(); g.strokeStyle = sub.ink; g.globalAlpha = 0.55; g.lineWidth = 1.2; g.stroke();
    g.beginPath(); g.arc(x + w / 2, mc, mr - 5, 0, 6.3); g.lineWidth = 0.7; g.stroke(); g.globalAlpha = 1;
    icon(g, sub, x + w / 2, mc, mr * 1.15, sub.ink);
    var ty = y + h * 0.53;
    if (hk) {
      var done = crossed(hk.k.id), t = hk.k.title || '';
      g.fillStyle = INK; g.textAlign = 'center'; g.font = fontFor(t, w * 0.095);
      var nl = wrap(g, t, x + w / 2, ty, w - pad * 2, w * 0.11, 3);
      var ry = ty + (nl - 1) * w * 0.11 + w * 0.07;
      rule(g, x + w * 0.4, ry, x + w * 0.6, ry, 'rgba(122,42,42,.4)', 1);
      var m = clip(hk.k.meaning || hk.k.titleZh || hk.k.desc || '', 90); g.fillStyle = '#5a5046'; g.font = fontFor(m, w * 0.06);
      wrap(g, m, x + w / 2, ry + w * 0.1, w - pad * 2.4, w * 0.082, 5);
      var op = S.opened[today()] && S.opened[today()][hk.k.id];
      rule(g, x + 20, y + h - 40, x + w - 20, y + h - 40, 'rgba(42,36,32,.15)', 1);
      caps(g, done ? 'Mastered' : (op ? 'Seen today' : 'To study'), x + w / 2, y + h - 22, w * 0.04, done ? sub.ink : LEAD, 0.2, 'center');
      if (done) {
        g.save(); g.translate(x + w * 0.72, y + h * 0.4); g.rotate(-0.28); g.globalAlpha = 0.7; g.strokeStyle = sub.ink; g.lineWidth = 2.5;
        g.beginPath(); g.arc(0, 0, w * 0.15, 0, 6.3); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, w * 0.125, 0, 6.3); g.stroke();
        caps(g, 'Mastered', 0, w * 0.02, w * 0.045, sub.ink, 0.08, 'center', 700); g.restore();
      }
    } else {
      g.fillStyle = LEAD; g.textAlign = 'center'; g.font = 'italic 400 ' + Math.round(w * 0.07) + 'px ' + SERIF;
      g.fillText(chartsBoard() ? 'All mastered' : 'No charts yet', x + w / 2, ty);
    }
    g.textAlign = 'left';
  }
  function paintBig3(g, x, y, w, h) {
    paper(g, x, y, w, h, '#e6dcc6', 'k', false);
    var mx = x + h * 0.2;
    g.fillStyle = INK; g.font = 'italic 400 ' + Math.round(h * 0.14) + 'px ' + SERIF; g.fillText("Today's Three", mx + 14, y + h * 0.2);
    caps(g, longDate(today()), x + w - 22, y + h * 0.19, h * 0.055, LEAD, 0.16, 'right');
    rule(g, x + 10, y + h * 0.27, x + w - 10, y + h * 0.27, 'rgba(122,42,42,.45)', 1.2);
    rule(g, x + 10, y + h * 0.27 + 4, x + w - 10, y + h * 0.27 + 4, 'rgba(122,42,42,.2)', 1);
    rule(g, mx, y + h * 0.27, mx, y + h - 6, 'rgba(122,42,42,.4)', 1.2);                       // the margin
    var R = ['I', 'II', 'III'];
    big3().forEach(function (q, j) {
      var by = y + h * (0.47 + j * 0.2);
      rule(g, x + 10, by + h * 0.05, x + w - 10, by + h * 0.05, 'rgba(70,90,110,.2)', 1);
      g.fillStyle = CLARET; g.textAlign = 'center'; g.font = '400 ' + Math.round(h * 0.1) + 'px ' + SERIF; g.fillText(R[j], x + (mx - x) / 2 + 2, by + h * 0.01); g.textAlign = 'left';
      if (!q.card) return;
      var tx = mx + 18, txt = q.card.title || '', tw;
      g.fillStyle = '#2e2a3a'; g.font = '400 ' + Math.round(h * 0.12) + 'px ' + HAND; wrap(g, txt, tx, by + h * 0.01, w - (tx - x) - 60, h * 0.12, 1);
      tw = Math.min(g.measureText(txt).width, w - (tx - x) - 60);
      var bx = x + w - 40, bs = h * 0.075; g.strokeStyle = 'rgba(42,36,32,.55)'; g.lineWidth = 1.4; g.strokeRect(bx, by - bs, bs, bs);
      if (q.card.complete) {
        g.strokeStyle = CLARET; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx + bs * 0.15, by - bs * 0.5); g.lineTo(bx + bs * 0.42, by - bs * 0.1); g.lineTo(bx + bs * 1.1, by - bs * 1.15); g.stroke();
        rule(g, tx, by - h * 0.035, tx + tw, by - h * 0.035, 'rgba(46,42,58,.6)', 1.8);
      }
    });
  }
  function paintWords(g, x, y, w, h) {
    var st = wordState(), k = st && st.card;
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(0.035); paper(g, -w / 2 + 5, -h / 2 + 4, w, h, '#ece4d3', null, false); g.rotate(-0.06); paper(g, -w / 2 + 2, -h / 2 + 2, w, h, '#f1eadb', null, false); g.restore();
    paper(g, x, y, w, h, IVORY, 'k');
    caps(g, "Today's Words", x + w / 2, y + h * 0.14, w * 0.05, LEAD, 0.22, 'center');
    rule(g, x + w * 0.35, y + h * 0.18, x + w * 0.65, y + h * 0.18, 'rgba(122,42,42,.4)', 1);
    g.textAlign = 'center';
    if (k) {
      var t = k.title || ''; g.fillStyle = INK; g.font = fontFor(t, w * (t.length > 12 ? 0.1 : 0.13));
      var nl = wrap(g, t, x + w / 2, y + h * 0.47, w - 40, w * 0.13, 2);
      var m = clip(k.titleZh || k.meaning || '', 28);
      if (m) { g.fillStyle = '#5a5046'; g.font = fontFor(m, w * 0.065, 400, /[㐀-鿿]/.test(m) ? '' : 'italic'); wrap(g, m, x + w / 2, y + h * 0.47 + nl * w * 0.13 + w * 0.03, w - 40, w * 0.08, 2); }
      caps(g, st.left + ' to go · ' + st.knownToday + ' known today', x + w / 2, y + h - 26, w * 0.04, LEAD, 0.14, 'center');
    } else {
      g.fillStyle = LEAD; g.font = 'italic 400 ' + Math.round(w * 0.075) + 'px ' + SERIF;
      g.fillText(st ? 'Every word learned' : 'Choose a word list', x + w / 2, y + h * 0.52);
    }
    g.textAlign = 'left';
  }
  function paintNote(g, x, y, w, h) {
    paper(g, x, y, w, h, '#e9dfc6', 'k', false);
    caps(g, 'Memorandum', x + w / 2, y + h * 0.15, h * 0.065, CLARET, 0.3, 'center');
    rule(g, x + 14, y + h * 0.2, x + w - 14, y + h * 0.2, 'rgba(122,42,42,.4)', 1);
    for (var ly = y + h * 0.34; ly < y + h - 10; ly += h * 0.12) rule(g, x + 14, ly, x + w - 14, ly, 'rgba(70,90,110,.16)', 1);
    g.fillStyle = '#2e2a3a'; g.font = '400 ' + Math.round(h * 0.085) + 'px ' + HAND; wrap(g, S.note || '', x + 18, y + h * 0.32, w - 36, h * 0.12, 6);
  }
  function paintFix(g, it, x, y, w, h) {
    var f = it.pin; if (!f || f === 'auto' || f === 'none') return;
    if (f === 'tape') { g.fillStyle = 'rgba(226,212,178,.78)'; [[x - 6, -0.55], [x + w - 40, 0.55]].forEach(function (q) { g.save(); g.translate(q[0] + 23, y + 2); g.rotate(q[1]); g.fillRect(-26, -9, 52, 18); g.restore(); }); return; }
    if (f === 'clip') { binder(g, x + w / 2, y + 2, Math.max(0.8, Math.min(1.3, w / 260))); return; }
    if (!PINS[f]) return; tack(g, x + w / 2, y + 2, Math.max(0.9, Math.min(1.3, w / 200)), f === 'gold' ? null : PINS[f]);
  }
  function paintDeco(g, it, x, y, w, h) {
    var kind = it.id.split(':')[1];
    if (kind === 'tape') { g.fillStyle = TAPES[it.color] || TAPES.sun; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.25)'; for (var i = 0; i < w; i += 14) g.fillRect(x + i, y, 6, h); }
    else if (kind === 'sticker') { g.font = Math.round(Math.min(w, h) * 0.85) + 'px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.text || '⭐', x + w / 2, y + h / 2); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
    else if (kind === 'tag') { g.fillStyle = '#d8bd8f'; g.fillRect(x, y, w, h); g.fillStyle = '#6b4428'; g.beginPath(); g.arc(x + 12, y + h / 2, 5, 0, 6.3); g.fill(); g.fillStyle = '#2b2218'; g.font = '600 ' + Math.round(h * 0.42) + 'px "Bradley Hand","Kaiti SC",cursive'; g.textBaseline = 'middle'; g.fillText(it.text || '', x + 24, y + h / 2); g.textBaseline = 'alphabetic'; }
    else if (kind === 'arrow') { g.strokeStyle = 'rgba(44,42,39,.8)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + w * 0.04, y + h * 0.75); g.bezierCurveTo(x + w * 0.3, y + h * 0.15, x + w * 0.6, y + h * 0.15, x + w * 0.88, y + h * 0.5); g.stroke();
      g.beginPath(); g.moveTo(x + w * 0.76, y + h * 0.25); g.lineTo(x + w * 0.9, y + h * 0.5); g.lineTo(x + w * 0.74, y + h * 0.7); g.stroke(); }
  }
  function chartsDone() { var day = today(), n = 0; SUBJECTS.forEach(function (s) { var id = S.picks[day] && S.picks[day][s.id]; if (id && (crossed(id) || (S.opened[day] && S.opened[day][id]))) n++; }); return n; }

  /* the room's bulletin board object becomes the EC–6 board: bigger, the live picture on its cork, a panel instead of a feature */
  function attach(o, hostGetter) {
    if (hostGetter) HW = hostGetter;
    if (!canvas) { canvas = document.createElement('canvas'); canvas.width = CW; canvas.height = CH; }
    tex = new THREE.CanvasTexture(canvas); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
    plane = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.02), new THREE.MeshLambertMaterial({ map: tex, color: 0xe2d8cc }));   // a touch under white: the sheets sit in the room's lamplight, not lit from within
    /* the old placeholder cards and header bars would show through: only the frame + cork (the widest mesh) and the hit box stay */
    var frameMesh = null, wmax = 0;
    o.group.children.forEach(function (c) { if (!c.isMesh || c === o.hit || !c.geometry) return; c.geometry.computeBoundingBox(); var bb = c.geometry.boundingBox, w = bb.max.x - bb.min.x; if (w > wmax) { wmax = w; frameMesh = c; } });
    o.group.children.forEach(function (c) { if (c.isMesh && c !== o.hit && c !== frameMesh) c.visible = false; });
    plane.position.set(0, 0, 0.05); plane.receiveShadow = true; o.group.add(plane);
    o.group.scale.setScalar(1.3);
    o.name = 'EC–6 布告栏'; o.en = 'EC–6 bulletin board'; o.feature = 'ec6board';
    o.label = [0, 0.7, 0.05];
    o.panel = open;
    /* the close-up: straight in front of the board, ~1.9 m away, so the whole board fills the view */
    o.baseScale = 1.3;                                       // the room's hover easing keeps this size
    o.set = function () {};
    o.afterBuild = (function (prev) { return function () {
      if (prev) prev();
      var c = new THREE.Vector3(), nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(o.group.getWorldQuaternion(new THREE.Quaternion()));
      o.group.getWorldPosition(c);
      o.focus = { pos: [c.x + nrm.x * 2.6, c.y + 0.02, c.z + nrm.z * 2.6], look: [c.x, c.y, c.z] };
      o.labelAt = new THREE.Vector3(o.label[0], o.label[1], o.label[2]).applyMatrix4(o.group.matrixWorld);
    }; })(o.afterBuild);
    paint();
    return o;
  }
  /* repaint the 3D picture now and then (Kanban edits made elsewhere show up on the cork) */
  setInterval(function () { if (canvas && !el && !document.hidden) paint(); }, 20000);
  root.addEventListener('spatialhome:host', function () { setTimeout(paint, 200); });

  root.SpatialEC6 = {
    attach: attach, open: open, paint: paint, version: '1.0',
    _: { S: function () { return S; }, pick: pick, big3: big3, wordState: wordState, wordKnown: wordKnown, wordLater: wordLater, todoList: todoList, chartsBoard: chartsBoard, daysLeft: daysLeft, setHost: function (f) { HW = f; } }
  };
})(window);
