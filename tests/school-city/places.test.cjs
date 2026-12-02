'use strict';
// The Places of the School City (little-city/src/school/places.ts): discovery by walking near, one-time XP, persistence,
// English text, and a position the learner can walk to. Runs the built modules (build first).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);
const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)) };
};

test('about two dozen places, each with both languages, a note and unique id', async () => {
  const { PLACES } = await built('src/school/places.js');
  assert.ok(PLACES.length >= 24 && PLACES.length <= 30, 'places: ' + PLACES.length);
  const ids = new Set();
  const CJK = /[\u3400-\u9fff]/;
  for (const p of PLACES) {
    assert.ok(!ids.has(p.id), 'unique ' + p.id);
    ids.add(p.id);
    for (const k of ['en', 'enNote']) assert.ok(p[k] && !CJK.test(p[k]), p.id + ' ' + k + ' is English');
    for (const k of ['zh', 'zhNote']) assert.ok(CJK.test(p[k]), p.id + ' ' + k + ' is Chinese');
    if (!p.hidden) assert.ok(p.enHint && !CJK.test(p.enHint) && CJK.test(p.zhHint), p.id + ' hint');
  }
  assert.ok(PLACES.filter((p) => p.hidden).length >= 4, 'hidden nooks');
});

test('walking within the radius finds a place once, pays XP once and is kept across a reload', async () => {
  const pl = await built('src/school/places.js');
  const gear = await built('src/school/gear.js');
  const store = memory();
  const found = pl.readPlaces(store);
  assert.strictEqual(found.size, 0);
  const p = pl.PLACES[0];
  assert.deepStrictEqual(pl.discover(found, store, p.x + 0.5 + pl.DISCOVER_RADIUS + 1, p.z + 0.5), [], 'too far');
  assert.strictEqual(pl.placesXp(found), 0);
  const first = pl.discover(found, store, p.x + 0.5 + pl.DISCOVER_RADIUS - 0.5, p.z + 0.5);
  assert.ok(first.some((q) => q.id === p.id), 'found');
  const xp = pl.placesXp(found);
  assert.strictEqual(xp, first.length * pl.PLACE_XP);
  assert.deepStrictEqual(pl.discover(found, store, p.x + 0.5, p.z + 0.5), [], 'a second visit finds nothing new');
  assert.strictEqual(pl.placesXp(found), xp, 'XP once');
  const again = pl.readPlaces(store);
  assert.ok(again.has(p.id), 'kept across a reload');
  assert.strictEqual(gear.learnerOf({}, undefined, pl.placesXp(again)).level.xp, xp, 'the XP counts toward the level');
  assert.strictEqual(gear.learnerOf({}).level.xp, 0);
  // junk in the store is ignored
  store.setItem(pl.PLACES_KEY, '{"a":1}');
  assert.strictEqual(pl.readPlaces(store).size, 0);
  store.setItem(pl.PLACES_KEY, '["nope", 3, "' + p.id + '"]');
  assert.deepStrictEqual([...pl.readPlaces(store)], [p.id]);
  assert.strictEqual(pl.readPlaces(null).size, 0);
});

test('every place is on the walking graph and the learner can walk to it from the avenue', async () => {
  const { findScenario } = await built('src/scenario/discover.js');
  const { resolveScenario } = await built('src/scenario/scenario.js');
  const { keyX, keyZ } = await built('src/core/grid.js');
  const { createRouter } = await built('src/life/people/route.js');
  const { PLACES } = await built('src/school/places.js');
  const { AVENUE_X, MAIN_STREET_Z } = await built('src/school/school-town.js');
  const nav = resolveScenario(findScenario('school-city')).dressing.nav;
  const ok = new Set(['path', 'plaza', 'garden', 'trail', 'grass', 'sand', 'deck']);
  const near = (x, z) => {
    let best = -1, bd = Infinity;
    nav.nodes.forEach((n, i) => {
      if (!ok.has(n.surface)) return;
      const d = Math.hypot(keyX(n.cell) - x, keyZ(n.cell) - z);
      if (d < bd) { bd = d; best = i; }
    });
    return { best, bd };
  };
  const router = createRouter(nav);
  const start = near(AVENUE_X, MAIN_STREET_Z).best;
  // the saved place of a visitor who left on the avenue is still on the graph (hero.ts moves a figure that is 2.5 off)
  assert.ok(near(AVENUE_X + 0.5, MAIN_STREET_Z + 0.5).bd < 2.5);
  for (const p of PLACES) {
    const n = near(p.x, p.z);
    assert.ok(n.bd <= 1.5, p.id + ' is ' + n.bd.toFixed(1) + ' columns from a walkable spot');
    assert.ok(router.find(start, n.best), p.id + ' can be walked to');
  }
});
