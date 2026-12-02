/* Minest · 我的物质世界博览会 2.0 — what you do on the island: walk up to a hut or a stall, look at a thing, read what
   it teaches, keep it in the backpack, ask the walkie-talkie the way, follow the notebook's quests. */
(function () {
  'use strict';
  var W = window.MW2, M = W.M, T = W.T, P = W.P, places = W.places;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var KEY = 'minest.mw2.v1', save = { pack: [], done: [] };
  // read again before every change, so two open tabs add to the same backpack instead of overwriting each other
  function load() { try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && Array.isArray(raw.pack)) { save.pack = raw.pack.filter(function (id) { return M.thing(id); }); save.done = Array.isArray(raw.done) ? raw.done : []; } } catch (e) {} }
  load();
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

  /* ---------- language: English unless Minest's shared setting says Chinese ---------- */
  var EN = window.MW2_EN || { STAGES: [], NODES: {}, BRANDS: {}, THINGS: {} }, LANG_KEY = 'minest.lang', lang = 'en';
  try { if (localStorage.getItem(LANG_KEY) === 'zh') lang = 'zh'; } catch (e) {}
  function tr(zh, en) { return lang === 'en' ? en : zh; }
  function pn(p) { return tr(p.name, p.en); }
  function pa(p) { return tr(p.about || p.en, EN.BRANDS[p.id] || p.name); }
  function tn(t) { var e = t.en.replace(/[\u4e00-\u9fff]+/g, '').trim(); return tr(t.name, e.charAt(0).toUpperCase() + e.slice(1)); }
  function nn(n) { return lang === 'en' && EN.NODES[n.id] ? EN.NODES[n.id][0] : n.name; }
  function na(n) { return lang === 'en' && EN.NODES[n.id] ? EN.NODES[n.id][1] : n.about; }
  function sn(st) { return lang === 'en' && EN.STAGES[st.id] ? EN.STAGES[st.id][0] : st.name; }
  function sa(st) { return lang === 'en' && EN.STAGES[st.id] ? EN.STAGES[st.id][1] : st.age; }
  function sub(s) { return tr(s.name, s.en); }
  function ta(t) {
    if (lang !== 'en') return t.about;
    if (EN.THINGS[t.id]) return EN.THINGS[t.id];
    var n = t.ideas.map(function (id) { return nn(M.node(id)).toLowerCase(); });
    return 'It can teach you about ' + n[0] + ', ' + n[1] + ' and ' + n[2] + '.';
  }
  function setLang(l) {
    lang = l === 'zh' ? 'zh' : 'en';
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    paintStatic();
    redraw();
  }
  function redraw() { if (!sheet.hidden && stack.length) stack[stack.length - 1](); }
  function paintStatic() {
    document.documentElement.lang = tr('zh-Hans', 'en');
    document.title = tr('Minest · 我的物质世界博览会 2.0', 'Minest · My Material World Expo 2.0');
    var al = { quest: ['任务本', 'Quest notebook'], pause: ['暂停与菜单', 'Pause and menu'], lens: ['搜索 500 件东西', 'Search the 500 things'], pack: ['背包', 'Backpack'], talkie: ['对讲机：问向导', 'Walkie-talkie: ask the guide'], langBtn: ['Switch to English', '切换到中文'],
      gl: ['我的物质世界博览会 2.0：一座小岛上的 20 座建筑和 24 个集市摊位，摆着 500 件东西。', 'My Material World Expo 2.0: an island with 20 houses and 24 market stalls holding 500 things.'] };
    for (var id in al) if ($(id)) $(id).setAttribute('aria-label', tr(al[id][0], al[id][1]));
    $('langBtn').textContent = tr('EN', '中文');
    places.forEach(function (p) {
      var tex = W.labelTexture(pn(p), W.STAGE_COLORS[p.stage]), old = p.label.material.map;
      p.label.material.map = tex; p.label.material.needsUpdate = true; p.label.scale.set(1.35 * tex.userData.ratio, 1.35, 1);
      if (old) old.dispose();
    });
    near = null; $('prompt').hidden = true; $('bubbles').hidden = true;
    questPaint();
  }
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { load(); badge(); questPaint(); redraw(); }
    if (e.key === LANG_KEY && (e.newValue === 'zh' || e.newValue === 'en') && e.newValue !== lang) { lang = e.newValue; paintStatic(); redraw(); }
  });
  function has(id) { return save.pack.indexOf(id) >= 0; }
  function placeOf(t) { for (var i = 0; i < places.length; i++) if (places[i].things.indexOf(t) >= 0) return places[i]; return null; }

  /* ---------- models: one download per .glb, shown only on the stalls near you ---------- */
  var loader = new T.GLTFLoader(), cache = {};
  function model(name) {
    if (!cache[name]) cache[name] = new Promise(function (ok) {
      loader.load('../material-world/models/' + name + '.glb', function (g) {
        g.scene.traverse(function (o) { if (o.material && o.material.map) { o.material.map.encoding = T.LinearEncoding; o.material.map.needsUpdate = true; } });
        var b = new T.Box3().setFromObject(g.scene), s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3());
        g.scene.position.set(-c.x, -b.min.y, -c.z);
        var w = new T.Group(); w.add(g.scene); w.userData.max = Math.max(s.x, s.y, s.z) || 1;
        ok(w);
      }, undefined, function () { ok(null); });
    });
    return cache[name];
  }
  function instance(t, size) {
    return model(t.model || t.id).then(function (w) {
      if (!w) return null;
      var o = w.clone(true); o.scale.setScalar(size / w.userData.max);
      return o;
    });
  }
  function stock(p) {
    if (p.stocked) return;
    p.stocked = new T.Group(); p.group.add(p.stocked);
    var shown = p.things.slice(0, 10);
    shown.forEach(function (t, i) {
      var s = p.slots[i], holder = p.stocked;
      instance(t, p.size || 1.3).then(function (o) { if (!o || p.stocked !== holder) return; o.position.set(s.x, s.y, s.z); o.rotation.y = (i * 1.7) % 6.28; holder.add(o); });
    });
  }
  function unstock(p) { if (p.stocked) { p.group.remove(p.stocked); p.stocked = null; } }

  /* ---------- keys, the white joystick, drag to look ---------- */
  var sheet = $('sheet'), near = null;
  function sheetOpen() { return !sheet.hidden; }
  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Escape') closeAll(); return; }
    var k = e.key.toLowerCase();
    if (k === 'escape') { if (sheetOpen()) closeAll(); else if (!$('bubbles').hidden) $('bubbles').hidden = true; else menu(); return; }
    if (sheetOpen()) return;
    W.keys[k] = true;
    if ((k === 'e' || k === 'enter') && near) openPlace(near);
    if (k === 'b') backpack();
    if (k === '/' || k === 'f') { e.preventDefault(); search(); }
    if (k === 'm') bird();
  });
  window.addEventListener('keyup', function (e) { W.keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', function () { for (var k in W.keys) W.keys[k] = false; });
  var pad = $('pad'), knob = $('knob'), padId = null;
  function padMove(e) {
    if (e.pointerId !== padId) return;
    var r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    W.joy.x = x; W.joy.y = y; knob.style.transform = 'translate(' + x * r.width * 0.36 + 'px,' + y * r.height * 0.36 + 'px)';
  }
  function padEnd(e) { if (e.pointerId !== padId) return; padId = null; W.joy.x = W.joy.y = 0; knob.style.transform = ''; }
  pad.addEventListener('pointerdown', function (e) { padId = e.pointerId; pad.setPointerCapture(padId); padMove(e); e.preventDefault(); });
  pad.addEventListener('pointermove', padMove); pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);
  var drag = null, cv = W.canvas;
  cv.addEventListener('pointerdown', function (e) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); $('bubbles').hidden = true; });
  cv.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    if (P.bird) return;
    P.yaw -= (e.clientX - drag.x) * 0.006; P.pitch = Math.max(-0.05, Math.min(1.35, P.pitch + (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  function dragEnd(e) { if (drag && drag.id === e.pointerId) drag = null; }
  cv.addEventListener('pointerup', dragEnd); cv.addEventListener('pointercancel', dragEnd);
  cv.addEventListener('wheel', function (e) { e.preventDefault(); P.dist = Math.max(5, Math.min(P.bird ? 1500 : 460, P.dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });

  /* ---------- finding the way: along the sand ring, never through a hut ---------- */
  var RING = W.RING;
  var MAIN = { x: 0, z: 0, ring: RING }, OLDI = { x: W.old.x, z: W.old.z, ring: W.old.ring };
  function isl(x, z) { return Math.hypot(x - OLDI.x, z - OLDI.z) < W.old.r + 12 ? OLDI : MAIN; }
  function walkTo(x, z, done) {
    var pts = [], src = isl(P.x, P.z), dst = isl(x, z), b = W.bridge;
    function leg(I, fx, fz, tx, tz) {
      if (Math.hypot(tx - fx, tz - fz) > 26) {
        var a0 = Math.atan2(fz - I.z, fx - I.x), a1 = Math.atan2(tz - I.z, tx - I.x), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), n = Math.max(1, Math.ceil(Math.abs(da) / 0.08));
        for (var i = 0; i <= n; i++) pts.push([I.x + Math.cos(a0 + da * i / n) * I.ring, I.z + Math.sin(a0 + da * i / n) * I.ring]);
      }
      pts.push([tx, tz]);
    }
    if (src === dst) leg(src, P.x, P.z, x, z);
    else {
      var e1 = src === MAIN ? [b.ax, b.az] : [b.bx, b.bz], e2 = src === MAIN ? [b.bx, b.bz] : [b.ax, b.az];
      leg(src, P.x, P.z, e1[0], e1[1]); pts.push(e2); leg(dst, e2[0], e2[1], x, z);
    }
    (function next() { var q = pts.shift(); P.auto = { x: q[0], z: q[1], done: pts.length ? next : done }; })();
  }
  function goPlace(p, then) { closeAll(); $('bubbles').hidden = true; say(tr('去 ', 'To ') + pn(p)); walkTo(p.x + p.fx * 7, p.z + p.fz * 7, function () { P.face = Math.atan2(-p.fx, -p.fz); if (then) then(); else openPlace(p); }); }

  /* ---------- sheets ---------- */
  var cardView = null;
  /* a small picture of each model for the grids, drawn once */
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', thumbs = {}, thumbQ = [], thumbBusy = false;
  function thumbNext() {
    if (thumbBusy || !thumbQ.length) return;
    var name = thumbQ.shift();
    if (thumbs[name] || !view() || cardView.thing) { if (cardView && cardView.thing) thumbQ.unshift(name); else thumbNext(); return; }
    thumbBusy = true;
    model(name).then(function (w) {
      thumbBusy = false;
      if (w && !cardView.thing) {
        var o = w.clone(true); o.scale.setScalar(2.1 / w.userData.max); o.rotation.y = -0.6;
        while (cardView.holder.children.length) cardView.holder.remove(cardView.holder.children[0]);
        cardView.holder.rotation.y = 0; cardView.holder.add(o);
        cardView.r.setSize(152, 116, false); cardView.cam.aspect = 152 / 116; cardView.cam.updateProjectionMatrix();
        cardView.r.render(cardView.sc, cardView.cam);
        thumbs[name] = cardView.canvas.toDataURL('image/png');
        var imgs = sheet.querySelectorAll('img[data-m="' + name + '"]');
        for (var i = 0; i < imgs.length; i++) imgs[i].src = thumbs[name];
      } else if (w) thumbQ.unshift(name);
      setTimeout(thumbNext, 0);
    });
  }
  function fillThumbs() {
    var imgs = sheet.querySelectorAll('img[data-m]'), seen = {};
    thumbQ = [];
    for (var i = 0; i < imgs.length; i++) { var n = imgs[i].getAttribute('data-m'); if (!thumbs[n] && !seen[n]) { seen[n] = 1; thumbQ.push(n); } }
    thumbNext();
  }
  function showSheet(html, cls) { sheet.className = cls || ''; sheet.innerHTML = html; sheet.hidden = false; document.body.classList.toggle('sheet', cls !== 'sea'); fillThumbs(); sheet.scrollTop = 0; W.paused = true; near = null; $('near').hidden = $('prompt').hidden = true; $('bubbles').hidden = true; }
  function closeSheet() { document.body.classList.remove('sheet'); sheet.hidden = true; sheet.innerHTML = ''; W.paused = false; thumbQ = []; cardView && (cardView.thing = null); }
  var stack = [];
  function push(fn) { stack.push(fn); fn(); }
  function back() { stack.pop(); var f = stack[stack.length - 1]; if (f) f(); else closeSheet(); }
  function closeAll() { stack = []; closeSheet(); }
  sheet.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a'), v = b.getAttribute('data-v');
    if (a === 'x') closeAll();
    else if (a === 'back') back();
    else if (a === 'thing') push(function () { thingCard(M.thing(v)); });
    else if (a === 'idea') push(function () { ideaSheet(M.node(v)); });
    else if (a === 'keep') keep(M.thing(v));
    else if (a === 'go') { var p = places.filter(function (q) { return q.id === v; })[0]; stack = []; goPlace(p); }
    else if (a === 'bird') { closeAll(); bird(); }
    else if (a === 'beach') { closeAll(); birdOld = null; P.bird = null; P.auto = null; P.x = W.start.x; P.z = W.start.z; P.yaw = 0; P.pitch = 0.2; P.dist = 11; }
    else if (a === 'lang') setLang(lang === 'en' ? 'zh' : 'en');
    else if (a === 'stage') { searchStage = v === '' ? -1 : +v; renderSearch(); }
  });
  function cell(t) {
    return '<button type="button" class="cell' + (has(t.id) ? ' have' : '') + '" data-a="thing" data-v="' + esc(t.id) + '"><i class="dot" style="background:' + W.STAGE_COLORS[t.stage] + '"></i><img alt="" data-m="' + esc(t.model || t.id) + '" src="' + (thumbs[t.model || t.id] || BLANK) + '"><span>' + esc(tn(t)) + '</span><small>' + esc(tr(t.en, t.name)) + '</small></button>';
  }
  function head(title, sub, hasBack) {
    return (hasBack ? '<button type="button" class="back" data-a="back" aria-label="' + tr('返回', 'Back') + '">‹</button>' : '') + '<button type="button" class="x" data-a="x" aria-label="' + tr('关闭', 'Close') + '">✕</button>' +
      '<div class="head"><span class="blk">' + esc(title) + '</span>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
  }
  function openPlace(p) { stack = []; push(function () { placeSheet(p); }); }
  function placeSheet(p) {
    if (cardView) cardView.thing = null;
    var st = M.STAGES[p.stage];
    showSheet(head(pn(p), pa(p) + ' · ' + sn(st) + tr('（', ' (') + sa(st) + tr('）· ', ') · ') + p.things.length + tr(' 件', ' things'), stack.length > 1) +
      '<div class="panel"><div class="grid">' + p.things.map(cell).join('') + '</div></div>');
  }
  function ideaSheet(n) {
    if (cardView) cardView.thing = null;
    var list = M.THINGS.filter(function (t) { return t.ideas.indexOf(n.id) >= 0; });
    showSheet(head(nn(n), na(n) + tr(' 岛上有 ' + list.length + ' 件东西能讲这件事。', ' ' + list.length + ' things on the island can teach this.'), stack.length > 1) + '<div class="panel"><div class="grid">' + list.slice(0, 150).map(cell).join('') + '</div></div>');
  }
  function thingCard(t) {
    var p = placeOf(t), st = M.STAGES[t.stage];
    showSheet((stack.length > 1 ? '<button type="button" class="back" data-a="back" aria-label="' + tr('返回', 'Back') + '">‹</button>' : '') + '<button type="button" class="x" data-a="x" aria-label="' + tr('关闭', 'Close') + '">✕</button>' +
      '<div class="one"><div class="card"><div class="stage" id="cardStage">' + t.icon + '</div>' +
      '<span class="blk">' + esc(tn(t)) + '</span><div class="en">' + esc(tr(t.en, t.name)) + '</div>' +
      '<div class="meta"><span>' + tr('第 ' + t.num + ' 件', 'No. ' + t.num) + '</span><span>·</span><span>' + esc(sn(st)) + ' ' + esc(sa(st)) + '</span>' + (p ? '<span>·</span><span>' + esc(pn(p)) + '</span>' : '') + '</div>' +
      '<p>' + esc(ta(t)) + '</p><div class="row">' +
      (p ? '<button type="button" class="pill grey" data-a="go" data-v="' + esc(p.id) + '">' + tr('带我去看', 'Take me there') + '</button>' : '') +
      '<button type="button" class="pill" data-a="keep" data-v="' + esc(t.id) + '">' + (has(t.id) ? tr('从背包拿出来', 'Take out of backpack') : tr('放进背包', 'Keep in backpack')) + '</button></div></div>' +
      '<div class="prints">' + t.ideas.map(function (id) { var n = M.node(id), s = M.subject(n.subject); return '<button type="button" class="print" data-a="idea" data-v="' + esc(id) + '"><small>' + tr('它能教你 · ', 'It teaches · ') + esc(sub(s)) + '</small><b>' + esc(nn(n)) + '</b><span>' + esc(na(n)) + '</span></button>'; }).join('') + '</div></div>');
    spin(t);
  }
  function keep(t) {
    load();
    var i = save.pack.indexOf(t.id);
    if (i >= 0) save.pack.splice(i, 1); else save.pack.push(t.id);
    store(); badge(); questCheck(i < 0);
    stack[stack.length - 1]();
  }
  function badge() { var n = $('packN'); n.textContent = save.pack.length; n.hidden = !save.pack.length; }
  function backpack() {
    stack = []; push(function () {
      if (cardView) cardView.thing = null;
      var list = save.pack.map(M.thing).reverse();
      showSheet(head(tr('我的背包', 'My backpack'), tr('你留下的东西 · ', 'Things you kept · ') + list.length + ' / ' + M.THINGS.length) + '<div class="panel">' +
        (list.length ? '<div class="grid">' + list.map(cell).join('') + '</div>' : '<div class="empty">' + tr('背包还是空的。走到一个摊位前，挑一件东西，放进来。', 'Your backpack is empty. Walk up to a stall, pick a thing, and keep it.') + '</div>') + '</div>');
    });
  }
  var searchStage = -1, searchQ = '';
  function renderSearch() {
    var q = searchQ.trim().toLowerCase();
    var list = M.THINGS.filter(function (t) { return (searchStage < 0 || t.stage === searchStage) && (!q || (t.name + ' ' + t.en + ' ' + t.about).toLowerCase().indexOf(q) >= 0); });
    thumbQ = [];
    $('found').innerHTML = (list.length ? '<div class="grid">' + list.slice(0, 120).map(cell).join('') + '</div>' : '<div class="empty">' + tr('没有找到。换个词试试。', 'Nothing found. Try another word.') + '</div>') +
      (list.length > 120 ? '<p class="note">' + tr('先显示 120 件，共 ' + list.length + ' 件。再多打几个字。', 'Showing 120 of ' + list.length + '. Type a little more.') + '</p>' : '');
    fillThumbs();
    var tabs = sheet.querySelectorAll('.stageTabs button');
    for (var i = 0; i < tabs.length; i++) tabs[i].className = (tabs[i].getAttribute('data-v') === (searchStage < 0 ? '' : String(searchStage))) ? 'on' : '';
  }
  function search() {
    stack = []; push(function () {
      if (cardView) cardView.thing = null;
      showSheet(head(tr('找一件东西', 'Find a thing'), tr('岛上一共 ' + M.THINGS.length + ' 件', M.THINGS.length + ' things on the island')) + '<div class="panel"><input id="q" type="search" placeholder="' + tr('名字，比如 积木 / piano', 'A name, like piano or 积木') + '" autocomplete="off" value="' + esc(searchQ) + '">' +
        '<div class="stageTabs"><button type="button" data-a="stage" data-v="">' + tr('全部', 'All') + '</button>' + M.STAGES.map(function (s) { return '<button type="button" data-a="stage" data-v="' + s.id + '">' + esc(sn(s)) + '</button>'; }).join('') + '</div><div id="found"></div></div>');
      $('q').addEventListener('input', function () { searchQ = this.value; renderSearch(); });
      renderSearch();
    });
  }
  function menu() {
    stack = []; push(function () {
      showSheet('<button type="button" class="x" data-a="x" aria-label="' + tr('继续', 'Resume') + '">✕</button><div class="menu"><span class="blk">' + tr('暂停', 'Paused') + '</span>' +
        '<button type="button" class="pill" data-a="x">' + tr('继续逛', 'Keep exploring') + '</button>' +
        '<button type="button" class="pill grey" data-a="bird">' + (birdOld ? tr('回到身边', 'Back to the child') : tr('俯瞰全岛', 'See the whole island')) + '</button>' +
        '<button type="button" class="pill grey" data-a="beach">' + tr('回到沙滩', 'Back to the beach') + '</button>' +
        '<button type="button" class="pill grey" data-a="lang">' + tr('Switch to English', '切换到中文') + '</button>' +
        '<a class="pill grey" href="../material-world/">' + tr('打开博览会 1.0', 'Open Expo 1.0 (Chinese)') + '</a>' +
        '<a class="pill grey" href="../magic-platform/">' + tr('9¾ 魔法世界', 'Platform 9¾') + '</a>' +
        '<p>' + tr('W A S D 或摇杆走路 · 拖动转视角 · 滚轮远近 · E 看摊位 · B 背包 · F 搜索 · M 俯瞰', 'W A S D or the joystick to walk · drag to look · wheel to zoom · E open a stall · B backpack · F search · M whole island') + '</p><p>' + esc(tr(M.NOTE || '', EN.NOTE || '')) + '</p></div>', 'sea');
    });
  }
  var birdOld = null;
  function bird() {
    if (birdOld) { P.dist = birdOld[0]; P.pitch = birdOld[1]; P.yaw = birdOld[2]; birdOld = null; P.bird = null; return; }
    // both islands and the bridge, whatever the shape of the screen
    birdOld = [P.dist, P.pitch, P.yaw];
    var asp = W.canvas.clientWidth / Math.max(1, W.canvas.clientHeight);
    P.bird = { x: W.old.x * 0.32, z: W.old.z * 0.32 }; P.yaw = 0; P.pitch = 1.05; P.dist = asp < 1 ? 620 / Math.max(0.45, asp) : (asp < 1.6 ? 600 : 540);
  }

  /* the thing turning on its card */
  function view() {
    if (!cardView) {
      var c = document.createElement('canvas');
      try {
        var r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        var sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1.6, 0.1, 50);
        sc.add(new T.HemisphereLight(0xffffff, 0xd8dde6, 1.0)); var dl = new T.DirectionalLight(0xffffff, 0.55); dl.position.set(2, 4, 3); sc.add(dl);
        cam.position.set(0, 1.25, 4.3); cam.lookAt(0, 0.62, 0);
        cardView = { canvas: c, r: r, sc: sc, cam: cam, holder: new T.Group(), thing: null };
        sc.add(cardView.holder);
      } catch (e) { cardView = { broken: true }; }
    }
    return !cardView.broken;
  }
  function spin(t) {
    if (!view()) return;
    cardView.thing = t;
    instance(t, 2.1).then(function (o) {
      var st = $('cardStage');
      if (!o || cardView.thing !== t || !st) return;
      while (cardView.holder.children.length) cardView.holder.remove(cardView.holder.children[0]);
      cardView.holder.add(o);
      st.textContent = ''; st.appendChild(cardView.canvas);
      cardView.canvas.style.width = '100%'; cardView.canvas.style.height = '100%';
      var w = st.clientWidth, h = st.clientHeight;
      cardView.r.setSize(w, h, false); cardView.cam.aspect = w / h; cardView.cam.updateProjectionMatrix();
    });
  }

  /* ---------- the walkie-talkie: a guide who answers with choices ---------- */
  var sayT = 0;
  function say(text) { var el = $('near'); el.querySelector('b').textContent = text; el.hidden = false; sayT = performance.now() + 2200; }
  function bubbles(line, items) {
    var el = $('bubbles');
    el.innerHTML = '<p>' + esc(line) + '</p>' + items.map(function (it, i) { return '<button type="button" data-i="' + i + '">' + esc(it[0]) + '</button>'; }).join('');
    el.hidden = false;
    el.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; el.hidden = true; items[+b.getAttribute('data-i')][1](); };
  }
  function talk() {
    if (!$('bubbles').hidden) { $('bubbles').hidden = true; return; }
    var q = quest(), items = [];
    if (near) items.push([tr('这个摊位有什么？', 'What is at this stall?'), function () { openPlace(near); }]);
    if (q) { var qp = questPlace(q); if (qp) items.push([tr('带我去找「' + nn(q.node) + '」', 'Take me to find “' + nn(q.node) + '”'), function () { goPlace(qp); }]); }
    items.push([tr('带我去一个没去过的地方', 'Take me somewhere new'), function () { var left = places.filter(function (p) { return !p.seen; }); goPlace((left.length ? left : places)[Math.floor(Math.random() * (left.length || places.length))]); }]);
    items.push([tr('按年龄逛：从出生到远行', 'Go by age: from birth to journeys'), stages]);
    items.push([tr('带我去湖边', 'Take me to the lake'), function () { say(tr('去湖边', 'To the lake')); walkTo(W.lake.x + W.lake.r * 1.25, W.lake.z + W.lake.r * 0.9, function () { P.yaw = 0.8; P.dist = 16; P.pitch = 0.2; }); }]);
    items.push([isl(P.x, P.z) === OLDI ? tr('带我回主岛', 'Take me back to the main island') : tr('带我过桥去旧岛', 'Take me over the bridge to the old island'), goOld]);
    items.push([tr('带我爬到山顶', 'Take me up the mountain'), function () { say(tr('爬上去看看', 'Up we go')); walkTo(W.top.x, W.top.z, function () { P.dist = 16; P.pitch = 0.35; }); }]);
    bubbles(near ? tr('你在「' + pn(near) + '」。想做什么？', 'You are at “' + pn(near) + '”. What next?') : tr('你好！想去哪儿？', 'Hi! Where to?'), items);
  }
  function goOld() {
    var b = W.bridge;
    say(tr('去旧岛', 'To the old island'));
    var onOld = isl(P.x, P.z) === OLDI;
    if (onOld) { say(tr('回主岛', 'Back to the main island')); walkTo(b.ax - b.ux * 14, b.az - b.uz * 14, function () {}); }
    else walkTo(b.bx + b.ux * 16, b.bz + b.uz * 16, function () { P.yaw = Math.atan2(-b.ux, -b.uz); });
  }
  function stages() {
    bubbles(tr('先逛哪一段？', 'Which part first?'), M.STAGES.map(function (s) { return [sn(s) + ' · ' + sa(s), function () { stagePlaces(s.id); }]; }));
  }
  function stagePlaces(sid) {
    bubbles(tr(M.STAGES[sid].name + '这一段有这些地方：', sn(M.STAGES[sid]) + ' has these places:'), places.filter(function (p) { return p.stage === sid; }).map(function (p) { return [pn(p) + (p.island === 'old' ? tr('（旧岛）', ' (old island)') : '') + ' · ' + p.things.length + tr(' 件', ''), function () { goPlace(p); }]; }));
  }

  /* ---------- the notebook: find three things that teach one idea ---------- */
  var ORDER = ['wood', 'wheel', 'glass', 'sound', 'electric', 'story', 'number', 'water', 'metal', 'light', 'play', 'home'];
  M.NODES.forEach(function (n) { if (ORDER.indexOf(n.id) < 0) ORDER.push(n.id); });
  function quest() {
    for (var i = 0; i < ORDER.length; i++) if (save.done.indexOf(ORDER[i]) < 0 && M.node(ORDER[i])) {
      var n = M.node(ORDER[i]);
      return { node: n, got: save.pack.filter(function (id) { return M.thing(id).ideas.indexOf(n.id) >= 0; }).length, no: save.done.length + 1 };
    }
    return null;
  }
  function questPlace(q) {
    var best = null, bd = 1e9;
    places.forEach(function (p) {
      if (!p.things.some(function (t) { return t.ideas.indexOf(q.node.id) >= 0 && !has(t.id); })) return;
      var d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = p; }
    });
    return best;
  }
  function questPaint() {
    var q = quest();
    $('questK').textContent = q ? tr('任务 ', 'Quest ') + q.no + ' · ' + sub(M.subject(q.node.subject)) : tr('物质世界博览会 2.0', 'Material World Expo 2.0');
    $('questT').textContent = q ? tr('找 3 件能教你「' + nn(q.node) + '」的东西 ', 'Find 3 things that teach “' + nn(q.node) + '” ') + Math.min(q.got, 3) + '/3' : tr('所有任务都完成了', 'Every quest is done');
  }
  function questCheck(added) {
    var q = quest();
    if (q && q.got >= 3) { save.done.push(q.node.id); store(); questCheck(false); if (added) setTimeout(function () { say(tr('任务完成！', 'Quest complete!')); }, 50); return; }
    questPaint();
  }
  function questSheet() {
    stack = []; push(function () {
      var q = quest();
      if (cardView) cardView.thing = null;
      if (!q) return showSheet(head(tr('任务本', 'Quests'), tr('三十八个任务都完成了。岛上的东西你差不多都认识了。', 'All thirty-eight quests are done. You know nearly everything on the island.')) + '<div class="panel"><div class="empty">' + tr('已完成 ' + save.done.length + ' 个任务。', save.done.length + ' quests done.') + '</div></div>');
      var list = M.THINGS.filter(function (t) { return t.ideas.indexOf(q.node.id) >= 0; });
      showSheet(head(tr('任务 ', 'Quest ') + q.no + tr('：', ': ') + nn(q.node), na(q.node) + tr(' 找 3 件能教你这件事的东西，放进背包。现在 ' + Math.min(q.got, 3) + '/3，已完成 ' + save.done.length + ' 个任务。', ' Find 3 things that teach this and keep them in your backpack. Now ' + Math.min(q.got, 3) + '/3; ' + save.done.length + ' quests done.')) +
        '<div class="panel"><div class="grid">' + list.slice(0, 150).map(cell).join('') + '</div><p class="note">' + tr('红框的已经在背包里。点一件，再点「带我去看」。', 'Red frames are already in your backpack. Tap a thing, then “Take me there”.') + '</p></div>');
    });
  }

  $('langBtn').addEventListener('click', function () { setLang(lang === 'en' ? 'zh' : 'en'); });
  $('talkie').addEventListener('click', talk);
  $('pack').addEventListener('click', backpack);
  $('lens').addEventListener('click', search);
  $('pause').addEventListener('click', menu);
  $('quest').addEventListener('click', questSheet);
  $('prompt').addEventListener('click', function () { if (near) openPlace(near); });

  var tick = 0;
  W.onFrame.push(function (dt, now) {
    if (cardView && cardView.thing && !sheet.hidden) { cardView.holder.rotation.y += dt * 0.8; cardView.r.render(cardView.sc, cardView.cam); }
    if ((tick += dt) < 0.2) return;
    tick = 0;
    var best = null, bd = 13;
    for (var i = 0; i < places.length; i++) {
      var p = places[i], d = Math.hypot(p.x + p.fx * 3 - P.x, p.z + p.fz * 3 - P.z);
      if (d < 62) stock(p); else if (d > 95 && P.dist < 120) unstock(p);
      if (d < bd) { bd = d; best = p; }
    }
    if (sheetOpen()) return;
    if (best !== near) {
      near = best;
      if (near) { near.seen = true; $('prompt').innerHTML = tr('看看「' + esc(near.name) + '」的 ' + near.things.length + ' 件东西', 'See the ' + near.things.length + ' things at ' + esc(near.en)) + '<kbd>E</kbd>'; }
      $('prompt').hidden = !near;
    }
    if (sayT && now > sayT) { sayT = 0; $('near').hidden = true; }
  });

  badge(); questCheck(false); paintStatic();
  W.ui = { setLang: setLang, lang: function () { return lang; }, openPlace: openPlace, thing: function (id) { stack = []; push(function () { thingCard(M.thing(id)); }); }, goPlace: goPlace, backpack: backpack, search: search, menu: menu, talk: talk, quest: quest, questSheet: questSheet, bird: bird, save: save, close: closeAll };
})();
