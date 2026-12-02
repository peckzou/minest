'use strict';
// The backpack's models in the little city: every packed model is whole, stands at a size a town can hold, moves as its kind does;
// what is set out is in the way, can be turned and undone, and what cannot stand is refused.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawnSync } = require('node:child_process'), { pathToFileURL } = require('node:url');
const repo = path.resolve(__dirname, '../..'), out = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-mod-')), dir = path.join(repo, 'school-city/models');
test.after(() => fs.rmSync(out, { recursive: true, force: true }));
test.before(() => { const r = spawnSync(process.execPath, ['--no-warnings', path.join(repo, 'tools/little-city/build-static.mjs'), '--modules', '--out', out], { encoding: 'utf8' }); assert.strictEqual(r.status, 0, r.stderr); fs.writeFileSync(path.join(out, 'package.json'), '{"type":"module"}\n'); });
const M = (p) => import(pathToFileURL(path.join(out, 'src', p)).href), list = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).list;

test('every model of the Index is here, whole, light enough and with a picture', async () => {
  const { readModel, modelScale, modelCells } = await M('minest/models.js'); const n = {}; for (const m of list) n[m.k] = (n[m.k] || 0) + 1;
  assert.deepStrictEqual(n, { building: 240, object: 370, diorama: 192, subisland: 110, world: 126, center: 8, fixture: 71 }); assert.strictEqual(new Set(list.map((m) => m.id)).size, list.length);
  let bytes = 0; for (const m of list) { const b = fs.readFileSync(path.join(dir, m.id + '.bin')), g = readModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), m.id); bytes += b.length; assert.ok(g.position.length > 0 && g.position.length % 9 === 0, m.id); for (const a of [g.position, g.normal]) for (let i = 0; i < a.length; i++) assert.ok(Number.isFinite(a[i]), m.id); assert.ok(g.position.length / 9 <= 3000, m.id + ' ' + g.position.length / 9); assert.ok(!g.inkId.includes(0), m.id);
    const k = modelScale(m), [w, d] = modelCells(m, 1, 0); assert.ok(k > 0 && w <= 5 && d <= 5 && m.d[1] * k < 7, m.id); }
  assert.ok(bytes < 8e6, String(bytes)); for (let i = 0; i * 100 < list.length; i++) assert.ok(fs.statSync(path.join(dir, 'sheets', i + '.webp')).size > 5000);
  assert.deepStrictEqual(fs.readdirSync(dir).filter((f) => f.endsWith('.bin')).length, list.length);
});
test('a broken model is refused, not drawn', async () => {
  const { readModel } = await M('minest/models.js'); const b = fs.readFileSync(path.join(dir, list[0].id + '.bin')), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); assert.throws(() => readModel(ab.slice(0, ab.byteLength - 4), 'x'), /not whole/);
});
test('what moves, moves; every effect comes and goes; most of the models have something alive about them', async () => {
  const { motionOf, movePose, fxPose, PIECES } = await M('minest/motions.js'); const n = {}, air = (s) => ({ strength: .5 + .4 * Math.sin(s), dirX: Math.cos(s), dirZ: Math.sin(s) });
  for (const m of list) { const a = motionOf(m); n[a.move] = (n[a.move] || 0) + 1; for (const f of a.fx) n[f] = (n[f] || 0) + 1; if (['subisland', 'world', 'center'].includes(m.k)) assert.strictEqual(a.move, 'bob'); if (m.k === 'building') assert.strictEqual(a.move, null, m.n); }
  for (const k of ['bob', 'spin', 'sway', 'rock', 'drive', 'sail', 'fly', 'hop', 'beat', 'tick', 'shake', 'smoke', 'steam', 'spark', 'water', 'glint', 'beacon']) assert.ok(n[k] > 0, k + ' is used: ' + JSON.stringify(n)); console.log(JSON.stringify(n));
  for (const k of ['bob', 'spin', 'sway', 'rock', 'hop', 'beat', 'tick', 'shake']) { const seen = new Set(); for (let s = 0; s < 9; s += .083) { const p = movePose(k, s, .4, air(s)); for (const v of p) assert.ok(Number.isFinite(v)); seen.add(Array.from(p, (v) => v.toFixed(4)).join()); } assert.ok(seen.size > 1, k); }
  for (const f of Object.keys(PIECES)) { const seen = new Set(); for (let i = 0; i < PIECES[f]; i++) for (let s = 0; s < 9; s += .083) { const q = fxPose(f, i, s, .4, 1, 1, air(s), s > 4); if (q) for (const v of Object.values(q)) assert.ok(Number.isFinite(v), f); seen.add(JSON.stringify(q)); } assert.ok(seen.size > 2, f); }
});
test('set out, in the way, turned, undone, kept and read back', async () => {
  const D = await M('minest/decor.js'), { flatTerrain } = await M('scenario/scenario.js'), { emptyWorld, applyEdit } = await M('world/world.js'), { key, SIZE_X } = await M('core/grid.js'), { resolveShape, resolveDressing } = await M('resolve/index.js');
  const info = new Map(list.map((m) => [m.id, m])), t = flatTerrain(3); let w = emptyWorld(3, 1), told = 0; const tower = list.find((m) => /Eiffel/.test(m.n) && m.k === 'building').id, cup = list.find((m) => m.k === 'object').id;
  const handle = () => ({ setMatrix() {}, setParams() {}, setVisible() {}, release() {} }), d = D.createDecor({ world: () => w, terrain: () => t, spawn: handle, piece: handle, wind: () => ({ dirX: 1, dirZ: 0, strength: .5 }), night: () => false, landed() {}, mesh: async () => ({ body: {}, wheel: null }), info: (id) => info.get(id), moved() {}, changed: () => told++ });
  assert.strictEqual(await d.add(tower, 20, 1, 20), 'ok'); assert.strictEqual(await d.add(cup, 20, 1, 20), 'taken'); assert.strictEqual(await d.add(cup, 1, 0, 1), 'ok', 'on the sea'); assert.strictEqual(await d.add(cup, 30, 2, 30), 'level'); assert.strictEqual(await d.add('nothing', 30, 1, 30), 'missing'); assert.notStrictEqual(await d.add(tower, SIZE_X - 1, 1, SIZE_X - 1), 'ok', 'over the edge');
  assert.ok(D.occupied.size >= 9); const c = [...D.occupied][0]; assert.ok(D.decorRefuses({ type: 'placeBlock', cell: c, kind: 'house', color: 0, from: null })); assert.ok(!D.decorRefuses({ type: 'placeBlock', cell: key(40, 1, 40), kind: 'house', color: 0, from: null }));
  const nav = resolveDressing(resolveShape(w, t)).nav; assert.ok(!nav.nodes.some((n) => D.occupied.has(n.cell)), 'people go round it');
  w = applyEdit(w, t, { type: 'placeBlock', cell: key(26, 1, 26), kind: 'house', color: 0, from: null }); assert.strictEqual(await d.add(cup, 26, 1, 26), 'taken');
  const n = d.list[0].n; assert.strictEqual(d.change(n, { r: 2 }), 'ok'); assert.strictEqual(d.change(n, { s: .5 }), 'ok'); const rows = d.rows(); assert.strictEqual(d.list.length, 2); d.remove(n); assert.strictEqual(d.list.length, 1); assert.ok(d.undo()); assert.deepStrictEqual(d.rows(), rows); assert.ok(d.redo()); assert.ok(d.undo()); assert.ok(told > 5);
  const e = D.createDecor({ world: () => w, terrain: () => t, spawn: handle, piece: handle, wind: () => ({ dirX: 1, dirZ: 0, strength: .5 }), night: () => false, landed() {}, mesh: async () => ({ body: {}, wheel: null }), info: (id) => info.get(id), moved() {}, changed() {} }); e.load([...rows, ['nothing', 1, 1, 1, 0, 1], [tower, 'x'], 7]); assert.deepStrictEqual(e.rows(), rows);
  assert.strictEqual(e.at({ origin: [20.5, 30, 20.5], dir: [0, -1, 0] }), e.list[0].n); assert.strictEqual(e.at({ origin: [40.5, 30, 40.5], dir: [0, -1, 0] }), null); e.hide(true); assert.strictEqual(D.occupied.size, 0); e.hide(false); e.clear(); assert.strictEqual(D.occupied.size, 0);
});

