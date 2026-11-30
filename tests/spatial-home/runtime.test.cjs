'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const source = file => fs.readFileSync(path.join(root, 'spatial-home/js', file), 'utf8');
const install = new Function('window', source('runtime.js'));

function environment(search = '', navigator = {}) {
  const document = Object.assign(new EventTarget(), { hidden: false });
  const tasks = new Map();
  let id = 0;
  const win = Object.assign(new EventTarget(), {
    location: { search }, navigator, document, devicePixelRatio: 3,
    requestAnimationFrame(fn) { tasks.set(++id, fn); return id; },
    cancelAnimationFrame(key) { tasks.delete(key); },
  });
  install(win);
  return { win, document, tasks, runtime: win.MinestRenderRuntime };
}

assert.equal(environment().runtime.tier.name, 'high');
assert.equal(environment('', { userAgent: 'iPhone' }).runtime.tier.name, 'medium');
assert.equal(environment('', { userAgent: 'Macintosh', maxTouchPoints: 5 }).runtime.tier.name, 'medium');
assert.equal(environment('?quality=bogus', { deviceMemory: 2 }).runtime.tier.name, 'low');
assert.equal(environment('?quality=high', { deviceMemory: 2 }).runtime.dpr(), 2);
assert.equal(environment('?quality=medium').runtime.dpr(1.25), 1.25);
assert.equal(environment('?quality=low').runtime.dpr(), 1);
assert.equal(environment('?quality=low').runtime.tier.textures, 768);

{
  const ctx = new Proxy({}, {
    get: (target, key) => target[key] || (
      key === 'getImageData' || key === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) :
      /^create.*Gradient$/.test(key) ? () => ({ addColorStop() {} }) :
      key === 'measureText' ? () => ({ width: 10 }) : () => {}
    ),
  });
  const win = vm.createContext({
    THREE: require(path.join(root, 'vendor/three.min.js')),
    document: { createElement: () => ({ getContext: () => ctx }) },
  });
  win.window = win;
  for (const file of ['voxel.js', 'room.js', 'env-train.js', 'study/world.js', 'study/textures.js', 'study/scene.js', 'env-study.js']) {
    vm.runInContext(source(file), win, { filename: file });
  }
  for (const id of ['santorini', 'train', 'study']) {
    const room = win.SpatialRoom.build(new win.THREE.Scene(), id);
    assert.equal(room.envId, id, id + ' does not fall back to a different room');
    assert.equal(room.anchors['floor.window'].p.length, 3, id + ' can attach the Scenic Window on first mount');
    room.dispose();
  }
}

{
  const { win, document, tasks, runtime } = environment();
  const ticks = [];
  let visible = true;
  const loop = runtime.loop((now, delta) => ticks.push([now, delta]), () => visible);
  function tick(now) {
    const [id, fn] = tasks.entries().next().value;
    tasks.delete(id);
    fn(now);
  }
  loop.sync();
  loop.sync();
  assert.equal(tasks.size, 1, 'only one frame is pending');
  tick(20);
  tick(40);
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(tasks.size, 0, 'no frame is scheduled for a hidden document');
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  tick(400);
  assert.deepEqual(ticks, [[20, 0], [40, 20], [400, 0]], 'resuming does not advance time while hidden');
  visible = false;
  loop.sync();
  assert.equal(tasks.size, 0, 'an obscured view can suspend its loop');
  visible = true;
  loop.sync();
  win.dispatchEvent(new Event('pagehide'));
  assert.equal(tasks.size, 0, 'pagehide cancels the pending frame');
  win.dispatchEvent(new Event('pageshow'));
  assert.equal(tasks.size, 1, 'pageshow restores the pending frame');
  loop.dispose();
  assert.equal(tasks.size, 0, 'disposing a view cancels its frame');
}

