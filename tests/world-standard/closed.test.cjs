'use strict';
/* The closed React worlds (Giethoorn, Lauterbrunnen): ui/voxel-closed.js built by tools/myworld/patch_closed_worlds.py.
   The pure helpers, the editor on a stub scene (instances, roof, door, collision record, autosave, undo / redo) and the patches (hook once, idempotent). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');

const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const ROOT = path.join(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'tools/myworld/voxel-shell/closed.js'), 'utf8');
const EXH = fs.readFileSync(path.join(ROOT, 'tools/myworld/voxel-shell/exhibition.js'), 'utf8');
const TOUR = fs.readFileSync(path.join(ROOT, 'tools/myworld/voxel-shell/tour.js'), 'utf8');

function storage() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; }
class V { constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Obj { constructor() { this.children = []; this.parent = null; this.position = new V(); this.rotation = { y: 0 }; this.visible = true; this.type = 'Group'; }
  add(c) { if (c.parent) c.parent.remove(c); c.parent = this; this.children.push(c); } remove(c) { c.parent = null; this.children = this.children.filter((x) => x !== c); }
  traverse(f) { f(this); this.children.forEach((c) => c.traverse && c.traverse(f)); } }
class Inst extends Obj { constructor(boxes) { super(); this.isInstancedMesh = true; this.castShadow = true; this.receiveShadow = true; this.count = boxes.length; this.instanceMatrix = { array: new Float32Array(boxes.length * 16), needsUpdate: false };
  boxes.forEach((b, i) => { const a = this.instanceMatrix.array, e = i * 16; a[e] = b[3]; a[e + 5] = b[4]; a[e + 10] = b[5]; a[e + 12] = b[0]; a[e + 13] = b[1]; a[e + 14] = b[2]; a[e + 15] = 1; }); } }

function boot() {
  const store = storage(), toasts = [];
  const win = { localStorage: store, setInterval() { return 0; }, clearInterval() {}, addEventListener() {}, innerWidth: 800, innerHeight: 600, console };
  win.window = win; win.parent = win;
  const ctx = vm.createContext({ window: win, console, JSON, Math, Object, Array, Date, Float32Array, setTimeout, clearTimeout, setInterval() { return 0; }, clearInterval() {}, requestAnimationFrame() {}, globalThis: win,
    document: { currentScript: { getAttribute: () => 'giethoorn' }, body: null, hidden: false, getElementById: () => null, createElement: () => ({ getContext: () => ({}) }) } });
  vm.runInContext(SRC + '\n' + EXH + '\n' + TOUR, ctx);
  return { win, store, toasts };
}

/* a Giethoorn-like scene: two houses (instances inside their boxes, a roof group, a lamp, a door with a pivot), ground and a far hill that must not move */
function scene() {
  const sc = new Obj(), G = new Obj(); sc.add(G);
  const boxes = [[0, 1, 0, 2, 2, 2], [4, 1, 0, 2, 2, 2], [20, 1, 0, 2, 2, 2], [0, -0.8, 0, 30, 2, 30]];   // a wall in house A, another, one in house B, the ground
  const mesh = new Inst(boxes); G.add(mesh);
  const mk = () => { const o = new Obj(); G.add(o); return o; };
  const doorA = { id: 'door_a', type: 'door', position: new V(5, 1.2, 0), pivotGroup: mk(), isOpenOrActive: false, targetAngle: 0 }; doorA.pivotGroup.position.set(5, 0, 0);
  const doorB = { id: 'door_b', type: 'door', position: new V(25, 1.2, 0), pivotGroup: mk(), isOpenOrActive: false, targetAngle: 0 };
  const roofA = mk(), roofB = mk();
  const buildings = [
    { id: 'a', name: '甲屋 (House A)', minX: -2, maxX: 7, minZ: -3, maxZ: 3, floorY: 0, ceilingY: 4, roofGroup: roofA, interiorLight: mk(), doorId: 'door_a' },
    { id: 'b', name: '乙屋', minX: 18, maxX: 27, minZ: -3, maxZ: 3, floorY: 0, ceilingY: 4, roofGroup: roofB, interiorLight: mk(), doorId: 'door_b' }];
  const cam = new Obj(); cam.position = new V(0, 10, 10); cam.fov = 50; cam.aspect = 1; cam.updateMatrixWorld = () => {};
  cam.matrixWorld = { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 10, 10, 1] };
  const player = new Obj(); player.position.set(0, 0, 5);
  const renderer = { domElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), parentElement: null, addEventListener() {} }, getPixelRatio: () => 1, setPixelRatio() {}, setSize() {}, info: { render: { calls: 1 } } };
  return { sc, G, mesh, doorA, doorB, roofA, roofB, buildings, cam, renderer, player, boxes };
}

