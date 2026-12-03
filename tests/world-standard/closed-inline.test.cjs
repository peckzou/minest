'use strict';
/* The two closed pages whose engine is an inline script (Hobbiton: blocks, Staubbach: a flat diorama), hooked by tools/myworld/patch_closed_worlds.py.
   The pure helpers, the block editor on a stub world (move, turn, delete, undo restores every block, the round door and the chimney follow, autosave),
   the flat editor on a stub page (the SCENE text is rewritten and the drawing restarted) and the patches (hook once, idempotent). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'tools/myworld/voxel-shell/closed.js'), 'utf8') + '\n' + fs.readFileSync(path.join(ROOT, 'tools/myworld/voxel-shell/exhibition.js'), 'utf8') + '\n' + fs.readFileSync(path.join(ROOT, 'tools/myworld/voxel-shell/tour.js'), 'utf8');

class V { constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Obj { constructor() { this.children = []; this.position = new V(); this.type = 'Group'; }
  add(c) { this.children.push(c); } remove(c) { this.children = this.children.filter((x) => x !== c); } traverse(f) { f(this); } }

function boot(world) {
  const m = {}, store = { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m };
  const win = { localStorage: store, setInterval() { return 0; }, clearInterval() {}, addEventListener() {}, innerWidth: 800, innerHeight: 600, console };
  win.window = win; win.parent = win; win.__voxel = {}; win.__voxelProxy = { setMode(x) { win.mode = x; }, overview() {} };
  const ctx = vm.createContext({ window: win, console, JSON, Math, Object, Array, Date, Map, Float32Array, Uint8Array, setTimeout, clearTimeout, setInterval() { return 0; }, clearInterval() {}, requestAnimationFrame() {}, globalThis: win,
    document: { currentScript: { getAttribute: () => world }, body: null, hidden: false, getElementById: () => null, createElement: () => ({ getContext: () => ({}) }) } });
  vm.runInContext(SRC, ctx);
  return { win, store };
}

/* a block world: 40 x 40, ground up to y = 5, a hole (a mound of PLAN blocks with a round door) facing south at (20, 20), one chimney */
function blockWorld() {
  const W = 40, H = 16, data = new Uint8Array(W * W * H), idx = (x, y, z) => (y * W + z) * W + x;
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) for (let y = 0; y <= 5; y++) data[idx(x, y, z)] = 1;
  for (let z = 12; z <= 20; z++) for (let x = 16; x <= 24; x++) for (let y = 6; y <= 8; y++) data[idx(x, y, z)] = 3;   // the mound
  const cells = [[19, 6, 20, 5], [20, 6, 20, 5], [21, 6, 20, 5]]; cells.forEach((q) => { data[idx(q[0], q[1], q[2])] = 5; });
  const dirty = new Set();
  const w = { W, H, data, dirty, top: new Int16Array(W * W), get: (x, y, z) => data[idx(x, y, z)], computeTop() {}, set(x, y, z, v) { data[idx(x, y, z)] = v; dirty.add('0,0'); return true; } };
  const info = { holes: [{ x: 20, z: 20, dir: 'S', Y: 5, s: 1, name: '' }], doors: [{ cells: cells.map((q) => q.slice()), open: false, center: [20, 20], y: 6 }], chimneys: [[20.5, 9, 14.5]], mill: null };
  const camera = new Obj(); camera.lookAt = () => {};
  const player = { pos: new V(5, 6, 5), vel: new V() };
  const renderer = { domElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), parentElement: null, addEventListener() {} }, getPixelRatio: () => 1, setPixelRatio() {}, setSize() {}, info: { render: { calls: 3 } } };
  return { w, info, camera, player, renderer, scene: new Obj(), B: { AIR: 0, GRASS: 1, DIRT: 2, WATER: 9, LEAVES: 8 }, count: () => data.reduce((a, v) => a + (v ? 1 : 0), 0), idx };
}

test('inline: Hobbiton block editor moves, turns and deletes a hole; undo restores every block', () => {
  const { win, store } = boot('hobbiton'), S = blockWorld();
  win.__mnHook.scene({ id: 'hobbiton', kind: 'blocks', scene: S.scene, camera: S.camera, controls: null, renderer: S.renderer, world: S.w, info: S.info, player: S.player, B: S.B, inn: null });
  const B = win.MinestWorldBld, L = B.list();
  assert.strictEqual(L.length, 1); assert.ok(L[0].enter && L[0].movable && L[0].door, 'registered, enterable, movable');
  const x0 = L[0].x0, before = Buffer.from(S.w.data), n0 = S.count();
  B.select(L[0].id);
  assert.ok(B.move(2, 0)); assert.strictEqual(B.list()[0].x0, x0 + 2);
  assert.strictEqual(S.w.data[S.idx(23, 7, 16)], 3, 'the mound is where it was moved to');
  assert.strictEqual(S.w.data[S.idx(16, 7, 16)], 0, 'and gone from the old place');
  assert.strictEqual(S.info.doors[0].center[0], 22); assert.strictEqual(S.info.doors[0].cells[1][0], 22); assert.strictEqual(S.info.chimneys[0][0], 22.5);
  assert.ok(B.rotate()); assert.ok(S.w.dirty.size > 0);
  assert.ok(store.m['minest.world.hobbiton.bld.v1'], 'autosaved');
  assert.ok(B.remove()); assert.strictEqual(B.list().length, 0); assert.ok(S.info.doors[0].cells.length === 0 && S.info.chimneys[0][1] < 0);
  assert.ok(B.undo() && B.undo() && B.undo());
  assert.deepStrictEqual(Buffer.from(S.w.data), before, 'every block is back'); assert.strictEqual(S.count(), n0);
  assert.strictEqual(B.list()[0].x0, x0);
  assert.ok(B.redo()); assert.strictEqual(B.list()[0].x0, x0 + 2);
  assert.ok(B.undo()); assert.ok(B.enter(L[0].id), 'enter'); assert.strictEqual(win.mode, 'walk'); assert.strictEqual(S.info.doors[0].open, true);
  S.w.dirty.clear(); B.move(0, 1);
  assert.strictEqual(S.info.doors[0].open, false, 'an edit shuts the door first');
});

