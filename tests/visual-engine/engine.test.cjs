/* Minest Visual Engine 0.1 (visual-engine/): Item and ViewPreset, the allowed combinations, the content pack,
   and the page's use of Minest's card styles as they are. Run from the repo root. */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert/strict');
const read = f => fs.readFileSync(f, 'utf8'), json = f => JSON.parse(read(f));
const VE = require('../../visual-engine/engine/core.js'), WORDS = require('../../visual-engine/data/words100.js');
const plain = x => JSON.parse(JSON.stringify(x));

/* the Item: the code and specs/item.schema.json say the same */
const schema = json('visual-engine/specs/item.schema.json');
assert.deepEqual(Object.keys(schema.properties), VE.ITEM_KEYS);
assert.deepEqual(schema.required, ['id', 'title']); assert.equal(schema.additionalProperties, false);
assert.deepEqual(VE.validateItem({ id: 'a', title: 'A' }), []);
for (const bad of [null, [], {}, { id: '', title: 'A' }, { id: 'a' }, { id: 'a', title: 'A', tags: [1] }, { id: 'a', title: 'A', groupId: 3 }, { id: 'a', title: 'A', color: '#f00' }])
  assert(VE.validateItem(bad).length > 0, JSON.stringify(bad) + ' is not an Item');

/* the first list: 100 words, each a valid Item, relations both ways */
const words = VE.normalize(WORDS.items);
assert.equal(words.items.length, 100); assert.deepEqual(words.issues, []);
assert.deepEqual(plain(words.items), plain(WORDS.items), 'the words are already in normal form');
const byId = Object.fromEntries(words.items.map(i => [i.id, i]));
for (const it of words.items) {
  assert.deepEqual(VE.validateItem(it), []);
  for (const r of it.relations) assert(byId[r].relations.includes(it.id), it.title + ' ↔ ' + byId[r].title);
}
assert.deepEqual(plain(words.items[0]), { id: 'word-001', title: 'Photosynthesis', subtitle: '光合作用', tags: ['science', 'EC6'], groupId: 'Life science', status: 'learning', relations: ['word-002'], assets: [] });

/* normalize: what cannot be an Item is dropped and said; twice is the same as once */
const messy = VE.normalize([{ id: ' a ', title: ' A ', tags: ['x', 'x', ' '], relations: ['a', 'b', 'zz'], color: 'red' }, { id: 'a', title: 'again' }, { id: 'b', title: 'B', groupId: '' }, { title: 'no id' }, 7, { id: 5, title: 'five' }]);
assert.deepEqual(messy.items.map(i => i.id), ['a', 'b', '5']);
assert.deepEqual(plain(messy.items[0]), { id: 'a', title: 'A', subtitle: '', tags: ['x'], groupId: null, status: '', relations: ['b', 'zz'], assets: [] });
assert.equal(messy.issues.length, 5);
assert.deepEqual(VE.normalize(messy.items).items, messy.items);

/* the allowed combinations: the file is what the code says */
assert.equal(read('visual-engine/specs/compatibility.csv'), VE.matrixCsv());
const rows = VE.matrix();
assert.equal(rows.length, 6 * 3 * 5 * 6);
/* the rules, said once more here: Cover Flow and the image views show cards and bring their own motion (the views
   allow fade); borderless text has no back to flip to and no surface for Card FX */
const FX = ['holo', 'float', 'wave'], allowed = r => r.layout === 'coverflow' ? r.carrier === 'card' && r.motion === 'none'
  : r.layout === 'photos' || r.layout === 'pins' ? r.carrier === 'card' && (r.motion === 'none' || r.motion === 'fade')
  : !(r.carrier === 'text' && (r.motion === 'flip' || FX.includes(r.motion)));
