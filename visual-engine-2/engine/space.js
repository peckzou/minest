/* Minest Universal Display System V2 — the part with no page in it. Three levels over the same Items:
     Item Carrier       how one Item looks (carrier + material), its bounds and what it needs to stand somewhere
     Display Structure  holo screen, modular shelf (static), orbit (dynamic): slots, capacity, composition
     Exhibition Space   a gallery: where each display stands, the lighting
   Items are visual-engine/engine/core.js's (the same eight fields). A config never holds content, only ids.
   Runs in a page (window.MinestDisplaySystem) and in node. */
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var api = factory(node ? require('../../visual-engine/engine/core.js') : root.MinestVisualEngine);
  if (node) module.exports = api; else root.MinestDisplaySystem = api;
})(this, function (VE) {
  'use strict';
  var VERSION = '2.0', PACK = 'minest.display-pack', TAU = Math.PI * 2;

  /* ---- level 1: what a carrier declares. w, h in px; maxWord / maxTitle: the longest it can carry and stay readable ---- */
  var CARRIERS = [
    { id: 'plaque', zh: '挂牌', name: 'Plaque', w: 184, h: 64, maxWord: 18, maxTitle: 44 },
    { id: 'sphere', zh: '水晶球', name: 'Crystal sphere', w: 112, h: 112, maxWord: 11, maxTitle: 24 },
    { id: 'card', zh: '卡片', name: 'Card', w: 116, h: 154, maxWord: 13, maxTitle: 40 },
    { id: 'capsule', zh: '胶囊', name: 'Capsule', w: 0, h: 46, maxWord: 18, maxTitle: 30 },
    { id: 'text', zh: '文本', name: 'Borderless text', w: 0, h: 44, maxWord: 20, maxTitle: 44 },
    { id: 'ribbon', zh: '丝带', name: 'Ribbon', w: 228, h: 56, maxWord: 20, maxTitle: 44 },
    { id: 'stele', zh: '石碑', name: 'Stele', w: 118, h: 170, maxWord: 12, maxTitle: 30 }
  ];
  /* ---- level 2: what a display declares ---- */
  var DISPLAYS = [
    { id: 'holo', zh: '全息屏', name: 'Holo screen', kind: 'static', capacity: 36 },
    { id: 'shelf', zh: '展架', name: 'Modular shelf', kind: 'static', capacity: 40 },
    { id: 'orbit', zh: '旋转轨道', name: 'Orbit', kind: 'dynamic', capacity: 30, perTier: 8 }
  ];
  var LIGHTS = [{ id: 'soft-museum', zh: '柔光' }, { id: 'spotlight', zh: '聚光' }, { id: 'daylight', zh: '日光' }];
  var MOTIONS = ['none', 'fade', 'flip'];
  var MIX_CARRIER = ['plaque', 'sphere', 'card'], MIX_MATERIAL = ['wood', 'metal', 'paper'];

  function by(listOf, id) { for (var i = 0; i < listOf.length; i++) if (listOf[i].id === id) return listOf[i]; return null; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function longestWord(t) { return t.split(/\s+/).reduce(function (m, w) { return Math.max(m, w.length); }, 0); }

  function fits(item, carrier) { var c = by(CARRIERS, carrier); return !!c && longestWord(item.title) <= c.maxWord && item.title.length <= c.maxTitle; }
  function bounds(item, carrier) {
    var c = by(CARRIERS, carrier);
    if (carrier === 'capsule') return { w: Math.round(clamp(44 + item.title.length * 9.5, 96, 236)), h: item.title.length > 22 ? 60 : c.h };
    if (carrier === 'text') return { w: Math.round(clamp(16 + Math.min(item.title.length, 22) * 11.5, 64, 264)), h: item.title.length > 22 ? 62 : c.h };
    return { w: c.w, h: c.h };
  }
  /* the size a title is set at, in px: the largest at which its longest word stays whole and its lines fit the carrier */
  var TYPE = { plaque: { inner: 132, high: 50, max: 20 }, sphere: { inner: 80, high: 66, max: 17 }, card: { inner: 94, high: 96, max: 18 }, capsule: { inner: 200, high: 50, max: 15 },
    text: { inner: 250, high: 54, max: 19 }, ribbon: { inner: 160, high: 46, max: 18 }, stele: { inner: 92, high: 96, max: 17 } };
  function titleSize(item, carrier) {
    var t = TYPE[carrier], len = item.title.length, fs = Math.min(t.max, t.inner / (longestWord(item.title) * .64));
    while (fs > 11 && Math.ceil(len * .72 * fs / t.inner) * fs * 1.14 > t.high) fs -= .5;   /* .72: lines break at words, so they are not full */
    return Math.max(11, Math.floor(fs * 2) / 2);
  }
  /* what stands between a carrier and a display that cannot hold it as it is */
  function mount(carrier, displayType) { return carrier === 'sphere' ? (displayType === 'shelf' ? 'base' : displayType === 'holo' ? 'ring' : '') : carrier === 'stele' ? 'plinth' : ''; }   /* a stele always stands on its plinth */

  /* the look of one Item: its own override, else the mix, else the default; a carrier that cannot carry the
     title readably gives way to the plaque, and that is reported (fallback) */
  function lookOf(cfg, item, index) {
    var o = cfg.looks[item.id] || {}, mix = cfg.mix === 'cycle';
    var carrier = o.carrier || (mix ? MIX_CARRIER[index % 3] : cfg.look.carrier);
    var material = o.material || (mix ? MIX_MATERIAL[(index + Math.floor(index / 3)) % 3] : cfg.look.material);
    var m = VE.find('material', material) || VE.find('material', 'wood'), fallback = !fits(item, carrier);
    if (fallback) carrier = 'plaque';
    return { carrier: carrier, material: m.id, style: m.style, layout: 'grid', fallback: fallback };
  }

  /* ---- composition: Items into a display's slots. Every slot is a rectangle; none overlap; nothing is resized ---- */
  function compose(display, entries) {   /* entries: [{ item, look }] in the display's order */
    var type = display.type, n = entries.length, slots = [], extras = [], maxW = 0, maxH = 0;
    var box = entries.map(function (e) {
      var b = bounds(e.item, e.look.carrier), mt = mount(e.look.carrier, type);
      maxW = Math.max(maxW, b.w); maxH = Math.max(maxH, b.h);
      return { id: e.item.id, w: b.w, h: b.h, mount: mt };
    });
    if (!n) return { type: type, w: 300, h: 150, slots: [], extras: [] };
    if (type !== 'orbit') {
      /* rows, filled left to right. On the shelf an Item stands on its board; on the screen it floats mid-row. */
      var shelf = type === 'shelf', inner = shelf ? 740 : 700, side = shelf ? 26 : 30, gap = shelf ? 18 : 22, x = 0, y = shelf ? 26 : 30, row = [], BASE = 12, widest = 0;
      var flush = function () {
        var rh = row.reduce(function (m, b) { return Math.max(m, b.h + (b.mount === 'base' || b.mount === 'plinth' ? BASE : 0)); }, 0);
        var used = row.reduce(function (s, b) { return s + b.w; }, 0) + gap * (row.length - 1), cx = side + (inner - used) / 2;
        widest = Math.max(widest, used);
        row.forEach(function (b) { slots.push({ id: b.id, x: cx, y: shelf ? y + rh - b.h - (b.mount === 'base' || b.mount === 'plinth' ? BASE : 0) : y + (rh - b.h) / 2, w: b.w, h: b.h, mount: b.mount }); cx += b.w + gap; });
        if (shelf) extras.push({ kind: 'board', x: 0, y: y + rh, w: inner + side * 2, h: 14 });
        y += rh + (shelf ? 14 + 26 : gap); row = []; x = 0;
      };
      box.forEach(function (b) { if (row.length && x + b.w > inner) flush(); row.push(b); x += b.w + gap; });
      flush();
      if (!shelf && widest < inner) { var cut = (inner - widest) / 2; slots.forEach(function (sl) { sl.x -= cut; }); inner = widest; }   /* a screen no wider than its widest row */
      return { type: type, w: inner + side * 2, h: shelf ? y - 12 : y - gap + 30, slots: slots, extras: extras };
    }
    /* orbit: tiers of at most perTier; a tier's radius is what its Items need side by side on the ring */
    var per = by(DISPLAYS, 'orbit').perTier, tiers = Math.ceil(n / per), each = Math.ceil(n / tiers), radii = [], R = 0, GAP = 26;
    for (var t = 0; t < tiers; t++) {
      var part = box.slice(t * each, (t + 1) * each), widest = part.reduce(function (m, b) { return Math.max(m, b.w); }, 0);
      radii.push(Math.max(200, Math.ceil(part.length * (widest + GAP) / TAU))); R = Math.max(R, radii[t]);   /* evenly spaced: every arc holds the widest */
    }
    var tierH = maxH + 84, W = R * 2 + maxW + 48, top = 26 + R * TILT;
    box.forEach(function (b, i) {
      var t = Math.floor(i / each), k = i % each, count = Math.min(each, n - t * each), ang = k / count * TAU, p = pose(ang, radii[t]);
      slots.push({ id: b.id, w: b.w, h: b.h, mount: '', tier: t, dir: t % 2 ? -1 : 1, angle: ang, r: radii[t], cx: W / 2, cy: top + t * tierH + maxH / 2,
        x: W / 2 + p.x - b.w / 2, y: top + t * tierH + maxH / 2 + p.y - b.h / 2 });
    });
    for (t = 0; t < tiers; t++) extras.push({ kind: 'track', x: W / 2 - radii[t], y: top + t * tierH + maxH / 2 - radii[t] * TILT, w: radii[t] * 2, h: radii[t] * TILT * 2 });
    return { type: type, w: W, h: top + tiers * tierH + R * TILT, slots: slots, extras: extras, tiers: tiers };
  }

  /* ---- unified motion: the ring turns (parent), each Item keeps facing the viewer (child compensation) ---- */
  var TILT = .13;
  /* where an Item at angle a (0 = front) on a ring of radius r is drawn: offset from the ring's centre, size, depth */
  function pose(a, r) {
    var c = Math.cos(a), near = (c + 1) / 2;
    return { x: Math.sin(a) * r, y: c * r * TILT, scale: .6 + .4 * near, depth: c, opacity: .28 + .72 * near };
  }
  function wrap(a) { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; }
  /* one step of a ring. s: { a, v }. With a target angle the ring slows, turns the short way to it and holds
     (select → pause → focus); without one it picks its speed up again (resume). calm: no free turning at all. */
  function orbitStep(s, dt, o) {
    dt = Math.min(dt, .1);
    if (o.target != null) {
      var d = wrap(o.target - s.a);
      s.v = 0; s.a = o.calm || Math.abs(d) < .002 ? o.target : s.a + d * Math.min(1, dt * 7);
    } else if (o.calm) s.v = 0;
    else { s.v += (o.speed * 2 - s.v) * Math.min(1, dt * 2.5); s.a = wrap(s.a + s.v * dt); }
    return s;
  }
  /* the ring angle that brings a slot to the front */
  function frontAngle(slot) { return wrap(-slot.angle * slot.dir); }

  /* ---- level 3: the hall. A display stands where it was put; one with no place takes the next free one in the
     row; two never overlap (the later one moves right) ---- */
  var HEAD = 46, AISLE = 90, MARGIN = 60;
  function hall(cfg, sizes) {
    var placed = [], pos = {}, cursor = MARGIN, W = 0, H = 0;
    cfg.displays.forEach(function (d) {
      var s = sizes[d.id], r = { x: d.x == null ? cursor : Math.max(MARGIN / 2, d.x), y: d.y == null ? MARGIN : Math.max(MARGIN / 2, d.y), w: s.w, h: s.h + HEAD };
      for (var moved = true; moved;) {
        moved = false;
        for (var i = 0; i < placed.length; i++) {
          var q = placed[i];
          if (r.x < q.x + q.w + 30 && q.x < r.x + r.w + 30 && r.y < q.y + q.h + 30 && q.y < r.y + r.h + 30) { r.x = q.x + q.w + 30; moved = true; }
        }
      }
      placed.push(r); pos[d.id] = r; cursor = Math.max(cursor, r.x + r.w + AISLE);
      W = Math.max(W, r.x + r.w); H = Math.max(H, r.y + r.h);
    });
    return { pos: pos, w: W + MARGIN, h: H + MARGIN };
  }

  /* ---- the config ---- */
  var nextId = 0;
  function newId(cfg) { var taken = {}; (cfg.displays || []).forEach(function (d) { taken[d.id] = 1; }); do { nextId++; } while (taken['d' + nextId]); return 'd' + nextId; }
  /* one display per group, cut where a display is full; the types take turns */
  function autoArrange(items, tpl) {
    tpl = tpl || {};
    var types = (tpl.types && tpl.types.length ? tpl.types : ['holo', 'shelf', 'orbit']).filter(function (t) { return by(DISPLAYS, t); });
    if (!types.length) types = ['holo'];
    var order = [], groups = {}, displays = [], cfg = { displays: displays };
    items.forEach(function (it) { var g = it.groupId || ''; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(it.id); });
    order.forEach(function (g) {
      var type = types[displays.length % types.length], cap = by(DISPLAYS, type).capacity, ids = groups[g], parts = Math.ceil(ids.length / cap), size = Math.ceil(ids.length / parts);
      for (var p = 0; p < parts; p++) displays.push({ id: newId(cfg), type: type, name: (g || '未分组') + (parts > 1 ? ' ' + (p + 1) : ''), itemIds: ids.slice(p * size, (p + 1) * size), speed: .12, x: null, y: null });
    });
    return normalizeConfig({ look: tpl.look, mix: tpl.mix, motion: tpl.motion, reduceMotionFallback: tpl.reduceMotionFallback, space: { lighting: tpl.lighting }, displays: displays }, items).config;
  }
  /* any config in, one that can be drawn out: every Item of the list in exactly one display, no display over its
     capacity, nothing unknown. The Items themselves are not touched. */
  function normalizeConfig(raw, items) {
    raw = isObj(raw) ? raw : {};
    var notes = [], known = {}, placed = {}, out = { version: VERSION };
    items.forEach(function (it) { known[it.id] = it; });
    var look = isObj(raw.look) ? raw.look : {};
    out.look = { carrier: by(CARRIERS, look.carrier) ? look.carrier : 'plaque', material: (VE.find('material', look.material) || VE.find('material', 'wood')).id };
    out.mix = raw.mix === 'cycle' ? 'cycle' : 'none';
    out.looks = {};
    Object.keys(isObj(raw.looks) ? raw.looks : {}).forEach(function (id) {
      var o = raw.looks[id], l = {};
      if (!known[id] || !isObj(o)) return;
      if (by(CARRIERS, o.carrier)) l.carrier = o.carrier;
      if (VE.find('material', o.material)) l.material = VE.find('material', o.material).id;
      if (l.carrier || l.material) out.looks[id] = l;
    });
    out.motion = MOTIONS.indexOf(raw.motion) >= 0 ? raw.motion : 'none';
    out.reduceMotionFallback = raw.reduceMotionFallback === 'fade' ? 'fade' : 'none';
    var sp = isObj(raw.space) ? raw.space : {};
    out.space = { type: 'gallery', lighting: by(LIGHTS, sp.lighting) ? sp.lighting : 'soft-museum', zoom: [.5, .75, 1].indexOf(sp.zoom) >= 0 ? sp.zoom : 1 };
    out.displays = [];
    (Array.isArray(raw.displays) ? raw.displays : []).forEach(function (d) {
      if (!isObj(d)) return;
      var type = by(DISPLAYS, d.type) ? d.type : 'holo', id = typeof d.id === 'string' && d.id && !out.displays.some(function (x) { return x.id === d.id; }) ? d.id : newId(out);
      if (d.type != null && type !== d.type) notes.push('display type "' + d.type + '" is not known: a holo screen is used');
      var ids = (Array.isArray(d.itemIds) ? d.itemIds : []).filter(function (x) { if (!known[x] || placed[x]) return false; placed[x] = 1; return true; });
      out.displays.push({ id: id, type: type, name: typeof d.name === 'string' && d.name.trim() ? d.name.trim().slice(0, 40) : by(DISPLAYS, type).zh, itemIds: ids,
        speed: typeof d.speed === 'number' && isFinite(d.speed) ? clamp(d.speed, 0, .6) : .12, x: typeof d.x === 'number' && isFinite(d.x) ? Math.round(d.x) : null, y: typeof d.y === 'number' && isFinite(d.y) ? Math.round(d.y) : null });
    });
    /* over capacity: the rest go to a new display of the same kind beside it */
    for (var i = 0; i < out.displays.length; i++) {
      var d = out.displays[i], cap = by(DISPLAYS, d.type).capacity;
      if (d.itemIds.length > cap) { out.displays.splice(i + 1, 0, { id: newId(out), type: d.type, name: d.name, itemIds: d.itemIds.splice(cap), speed: d.speed, x: null, y: null }); notes.push('"' + d.name + '" was full: the rest stand in a new display beside it'); }
    }
    /* Items no display holds: into the last display with room, else a new holo screen */
    var loose = items.filter(function (it) { return !placed[it.id]; }).map(function (it) { return it.id; });
    while (loose.length) {
      var last = out.displays[out.displays.length - 1], room = last ? by(DISPLAYS, last.type).capacity - last.itemIds.length : 0;
      if (room <= 0) { out.displays.push({ id: newId(out), type: 'holo', name: by(DISPLAYS, 'holo').zh, itemIds: [], speed: .12, x: null, y: null }); continue; }
      last.itemIds = last.itemIds.concat(loose.splice(0, room));
    }
    return { config: out, notes: notes };
  }

  function where(cfg, itemId) { for (var i = 0; i < cfg.displays.length; i++) { var k = cfg.displays[i].itemIds.indexOf(itemId); if (k >= 0) return { display: cfg.displays[i], index: k }; } return null; }
  /* an Item to another slot or another display; refused when that display is full */
  function moveItem(cfg, itemId, displayId, index) {
    var out = clone(cfg), from = where(out, itemId), to = by(out.displays, displayId);
    if (!from || !to) return { config: cfg, error: 'unknown' };
    if (from.display !== to && to.itemIds.length >= by(DISPLAYS, to.type).capacity) return { config: cfg, error: 'full' };
    from.display.itemIds.splice(from.index, 1);
    to.itemIds.splice(index == null ? to.itemIds.length : clamp(index, 0, to.itemIds.length), 0, itemId);
    return { config: out };
  }
  /* a display leaves the hall; its Items move to the others (the nearest first). Refused when they have no room. */
  function removeDisplay(cfg, displayId) {
    var out = clone(cfg), i = out.displays.map(function (d) { return d.id; }).indexOf(displayId);
    if (i < 0) return { config: cfg, error: 'unknown' };
    var gone = out.displays.splice(i, 1)[0], ids = gone.itemIds;
    var near = out.displays.map(function (d, k) { return { d: d, far: Math.abs(k - (i - .5)) }; }).sort(function (a, b) { return a.far - b.far; });
    near.forEach(function (n) { var room = by(DISPLAYS, n.d.type).capacity - n.d.itemIds.length; if (room > 0) n.d.itemIds = n.d.itemIds.concat(ids.splice(0, room)); });
    return ids.length ? { config: cfg, error: 'no-room' } : { config: out };
  }

  /* ---- templates: a config without the list it was made on ---- */
  function toTemplate(cfg, name) {
    return { name: name || '', version: VERSION, look: clone(cfg.look), mix: cfg.mix, motion: cfg.motion, reduceMotionFallback: cfg.reduceMotionFallback, lighting: cfg.space.lighting, types: cfg.displays.map(function (d) { return d.type; }) };
  }
  var TEMPLATES = [
    { name: '混搭展厅', look: { carrier: 'plaque', material: 'wood' }, mix: 'cycle', motion: 'flip', lighting: 'soft-museum', types: ['holo', 'shelf', 'orbit'] },
    { name: '木牌展架', look: { carrier: 'plaque', material: 'wood' }, mix: 'none', motion: 'none', lighting: 'daylight', types: ['shelf'] },
    { name: '金属球轨道', look: { carrier: 'sphere', material: 'metal' }, mix: 'none', motion: 'none', lighting: 'spotlight', types: ['orbit'] },
    { name: '全息卡片墙', look: { carrier: 'card', material: 'paper' }, mix: 'none', motion: 'flip', lighting: 'spotlight', types: ['holo'] }
  ];

  /* ---- in and out ---- */
  function exportPack(items, cfg) { var n = VE.normalize(items).items; return { format: PACK, version: VERSION, items: n, config: normalizeConfig(cfg, n).config }; }
  /* the V2 blueprint's own sample (specs/example-config.json): looks sit inside its items; here they are taken out */
  var CONCEPT = { carrier: { 'wood-plaque': 'plaque', 'crystal-sphere': 'sphere', card: 'card', capsule: 'capsule' }, material: { oak: 'wood', 'clear-glass': 'liquid-glass', paper: 'paper', metal: 'metal' },
    display: { 'orbital-carousel': 'orbit', 'holo-screen': 'holo', 'modular-shelf': 'shelf' } };
  function fromConcept(data) {
    var looks = {}, items = data.items.map(function (it) {
      var c = isObj(it.carrier) ? it.carrier : {};
      looks[it.id] = { carrier: CONCEPT.carrier[c.type], material: VE.find('material', CONCEPT.material[c.material]) ? CONCEPT.material[c.material] : c.type === 'crystal-sphere' ? 'metal' : undefined };
      return { id: it.id, title: it.text || it.title, groupId: data.listId || null };
    });
    var env = isObj(data.exhibition) && isObj(data.exhibition.environment) ? data.exhibition.environment : {};
    return { items: items, config: { looks: looks, space: { lighting: env.lighting }, displays: (data.displays || []).map(function (d) {
      return { id: d.id, type: CONCEPT.display[d.type] || d.type, itemIds: d.itemIds, speed: isObj(d.motion) ? d.motion.speed : undefined };
    }) } };
  }
  /* a V2 pack, the blueprint's sample, or anything the 0.1 engine reads (pack, Items, Minest boards) */
  function importAny(data) {
    var raw = null, source;
    if (isObj(data) && data.format === PACK && Array.isArray(data.items)) { source = 'pack2'; raw = { items: data.items, config: data.config }; }
    else if (isObj(data) && /^2\.0/.test(String(data.version)) && Array.isArray(data.items) && Array.isArray(data.displays)) { source = 'concept'; raw = fromConcept(data); }
    if (!raw) {
      var got = VE.importAny(data);
      return { source: got.source, items: got.items, issues: got.issues, config: got.preset ? autoArrange(got.items, { look: { carrier: got.preset.carrier, material: got.preset.material }, motion: got.preset.motion }) : null };
    }
    var n = VE.normalize(raw.items);
    if (!n.items.length) throw new Error('文件里没有一条可用的条目（每条都需要 id 和 title）');
    var c = normalizeConfig(raw.config, n.items);
    return { source: source, items: n.items, issues: n.issues, config: c.config, notes: c.notes };
  }

  return { VERSION: VERSION, PACK: PACK, carriers: CARRIERS, displays: DISPLAYS, lights: LIGHTS, motions: MOTIONS, templates: TEMPLATES, HEAD: HEAD,
    find: by, fits: fits, bounds: bounds, titleSize: titleSize, mount: mount, lookOf: lookOf, compose: compose, pose: pose, orbitStep: orbitStep, frontAngle: frontAngle, wrap: wrap,
    hall: hall, autoArrange: autoArrange, normalizeConfig: normalizeConfig, where: where, moveItem: moveItem, removeDisplay: removeDisplay,
    toTemplate: toTemplate, exportPack: exportPack, importAny: importAny };
});
