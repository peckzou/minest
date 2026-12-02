'use strict';
// Shared by buildings*.test.cjs. The release runner (tools/release/check.mjs) runs every *.test.cjs as its own process and kills it
// after 30 s, and the two heaviest checks of My World's buildings take over a minute each on the 150 x 150 island. So each of them is
// split into parts, one file per part: buildings-recipes-<k>.test.cjs and buildings-scenarios-<k>.test.cjs each check every n-th
// item, and the parts together check all of them. Every file builds the little city once for itself.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawnSync } = require('node:child_process'), { pathToFileURL } = require('node:url');
const repo = path.resolve(__dirname, '../..');

/** Builds little-city/src into a temporary folder for this file and returns M, which imports a module from it (M.out is the folder). */
function setup() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-bld-'));
  test.after(() => fs.rmSync(out, { recursive: true, force: true }));
  test.before(() => { const r = spawnSync(process.execPath, ['--no-warnings', path.join(repo, 'tools/little-city/build-static.mjs'), '--modules', '--out', out], { encoding: 'utf8' }); assert.strictEqual(r.status, 0, r.stderr); fs.writeFileSync(path.join(out, 'package.json'), '{"type":"module"}\n'); });
  const M = (p) => import(pathToFileURL(path.join(out, 'src', p)).href);
  M.out = out; return M;
}

/** The bigger maps (84 x 84, then 150 x 150) left a few upstream scenarios that cannot be built at all: they place things at fixed
    coordinates on a generated island, and the island is not there any more (a dock or stairs inside the ground, a floor on water, no
    ground to shape, no site for a bridge). Those are named and passed over; the rest are checked. */
const UNBUILT = /inside the ground|no ground to shape|cannot go on water|needs firm ground|no crossing or pier site/;
const UNBUILT_SCENARIOS = ['everything', 'land-hill-street', 'land-moat-castle', 'land-river-bridge', 'look-terrain2-river-town', 'seasons'];
const tryBuild = (f, skipped, name) => { try { return f(); } catch (e) { if (!UNBUILT.test(e.message)) throw e; skipped.push(name); return null; } };

/** Part k of n of a list (k from 0): every n-th item, so the n parts together are the whole list. */
const part = (list, k, n) => list.filter((_, i) => i % n === k);

/** Part k of n of the Almanac check: every recipe, upstream ones too, makes the building it promises. Every recipe builds today, so
    none may be passed over (the single-file check allowed up to three upstream ones in all, which one part cannot count). */
function recipes(k, n) {
  const M = setup();
  test(`every Almanac recipe, upstream ones too, makes the building it promises (part ${k + 1} of ${n})`, async () => {
    const { ENTRIES, guideScenario } = await M('guide/entries.js'), { contentsOf, holds } = await M('guide/proof.js'), { resolveScenario } = await M('scenario/scenario.js');
    const all = ENTRIES.flatMap((e) => [undefined, ...(e.also ?? []).map((_, i) => i)].map((also) => [e, also])); assert.ok(all.length >= 150, String(all.length));
    const skipped = []; for (const [e, also] of part(all, k, n)) { const r = tryBuild(() => resolveScenario(guideScenario(e, also)), skipped, e.id); if (!r) continue; const t = contentsOf(r.shape, r.dressing); assert.strictEqual(holds(e.proof, t), true, e.id + ' made ' + [...t.roles]); }
    assert.deepStrictEqual(skipped, [], 'not built: ' + skipped.join());
  });
}

/** Part k of n of the game's scenarios (the default export of every scenarios/**.scenario.js, sorted by file). Only that part is loaded:
    importing all 319 at once (little-city's scenario/discover.js) takes about 45 s, as many lay out their island when imported. */
async function scenariosOf(M, k, n) {
  const files = fs.readdirSync(path.join(M.out, 'scenarios'), { recursive: true }).filter((f) => f.endsWith('.scenario.js')).sort();
  assert.ok(files.length >= 300, String(files.length)); assert.ok(files.includes(path.join('rules', 'tall.scenario.js')), 'tall');
  return Promise.all(part(files, k, n).map(async (f) => { const s = (await import(pathToFileURL(path.join(M.out, 'scenarios', f)).href)).default; assert.ok(s?.name, f + ' exports no scenario'); return s; }));
}

/** Part k of n of the check that no other building in any of the game's scenarios changes, but the ten-storey houses of 'tall'. */
function scenarios(k, n) {
  const M = setup();
  test(`no other building in any of the game's scenarios changes, but the ten-storey houses (part ${k + 1} of ${n})`, async () => {
    const { buildScenario } = await M('scenario/scenario.js'), { allRules } = await M('resolve/engine/discover.js'), { resolveShape } = await M('resolve/index.js');
    const all = allRules(), without = all.filter((r) => !/^N0[123]\./.test(r.id)); assert.strictEqual(all.length - without.length, 3); const changed = [];
    const list = await scenariosOf(M, k, n), hasTall = list.some((s) => s.name === 'tall');
    const skipped = []; for (const scenario of list) { const b = tryBuild(() => buildScenario(scenario), skipped, scenario.name); if (!b) continue; const own = scenario.rules ?? [], x = resolveShape(b.world, b.terrain, { rules: [...without, ...own] }), y = resolveShape(b.world, b.terrain, { rules: [...all, ...own] }); for (const [id, { role }] of y.roles) { const was = x.roles.get(id)?.role; if (was !== role) changed.push(scenario.name + ' ' + was + '→' + role); } }
    // grown-castle replays a saved town on a generated island: on the 150 x 150 island the starting trees happen to stand six round its watchtower
    // (a Minest pagoda). That follows from the island, not from the rules.
    const incidental = (c) => c === 'grown-castle watchtower→pagoda'; changed.splice(0, changed.length, ...changed.filter((c) => !incidental(c)));
    assert.deepStrictEqual([...new Set(changed.map((c) => c.split('→')[1]))], hasTall ? ['skyscraper'] : [], changed.join()); assert.ok(changed.every((c) => c.startsWith('tall ')), changed.join());
    assert.ok(skipped.every((s) => UNBUILT_SCENARIOS.includes(s)), 'not built: ' + skipped.join());
  });
}

module.exports = { repo, setup, recipes, scenarios, RECIPE_PARTS: 4, SCENARIO_PARTS: 8 };
