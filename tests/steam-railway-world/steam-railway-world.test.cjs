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
  for (const id of ['view', 'caption', 'run', 'light', 'sound', 'desk', 'trains', 'throttle', 'brake', 'doors', 'cargo', 'blower', 'whistle', 'status', 'build', 'builder', 'lay', 'lay-done', 'undo', 'clear']) assert.match(html, new RegExp(`id="${id}"`));
  const scene = fs.readFileSync(path.join(dir, 'scene.js'), 'utf8');
  for (const v of [...html.matchAll(/data-view="([^"]+)"/g)].map(m => m[1])) assert.match(scene, new RegExp(`\\b${v}: \\{`), v);
  assert.match(scene, /prefers-reduced-motion/);
  const ext = fs.readFileSync(path.join(dir, 'rail-extras.js'), 'utf8') + fs.readFileSync(path.join(dir, 'rail-expo.js'), 'utf8');
  for (const m of [...html.matchAll(/data-model="([^"]+)"/g)].map(x => x[1])) assert.match(ext, new RegExp(`\\b${m}\\b`), 'model ' + m);
});

test('closed lines with tunnels and every kind of bridge', () => {
  assert.ok(R.lines.length >= 3); assert.ok(R.lines.reduce((n, l) => n + l.tunnels.length, 0) >= 5);
  assert.ok(R.SIZE.x * R.SIZE.z >= 64 * 40 * 5, 'five times the first table');
  for (const line of R.lines) {
    assert.ok(line.length > 90, line.id);

    const S = line.samples, a = S[0], z = S[S.length - 1];
    assert.ok(Math.hypot(a.x - z.x, a.z - z.z) < line.step * 1.5, 'closed');
    for (const p of S) { assert.ok(Math.abs(p.x) < R.SIZE.x - 2 && Math.abs(p.z) < R.SIZE.z - 2, 'on the table'); assert.ok(Math.abs(p.grade) < 0.09, 'grade ' + p.grade); }
  }
  assert.deepStrictEqual([...new Set(R.BRIDGES.map(b => b.kind))].sort(), ['flyover', 'girder', 'trestle', 'truss', 'viaduct']);
});

test('the flyover carries the loop over itself with room for a train', () => {
  const b = R.BRIDGES.find(x => x.kind === 'flyover'), S = R.lines[b.line].samples, top = S[b.c];
  const under = S.filter(p => Math.hypot(p.x - top.x, p.z - top.z) < 0.6 && p.y < top.y - 1);
  assert.ok(under.length > 0, 'the same line passes below');
  for (const p of under) { assert.ok(top.y - p.y >= 3.5, 'clearance ' + (top.y - p.y)); assert.strictEqual(p.kind, 'open'); }
  assert.strictEqual(top.kind, 'bridge');
});

test('the layout is data: lines, places and trains can be added to it', () => {
  const L = R.LAY;
  assert.ok(L.trains.length >= 3);
  for (const t of L.trains) assert.ok(R.lines.some(l => l.id === t.line), t.name);
  for (const p of L.places) assert.ok(Math.abs(p.x) < R.SIZE.x && Math.abs(p.z) < R.SIZE.z, p.type);
  for (const b of L.bridges) assert.ok(L.lines.some(l => l.id === b.line));
  assert.ok(L.validLine([[0, 0], [20, 0], [20, 20], [0, 20]]));
  assert.ok(!L.validLine([[5, 5], [5, 5], [5, 5], [5, 5]]), 'four clicks on one spot are not a line');
  assert.ok(!L.validLine([[0, 0], [20, 0], [20, 1], [0, 1]]), 'too thin to turn round');
  for (const rd of R.ROADS) for (const p of rd.samples) for (const l of R.lines) assert.ok(R.nearest(l, p.x, p.z).d > 2 || rd.id === 'valley', rd.id + ' clear of the rails');
});