for (const r of rows) {
  assert.equal(r.support, allowed(r) ? 'verified' : 'unsupported', JSON.stringify(r));
  assert.equal(!!VE.why(r.carrier, r.material, r.layout, r.motion), !allowed(r), 'a reason for every combination that is not allowed, and only for those');
  /* asked for anyway, a combination moves to one that is allowed and says what moved */
  const got = VE.resolvePreset(r);
  assert.notEqual(got.support, 'unsupported'); assert.equal(got.notes.length > 0, !allowed(r));
  if (allowed(r)) assert.deepEqual([got.preset.carrier, got.preset.layout, got.preset.motion], [r.carrier, r.layout, r.motion]);
  else assert.equal(got.preset.layout, r.layout, 'the layout asked for is kept; carrier and motion follow it');
}
assert.equal(rows.filter(r => r.support === 'verified').length, 207);
/* what the page could not fetch gives way: Cover Flow and the views to a grid, Card FX to fade */
assert.deepEqual(['coverflow', 'pins', 'grid'].map(l => VE.resolvePreset({ carrier: 'card', material: 'paper', layout: l, motion: l === 'grid' ? 'wave' : 'none' }, { missing: ['coverflow', 'views', 'fx'] }).preset).map(p => p.layout + '/' + p.motion), ['grid/none', 'grid/none', 'grid/fade']);
assert.equal(VE.resolvePreset({ carrier: 'card', material: 'paper', layout: 'coverflow', motion: 'none' }, { missing: ['fx'] }).preset.layout, 'coverflow');
assert.equal(VE.support('sphere', 'glass', 'cover-flow', 'flip'), 'unknown');

/* a preset: the blueprint's own sample is understood; what is not allowed moves to what is, and says so */
const bp = VE.resolvePreset({ id: 'wood-grid', version: '0.1', carrier: 'plaque', material: 'wood-engraved', layout: 'grid', motion: 'fade', interaction: ['tap', 'focus'], accessibility: { reduceMotionFallback: 'none' } });
assert.deepEqual([bp.preset.carrier, bp.preset.material, bp.preset.layout, bp.preset.motion, bp.support], ['plaque', 'wood', 'grid', 'fade', 'verified']);
assert.deepEqual(bp.preset.interaction, ['tap', 'focus']); assert.deepEqual(bp.notes, []);
const tf = VE.resolvePreset({ carrier: 'text', material: 'metal', layout: 'list', motion: 'flip' });
assert.equal(tf.preset.motion, 'fade'); assert.equal(tf.notes.length, 1); assert.equal(tf.support, 'verified');
const odd = VE.resolvePreset({ carrier: 'sphere', material: 'glass', layout: 'cover-flow', motion: 'physics' });
assert.deepEqual([odd.preset.carrier, odd.preset.material, odd.preset.layout, odd.preset.motion], ['card', 'paper', 'grid', 'fade']); assert.equal(odd.notes.length, 4);
const pschema = json('visual-engine/specs/view-preset.schema.json');
for (const p of VE.presets) {
  const r = VE.resolvePreset(p);
  assert.deepEqual(r.preset, p, p.id + ' is already in normal form'); assert.equal(r.support, 'verified');
  assert.deepEqual(Object.keys(p), Object.keys(pschema.properties));
  for (const d of ['carrier', 'layout', 'motion']) assert(pschema.properties[d].enum.includes(p[d]));
}
for (const d of ['carrier', 'layout', 'motion']) assert.deepEqual(pschema.properties[d].enum, VE[d + 's'].map(o => o.id));
/* reduced motion: the preset is not changed, what is played is its fallback */
const calm = VE.resolvePreset(VE.presets[0], { reducedMotion: true });
assert.equal(calm.preset.motion, 'flip'); assert.equal(calm.motion, 'none');
assert.equal(VE.resolvePreset({ motion: 'flip', accessibility: { reduceMotionFallback: 'fade' } }, { reducedMotion: true }).motion, 'fade');

/* switching presets never touches the content; export then import gives the same pack */
const before = JSON.stringify(words.items);
for (const r of rows) {
  const pack = VE.exportPack(words.items, r);
  assert.equal(JSON.stringify(pack.items), before);
  const back = VE.importAny(JSON.parse(JSON.stringify(pack)));
  assert.equal(back.source, 'pack'); assert.deepEqual(back.issues, []);
  assert.deepEqual(VE.exportPack(back.items, back.preset), pack);
}
assert.equal(JSON.stringify(words.items), before);
assert.equal(VE.importAny(plain(words.items)).source, 'items');
assert.throws(() => VE.importAny({ hello: 1 })); assert.throws(() => VE.importAny([{ title: 'no id' }]));
assert.equal(VE.importAny([json('visual-engine/specs/example-content.json')]).issues.length, 1, 'the blueprint example: its relation points outside the list, and that is said');