test('inline: the flat Staubbach editor rewrites SCENE and restarts the drawing', async () => {
  const scene = { meta: { half: 125 }, buildings: [
    { id: 'h1', kind: 'building', type: 'yes', ring: [[0, 0], [10, 0], [10, 4], [0, 4]], obb: { c: [5, 2], ax: [1, 0], L: 10, W: 4 } },
    { id: 'c1', kind: 'building', type: 'barn', cut: 1, ring: [[40, 0], [44, 0], [44, 4], [40, 4]], obb: { c: [42, 2], ax: [1, 0], L: 4, W: 4 } }],
    trees: [[2, 2, 0], [60, 60, 0]], furniture: [], water: [], roads: [[[[-20, 8], [60, 8], [60, 12], [-20, 12]]]], paths: [], walk: [] };
  const data = 'const SCENE=' + JSON.stringify(scene) + ';\nconst CITY={};\n';
  const { win, store } = boot('staubbach'), rebuilt = [], cam = { yaw: -35, pitch: 33, zoom: 1, x: 0, y: 0, z: 0 };
  win.__mnHook.scene({ id: 'staubbach', kind: 'pocket', stage: { parentElement: null }, canvas: { addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) }, dataText: () => data, rebuild: (t) => rebuilt.push(t),
    view: () => cam, iso: () => cam, go: (g) => Object.assign(cam, g), redraw() {}, phone: () => false, dpr: () => 1, threads: () => 2, seasonLabel: () => '冬' });
  const B = win.MinestWorldBld, L = B.list();
  assert.strictEqual(L.length, 2); assert.ok(L[0].enter && L[0].door && L[0].movable); assert.strictEqual(L[1].movable, false, 'a building cut by the plot edge stays');
  B.select('h1'); assert.ok(B.move(1, 0)); assert.ok(B.rotate());
  await new Promise((r) => setTimeout(r, 450));
  assert.strictEqual(rebuilt.length, 1); const sc = JSON.parse(rebuilt[0].slice(rebuilt[0].indexOf('{'), rebuilt[0].indexOf(';\nconst CITY=')));
  assert.notDeepStrictEqual(sc.buildings[0].ring, scene.buildings[0].ring); assert.ok(rebuilt[0].endsWith(';\nconst CITY={};\n'));
  assert.ok(sc.trees.some((t) => t[0] === 60), 'a tree far from the houses stays');
  assert.ok(B.undo() && B.undo()); await new Promise((r) => setTimeout(r, 450));
  assert.strictEqual(JSON.stringify(JSON.parse(rebuilt[rebuilt.length - 1].slice(rebuilt[rebuilt.length - 1].indexOf('{'), rebuilt[rebuilt.length - 1].indexOf(';\nconst CITY=')))), JSON.stringify(scene), 'undo is the original data');
  assert.ok(B.enter('h1')); assert.ok(cam.zoom > 1);
  assert.ok(store.m['minest.world.staubbach.bld.v1']);
  const P = win.MinestClosed.pure, pj = P.pocketProj({ yaw: 45, pitch: 35.26, zoom: 1, x: 0, y: 0, z: 0 }, 604, 404), c = pj(0, 0, 0);
  assert.ok(Math.abs(c[0] - 302) < 1e-6 && Math.abs(c[1] - 202) < 1e-6, 'the view centre is the middle of the canvas');
  assert.ok(P.inRing([1, 1], [[0, 0], [2, 0], [2, 2], [0, 2]]) && !P.inRing([3, 1], [[0, 0], [2, 0], [2, 2], [0, 2]]));
  assert.strictEqual(P.hull([[0, 0], [2, 0], [1, 1], [2, 2], [0, 2]]).length, 4);
});

test('inline: the patch is idempotent and hooks each page once', () => {
  const files = ['hobbiton.html', 'staubbach.html', 'ui/voxel-closed.js'];
  cp.execFileSync('python3', ['tools/myworld/patch_closed_worlds.py'], { cwd: ROOT });
  const a = files.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  cp.execFileSync('python3', ['tools/myworld/patch_closed_worlds.py'], { cwd: ROOT });
  const b = files.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  assert.deepStrictEqual(b, a, 'a second run changes nothing');
  a.slice(0, 2).forEach((h, i) => {
    assert.strictEqual((h.match(/\/\*mn76\*\//g) || []).length, 1, files[i]);
    assert.strictEqual((h.match(/ui\/voxel-closed\.js/g) || []).length, 1); assert.strictEqual((h.match(/<script src="ui\/voxel-perf\.js/g) || []).length, 1);
  });
  assert.ok(/window\.__mnHook&&window\.__mnHook\.scene\(\{id:"hobbiton",kind:"blocks"/.test(a[0]));
  assert.ok(/id:'staubbach',kind:'pocket'/.test(a[1]) && a[1].includes('let engine=buildEngine()'));
  assert.ok(a[2].includes('caps hobbiton:') && a[2].includes('caps staubbach:'));
});
