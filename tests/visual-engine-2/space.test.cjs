/* Minest Universal Display System V2 (visual-engine-2/): the three levels over the 0.1 engine's Items —
   looks, composition without collisions, the orbit's motion, the hall, and that no change loses or alters content.
   Run from the repo root. */
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const read = f => fs.readFileSync(f, 'utf8'), json = f => JSON.parse(read(f)), plain = x => JSON.parse(JSON.stringify(x));
const VE = require('../../visual-engine/engine/core.js'), DS = require('../../visual-engine-2/engine/space.js');
const words = VE.normalize(require('../../visual-engine/data/words100.js').items).items;
const frozen = JSON.stringify(words);
const idsOf = cfg => cfg.displays.flatMap(d => d.itemIds);
const sameSet = (cfg, items, why) => assert.deepEqual(idsOf(cfg).slice().sort(), items.map(i => i.id).sort(), why);
function layouts(cfg, items) {
  const by = Object.fromEntries(items.map((it, i) => [it.id, [it, i]])), out = {};
  for (const d of cfg.displays) out[d.id] = DS.compose(d, d.itemIds.map(id => ({ item: by[id][0], look: DS.lookOf(cfg, by[id][0], by[id][1]) })));
  return out;
}
const apart = (a, b) => a.x + a.w <= b.x + .01 || b.x + b.w <= a.x + .01 || a.y + a.h <= b.y + .01 || b.y + b.h <= a.y + .01;

/* the acceptance sample of the blueprint: 30 Items of mixed carriers and materials */
const thirty = words.slice(0, 30), mixed = DS.autoArrange(thirty, DS.templates[0]);
const looks = thirty.map((it, i) => DS.lookOf(mixed, it, i));
assert.deepEqual([...new Set(looks.map(l => l.carrier))].sort(), ['card', 'plaque', 'sphere']);
assert.deepEqual([...new Set(looks.map(l => l.material))].sort(), ['metal', 'paper', 'wood']);
assert(new Set(looks.map(l => l.carrier + '/' + l.material)).size >= 8, 'carriers and materials are mixed, not paired');
sameSet(mixed, thirty);

/* each of the three displays holds the same 30: nothing lost, nothing twice, no two slots overlap, nothing outside */
for (const type of ['holo', 'shelf', 'orbit']) {
  const cfg = DS.normalizeConfig({ ...plain(mixed), displays: [{ id: 'one', type, itemIds: thirty.map(i => i.id) }] }, thirty).config;
  assert.equal(cfg.displays.length, 1); sameSet(cfg, thirty, type);
  const L = layouts(cfg, thirty).one;
  assert.deepEqual(L.slots.map(s => s.id), thirty.map(i => i.id), type + ': the order is the list\'s');
  if (type === 'orbit') {
    assert.equal(L.tiers, 4);
    for (const s of L.slots) {   /* on the ring itself neighbours do not touch: the arc between two is wider than either */
      const tier = L.slots.filter(q => q.tier === s.tier), widest = Math.max(...tier.map(q => q.w));
      assert(s.r * (Math.PI * 2 / tier.length) >= widest + 20, 'orbit tier ' + s.tier + ' has room');
    }
  } else {
    for (let i = 0; i < L.slots.length; i++) {
      const s = L.slots[i];
      assert(s.x >= 0 && s.y >= 0 && s.x + s.w <= L.w && s.y + s.h <= L.h, type + ': ' + s.id + ' inside');
      for (let j = i + 1; j < L.slots.length; j++) assert(apart(s, L.slots[j]), type + ': ' + s.id + ' and ' + L.slots[j].id + ' apart');
    }
  }
}
assert.equal(JSON.stringify(words), frozen, 'composition does not touch the Items');

