'use strict';
// School City in My World's City mode (minest, 2026-12-02): the little person explores (🚶 Walk), and My World's terrain tools
// shape the town's land (⛰ Terrain: little-city/src/minest/landscape.ts) on the 150-column map.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawnSync } = require('node:child_process'), { pathToFileURL } = require('node:url');
const repo = path.resolve(__dirname, '../..'), out = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-explore-'));
test.after(() => fs.rmSync(out, { recursive: true, force: true }));
test.before(() => { const r = spawnSync(process.execPath, ['--no-warnings', path.join(repo, 'tools/little-city/build-static.mjs'), '--modules', '--out', out], { encoding: 'utf8' }); assert.strictEqual(r.status, 0, r.stderr); fs.writeFileSync(path.join(out, 'package.json'), '{"type":"module"}\n'); });
const M = (p) => import(pathToFileURL(path.join(out, p)).href);

test('My World\'s terrain tools on the School City: a ring, more land up to the map\'s edge, Smart terrain; nothing built moves', async () => {
  const { buildScenario } = await M('src/scenario/scenario.js'), L = await M('src/minest/landscape.js'), { islandOf } = await M('src/terrain/land.js');
  const b = buildScenario((await M('scenarios/school-city/school-city.scenario.js')).default), t = b.terrain, w = b.world;
  const land = (x) => { const h = islandOf(x, t).height; let n = 0; for (let i = 0; i < h.length; i++) if (h[i] > 0) n++; return n; };
  const n0 = land(w), keys = [...w.blocks.keys()].sort();
  const ring = L.ringOfLand(w, t); assert.strictEqual(ring.edits.length, 1, 'one edit, one undo'); assert.ok(land(ring.world) > n0, 'a ring of new land');
  const more = L.doubleTheLand(w, t); assert.strictEqual(more.edits.length, 1); assert.ok(land(more.world) > land(ring.world), 'more land: ' + n0 + ' → ' + land(more.world));
  for (const x of [ring.world, more.world]) assert.deepStrictEqual([...x.blocks.keys()].sort(), keys, 'what is built stays where it is');
  const sm = L.smartTerrain(more.world, t, 7), h0 = islandOf(more.world, t).height, h1 = islandOf(sm.world, t).height;
  let up = 0, water = 0; for (let i = 0; i < h0.length; i++) { if (h1[i] > h0[i]) up++; if (h1[i] === 0 && h0[i] > 0) water++; }
  assert.ok(up > 20 && water > 5, 'hills and water: ' + up + ' up, ' + water + ' water');
  assert.deepStrictEqual([...sm.world.blocks.keys()].sort(), keys, 'Smart terrain keeps clear of what is built');
});

test('City mode has 🚶 Walk and ⛰ Terrain; the town answers them', () => {
  const cm = fs.readFileSync(path.join(repo, 'tools/city-mode/city-mode.js'), 'utf8'), ck = fs.readFileSync(path.join(repo, 'little-city/src/ui/console-keys.ts'), 'utf8');
  for (const k of ["key('walk'", "data-ct=\"hw:follow\"", "data-ct=\"hw:here\"", "data-ct=\"hw:find\"", "key('land'", "'tp:ring'", "'tp:double'", "'tp:smart'", "'tp:again'"]) assert.ok(cm.includes(k), k);
  for (const k of ['hero: (a) =>', 'terrain: (a) =>', 'setWalking', "sendConsole('building', b)", 'placeAt']) assert.ok(ck.includes(k), k);
  assert.match(fs.readFileSync(path.join(repo, 'little-city/src/ui/school/hero/hero.ts'), 'utf8'), /placeAt\(x, z\) \{/);
  for (const page of ['iPhoneDuo.html', 'index.html', 'iphone.html']) assert.ok(fs.readFileSync(path.join(repo, page), 'utf8').includes("data-ct=\"hw:here\""), page + ' has the current City mode');
});