/* Minest's boards come in as Items */
const boards = json('default_boards_extracted.json'), fromB = VE.importAny(boards);
assert.equal(fromB.source, 'board');
const cards = boards.flatMap(b => b.columns.flatMap(c => c.cards.flatMap(k => [k, ...(k.stack || [])])));
assert.equal(fromB.items.length + fromB.issues.filter(i => /^dropped/.test(i.problem)).length, cards.length);
const loop = fromB.items.find(i => i.id === 'c-loop');
assert.equal(loop.title, 'Learning Loop'); assert.equal(loop.groupId, 'Learning Map'); assert.deepEqual(loop.tags, ['Loop & Memory']);
assert(loop.relations.length > 0 && loop.assets.length === 1);
for (const it of fromB.items) assert.deepEqual(VE.validateItem(it), []);

/* two to four presets for a list, all of them verified, one of them a list */
for (const [items, env] of [[words.items, { width: 1200 }], [words.items, { width: 390 }], [fromB.items, {}], [[], {}]]) {
  const rec = VE.recommend(items, env);
  assert(rec.length >= 2 && rec.length <= 4);
  assert(rec.some(r => r.preset.layout === 'list'));
  for (const r of rec) { assert.equal(VE.resolvePreset(r.preset).support, 'verified'); assert(r.reason.length > 3); }
  assert.equal(new Set(rec.map(r => r.preset.id)).size, rec.length);
}
assert.equal(VE.recommend(words.items, { width: 390 })[0].preset.layout, 'list', 'a phone starts on a list: some titles are long');