/* a carrier that cannot carry a title readably gives way, and says so; the size of a title keeps its longest word whole */
const long = words.find(w => w.title === 'Deoxyribonucleic acid'), short = words.find(w => w.title === 'Cell');
assert(!DS.fits(long, 'sphere') && !DS.fits(long, 'card') && DS.fits(long, 'plaque') && DS.fits(short, 'sphere'));
const forced = DS.normalizeConfig({ look: { carrier: 'sphere', material: 'metal' } }, words).config;
assert.deepEqual([DS.lookOf(forced, long, 0).carrier, DS.lookOf(forced, long, 0).fallback, DS.lookOf(forced, short, 0).carrier], ['plaque', true, 'sphere']);
const inner = { plaque: 132, sphere: 80, card: 94 };
for (const it of words) for (const c of Object.keys(inner)) if (DS.fits(it, c)) {
  const fs_ = DS.titleSize(it, c), w = Math.max(...it.title.split(/\s+/).map(x => x.length));
  assert(fs_ >= 11 && w * .64 * fs_ <= inner[c] + 1, it.title + ' on a ' + c);
}
/* every carrier, alone, in each static display: the same Items, none overlapping, a title size that keeps its words whole */
assert.deepEqual(DS.carriers.map(c => c.id), ['plaque', 'sphere', 'card', 'capsule', 'text', 'ribbon', 'stele']);
for (const c of DS.carriers) for (const type of ['holo', 'shelf']) {
  const cfg = DS.normalizeConfig({ look: { carrier: c.id, material: 'wood' }, displays: [{ id: 'one', type, itemIds: thirty.map(i => i.id) }] }, thirty).config, L = layouts(cfg, thirty).one;
  assert.equal(L.slots.length, 30, c.id + ' on ' + type);
  for (let i = 0; i < 30; i++) { assert(L.slots[i].x >= 0 && L.slots[i].x + L.slots[i].w <= L.w, c.id + ' inside'); for (let j = i + 1; j < 30; j++) assert(apart(L.slots[i], L.slots[j]), c.id + ' on ' + type + ': ' + L.slots[i].id + ' and ' + L.slots[j].id); }
  thirty.forEach((it, i) => { const l = DS.lookOf(cfg, it, i); assert(DS.titleSize(it, l.carrier) >= 11); assert.equal(l.fallback, !DS.fits(it, c.id)); });
}
/* a stele stands on its plinth wherever it is, and the shelf leaves it the room */
assert.deepEqual(['shelf', 'holo', 'orbit'].map(t => DS.mount('stele', t)), ['plinth', 'plinth', 'plinth']);
{ const cfg = DS.normalizeConfig({ look: { carrier: 'stele', material: 'metal' }, displays: [{ id: 'one', type: 'shelf', itemIds: thirty.map(i => i.id) }] }, thirty).config, L = layouts(cfg, thirty).one;
  for (const sl of L.slots.filter(x => x.mount === 'plinth')) assert(L.extras.some(b => b.kind === 'board' && Math.abs(b.y - (sl.y + sl.h + 12)) < .01), 'the plinth of ' + sl.id + ' is on a board'); }
/* a sphere on a shelf stands on a base, on a holo screen over a ring; an Item's own look wins over the mix */
assert.deepEqual([DS.mount('sphere', 'shelf'), DS.mount('sphere', 'holo'), DS.mount('sphere', 'orbit'), DS.mount('card', 'shelf')], ['base', 'ring', '', '']);
const own = plain(mixed); own.looks[thirty[0].id] = { carrier: 'capsule', material: 'metal' };
assert.deepEqual([DS.lookOf(own, thirty[0], 0).carrier, DS.lookOf(own, thirty[0], 0).material], ['capsule', 'metal']);