test('the land is levelled under open track, stands over tunnels and falls away under bridges', () => {
  for (const line of R.lines) {
    const S = line.samples;
    for (let i = 0; i < S.length; i += 3) {
      const p = S[i], h = R.height(p.x, p.z).h;
      if (p.kind === 'open' && p.level === 1) assert.ok(Math.abs(h - (p.y - R.BED)) < 0.12, `${line.id} ${i} open ${h} ${p.y}`);
      if (p.kind === 'bridge') assert.ok(h < p.y - R.BED + 0.01, `${line.id} ${i} bank over the deck ${h} ${p.y}`);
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

test('the scene modules build in three.js without a browser, and the levers work', () => {
  const ctx = { console, Float32Array, Uint8Array, Math, JSON, Map, Set };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.SteamRail = R;
  const canvas = () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (t, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true }) });
  ctx.document = { createElement: canvas, createElementNS: canvas };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'vendor', 'three.min.js'), 'utf8'), ctx);
  for (const f of ['rail-surface.js', 'rail-build.js', 'rail-train.js', 'rail-extras.js', 'rail-expo.js', 'rail-town.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
  const T = ctx.THREE, scene = new T.Scene();
  ctx.SteamRailBuild.buildLand(scene, 'low'); ctx.SteamRailBuild.buildTrack(scene, 'low');
  const town = ctx.SteamRailTown.build(scene, 'low');
  for (const n of ['Land', 'Water', 'Track', 'Station', 'Village-Vale', 'Village-Eastbank', 'Village-Highfold', 'Halt', 'Fair', 'BigWheel', 'Carousel', 'EngineShed', 'Turntable', 'Mine', 'Sawmill', 'Farm', 'Windmill', 'MillWheel', 'Roads', 'RoadBridge', 'Trees', 'Rocks', 'Balloon', 'Bridge-truss', 'Bridge-girder', 'Bridge-trestle', 'Bridge-viaduct', 'Bridge-flyover', 'Halt-NORTHROW', 'Halt-SOUTHROW', 'Yard', 'Castle', 'Sidings', 'Roundhouse', 'ExpoTurntable', 'LocoParade', 'Museum', 'CoalingTower', 'SignalBox', 'Works', 'Pavilion', 'Hotel', 'MiniRailway', 'Footbridge', 'Windpump', 'Lighthouse', 'Village-Northrow', 'Village-Westmere', 'Portal']) assert.ok(scene.getObjectByName(n), n);
  const halts = []; scene.traverse(o => { if (o.name && o.name.startsWith('Halt-')) halts.push(o); });
  assert.ok(halts.length >= 6); for (const h of halts) assert.ok(h.userData.clear > 1.3, `${h.name} stands on a track: ${h.userData.clear}`);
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
  // every placed model type is in the registry, and one more can be registered and placed
  for (const p of R.LAY.places) assert.strictEqual(typeof R.models[p.type], 'function', p.type);
  let made = 0; R.models.testModel = () => { made++; }; assert.ok(town.extras.place({ type: 'testModel', x: 0, z: 60 })); assert.strictEqual(made, 1);
  assert.strictEqual(town.extras.place({ type: 'nothing', x: 0, z: 0 }), false);
  // the levers
  const Tr = ctx.SteamRailTrain, run = (t, n, on = true) => { for (let i = 0; i < n; i++) Tr.step(t, 0.05, on); };
  const pass = Tr.makeTrain(scene, R.lines[2], { name: 'p', seed: 2, body: 1, wheel: 1, coach: 1, cars: ['coach', 'box', 'coal', 'log'], start: 300, cruise: 8, dir: 1, stops: [] });
  run(pass, 200); assert.ok(pass.v > 5, 'running'); assert.strictEqual(pass.doors, 0, 'doors stay shut on the move');
  assert.notStrictEqual(Tr.control(pass, 'doors', true), true, 'no opening on the move'); assert.notStrictEqual(Tr.control(pass, 'cargo', false), true);
  const v1 = pass.v; Tr.control(pass, 'throttle', 1.6); run(pass, 200); assert.ok(pass.v > v1 * 1.3, 'the regulator speeds it up');
  Tr.control(pass, 'brake', true); run(pass, 300); assert.strictEqual(pass.v, 0, 'the brake stops it');
  assert.strictEqual(Tr.control(pass, 'doors', true), true); run(pass, 40); assert.strictEqual(pass.doors, 1, 'doors open');
  const door = pass.cars[2].userData.doors[0]; assert.ok(Math.abs(door.d.position.z - door.z) > 0.25, 'the door leaf has slid');
  Tr.control(pass, 'brake', false); const s0 = pass.spin; run(pass, 100); assert.strictEqual(pass.spin, s0, 'held while the doors are open');
  Tr.control(pass, 'doors', false); run(pass, 200); assert.ok(pass.spin > s0 + 5, 'leaves once they close');
  Tr.control(pass, 'brake', true); run(pass, 300);
  const coal = pass.cars[4].children.find(o => o.userData.live && o.scale.z > 2), logs = pass.cars[5].children.filter(o => o.userData.live && o.position.y > 0.6 && Math.abs(o.rotation.x - Math.PI / 2) < 0.01);
  assert.strictEqual(logs.length, 5);
  assert.ok(coal.visible && logs.every(l => l.visible), 'loaded to start with');
  assert.strictEqual(Tr.control(pass, 'cargo', false), true); run(pass, 20); assert.ok(pass.loading && pass.cargo < 1 && pass.cargo > 0.5, 'unloading takes time');
  run(pass, 200); assert.strictEqual(pass.cargo, 0); assert.ok(!coal.visible && logs.every(l => !l.visible), 'the wagons are empty');
  Tr.control(pass, 'cargo', true); Tr.control(pass, 'brake', false); const s1 = pass.spin; run(pass, 60); assert.strictEqual(pass.spin, s1, 'held while loading');
  run(pass, 300); assert.strictEqual(pass.cargo, 1); assert.ok(coal.visible && pass.spin > s1, 'loaded and away');
  const goods = Tr.makeTrain(scene, R.lines[1], { name: 'g', seed: 3, body: 1, wheel: 1, cars: ['box', 'caboose'], start: 10, cruise: 5, dir: 1, stops: [] });
  assert.notStrictEqual(Tr.control(goods, 'doors', true), true, 'a goods train has no passenger doors');
  Tr.control(goods, 'blower', true); assert.ok(goods.blower); Tr.control(goods, 'whistle'); assert.ok(goods.whistle);
});