{
  const { win, tasks, runtime } = environment();
  const element = { isConnected: true, hidden: false };
  let intersection, disconnected = false;
  win.IntersectionObserver = class {
    constructor(update) { intersection = update; }
    observe(target) { assert.equal(target, element); }
    disconnect() { disconnected = true; }
  };
  const loop = runtime.visibleLoop(() => {}, element);
  loop.sync();
  assert.equal(tasks.size, 1);
  intersection([{ isIntersecting: false }]);
  assert.equal(tasks.size, 0, 'an offscreen canvas releases its animation frame');
  intersection([{ isIntersecting: true }]);
  assert.equal(tasks.size, 1, 'an onscreen canvas resumes');
  loop.dispose();
  assert.equal(tasks.size, 0);
  assert.equal(disconnected, true);
}

{
  const { win, document, tasks, runtime } = environment();
  document.documentElement = { isConnected: true, hidden: false };
  let intersection, visible = true, frames = 0;
  win.IntersectionObserver = class {
    constructor(update) { intersection = update; }
    observe(target) { assert.equal(target, document.documentElement); }
  };
  const context = { runtime, document, frame: () => frames++, roomVisible: () => visible, tweens: [] };
  const roomLoop = vm.runInNewContext(source('app.js').match(/^  var roomLoop = .*;$/m)[0] + '\nroomLoop;', context);
  const tick = () => {
    const [id, fn] = tasks.entries().next().value;
    tasks.delete(id);
    fn(0);
  };
  roomLoop.sync();
  tick();
  intersection([{ isIntersecting: false }]);
  assert.equal(document.hidden, false);
  assert.equal(roomLoop.running(), false, 'scrolling the room iframe away cancels rendering without hiding its document');
  assert.equal(frames, 1);
  intersection([{ isIntersecting: true }]);
  tick();
  assert.equal(frames, 2, 'scrolling the room iframe back resumes rendering');
  visible = false;
  roomLoop.sync();
  assert.equal(roomLoop.running(), false, 'an onscreen iframe does not force a closed room to render');
  context.tweens.push({});
  roomLoop.sync();
  assert.equal(roomLoop.running(), true, 'transitions may still finish when only the room is hidden');
}

{
  const { win } = environment();
  const grain = { isTexture: true, dispose() { throw Error('shared grain disposed'); } };
  win.SpatialVoxel = { grainMap: grain };
  new Function('window', source('room.js'))(win);
  const room = win.SpatialRoom;
  const disposed = [];
  const asset = (name, props) => ({ ...props, dispose: () => disposed.push(name) });
  const texture = asset('texture', { isTexture: true });
  const geometry = asset('geometry');
  const material = asset('material', { map: texture, normalMap: texture, bumpMap: grain });
  const retained = asset('retained');
  const mesh = { geometry, material: [material, material] };
  const template = { traverse(fn) { fn({ geometry: retained }); } };
  room.retainTree(template);
  const tree = { parent: { remove(o) { assert.equal(o, tree); } }, traverse(fn) { fn(mesh); fn(mesh); template.traverse(fn); } };
  room.disposeTree(tree);
  assert.deepEqual(disposed, ['geometry', 'material', 'texture']);
  assert.deepEqual(room.releaseStats(), { geometries: 1, materials: 1, textures: 1, shadowMaps: 0 });
}

async function cacheTest() {
  const { runtime } = environment();
  const cache = runtime.byteCache(8);
  let fetches = 0;
  const fetch = () => { fetches++; return new ArrayBuffer(5); };
  const first = cache.load('a', fetch);
  assert.equal(cache.load('a', fetch), first, 'a pending model prefetch is reused');
  assert.equal(await first, await cache.load('a', fetch));
  await cache.load('b', fetch);
  assert.deepEqual(cache.stats(), { hits: 2, misses: 2, loads: 2, evicted: 1, entries: 1, pending: 0, bytes: 5, budget: 8 });
  await assert.rejects(cache.load('a', () => { throw Error('offline'); }), /offline/);
  await cache.load('a', fetch);
  assert.equal(fetches, 3);
  assert.equal(cache.stats().bytes, 5);
}

cacheTest().then(() => console.log('spatial-home runtime: ok'), error => { console.error(error); process.exitCode = 1; });