/* the 100 words by group: five displays of twenty, the types in turn; the hall puts no two on each other */
const hundred = DS.autoArrange(words, DS.templates[0]);
assert.deepEqual(hundred.displays.map(d => d.type + d.itemIds.length), ['holo20', 'shelf20', 'orbit20', 'holo20', 'shelf20']);
assert.deepEqual(hundred.displays.map(d => d.name), ['Life science', 'Earth science', 'Physical science', 'Mathematics', 'Language arts']);
sameSet(hundred, words);
function hallOf(cfg) { const L = layouts(cfg, words), h = DS.hall(cfg, L), r = Object.values(h.pos); for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) assert(apart(r[i], r[j]), 'displays apart'); for (const q of r) assert(q.x + q.w <= h.w && q.y + q.h <= h.h); return h; }
const h0 = hallOf(hundred);
const moved = plain(hundred); moved.displays[3].x = h0.pos[moved.displays[0].id].x + 40; moved.displays[3].y = h0.pos[moved.displays[0].id].y + 40;   /* dropped onto the first */
const h1 = hallOf(DS.normalizeConfig(moved, words).config);
assert(h1.pos[moved.displays[3].id].x > h0.pos[moved.displays[0].id].x + 40, 'the dropped display moved aside');
const free = plain(hundred); free.displays[4].x = 300; free.displays[4].y = 2400;
assert.deepEqual([hallOf(free).pos[free.displays[4].id].x, hallOf(free).pos[free.displays[4].id].y], [300, 2400], 'a free place is kept');

/* over capacity: the rest stand in a new display; Items no display holds are placed; unknown ids and types go */
const crowd = DS.normalizeConfig({ displays: [{ id: 'a', type: 'orbit', itemIds: words.map(w => w.id).concat(['ghost', words[0].id]) }, { type: 'carousel-of-doom', itemIds: [] }] }, words);
sameSet(crowd.config, words); assert.equal(new Set(idsOf(crowd.config)).size, 100);
for (const d of crowd.config.displays) assert(d.itemIds.length <= DS.find(DS.displays, d.type).capacity, d.name + ' within capacity');
assert(crowd.notes.length >= 2);
sameSet(DS.normalizeConfig({}, words).config, words, 'an empty config still shows every Item');
sameSet(DS.normalizeConfig(null, []).config, []);
assert.deepEqual(DS.normalizeConfig(hundred, words).config, hundred, 'a config already in normal form is left as it is');

/* moving an Item, taking a display away: the set of Items is the same after every step */
let c = hundred; const a = c.displays[0].id, b = c.displays[1].id, first = c.displays[0].itemIds[0];
c = DS.moveItem(c, first, b, 2).config; assert.deepEqual([DS.where(c, first).display.id, DS.where(c, first).index], [b, 2]); sameSet(c, words);
c = DS.moveItem(c, first, b, 0).config; assert.equal(DS.where(c, first).index, 0);
const full = DS.normalizeConfig({ displays: [{ id: 'x', type: 'orbit', itemIds: words.slice(0, 30).map(w => w.id) }, { id: 'y', type: 'holo', itemIds: words.slice(30).map(w => w.id) }] }, words).config;
assert.equal(DS.moveItem(full, words[40].id, 'x').error, 'full');
const gone = DS.removeDisplay(hundred, a); assert(!gone.error); assert.equal(gone.config.displays.length, 4); sameSet(gone.config, words);
assert.equal(DS.removeDisplay(full, 'y').error, 'no-room'); assert.equal(DS.removeDisplay(hundred, 'nope').error, 'unknown');
assert.equal(JSON.stringify(hundred.displays[0].itemIds.length), '20', 'the config that was changed from is not itself changed');

/* the orbit: it turns at its speed; a target stops it and brings it round the short way; released, it picks up again;
   under reduced motion it does not turn but still goes straight to a target */
let s = { a: 0, v: 0 };
for (let i = 0; i < 600; i++) DS.orbitStep(s, 1 / 60, { speed: .12, target: null });
assert(Math.abs(s.v - .24) < .001 && s.a !== 0);
const slot = { angle: 2.2, dir: -1 }, tgt = DS.frontAngle(slot);
for (let i = 0; i < 120; i++) DS.orbitStep(s, 1 / 60, { speed: .12, target: tgt });
assert.equal(s.v, 0); assert(Math.abs(DS.wrap(slot.angle + slot.dir * s.a)) < .001, 'the chosen Item is at the front');
assert.equal(DS.pose(0, 200).depth, 1); assert(DS.pose(0, 200).scale > DS.pose(Math.PI, 200).scale && Math.abs(DS.pose(0, 200).x) < 1e-9);
const held = s.a; for (let i = 0; i < 60; i++) DS.orbitStep(s, 1 / 60, { speed: .12, target: null });
assert(s.v > .2 && s.a !== held, 'released: turning again');
const still = { a: 1, v: .2 }; DS.orbitStep(still, 1 / 60, { speed: .12, target: null, calm: true }); assert.deepEqual(still, { a: 1, v: 0 });
DS.orbitStep(still, 1 / 60, { speed: .12, target: -2, calm: true }); assert.equal(still.a, -2);

