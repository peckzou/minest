const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..', '..');
const dir = path.join(root, 'steam-railway-world');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const R = require(path.join(dir, 'rail-core.js'));

test('the page loads files that exist and has its controls', () => {
  const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  assert.ok(srcs.length >= 6);
  for (const s of srcs) assert.ok(fs.existsSync(path.join(dir, s)), s);
  assert.ok(fs.existsSync(path.join(dir, 'style.css')));
  for (const id of ['view', 'caption', 'run', 'throttle', 'whistle', 'train', 'light', 'sound']) assert.match(html, new RegExp(`id="${id}"`));
  const scene = fs.readFileSync(path.join(dir, 'scene.js'), 'utf8');
  for (const v of [...html.matchAll(/data-view="([^"]+)"/g)].map(m => m[1])) assert.match(scene, new RegExp(`\\b${v}: \\{`), v);
  assert.match(scene, /prefers-reduced-motion/);
});

test('two closed lines with tunnels and all four kinds of bridge', () => {
  assert.strictEqual(R.lines.length, 2);
  for (const line of R.lines) {
    assert.ok(line.length > 200, line.id);
    assert.ok(line.tunnels.length >= 2, line.id + ' tunnels');
    const S = line.samples, a = S[0], z = S[S.length - 1];
    assert.ok(Math.hypot(a.x - z.x, a.z - z.z) < line.step * 1.5, 'closed');
    for (const p of S) { assert.ok(Math.abs(p.x) < R.SIZE.x - 2 && Math.abs(p.z) < R.SIZE.z - 2, 'on the table'); assert.ok(Math.abs(p.grade) < 0.09, 'grade ' + p.grade); }
  }
  assert.deepStrictEqual(R.BRIDGES.map(b => b.kind).sort(), ['girder', 'trestle', 'truss', 'viaduct']);
});

test('the land is levelled under open track, stands over tunnels and falls away under bridges', () => {
  for (const line of R.lines) {
    const S = line.samples;
    for (let i = 0; i < S.length; i += 3) {
      const p = S[i], h = R.height(p.x, p.z).h;
      if (p.kind === 'open' && p.level === 1) assert.ok(Math.abs(h - (p.y - R.BED)) < 0.12, `${line.id} ${i} open ${h} ${p.y}`);
      if (p.kind === 'tunnel') assert.ok(h > p.y + 2.5, `${line.id} ${i} roof ${h}`);
    }
    for (const b of R.BRIDGES.filter(x => R.lines[x.line] === line)) { const p = S[b.c]; assert.ok(R.height(p.x, p.z).h < p.y - 0.7, b.kind + ' clear below'); }
  }
});

test('trains keep to the line: position is continuous and wraps', () => {
  for (const line of R.lines) {
    let prev = line.at(0);
    for (let s = 0.5; s <= line.length + 1; s += 0.5) { const p = line.at(s, {}); assert.ok(Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z) < 0.56); assert.ok(Math.abs(Math.hypot(p.tx, p.tz) - 1) < 0.05); prev = p; }
    const a = line.at(3), b = line.at(3 + line.length);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6);
  }
});

test('roads stay off the tracks and the road bridge spans the river', () => {
  for (const rd of R.ROADS) for (const p of rd.samples) for (const line of R.lines) assert.ok(R.nearest(line, p.x, p.z).d > 2, rd.id);
  const b = R.ROAD_BRIDGE; assert.ok(R.riverDist((b.x0 + b.x1) / 2, b.z) < 2);
  assert.ok(R.roadY(10, b.z) > R.WATER + 0.8);
});

test('the scene modules build in three.js without a browser', () => {
  const ctx = { console, Float32Array, Uint8Array, Math, JSON, Map, Set };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.SteamRail = R;
  const canvas = () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (t, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true }) });
  ctx.document = { createElement: canvas, createElementNS: canvas };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'vendor', 'three.min.js'), 'utf8'), ctx);
  for (const f of ['rail-build.js', 'rail-extras.js', 'rail-town.js', 'rail-train.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
  const T = ctx.THREE, scene = new T.Scene();
  ctx.SteamRailBuild.buildLand(scene, 'low'); ctx.SteamRailBuild.buildTrack(scene, 'low');
  const town = ctx.SteamRailTown.build(scene, 'low');
  for (const n of ['Land', 'Water', 'Track', 'Station', 'Village-Vale', 'Village-Eastbank', 'Village-Highfold', 'Halt', 'Fair', 'BigWheel', 'Carousel', 'EngineShed', 'Turntable', 'Mine', 'Sawmill', 'Farm', 'Windmill', 'MillWheel', 'Roads', 'RoadBridge', 'Trees', 'Rocks', 'Balloon', 'Bridge-truss', 'Bridge-girder', 'Bridge-trestle', 'Bridge-viaduct', 'Portal']) assert.ok(scene.getObjectByName(n), n);
  let portals = 0; scene.traverse(o => { if (o.name === 'Portal') portals++; });
  assert.strictEqual(portals, R.lines.reduce((n, l) => n + l.tunnels.length * 2, 0));
  assert.ok(town.signals.length >= 6); assert.ok(town.trees > 1000);
  town.extras.update(0.1, 1);
  const train = ctx.SteamRailTrain.makeTrain(scene, R.lines[0], { name: 't', seed: 1, body: 0x1f4a36, wheel: 0x8a1f1a, coach: 0x7a1f22, cars: ['coach', 'coach'], start: 50, cruise: 7, dir: 1, stops: [{ s: 120, wait: 2 }] });
  assert.strictEqual(train.cars.length, 4);
  let waited = false; for (let i = 0; i < 1200; i++) { ctx.SteamRailTrain.step(train, 0.05, true); if (train.state === 'wait') { waited = true; assert.ok(Math.abs(train.s - 120) < 0.3, 'stops at the platform'); } }
  assert.ok(waited, 'the train calls at its stop'); assert.ok(train.spin > 150 && train.state !== 'wait', 'and leaves again');
  const lo = train.cars[0], near = R.nearest(R.lines[0], lo.position.x, lo.position.z);
  assert.ok(near.d < 0.3, 'locomotive on the rails');
});
