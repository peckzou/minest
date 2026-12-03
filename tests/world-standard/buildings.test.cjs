'use strict';
/* The building standard for the engine worlds (tools/myworld/voxel-shell/{registry,buildings}.js): the editing module runs in a stub DOM
   over the real generated worlds: move / rotate / delete / restore / undo / redo / reset / restore round trip, and the saved record replays. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..', '..');
const WORLDS = {
  bibury: ['bibury/bb-world/world.js', 1380], downton: ['downton/da-world/world.js', 1842], neuschwanstein: ['neuschwanstein/ns-world/world.js', 1869],
  hallstatt: ['hallstatt/hallstatt-world/world.js', null], venice: ['venice-world/world.js', 1597],
};
const SRC = fs.readFileSync(path.join(ROOT, 'tools/myworld/voxel-shell/buildings.js'), 'utf8');

function storageStub() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; }
function load(id, store) {   // a fresh copy of the editing module, with its own window and storage
  const posted = [];
  const win = { localStorage: store, setInterval() { return 0; }, clearInterval() {} };
  win.parent = { postMessage: (m) => posted.push(m) };
  win.window = win;
  const ctx = vm.createContext({ window: win, localStorage: store, console, JSON, Math, Object, Array, Uint8Array, Date, setInterval() { return 0; }, clearInterval() {}, globalThis: win });
  win.document = undefined;
  vm.runInContext('var document; ' + SRC.replace("var root = typeof window !== 'undefined' ? window : globalThis;", 'var root = window;').replace("var me = typeof document !== 'undefined' ? document.currentScript : null;", 'var me = null;'), ctx);
  const api = win.MinestWorldBld; assert.ok(api);
  return { api, posted, win };
}
const created = {};
function world(id) { if (!created[id]) { const W = require(path.join(ROOT, WORLDS[id][0].replace(/world\.js$/, 'world.js'))); created[id] = W; } return created[id].create(WORLDS[id][1]); }
function hash(w) { const h = crypto.createHash('md5'); h.update(Buffer.from(w.blocks.buffer, w.blocks.byteOffset, w.blocks.length)); h.update(Buffer.from(w.cols.buffer, w.cols.byteOffset, w.cols.length)); h.update(JSON.stringify([w.buildings, w.lamps, w.seats, w.doors, w.landmarks])); return h.digest('hex'); }
function engineOf(w) { const dirty = new Set(); return { world: w, player: { pos: { x: 100, y: 50, z: 100 } }, markDirty: (x, z) => dirty.add(x + ',' + z), dirty }; }

test('every engine registers buildings with unique stable ids and a door per enterable building', () => {
  Object.keys(WORLDS).forEach((id) => {
    const w = world(id), b = w.buildings;
    assert.ok(Array.isArray(b) && b.length >= 1, id + ' has world.buildings');
    assert.strictEqual(new Set(b.map((x) => x.id)).size, b.length, id + ' ids are unique');
    b.forEach((x) => {
      assert.ok(/^b\d+$/.test(x.id), id + ' ' + x.id);
      ['kind', 'name'].forEach((k) => assert.ok(x[k], id + ' ' + x.id + ' ' + k));
      assert.ok(x.x1 >= x.x0 && x.z1 >= x.z0 && x.floors >= 1, id + ' ' + x.id + ' bounds');
      if (x.enter) assert.ok(Array.isArray(x.door) && x.door.length === 3, id + ' ' + x.id + ' enterable has a door');
    });
    const again = world(id).buildings;   // stable: the same ids and bounds on every generation
    assert.deepStrictEqual(again.map((x) => [x.id, x.x0, x.z0]), b.map((x) => [x.id, x.x0, x.z0]), id + ' is deterministic');
  });
});

function firstEditable(api, dirs) {   // a movable building that can step one block somewhere
  for (const b of api.list().filter((q) => q.movable)) {
    api.select(b.id); const was = JSON.parse(JSON.stringify(b));
    for (const d of dirs) { if (api.move(d[0], d[1])) return { b: was, d }; }
  }
  return null;
}

Object.keys(WORLDS).forEach((id) => {
  test(id + ': move, rotate, delete, restore, undo, redo, reset, restore round trip and replay', () => {
    const w = world(id), store = storageStub(), E = engineOf(w), { api, posted } = load(id, store);
    const h0 = hash(w);
    api.bind(E, id);
    assert.strictEqual(hash(w), h0, 'binding with nothing saved changes nothing');
    if (!w.buildings.some((b) => b.movable)) { assert.strictEqual(api.move(1, 0), false); return; }   // Highclere and the castle of Neuschwanstein stand on terraces: their buildings are registered, not movable
    const got = firstEditable(api, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
    assert.ok(got, id + ' a building can move one block');
    const bid = got.b.id, moved = hash(w); assert.notStrictEqual(moved, h0);
    assert.strictEqual(api.state().m[bid].dx + api.state().m[bid].dz !== 0, true);
    assert.ok(store.m['minest.world.' + id + '.bld.v1'], 'autosaved');
    assert.strictEqual(posted.length, 0, 'edits are local: nothing is posted to a parent');
    assert.ok(E.dirty.size > 0, 'chunks marked dirty');
    api.undo(); assert.strictEqual(hash(w), h0, 'undo gives the exact generated world');
    api.redo(); assert.strictEqual(hash(w), moved, 'redo gives the moved world');
    // a second copy of the module, a fresh world: the saved record replays on load
    const w2 = world(id), L = load(id, store); L.api.bind(engineOf(w2), id);
    assert.strictEqual(hash(w2), moved, 'reload replays the saved edit');
    // rotate (when it fits), then delete
    api.select(bid); const rot = api.rotate(), afterRot = hash(w);
    if (rot) assert.notStrictEqual(afterRot, moved); else assert.strictEqual(afterRot, moved, 'a refused rotation changes nothing');
    assert.ok(api.remove()); const gone = hash(w); assert.notStrictEqual(gone, afterRot);
    assert.strictEqual(api.count(), w.buildings.filter((b) => !b.gone).length);
    assert.ok(api.restoreOne()); assert.strictEqual(hash(w), afterRot, 'restore brings the building back exactly');
    // reset the original scene, then restore the edits made before
    const before = hash(w);
    assert.ok(api.reset()); assert.strictEqual(hash(w), h0, 'reset is the generated world'); assert.ok(api.hasStash());
    assert.ok(api.restore()); assert.strictEqual(hash(w), before, 'restore returns what was made before the reset');
    // undo all the way: depth is at least 50
    let n = 0; while (api.canUndo()) { api.undo(); n++; }
    assert.strictEqual(hash(w), h0, 'undo all'); assert.ok(n >= 3);
  });
});

test('the undo stack keeps at least 50 steps', () => {
  const w = world('venice'), E = engineOf(w), { api } = load('venice', storageStub()); api.bind(E, 'venice');
  const got = firstEditable(api, [[1, 0], [-1, 0], [0, 1], [0, -1]]); assert.ok(got);
  api.select(got.b.id); let ok = 0;
  for (let i = 0; i < 60; i++) { if (api.move(i % 2 ? -got.d[0] : got.d[0], i % 2 ? -got.d[1] : got.d[1])) ok++; }   // there and back, one step each
  assert.ok(ok >= 50, 'steps made ' + ok);
  let u = 0; while (api.canUndo()) { api.undo(); u++; }
  assert.ok(u >= 50, 'undo steps ' + u);
});

test('a change that does not fit is refused and changes nothing', () => {
  const w = world('bibury'), E = engineOf(w), { api } = load('bibury', storageStub()); api.bind(E, 'bibury');
  const h0 = hash(w), b = api.list().filter((q) => q.movable)[0]; api.select(b.id);
  for (let i = 0; i < 400; i++) { if (!api.move(1, 0)) break; }   // walks until something is in the way
  assert.ok(/不能这样改|没有变化/.test(api.message()), api.message());
  api.select(api.list().filter((q) => !q.movable)[0].id);
  assert.strictEqual(api.move(1, 0), false, 'a landmark does not move');
  api.reset(); assert.strictEqual(hash(w), h0);
});

test('hallstatt: the door of a moved house goes with it (registry, door cells, interaction map) and a turned house still has its door', () => {
  const w = world('hallstatt'), E = engineOf(w), { api } = load('hallstatt', storageStub()); api.bind(E, 'hallstatt');
  const got = firstEditable(api, [[1, 0], [-1, 0], [0, 1], [0, -1]]); assert.ok(got);
  const b = w.buildings.find((q) => q.id === got.b.id), o = got.b;
  assert.strictEqual(JSON.stringify(b.door), JSON.stringify([o.door[0] + got.d[0], o.door[1], o.door[2] + got.d[1]]));
  const cell = w.doors.find((d) => d.cells.some((c) => c[0] === b.door[0] && c[2] === b.door[2]));
  assert.ok(cell, 'a door block at the moved door'); assert.ok(w.inter.get(w.idx(b.door[0], b.door[1], b.door[2])), 'interaction at the new door');
  assert.strictEqual(w.inter.get(w.idx(o.door[0], o.door[1], o.door[2])), undefined, 'none at the old one');
  if (api.rotate()) { const t = w.buildings.find((q) => q.id === b.id); assert.ok(t.door && w.get(t.door[0], t.door[1], t.door[2]) !== 0 || w.doors.some((d) => d.cells.some((c) => c[0] === t.door[0] && c[2] === t.door[2]))); }
});

test('near() finds the registered door within reach and ignores deleted buildings', () => {
  const w = world('bibury'), E = engineOf(w), { api } = load('bibury', storageStub()); api.bind(E, 'bibury');
  const b = w.buildings.find((q) => q.enter && q.movable), d = b.door;
  assert.strictEqual(api.near(d[0] + 0.5, d[1], d[2] - 1, 4).id, b.id);
  assert.strictEqual(api.near(d[0] + 50, d[1], d[2] + 50, 4), null);
  api.select(b.id); api.remove(); assert.ok(!api.near(d[0] + 0.5, d[1], d[2] - 1, 4) || api.near(d[0] + 0.5, d[1], d[2] - 1, 4).id !== b.id);
});