/* a template carries no ids; put on a new list it lays that list out the same way */
const tpl = DS.toTemplate(hundred, 't'); assert(!JSON.stringify(tpl).includes('word-'));
const boards = VE.importAny(json('default_boards_extracted.json')).items, onBoards = DS.autoArrange(boards, tpl);
sameSet(onBoards, boards); assert.equal(onBoards.mix, 'cycle'); assert.equal(onBoards.motion, hundred.motion); assert.equal(onBoards.displays[0].type, 'holo');
for (const t of DS.templates) { const k = DS.autoArrange(words, t); sameSet(k, words, t.name); assert.equal(k.space.lighting, t.lighting); }

/* saved and opened again: the same pack; the 0.1 engine's packs and plain lists still come in */
const pack = DS.exportPack(words, hundred), back = DS.importAny(plain(pack));
assert.equal(back.source, 'pack2'); assert.equal(JSON.stringify(back.items), frozen); assert.deepEqual(back.config, hundred);
assert.deepEqual(DS.exportPack(back.items, back.config), pack);
const old = DS.importAny(VE.exportPack(words, VE.presets[0]));
assert.equal(old.source, 'pack'); assert.equal(JSON.stringify(old.items), frozen); assert.equal(old.config.look.carrier, 'card'); sameSet(old.config, words);
assert.equal(DS.importAny(plain(words)).config, null);
/* the V2 blueprint's own sample: its looks are taken out of its items */
const concept = DS.importAny(json('visual-engine-2/specs/example-config.json'));
assert.deepEqual(concept.items.map(i => [i.id, i.title]), [['item-executive', 'Executive'], ['item-legislative', 'Legislative']]);
for (const it of concept.items) assert.deepEqual(VE.validateItem(it), []);
assert.deepEqual(concept.config.displays.map(d => [d.type, d.itemIds.length, d.speed]), [['orbit', 2, .12]]);
assert.deepEqual(concept.config.looks['item-executive'], { carrier: 'plaque', material: 'wood' }); assert.equal(concept.config.looks['item-legislative'].carrier, 'sphere');
assert.equal(JSON.stringify(words), frozen);

/* the page: what it loads, in order, all there and all deployed; nothing from another site */
const html = read('visual-engine-2/index.html');
const srcs = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
assert.deepEqual(srcs, ['../tools/cover-modes/card-styles.js', '../card-styles-3/materials.js', '../visual-engine/engine/core.js', '../visual-engine/engine/render.js', '../visual-engine/data/words100.js', 'engine/space.js', 'engine/stage.js', '../v2-bridge/bridge.js', '../visual-engine/bridge/display-v2.js', '../visual-engine/bridge/embed.js', 'app.js']);
for (const f of srcs) assert(fs.existsSync(path.join('visual-engine-2', f)), f);
assert(!read('.vercelignore').split('\n').some(l => /^\/?visual-engine/.test(l)));
assert(html.includes("'minest.cardStyle': 'minest.visualEngine.cardStyle'"), "the app's saved card style is kept apart");
assert(!/https?:\/\//.test(html + read('visual-engine-2/app.js') + read('visual-engine-2/engine/stage.js') + read('visual-engine-2/ud.css')));
console.log('PASS: display system V2 — 30 mixed Items in holo, shelf and orbit without collisions, the hall, capacity, moves, orbit motion, templates, pack round trip');
