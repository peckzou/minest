/* Minest · Holographic Typography Lab — the Minest side (2026-11-13).
   holo-lab/index.html is the lab itself (full screen, its own three.js scene). This file opens it — from the console
   object in Spatial Home, or from the ◈ button in My World's console — and is its only link to Minest's data:
   · lists      the vocabulary lists on the Kanban (boards titled vocab / word / 单词 / 词汇), and the list the board's
                Today's Words uses, with the GPT Study "learned" marks
   · charts     every card of the EC–6 Anchor Charts board (subject = its column), today's picks first
   · knowledge  cards of boards titled knowledge / 知识
   · works      Type Workshop works (MinestBackpack.works)
   · knowledge  also the School City's skill cards the learner collected (MinestKnowledge 'uv:school:learner' and City
                mode's 'uv:city:skills'; names from school-city/skills.json): skill → its domain → thinking models of the
                Cognitive Toolkit that work in that domain (a fixed, hand-chosen list, SCHOOL_MODELS below); the newest 12
   · layout     the lab's own layout, kept in MinestKnowledge 'holo:layout' (and this device as a copy)
   Messages ({holo:1}): ready → content · save → keep the layout · edit → MinestAI.patchCard on the real card ·
   open → close the lab and open the original · close. Nothing here invents data; an edit is written only to the card
   whose id the lab sends back. */
