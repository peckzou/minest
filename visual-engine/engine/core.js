/* Minest Visual Engine 0.1 — the part with no page in it: Item and ViewPreset, the four registries
   (carrier, material, layout, motion), which combinations are allowed, what to recommend for a list,
   and the content pack that is exported and imported. Runs in a page (window.MinestVisualEngine) and in node.
   Content is never given a colour, a path or a motion here: a preset is kept beside the items, not in them. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MinestVisualEngine = api;
})(this, function () {
  'use strict';
  var VERSION = '0.1', PACK = 'minest.visual-pack';
  var ITEM_KEYS = ['id', 'title', 'subtitle', 'tags', 'groupId', 'status', 'relations', 'assets'];

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function isStr(x) { return typeof x === 'string'; }
  function strs(x) { return Array.isArray(x) && x.every(isStr); }
  function text(x) { return isStr(x) ? x.trim() : typeof x === 'number' && isFinite(x) ? String(x) : ''; }
  function list(x) {
    var out = [];
    (Array.isArray(x) ? x : []).forEach(function (v) { v = text(v); if (v && out.indexOf(v) < 0) out.push(v); });
    return out;
  }

  /* ---- Content ---- */
  /* the same rules as specs/item.schema.json */
  function validateItem(o) {
    var e = [];
    if (!isObj(o)) return ['not an object'];
    if (!isStr(o.id) || !o.id) e.push('id: a non-empty string is required');
    if (!isStr(o.title) || !o.title) e.push('title: a non-empty string is required');
    if ('subtitle' in o && !isStr(o.subtitle)) e.push('subtitle: string');
    if ('tags' in o && !strs(o.tags)) e.push('tags: array of strings');
    if ('groupId' in o && o.groupId !== null && !isStr(o.groupId)) e.push('groupId: string or null');
    if ('status' in o && !isStr(o.status)) e.push('status: string');
    if ('relations' in o && !strs(o.relations)) e.push('relations: array of strings');
    if ('assets' in o && !strs(o.assets)) e.push('assets: array of strings');
    Object.keys(o).forEach(function (k) { if (ITEM_KEYS.indexOf(k) < 0) e.push(k + ': not a field of an Item'); });
    return e;
  }

  /* any list in, valid Items out; what was dropped or left out is said, not hidden */
  function normalize(raw) {
    var items = [], issues = [], seen = {};
    (Array.isArray(raw) ? raw : []).forEach(function (r, i) {
      if (!isObj(r)) { issues.push({ at: i, problem: 'dropped: not an object' }); return; }
      var id = text(r.id), title = text(r.title);
      if (!id || !title) { issues.push({ at: i, id: id, problem: 'dropped: ' + (!id ? 'no id' : 'no title') }); return; }
      if (seen[id]) { issues.push({ at: i, id: id, problem: 'dropped: this id is already in the list' }); return; }
      seen[id] = true;
      Object.keys(r).forEach(function (k) { if (ITEM_KEYS.indexOf(k) < 0) issues.push({ at: i, id: id, problem: 'left out: "' + k + '" is not a field of an Item' }); });
      items.push({ id: id, title: title, subtitle: text(r.subtitle), tags: list(r.tags), groupId: text(r.groupId) || null, status: text(r.status),
        relations: list(r.relations).filter(function (x) { return x !== id; }), assets: list(r.assets) });
    });
    items.forEach(function (it) {
      it.relations.forEach(function (x) { if (!seen[x]) issues.push({ id: it.id, problem: 'relation to "' + x + '", which is not in the list' }); });
    });
    return { items: items, issues: issues };
  }

  /* a Minest board (or several): columns become groups, labels become tags, a card's stack becomes relations */
  function fromBoards(boards) {
    var out = [];
    (Array.isArray(boards) ? boards : [boards]).forEach(function (b) {
      if (!isObj(b) || !Array.isArray(b.columns)) return;
      var names = {};
      (b.labelDefinitions || []).forEach(function (l) { if (l && l.id) names[l.id] = text(l.name); });
      b.columns.forEach(function (col) {
        (col && col.cards || []).forEach(function (c) {
          if (!isObj(c)) return;
          function item(card, rel) {
            return { id: card.id, title: card.title, subtitle: text(card.desc), tags: (card.labels || []).map(function (l) { return names[l] || ''; }),
              groupId: text(col.title) || null, status: card.complete ? 'done' : '', relations: rel,
              assets: card.cover && card.cover.type === 'image' && isStr(card.cover.value) ? [card.cover.value] : [] };
          }
          var kids = (Array.isArray(c.stack) ? c.stack : []).filter(isObj);
          out.push(item(c, kids.map(function (k) { return k.id; })));
          kids.forEach(function (k) { out.push(item(k, [c.id])); });
        });
      });
    });
    return out;
  }

  /* ---- Carrier, Material, Layout, Motion ---- */
  var CARRIERS = [
    { id: 'text', zh: '文本', name: 'Borderless text' },
    { id: 'card', zh: '卡片', name: 'Card' },
    { id: 'plaque', zh: '挂牌', name: 'Plaque' },
    { id: 'capsule', zh: '胶囊', name: 'Capsule' },
    { id: 'ribbon', zh: '丝带', name: 'Ribbon' },
    { id: 'stele', zh: '石碑', name: 'Stele' }
  ];
  /* style: the id of the material in Minest's card styles (tools/cover-modes/card-styles.js, card-styles-3/materials.js) */
  var MATERIALS = [
    { id: 'paper', zh: '纸', name: 'Paper', style: 'hard-paper', tier: 'base' },
    { id: 'wood', zh: '木', name: 'Wood', style: 'walnut', tier: 'base' },
    { id: 'metal', zh: '金属', name: 'Metal', style: 'titanium', tier: 'base' }
  ];
  /* tier 'view': the tile is the layout's own, so the carrier is a card. tier 'engine': Minest's Cover Flow engine
     (tools/cover-modes/cover-modes.js) draws it, loaded as it is: its own cards, its own motion. */
  var LAYOUTS = [{ id: 'list', zh: '列表', name: 'List' }, { id: 'grid', zh: '网格', name: 'Grid' },
    { id: 'photos', zh: '照片格', name: 'Photos', tier: 'view' }, { id: 'pins', zh: '瀑布流', name: 'Pins', tier: 'view' },
    { id: 'coverflow', zh: '封面流', name: 'Cover Flow', tier: 'engine' }];
  /* tier 'fx': Minest's board Card FX (tools/fx-71/card-fx.js), loaded as it is */
  var MOTIONS = [{ id: 'none', zh: '无', name: 'None' }, { id: 'fade', zh: '淡入', name: 'Fade' }, { id: 'flip', zh: '翻面', name: 'Flip' },
    { id: 'holo', zh: '镭射', name: 'Holo', tier: 'fx' }, { id: 'float', zh: '悬浮', name: 'Float', tier: 'fx' }, { id: 'wave', zh: '波浪', name: 'Wave', tier: 'fx' }];
  var ALIAS = { material: { 'wood-engraved': 'wood', 'hard-paper': 'paper', walnut: 'wood', titanium: 'metal' } };
  var REG = { carrier: CARRIERS, material: MATERIALS, layout: LAYOUTS, motion: MOTIONS };
  var DEFAULT = { carrier: 'card', material: 'paper', layout: 'grid', motion: 'fade' };

  function find(dim, id) {
    id = (ALIAS[dim] && ALIAS[dim][id]) || id;
    for (var i = 0; i < REG[dim].length; i++) if (REG[dim][i].id === id) return REG[dim][i];
    return null;
  }
  /* the card styles Minest already has join as materials; none of them has been checked on every carrier */
  function addLibraryMaterials(styles) {
    var n = 0;
    (styles || []).forEach(function (s) {
      if (!s || !s.id || s.id === 'default' || find('material', s.id)) return;
      MATERIALS.push({ id: s.id, zh: s.zh || s.id, name: s.name || s.id, style: s.id, cat: s.cat || '', tier: 'library' }); n++;
    });
    return n;
  }

  /* verified · candidate · needs-validation · unsupported · unknown
     why(): the reason a combination is not allowed, in the user's words ('' when it is) */
  function why(carrier, material, layout, motion) {
    var c = find('carrier', carrier), m = find('material', material), l = find('layout', layout), mo = find('motion', motion);
    if (!c || !m || !l || !mo) return '';
    if (l.tier === 'engine' && c.id !== 'card') return '封面流画的是卡片。';
    if (l.tier === 'engine' && mo.id !== 'none') return '封面流有它自己的动效。';
    if (l.tier === 'view' && c.id !== 'card') return l.zh + '里每一格就是一张卡片。';
    if (l.tier === 'view' && mo.id !== 'none' && mo.id !== 'fade') return l.zh + '只有淡入。';
    if (c.id === 'text' && m.tier === 'library') return '文本没有表面，只能用纸、木、金属三种字。';
    if (c.id === 'text' && mo.id === 'flip') return '文本没有背面，所以不能翻面。';
    if (c.id === 'text' && mo.tier === 'fx') return '文本没有表面，镭射、悬浮、波浪的光没处落。';
    return '';
  }
  function support(carrier, material, layout, motion) {
    var c = find('carrier', carrier), m = find('material', material);
    if (!c || !m || !find('layout', layout) || !find('motion', motion)) return 'unknown';
    if (why(carrier, material, layout, motion)) return 'unsupported';
    if (m.tier === 'library') return c.id === 'card' ? 'candidate' : 'needs-validation';
    return 'verified';
  }
  function matrix() {
    var rows = [];
    CARRIERS.forEach(function (c) { MATERIALS.forEach(function (m) { if (m.tier !== 'base') return; LAYOUTS.forEach(function (l) { MOTIONS.forEach(function (mo) {
      rows.push({ carrier: c.id, material: m.id, layout: l.id, motion: mo.id, support: support(c.id, m.id, l.id, mo.id) });
    }); }); }); });
    return rows;
  }
  function matrixCsv() {
    return 'carrier,material,layout,motion,support\n' + matrix().map(function (r) { return [r.carrier, r.material, r.layout, r.motion, r.support].join(','); }).join('\n') + '\n';
  }

  /* ---- ViewPreset ---- */
  var INTERACTIONS = ['tap', 'focus', 'expand'];
  /* a preset as it will be drawn: unknown parts take the default, a combination that is not allowed moves to the
     nearest one that is, and each change is noted. env.reducedMotion swaps the motion for the preset's fallback. */
  function resolvePreset(p, env) {
    p = isObj(p) ? p : {};
    var notes = [], out = { id: text(p.id) || 'custom', version: VERSION };
    ['carrier', 'material', 'layout', 'motion'].forEach(function (dim) {
      var hit = find(dim, p[dim]);
      if (!hit && p[dim] != null) notes.push(dim + ' "' + p[dim] + '" is not known: ' + DEFAULT[dim] + ' is used');
      out[dim] = (hit || find(dim, DEFAULT[dim])).id;
    });
    /* what the page could not load (env.missing: 'coverflow', 'views', 'fx') gives way first */
    var missing = (env && env.missing) || [], lay = find('layout', out.layout), mot = find('motion', out.motion);
    if (lay.tier === 'engine' && missing.indexOf('coverflow') >= 0) { out.layout = 'grid'; notes.push('the Cover Flow engine is not here: a grid is used'); }
    if (lay.tier === 'view' && missing.indexOf('views') >= 0) { out.layout = 'grid'; notes.push('the image views\' stylesheet is not here: a grid is used'); }
    if (mot.tier === 'fx' && missing.indexOf('fx') >= 0) { out.motion = 'fade'; notes.push('Card FX is not here: fade is used'); }
    lay = find('layout', out.layout);
    if (lay.tier && out.carrier !== 'card') { out.carrier = 'card'; notes.push(lay.name + ' shows cards: a card is used'); }
    if (lay.tier === 'engine' && out.motion !== 'none') { out.motion = 'none'; notes.push('Cover Flow has its own motion'); }
    if (lay.tier === 'view' && out.motion !== 'none' && out.motion !== 'fade') { out.motion = 'fade'; notes.push(lay.name + ' has fade only: fade is used'); }
    if (out.carrier === 'text' && find('material', out.material).tier === 'library') { out.carrier = 'card'; notes.push('borderless text has no surface for this material: a card is used'); }
    if (out.carrier === 'text' && out.motion === 'flip') { out.motion = 'fade'; notes.push('borderless text has no back to flip to: fade is used'); }
    if (out.carrier === 'text' && find('motion', out.motion).tier === 'fx') { out.motion = 'fade'; notes.push('borderless text has no surface for Card FX: fade is used'); }
    var ia = list(p.interaction).filter(function (x) { return INTERACTIONS.indexOf(x) >= 0; });
    out.interaction = ia.length ? ia : INTERACTIONS.slice();
    var fb = isObj(p.accessibility) && p.accessibility.reduceMotionFallback === 'fade' ? 'fade' : 'none';
    out.accessibility = { reduceMotionFallback: fb };
    var motion = env && env.reducedMotion && out.motion !== 'none' ? fb : out.motion;
    return { preset: out, motion: motion, support: support(out.carrier, out.material, out.layout, out.motion), notes: notes, material: find('material', out.material) };
  }
  function presetName(p) {
    var r = resolvePreset(p).preset;
    return { title: find('material', r.material).zh + find('carrier', r.carrier).zh, detail: find('layout', r.layout).zh + '，' + find('motion', r.motion).zh };
  }

  function preset(id, c, m, l, mo) { return { id: id, version: VERSION, carrier: c, material: m, layout: l, motion: mo, interaction: INTERACTIONS.slice(), accessibility: { reduceMotionFallback: 'none' } }; }
  var PRESETS = [
    preset('paper-card-grid', 'card', 'paper', 'grid', 'flip'),
    preset('wood-grid', 'plaque', 'wood', 'grid', 'fade'),
    preset('metal-plaque-list', 'plaque', 'metal', 'list', 'none'),
    preset('text-list', 'text', 'paper', 'list', 'none'),
    preset('wood-capsule-grid', 'capsule', 'wood', 'grid', 'fade'),
    preset('metal-card-grid', 'card', 'metal', 'grid', 'flip'),
    preset('paper-coverflow', 'card', 'paper', 'coverflow', 'none'),
    preset('paper-pins', 'card', 'paper', 'pins', 'fade'),
    preset('wood-ribbon-list', 'ribbon', 'wood', 'list', 'none'),
    preset('metal-stele-grid', 'stele', 'metal', 'grid', 'fade')
  ];

  /* ---- what a list looks like, and two to four presets that suit it ---- */
  function analyze(items) {
    var n = items.length, sum = 0, max = 0, sub = 0, img = 0, groups = {};
    items.forEach(function (it) {
      var len = it.title.length; sum += len; if (len > max) max = len;
      if (it.subtitle) sub++; if (it.assets && it.assets.length) img++;
      groups[it.groupId || ''] = 1;
    });
    return { count: n, avgTitle: n ? sum / n : 0, maxTitle: max, subtitles: n ? sub / n : 0, images: n ? img / n : 0, groups: Object.keys(groups).length };
  }
  function recommend(items, env) {
    var f = analyze(items), narrow = !!(env && env.width && env.width < 520), long = f.maxTitle > 26;
    var rules = {
      'paper-card-grid': [1 + (f.subtitles >= .5 ? 2 : 0) - (long ? 1 : 0), f.subtitles >= .5 ? '多数条目有释义：点一下翻到背面看' : '卡片适合一眼扫过标题'],
      'wood-grid': [1 + (f.avgTitle <= 14 ? 1 : 0), '标题不长，挂牌一行排得下'],
      'metal-plaque-list': [(long ? 2 : 0) + (narrow ? 1 : 0), long ? '有较长的标题：列表里整行都给它' : '窄屏上列表更好读'],
      'text-list': [(f.count > 150 ? 2 : 0) + (narrow ? 1 : 0) + (f.maxTitle > 40 ? 1 : 0), f.count > 150 ? '条目很多：只留文字最轻' : '只要文字，最快读完'],
      'wood-capsule-grid': [(f.avgTitle <= 10 && f.count >= 40 ? 2 : 0) - (long ? 3 : 0), '标题都很短，胶囊能排得最密'],
      'metal-card-grid': [f.subtitles >= .5 ? 1 : 0, '金属卡片，翻面看释义'],
      'paper-coverflow': [f.count >= 5 && f.count <= 64 ? (f.images >= .5 ? 3 : 1) : 0, f.images >= .5 ? '多数条目有图：一张一张翻着看' : '条目不多，可以一张一张翻着看'],
      'paper-pins': [f.images >= .5 ? 3 : 0, '多数条目有图：瀑布流里图最大'],
      'wood-ribbon-list': [f.avgTitle >= 14 && f.maxTitle <= 44 ? 1 : 0, '标题是短语，丝带一行写得下'],
      'metal-stele-grid': [f.count <= 24 && f.maxTitle <= 16 ? 1 : 0, '条目少而短，各立一块碑']
    };
    var ranked = PRESETS.map(function (p, i) { return { preset: p, reason: rules[p.id][1], score: rules[p.id][0], i: i }; })
      .sort(function (a, b) { return b.score - a.score || a.i - b.i; });
    var top = ranked.slice(0, 3);
    if (!top.some(function (r) { return r.preset.layout === 'list'; })) top.push(ranked.filter(function (r) { return r.preset.layout === 'list'; })[0]);
    return top.map(function (r) { return { preset: r.preset, reason: r.reason }; });
  }

  /* ---- the content pack ---- */
  function exportPack(items, p) { return { format: PACK, version: VERSION, preset: resolvePreset(p).preset, items: normalize(items).items }; }
  /* a pack, a plain list of Items, or a Minest board export */
  function importAny(data) {
    var source, raw, p = null;
    if (isObj(data) && data.format === PACK && Array.isArray(data.items)) { source = 'pack'; raw = data.items; p = isObj(data.preset) ? resolvePreset(data.preset).preset : null; }
    else if (isObj(data) && Array.isArray(data.columns)) { source = 'board'; raw = fromBoards(data); }
    else if (Array.isArray(data) && data.length && data.every(function (b) { return isObj(b) && Array.isArray(b.columns); })) { source = 'board'; raw = fromBoards(data); }
    else if (Array.isArray(data)) { source = 'items'; raw = data; }
    else if (isObj(data) && Array.isArray(data.items)) { source = 'items'; raw = data.items; }
    else throw new Error('这个文件里没有找到条目：需要内容包、Item 列表或 Minest 看板导出');
    var n = normalize(raw);
    if (!n.items.length) throw new Error('文件里没有一条可用的条目（每条都需要 id 和 title）');
    return { source: source, items: n.items, issues: n.issues, preset: p };
  }

  return { VERSION: VERSION, PACK: PACK, ITEM_KEYS: ITEM_KEYS, validateItem: validateItem, normalize: normalize, fromBoards: fromBoards,
    carriers: CARRIERS, materials: MATERIALS, layouts: LAYOUTS, motions: MOTIONS, find: find, addLibraryMaterials: addLibraryMaterials,
    support: support, why: why, matrix: matrix, matrixCsv: matrixCsv, resolvePreset: resolvePreset, presetName: presetName, presets: PRESETS,
    analyze: analyze, recommend: recommend, exportPack: exportPack, importAny: importAny };
});
