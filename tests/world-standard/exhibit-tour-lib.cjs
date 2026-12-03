'use strict';
/* Shared by tests/world-standard/<world>.test.cjs: the exhibition (voxel-shell/exhibition.js) and the guided tour (voxel-shell/tour.js) of an
   engine world, run in a stub window over the real generated world. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..', '..');
const SRC = (f) => fs.readFileSync(path.join(ROOT, 'tools/myworld/voxel-shell', f), 'utf8');

function storageStub() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; }
class Obj { get parent() { return this._p || null; } constructor() { this.children = []; this.position = { set: (x, y, z) => { this.p = [x, y, z]; } }; this.rotation = {}; this.userData = {}; } add(c) { c._p = this; this.children.push(c); } remove(c) { c._p = null; this.children = this.children.filter((x) => x !== c); } }
const THREE = { Group: Obj, Mesh: class extends Obj { constructor(g, m) { super(); this.g = g; this.m = m; } }, BoxGeometry: class {}, PlaneGeometry: class {}, MeshLambertMaterial: class {}, MeshBasicMaterial: class {}, CanvasTexture: class {} };
const canvas = () => ({ width: 0, height: 0, getContext: () => ({ measureText: (t) => ({ width: String(t).length * 8 }), fillRect() {}, fillText() {} }) });

function boot(id, store, boards) {
  const win = { localStorage: store, THREE, MinestAI: { board: () => boards }, setInterval() { return 0; }, clearInterval() {}, addEventListener() {} };
  win.window = win; win.parent = win;
  const ctx = vm.createContext({ window: win, console, JSON, Math, Object, Array, Date, setTimeout, clearTimeout, setInterval() { return 0; }, clearInterval() {}, globalThis: win,
    document: { createElement: canvas, currentScript: { getAttribute: (k) => (k === 'data-world' ? id : null) }, body: null, hidden: false, getElementById: () => null } });
  vm.runInContext(SRC('exhibition.js'), ctx); vm.runInContext(SRC('tour.js'), ctx);
  return win;
}
const BOARD = { id: 'b', title: 'T', columns: [{ id: 'c1', title: '想法', color: '#336699', cards: [{ id: 'k1', title: '第一张', meaning: '说明' }, { id: 'k2', title: '第二张' }] }, { id: 'c2', title: '归档', archived: true, cards: [{ id: 'k3', title: 'x' }] }] };

module.exports = function suite(name, worldFile, seed) {
  const W = require(path.join(ROOT, worldFile));
  const world = () => W.create(seed);
  const engine = (w) => { const calls = [], e = { world: w, scene: new Obj(), player: { pos: { x: w.W / 2, y: 40, z: w.D / 2 } }, calls, teleport: (t) => calls.push(['tp', t]), setMode: (m) => calls.push(['mode', m]) }; return e; };

  test(name + ': every slot building has a board inside the world, on the side of its door', () => {
    const w = world(), win = boot(name, storageStub(), BOARD), P = win.MinestWorldExhibit.pure, list = P.slotBuildings(w);
    assert.ok(list.length >= 1, 'has slot buildings');
    list.forEach((b) => {
      const s = P.slotFor(b);
      assert.ok(Math.abs(s.ox) + Math.abs(s.oz) === 1, b.id + ' faces out');
      assert.ok(s.x >= 0 && s.x <= w.W && s.z >= 0 && s.z <= w.D, b.id + ' in the world');
      const wall = s.ox ? s.x : s.z, lo = s.ox ? (s.ox > 0 ? b.x1 + 1 : b.x0) : (s.oz > 0 ? b.z1 + 1 : b.z0);
      assert.ok(Math.abs(wall - lo) < 0.2, b.id + ' hangs on its wall');
      const a = s.ox ? s.z : s.x, a0 = s.ox ? b.z0 : b.x0, a1 = s.ox ? b.z1 + 1 : b.x1 + 1;
      assert.ok(a >= a0 && a <= a1, b.id + ' along the wall');
    });
    assert.strictEqual(JSON.stringify(P.cardsOf(BOARD).map((c) => c.ref)), JSON.stringify(['c1/k1', 'c1/k2']), 'archived lists are not offered');
  });

  test(name + ': a card put on a slot is shown, saved, replayed and follows deletion', () => {
    const w = world(), store = storageStub(), win = boot(name, store, BOARD), X = win.MinestWorldExhibit, e = engine(w);
    X.bind(e, name);
    const first = X.slots()[0]; assert.ok(first);
    assert.strictEqual(X.put('c1/k1', first.id), true);
    assert.strictEqual(e.scene.children[0].children.length, 1, 'one board in the scene');
    assert.ok(store.m['minest.world.' + name + '.disp.v1'], 'saved at once');
    const win2 = boot(name, store, BOARD), X2 = win2.MinestWorldExhibit; X2.bind(engine(w), name);
    assert.strictEqual(JSON.stringify(X2.state().s), JSON.stringify({ [first.id]: 'c1/k1' }), 'replayed');
    assert.strictEqual(X2.put('nope', first.id), false);
    assert.strictEqual(X.clear(first.id), true);
    assert.strictEqual(e.scene.children[0].children.length, 0);
    X.put('c1/k2', first.id); w.buildings.find((b) => b.id === first.id).gone = true; X.bind(e, name);
    assert.strictEqual(e.scene.children[0].children.length, 0, 'a deleted building shows nothing');
    assert.strictEqual(X.count(), 1, 'the card waits for the building');
  });

  test(name + ': the tour visits every enterable building and stops cleanly', () => {
    const w = world(), win = boot(name, storageStub(), BOARD), T = win.MinestWorldTour, e = engine(w);
    T.bind(e); T.setDwell(100000);
    const doors = w.buildings.filter((b) => b.enter && b.door).length, want = Math.min(24, doors >= 6 ? doors : w.buildings.length);
    assert.strictEqual(T.start(), true);
    assert.strictEqual(T.route().length, want, 'every stop once, at most 24');
    assert.strictEqual(new Set(T.route()).size, want);
    const seen = [];
    for (let i = 0; i < want; i++) { assert.strictEqual(T.index(), i); seen.push(e.calls.filter((c) => c[0] === 'tp').pop()[1]); T.next(); }
    seen.forEach((t) => { assert.strictEqual(t.mode, 'fly'); t.p.concat(t.t).forEach((n) => assert.ok(Number.isFinite(n))); assert.ok(t.p[0] >= 0 && t.p[0] < w.W && t.p[2] >= 0 && t.p[2] < w.D, 'viewpoint inside the world'); });
    assert.strictEqual(T.index(), 0, 'goes round again');
    T.setLoop(false); T.prev(); assert.strictEqual(T.index(), want - 1);
    T.next(); assert.strictEqual(T.active(), false, 'stops after the last stop');
    assert.strictEqual(T.start(), true); T.stop();
    assert.strictEqual(T.active(), false); assert.strictEqual(T.playing(), false);
    assert.strictEqual(JSON.stringify(e.calls[e.calls.length - 1]), JSON.stringify(['mode', 'walk']), 'back on the ground');
  });

  test(name + ': the tour skips a deleted building and the console offers 陈列 and 导览', () => {
    const w = world(), win = boot(name, storageStub(), BOARD), T = win.MinestWorldTour; T.bind(engine(w)); T.setDwell(100000);
    const gone = w.buildings.find((b) => b.enter && b.door); if (gone) gone.gone = true;
    T.pure.plan(w).forEach((b) => assert.ok(!b.gone));
    T.start(); assert.ok(!gone || T.route().indexOf(gone.id) < 0); T.stop();
    const con = SRC('console.js');
    assert.ok(/data-console="exhibit"/.test(con) && /data-console="tour"/.test(con));
    const page = fs.readFileSync(path.join(ROOT, 'ui/voxel-shell.js'), 'utf8');
    assert.ok(/MinestWorldExhibit\s*=/.test(page) && /MinestWorldTour\s*=/.test(page), 'the shell bundle carries both');
  });
};
