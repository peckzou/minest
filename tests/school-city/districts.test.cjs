'use strict';
// The districts of the School City (little-city/src/school/school-districts.ts): every facility the town promises is in
// the resolved plan, on level ground, and the trees cover the whole town. Runs the built modules in school-city/.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);
const S = 150;

let resolved;
async function resolve() {
  if (resolved) return resolved;
  const { findScenario } = await built('src/scenario/discover.js');
  const { resolveScenario } = await built('src/scenario/scenario.js');
  const { islandOf } = await built('src/terrain/land.js');
  const r = resolveScenario(findScenario('school-city'));
  resolved = { r, ground: islandOf(r.world, r.terrain).height, roles: [...r.shape.roles.values()].map((v) => v.role) };
  return resolved;
}
const count = (roles, ...names) => roles.filter((v) => names.includes(v)).length;
const inRect = (x, z, r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
const at = (cell) => [cell & 255, (cell >> 8) & 255];

test('the resolved town has its parks, gardens, ponds, fields, orchards, viewpoints and civic places', async () => {
  const { r, roles } = await resolve();
  const d = await built('src/school/school-districts.js');
  assert.ok(count(roles, 'park-lawn') >= 3, 'parks');
  assert.ok(count(roles, 'flower-garden') >= 3, 'flower gardens');
  assert.ok(count(roles, 'reed-bed') >= 2, 'ponds (reed beds)');
  assert.ok(d.DISTRICT_WATER.length >= 30, 'the lake, the cove and the lagoon are dug');
  assert.ok(count(roles, 'football-pitch', 'basketball-court', 'tennis-court') >= 1, 'a field to play on');
  assert.ok(count(roles, 'pier', 'boardwalk') >= 2, 'a pier and a boardwalk');
  assert.ok(count(roles, 'stone-bridge') >= 1, 'a stone bridge');
  assert.ok(count(roles, 'tiered-fountain') >= 1, 'a fountain');
  assert.ok(count(roles, 'clock-tower') >= 1, 'a clock tower');
  assert.ok(count(roles, 'observatory') >= 1, 'an observatory');
  assert.ok(count(roles, 'windmill') >= 1, 'a windmill');
  assert.ok(count(roles, 'wheat-field') >= 1, 'a wheat field');
  assert.ok(count(roles, 'greenhouse') >= 3, 'three glasshouses');
  assert.ok(count(roles, 'bandstand') >= 1, 'a bandstand');
  assert.ok(count(roles, 'obelisk') >= 1, 'a memorial obelisk');
  // viewpoints: two belvederes (terraces with citrus pots and a pergola) and the observatory's summit
  const mine = (rule) => r.dressing.props.filter((p) => p.rule === rule);
  assert.ok(mine('U23.belvedere').filter((p) => p.type === 'pergola').length >= 2, 'two belvederes');
  // an orchard: beehives and mown sward inside the orchard districts
  const orchards = d.DISTRICTS.filter((x) => x.id === 'orchard-hill' || x.id === 'windmill');
  const hives = mine('U18.orchard').filter((p) => 'cell' in p.at && orchards.some((o) => inRect(...at(p.at.cell), o.rect)));
  assert.ok(hives.length >= 1, 'an orchard in the districts');
});

test('every district has an English name, a place on the island and no building of a school in it', async () => {
  const d = await built('src/school/school-districts.js');
  const town = await built('src/school/school-town.js');
  const ids = new Set();
  for (const x of d.DISTRICTS) {
    assert.ok(x.en && x.zh && x.facilities.length > 0, x.id);
    assert.ok(!ids.has(x.id), 'unique ' + x.id);
    ids.add(x.id);
    for (const s of [...town.UNI_SLOTS, ...town.HIGH_SLOTS, ...town.PRIMARY_SLOTS, town.KINDER_SLOT, town.CHAPEL_SLOT, town.LIGHTHOUSE_SLOT]) {
      const apart = x.rect.x1 < s.x || x.rect.x0 >= s.x + s.w || x.rect.z1 < s.z || x.rect.z0 >= s.z + s.d;
      assert.ok(apart, x.id + ' does not overlap a school building');
    }
  }
  assert.ok(d.DISTRICTS.length >= 10, 'at least ten districts');
});

test('every facility of DISTRICT_THINGS is in the built world', async () => {
  const { r } = await resolve();
  const d = await built('src/school/school-districts.js');
  const built_ = new Set();
  for (const cell of r.world.blocks.keys()) built_.add(at(cell).join());
  const missing = d.DISTRICT_THINGS.filter((t) => t.kind !== 'tree' && !d.thingCells(t).some(([x, z]) => built_.has(x + ',' + z)));
  assert.deepStrictEqual(missing, [], 'facilities that failed to build: ' + JSON.stringify(missing));
});

test('facilities stand on level ground and decks lie level with the shore', async () => {
  const { ground } = await resolve();
  const d = await built('src/school/school-districts.js');
  for (const t of d.DISTRICT_THINGS) {
    if (t.kind === 'dock' || t.kind === 'arch') {
      assert.strictEqual(ground[t.x + t.z * S], 0, t.kind + ' over water at ' + t.x + ',' + t.z);
      continue;
    }
    if (t.kind === 'tree') continue;
    const levels = new Set(d.thingCells(t).map(([x, z]) => ground[x + z * S]));
    assert.ok(levels.size === 1 && !levels.has(0), t.kind + ' at ' + t.x0 + t.x + ' stands on one level of land: ' + [...levels]);
  }
  // the shore of the lake is one level, the same as the decks' land
  const lot = d.LAKESIDE_LOT;
  const shore = new Set();
  for (let z = lot.z0; z <= lot.z1; z++) for (let x = lot.x0; x <= lot.x1; x++) if (ground[x + z * S] >= 1) shore.add(ground[x + z * S]);
  assert.deepStrictEqual([...shore], [1], 'the lakeside is one level');
  // the observatory is on the highest column of the island
  let top = 0;
  for (let i = 0; i < S * S; i++) top = Math.max(top, ground[i]);
  assert.strictEqual(ground[d.SUMMIT[0] + d.SUMMIT[1] * S], top, 'the summit is the highest level');
});

test('trees stand in all four quarters of the town and in every region', async () => {
  const { r } = await resolve();
  const town = await built('src/school/school-town.js');
  const A = town.TOWN_AREA;
  const mx = (A.x0 + A.x1) / 2, mz = (A.z0 + A.z1) / 2;
  const quarter = [0, 0, 0, 0];
  const regions = new Set();
  for (const [cell, b] of r.world.blocks) {
    if (b.kind !== 'tree') continue;
    const [x, z] = at(cell);
    if (x < A.x0 || x > A.x1 || z < A.z0 || z > A.z1) continue;
    quarter[(x > mx ? 1 : 0) + (z > mz ? 2 : 0)]++;
    regions.add(Math.floor((x - A.x0) / ((A.x1 - A.x0 + 1) / 6)) + 6 * Math.floor((z - A.z0) / ((A.z1 - A.z0 + 1) / 4)));
  }
  for (const n of quarter) assert.ok(n >= 40, 'at least 40 trees in each quarter: ' + quarter.join());
  assert.ok(regions.size >= 20, 'trees in at least 20 of 24 regions: ' + regions.size);
});

test('the opening camera looks at the middle of the town, not the whole island', async () => {
  const { r } = await resolve();
  assert.ok(r.cameras[0].zoom >= 1.4, 'the first camera is closer than the island view');
  assert.ok(r.cameras.some((c) => c.name === 'town' && c.zoom < 1.2), 'the island view is still there');
  assert.ok(r.cameras.length >= 6);
});