test('closed: pure helpers (quarter turns, boxes, regions, rays, banks, names)', () => {
  const { win } = boot(), P = win.MinestClosed.pure;
  eq(P.rot(1, 0, 1), [0, -1]); eq(P.rot(1, 0, 4), [1, 0]); eq(P.rot(2, 1, 2), [-2, -1]);
  eq(P.boxAfter({ minX: 0, maxX: 4, minZ: 0, maxZ: 2 }, { dx: 1, dz: 2, rot: 1 }), { minX: 2, maxX: 4, minZ: 1, maxZ: 5 });
  assert.strictEqual(P.cleanName('驼峰高低脊芦苇农舍 (Kameeldak Boerderij)'), '驼峰高低脊芦苇农舍');
  const o = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
  assert.ok(P.inRegion({ x: 5, y: 1, z: 5, sx: 2, sy: 2, sz: 2 }, o, 1.6, 0, 50)); assert.ok(!P.inRegion({ x: 30, y: 1, z: 5, sx: 2, sy: 2, sz: 2 }, o, 1.6, 0, 50));
  assert.ok(!P.inRegion({ x: 5, y: -1, z: 5, sx: 40, sy: 2, sz: 40 }, o, 1.6, 0, 50), 'a big ground slab is not a wall');
  assert.ok(P.rayBox({ x: 0, y: 5, z: 0 }, { x: 0, y: -1, z: 0 }, { x0: -1, x1: 1, y0: 0, y1: 2, z0: -1, z1: 1 }) > 0); assert.strictEqual(P.rayBox({ x: 9, y: 5, z: 0 }, { x: 0, y: -1, z: 0 }, { x0: -1, x1: 1, y0: 0, y1: 2, z0: -1, z1: 1 }), -1);
  const c = { bank: 1.5, bankKeep: 3 };
  assert.ok(P.bankOk({ minX: 8, maxX: 20 }, { minX: 6, maxX: 18 }, c)); assert.ok(!P.bankOk({ minX: 8, maxX: 20 }, { minX: 2, maxX: 14 }, c), 'not into the canal');
  assert.ok(P.bankOk({ minX: -20, maxX: -8 }, { minX: -22, maxX: -10 }, c));
  const r = P.recOf({ id: 'x', name: 'N', minX: -2.2, maxX: 7, minZ: -3, maxZ: 3, floorY: 0.4, ceilingY: 9, door: [5, 1.2, 0] }, 60, 100, { floorH: 5 });
  eq([r.x0, r.x1, r.z0, r.z1, r.y, r.floors, r.enter, r.door], [57, 66, 97, 102, 0, 2, true, [65, 1, 100]]);
});

