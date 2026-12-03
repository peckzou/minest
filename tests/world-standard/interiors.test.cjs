'use strict';
/* The interior worlds on the Santorini standard (alpchalet, admont, trinity, study): the Alpine building editor round trip over the real
   generated valley, the registries of the mesh worlds, the undo / redo code of what the user places, and that the pages carry it all. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SRC = read('tools/myworld/voxel-shell/buildings.js');

function storageStub() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; }
function loadEditor(store) {   // the editor on its own window object, as the Alpine runtime runs it
  const win = { localStorage: store, __bldManual: true, parent: null }; win.window = win;
  vm.runInNewContext('var document;' + SRC.replace("var root = typeof window !== 'undefined' ? window : globalThis;", 'var root = window;').replace("var me = typeof document !== 'undefined' ? document.currentScript : null;", 'var me = null;'),
    { window: win, JSON, Math, Object, Array, Uint8Array, Date, console, setInterval() { return 0; }, clearInterval() {} });
  assert.ok(win.MinestWorldBld); return win.MinestWorldBld;
}
const hash = (w) => { const h = crypto.createHash('md5'); h.update(Buffer.from(w.blocks.buffer, w.blocks.byteOffset, w.blocks.length)); h.update(Buffer.from(w.cols.buffer, w.cols.byteOffset, w.cols.length)); h.update(JSON.stringify([w.buildings, w.lamps, w.seats, w.doors, w.landmarks, w.chimneys, w.flags])); return h.digest('hex'); };
const engine = (w) => ({ world: w, player: { pos: { x: 100, y: 50, z: 100 } }, markDirty() {} });
const alp = () => require(path.join(ROOT, 'alpine-world/world.js')).create(1291);

test('alpine registers 12 buildings with stable ids, a door and bounds that hold the porch and roof', () => {
  const w = alp(), b = w.buildings;
  assert.strictEqual(b.length, 12);
  assert.strictEqual(new Set(b.map((x) => x.id)).size, 12);
  b.forEach((x) => { assert.ok(/^a\d+$/.test(x.id) && x.kind && x.name && x.floors >= 1 && x.enter && x.movable); assert.strictEqual(x.door.length, 3); assert.ok(x.door[0] >= x.x0 && x.door[0] <= x.x1 && x.door[2] >= x.z0 && x.door[2] <= x.z1); });
  assert.deepStrictEqual(alp().buildings.map((x) => [x.id, x.x0, x.z1]), b.map((x) => [x.id, x.x0, x.z1]), 'deterministic');
});

test('alpine: move, rotate, delete, restore, undo, redo, reset, restore round trip and replay', () => {
  const store = storageStub(), w = alp(), api = loadEditor(store), h0 = hash(w);
  api.bind(engine(w), 'alpchalet'); assert.strictEqual(hash(w), h0, 'nothing saved changes nothing');
  let bid = null;
  for (const b of api.list()) { api.select(b.id); if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some((d) => api.move(d[0], d[1]))) { bid = b.id; break; } }
  assert.ok(bid); const moved = hash(w); assert.notStrictEqual(moved, h0);
  assert.ok(store.m['minest.world.alpchalet.bld.v1'], 'autosaved');
  api.undo(); assert.strictEqual(hash(w), h0); api.redo(); assert.strictEqual(hash(w), moved);
  const w2 = alp(), api2 = loadEditor(store); api2.bind(engine(w2), 'alpchalet'); assert.strictEqual(hash(w2), moved, 'replayed on load');
  api.select(bid); const rot = api.rotate(), afterRot = hash(w); if (!rot) assert.strictEqual(afterRot, moved);
  assert.ok(api.remove()); assert.ok(w.buildings.find((x) => x.id === bid).gone); assert.strictEqual(api.count(), 11);
  assert.ok(api.restoreOne()); assert.strictEqual(hash(w), afterRot, 'restore brings it back exactly');
  const before = hash(w); assert.ok(api.reset()); assert.strictEqual(hash(w), h0); assert.ok(api.restore()); assert.strictEqual(hash(w), before);
  let n = 0; while (api.canUndo()) { api.undo(); n++; } assert.strictEqual(hash(w), h0); assert.ok(n >= 3);
});

test('alpine: a deleted building takes its roof, porch, door and lamps with it; its door leaves the near() list', () => {
  const w = alp(), api = loadEditor(storageStub()); api.bind(engine(w), 'alpchalet');
  const b = w.buildings[0], d = b.door.slice(), live = (box) => { let n = 0; for (let y = box.y; y < box.y + 40; y++) for (let z = box.z0; z <= box.z1; z++) for (let x = box.x0; x <= box.x1; x++) if (w.blocks[w.idx(x, y, z)]) n++; return n; };
  const box = { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y: b.y + 1 };
  assert.ok(live(box) > 300); assert.ok(api.near(d[0] + 0.5, d[1], d[2] + 0.5, 3));
  api.select(b.id); assert.ok(api.remove()); assert.strictEqual(live(box), 0, 'nothing of it is left above its foundation');
  assert.strictEqual(api.near(d[0] + 0.5, d[1], d[2] + 0.5, 3), null);
  assert.ok(w.doors.every((x) => x.y < 0 || !(x.x >= box.x0 && x.x <= box.x1 && x.z >= box.z0 && x.z <= box.z1)), 'its door entry is hidden');
});

test('trinity and study register their places; admont already did', () => {
  const t = require(path.join(ROOT, 'trinity/trinity-world/world.js')).create(), s = (() => { const g = {}; vm.runInNewContext(read('study/study-world/world.js'), { window: g, globalThis: g }); return g.StudyWorld.create(); })(), a = require(path.join(ROOT, 'admont/admont-world/world.js')).create();
  [[t, 6], [s, 1], [a, 3]].forEach(([w, n]) => { assert.strictEqual(w.buildings.length, n); w.buildings.forEach((b) => { ['id', 'kind', 'name', 'x0', 'x1', 'z0', 'z1', 'floors', 'door'].forEach((k) => assert.ok(b[k] != null, b.id + ' ' + k)); }); });
  assert.ok(t.buildings.every((b) => b.enter && b.movable === false));
});

test('admont, trinity, study: the user\'s placements have undo / redo (and reset / restore for the collections)', () => {
  ['admont/admont-world/app.js', 'trinity/trinity-world/app.js'].forEach((f) => { const t = read(f); ['undoBooks', 'redoBooks', 'resetBooks', 'restoreBooks', 'remember()'].forEach((k) => assert.ok(t.includes(k), f + ' ' + k)); assert.ok(/saveBooks\(\); paintBar\(\)/.test(t), f + ' saves every step'); });
  const st = read('trinity/trinity-world/student.js'); ['redo()', 'reset()', 'restore()', 'hasRedo'].forEach((k) => assert.ok(st.includes(k), k));
  const sd = read('study/study-world/app.js'); ['undoBooks', 'redoBooks', '__stBooks.remove', 'HIST.length > 60'].forEach((k) => assert.ok(sd.includes(k), k));
  ['admont/admont.html', 'trinity/trinity.html'].forEach((f) => assert.ok(read(f).includes('id="bkUndo"') && read(f).includes('id="bkRestore"'), f));
  assert.ok(read('study/study.html').includes('id="bUndo"'));
});

test('the pages carry the interiors, current with their sources', () => {
  const page = read('iPhoneDuo72.html');
  for (const id of ['mn-alp-bld', 'mn-alp-run', 'mn-adm-run', 'mn-tr-run', 'mn-st-run', 'mn-st-src', 'mn-st-world', 'mn-st-style']) assert.strictEqual((page.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  assert.ok(page.includes('window.MinestWorldBld') || page.includes('MinestWorldBld'));
  ['window.alpsBuild = alpsBuild', 'window.admontBuild = admontBuild', 'window.trinityBuild = trinityBuild', 'window.studyBuild = studyBuild', 'data-wfstudy', 'undoBooks', "__stBooks.remove"].forEach((k) => assert.ok(page.includes(k), k));
  const cut = (id) => { const a = page.indexOf('id="' + id + '"'); return page.slice(a, page.indexOf('</script>', a)); };
  assert.ok(cut('mn-alp-bld').includes(SRC.slice(0, 200).split('\n')[1].trim().slice(0, 40)));
  assert.ok(cut('mn-tr-src').includes('hasRedo') && cut('mn-tr-world').includes('movable: false'));
});

test('the Study is in the 一键世界 picker and opens through MinestStudy.open like the others', () => {
  const t = read('ui/my-world-controls.js'), series = require('../../ui/world-series.js').worlds;   // the picker reads the One-Tap list
  assert.ok(t.includes('MinestWorldSeries'));
  [['alpchalet', 'MinestAlps'], ['admont', 'MinestAdmont'], ['trinity', 'MinestTrinity'], ['study', 'MinestStudy']].forEach(([id, g]) => assert.strictEqual(series.find((w) => w.id === id).global, g));
});