// the page with things a visitor saved in the browser: a fresh process, so the layout reads them as it loads
function withSaved(saved, body) {
  const code = `globalThis.localStorage = { getItem: () => ${JSON.stringify(JSON.stringify(saved))}, setItem() {} }; const R = require(${JSON.stringify(path.join(dir, 'rail-core.js'))}); ${body}`;
  return require('node:child_process').execFileSync(process.execPath, ['-e', code], { encoding: 'utf8' }).trim();
}

test('a loop the visitor saved is built on the next visit', () => {
  const out = withSaved({ places: [], lines: [{ pts: [[-20, 52], [-6, 52], [-6, 62], [-20, 62]] }], order: ['line'] }, "const l = R.lines[R.lines.length - 1]; console.log(l.user, Math.round(l.length) > 30, R.LAY.trains.some(t => t.line === l.id));");
  assert.strictEqual(out, 'true true true');
});

test('the river runs clear under every line that crosses it', () => {
  for (const line of R.lines) line.samples.forEach((p, i) => {
    if (R.riverDist(p.x, p.z) > 1.2) return;
    assert.strictEqual(p.kind, 'bridge', `${line.id} ${i} crosses the river without a bridge`);
    assert.ok(R.height(p.x, p.z).h < R.WATER, `${line.id} ${i} riverbed ${R.height(p.x, p.z).h}`);
  });
});

test('what was added has an id: the newest is undone first, and what was saved before ids keeps its order', () => {
  const L = R.LAY, keep = L.additions;
  L.additions = { places: [], lines: [], order: [], seq: 0 };
  const a = L.add('place', { type: 'house', x: 1, z: 60 }), b = L.add('line', { pts: [[0, 0], [20, 0], [20, 20], [0, 20]] }), c = L.add('place', { type: 'tank', x: 3, z: 60 });
  assert.deepStrictEqual([a.id, b.id, c.id], [1, 2, 3]); assert.strictEqual(L.newest(), 3);
  L.remove(L.newest()); assert.strictEqual(L.newest(), 2); assert.strictEqual(L.additions.places.length, 1);
  L.remove(L.newest()); assert.strictEqual(L.additions.lines.length, 0); assert.strictEqual(L.newest(), 1);
  L.additions = keep;
  const old = L.read(JSON.stringify({ places: [{ type: 'house', x: 1, z: 60 }, { type: 'tank', x: 3, z: 60 }], lines: [{ pts: [[0, 0], [20, 0], [20, 20], [0, 20]] }, { pts: [[5, 5], [5, 5], [5, 5], [5, 5]] }], order: ['place', 'line', 'place'] }));
  assert.strictEqual(old.lines.length, 1, 'a line that cannot be built is dropped');
  assert.deepStrictEqual(old.places.map(p => p.id), [1, 3]); assert.strictEqual(old.lines[0].id, 2); assert.deepStrictEqual(old.order, [1, 2, 3]);
  const on = { x: 0, z: 0, on: 'west' };
  assert.ok(L.validJoin([on, { x: 5, z: 5 }, { x: 10, z: 0, on: 'west' }]));
  assert.ok(!L.validJoin([on, { x: 5, z: 5 }, { x: 10, z: 0, on: 'main' }]), 'both ends on one line');
  assert.ok(!L.validJoin([{ x: 0, z: 0 }, { x: 5, z: 5 }, { x: 10, z: 0, on: 'west' }]), 'it starts on a line');
  assert.ok(!L.validJoin([on, { x: 1, z: 1 }, { x: 10, z: 0, on: 'west' }]), 'points three metres apart');
});