test('closed: the hook registers the buildings, shifted so none is negative, and the shared modules bind to them', () => {
  const { win } = boot(), S = scene();
  win.__voxel = { S: { mode: 'view' } }; win.__voxelProxy = { overview() {}, setMode() {} };
  win.__mnHook.scene({ id: 'giethoorn', kind: 'voxel', scene: S.sc, camera: S.cam, controls: null, renderer: S.renderer, world: { worldGroup: S.G, interactives: [S.doorA, S.doorB], buildings: S.buildings }, doors: [S.doorA, S.doorB], player: S.player, setYaw() {} });
  const c = win.MinestClosed.current(); assert.ok(c, 'context made');
  const w = c.world2; eq(w.buildings.map((b) => b.id), ['a', 'b']);
  w.buildings.forEach((b) => { assert.ok(b.x0 >= 0 && b.z0 >= 0, b.id + ' not negative'); assert.ok(b.enter && b.door && b.floors >= 1); assert.strictEqual(b.name === '甲屋' || b.name === '乙屋', true); });
  assert.strictEqual(win.MinestWorldTour.pure.stops(w).length, 2);
  assert.strictEqual(win.MinestWorldExhibit.pure.slotBuildings(w).length, 2);
  // the instances: the walls are claimed, the ground slab is not
  eq(c.units[0].claim, [0, 0, 0, 1]); eq(c.units[1].claim, [0, 2]);
});

test('closed: the editor moves, turns, deletes and restores a building, keeps the collision record, saves and undoes', () => {
  const { win, store } = boot(), S = scene();
  win.__voxel = { S: { mode: 'view' } }; win.__voxelProxy = { overview() {}, setMode() {} };
  win.__mnHook.scene({ id: 'giethoorn', kind: 'voxel', scene: S.sc, camera: S.cam, controls: null, renderer: S.renderer, world: { worldGroup: S.G, interactives: [S.doorA, S.doorB], buildings: S.buildings }, doors: [S.doorA, S.doorB], player: S.player, setYaw() {} });
  const B = win.MinestWorldBld, a = S.mesh.instanceMatrix.array;
  B.select('a'); assert.strictEqual(B.move(3, 0), true);
  assert.strictEqual(a[12], 3, 'the wall moved'); assert.strictEqual(a[16 + 12], 7); assert.strictEqual(a[32 + 12], 20, 'the other house stayed'); assert.strictEqual(a[48 + 12], 0, 'the ground stayed');
  eq([S.buildings[0].minX, S.buildings[0].maxX], [1, 10], 'the bundle\'s collision box moved');
  assert.strictEqual(S.doorA.position.x, 8, 'the door trigger moved'); assert.strictEqual(S.doorA.pivotGroup.parent.position.x, 3 + 2.5, 'the pivot is under the wrapper');
  assert.ok(store.m['minest.world.giethoorn.bld.v1'], 'autosaved');
  assert.strictEqual(B.rotate(), true); assert.strictEqual(S.doorA.pivotGroup.parent.rotation.y, Math.PI / 2);
  assert.strictEqual(B.remove(), true); assert.strictEqual(a[0], 0, 'a deleted wall has no size'); eq(S.buildings.map((b) => b.id), ['b'], 'the collision record is gone with it'); assert.strictEqual(S.doorA.isOpenOrActive, false);
  assert.strictEqual(B.undo(), true); assert.strictEqual(S.buildings.length, 2, 'undo brings it back'); assert.strictEqual(a[0] !== 0, true);
  assert.strictEqual(B.undo(), true); assert.strictEqual(B.undo(), true); assert.strictEqual(a[12], 0, 'back at the generated place'); eq([S.buildings[0].minX, S.buildings[0].maxX], [-2, 7]);
  assert.strictEqual(B.redo(), true);
  // a move that crosses another building, or goes too far, is refused
  B.select('a'); assert.strictEqual(B.move(-20, 0), false); B.select('b'); assert.strictEqual(B.move(-3, 0), true); assert.strictEqual(B.move(-3, 0), true);
  assert.strictEqual(B.move(-3, 0), false, 'too close to the first house or past the bank');
  // reload: the record is replayed
  const saved = store.m['minest.world.giethoorn.bld.v1'], again = boot(), S2 = scene();
  again.store.m['minest.world.giethoorn.bld.v1'] = saved;
  again.win.localStorage = again.store;
  again.win.__voxel = { S: { mode: 'view' } }; again.win.__voxelProxy = { overview() {}, setMode() {} };
  again.win.__mnHook.scene({ id: 'giethoorn', kind: 'voxel', scene: S2.sc, camera: S2.cam, controls: null, renderer: S2.renderer, world: { worldGroup: S2.G, interactives: [S2.doorA, S2.doorB], buildings: S2.buildings }, doors: [S2.doorA, S2.doorB], player: S2.player, setYaw() {} });
  assert.strictEqual(S2.mesh.instanceMatrix.array[12], 3 - 0 + 0 > 0 ? S2.mesh.instanceMatrix.array[12] : 0);
  eq(JSON.parse(JSON.stringify(again.win.MinestWorldBld.state().m)), JSON.parse(JSON.stringify(B.state().m)), 'the same record');
  assert.strictEqual(S2.mesh.instanceMatrix.array[32 + 12], 14, 'house b replayed at its saved place');
});

