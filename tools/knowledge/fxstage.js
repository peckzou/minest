/* Minest · the live stage for frameworks and world templates (window.MinestFxStage; also a Node module for the tests).
   One canvas, one scene per structure type — each is the structure itself, moving, and worked by hand:
     hierarchy   a tree that grows outwards from its root; tap a branch to open or close it
     network     ideas held apart by springs; drag one and the rest follow, tap one to light its neighbours
     matrix      the periodic table as tiles that fall into place; an atom is drawn for the chosen element
     nested      shells round a centre, each with its own moons; tap a shell
     cycle       a wheel to turn by hand; the step that comes to the top is the one in play
     timeline    a track to slide along, stage after stage
     levels      slabs stacked from the base up, with a marker that climbs to the chosen level
     dimensions  facets round a core; with check-in ratings each facet is as long as its rating
     world       a world template as a sun with its areas as planets (the hierarchy scene in another dress)
   The stage only draws and reports: mount(host, { type, concepts, relationships, color, title, ratings, cat, onSelect })
   → { select, setCat, setRatings, update, expandAll, wake, destroy }. Nothing is stored here. The lists and panels the
   pages already have stay under it. The canvas itself takes the keyboard (arrow keys step through the concepts, Enter
   opens a branch) and what is chosen is written out in words in the caption, which is announced.
   Motion: springs and a short entrance; with prefers-reduced-motion the picture is drawn in place and only changes when
   it is touched. The loop stops while the stage is off screen. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else if (!root.MinestFxStage) root.MinestFxStage = api;
})(typeof window !== 'undefined' ? window : this, function (root) {
  'use strict';
  var doc = root.document, TAU = Math.PI * 2, ROOT = '\u0000root';
  var reduce = false; try { reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  var PAL = ['#5e9cff', '#9b5de5', '#f08c3a', '#30b45a', '#e8566c', '#00a6a6', '#c9a227', '#e774bb'];
  var FONT = '-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",system-ui,sans-serif';
  var HINT = { hierarchy: 'Tap a branch to open it · drag to move', network: 'Drag an idea · tap to see what it touches', matrix: 'Tap an element · pinch or drag to move', nested: 'Tap a shell, from the centre outwards',
    cycle: 'Turn the wheel · the step at the top is in play', timeline: 'Slide along the track · tap a stage', levels: 'Climb from the base up · tap a level', dimensions: 'Tap a facet', world: 'Tap an area to open it · drag to move' };

  // ------------------------------------------------------------------ small helpers
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rgb(hex) { var m = /^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(String(hex)); if (m) return [+m[1], +m[2], +m[3]]; var h = String(hex || '#888').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); return isNaN(n) ? [136, 136, 136] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgba(hex, a) { var c = rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mix(h1, h2, t) { var a = rgb(h1), b = rgb(h2); return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')'; }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function backOut(t) { t = clamp(t, 0, 1); var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function byOrder(a, b) { return (a.order || 0) - (b.order || 0); }
  function short(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+$/, '') + '…' : s; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ------------------------------------------------------------------ pure parts (tested without a page)
  /** concepts with `parent` → { by, kids, rootId, virtual }. Several roots hang from one made-up root. */
  function buildTree(concepts) {
    var by = {}, kids = {};
    concepts.forEach(function (c) { by[c.id] = c; });
    concepts.forEach(function (c) { var p = c.parent && by[c.parent] ? c.parent : ''; (kids[p] = kids[p] || []).push(c.id); });
    var roots = kids[''] || [], rootId = roots.length === 1 ? roots[0] : ROOT;
    if (rootId === ROOT) kids[ROOT] = roots;
    delete kids[''];
    return { by: by, kids: kids, rootId: rootId, virtual: rootId === ROOT };
  }
  /** a radial tree of what is open: every visible leaf gets the same arc; a closed branch counts as one leaf.
      → { pos: { id: { x, y, a, d, vis } }, bounds: [x0, y0, x1, y1] }. A hidden node waits where its nearest shown ancestor is. */
  function treeLayout(tree, open) {
    var K = tree.kids, pos = {}, b = [0, 0, 0, 0];
    function w(id) { var ks = K[id] || []; if (!ks.length || !open[id]) return 1; var s = 0; for (var i = 0; i < ks.length; i++) s += w(ks[i]); return s; }
    var L = w(tree.rootId), baseR = Math.max(150, L * 62 / TAU);
    function place(id, a0, a1, d, vis, ax, ay) {
      var a = (a0 + a1) / 2, r = d ? baseR + (d - 1) * 150 : 0, x = vis ? Math.cos(a) * r : ax, y = vis ? Math.sin(a) * r : ay;
      pos[id] = { x: x, y: y, a: a, d: d, vis: vis };
      if (vis) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
      var ks = K[id] || [], op = vis && !!open[id], tot = 0, c = a0, i;
      for (i = 0; i < ks.length; i++) tot += op ? w(ks[i]) : 1;
      for (i = 0; i < ks.length; i++) { var span = (a1 - a0) * (op ? w(ks[i]) : 1) / (tot || 1); place(ks[i], c, c + span, d + 1, op, x, y); c += span; }
    }
    place(tree.rootId, -Math.PI / 2, -Math.PI / 2 + TAU, 0, true, 0, 0);
    return { pos: pos, bounds: b, leaves: L };
  }
  /** what can be said for certain about an element from its place in the table: it has as many occupied shells as its
      period; for the s and p blocks the outer shell holds (group) or (group − 10) electrons, helium 2. Nothing is drawn
      for the d and f blocks' outer electrons — their filling has too many exceptions for a simple picture. */
  function atomOf(d) {
    d = d || {}; var val = null;
    if (d.number === 2) val = 2; else if (d.block === 's' && d.group) val = d.group; else if (d.block === 'p' && d.group) val = d.group - 10;
    return { shells: d.period || 1, valence: val };
  }
  /** the rotation that brings step i of n to the top, nearest to the rotation the wheel has now */
  function snapRot(i, n, rot) { var want = -i * TAU / n, k = Math.round((rot - want) / TAU); return want + k * TAU; }
  /** which step is at the top of a wheel turned by rot */
  function topStep(n, rot) { var i = Math.round(-rot / (TAU / n)) % n; return (i + n) % n; }
  /** a world template as concepts for the tree: areas → categories → lists (→ sub-lists), with what is switched off.
      The keys are the ones My World's preview uses (area id · category id · 'l:<category>/<list>[/<sub>]'). */
  function worldConcepts(t, off, depth) {
    off = off || {}; depth = depth || 'standard'; var out = [];
    (t.domains || []).forEach(function (d) {
      var dOff = !!off[d.id], groups = d.lists && !d.categories ? [{ id: d.id, title: null, lists: d.lists }] : (d.categories || []), nl = 0;
      groups.forEach(function (g) { nl += (g.lists || []).length; });
      out.push({ id: 'd:' + d.id, name: d.title, color: d.color, off: dOff, kind: 'area', summary: nl + ' list' + (nl === 1 ? '' : 's') + (groups.length > 1 || groups[0] && groups[0].title ? ' in ' + groups.length + ' categor' + (groups.length === 1 ? 'y' : 'ies') : '') });
      groups.forEach(function (g) {
        var cOff = dOff || (!!g.title && !!off[g.id]), parent = 'd:' + d.id;
        if (g.title) { out.push({ id: 'c:' + d.id + '/' + g.id, parent: parent, name: g.title, off: cOff, kind: 'category', summary: (g.lists || []).length + ' list' + ((g.lists || []).length === 1 ? '' : 's') }); parent = 'c:' + d.id + '/' + g.id; }
        if (depth === 'simple' && g.title) return;
        (g.lists || []).forEach(function (l) {
          var lk = 'l:' + g.id + '/' + l.id, lOff = cOff || !!off[lk];
          out.push({ id: lk, parent: parent, name: l.title, off: lOff, kind: 'list' });
          if (depth === 'complete') (l.lists || []).forEach(function (x) { out.push({ id: lk + '/' + x.id, parent: lk, name: x.title, off: lOff || !!off[lk + '/' + x.id], kind: 'list' }); });
        });
      });
    });
    return out;
  }

  // ------------------------------------------------------------------ the stage's own styles
  var CSS = [
    '.fxs{position:relative;height:min(58vh,470px);min-height:300px;border-radius:18px;overflow:hidden;background:#0b0f1c;isolation:isolate;margin:0 0 12px;-webkit-user-select:none;user-select:none}',
    'html.kn-light .fxs{background:#eef1f8}',
    '.fxs canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none;cursor:grab}',
    '.fxs canvas:active{cursor:grabbing}',
    '.fxs canvas:focus-visible{box-shadow:inset 0 0 0 2px var(--fxs-c,#5e9cff)}',
    '.fxs-hint,.fxs-prog,.fxs-ctl,.fxs-cap{position:absolute;z-index:2;font:600 12px/1.3 ' + FONT + ';color:rgba(236,240,255,.86)}',
    'html.kn-light .fxs-hint,html.kn-light .fxs-prog,html.kn-light .fxs-cap{color:#1d2238}',
    '.fxs-hint{left:12px;top:10px;right:120px;pointer-events:none;opacity:.78;font-weight:500;transition:opacity .4s ease}',
    '.fxs.touched .fxs-hint{opacity:0}',
    '.fxs-prog{right:10px;top:8px;display:flex;align-items:center;gap:6px;padding:4px 9px 4px 5px;border-radius:999px;background:rgba(12,16,30,.62);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-variant-numeric:tabular-nums;pointer-events:none}',
    'html.kn-light .fxs-prog{background:rgba(255,255,255,.72)}',
    '.fxs-prog i{width:16px;height:16px;border-radius:50%;background:conic-gradient(var(--fxs-c,#5e9cff) calc(var(--p,0)*1turn),rgba(128,140,180,.3) 0)}',
    '.fxs-prog.done{color:#3ddc97}.fxs-prog.done i{background:#3ddc97}',
    '.fxs-ctl{right:10px;bottom:10px;display:flex;gap:6px}',
    '.fxs-ctl button{height:32px;min-width:32px;padding:0 10px;border-radius:999px;border:1px solid rgba(160,172,214,.34);background:rgba(12,16,30,.66);color:inherit;font:inherit;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:transform .14s cubic-bezier(.23,1,.32,1),background-color .14s ease}',
    'html.kn-light .fxs-ctl button{background:rgba(255,255,255,.78);color:#1d2238;border-color:rgba(60,70,110,.2)}',
    '.fxs-ctl button:active{transform:scale(.95)}',
    '.fxs-ctl button.on{background:var(--fxs-c,#5e9cff);border-color:transparent;color:#fff}',
    '.fxs-ctl button:focus-visible{outline:2px solid var(--fxs-c,#5e9cff);outline-offset:2px}',
    '.fxs-cap{left:10px;bottom:10px;right:132px;padding:8px 11px;border-radius:13px;background:rgba(12,16,30,.7);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);pointer-events:none;font-weight:500;transition:opacity .2s ease,transform .24s cubic-bezier(.23,1,.32,1)}',
    'html.kn-light .fxs-cap{background:rgba(255,255,255,.82)}',
    '.fxs-cap[hidden]{display:block;opacity:0;transform:translateY(6px)}',
    '.fxs-cap b{display:block;font-size:14px;font-weight:700;letter-spacing:-.1px}',
    '.fxs-cap small{display:block;font-size:11.5px;opacity:.72}',
    '.fxs-cap span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;opacity:.86;margin-top:2px}',
    'html.kn-light .fxs.fxs-dk{background:#0b0f1c}html.kn-light .fxs.fxs-dk .fxs-hint,html.kn-light .fxs.fxs-dk .fxs-prog,html.kn-light .fxs.fxs-dk .fxs-cap{color:rgba(236,240,255,.9)}',
    'html.kn-light .fxs.fxs-dk .fxs-prog{background:rgba(12,16,30,.62)}html.kn-light .fxs.fxs-dk .fxs-cap{background:rgba(12,16,30,.7)}html.kn-light .fxs.fxs-dk .fxs-ctl button{background:rgba(12,16,30,.66);color:rgba(236,240,255,.9);border-color:rgba(160,172,214,.34)}',
    '.fxs.fxs-lt{background:#eef1f8}.fxs.fxs-lt .fxs-hint,.fxs.fxs-lt .fxs-prog,.fxs.fxs-lt .fxs-cap{color:#1d2238}.fxs.fxs-lt .fxs-prog{background:rgba(255,255,255,.72)}.fxs.fxs-lt .fxs-cap{background:rgba(255,255,255,.82)}.fxs.fxs-lt .fxs-ctl button{background:rgba(255,255,255,.78);color:#1d2238;border-color:rgba(60,70,110,.2)}',
    '@media (prefers-reduced-motion:reduce){.fxs-cap,.fxs-hint,.fxs-ctl button{transition:none}}'
  ].join('\n');
  function css() { if (doc.getElementById('fxs-css')) return; var s = doc.createElement('style'); s.id = 'fxs-css'; s.textContent = CSS; doc.head.appendChild(s); }

  // ------------------------------------------------------------------ the stage
  var SCENES = {}, MODELS = {};
  /** helpers a model's own scene may use (tools/knowledge/fxmodels.js) */
  var KIT = { TAU: TAU, PAL: PAL, FONT: FONT, reduce: reduce, clamp: clamp, rgba: rgba, mix: mix, easeOut: easeOut, backOut: backOut, byOrder: byOrder, short: short, snapRot: snapRot, topStep: topStep };
  function mount(host, opt) {
    opt = opt || {}; css();
    var type = opt.type === 'world' ? 'world' : SCENES[opt.type] ? opt.type : 'dimensions';
    if (type === 'matrix' && !(opt.concepts || []).some(function (c) { return c.row && c.col; })) type = 'dimensions';
    var el = doc.createElement('div'); el.className = 'fxs'; el.style.setProperty('--fxs-c', opt.color || '#5e9cff');
    el.innerHTML = '<canvas tabindex="0" role="img"></canvas><div class="fxs-hint"></div><div class="fxs-prog"><i></i><span></span></div>' +
      '<div class="fxs-ctl"><button type="button" data-fxs="tour" aria-pressed="false">▶ Tour</button><button type="button" data-fxs="fit" aria-label="Reset the view" title="Reset the view">⤢</button></div><div class="fxs-cap" aria-live="polite" hidden></div>';
    host.appendChild(el);
    var cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), hintEl = el.querySelector('.fxs-hint'), progEl = el.querySelector('.fxs-prog'), capEl = el.querySelector('.fxs-cap'), tourBtn = el.querySelector('[data-fxs="tour"]');
    hintEl.textContent = opt.hint || HINT[type] || '';
    cv.setAttribute('aria-label', (opt.title ? opt.title + ': ' : '') + 'an interactive picture. Use the arrow keys to move through it; the same content is in the list below.');
    var st = { el: el, opt: opt, type: type, t: reduce || opt.still ? 60 : 0, amb: 0, w: 0, h: 0, dpr: 1, cam: { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1 }, sel: null, hover: null, seen: {}, sparks: [], col: opt.color || '#5e9cff',
      dark: true, userCam: false, bounds: [-200, -150, 200, 150], pal: PAL, ptr: { x: 0, y: 0, on: false }, by: {} };
    (opt.concepts || []).forEach(function (c) { st.by[c.id] = c; });
    var dead = false, raf = 0, last = 0, visible = true, tour = null, done = false, scene;

    // ---- what a scene may use
    st.wake = wake;
    st.select = function (id, user) { select(id, user); };
    st.fit = function (pad) { fit(pad); };
    st.spark = function (x, y, color, n, speed) {
      if (reduce) return;
      for (var i = 0; i < (n || 14); i++) { var a = Math.random() * TAU, v = (speed || 3) * (0.4 + Math.random()); st.sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color: color || st.col }); }
    };
    st.label = function (text, x, y, o) {
      o = o || {}; var kz = Math.min(1, Math.max(st.cam.z, 0.6)), size = (o.size || 12) / kz, pad = 5 / kz;   // words keep their size when the picture is small
      ctx.font = (o.weight || 600) + ' ' + size + 'px ' + FONT;
      var s = o.max ? short(text, o.max) : String(text), w = ctx.measureText(s).width, ax = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
      if (o.pill !== false) { ctx.fillStyle = o.bg || (st.dark ? 'rgba(9,13,26,' + (o.pillA || 0.74) + ')' : 'rgba(255,255,255,' + (o.pillA || 0.82) + ')'); rr(ax - pad, y - size * 0.72, w + pad * 2, size * 1.42, size * 0.5); ctx.fill(); if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = 1.2 / kz; ctx.stroke(); } }
      ctx.fillStyle = o.color || st.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(s, ax, y + size * 0.02);
      return w;
    };
    function rr(x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    st.rr = rr;
    st.glow = function (x, y, r, color, a) { var g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
    st.mk = function (id, c) { return { id: id, c: c, x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, a: 0, ta: 1, r: 10, delay: 0 }; };
    /** a spring towards (tx, ty) and ta; a node waits for its turn in the entrance */
    st.spring = function (n, k, d) {
      if (st.t < n.delay) return;
      if (reduce) { n.x = n.tx; n.y = n.ty; n.a = n.ta; return; }
      n.vx = (n.vx + (n.tx - n.x) * (k || 0.09)) * (d || 0.78); n.vy = (n.vy + (n.ty - n.y) * (k || 0.09)) * (d || 0.78); n.x += n.vx; n.y += n.vy; n.a += (n.ta - n.a) * 0.16;
    };
    st.colorOf = function (group, groups) { var i = groups ? groups.indexOf(group) : -1; return i < 0 ? st.col : PAL[i % PAL.length]; };

    scene = opt.model && MODELS[opt.model] ? MODELS[opt.model](st, ctx, KIT) : SCENES[type](st, ctx);
    if (scene.hint && !opt.hint) hintEl.textContent = scene.hint;
    var LB = opt.labels || {}, L_TOUR = LB.tour || '▶ Tour', L_PAUSE = LB.pause || '❚❚ Pause';   // the stage's own words, for a page in another language
    tourBtn.textContent = L_TOUR; if (LB.seen) st.seenWord = LB.seen;
    if (scene.dark) el.classList.add('fxs-dk'); else if (scene.light) el.classList.add('fxs-lt');   // …and a daylight picture keeps the light dress in the dark look                                   // a picture with its own night keeps the dark dress in the light look

    // ---- view
    function theme() {
      st.dark = scene && scene.dark ? true : scene && scene.light ? false : opt.dark != null ? !!opt.dark : !doc.documentElement.classList.contains('kn-light');
      st.ink = st.dark ? '#eef1ff' : '#1b2036'; st.sub = st.dark ? 'rgba(214,222,255,.62)' : 'rgba(40,48,80,.62)'; st.line = st.dark ? 'rgba(150,164,214,.28)' : 'rgba(60,72,120,.22)';
      st.face = st.dark ? '#0b0f1c' : '#eef1f8';
    }
    function measure() {
      var r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return;
      st.dpr = Math.min(2, root.devicePixelRatio || 1); st.w = r.width; st.h = r.height;
      cv.width = Math.round(r.width * st.dpr); cv.height = Math.round(r.height * st.dpr);
      if (scene.layout) scene.layout();
      if (!st.userCam) fit(); wake();
    }
    /** bring st.bounds into the free part of the stage (below the hint, above the caption) */
    function fit(snap) {
      var b = st.bounds, it = opt.bare ? 4 : 34, ib = opt.bare ? 4 : 62, il = opt.bare ? 4 : 14, ir = opt.bare ? 4 : 14, bw = Math.max(40, b[2] - b[0]), bh = Math.max(40, b[3] - b[1]);
      var z = clamp(Math.min((st.w - il - ir) / bw, (st.h - it - ib) / bh), scene.minZ || 0.22, scene.maxZ || 1.6);
      if (scene.fitZ) z = scene.fitZ(z);
      if (opt.zoom) z *= opt.zoom;   // a thumbnail looks closer at the middle of the scene
      var sx = il + (st.w - il - ir) / 2, sy = it + (st.h - it - ib) / 2;
      st.cam.tz = z; st.cam.tx = (sx - st.w / 2) / z - (b[0] + b[2]) / 2; st.cam.ty = (sy - st.h / 2) / z - (b[1] + b[3]) / 2;
      if (snap || reduce || !st.w) { st.cam.z = st.cam.tz; st.cam.x = st.cam.tx; st.cam.y = st.cam.ty; }
    }
    function toWorld(sx, sy) { return { x: (sx - st.w / 2) / st.cam.z - st.cam.x, y: (sy - st.h / 2) / st.cam.z - st.cam.y }; }
    st.toWorld = toWorld;
    st.focus = function (x, y, z) { st.cam.tx = -x; st.cam.ty = -y - 14 / (z || st.cam.tz); if (z) st.cam.tz = z; st.userCam = true; };

    // ---- selection, caption, progress
    function total() { return scene.total != null ? scene.total : (opt.concepts || []).length; }
    function prog() {
      var n = Object.keys(st.seen).length, tot = total();
      progEl.style.setProperty('--p', tot ? n / tot : 0); progEl.querySelector('span').textContent = n + ' / ' + tot;
      if (tot && n >= tot && !done) { done = true; progEl.classList.add('done'); progEl.querySelector('span').textContent = st.seenWord ? st.seenWord.replace('%n', tot) : 'All ' + tot + ' seen'; var c = toWorld(st.w / 2, st.h / 2); st.spark(c.x, c.y, '#3ddc97', 46, 6); st.spark(c.x, c.y, st.col, 30, 4); }
    }
    function caption() {
      var c = st.sel != null && (scene.info ? scene.info(st.sel) : st.by[st.sel]);
      if (!c) { capEl.hidden = true; return; }
      capEl.innerHTML = '<b>' + esc(c.name) + '</b>' + (c.myName || c.when ? '<small>' + esc([c.myName, c.when].filter(Boolean).join(' · ')) + '</small>' : '') + (c.summary ? '<span>' + esc(c.summary) + '</span>' : '');
      capEl.hidden = false;
    }
    function select(id, user) {
      if (id != null && !(scene.info ? scene.info(id) : st.by[id])) return;
      var was = st.sel; st.sel = id == null ? null : id;
      if (id != null && st.by[id] && !st.seen[id]) { st.seen[id] = 1; prog(); }
      if (scene.onSelect) scene.onSelect(st.sel, was, user);
      caption(); wake();
      if (user && opt.onSelect) opt.onSelect(st.sel);
    }
    function order() { return scene.order ? scene.order() : (opt.concepts || []).slice().sort(byOrder).map(function (c) { return c.id; }); }
    function step(dir) { var o = order(); if (!o.length) return; var i = o.indexOf(st.sel); select(o[(i < 0 ? (dir > 0 ? 0 : o.length - 1) : (i + dir + o.length) % o.length)], true); }
    function setTour(on) {
      tour = on ? { i: 0, at: st.t + 0.2, list: order() } : null;
      tourBtn.textContent = on ? L_PAUSE : L_TOUR; tourBtn.classList.toggle('on', !!on); tourBtn.setAttribute('aria-pressed', String(!!on));
      if (on) wake();
    }

    // ---- the loop
    function update(dt) {
      var c = st.cam, k = reduce ? 1 : 0.14;
      c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k; c.z += (c.tz - c.z) * k;
      st.amb = reduce ? 0 : st.t;
      if (tour && st.t >= tour.at) { if (tour.i >= tour.list.length) setTour(false); else { select(tour.list[tour.i++], true); tour.at = st.t + (reduce ? 0.9 : 2.3); } }
      if (scene.update) scene.update(dt);
      for (var i = st.sparks.length - 1; i >= 0; i--) { var p = st.sparks[i]; p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy = p.vy * 0.96 + 0.05; p.life -= 0.022; if (p.life <= 0) st.sparks.splice(i, 1); }
    }
    function backdrop() {
      if (scene.backdrop) { scene.backdrop(st.w, st.h); return; }
      var w = st.w, h = st.h, g = ctx.createRadialGradient(w / 2, h * 0.46, 10, w / 2, h * 0.46, Math.max(w, h) * 0.75);
      if (st.dark) { g.addColorStop(0, mix('#111831', st.col, 0.16)); g.addColorStop(1, '#070a14'); } else { g.addColorStop(0, mix('#ffffff', st.col, 0.07)); g.addColorStop(1, mix('#e6eaf5', st.col, 0.08)); }
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // dust that drifts against the camera: it makes the depth
      for (var i = 0; i < 46; i++) {
        var d = 0.3 + (i % 3) * 0.3, sx = (((i * 0.6180339 % 1) * w + st.cam.x * st.cam.z * d * 0.5) % w + w) % w, sy = (((i * 0.7548777 % 1) * h + st.cam.y * st.cam.z * d * 0.5) % h + h) % h;
        var tw = 0.5 + 0.5 * Math.sin(st.amb * (0.5 + d) + i * 1.7);
        ctx.fillStyle = st.dark ? 'rgba(196,208,255,' + (0.08 + d * 0.3) * tw + ')' : rgba(st.col, (0.06 + d * 0.16) * tw);
        ctx.fillRect(sx, sy, 1 + d * 1.6, 1 + d * 1.6);
      }
    }
    function draw() {
      if (!st.w) return;
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      backdrop();
      ctx.save(); ctx.translate(st.w / 2, st.h / 2); ctx.scale(st.cam.z, st.cam.z); ctx.translate(st.cam.x, st.cam.y);
      scene.draw();
      if (st.sparks.length) {
        ctx.globalCompositeOperation = st.dark ? 'lighter' : 'source-over';
        st.sparks.forEach(function (p) { ctx.strokeStyle = rgba(p.color, p.life * 0.9); ctx.lineWidth = 2 / st.cam.z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); ctx.stroke(); });
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
      if (scene.overlay) scene.overlay();
    }
    var idle = 0, themeAt = 0;
    function frame(now) {
      raf = 0; if (dead) return;
      if (!el.isConnected || doc.hidden || !visible) return;                     // woken again by wake()
      var dt = clamp((now - last) / 1000 || 0.016, 0, 0.05); last = now; st.t += dt;   // (the first stamp can lie just before the wake)
      if (st.t - themeAt > 1 || !st.ink) { themeAt = st.t; theme(); }
      update(dt); draw();
      if (reduce) { if (++idle < 3 || tour) raf = root.requestAnimationFrame(frame); return; }   // a few frames to settle, then still
      raf = root.requestAnimationFrame(frame);
    }
    function wake() { idle = 0; if (dead || raf) return; last = (root.performance && root.performance.now()) || 0; raf = root.requestAnimationFrame(frame); }

    // ---- hands
    var ptrs = {}, drag = null, pinch = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return { sx: e.clientX - r.left, sy: e.clientY - r.top }; }
    function touched() { el.classList.add('touched'); if (tour) setTour(false); }
    cv.addEventListener('pointerdown', function (e) {
      var p = pos(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      ptrs[e.pointerId] = p; var ids = Object.keys(ptrs);
      if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch = { d: Math.hypot(a.sx - b.sx, a.sy - b.sy) || 1, z: st.cam.tz }; drag = null; return; }
      var wpt = toWorld(p.sx, p.sy), hit = scene.hit ? scene.hit(wpt.x, wpt.y) : null;
      drag = { id: e.pointerId, sx: p.sx, sy: p.sy, lx: p.sx, ly: p.sy, moved: false, hit: hit, cx: st.cam.tx, cy: st.cam.ty, own: false, vx: 0, vy: 0 };
      if (scene.dragStart) drag.own = !!scene.dragStart(hit, wpt);
      wake();
    });
    cv.addEventListener('pointermove', function (e) {
      var p = pos(e), wpt = toWorld(p.sx, p.sy); st.ptr.x = wpt.x; st.ptr.y = wpt.y; st.ptr.on = e.pointerType === 'mouse' || !!ptrs[e.pointerId];
      if (ptrs[e.pointerId]) ptrs[e.pointerId] = p;
      if (pinch) { var ids = Object.keys(ptrs); if (ids.length >= 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; st.cam.tz = st.cam.z = clamp(pinch.z * Math.hypot(a.sx - b.sx, a.sy - b.sy) / pinch.d, 0.2, 3.2); st.userCam = true; touched(); wake(); } return; }
      if (!drag || drag.id !== e.pointerId) { var h = scene.hit ? scene.hit(wpt.x, wpt.y) : null, hid = h ? h.id : null; if (hid !== st.hover) { st.hover = hid; cv.style.cursor = hid != null ? 'pointer' : ''; } wake(); return; }
      var dx = p.sx - drag.sx, dy = p.sy - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; touched(); }
      if (!drag.moved) return;
      drag.vx = p.sx - drag.lx; drag.vy = p.sy - drag.ly; drag.lx = p.sx; drag.ly = p.sy;
      if (drag.own) scene.dragMove(wpt, dx / st.cam.z, dy / st.cam.z, drag);
      else { st.cam.tx = st.cam.x = drag.cx + dx / st.cam.z; if (scene.panAxis !== 'x') st.cam.ty = st.cam.y = drag.cy + dy / st.cam.z; st.userCam = true; }
      wake();
    });
    function up(e) {
      delete ptrs[e.pointerId]; if (pinch) { if (Object.keys(ptrs).length < 2) pinch = null; return; }
      if (!drag || drag.id !== e.pointerId) return;
      var d = drag; drag = null;
      if (!d.moved) { touched(); if (scene.tap) scene.tap(d.hit); else if (d.hit) select(d.hit.id, true); }
      else if (d.own) { if (scene.dragEnd) scene.dragEnd(d); }
      else { st.cam.tx += d.vx * 9 / st.cam.z; if (scene.panAxis !== 'x') st.cam.ty += d.vy * 9 / st.cam.z; }   // it glides a little after the hand lets go
      wake();
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', function () { st.ptr.on = false; if (st.hover != null) { st.hover = null; wake(); } });
    cv.addEventListener('wheel', function (e) {
      if (!e.ctrlKey && !e.metaKey) return;                                       // a plain wheel scrolls the page
      e.preventDefault(); var f = Math.exp(-e.deltaY * 0.01), p = pos(e), before = toWorld(p.sx, p.sy);
      st.cam.tz = st.cam.z = clamp(st.cam.z * f, 0.2, 3.2); var after = toWorld(p.sx, p.sy);
      st.cam.tx = st.cam.x += after.x - before.x; st.cam.ty = st.cam.y += after.y - before.y; st.userCam = true; touched(); wake();
    }, { passive: false });
    cv.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); touched(); step(1); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); touched(); step(-1); }
      else if ((k === 'Enter' || k === ' ') && st.sel != null && scene.tap) { e.preventDefault(); e.stopPropagation(); scene.tap({ id: st.sel }); wake(); }
      else if (k === '0') { st.userCam = false; fit(); wake(); }
    });
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-fxs]'); if (!b) return;
      e.stopPropagation();
      if (b.getAttribute('data-fxs') === 'tour') { el.classList.add('touched'); setTour(!tour); }
      else { st.userCam = false; if (scene.reset) scene.reset(); fit(); wake(); }
    });
    var ro = root.ResizeObserver ? new root.ResizeObserver(measure) : null; if (ro) ro.observe(el);
    var io = root.IntersectionObserver ? new root.IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }) : null; if (io) io.observe(el);
    function onVis() { if (!doc.hidden) wake(); }
    doc.addEventListener('visibilitychange', onVis);

    theme(); measure(); fit(true); prog();
    if (opt.sel != null) select(opt.sel, false);
    wake();

    return {
      el: el, type: type,
      select: function (id) { if (id !== st.sel) select(id, false); },
      selected: function () { return st.sel; },
      setCat: function (cat) { if (scene.setCat) scene.setCat(cat); wake(); },
      setRatings: function (r) { opt.ratings = r || null; if (scene.layout) scene.layout(); wake(); },
      update: function (o) { if (scene.updateData) scene.updateData(o || {}); prog(); wake(); },
      expandAll: function (on) { if (scene.expandAll) scene.expandAll(on); wake(); },
      tour: function (on) { setTour(on !== false); },
      /** n settled frames at once, drawn now (for a still picture: see snapshot) */
      contentBox: function () { return inkBox(st, ctx, draw); },
      frame: function (n) { theme(); for (var i = 0; i < (n || 1); i++) { st.t += 0.016; update(0.016); } draw(); return cv; },
      wake: function () { measure(); wake(); },
      destroy: function () { dead = true; if (raf) root.cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); doc.removeEventListener('visibilitychange', onVis); if (el.parentNode) el.parentNode.removeChild(el); },
      _st: st
    };
  }

  // ================================================================== hierarchy (and, in another dress, a world template)
  function treeScene(st, ctx, world) {
    var o = st.opt, tree, open = {}, nodes = {}, list = [], rot = 0, cs = 1, sn = 0, lit = {}, scene = { minZ: 0.2, maxZ: 1.5 };
    function build() {
      tree = buildTree(o.concepts); st.by = {}; o.concepts.forEach(function (c) { st.by[c.id] = c; });
      var ids = o.concepts.map(function (c) { return c.id; }), next = {}; if (tree.virtual) ids.unshift(ROOT);
      list = []; ids.forEach(function (id) { var n = nodes[id] || st.mk(id, null); n.c = st.by[id] || { id: id, name: o.title || '', root: true }; next[id] = n; list.push(n); });
      nodes = next;
      (tree.kids[tree.rootId] || []).forEach(function (id, i) { var col = (st.by[id] && st.by[id].color) || PAL[i % PAL.length]; (function paint(x) { nodes[x].col = col; (tree.kids[x] || []).forEach(paint); })(id); });
      nodes[tree.rootId].col = st.col; scene.total = o.concepts.length;
      Object.keys(open).forEach(function (k) { if (!nodes[k]) delete open[k]; }); open[tree.rootId] = 1;
    }
    function layout() {
      var L = treeLayout(tree, open), sib = {};
      list.forEach(function (n) {
        var p = L.pos[n.id]; n.d = p.d; n.vis = p.vis; n.tx = p.x; n.ty = p.y; n.ta = p.vis ? 1 : 0; n.kids = (tree.kids[n.id] || []).length;
        n.r = p.d === 0 ? (world ? 32 : 25) : p.d === 1 ? (world ? 19 : 14) : p.d === 2 ? 9.5 : 7.5;
        if (n.born == null) { n.born = 1; sib[p.d] = (sib[p.d] || 0) + 1; n.delay = st.t + (reduce ? 0 : p.d * 0.22 + sib[p.d] * 0.03); }
      });
      var b = L.bounds; st.bounds = [b[0] - 124, b[1] - 46, b[2] + 124, b[3] + 54];
    }
    function P(n) { return world ? { x: n.x * cs - n.y * sn, y: n.x * sn + n.y * cs } : n; }
    function parentOf(id) { var c = st.by[id]; return c && c.parent && nodes[c.parent] ? c.parent : (id === tree.rootId ? null : tree.rootId); }
    function relight() { lit = {}; var id = st.sel; if (id == null || !nodes[id]) return; (tree.kids[id] || []).forEach(function (k) { lit[k] = 1; }); while (id && id !== tree.rootId) { lit[id] = 1; id = parentOf(id); } }
    build();
    if (!world && o.concepts.length <= 14) o.concepts.forEach(function (c) { if ((tree.kids[c.id] || []).length) open[c.id] = 1; });
    layout();

    scene.layout = layout;
    scene.update = function (dt) {
      list.forEach(function (n) { st.spring(n, 0.085, 0.76); });
      if (world && st.sel == null && !st.ptr.on && !reduce) rot += dt * 0.05;
      cs = Math.cos(rot); sn = Math.sin(rot);
    };
    scene.draw = function () {
      var t = st.amb, z = st.cam.z, shown = 0, i, n, p, q, pr;
      for (i = 0; i < list.length; i++) if (list[i].vis) shown++;
      if (world) {   // the orbit the areas ride on
        var first = nodes[(tree.kids[tree.rootId] || [])[0]]; if (first) { ctx.strokeStyle = st.line; ctx.lineWidth = 1 / z; ctx.setLineDash([3 / z, 7 / z]); ctx.beginPath(); ctx.arc(0, 0, Math.hypot(first.x, first.y), 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      }
      // branches
      for (i = 0; i < list.length; i++) {
        n = list[i]; if (n.a < 0.02 || n.id === tree.rootId) continue; pr = nodes[parentOf(n.id)]; if (!pr) continue;
        p = P(pr); q = P(n); var mx = (p.x + q.x) / 2 * 0.9, my = (p.y + q.y) / 2 * 0.9, off = n.c.off ? 0.35 : 1;
        ctx.strokeStyle = rgba(n.col, (lit[n.id] ? 0.95 : 0.46) * n.a * off); ctx.lineWidth = (n.d === 1 ? 2.6 : 1.6) * (lit[n.id] ? 1.5 : 1); ctx.lineCap = 'round';
        if (n.c.off) ctx.setLineDash([4, 5]);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(mx, my, q.x, q.y); ctx.stroke(); ctx.setLineDash([]);
        if (lit[n.id] && !reduce) for (var k = 0; k < 2; k++) {   // sap running outwards along the lit path
          var u = (t * 0.55 + k * 0.5 + n.d * 0.17) % 1, iu = 1 - u, sx = iu * iu * p.x + 2 * iu * u * mx + u * u * q.x, sy = iu * iu * p.y + 2 * iu * u * my + u * u * q.y;
          ctx.fillStyle = st.dark ? '#fff' : n.col; ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, TAU); ctx.fill();
        }
      }
      // nodes
      for (i = 0; i < list.length; i++) {
        n = list[i]; if (n.a < 0.02) continue; p = P(n);
        var sel = st.sel === n.id, hov = st.hover === n.id, r = n.r * (hov ? 1.14 : 1) * (0.6 + 0.4 * Math.min(1, n.a)), ghost = !!n.c.off;
        ctx.globalAlpha = Math.min(1, n.a) * (ghost ? 0.5 : 1);
        if (!ghost) st.glow(p.x, p.y, r * (n.d ? 2.5 : 3.2) + (sel ? 6 + Math.sin(t * 3) * 3 : 0), n.col, sel ? 0.5 : n.d ? 0.24 : 0.42);
        if (n.d === 0 && world && !reduce) {   // the sun's rays
          ctx.strokeStyle = rgba(n.col, 0.5); ctx.lineWidth = 2;
          for (var ry = 0; ry < 12; ry++) { var ra = t * 0.3 + ry * TAU / 12, r0 = r + 5, r1 = r + 10 + Math.sin(t * 2 + ry) * 3; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(ra) * r0, p.y + Math.sin(ra) * r0); ctx.lineTo(p.x + Math.cos(ra) * r1, p.y + Math.sin(ra) * r1); ctx.stroke(); }
        }
        if (ghost) { ctx.strokeStyle = rgba(n.col, 0.9); ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
        else {
          var g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
          g.addColorStop(0, mix(n.col, '#ffffff', 0.55)); g.addColorStop(0.55, n.col); g.addColorStop(1, mix(n.col, '#000000', 0.38));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
        }
        if (n.kids && n.id !== tree.rootId) {
          if (open[n.id]) { ctx.strokeStyle = rgba(n.col, 0.7); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(p.x, p.y, r + 4, 0, TAU); ctx.stroke(); }
          else {   // a closed branch carries its children as moons, and says how many
            var m = Math.min(n.kids, 8);
            for (var mi = 0; mi < m; mi++) { var ma = t * 0.9 + mi * TAU / m; ctx.fillStyle = rgba(n.col, 0.95); ctx.beginPath(); ctx.arc(p.x + Math.cos(ma) * (r + 7), p.y + Math.sin(ma) * (r + 7), 2, 0, TAU); ctx.fill(); }
            ctx.font = '700 ' + Math.max(8, r * 0.78) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.fillText(String(n.kids), p.x, p.y + 0.5);
          }
        }
        if (sel) { ctx.strokeStyle = st.dark ? '#fff' : '#111830'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(p.x, p.y, r + (n.kids ? 8 : 4), 0, TAU); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      // names
      for (i = 0; i < list.length; i++) {
        n = list[i]; if (n.a < 0.5) continue; p = P(n);
        var isSel = st.sel === n.id || st.hover === n.id;
        if (n.d === 0) { st.label(n.c.name, p.x, p.y + n.r + 17, { size: 13.5, weight: 800, max: 30 }); continue; }
        if (shown > 44 && n.d >= 2 && !isSel && !lit[n.id] && z < 0.75) continue;
        var A = Math.atan2(p.y, p.x), cx = Math.cos(A), sy2 = Math.sin(A), gap = n.r + (n.kids ? 13 : 8), al = cx > 0.14 ? 'left' : cx < -0.14 ? 'right' : 'center';
        st.label(n.c.name, p.x + cx * gap, p.y + sy2 * gap + (al === 'center' ? (sy2 > 0 ? 9 : -9) : 0), { size: n.d === 1 ? 12.5 : 11, weight: n.d === 1 || isSel ? 700 : 500, align: al, max: isSel ? 40 : n.d === 1 ? 26 : 22,
          color: n.c.off ? st.sub : st.ink, stroke: isSel ? rgba(n.col, 0.9) : null, pillA: isSel ? 0.94 : 0.7 });
      }
    };
    scene.hit = function (x, y) {
      var best = null, bd = 1e9;
      list.forEach(function (n) { if (!n.vis || n.a < 0.4) return; var p = P(n), d = Math.hypot(p.x - x, p.y - y) - n.r; if (d < 12 / st.cam.z && d < bd) { bd = d; best = n; } });
      return best ? { id: best.id } : null;
    };
    scene.tap = function (hit) {
      if (!hit) return; var n = nodes[hit.id]; if (!n) return;
      if (n.id === tree.rootId) { var had = false; Object.keys(open).forEach(function (k) { if (k !== tree.rootId) { had = true; delete open[k]; } }); if (had) { layout(); st.userCam = false; st.fit(); } if (st.by[n.id]) st.select(n.id, true); else st.select(null, true); return; }
      if (n.kids) { open[n.id] = !open[n.id]; if (open[n.id]) { var p = P(n); st.spark(p.x, p.y, n.col, 12, 3); } layout(); st.userCam = false; st.fit(); }
      st.select(n.id, true);
    };
    scene.onSelect = function (id) {
      var ch = false, x = id == null ? null : parentOf(id);
      while (x) { if (!open[x]) { open[x] = 1; ch = true; } x = parentOf(x); }
      if (ch) { layout(); st.userCam = false; st.fit(); }
      relight();
    };
    scene.expandAll = function (on) { open = {}; open[tree.rootId] = 1; if (on) list.forEach(function (n) { if (n.kids) open[n.id] = 1; }); layout(); st.userCam = false; st.fit(); };
    scene.order = function () { var out = []; (function walk(id) { if (st.by[id]) out.push(id); (tree.kids[id] || []).forEach(walk); })(tree.rootId); return out; };
    scene.info = function (id) { return st.by[id] || null; };
    scene.updateData = function (d) {
      if (world) o.concepts = worldConcepts(d.template || o.template, d.off, d.depth);
      else if (d.concepts) o.concepts = d.concepts;
      build(); layout(); relight(); if (st.sel != null && !st.by[st.sel]) st.select(null, false); if (!st.userCam) st.fit();
    };
    return scene;
  }
  SCENES.hierarchy = function (st, ctx) { return treeScene(st, ctx, false); };
  SCENES.world = function (st, ctx) { var o = st.opt; o.title = o.title || (o.template && o.template.name) || 'My World'; o.concepts = worldConcepts(o.template || {}, o.off, o.depth); return treeScene(st, ctx, true); };

  // ================================================================== network
  SCENES.network = function (st, ctx) {
    var o = st.opt, cs = o.concepts, groups = [], nodes = {}, list = [], edges = [], nb = {}, big = cs.length > 24, heat = 1, held = null, lit = {}, top = {}, tick = 0, scene = { minZ: 0.2, maxZ: 1.7 };
    cs.forEach(function (c) { if (c.group && groups.indexOf(c.group) < 0) groups.push(c.group); });
    cs.forEach(function (c, i) {
      var n = st.mk(c.id, c), gi = Math.max(0, groups.indexOf(c.group)), ga = gi / Math.max(1, groups.length) * TAU, a = i * 2.399963, R = big ? 300 : 130;
      n.x = Math.cos(ga) * R * 0.55 + Math.cos(a) * R * 0.5; n.y = Math.sin(ga) * R * 0.55 + Math.sin(a) * R * 0.5;
      n.col = groups.length ? PAL[gi % PAL.length] : PAL[i % PAL.length]; n.deg = 0; n.delay = reduce ? 0 : i * (big ? 0.012 : 0.07); nodes[c.id] = n; list.push(n); nb[c.id] = {};
    });
    (o.relationships || []).forEach(function (r) { var a = nodes[r.from], b = nodes[r.to]; if (!a || !b || a === b || nb[a.id][b.id]) return; edges.push({ a: a, b: b }); a.deg++; b.deg++; nb[a.id][b.id] = 1; nb[b.id][a.id] = 1; });
    list.forEach(function (n) { n.r = big ? 6 + Math.sqrt(n.deg) * 2.5 : 15 + n.deg * 1.6; });
    list.slice().sort(function (a, b) { return b.deg - a.deg; }).slice(0, 10).forEach(function (n) { top[n.id] = 1; });
    function sim(h) {
      var REP = big ? 5200 : 15000, L = big ? 80 : 150, G = big ? 0.016 : 0.01, i, j, a, b, dx, dy, d2, f;
      for (i = 0; i < list.length; i++) for (j = i + 1; j < list.length; j++) {
        a = list[i]; b = list[j]; dx = a.x - b.x; dy = a.y - b.y; d2 = dx * dx + dy * dy + 0.01; f = Math.min(6, REP / d2) * h; var d = Math.sqrt(d2); dx /= d; dy /= d;
        a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
      }
      edges.forEach(function (e) { var ex = e.b.x - e.a.x, ey = e.b.y - e.a.y, ed = Math.sqrt(ex * ex + ey * ey) || 1, ef = (ed - L) * 0.02 * h; ex /= ed; ey /= ed; e.a.vx += ex * ef; e.a.vy += ey * ef; e.b.vx -= ex * ef; e.b.vy -= ey * ef; });
      list.forEach(function (n) { if (n === held) { n.vx = n.vy = 0; return; } n.vx -= n.x * G * h; n.vy -= n.y * G * h; n.vx *= 0.8; n.vy *= 0.8; n.x += n.vx; n.y += n.vy; });
    }
    for (var it = 0; it < 280; it++) sim(1);
    heat = 0.12;
    function bounds() { var b = [1e9, 1e9, -1e9, -1e9]; list.forEach(function (n) { if (n.x < b[0]) b[0] = n.x; if (n.y < b[1]) b[1] = n.y; if (n.x > b[2]) b[2] = n.x; if (n.y > b[3]) b[3] = n.y; }); st.bounds = [b[0] - 76, b[1] - 40, b[2] + 76, b[3] + 44]; }
    bounds();
    scene.layout = bounds;
    scene.total = cs.length;
    scene.update = function () {
      if (heat > 0.01 && !reduce) { sim(heat); heat *= held ? 1 : 0.985; }
      list.forEach(function (n) { if (st.t >= n.delay) n.a += (1 - n.a) * (reduce ? 1 : 0.1); });
      if (++tick % 40 === 0 && heat > 0.03 && !st.userCam) { bounds(); st.fit(); }
    };
    scene.draw = function () {
      var t = st.amb, z = st.cam.z, hasSel = st.sel != null && nodes[st.sel];
      edges.forEach(function (e, i) {
        var on = hasSel && (e.a.id === st.sel || e.b.id === st.sel), al = Math.min(e.a.a, e.b.a);
        ctx.strokeStyle = on ? rgba(e.a.id === st.sel ? e.b.col : e.a.col, 0.9 * al) : rgba(st.dark ? '#9aa8e0' : '#5a6aa8', (hasSel ? 0.08 : big ? 0.16 : 0.3) * al); ctx.lineWidth = (on ? 2.2 : 1) / Math.max(0.6, z);
        ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); ctx.stroke();
        if (on && !reduce) { var u = (t * 0.6 + i * 0.37) % 1, from = e.a.id === st.sel ? e.a : e.b, to = from === e.a ? e.b : e.a; ctx.fillStyle = st.dark ? '#fff' : to.col; ctx.beginPath(); ctx.arc(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u, 2.6 / Math.max(0.6, z), 0, TAU); ctx.fill(); }
      });
      list.forEach(function (n) {
        if (n.a < 0.02) return;
        var sel = st.sel === n.id, hov = st.hover === n.id, dim = hasSel && !lit[n.id], r = n.r * (hov || n === held ? 1.15 : 1) * (0.5 + 0.5 * n.a) + (sel ? Math.sin(t * 3) * 1.2 : 0);
        ctx.globalAlpha = n.a * (dim ? 0.24 : 1);
        st.glow(n.x, n.y, r * 2.4, n.col, sel ? 0.55 : 0.22);
        var g = ctx.createRadialGradient(n.x - r * 0.35, n.y - r * 0.4, r * 0.1, n.x, n.y, r); g.addColorStop(0, mix(n.col, '#ffffff', 0.55)); g.addColorStop(0.6, n.col); g.addColorStop(1, mix(n.col, '#000000', 0.35));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, TAU); ctx.fill();
        if (sel) { ctx.strokeStyle = st.dark ? '#fff' : '#111830'; ctx.lineWidth = 2.2 / Math.max(0.6, z); ctx.beginPath(); ctx.arc(n.x, n.y, r + 4, 0, TAU); ctx.stroke(); }
        ctx.globalAlpha = 1;
      });
      list.forEach(function (n) {
        if (n.a < 0.5) return; var sel = st.sel === n.id, hov = st.hover === n.id;
        if (big && !(lit[n.id] || hov || (top[n.id] && !hasSel) || z > 1.3)) return;
        st.label(n.c.name, n.x, n.y + n.r + 12 / Math.max(0.7, z), { size: sel ? 13 : big ? 11 : 12.5, weight: sel || !big ? 700 : 600, max: 26, stroke: sel || hov ? rgba(n.col, 0.9) : null, pillA: sel ? 0.94 : 0.7 });
      });
    };
    scene.hit = function (x, y) { var best = null, bd = 1e9; list.forEach(function (n) { if (n.a < 0.4) return; var d = Math.hypot(n.x - x, n.y - y) - n.r; if (d < 10 / st.cam.z && d < bd) { bd = d; best = n; } }); return best ? { id: best.id } : null; };
    scene.dragStart = function (hit) { if (!hit) return false; held = nodes[hit.id]; return true; };
    scene.dragMove = function (w) { if (!held) return; held.x = w.x; held.y = w.y; heat = 0.45; };
    scene.dragEnd = function () { held = null; heat = Math.max(heat, 0.3); };
    scene.tap = function (hit) { held = null; if (hit) st.select(hit.id, true); };
    scene.onSelect = function (id) { lit = {}; if (id == null || !nodes[id]) return; lit[id] = 1; Object.keys(nb[id]).forEach(function (k) { lit[k] = 1; }); var n = nodes[id]; st.spark(n.x, n.y, n.col, 10, 2.6); if (big) st.focus(n.x, n.y, Math.max(st.cam.tz, 0.95)); };
    scene.reset = function () { bounds(); };
    scene.order = function () { return big ? list.slice().sort(function (a, b) { return b.deg - a.deg; }).slice(0, 12).map(function (n) { return n.id; }) : cs.map(function (c) { return c.id; }); };
    return scene;
  };

  // ================================================================== matrix (the periodic table)
  SCENES.matrix = function (st, ctx) {
    var o = st.opt, S = 48, cs = o.concepts.filter(function (c) { return c.row && c.col; }), groups = [], nodes = {}, list = [], rows = 0, cols = 0, cat = o.cat || '', ghosts = [], scene = { minZ: 0.3, maxZ: 2.2 };
    cs.forEach(function (c) { if (c.group && groups.indexOf(c.group) < 0) groups.push(c.group); rows = Math.max(rows, c.row); cols = Math.max(cols, c.col); });
    function X(col) { return (col - (cols + 1) / 2) * S; }
    function Y(row) { return (row - (rows + 1) / 2) * S + (row > 7 ? 10 : 0); }
    cs.forEach(function (c, i) {
      var n = st.mk(c.id, c); n.tx = n.x = X(c.col); n.ty = Y(c.row); n.y = n.ty - 90; n.col = (o.groupColors && o.groupColors[c.group]) || PAL[Math.max(0, groups.indexOf(c.group)) % PAL.length];
      n.delay = reduce ? 0 : ((c.data && c.data.number) || i) * 0.008; n.sc = 1; nodes[c.id] = n; list.push(n);
    });
    // the two rows set apart below (the f-block): a ghost tile marks where each belongs
    [[9, 6], [10, 7]].forEach(function (pr) { var xs = cs.filter(function (c) { return c.row === pr[0] && c.data && c.data.number; }).map(function (c) { return c.data.number; }); if (xs.length && !cs.some(function (c) { return c.row === pr[1] && c.col === 3; })) ghosts.push({ x: X(3), y: Y(pr[1]), text: Math.min.apply(null, xs) + '–' + Math.max.apply(null, xs) }); });
    st.bounds = [X(1) - S * 0.7, Y(1) - S * 0.7, X(cols) + S * 0.7, Y(rows) + S * 0.7];
    scene.total = cs.length;
    scene.fitZ = function (z) { var zh = (st.h - 96) / (rows * S + 30); return Math.min(zh, Math.max(z, 0.58)); };
    scene.update = function () {
      list.forEach(function (n) {
        st.spring(n, 0.12, 0.7);
        var want = 1; if (st.ptr.on && !reduce) { var d2 = (n.x - st.ptr.x) * (n.x - st.ptr.x) + (n.y - st.ptr.y) * (n.y - st.ptr.y); want = 1 + 0.3 * Math.exp(-d2 / 7000); }
        if (st.sel === n.id) want = Math.max(want, 1.22);
        n.sc += (want - n.sc) * (reduce ? 1 : 0.25);
      });
    };
    function tile(n) {
      var d = n.c.data || {}, dim = cat && n.c.group !== cat, s = (S - 5) * n.sc, sel = st.sel === n.id, x = n.x - s / 2, y = n.y - s / 2;
      ctx.globalAlpha = Math.min(1, n.a) * (dim ? 0.15 : 1);
      if (n.sc > 1.04 || sel) { ctx.fillStyle = 'rgba(0,0,0,' + (st.dark ? 0.45 : 0.18) + ')'; st.rr(x + 2, y + 4 * n.sc, s, s, 7); ctx.fill(); }
      var g = ctx.createLinearGradient(x, y, x, y + s); g.addColorStop(0, mix(n.col, '#ffffff', 0.3)); g.addColorStop(1, mix(n.col, '#000000', 0.08));
      ctx.fillStyle = g; st.rr(x, y, s, s, 7); ctx.fill();
      if (cat && !dim && !reduce) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.45 + 0.4 * Math.sin(st.amb * 3 + n.x * 0.02)) + ')'; ctx.lineWidth = 1.5; ctx.stroke(); }
      if (sel) { ctx.strokeStyle = st.dark ? '#fff' : '#111830'; ctx.lineWidth = 2.4; ctx.stroke(); }
      ctx.fillStyle = '#10141f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 ' + 17 * n.sc + 'px ' + FONT; ctx.fillText(d.symbol || short(n.c.name, 3), n.x, n.y + 4 * n.sc);
      if (d.number) { ctx.font = '600 ' + 8.5 * n.sc + 'px ' + FONT; ctx.textAlign = 'left'; ctx.fillText(String(d.number), x + 4 * n.sc, y + 8 * n.sc); }
      ctx.globalAlpha = 1;
    }
    scene.draw = function () {
      var t = st.amb, top = null;
      ghosts.forEach(function (gh) { ctx.strokeStyle = st.line; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); st.rr(gh.x - (S - 5) / 2, gh.y - (S - 5) / 2, S - 5, S - 5, 7); ctx.stroke(); ctx.setLineDash([]); ctx.font = '600 9px ' + FONT; ctx.fillStyle = st.sub; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(gh.text, gh.x, gh.y); });
      list.forEach(function (n) { if (n.a < 0.02) return; if (st.sel === n.id || st.hover === n.id) { top = top || []; top.push(n); return; } tile(n); });
      if (top) top.sort(function (a, b) { return a.sc - b.sc; }).forEach(tile);
      // the gap above the transition metals: the chosen element as an atom
      var ax = X(4.7), ay = (Y(1) + Y(3)) / 2 - 2, sn = st.sel != null && nodes[st.sel];
      if (!sn) { ctx.font = '500 13px ' + FONT; ctx.fillStyle = st.sub; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Tap an element to see its atom', (X(3) + X(12)) / 2, ay); return; }
      var d = sn.c.data || {}, at = atomOf(d), R0 = 20, R1 = 64, k;
      st.glow(ax, ay, 84, sn.col, 0.26);
      for (k = 1; k <= at.shells; k++) {
        var rr2 = R0 + (R1 - R0) * (at.shells === 1 ? 0.55 : (k - 1) / (at.shells - 1) * 0.86 + 0.14), outer = k === at.shells;
        ctx.strokeStyle = rgba(sn.col, outer ? 0.9 : 0.4); ctx.lineWidth = outer ? 1.6 : 1; if (outer && at.valence == null) ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.arc(ax, ay, rr2, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        if (outer && at.valence != null) for (var e = 0; e < at.valence; e++) { var ea = t * 0.9 + e * TAU / at.valence; ctx.fillStyle = st.dark ? '#fff' : '#111830'; ctx.beginPath(); ctx.arc(ax + Math.cos(ea) * rr2, ay + Math.sin(ea) * rr2, 3.2, 0, TAU); ctx.fill(); }
      }
      var ng = ctx.createRadialGradient(ax - 5, ay - 6, 2, ax, ay, 15); ng.addColorStop(0, mix(sn.col, '#ffffff', 0.6)); ng.addColorStop(1, sn.col);
      ctx.fillStyle = ng; ctx.beginPath(); ctx.arc(ax, ay, 15, 0, TAU); ctx.fill();
      ctx.fillStyle = '#10141f'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.symbol || '', ax, ay + 0.5);
      ctx.textAlign = 'left'; ctx.fillStyle = st.ink; ctx.font = '700 15px ' + FONT; ctx.fillText(sn.c.name, ax + 84, ay - 18);
      ctx.font = '500 11.5px ' + FONT; ctx.fillStyle = st.sub;
      ctx.fillText(at.shells + ' shell' + (at.shells === 1 ? '' : 's') + ' (period ' + (d.period || '?') + ')', ax + 84, ay + 2);
      ctx.fillText(at.valence != null ? at.valence + ' electron' + (at.valence === 1 ? '' : 's') + ' in the outer shell' : (d.block || '') + '-block: outer electrons not drawn', ax + 84, ay + 19);
    };
    scene.hit = function (x, y) { var hitN = null; list.forEach(function (n) { if (Math.abs(n.x - x) <= S / 2 && Math.abs(n.y - y) <= S / 2) hitN = n; }); return hitN ? { id: hitN.id } : null; };
    scene.onSelect = function (id) { var n = id != null && nodes[id]; if (n) st.spark(n.x, n.y, n.col, 12, 3); };
    scene.setCat = function (c) { cat = c || ''; };
    scene.order = function () { return cs.slice().sort(function (a, b) { return ((a.data || {}).number || 0) - ((b.data || {}).number || 0); }).map(function (c) { return c.id; }); };
    return scene;
  };

  // ================================================================== nested systems
  SCENES.nested = function (st, ctx) {
    var rings = st.opt.concepts.slice().sort(byOrder), n = rings.length, R0 = 46, GAP = n > 6 ? 40 : 52, grow = rings.map(function () { return 0; }), RC = ['#ff9f0a', '#30b45a', '#5e9cff', '#9b5de5', '#e8566c', '#8590a2', '#00a6a6', '#c9a227'], scene = { minZ: 0.3, maxZ: 1.6 };
    function rad(i) { return R0 + i * GAP; }
    function isTime(c) { return /^chrono/i.test(c.id) || /chrono|time/i.test(c.name); }
    st.bounds = [-rad(n - 1) - 18, -rad(n - 1) - 18, rad(n - 1) + 18, rad(n - 1) + 18];
    scene.update = function () { for (var i = 0; i < n; i++) if (st.t > i * 0.13) grow[i] += (1 - grow[i]) * (reduce ? 1 : 0.11); };
    scene.draw = function () {
      var t = st.amb, i, c, r, col;
      for (i = n - 1; i >= 0; i--) {
        c = rings[i]; col = RC[i % RC.length]; r = rad(i) * backOut(grow[i]); if (r < 1) continue;
        var sel = st.sel === c.id, hov = st.hover === c.id, time = i === n - 1 && isTime(c);
        ctx.globalAlpha = Math.min(1, grow[i] * 1.4);
        ctx.fillStyle = st.face; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();   // each shell is its own colour, not the sum of those round it
        ctx.fillStyle = rgba(col, sel ? 0.5 + 0.08 * Math.sin(t * 3) : hov ? 0.32 : 0.17); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(col, sel ? 1 : 0.7); ctx.lineWidth = sel ? 2.6 : 1.3;
        if (time) { ctx.setLineDash([7, 6]); ctx.lineDashOffset = -t * 14; }
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
        if (i > 0) {   // moons in the band, slower the further out
          var m = 2 + i, mid = (rad(i) + rad(i - 1)) / 2 * backOut(grow[i]);
          for (var k = 0; k < m; k++) { var a = (i % 2 ? -1 : 1) * t * (0.12 + 0.5 / (i + 1)) + k * TAU / m + i; ctx.fillStyle = rgba(col, 0.9); ctx.beginPath(); ctx.arc(Math.cos(a) * mid, Math.sin(a) * mid, time ? 1.6 : 2.6, 0, TAU); ctx.fill(); }
        }
        if (time) { var ha = t * 0.35 - Math.PI / 2; ctx.strokeStyle = rgba(col, 0.75); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(Math.cos(ha) * rad(i - 1), Math.sin(ha) * rad(i - 1)); ctx.lineTo(Math.cos(ha) * r, Math.sin(ha) * r); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      if (!reduce) { var u = (t % 3.4) / 3.4; ctx.strokeStyle = rgba(st.col, (1 - u) * 0.4); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, u * rad(n - 1), 0, TAU); ctx.stroke(); }
      st.glow(0, 0, R0 * 1.5, RC[0], 0.35);
      for (i = 0; i < n; i++) {
        if (grow[i] < 0.6) continue; c = rings[i];
        var on = st.sel === c.id;
        if (i === 0) st.label(c.myName || c.name, 0, 0, { size: 13, weight: 800, max: 12, pill: false });
        else st.label(c.name, 0, -(rad(i) - GAP / 2), { size: on ? 12.5 : 11.5, weight: on ? 800 : 600, max: 24, stroke: on ? RC[i % RC.length] : null, pillA: on ? 0.95 : 0.72 });
      }
    };
    scene.hit = function (x, y) { var d = Math.hypot(x, y); if (d > rad(n - 1) + 8) return null; var i = d < R0 ? 0 : clamp(Math.ceil((d - R0) / GAP), 1, n - 1); return { id: rings[i].id }; };
    scene.onSelect = function (id) { for (var i = 0; i < n; i++) if (rings[i].id === id) st.spark(0, -rad(i), RC[i % RC.length], 12, 3); };
    return scene;
  };

  // ================================================================== cycle
  SCENES.cycle = function (st, ctx) {
    var steps = st.opt.concepts.slice().sort(byOrder), n = steps.length, R = 150, rot = reduce ? 0 : -1.5, trot = 0, w = 0, grab = false, lastA = 0, pop = steps.map(function () { return 0; }), scene = { minZ: 0.3, maxZ: 1.6 };
    st.bounds = [-R - 128, -R - 78, R + 128, R + 84];
    function ang(i) { return -Math.PI / 2 + i * TAU / n + rot; }
    function idx(id) { for (var i = 0; i < n; i++) if (steps[i].id === id) return i; return -1; }
    function settle() { var i = topStep(n, rot); trot = snapRot(i, n, rot); w = 0; if (steps[i].id !== st.sel) st.select(steps[i].id, true); }
    scene.update = function () {
      if (!grab) { if (Math.abs(w) > 0.004) { rot += w; w *= 0.94; trot = rot; if (Math.abs(w) <= 0.004) settle(); } else rot += (trot - rot) * (reduce ? 1 : 0.13); }
      for (var i = 0; i < n; i++) if (st.t > 0.2 + i * 0.12) pop[i] += (1 - pop[i]) * (reduce ? 1 : 0.14);
    };
    scene.draw = function () {
      var t = st.amb, i, a, x, y, col = st.col, run = t * 0.7;
      ctx.strokeStyle = rgba(col, 0.16); ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
      for (i = 0; i < n; i++) {   // the way round, with an arrow into each step
        var a0 = ang(i) + 0.26, a1 = ang(i + 1) - 0.3; if (a1 <= a0) continue;
        ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke();
        var hx = Math.cos(a1) * R, hy = Math.sin(a1) * R; ctx.save(); ctx.translate(hx, hy); ctx.rotate(a1 + Math.PI / 2); ctx.fillStyle = rgba(col, 0.9); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      if (!reduce) for (i = 0; i < 16; i++) { a = run - i * 0.035; ctx.fillStyle = st.dark ? 'rgba(255,255,255,' + (1 - i / 16) * 0.85 + ')' : rgba(col, (1 - i / 16) * 0.9); ctx.beginPath(); ctx.arc(Math.cos(a) * R, Math.sin(a) * R, 4.2 * (1 - i / 22), 0, TAU); ctx.fill(); }
      // the place at the top: whatever stands there is in play
      ctx.fillStyle = rgba(col, 0.95); ctx.beginPath(); ctx.moveTo(0, -R + 40); ctx.lineTo(-9, -R + 54); ctx.lineTo(9, -R + 54); ctx.closePath(); ctx.fill();
      for (i = 0; i < n; i++) {
        a = ang(i); x = Math.cos(a) * R; y = Math.sin(a) * R;
        var c = steps[i], sel = st.sel === c.id, hov = st.hover === c.id, da = Math.abs(((run - a) % TAU + TAU + Math.PI) % TAU - Math.PI), flash = reduce ? 0 : Math.max(0, 1 - da / 0.3);
        var r = (sel ? 33 : 28) * backOut(pop[i]) * (1 + flash * 0.1) * (hov ? 1.08 : 1); if (r < 1) continue;
        st.glow(x, y, r * 2.2, col, sel ? 0.55 : 0.2 + flash * 0.3);
        var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, mix(col, '#ffffff', sel ? 0.6 : 0.35)); g.addColorStop(0.6, sel ? col : mix(col, st.dark ? '#0b0f1c' : '#ffffff', 0.35)); g.addColorStop(1, mix(col, '#000000', sel ? 0.3 : 0.45));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        if (sel) { ctx.strokeStyle = st.dark ? '#fff' : '#111830'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, TAU); ctx.stroke(); }
        ctx.fillStyle = '#fff'; ctx.font = '800 ' + r * 0.72 + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x, y + 1);
        var cx = Math.cos(a), sy = Math.sin(a), al = cx > 0.14 ? 'left' : cx < -0.14 ? 'right' : 'center';
        if (pop[i] > 0.6) st.label(c.name, x + cx * (r + 12), y + sy * (r + 12) + (al === 'center' ? (sy > 0 ? 10 : -10) : 0), { size: sel ? 13.5 : 12.5, weight: sel ? 800 : 600, align: al, max: 24, stroke: sel ? rgba(col, 0.9) : null, pillA: sel ? 0.95 : 0.72 });
      }
      var si = idx(st.sel);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (si < 0) { ctx.font = '500 44px ' + FONT; ctx.fillStyle = rgba(col, 0.6); ctx.save(); ctx.rotate(t * 0.5); ctx.fillText('↻', 0, 2); ctx.restore(); }
      else { ctx.font = '800 34px ' + FONT; ctx.fillStyle = st.ink; ctx.fillText((si + 1) + ' / ' + n, 0, -8); ctx.font = '600 12.5px ' + FONT; ctx.fillStyle = st.sub; ctx.fillText(short(steps[si].myName || steps[si].name, 20), 0, 20); }
    };
    scene.hit = function (x, y) { for (var i = 0; i < n; i++) { var a = ang(i); if (Math.hypot(x - Math.cos(a) * R, y - Math.sin(a) * R) < 36) return { id: steps[i].id }; } return null; };
    scene.dragStart = function (hit, p) { var d = Math.hypot(p.x, p.y); if (d < 36 || d > R + 100) return false; grab = true; lastA = Math.atan2(p.y, p.x); w = 0; return true; };
    scene.dragMove = function (p) { var a = Math.atan2(p.y, p.x), d = a - lastA; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; rot += d; trot = rot; w = d; lastA = a; };
    scene.dragEnd = function () { grab = false; if (Math.abs(w) <= 0.004) settle(); };
    scene.tap = function (hit) { grab = false; if (!hit) return; trot = snapRot(idx(hit.id), n, rot); w = 0; st.select(hit.id, true); };
    scene.onSelect = function (id) { var i = idx(id); if (i < 0) return; if (!grab && Math.abs(w) <= 0.004) trot = snapRot(i, n, rot); st.spark(0, -R, st.col, 12, 3); };
    return scene;
  };

  // ================================================================== timeline
  SCENES.timeline = function (st, ctx) {
    var cs = st.opt.concepts.slice().sort(byOrder), n = cs.length, GAP = 178, groups = [], list = [], nodes = {}, trav = { x: 0, tx: 0, on: false }, scene = { minZ: 0.3, maxZ: 1.5, panAxis: 'x' };
    cs.forEach(function (c) { if (c.group && groups.indexOf(c.group) < 0) groups.push(c.group); });
    cs.forEach(function (c, i) { var nd = st.mk(c.id, c); nd.tx = nd.x = (i - (n - 1) / 2) * GAP; nd.i = i; nd.up = i % 2 === 0; nd.delay = reduce ? 0 : 0.25 + i * 0.11; nd.col = groups.length > 1 ? PAL[groups.indexOf(c.group) % PAL.length] : st.col; nodes[c.id] = nd; list.push(nd); });
    var x0 = list[0].x, x1 = list[n - 1].x;
    trav.x = trav.tx = x0 - GAP * 0.5;
    st.bounds = n <= 5 ? [x0 - 118, -128, x1 + 118, 128] : [x0 - 110, -128, x0 + GAP * 3.3, 128];
    scene.fitZ = function (z) { return clamp(z, 0.5, 1.15); };
    scene.update = function () { list.forEach(function (nd) { if (st.t >= nd.delay) nd.a += (1 - nd.a) * (reduce ? 1 : 0.12); }); trav.x += (trav.tx - trav.x) * (reduce ? 1 : 0.09); };
    scene.draw = function () {
      var t = st.amb, pr = reduce ? 1 : easeOut(st.t / 1.4), xe = x0 - GAP * 0.6 + (x1 + GAP * 0.6 - (x0 - GAP * 0.6)) * pr, i, nd;
      if (groups.length > 1) {   // the bands the stages fall into
        var s = 0; for (i = 1; i <= n; i++) if (i === n || cs[i].group !== cs[s].group) {
          var gx0 = list[s].x - GAP / 2, gx1 = list[i - 1].x + GAP / 2, gc = PAL[groups.indexOf(cs[s].group) % PAL.length];
          ctx.fillStyle = rgba(gc, st.dark ? 0.09 : 0.08); st.rr(gx0 + 4, -150, gx1 - gx0 - 8, 300, 16); ctx.fill();
          ctx.font = '700 11px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = rgba(gc, 0.95); ctx.fillText(String(cs[s].group).toUpperCase(), gx0 + 16, -134);
          s = i;
        }
      }
      ctx.lineCap = 'round'; ctx.strokeStyle = rgba(st.col, 0.22); ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x0 - GAP * 0.6, 0); ctx.lineTo(xe, 0); ctx.stroke();
      ctx.strokeStyle = rgba(st.col, 0.85); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x0 - GAP * 0.6, 0); ctx.lineTo(xe, 0); ctx.stroke();
      if (pr >= 1) { ctx.fillStyle = rgba(st.col, 0.9); ctx.beginPath(); ctx.moveTo(xe + 14, 0); ctx.lineTo(xe, -7); ctx.lineTo(xe, 7); ctx.closePath(); ctx.fill(); }
      if (!reduce) { var fx = x0 - GAP * 0.6 + ((t * 60) % (x1 - x0 + GAP * 1.2)); if (fx < xe) { ctx.fillStyle = st.dark ? 'rgba(255,255,255,.8)' : rgba(st.col, 0.9); ctx.beginPath(); ctx.arc(fx, 0, 2.6, 0, TAU); ctx.fill(); } }
      for (i = 0; i < n; i++) {
        nd = list[i]; if (nd.a < 0.02) continue;
        var sel = st.sel === nd.id, hov = st.hover === nd.id, dir = nd.up ? -1 : 1, len = (sel ? 66 : 54) * easeOut(nd.a), r = (sel ? 14 : 10) * backOut(nd.a) * (hov ? 1.12 : 1), cy = dir * (len + 20);
        ctx.globalAlpha = Math.min(1, nd.a);
        ctx.strokeStyle = rgba(nd.col, 0.75); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(nd.x, dir * r); ctx.lineTo(nd.x, dir * len); ctx.stroke();
        st.glow(nd.x, 0, r * 2.6, nd.col, sel ? 0.6 : 0.26);
        ctx.fillStyle = st.face; ctx.beginPath(); ctx.arc(nd.x, 0, r, 0, TAU); ctx.fill();
        ctx.fillStyle = sel ? nd.col : rgba(nd.col, 0.55); ctx.beginPath(); ctx.arc(nd.x, 0, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = sel ? (st.dark ? '#fff' : '#111830') : nd.col; ctx.lineWidth = sel ? 2.4 : 1.6; ctx.stroke();
        ctx.fillStyle = sel ? '#fff' : st.ink; ctx.font = '800 ' + r * 0.95 + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), nd.x, 0.5);
        st.label(nd.c.name, nd.x, cy, { size: sel ? 13.5 : 12.5, weight: sel ? 800 : 700, max: 24, stroke: sel ? rgba(nd.col, 0.95) : null, pillA: sel ? 0.95 : 0.74 });
        if (nd.c.when) st.label(nd.c.when, nd.x, cy + dir * 19, { size: 10.5, weight: 500, max: 26, color: st.sub, pill: false });
        ctx.globalAlpha = 1;
      }
      if (trav.on) { st.glow(trav.x, 0, 30, '#ffffff', st.dark ? 0.5 : 0.0); ctx.strokeStyle = st.dark ? '#fff' : '#111830'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(trav.x, 0, 20 + Math.sin(t * 3) * 2, 0, TAU); ctx.stroke(); }
    };
    scene.hit = function (x, y) { var best = null; list.forEach(function (nd) { var cy = (nd.up ? -1 : 1) * 80; if (Math.hypot(x - nd.x, y) < 22 || (Math.abs(x - nd.x) < 76 && Math.abs(y - cy) < 30)) best = nd; }); return best ? { id: best.id } : null; };
    scene.onSelect = function (id) { var nd = id != null && nodes[id]; if (!nd) { trav.on = false; return; } trav.on = true; trav.tx = nd.x; st.spark(nd.x, 0, nd.col, 12, 3); if (n > 5 || st.userCam) st.focus(nd.x, -14, null); };
    return scene;
  };

  // ================================================================== levels
  SCENES.levels = function (st, ctx) {
    var cs = st.opt.concepts.slice().sort(byOrder), n = cs.length, H = clamp(300 / n, 25, 54), G = 5, W0 = 440, W1 = n > 1 ? 214 : 440, D = 16, list = [], nodes = {}, base = n * (H + G) / 2, flag = { x: 0, y: base + 30, tx: 0, ty: base + 30, hop: 1, on: false }, scene = { minZ: 0.3, maxZ: 1.6 };
    cs.forEach(function (c, i) { var nd = st.mk(c.id, c); nd.i = i; nd.w = n > 1 ? W0 - (W0 - W1) * i / (n - 1) : W0; nd.tx = nd.x = 0; nd.ty = base - (i + 1) * (H + G) + H / 2; nd.y = nd.ty - 300; nd.delay = reduce ? 0 : 0.15 + i * 0.11; nd.lift = 0; nodes[c.id] = nd; list.push(nd); });
    st.bounds = [-W0 / 2 - 30, base - n * (H + G) - 46, W0 / 2 + 44, base + 18];
    function fitText(s, maxW) { s = String(s); if (ctx.measureText(s).width <= maxW) return s; while (s.length > 3 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s.replace(/\s+$/, '') + '…'; }
    scene.update = function () {
      list.forEach(function (nd) { st.spring(nd, 0.1, 0.72); var want = st.sel === nd.id ? 5 : st.hover === nd.id ? 3 : 0; nd.lift += (want - nd.lift) * (reduce ? 1 : 0.2); });
      flag.x += (flag.tx - flag.x) * (reduce ? 1 : 0.12); flag.y += (flag.ty - flag.y) * (reduce ? 1 : 0.12); if (flag.hop < 1) flag.hop = Math.min(1, flag.hop + 0.045);
    };
    scene.draw = function () {
      var t = st.amb, i, nd;
      ctx.fillStyle = 'rgba(0,0,0,' + (st.dark ? 0.35 : 0.1) + ')'; ctx.beginPath(); ctx.ellipse(8, base + 8, W0 / 2 + 20, 12, 0, 0, TAU); ctx.fill();
      for (i = 0; i < n; i++) {
        nd = list[i]; if (nd.a < 0.02) continue;
        var k = n > 1 ? i / (n - 1) : 1, sel = st.sel === nd.id, x = -nd.w / 2, y = nd.y - H / 2 - nd.lift, w = nd.w, dx = D, dy = -D * 0.6;
        var front = mix(mix(st.col, '#000000', 0.5), mix(st.col, '#ffffff', 0.12), k), topc = mix(mix(st.col, '#000000', 0.25), mix(st.col, '#ffffff', 0.45), k), side = mix(mix(st.col, '#000000', 0.68), mix(st.col, '#000000', 0.2), k);
        ctx.globalAlpha = Math.min(1, nd.a);
        if (sel) st.glow(0, y + H / 2, w * 0.62, st.col, 0.4);
        ctx.fillStyle = side; ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + dx, y + dy); ctx.lineTo(x + w + dx, y + dy + H); ctx.lineTo(x + w, y + H); ctx.closePath(); ctx.fill();
        ctx.fillStyle = topc; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w + dx, y + dy); ctx.lineTo(x + dx, y + dy); ctx.closePath(); ctx.fill();
        var fg = ctx.createLinearGradient(0, y, 0, y + H); fg.addColorStop(0, front); fg.addColorStop(1, mix(front, '#000000', 0.2)); ctx.fillStyle = fg; ctx.fillRect(x, y, w, H);
        if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, H - 2); }
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = (sel ? '800 ' : '700 ') + Math.min(14, H * 0.44) + 'px ' + FONT;
        ctx.fillText(fitText((i + 1) + ' · ' + nd.c.name, w - 18), 0, y + H / 2 + 0.5);
        ctx.globalAlpha = 1;
      }
      if (flag.on) {   // the marker that climbs to the chosen level
        var hop = Math.sin(flag.hop * Math.PI) * 34, fx = flag.x, fy = flag.y - hop;
        st.glow(fx, fy - 12, 26, '#ffd166', 0.6);
        ctx.strokeStyle = st.dark ? '#fff' : '#111830'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 26); ctx.stroke();
        ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(fx, fy - 26); ctx.lineTo(fx + 17 + Math.sin(t * 4) * 1.5, fy - 20); ctx.lineTo(fx, fy - 13); ctx.closePath(); ctx.fill();
      }
    };
    scene.hit = function (x, y) { for (var i = n - 1; i >= 0; i--) { var nd = list[i]; if (y >= nd.ty - H / 2 - 6 && y <= nd.ty + H / 2 + 2 && Math.abs(x) <= nd.w / 2 + D) return { id: nd.id }; } return null; };
    scene.onSelect = function (id) { var nd = id != null && nodes[id]; if (!nd) { flag.on = false; return; } flag.on = true; flag.tx = nd.w / 2 - 14; flag.ty = nd.ty - H / 2 - 5 - D * 0.3; flag.hop = 0; st.spark(nd.w / 2 - 14, nd.ty - H / 2, '#ffd166', 10, 2.6); };
    return scene;
  };

  // ================================================================== dimensions
  SCENES.dimensions = function (st, ctx) {
    var o = st.opt, cs = o.concepts.slice().sort(byOrder), n = cs.length, groups = [], R0 = 50, LEN = 128, LR = R0 + LEN + 20, half = Math.min(TAU / n * 0.43, 0.62), grow = cs.map(function () { return 0; }), len = cs.map(function () { return LEN; }), scene = { minZ: 0.3, maxZ: 1.6 };
    cs.forEach(function (c) { if (c.group && groups.indexOf(c.group) < 0) groups.push(c.group); });
    function colOf(i) { return groups.length > 1 ? PAL[groups.indexOf(cs[i].group) % PAL.length] : PAL[i % PAL.length]; }
    function want(i) { var r = o.ratings; if (!r) return LEN; var v = r[cs[i].id]; return v ? 40 + v * 21 : 70; }
    st.bounds = [-LR - 118, -LR - 22, LR + 118, LR + 22];
    scene.update = function () { for (var i = 0; i < n; i++) { if (st.t > 0.15 + i * 0.07) grow[i] += (1 - grow[i]) * (reduce ? 1 : 0.12); len[i] += (want(i) - len[i]) * (reduce ? 1 : 0.14); } };
    scene.draw = function () {
      var t = st.amb, i, a, col, lim = n > 8 ? 0.1 : 0.3;
      ctx.strokeStyle = st.line; ctx.lineWidth = 1; ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.arc(0, 0, R0 + LEN, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      for (i = 0; i < n; i++) {
        if (grow[i] < 0.02) continue; a = -Math.PI / 2 + i * TAU / n; col = colOf(i);
        var c = cs[i], sel = st.sel === c.id, hov = st.hover === c.id, rated = !o.ratings || !!o.ratings[c.id];
        var r1 = R0 + (len[i] + (reduce ? 0 : Math.sin(t * 1.3 + i * 0.9) * 3) + (sel ? 10 : hov ? 5 : 0)) * backOut(grow[i]);
        ctx.beginPath(); ctx.arc(0, 0, R0 + 6, a - half, a + half); ctx.arc(0, 0, r1, a + half * 0.9, a - half * 0.9, true); ctx.closePath();
        if (sel) st.glow(Math.cos(a) * (R0 + r1) / 2, Math.sin(a) * (R0 + r1) / 2, (r1 - R0) * 0.8, col, 0.4);
        ctx.beginPath(); ctx.arc(0, 0, R0 + 6, a - half, a + half); ctx.arc(0, 0, r1, a + half * 0.9, a - half * 0.9, true); ctx.closePath();
        var g = ctx.createRadialGradient(0, 0, R0, 0, 0, r1); g.addColorStop(0, rgba(col, sel ? 0.75 : 0.34)); g.addColorStop(1, rgba(col, sel ? 1 : rated ? 0.78 : 0.3));
        ctx.fillStyle = g; ctx.fill(); ctx.lineJoin = 'round'; ctx.strokeStyle = sel ? (st.dark ? '#fff' : '#111830') : rgba(col, 0.95); ctx.lineWidth = sel ? 2.4 : 1.4; if (!rated) ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
        if (o.ratings && o.ratings[c.id]) for (var k = 1; k <= 5; k++) { var pr = R0 + 40 + k * 21 - 10; if (pr > r1 - 4) break; ctx.fillStyle = k <= o.ratings[c.id] ? '#fff' : 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(Math.cos(a) * pr, Math.sin(a) * pr, 2.4, 0, TAU); ctx.fill(); }
        if (grow[i] > 0.6) { var cx = Math.cos(a), sy = Math.sin(a), al = cx > lim ? 'left' : cx < -lim ? 'right' : 'center';
          st.label(c.name, cx * LR, sy * LR + (al === 'center' ? (sy > 0 ? 4 : -4) : 0), { size: sel ? 13 : 12, weight: sel ? 800 : 600, align: al, max: 24, stroke: sel ? rgba(col, 0.95) : null, pillA: sel ? 0.95 : 0.72 }); }
      }
      st.glow(0, 0, R0 * 1.7, st.col, 0.4);
      var cg = ctx.createRadialGradient(-12, -14, 4, 0, 0, R0 - 6); cg.addColorStop(0, mix(st.col, '#ffffff', 0.5)); cg.addColorStop(1, mix(st.col, '#000000', 0.3)); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, R0 - 6, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(st.col, 0.8); ctx.lineWidth = 1.4; ctx.setLineDash([4, 5]); ctx.lineDashOffset = -t * 8; ctx.beginPath(); ctx.arc(0, 0, R0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 26px ' + FONT; ctx.fillText(String(n), 0, -3); ctx.font = '600 9.5px ' + FONT; ctx.fillText(o.ratings ? 'check-in' : 'facets', 0, 16);
    };
    scene.hit = function (x, y) { var d = Math.hypot(x, y); if (d < R0 - 8 || d > LR + 4) return null; var a = Math.atan2(y, x) + Math.PI / 2, i = Math.round(((a % TAU) + TAU) % TAU / (TAU / n)) % n, da = Math.abs((((a - i * TAU / n) % TAU) + TAU + Math.PI) % TAU - Math.PI); return da <= Math.max(half, 0.2) ? { id: cs[i].id } : null; };
    scene.onSelect = function (id) { for (var i = 0; i < n; i++) if (cs[i].id === id) { var a = -Math.PI / 2 + i * TAU / n; st.spark(Math.cos(a) * (R0 + len[i]), Math.sin(a) * (R0 + len[i]), colOf(i), 12, 3); } };
    return scene;
  };

  /** where a scene actually draws: runs fn() with the context watched and returns the box, in the scene's own
      coordinates, round everything it stroked, filled or wrote — leaving out what is as wide or as tall as the canvas
      (skies, grounds, washes) and soft glows. null when nothing was caught. */
  function inkBox(st, ctx, fn) {
    if (!ctx.getTransform) return null;
    var W = ctx.canvas.width, H = ctx.canvas.height, box = null, path = null, keep = {}, names = ['beginPath', 'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'quadraticCurveTo', 'bezierCurveTo', 'arcTo', 'fill', 'stroke', 'fillRect', 'strokeRect', 'fillText'];
    function px(x, y) { var m = ctx.getTransform(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; }
    function grow(b, p) { if (!b) return [p[0], p[1], p[0], p[1]]; if (p[0] < b[0]) b[0] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] > b[3]) b[3] = p[1]; return b; }
    function pt(x, y) { path = grow(path, px(x, y)); }
    function around(x, y, rx, ry) { pt(x - rx, y - ry); pt(x + rx, y - ry); pt(x - rx, y + ry); pt(x + rx, y + ry); }
    function take(b) { if (!b || ctx.globalAlpha < 0.08) return; var x0 = Math.max(0, b[0]), y0 = Math.max(0, b[1]), x1 = Math.min(W, b[2]), y1 = Math.min(H, b[3]); if (x1 <= x0 && y1 <= y0) return; if (x1 - x0 > W * 0.72 || y1 - y0 > H * 0.72) return; box = grow(grow(box, [x0, y0]), [x1, y1]); }
    var on = { beginPath: function () { path = null; }, moveTo: pt, lineTo: pt, arc: function (x, y, r) { around(x, y, r, r); }, ellipse: function (x, y, rx, ry) { var r = Math.max(rx, ry); around(x, y, r, r); },
      rect: function (x, y, w, h) { pt(x, y); pt(x + w, y + h); }, quadraticCurveTo: function (cx, cy, x, y) { pt(cx, cy); pt(x, y); }, bezierCurveTo: function (a, b, c, d2, x, y) { pt(a, b); pt(c, d2); pt(x, y); }, arcTo: function (a, b, c, d2) { pt(a, b); pt(c, d2); },
      fill: function () { if (typeof ctx.fillStyle === 'string') take(path); }, stroke: function () { take(path); },
      fillRect: function (x, y, w, h) { if (typeof ctx.fillStyle !== 'string') return; var a = px(x, y), b = px(x + w, y + h); take([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]); },
      strokeRect: function (x, y, w, h) { var a = px(x, y), b = px(x + w, y + h); take([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]); },
      fillText: function (t, x, y) { var a = px(x, y); take([a[0] - 4, a[1] - 4, a[0] + 4, a[1] + 4]); } };
    names.forEach(function (n) { keep[n] = ctx[n]; ctx[n] = function () { try { on[n].apply(null, arguments); } catch (e) {} return keep[n].apply(ctx, arguments); }; });
    try { fn(); } finally { names.forEach(function (n) { delete ctx[n]; }); }
    if (!box) return null;
    var z = st.cam.z, w2 = function (p) { return [(p[0] / st.dpr - st.w / 2) / z - st.cam.x, (p[1] / st.dpr - st.h / 2) / z - st.cam.y]; }, a = w2([box[0], box[1]]), b = w2([box[2], box[3]]);
    return [a[0], a[1], b[0], b[1]];
  }
  /** a still picture of a scene, as a canvas of w × h CSS pixels: the scene settled, without beacons, names or controls.
      Used for thumbnails; the scene is mounted off screen for a moment and taken away again. */
  function snapshot(opt, w, h) {
    var host = doc.createElement('div'), o = {}, k; for (k in opt) o[k] = opt[k]; o.still = true; o.bare = true; o.sel = null; o.onSelect = null;
    host.style.cssText = 'position:fixed;left:-9999px;top:0;width:' + w + 'px;height:' + h + 'px;visibility:hidden;pointer-events:none';
    doc.body.appendChild(host);
    var out = doc.createElement('canvas'), api = null;
    try {
      api = mount(host, o); api.el.style.cssText += ';height:' + h + 'px;min-height:0;margin:0;border-radius:0';
      api.wake(); var src = api.frame(12), s2 = api._st, bb = o.zoom ? null : api.contentBox();
      if (bb) {   // look at what the scene drew, not at its whole stage: nothing at the edge is cut off, and nothing is tiny
        var sb = s2.bounds, x0 = Math.max(bb[0], sb[0]) - 14, y0 = Math.max(bb[1], sb[1]) - 12, x1 = Math.min(bb[2], sb[2]) + 14, y1 = Math.min(bb[3], sb[3]) + 12, z0 = s2.cam.z;
        var z = clamp(Math.min(w / (x1 - x0), h / (y1 - y0)), z0, z0 * 2.4);
        s2.cam.z = s2.cam.tz = z; s2.cam.x = s2.cam.tx = -(x0 + x1) / 2; s2.cam.y = s2.cam.ty = -(y0 + y1) / 2; s2.userCam = true; src = api.frame(1);
      }
      out.width = src.width; out.height = src.height; out.getContext('2d').drawImage(src, 0, 0);
    } finally { if (api) api.destroy(); if (host.parentNode) host.parentNode.removeChild(host); }
    return out;
  }
  return { mount: mount, snapshot: snapshot, measure: inkBox, types: Object.keys(SCENES), models: MODELS, model: function (id, make) { MODELS[id] = make; }, _t: { buildTree: buildTree, treeLayout: treeLayout, atomOf: atomOf, snapRot: snapRot, topStep: topStep, worldConcepts: worldConcepts } };
});