/* the page: its scripts, in order, all there; the two it borrows are in every deployment */
const html = read('visual-engine/index.html');
const srcs = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
assert.deepEqual(srcs, ['../tools/cover-modes/card-styles.js', '../card-styles-3/materials.js', 'engine/core.js', 'engine/render.js', 'engine/extras.js', 'data/words100.js', '../v2-bridge/bridge.js', 'bridge/display-v2.js', 'bridge/embed.js', 'app.js']);
for (const s of srcs) assert(fs.existsSync(path.join('visual-engine', s)), s);
assert(fs.existsSync('visual-engine/ve.css') && html.includes('href="ve.css"'));
const ignore = read('.vercelignore').split('\n');
assert(ignore.includes('!tools/cover-modes/card-styles.js'));
assert(!ignore.some(l => /^\/?(visual-engine|card-styles-3)\b/.test(l)));
/* what a view fetches from Minest when it is first asked for (engine/extras.js): each file is there, and each is deployed */
const extras = read('visual-engine/engine/extras.js'), fetched = [...extras.matchAll(/'(tools\/[^']+\.(?:js|css))'/g)].map(m => m[1]);
assert.deepEqual(fetched.sort(), ['tools/cover-modes/cover-modes.js', 'tools/cover-modes/explode.js', 'tools/cover-modes/glass-widgets.js', 'tools/cover-modes/rolodex.js', 'tools/fx-71/card-fx.js', 'tools/fx-71/fx.css', 'tools/image-views/source/image-views.css']);
for (const f of fetched) {
  assert(fs.existsSync(f), f);
  const dir = path.dirname(f), iDir = ignore.indexOf('!' + dir), iRest = ignore.indexOf(dir + '/*'), iKeep = ignore.indexOf('!' + f);
  assert(ignore.indexOf('tools/*') < iDir && iDir < iRest && iRest < iKeep, 'the deployment keeps ' + f);
}
/* the hooks those files are used by are still in them */
for (const k of ["'.fb-board-stage article.kanban-card[data-card-id], .board-swimlane-scroll article.kanban-card[data-card-id]'", "window.addEventListener('minest:cardfx'", 'window.MinestCardFX =']) assert(read('tools/fx-71/card-fx.js').includes(k), 'card-fx.js: ' + k);
for (const k of ['MinestAI.board()', 'MinestImageViews.cards(b, null,', '.sf-slot[data-sf-view="coverflow"]', 'window.__cmStandalone', 'window.MinestCoverModes =']) assert(read('tools/cover-modes/cover-modes.js').includes(k), 'cover-modes.js: ' + k);
for (const k of ['.miv-photos{', '.miv-photos .miv-tile{', '.miv-masonry{', '.miv-pin-image{', '.miv-pin-title{']) assert(read('tools/image-views/source/image-views.css').includes(k), 'image-views.css: ' + k);
assert(!/https?:\/\//.test(html + read('visual-engine/app.js') + read('visual-engine/engine/render.js') + extras + read('visual-engine/ve.css')), 'nothing is fetched from another site');

/* with the card styles loaded as the page loads them: the app's saved style is neither read nor written,
   the three base materials are theirs, and the rest join as library materials */
const store = new Map([['minest.cardStyle', 'chrome']]);
function Storage() {}
Storage.prototype.getItem = function (k) { return store.has(k) ? store.get(k) : null; };
Storage.prototype.setItem = function (k, v) { store.set(k, String(v)); };
Storage.prototype.removeItem = function (k) { store.delete(k); };
const sheets = {}, ready = [];
const node = () => ({ style: { setProperty() {}, removeProperty() {} }, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, setAttribute() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
const document = Object.assign(node(), { readyState: 'loading', hidden: false, documentElement: node(), body: node(), head: { appendChild(e) { if (e.id) sheets[e.id] = e.textContent || ''; } },
  createElement: () => node(), getElementById: id => (id in sheets ? { textContent: sheets[id] } : null), addEventListener(t, f) { if (t === 'DOMContentLoaded') ready.push(f); } });
const win = { document, Storage, localStorage: new Storage(), addEventListener() {}, requestAnimationFrame() {}, matchMedia: () => ({ matches: false }), performance: { now: () => 0 }, location: { hash: '', pathname: '/visual-engine/', search: '', protocol: 'http:' }, console };
win.window = win; const ctx = vm.createContext(win);
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('minest.visualEngine.cardStyle'));
vm.runInContext(inline, ctx);
vm.runInContext(read('tools/cover-modes/card-styles.js'), ctx); vm.runInContext(read('card-styles-3/materials.js'), ctx);
assert.equal(win.MinestCardStyles.get(), 'default', "the app's saved style is not read");
win.MinestCardStyles.set('aurora');
assert.equal(store.get('minest.cardStyle'), 'chrome', "the app's saved style is not written"); assert.equal(store.get('minest.visualEngine.cardStyle'), 'aurora');
const css = sheets['cs-style-sheet'] + sheets['cs2-materials'];
assert.equal(win.MinestCardStyles.styles.length, 33);
for (const m of VE.materials) assert(css.includes('.cs-prev[data-s="' + m.style + '"]'), m.id + ' is drawn by ' + m.style);
assert.equal(VE.addLibraryMaterials(win.MinestCardStyles.styles), 29);
assert.equal(VE.addLibraryMaterials(win.MinestCardStyles.styles), 0, 'adding twice adds nothing');
for (const m of VE.materials.filter(m => m.tier === 'library')) {
  assert(css.includes('.cs-prev[data-s="' + m.style + '"]'), m.id);
  assert.equal(VE.support('card', m.id, 'grid', 'flip'), 'candidate'); assert.equal(VE.support('plaque', m.id, 'list', 'none'), 'needs-validation'); assert.equal(VE.support('text', m.id, 'list', 'none'), 'unsupported');
}
assert.equal(VE.resolvePreset({ carrier: 'text', material: 'lacquer', layout: 'list', motion: 'none' }).preset.carrier, 'card');
assert.equal(VE.matrix().length, 540, 'the matrix is the base pack only');
console.log('PASS: visual engine 0.1 — Items, presets, 540 base combinations (207 allowed), pack round trip, boards in, card styles borrowed unchanged');
