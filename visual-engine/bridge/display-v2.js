/* Minest Visual Engine ↔ Display System V2 (display-v2/, the 3D studio) — the words of one in the words of the other.
   No page in it, runs in node. Nothing of display-v2 is loaded or changed here: this file only knows the shapes that
   display-v2/core/schema.js reads and writes (a list, a scene state, the V2 JSON, the offline bundle).
     fromStudio(list, state)            → { name, items, config, preset }   Items of the 0.1 engine, a V2 config
                                           (visual-engine-2/engine/space.js), a 0.1 ViewPreset
     toStudio(items, config, o)         → a V2 JSON that display-v2's importV2Config takes
     presetToStudio(items, preset, o)   → the same, from a 0.1 ViewPreset (every Item the one look)
     read(data)                         → { list, state } when data is display-v2's V2 JSON or offline bundle, else null
   Each of the studio's 7 carriers has its own here (the 0.1 engine has no sphere: a capsule stands in). Of its 26
   materials each takes the nearest of the 3 base ones and Minest's card styles. o.origin (the studio's own appearances) lets an Item that was not changed
   here go back exactly as it came. */
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var api = factory(node ? require('../engine/core.js') : root.MinestVisualEngine);
  if (node) module.exports = api; else root.MinestVisualEngineBridge = api;
})(this, function (VE) {
  'use strict';
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function str(x) { return typeof x === 'string' ? x.trim() : ''; }

  /* ---- carriers ---- */
  var CARRIER_IN = { 'wood-plaque': 'plaque', plaque: 'plaque', 'crystal-sphere': 'sphere', sphere: 'sphere', 'material-card': 'card', card: 'card',
    capsule: 'capsule', 'capsule-pill': 'capsule', frameless: 'text', 'frameless-text': 'text', ribbon: 'ribbon', stele: 'stele' };
  var CARRIER_OUT = { plaque: 'wood-plaque', sphere: 'crystal-sphere', card: 'material-card', capsule: 'capsule', text: 'frameless', ribbon: 'ribbon', stele: 'stele' };
  /* the 0.1 engine has every carrier but the sphere */
  var CARRIER_IN_01 = { plaque: 'plaque', sphere: 'capsule', card: 'card', capsule: 'capsule', text: 'text', ribbon: 'ribbon', stele: 'stele' };

  /* ---- materials: the studio's id → [a Minest card style when it is loaded, the base material otherwise] ---- */
  var MATERIAL_IN = {
    'paper-ivory': ['paper', 'paper'], 'paper-kraft': ['paper', 'paper'], 'saddle-leather': ['leather-foil', 'paper'],
    oak: ['wood', 'wood'], walnut: ['wood', 'wood'], cherry: ['wood', 'wood'], ebony: ['noir-gold', 'wood'], 'bamboo-slip': ['wood', 'wood'], 'crimson-lacquer': ['lacquer', 'wood'],
    'brushed-brass': ['metal', 'metal'], 'titanium-silver': ['metal', 'metal'], 'obsidian-foil': ['noir-gold', 'metal'], 'hammered-copper': ['metal', 'metal'], 'liquid-mercury': ['chrome', 'metal'],
    'clear-glass': ['liquid-glass', 'metal'], 'smoked-quartz': ['liquid-glass', 'metal'], 'rose-quartz': ['mother-of-pearl', 'paper'], 'emerald-ice': ['kintsugi-jade', 'paper'],
    'amber-fossil': ['stained-glass', 'wood'], 'mother-of-pearl': ['mother-of-pearl', 'paper'],
    'hetian-jade': ['kintsugi-jade', 'paper'], porcelain: ['porcelain', 'paper'], 'granite-stele': ['terrazzo', 'metal'], 'wax-seal': ['velvet-theatre', 'wood'], 'terracotta-clay': ['terrazzo', 'wood'],
    'frosted-acrylic': ['acrylic', 'metal'],
    /* the names the studio also answers to (display-v2/core/item-generator.js) */
    paper: ['paper', 'paper'], kraft: ['paper', 'paper'], leather: ['leather-foil', 'paper'], 'wood-engraved': ['wood', 'wood'], wood: ['wood', 'wood'], metal: ['metal', 'metal'],
    titanium: ['metal', 'metal'], glass: ['liquid-glass', 'metal'], jade: ['kintsugi-jade', 'paper'], stone: ['terrazzo', 'metal'], projection: ['acrylic', 'metal'], lacquer: ['lacquer', 'wood']
  };
  /* a flat material → the studio's id, and the way its letters are made there */
  var MATERIAL_OUT = {
    paper: ['paper-ivory', 'printed'], wood: ['walnut', 'engraved'], metal: ['titanium-silver', 'engraved'],
    'hard-paper': ['paper-ivory', 'printed'], walnut: ['walnut', 'engraved'], titanium: ['titanium-silver', 'engraved'],
    lacquer: ['crimson-lacquer', 'gold-inlay'], 'leather-foil': ['saddle-leather', 'gold-inlay'], 'noir-gold': ['obsidian-foil', 'gold-inlay'], chrome: ['liquid-mercury', 'embossed'],
    'liquid-glass': ['clear-glass', 'internal-etch'], 'mother-of-pearl': ['mother-of-pearl', 'embossed'], 'kintsugi-jade': ['hetian-jade', 'gold-inlay'], porcelain: ['porcelain', 'printed'],
    terrazzo: ['granite-stele', 'engraved'], 'velvet-theatre': ['wax-seal', 'embossed'], 'stained-glass': ['amber-fossil', 'internal-etch'],
    acrylic: ['frosted-acrylic', 'neon-ink'], 'holo-blue': ['frosted-acrylic', 'neon-ink'], 'cyber-neon': ['frosted-acrylic', 'neon-ink'], holographic: ['frosted-acrylic', 'neon-ink'],
    'ink-wash': ['paper-ivory', 'printed'], watercolor: ['paper-ivory', 'printed'], riso: ['paper-kraft', 'printed'], 'paper-cut': ['paper-kraft', 'printed'], blueprint: ['frosted-acrylic', 'neon-ink']
  };
  var CAT_OUT = { light: ['clear-glass', 'internal-etch'], material: ['oak', 'engraved'], east: ['porcelain', 'printed'], art: ['paper-ivory', 'printed'] };

  function materialIn(id) {
    var m = MATERIAL_IN[id] || MATERIAL_IN.paper, hit = VE.find('material', m[0]) || VE.find('material', m[1]);
    return hit.id;
  }
  function materialOut(id) {
    var m = VE.find('material', id), key = m ? m.id : id;
    return MATERIAL_OUT[key] || (m && m.style && MATERIAL_OUT[m.style]) || (m && CAT_OUT[m.cat]) || MATERIAL_OUT.paper;
  }

  /* ---- displays and light ---- */
  var DISPLAY_IN = { 'holo-wall': 'holo', 'holo-screen': 'holo', 'modular-shelf': 'shelf', 'orbital-carousel': 'orbit', 'conveyor-belt': 'orbit' };
  var DISPLAY_OUT = { holo: 'holo-wall', shelf: 'modular-shelf', orbit: 'orbital-carousel' };
  /* how many Items a flat display holds (visual-engine-2/engine/space.js; a test keeps the two the same). The studio
     puts any number in one display: a larger one is shown here as parts — id, id~2, id~3 — and goes back as one. */
  var CAPACITY = { holo: 36, shelf: 40, orbit: 30 }, PART = '~';
  var LIGHT_IN = { 'soft-museum': 'soft-museum', 'warm-oak-study': 'soft-museum', 'host-default': 'soft-museum', 'cyber-holo': 'spotlight', 'daylight-atrium': 'daylight' };
  var LIGHT_OUT = { 'soft-museum': 'soft-museum', spotlight: 'cyber-holo', daylight: 'daylight-atrium' };
  var MOTION_IN = { flip: 'flip', fade: 'fade' };   /* the studio's other local motions (float, spin, tilt, conveyor) have no flat counterpart */

  /* ---- studio → flat ---- */
  function itemIn(it) {
    var group = str(it.category) || str(it.groupId) || str(it.listTitle);
    return { id: String(it.id), title: str(it.title) || str(it.text), subtitle: str(it.subtitle), tags: Array.isArray(it.tags) ? it.tags : group ? [group] : [],
      groupId: group || null, status: it.complete ? 'done' : str(it.status), relations: Array.isArray(it.relations) ? it.relations : [], assets: [] };
  }
  function lookIn(a) { a = isObj(a) ? a : {}; return { carrier: CARRIER_IN[a.type] || 'plaque', material: materialIn(a.material) }; }
  function most(list) { var n = {}, best = null; list.forEach(function (k) { n[k] = (n[k] || 0) + 1; if (best == null || n[k] > n[best]) best = k; }); return best; }

  function fromStudio(list, state) {
    list = isObj(list) ? list : {}; state = isObj(state) ? state : {};
    var norm = VE.normalize((Array.isArray(list.items) ? list.items : []).map(itemIn)), items = norm.items, apps = isObj(state.appearances) ? state.appearances : {};
    var looks = {}, each = items.map(function (it) { return (looks[it.id] = lookIn(apps[it.id])); });
    /* the look most Items share is the default; only the others are kept as their own */
    var carrier = most(each.map(function (l) { return l.carrier; })) || 'plaque', material = most(each.map(function (l) { return l.material; })) || 'wood', own = {};
    items.forEach(function (it) {
      var l = looks[it.id], o = {};
      if (l.carrier !== carrier) o.carrier = l.carrier;
      if (l.material !== material) o.material = l.material;
      if (o.carrier || o.material) own[it.id] = o;
    });
    var motions = items.map(function (it) { return MOTION_IN[(apps[it.id] || {}).localMotion] || 'none'; });
    var env = isObj(state.exhibition) && isObj(state.exhibition.environment) ? state.exhibition.environment : {};
    var known = {}; items.forEach(function (it) { known[it.id] = 1; });
    var displays = [];
    (Array.isArray(state.displays) ? state.displays : []).forEach(function (d, n) {
      var type = DISPLAY_IN[d.type] || 'holo', ids = (Array.isArray(d.itemIds) ? d.itemIds : []).filter(function (id) { return known[id]; });
      var parts = Math.max(1, Math.ceil(ids.length / CAPACITY[type])), size = Math.ceil(ids.length / parts), id = str(d.id) || 'display-' + (n + 1), name = str(d.title);
      for (var k = 0; k < parts; k++) displays.push({ id: k ? id + PART + (k + 1) : id, type: type, name: name ? name + (parts > 1 ? ' ' + (k + 1) : '') : undefined, itemIds: ids.slice(k * size, (k + 1) * size),
        speed: isObj(d.motion) && typeof d.motion.speed === 'number' ? d.motion.speed : undefined });
    });
    var config = { look: { carrier: carrier, material: material }, mix: 'none', looks: own, motion: most(motions) || 'none', space: { lighting: LIGHT_IN[env.lighting] || 'soft-museum' }, displays: displays };
    var preset = { id: 'from-display-v2', carrier: CARRIER_IN_01[carrier] || 'card', material: material, layout: 'grid', motion: config.motion };
    if (preset.carrier === 'text' && VE.find('material', material).tier === 'library') preset.material = MATERIAL_IN[most(items.map(function (it) { return (apps[it.id] || {}).material; }))] ? MATERIAL_IN[most(items.map(function (it) { return (apps[it.id] || {}).material; }))][1] : 'paper';   /* letters only: the base material */
    return { name: str(list.title) || str(list.shortTitle) || '3D 工作台的内容', listId: str(list.id) || str(state.listId), items: items, issues: norm.issues, config: config, preset: preset, origin: apps };
  }

  /* ---- flat → studio ---- */
  function appearanceOut(look, was) {
    /* an Item whose look here is still what the studio's own appearance maps to goes back as that appearance */
    if (isObj(was)) { var back = lookIn(was); if (back.carrier === look.carrier && back.material === look.material) return JSON.parse(JSON.stringify(was)); }
    var m = materialOut(look.material);
    return { type: CARRIER_OUT[look.carrier] || 'wood-plaque', material: m[0], textEffect: m[1], localMotion: 'none', scale: 1 };
  }
  function itemsOut(items) { return items.map(function (it) { return { id: it.id, text: it.title, subtitle: it.subtitle || '', category: it.groupId || (it.tags && it.tags[0]) || 'General', complete: it.status === 'done' }; }); }
  function mixLook(i) { return { carrier: ['plaque', 'sphere', 'card'][i % 3], material: ['wood', 'metal', 'paper'][(i + Math.floor(i / 3)) % 3] }; }   /* as engine/space.js's lookOf */

  function toStudio(items, config, o) {
    o = o || {}; config = isObj(config) ? config : {};
    var origin = isObj(o.origin) ? o.origin : {}, looks = isObj(config.looks) ? config.looks : {}, base = isObj(config.look) ? config.look : {}, appearances = {};
    var rows = itemsOut(items);
    items.forEach(function (it, i) {
      var own = looks[it.id] || {}, mix = config.mix === 'cycle' ? mixLook(i) : base;
      appearances[it.id] = appearanceOut({ carrier: own.carrier || mix.carrier || 'plaque', material: own.material || mix.material || 'wood' }, origin[it.id]);
      rows[i].carrier = appearances[it.id];
    });
    var was = {}; (Array.isArray(o.displays) ? o.displays : []).forEach(function (d) { if (d && d.id) was[d.id] = d; });
    /* the parts of one studio display are one display again, their Items in the order of the parts */
    var whole = [], byBase = {};
    (Array.isArray(config.displays) ? config.displays : []).forEach(function (d) {
      var id = String(d.id), cut = id.lastIndexOf(PART), base = cut > 0 && /^\d+$/.test(id.slice(cut + 1)) && was[id.slice(0, cut)] ? id.slice(0, cut) : id;
      if (byBase[base]) byBase[base].itemIds = byBase[base].itemIds.concat(d.itemIds || []);
      else whole.push(byBase[base] = { id: base, type: d.type, name: d.name, speed: d.speed, itemIds: (d.itemIds || []).slice() });
    });
    var displays = whole.filter(function (d) { return d.itemIds.length; }).map(function (d) {
      /* a display the studio already had keeps its place, theme and motion there; only what was changed here is written */
      var old = was[d.id], type = DISPLAY_OUT[d.type] || 'holo-wall', out = old && DISPLAY_IN[old.type] === d.type ? JSON.parse(JSON.stringify(old)) : { id: d.id, type: type, title: d.name };
      out.itemIds = d.itemIds.slice();
      if (d.type === 'orbit' && typeof d.speed === 'number') out.motion = Object.assign({}, out.motion, { speed: d.speed });
      return out;
    });
    var ex = isObj(o.exhibition) ? JSON.parse(JSON.stringify(o.exhibition)) : { id: 'gallery-01', type: 'gallery' }, env = isObj(ex.environment) ? ex.environment : {};
    var light = config.space && config.space.lighting;
    if (LIGHT_IN[env.lighting] !== light) env.lighting = LIGHT_OUT[light] || 'soft-museum';     /* the studio's own light is kept when it reads the same here */
    ex.environment = env; ex.displayIds = displays.map(function (d) { return d.id; });
    return { version: '2.0', listId: str(o.listId) || 'visual-engine-list', appearances: appearances, items: rows, displays: displays, exhibition: ex };
  }
  function presetToStudio(items, preset, o) {
    var p = VE.resolvePreset(preset).preset, carrier = p.carrier === 'text' ? 'text' : p.carrier;
    var out = toStudio(items, { look: { carrier: carrier, material: p.material }, looks: {}, displays: [], space: {} }, Object.assign({}, o, { origin: null }));
    if (o && Array.isArray(o.displays) && o.displays.length) out.displays = JSON.parse(JSON.stringify(o.displays)); else delete out.displays;
    if (o && isObj(o.exhibition)) out.exhibition = JSON.parse(JSON.stringify(o.exhibition)); else delete out.exhibition;
    return out;
  }

  /* ---- display-v2's files ---- */
  function read(data) {
    if (!isObj(data)) return null;
    var scene = null, rows = null, title = '';
    if (isObj(data.manifest) && data.manifest.packageFormat === 'minest-visual-bundle' && isObj(data.v2Scene)) { scene = data.v2Scene; rows = data.items; title = str(data.manifest.title) || str(data.manifest.listTitle); }
    else if (/^2\.0/.test(String(data.version)) && Array.isArray(data.items) && (Array.isArray(data.displays) || isObj(data.appearances))) { scene = data; rows = data.items; }
    if (!scene || !Array.isArray(rows) || !rows.length) return null;
    var apps = isObj(scene.appearances) ? JSON.parse(JSON.stringify(scene.appearances)) : {};
    rows.forEach(function (r) { if (isObj(r) && r.id && isObj(r.carrier) && !apps[r.id]) apps[r.id] = r.carrier; });
    return { list: { id: str(scene.listId) || 'imported-list', title: title || str(scene.listId) || '导入的展陈', items: rows.filter(isObj) }, state: { listId: scene.listId, appearances: apps, displays: scene.displays, exhibition: scene.exhibition } };
  }

  return { fromStudio: fromStudio, toStudio: toStudio, presetToStudio: presetToStudio, read: read, lookIn: lookIn, materialIn: materialIn, materialOut: materialOut,
    CARRIER_IN: CARRIER_IN, CARRIER_OUT: CARRIER_OUT, MATERIAL_IN: MATERIAL_IN, MATERIAL_OUT: MATERIAL_OUT, DISPLAY_IN: DISPLAY_IN, DISPLAY_OUT: DISPLAY_OUT, CAPACITY: CAPACITY, LIGHT_IN: LIGHT_IN, LIGHT_OUT: LIGHT_OUT };
});
