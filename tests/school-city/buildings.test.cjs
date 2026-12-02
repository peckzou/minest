'use strict';
// My World's buildings in the little city (little-city/src/minest): looks, pictures, Auto blocks, coats, moving pieces and clips.
// The Almanac recipes, the other scenarios and the blueprints are in buildings-recipes-*, buildings-scenarios-* and
// buildings-blueprints (the release runner gives each file 30 s).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { repo, setup } = require('./buildings-shared.js');
const M = setup();

test('each of the sixteen has its look, its picture, its collection stamp, Chinese words and a room name', async () => {
  const { BUILDINGS, NATIVE } = await M('minest/buildings.js'), { ENTRIES, guideScenario } = await M('guide/entries.js'), { COLLECTION } = await M('guide/collection.js'), { resolveScenario } = await M('scenario/scenario.js');
  const zh = JSON.parse(fs.readFileSync(path.join(repo, 'little-city/src/i18n/locales/zh.json'), 'utf8')), C = require('../../tools/city-mode/city-mode.js');
  assert.strictEqual(BUILDINGS.length, 16);
  for (const b of BUILDINGS) {
    const e = ENTRIES.find((x) => x.id === b.id), r = resolveScenario(guideScenario(e)), id = [...r.shape.roles].find(([, v]) => v.role === b.id)[0];
    const worn = (r.shape.featuresByStructure.get(id) ?? []).filter((f) => f.type.startsWith('mw-')).map((f) => f.type);
    if (b.front) assert.ok(worn.includes('mw-front'), b.id + ' front'); if (b.roof) assert.ok(worn.includes('mw-roof'), b.id + ' roof'); assert.ok(worn.length, b.id);
    assert.ok(fs.existsSync(path.join(repo, 'school-city/guide', b.id + '.webp')), b.id + ' picture'); assert.ok(COLLECTION.some((x) => x.id === b.id), b.id);
    assert.strictEqual(zh[b.name], b.zh); assert.strictEqual(zh[b.how], b.howZh); assert.strictEqual(C.roomName({ role: b.id, kind: b.kind }, true), b.zh);
  }
  for (const [k, id] of Object.entries(NATIVE)) assert.ok(ENTRIES.some((e) => e.id === id), k + ' → ' + id);
  const seen = BUILDINGS.flatMap((b) => b.mw); assert.strictEqual(new Set(seen).size, seen.length, 'one building per kind'); for (const k of seen) assert.ok(!(k in NATIVE), k);
});
test('Auto blocks make them too', async () => {
  const { scenario, resolveScenario } = await M('scenario/scenario.js');
  const roles = (build) => [...resolveScenario(scenario({ name: 'auto-test', seed: 5, terrain: 'flat', about: '', build })).shape.roles.values()].map((r) => r.role);
  assert.ok(roles((b) => { b.auto(18, 18, { w: 4, d: 2, floors: 2 }); for (const x of [18, 19, 21]) b.put('pillar', x, 20); }).includes('museum'));
  assert.ok(roles((b) => { b.auto(18, 18, { w: 3, d: 2, floors: 2 }); b.put('marble', 17, 19).put('marble', 21, 19); }).includes('library'));
  assert.ok(roles((b) => { b.auto(18, 18, { w: 4, d: 2 }); b.put('fountain', 18, 20).put('fountain', 21, 20); }).includes('aquarium'));
});
test('Original leaves upstream\'s rules only, and the coats leave its look as it was', async () => {
  const { isMinestRule } = await M('minest/original.js'), { allRules } = await M('resolve/engine/discover.js'), { COATS, setCoat, coat } = await M('style/coats.js'), { LOOK } = await M('style/look.js');
  assert.deepStrictEqual(allRules().map((r) => r.id).filter(isMinestRule).sort(), ['N01.minest-roles', 'N02.minest-fronts', 'N03.minest-movers', 'R-S01.university', 'R-S02.high-school', 'R-S03.primary-school', 'R-S04.kindergarten', 'S10.school-fronts']);
  assert.ok(allRules().some((r) => r.id === 'R-S01.stall'));
  const was = JSON.stringify(LOOK); for (const c of COATS) { setCoat(c.id); assert.strictEqual(coat().id, c.id); if (c.id !== 'original') assert.notStrictEqual(JSON.stringify(LOOK), was, c.id); assert.match(c.css, /^[a-z0-9 ().-]*$/i); for (const k of Object.keys(c.look)) assert.ok(k in LOOK, k); }
  setCoat('nothing'); assert.strictEqual(coat().id, 'original'); assert.strictEqual(JSON.stringify(LOOK), was);
});
test('every moving piece has its actor in the town, hangs where it can be found, and moves', async () => {
  const { CARRIES, MOVERS } = await M('parts/minest/movers.part.js'), { pose } = await M('life/minest/movers.behaviour.js'), { BUILDINGS } = await M('minest/buildings.js'), { ENTRIES, guideScenario } = await M('guide/entries.js'), { resolveScenario } = await M('scenario/scenario.js');
  const all = new Set(Object.values(CARRIES).flat()), met = new Set(); for (const n of all) assert.ok(MOVERS[n], n); assert.deepStrictEqual(Object.keys(MOVERS).filter((n) => !all.has(n)), []);
  for (const b of BUILDINGS) { const r = resolveScenario(guideScenario(ENTRIES.find((e) => e.id === b.id))), mine = r.dressing.actors.filter((a) => a.type === 'mw-mover'); assert.ok(mine.length, b.id + ' has nothing that moves'); for (const a of mine) met.add(a.params.piece); }
  assert.deepStrictEqual([...all].filter((n) => !met.has(n)), []);
  const at = (s) => ({ s, r: 0.3, x: 1, z: 1, yaw: 0.5, signals: { wind: () => ({ strength: 0.5 + 0.4 * Math.sin(s), dirX: Math.cos(s / 3), dirZ: Math.sin(s / 3) }), time: { seconds: s, phase: (s / 60) % 1, isDay: true } } });
  for (const n of all) { const seen = new Set(); for (let s = 0; s < 16; s += 0.25) { const m = pose(n, at(s)); if (m) for (const v of m) assert.ok(Number.isFinite(v), n); seen.add(m ? Array.from(m, (v) => v.toFixed(3)).join() : 'hidden'); } assert.ok(seen.size > 1, n + ' stands still'); }
});
test('each of the twenty has its clip of being built, in both forms', async () => {
  const { ENTRIES } = await M('guide/entries.js'); const own = ENTRIES.filter((e) => e.group === 'my-world' || e.group === 'schools'); assert.strictEqual(own.length, 20);
  for (const e of own) for (const x of ['webm', 'mp4']) { const f = path.join(repo, 'school-city/guide/clips', e.id + '.' + x); assert.ok(fs.existsSync(f) && fs.statSync(f).size > 20000, e.id + '.' + x); }
});
test('the School City ink survives setCoat; without it a coat leaves the defaults', async () => {
  const { COATS, setCoat, setBaseLook } = await M('style/coats.js'), { LOOK } = await M('style/look.js');
  for (const c of COATS) assert.ok(!('inkOverview' in c.look) && !('inkOverviewStrength' in c.look), c.id);
  setCoat(null); assert.strictEqual(LOOK.inkOverview, 1); assert.strictEqual(LOOK.inkOverviewStrength, 1);
  setBaseLook('inkOverview', 0.55); setBaseLook('inkOverviewStrength', 0.7);
  for (const id of [null, 'pocket', 'ink', 'original']) { setCoat(id); assert.strictEqual(LOOK.inkOverview, 0.55, String(id)); assert.strictEqual(LOOK.inkOverviewStrength, 0.7, String(id)); }
  setBaseLook('inkOverview', 1); setBaseLook('inkOverviewStrength', 1); setCoat(null);
});