test('what goes about stays where it may go: wheels on paths, boats on water; a balloon goes up and round and comes back', async () => {
  const T = await M('minest/travel.js'), { flatTerrain } = await M('scenario/scenario.js'), { emptyWorld, applyEdit } = await M('world/world.js'), { key, columnIndex } = await M('core/grid.js');
  const t = flatTerrain(3); let w = emptyWorld(3, 1); const at = (x, z, level, r = .3) => ({ x: x + .5, y: level, z: z + .5, yaw: 0, t: 0, r, to: null, from: null, home: [x + .5, level, z + .5], level });
  const ground = t.height[columnIndex(20, 20)]; for (let i = 0; i < 6; i++) w = applyEdit(w, t, { type: 'placeFloor', cell: key(20 + i, ground, 20), floor: 'path' });
  const none = new Set(); assert.ok(T.drivable(w, t, none, 22, ground, 20), 'a path can be driven on'); assert.ok(!T.drivable(w, t, none, 22, ground, 21));
  const car = at(20, 20, ground); let far = 0; for (let i = 0; i < 900; i++) { T.stepTraveller(car, 'drive', .083, w, t, none); far = Math.max(far, car.x); assert.ok(T.drivable(w, t, none, Math.floor(car.x), ground, Math.floor(car.z)), car.x + ',' + car.z); } assert.ok(far > 24, 'to the end of the road: ' + far);
  const lost = at(40, 40, ground), was = [lost.x, lost.z]; for (let i = 0; i < 100; i++) T.stepTraveller(lost, 'drive', .083, w, t, none); assert.deepStrictEqual([lost.x, lost.z], was, 'no road: it waits');
  const ashore = at(20, 20, ground), y = ashore.y; for (let i = 0; i < 100; i++) T.stepTraveller(ashore, 'sail', .083, w, t, none); assert.strictEqual(ashore.y, y, 'a boat ashore stays');
  const sea = { height: t.height.map(() => 0) }, boat = at(20, 20, 0); let went = 0; for (let i = 0; i < 1500; i++) { T.stepTraveller(boat, 'sail', .083, w, sea, none); went = Math.max(went, Math.hypot(boat.x - 20.5, boat.z - 20.5)); } assert.ok(went > 1.5 && went < 11, 'it cruises near home: ' + went);
  const b = at(20, 20, 1); let last = [b.x, b.y, b.z], top = 0, jump = 0; for (let i = 0; i < 1500; i++) { T.stepTraveller(b, 'fly', .083, w, t, none); jump = Math.max(jump, Math.hypot(b.x - last[0], b.y - last[1], b.z - last[2])); last = [b.x, b.y, b.z]; top = Math.max(top, b.y); } assert.ok(top > 3.5 && jump < .6, top + ' ' + jump);
});
