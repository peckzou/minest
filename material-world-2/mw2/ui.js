/* Minest · 我的物质世界博览会 2.0 — what you do on the island: walk up to a hut or a stall, look at a thing, read what
   it teaches, keep it in the backpack, ask the walkie-talkie the way, follow the notebook's quests. */
(function () {
  'use strict';
  var W = window.MW2, M = W.M, T = W.T, P = W.P, places = W.places;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var KEY = 'minest.mw2.v1', save = { pack: [], done: [] };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && Array.isArray(raw.pack)) save = { pack: raw.pack.filter(function (id) { return M.thing(id); }), done: raw.done || [] }; } catch (e) {}
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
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
      instance(t, 1.3).then(function (o) { if (!o || p.stocked !== holder) return; o.position.set(s.x, s.y, s.z); o.rotation.y = (i * 1.7) % 6.28; holder.add(o); });
    });
  }
  function unstock(p) { if (p.stocked) { p.group.remove(p.stocked); p.stocked = null; } }

  /* ---------- keys, the white joystick, drag to look ---------- */
  var sheet = $('sheet'), near = null;
  function sheetOpen() { return !sheet.hidden; }
  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Escape') closeSheet(); return; }
    var k = e.key.toLowerCase();
    if (k === 'escape') { if (sheetOpen()) closeSheet(); else if (!$('bubbles').hidden) $('bubbles').hidden = true; else menu(); return; }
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
    P.yaw -= (e.clientX - drag.x) * 0.006; P.pitch = Math.max(-0.05, Math.min(1.35, P.pitch + (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  function dragEnd(e) { if (drag && drag.id === e.pointerId) drag = null; }
  cv.addEventListener('pointerup', dragEnd); cv.addEventListener('pointercancel', dragEnd);
  cv.addEventListener('wheel', function (e) { e.preventDefault(); P.dist = Math.max(5, Math.min(190, P.dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });

  /* ---------- finding the way: along the sand ring, never through a hut ---------- */
  var RING = 63;
  function walkTo(x, z, done) {
    var pts = [], a0 = Math.atan2(P.z, P.x), a1 = Math.atan2(z, x), r0 = Math.hypot(P.x, P.z);
    var da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
    if (Math.abs(da) * RING > 14 || Math.abs(r0 - RING) > 14) {
      if (r0 > RING + 14 && Math.abs(P.x) > 4) pts.push([0, Math.max(P.z, 84)], [0, RING + 1]), a0 = Math.PI / 2, da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
      var n = Math.max(1, Math.ceil(Math.abs(da) / 0.12));
      for (var i = 0; i <= n; i++) pts.push([Math.cos(a0 + da * i / n) * RING, Math.sin(a0 + da * i / n) * RING]);
    }
    pts.push([x, z]);
    (function next() { var q = pts.shift(); P.auto = { x: q[0], z: q[1], done: pts.length ? next : done }; })();
  }
  function goPlace(p, then) { closeSheet(); $('bubbles').hidden = true; say('去 ' + p.name); walkTo(p.x + p.fx * 6.3, p.z + p.fz * 6.3, function () { P.face = Math.atan2(-p.fx, -p.fz); if (then) then(); else openPlace(p); }); }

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
  function showSheet(html, cls) { sheet.className = cls || ''; sheet.innerHTML = html; sheet.hidden = false; fillThumbs(); sheet.scrollTop = 0; W.paused = true; near = null; $('near').hidden = $('prompt').hidden = true; $('bubbles').hidden = true; }
  function closeSheet() { sheet.hidden = true; sheet.innerHTML = ''; W.paused = false; thumbQ = []; cardView && (cardView.thing = null); }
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
    else if (a === 'beach') { closeAll(); P.auto = null; P.x = 0; P.z = 84; P.yaw = 0; P.pitch = 0.2; P.dist = 11; }
    else if (a === 'stage') { searchStage = v === '' ? -1 : +v; renderSearch(); }
  });
  function cell(t) {
    return '<button type="button" class="cell' + (has(t.id) ? ' have' : '') + '" data-a="thing" data-v="' + esc(t.id) + '"><i class="dot" style="background:' + W.STAGE_COLORS[t.stage] + '"></i><img alt="" data-m="' + esc(t.model || t.id) + '" src="' + (thumbs[t.model || t.id] || BLANK) + '"><span>' + esc(t.name) + '</span><small>' + esc(t.en) + '</small></button>';
  }
  function head(title, sub, hasBack) {
    return (hasBack ? '<button type="button" class="back" data-a="back" aria-label="返回">‹</button>' : '') + '<button type="button" class="x" data-a="x" aria-label="关闭">✕</button>' +
      '<div class="head"><span class="blk">' + esc(title) + '</span>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
  }
  function openPlace(p) { stack = []; push(function () { placeSheet(p); }); }
  function placeSheet(p) {
    if (cardView) cardView.thing = null;
    var st = M.STAGES[p.stage];
    showSheet(head(p.name, (p.about || p.en) + ' · ' + st.name + '（' + st.age + '）· ' + p.things.length + ' 件', stack.length > 1) +
      '<div class="panel"><div class="grid">' + p.things.map(cell).join('') + '</div></div>');
  }
  function ideaSheet(n) {
    if (cardView) cardView.thing = null;
    var list = M.THINGS.filter(function (t) { return t.ideas.indexOf(n.id) >= 0; });
    showSheet(head(n.name, n.about + ' 岛上有 ' + list.length + ' 件东西能讲这件事。', stack.length > 1) + '<div class="panel"><div class="grid">' + list.slice(0, 150).map(cell).join('') + '</div></div>');
  }
  function thingCard(t) {
    var p = placeOf(t), st = M.STAGES[t.stage];
    showSheet((stack.length > 1 ? '<button type="button" class="back" data-a="back" aria-label="返回">‹</button>' : '') + '<button type="button" class="x" data-a="x" aria-label="关闭">✕</button>' +
      '<div class="one"><div class="card"><div class="stage" id="cardStage">' + t.icon + '</div>' +
      '<span class="blk">' + esc(t.name) + '</span><div class="en">' + esc(t.en) + '</div>' +
      '<div class="meta"><span>第 ' + t.num + ' 件</span><span>·</span><span>' + esc(st.name) + ' ' + esc(st.age) + '</span>' + (p ? '<span>·</span><span>' + esc(p.name) + '</span>' : '') + '</div>' +
      '<p>' + esc(t.about) + '</p><div class="row">' +
      (p ? '<button type="button" class="pill grey" data-a="go" data-v="' + esc(p.id) + '">带我去看</button>' : '') +
      '<button type="button" class="pill" data-a="keep" data-v="' + esc(t.id) + '">' + (has(t.id) ? '从背包拿出来' : '放进背包') + '</button></div></div>' +
      '<div class="prints">' + t.ideas.map(function (id) { var n = M.node(id), s = M.subject(n.subject); return '<button type="button" class="print" data-a="idea" data-v="' + esc(id) + '"><small>它能教你 · ' + esc(s.name) + '</small><b>' + esc(n.name) + '</b><span>' + esc(n.about) + '</span></button>'; }).join('') + '</div></div>');
    spin(t);
  }
  function keep(t) {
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
      showSheet(head('我的背包', '你留下的东西 · ' + list.length + ' / ' + M.THINGS.length) + '<div class="panel">' +
        (list.length ? '<div class="grid">' + list.map(cell).join('') + '</div>' : '<div class="empty">背包还是空的。走到一个摊位前，挑一件东西，放进来。</div>') + '</div>');
    });
  }
  var searchStage = -1, searchQ = '';
  function renderSearch() {
    var q = searchQ.trim().toLowerCase();
    var list = M.THINGS.filter(function (t) { return (searchStage < 0 || t.stage === searchStage) && (!q || (t.name + ' ' + t.en + ' ' + t.about).toLowerCase().indexOf(q) >= 0); });
    thumbQ = [];
    $('found').innerHTML = (list.length ? '<div class="grid">' + list.slice(0, 120).map(cell).join('') + '</div>' : '<div class="empty">没有找到。换个词试试。</div>') +
      (list.length > 120 ? '<p class="note">先显示 120 件，共 ' + list.length + ' 件。再多打几个字。</p>' : '');
    fillThumbs();
    var tabs = sheet.querySelectorAll('.stageTabs button');
    for (var i = 0; i < tabs.length; i++) tabs[i].className = (+tabs[i].getAttribute('data-v') === searchStage || (searchStage < 0 && tabs[i].getAttribute('data-v') === '')) ? 'on' : '';
  }
  function search() {
    stack = []; push(function () {
      if (cardView) cardView.thing = null;
      showSheet(head('找一件东西', '岛上一共 ' + M.THINGS.length + ' 件') + '<div class="panel"><input id="q" type="search" placeholder="名字，比如 积木 / piano" autocomplete="off" value="' + esc(searchQ) + '">' +
        '<div class="stageTabs"><button type="button" data-a="stage" data-v="">全部</button>' + M.STAGES.map(function (s) { return '<button type="button" data-a="stage" data-v="' + s.id + '">' + esc(s.name) + '</button>'; }).join('') + '</div><div id="found"></div></div>');
      $('q').addEventListener('input', function () { searchQ = this.value; renderSearch(); });
      renderSearch();
    });
  }
  function menu() {
    stack = []; push(function () {
      showSheet('<button type="button" class="x" data-a="x" aria-label="继续">✕</button><div class="menu"><span class="blk">暂停</span>' +
        '<button type="button" class="pill" data-a="x">继续逛</button>' +
        '<button type="button" class="pill grey" data-a="bird">' + (P.dist > 80 ? '回到身边' : '俯瞰全岛') + '</button>' +
        '<button type="button" class="pill grey" data-a="beach">回到沙滩</button>' +
        '<a class="pill grey" href="../material-world/">打开博览会 1.0</a>' +
        '<a class="pill grey" href="../magic-platform/">9¾ 魔法世界</a>' +
        '<p>W A S D 或摇杆走路 · 拖动转视角 · 滚轮远近 · E 看摊位 · B 背包 · F 搜索 · M 俯瞰</p><p>' + esc(M.NOTE || '') + '</p></div>', 'sea');
    });
  }
  var birdOld = null;
  function bird() { if (birdOld) { P.dist = birdOld[0]; P.pitch = birdOld[1]; birdOld = null; } else { birdOld = [P.dist, P.pitch]; P.dist = 175; P.pitch = 0.95; } }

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
    if (near) items.push(['这个摊位有什么？', function () { openPlace(near); }]);
    if (q) { var qp = questPlace(q); if (qp) items.push(['带我去找「' + q.node.name + '」', function () { goPlace(qp); }]); }
    items.push(['带我去一个没去过的地方', function () { var left = places.filter(function (p) { return !p.seen; }); goPlace((left.length ? left : places)[Math.floor(Math.random() * (left.length || places.length))]); }]);
    items.push(['按年龄逛：从出生到远行', stages]);
    items.push(['带我爬到山顶', function () { say('爬上去看看'); P.auto = { x: -6, z: -6, done: function () { P.dist = 16; P.pitch = 0.35; } }; }]);
    bubbles(near ? '你在「' + near.name + '」。想做什么？' : '你好！想去哪儿？', items);
  }
  function stages() {
    bubbles('先逛哪一段？', M.STAGES.map(function (s) { return [s.name + ' · ' + s.age, function () { stagePlaces(s.id); }]; }));
  }
  function stagePlaces(sid) {
    bubbles(M.STAGES[sid].name + '这一段有这些地方：', places.filter(function (p) { return p.stage === sid; }).map(function (p) { return [(p.kind === 'brand' ? '🛖 ' : '⛱ ') + p.name + ' · ' + p.things.length + ' 件', function () { goPlace(p); }]; }));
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
    $('questK').textContent = q ? '任务 ' + q.no + ' · ' + M.subject(q.node.subject).name : '物质世界博览会 2.0';
    $('questT').textContent = q ? '找 3 件能教你「' + q.node.name + '」的东西 ' + Math.min(q.got, 3) + '/3' : '所有任务都完成了';
  }
  function questCheck(added) {
    var q = quest();
    if (q && q.got >= 3) { save.done.push(q.node.id); store(); questCheck(false); if (added) setTimeout(function () { say('任务完成！'); }, 50); return; }
    questPaint();
  }
  function questSheet() {
    stack = []; push(function () {
      var q = quest();
      if (cardView) cardView.thing = null;
      if (!q) return showSheet(head('任务本', '三十八个任务都完成了。岛上的东西你差不多都认识了。') + '<div class="panel"><div class="empty">已完成 ' + save.done.length + ' 个任务。</div></div>');
      var list = M.THINGS.filter(function (t) { return t.ideas.indexOf(q.node.id) >= 0; });
      showSheet(head('任务 ' + q.no + '：' + q.node.name, q.node.about + ' 找 3 件能教你这件事的东西，放进背包。现在 ' + Math.min(q.got, 3) + '/3，已完成 ' + save.done.length + ' 个任务。') +
        '<div class="panel"><div class="grid">' + list.slice(0, 150).map(cell).join('') + '</div><p class="note">红框的已经在背包里。点一件，再点「带我去看」。</p></div>');
    });
  }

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
    var best = null, bd = 11;
    for (var i = 0; i < places.length; i++) {
      var p = places[i], d = Math.hypot(p.x + p.fx * 3 - P.x, p.z + p.fz * 3 - P.z);
      if (d < 46) stock(p); else if (d > 70 && P.dist < 80) unstock(p);
      if (d < bd) { bd = d; best = p; }
    }
    if (sheetOpen()) return;
    if (best !== near) {
      near = best;
      if (near) { near.seen = true; $('prompt').innerHTML = '看看「' + esc(near.name) + '」的 ' + near.things.length + ' 件东西<kbd>E</kbd>'; }
      $('prompt').hidden = !near;
    }
    if (sayT && now > sayT) { sayT = 0; $('near').hidden = true; }
  });

  badge(); questCheck(false);
  W.ui = { openPlace: openPlace, thing: function (id) { stack = []; push(function () { thingCard(M.thing(id)); }); }, goPlace: goPlace, backpack: backpack, search: search, menu: menu, talk: talk, quest: quest, questSheet: questSheet, bird: bird, save: save, close: closeAll };
})();