test('a line joined to the west line shares its rails, and its switch sends a train round it and back', () => {
  const w = R.lines.find(l => l.id === 'west'), S = w.samples, n = S.length, at = f => S[Math.floor(n * f)];
  const nodes = [{ x: at(0.3).x, z: at(0.3).z, on: 'west' }].concat([0.34, 0.375, 0.41].map(f => ({ x: at(f).x - at(f).tz * 6, z: at(f).z + at(f).tx * 6 })), [{ x: at(0.45).x, z: at(0.45).z, on: 'west' }]);
  const out = JSON.parse(withSaved({ places: [], lines: [{ nodes, thrown: true }], order: [] }, `
    const j = R.lines[R.lines.length - 1], w = j.from, shared = j.samples.filter(p => p.shared);
    let dev = 0; shared.forEach(p => { if (p.s > j.joinS + 7 && p.s < j.length - 7) dev = Math.max(dev, R.nearest(w, p.x, p.z).d); });
    globalThis.window = globalThis; window.SteamRail = R; window.THREE = { Group: function () {} };
    const mod = (v, L) => ((v % L) + L) % L;
    // the routing alone: a train is a point with a length
    const src = require('fs').readFileSync(${JSON.stringify(path.join(dir, 'rail-train.js'))}, 'utf8');
    const body = src.slice(src.indexOf('  const mod = '), src.indexOf('  function step('));
    const route = new Function('R', body + '; return route;')(R);
    const t = { line: w, s: mod(j.fromS - 30, w.length), dir: 1, length: 14, state: 'run', stops: [{ s: 5, wait: 1 }] };
    const log = []; let onBranch = 0;
    for (let k = 0; k < 4000; k++) { if (k === 900) j.thrown = false; route(t); t.s = mod(t.s + 0.2, t.line.length); if (log[log.length - 1] !== t.line.id) log.push(t.line.id); if (t.line === j && !t.line.samples[t.line.at(t.s, {}).i].shared) onBranch++; }
    console.log(JSON.stringify({ id: j.id, joined: j.joined, thrown0: R.LAY.additions.lines[0].thrown, from: w.id, shared: shared.length, own: j.samples.length - shared.length, dev, log, onBranch, stops: t.stops.length, lent: j.tunnels.length, bridges: R.BRIDGES.filter(b => R.lines[b.line] === j).length }));`));
  assert.strictEqual(out.joined, true); assert.strictEqual(out.from, 'west'); assert.ok(out.thrown0);
  assert.ok(out.shared > 400 && out.own > 100, 'most of the loop is the west line, the rest is new track');
  assert.ok(out.dev < 0.02, 'on the shared stretch it is on the west rails: ' + out.dev);
  assert.deepStrictEqual(out.log, ['west', out.id, 'west'], 'thrown: onto the joined line; put back: home again');
  assert.ok(out.onBranch > 50, 'it ran over the new track'); assert.strictEqual(out.stops, 1, 'home again it has its stops back');
});

test('a joined line goes with the loop it was joined to, and one that no longer reaches its line is dropped', () => {
  const L = R.LAY, keep = L.additions;
  L.additions = { places: [], lines: [], order: [], seq: 0 };
  const loop = L.add('line', { pts: [[0, 0], [40, 0], [40, 40], [0, 40]] });
  L.add('line', { nodes: [{ x: 0, z: 0, on: 'user' + loop.id }, { x: 10, z: -8 }, { x: 40, z: 0, on: 'user' + loop.id }], thrown: true });
  L.remove(loop.id); assert.strictEqual(L.additions.lines.length, 0); assert.deepStrictEqual(L.additions.order, []);
  L.additions = keep;
  const out = withSaved({ places: [], lines: [{ nodes: [{ x: 60, z: 80, on: 'west' }, { x: 70, z: 84 }, { x: 80, z: 80, on: 'west' }], thrown: true }], order: [] }, "console.log(R.LAY.additions.lines.length, R.lines.some(l => l.joined));");
  assert.strictEqual(out, '0 false');
});