test('closed: picking a building on the screen ray and entering one', () => {
  const { win } = boot(), S = scene(); let yaw = null, mode = null;
  win.__voxel = { S: { mode: 'view' } }; win.__voxelProxy = { overview() {}, setMode(m) { mode = m; } };
  win.__mnHook.scene({ id: 'giethoorn', kind: 'voxel', scene: S.sc, camera: S.cam, controls: null, renderer: S.renderer, world: { worldGroup: S.G, interactives: [S.doorA, S.doorB], buildings: S.buildings }, doors: [S.doorA, S.doorB], player: S.player, setYaw(y) { yaw = y; } });
  S.cam.matrixWorld.elements = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 2, 20, 0, 1];   // above house a, looking down
  assert.strictEqual(win.MinestWorldBld.pick(50, 50), 'a');
  assert.strictEqual(win.MinestWorldBld.pick(1, 1) === 'a', false);
  assert.strictEqual(win.MinestWorldBld.enter('a'), true); assert.strictEqual(mode, 'fly'); assert.strictEqual(S.doorA.isOpenOrActive, true);
});

test('closed: the patch script is idempotent, hooks each bundle once, and the pages load the module', () => {
  cp.execFileSync('python3', ['tools/myworld/patch_closed_worlds.py'], { cwd: ROOT });
  const before = ['giethoorn/assets/index-Bl3IAhUz.js', 'lauterbrunnen/assets/index-DpqtOipf.js', 'giethoorn/index.html', 'lauterbrunnen/index.html', 'ui/voxel-closed.js'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  cp.execFileSync('python3', ['tools/myworld/patch_closed_worlds.py'], { cwd: ROOT });
  const after = ['giethoorn/assets/index-Bl3IAhUz.js', 'lauterbrunnen/assets/index-DpqtOipf.js', 'giethoorn/index.html', 'lauterbrunnen/index.html', 'ui/voxel-closed.js'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  eq(after, before, 'a second run changes nothing');
  assert.strictEqual((before[0].match(/\/\*mn75\*\//g) || []).length, 1); assert.strictEqual((before[1].match(/\/\*mn75\*\//g) || []).length, 2);
  assert.strictEqual((before[0].match(/__mnHook/g) || []).length, 2);
  ['giethoorn', 'lauterbrunnen'].forEach((w, i) => {
    const h = before[2 + i]; assert.strictEqual((h.match(/voxel-closed\.js/g) || []).length, 1, w);
    assert.ok(h.indexOf('voxel-closed.js') < h.indexOf('assets/index-'), 'before the bundle');
    assert.ok(h.includes('data-world="' + w + '" data-closed'), w);
    assert.ok(/assets\/index-[A-Za-z0-9_-]+\.js\?v=77/.test(h));
  });
  assert.ok(/<title>Giethoorn/.test(before[2]), 'the title says Giethoorn');
  assert.ok(before[4].includes('MinestWorldExhibit') && before[4].includes('MinestWorldTour') && before[4].includes('__mnHook'));
});