(function (root) {
  'use strict';
  if (root.SpatialHoloLab) return;
  var WEB = 'https://minest-app.vercel.app/holo-lab/index.html', LKEY = 'minest.holoLab.layout.v1';
  function HW() { var B = root.SpatialBridge; try { var w = B && B.hostWindow && B.hostWindow(); if (w && w.MinestAI) return w; } catch (e) {} return root; }
  function AI() { var w = HW(); return w && w.MinestAI && w.MinestAI.boards ? w.MinestAI : null; }
  function KN() { var w = HW(); return (w && w.MinestKnowledge) || root.MinestKnowledge || null; }
  function boards() { var a = AI(); try { return a ? (a.boards() || []) : []; } catch (e) { return []; } }
  function plain(s) { return String(s || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*_`>|~]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function clip(s, n) { s = plain(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  var FIELD = {};                                                       // card id → the field its text came from (for edits)
  function textOf(k) { var f = k.meaning ? 'meaning' : k.titleZh ? 'titleZh' : k.desc ? 'desc' : 'meaning'; FIELD[k.id] = f; return clip(k[f] || '', 220); }
  /* 构词拆解 data for the Lab: morphemes, sense groups, the sentence by group and word (tools/cover-modes/explode.js) */
  function bdOf(k) { try { return root.MinestExplode && root.MinestExplode.breakdown ? root.MinestExplode.breakdown(k) : null; } catch (e) { return null; } }
  function tagsOf(k) { return (k.labels || k.tags || []).map(function (t) { return typeof t === 'string' ? t : (t && (t.name || t.label || t.title)) || ''; }).filter(Boolean).slice(0, 6); }
  var SUBS = [['ela', /language\s*arts|\bela\b|英语语言|reading|writing/i, 'Language Arts', '#2f6fd6'], ['math', /math/i, 'Math', '#d9463e'], ['sci', /science|科学/i, 'Science', '#2f9a5a'], ['ss', /social\s*studies|社会|history|geograph/i, 'Social Studies', '#b8862b']];
  function subOf(title) { for (var i = 0; i < SUBS.length; i++) if (SUBS[i][1].test(title || '')) return SUBS[i]; return ['other', null, 'Other', '#8a5ad0']; }

  /* ---- the School City's skill cards in 知识星图 */
  var SCHOOL_MODELS = {   // domain → Cognitive Toolkit thinking models (tools/toolkit/data/models.json ids) that are used in it
    math: [['first-principles', '第一性原理'], ['reductio', '归谬法'], ['base-rate', '基础比率检查']],
    ela: [['argument-map', '论证地图'], ['perspectives', '多重视角'], ['hermeneutic-circle', '诠释循环']],
    science: [['falsification-test', '证伪检验'], ['causal-analysis', '因果分析'], ['competing-hypotheses', '竞争假设分析']],
    social: [['stakeholder-ethics', '利益相关者分析'], ['systems-thinking', '系统思维'], ['social-contract', '社会契约检验']],
    tech: [['systems-thinking', '系统思维'], ['first-principles', '第一性原理'], ['premortem', '事前验尸']],
    arts: [['perspectives', '多重视角'], ['analogy-check', '类比检验'], ['phenomenological-description', '现象学描述']],
    life: [['stoic-control', '斯多葛控制二分'], ['opportunity-cost', '机会成本'], ['consequences-weighing', '后果权衡']]
  };
  var skillsTable = null, skillsAsked = false;
  function skillsUrl() {
    if (/^https?:$/.test(location.protocol)) return /\/spatial-home\//.test(location.pathname) ? '../school-city/skills.json' : 'school-city/skills.json';
    return 'https://minest-app.vercel.app/school-city/skills.json';
  }
  function askSkills() {
    if (skillsAsked || typeof fetch !== 'function') return; skillsAsked = true;
    fetch(skillsUrl()).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || d.v !== 1 || !Array.isArray(d.skills)) return; skillsTable = d;
      if (el && frame) post({ holo: 1, op: 'content', data: snapshot() });
    }).catch(function () { skillsAsked = false; });
  }
  function collected() {   // skill id → when it was last won (0: learned, time unknown), on any device of this account
    var K = KN(), done = {}, add = function (p) { if (p && typeof p === 'object') Object.keys(p).forEach(function (id) { if (p[id] && p[id].done === true && !(id in done)) done[id] = 0; }); };
    try { var l = K && K.get && K.get('uv:school:learner'); if (typeof l === 'string') l = JSON.parse(l);
      add(l && l.p); (l && Array.isArray(l.j) ? l.j : []).forEach(function (e) { if (Array.isArray(e) && e[1] === 3 && typeof e[2] === 'string' && e[2] in done) done[e[2]] = Math.max(done[e[2]], +e[0] || 0); }); } catch (e) {}
    try { var a = K && K.get && K.get('uv:city:skills'); if (typeof a === 'string') a = JSON.parse(a); add(a); } catch (e) {}
    return done;
  }
  /* first in the knowledge list (知识星图 shows its first 48): the newest 12 cards, their domains, two models a domain */
  function schoolStars(out) {
    if (!skillsTable) return;
    var done = collected(), dom = {}, mine = [], used = {}, models = {}, B = '学校之城 · 技能卡', D = '学校之城 · 领域', M = '思维模型 · Thinking Models';
    skillsTable.domains.forEach(function (d) { dom[d.id] = d; });
    skillsTable.skills.filter(function (k) { return k.id in done; }).sort(function (a, b) { return done[b.id] - done[a.id]; }).slice(0, 12).forEach(function (k) {
      used[k.d] = 1;
      mine.push({ id: 'school:' + k.id, t: done[k.id], title: clip((k.icon ? k.icon + ' ' : '') + k.zh, 80), text: clip(k.en + ' · ' + k.school + (k.s ? ' · ' + k.s : ''), 220), tags: k.s ? [k.s] : [], board: B, parents: dom[k.d] ? ['school:d:' + k.d] : [] });
    });
    Object.keys(used).forEach(function (d) {
      var info = dom[d]; if (!info) return;
      var ms = (SCHOOL_MODELS[d] || []).slice(0, 2);
      mine.push({ id: 'school:d:' + d, t: 0, title: info.icon + ' ' + info.zh, text: info.en + ' · 这个领域里常用的思维模型', tags: [], board: D, parents: ms.map(function (m) { return 'tm:' + m[0]; }) });
      ms.forEach(function (m) { if (!models[m[0]]) { models[m[0]] = 1; mine.push({ id: 'tm:' + m[0], t: 0, title: m[1], text: '认知工具箱 · Cognitive Toolkit', tags: [], board: M, parents: [] }); } });
    });
    out.knowledge = mine.concat(out.knowledge);
  }
  function snapshot() {
    var out = { lists: [], charts: [], knowledge: [], works: [], layout: null, demo: false }, B = boards(), E = root.SpatialEC6 && root.SpatialEC6._;
    /* lists */
    var gs = null; try { gs = JSON.parse(localStorage.getItem('minest.gptstudy.v1') || 'null'); } catch (e) {}
    var seen = {}, addList = function (b, c) {
      var key = 'b:' + b.id + ':' + c.id; if (seen[key] || out.lists.length >= 10) return; seen[key] = 1;
      var rec = gs && gs.lists && gs.lists[key], items = (c.cards || []).filter(function (k) { return k && k.title; }).slice(0, 80).map(function (k) {
        return { id: k.id, t: +k.createdAt || 0, bd: bdOf(k), title: clip(k.title, 60), text: textOf(k), learned: !!(rec && rec.cards && rec.cards[k.id] && rec.cards[k.id].learned), tags: tagsOf(k) }; });
      if (items.length) out.lists.push({ key: key, title: clip((c.title || '') + (b.title ? ' · ' + b.title : ''), 60), source: rec ? 'gptstudy' : 'kanban', items: items });
    };
    try { var ws = E && E.wordState(); if (ws && ws.L) addList(ws.L.b, ws.L.c); } catch (e) {}
    B.forEach(function (b) { if (/vocab|word|单词|词汇/i.test(b.title || '')) (b.columns || []).forEach(function (c) { addList(b, c); }); });
    /* Anchor Charts: today's picks first, then the rest of the board */
    var cb = null; try { cb = E && E.chartsBoard && E.chartsBoard(); } catch (e) {}
    if (!cb) cb = B.filter(function (b) { return /anchor/i.test(b.title || ''); })[0] || null;
    var picked = {}; ['ela', 'math', 'sci', 'ss', 'other'].forEach(function (s) { try { var h = E && E.pick(s); if (h && h.k) picked[h.k.id] = 1; } catch (e) {} });
    var S = null; try { S = E && E.S(); } catch (e) {}
    if (cb) (cb.columns || []).forEach(function (c) {
      var sub = subOf(c.title);
      (c.cards || []).forEach(function (k) { if (!k || !k.title || out.charts.length >= 120) return;
        out.charts.push({ id: k.id, t: +k.createdAt || 0, bd: bdOf(k), sub: sub[0], subName: sub[2], ink: sub[3], title: clip(k.title, 80), text: textOf(k), today: !!picked[k.id],
          mastered: !!(S && (S.mastered || []).some(function (m) { return m.id === k.id && !m.undone; })) }); });
    });
    out.charts.sort(function (a, b) { return (b.today ? 1 : 0) - (a.today ? 1 : 0); });
    /* knowledge */
    /* knowledge: the Knowledge tree is the Kanban itself (MinestKnowledge keeps each card's parents) — every board that is
       not a vocabulary list or the Anchor Charts board, boards titled knowledge / 知识 first */
    var K = KN(), kb = B.filter(function (b) { return !(cb && b.id === cb.id) && !/vocab|word|单词|词汇/i.test(b.title || ''); });
    kb.sort(function (a, b) { return (/knowledge|知识/i.test(b.title || '') ? 1 : 0) - (/knowledge|知识/i.test(a.title || '') ? 1 : 0); });
    kb.forEach(function (b) { (b.columns || []).forEach(function (c) { (c.cards || []).forEach(function (k) { if (!k || !k.title || out.knowledge.length >= 150) return;
      var par = []; try { par = (K && K.parentOf && K.parentOf(k.id)) || []; if (!Array.isArray(par)) par = par ? [par] : []; } catch (e) {}
      out.knowledge.push({ id: k.id, t: +k.createdAt || 0, bd: bdOf(k), title: clip(k.title, 80), text: textOf(k), tags: tagsOf(k).concat([plain(c.title)]).filter(Boolean), board: clip(b.title, 40), parents: par.slice(0, 6) }); }); }); });
    /* 3D Type works */
    try { var BP = root.MinestBackpack; if (BP && BP.works) out.works = BP.works().slice(-60).reverse().map(function (it) { return { id: it.id, word: clip(it.word, 40), mode: it.mode || 'neon', look: (it.look && it.look.gas) || it.gas || 'neon' }; }); } catch (e) {}
    schoolStars(out);
    out.layout = loadLayout();
    return out;
  }
  function loadLayout() { var K = KN(); try { var v = K && K.get && K.get('holo:layout'); if (v) return v; } catch (e) {} try { return JSON.parse(localStorage.getItem(LKEY) || 'null'); } catch (e) { return null; } }
  function saveLayout(l) { try { localStorage.setItem(LKEY, JSON.stringify(l)); } catch (e) {} var K = KN(); try { if (K && K.set) K.set('holo:layout', l); } catch (e) {} }

  function src() {
    if (/^https?:$/.test(location.protocol)) return /\/spatial-home\//.test(location.pathname) ? '../holo-lab/index.html' : 'holo-lab/index.html';
    return WEB;
  }
  var el = null, frame = null, done = null, saveT = 0;
  function post(m) { try { frame.contentWindow.postMessage(m, '*'); } catch (e) {} }
  /* the Holographic Workbench in 知识星图 keeps its links and groups in the Cognitive Toolkit's store — this page writes
     them (same records and write-time stamps as the toolkit, so its cloud sync carries them); boards are not touched */
  var TKP = 'minest.lab.kw.', TKM = 'minest.toolkit.meta', want = null, wiki = null;
  function wbAll() { var o = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(TKP) === 0) { var kk = k.slice(TKP.length); if (/^(kr|cc):/.test(kk)) o[kk] = JSON.parse(localStorage.getItem(k)); } } } catch (e) {} return o; }
  function wbWrite(k, v) { try { if (v == null) localStorage.removeItem(TKP + k); else localStorage.setItem(TKP + k, JSON.stringify(v)); var mt = JSON.parse(localStorage.getItem(TKM) || '{}'); mt[k] = Math.max(Date.now(), (mt[k] || 0) + 1); localStorage.setItem(TKM, JSON.stringify(mt)); } catch (e) {} }
  function finish(r) {
    if (!el) return; root.removeEventListener('message', onMsg);
    var e0 = el, watch = e0.classList.contains('from-watch'); el = null; frame = null;
    if (watch) e0.style.clipPath = 'circle(0 at var(--ox) var(--oy))'; else e0.style.opacity = '0';   // folds back into the watch
    setTimeout(function () { e0.remove(); try { root.dispatchEvent(new CustomEvent('minest:holo-closed')); } catch (er) {} }, watch ? 560 : 320);
    var f = done; done = null; if (f) f(r || null);
  }
  function onMsg(e) {
    var m = e.data; if (!el || !m || m.holo !== 1 || !frame || e.source !== frame.contentWindow) return;
    if (m.op === 'ready') { if (want) post({ holo: 1, op: 'mode', id: want }); if (wiki) post({ holo: 1, op: 'wiki', topic: wiki.topic, lang: wiki.lang }); post({ holo: 1, op: 'content', data: snapshot() }); if (el && (el.classList.contains('from-watch') || wiki)) post({ holo: 1, op: 'boot' }); }   // the watch or ◉ 全息概览 already was the tap
    else if (m.op === 'wb-get') post({ holo: 1, op: 'wb', data: wbAll() });
    else if (m.op === 'wb-write' && typeof m.key === 'string' && /^(kr|cc):[A-Za-z0-9_-]+$/.test(m.key)) wbWrite(m.key, m.value);
    else if (m.op === 'toolkit') { var tw = HW(), q = { input: String(m.input || '').slice(0, 200), card: m.card || null }; finish(null); setTimeout(function () { try { var O = tw.MinestOmni || root.MinestOmni; if (O) O.openCard(q.card || 'compass', q.input); else (tw.MinestToolkitHost || root.MinestToolkitHost).open(q); } catch (er) {} }, 360); }
    else if (m.op === 'close') finish(null);
    else if (m.op === 'save' && m.layout && typeof m.layout === 'object') { clearTimeout(saveT); var l = m.layout; saveT = setTimeout(function () { saveLayout(l); }, 400); }
    else if (m.op === 'edit' && m.id && /^(school|tm):/.test(String(m.id))) post({ holo: 1, op: 'toast', text: '这是学校之城和认知工具箱的内容，不在这里修改' });
    else if (m.op === 'edit' && m.id) {
      var a = AI(); if (!a || !a.patchCard) { post({ holo: 1, op: 'toast', text: 'Minest 还没准备好，没有保存' }); return; }
      var patch = {}; if (typeof m.title === 'string' && m.title.trim()) patch.title = m.title.trim().slice(0, 200);
      if (typeof m.text === 'string') patch[FIELD[m.id] || 'meaning'] = m.text.slice(0, 2000);
      try { a.patchCard(m.id, patch); post({ holo: 1, op: 'toast', text: '已写回原卡片' }); } catch (er) { post({ holo: 1, op: 'toast', text: '没能写回：' + (er && er.message || er) }); return; }
      setTimeout(function () { if (el) post({ holo: 1, op: 'content', data: snapshot() }); }, 400);
    }
    else if (m.op === 'open') {
      var id = m.id;
      var sk = /^school:(?!d:)([\w-]{1,80})$/.exec(String(id || '')), w0 = HW();
      if (/^(school|tm):/.test(String(id || ''))) {   // a skill card opens the School City at it; a domain or a model, the School City / the toolkit
        finish(null);
        setTimeout(function () { try {
          if (/^tm:/.test(id)) { var O = w0.MinestOmni || root.MinestOmni; if (O && O.openCard) O.openCard('models', ''); }
          else if (w0.MinestSchoolCity) w0.MinestSchoolCity.open(sk ? sk[1] : '');
        } catch (er) {} }, 340);
      }
      else if (m.kind === 'work') finish({ feature: 'type3d' });
      else if (m.kind === 'list' && m.key) { var p = String(m.key).split(':'); finish({ feature: 'kanban', after: function (w) { setTimeout(function () { try { w.MinestAI.showList(p[1], p[2]); } catch (er) {} }, 120); } }); }
      else finish({ feature: 'kanban', after: id ? function (w) { setTimeout(function () { try { w.MinestAI.openCard(id); } catch (er) {} }, 120); } : null });
    }
  }
  /** open the lab; cb(null) = back where you were, cb({feature, after}) = open that in Minest */
  /** opts.mode: start in that mode (e.g. 'stars' = 知识星图) · opts.from {x,y}: unfold from that point (the knowledge watch)
      opts.wiki {topic, lang}: show that concept's Wikipedia article as a bubble map in 知识星图 (the Knowledge Graph's ◉) */
  function open(cb, opts) {
    if (el) return; done = cb || null; opts = opts || {}; want = opts.mode || null; askSkills();
    wiki = opts.wiki && typeof opts.wiki.topic === 'string' && opts.wiki.topic.trim() ? { topic: opts.wiki.topic.trim().slice(0, 120), lang: opts.wiki.lang === 'zh' || opts.wiki.lang === 'en' ? opts.wiki.lang : null } : null;
    if (wiki) want = 'stars';
    el = document.createElement('div'); el.id = 'mn-holo-lab';
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483620;background:#02060a;opacity:0;transition:opacity .3s';   // above Spatial Home (2147483600)
    if (opts.from) { var fx = Math.max(0, Math.min(innerWidth, opts.from.x)), fy = Math.max(0, Math.min(innerHeight, opts.from.y)); el.classList.add('from-watch'); el.style.setProperty('--ox', fx + 'px'); el.style.setProperty('--oy', fy + 'px');
      el.style.opacity = '1'; el.style.clipPath = 'circle(0 at var(--ox) var(--oy))'; el.style.transition = 'clip-path .55s cubic-bezier(.3,.7,.2,1)'; requestAnimationFrame(function () { requestAnimationFrame(function () { if (el) el.style.clipPath = 'circle(150% at var(--ox) var(--oy))'; }); }); }
    frame = document.createElement('iframe'); frame.title = '全息文字操作台 · Holographic Typography Lab'; frame.setAttribute('allow', 'fullscreen; autoplay; clipboard-write');
    frame.style.cssText = 'border:0;width:100%;height:100%;display:block'; frame.src = src(); el.appendChild(frame); document.body.appendChild(el);
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    root.addEventListener('message', onMsg);
    requestAnimationFrame(function () { if (el) el.style.opacity = '1'; });
  }

  /* My World: a ◈ 全息操作台 button in the console (the room has the console object itself) */
  function fromMyWorld(r) {
    if (!r) return; var a = root.MinestAI;
    try { if (root.MinestUniverse && root.MinestUniverse.close) root.MinestUniverse.close(); } catch (e) {}
    if (r.feature === 'type3d' && root.MinestType3D) { root.MinestType3D.open(); return; }
    if (r.after && a) setTimeout(function () { r.after(root); }, 200);
  }
  setInterval(function () {
    var acts = document.querySelector('aside.wf .wf-acts'); if (!acts || acts.querySelector('[data-holo-lab]')) return;
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-holo-lab', ''); b.title = '全息文字操作台 · Holographic Typography Lab';
    b.innerHTML = '<i>◈</i>全息操作台'; b.addEventListener('click', function (e) { e.stopPropagation(); open(fromMyWorld); });
    acts.appendChild(b);
  }, 900);

  root.SpatialHoloLab = { open: open, close: function () { finish(null); }, isOpen: function () { return !!el; }, snapshot: snapshot, version: '1.0' };
})(window);
