/* 我的物质世界: the fifty things, the houses, the threads.  node --test tests/material-world/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const M = require(path.join(ROOT, 'material-world/mw/data.js'));
test('fifty things, each in a stage of life, each with a sentence and three ideas that exist', () => {
  assert.equal(M.THINGS.length, 50); assert.equal(new Set(M.THINGS.map((t) => t.id)).size, 50);
  for (const t of M.THINGS) { for (const k of ['icon', 'name', 'en', 'about', 'shape', 'color']) assert.ok(t[k], t.id + ' ' + k); assert.ok(M.STAGES[t.stage], t.id); assert.equal(t.ideas.length, 3, t.id); assert.equal(new Set(t.ideas).size, 3); t.ideas.forEach((i) => assert.ok(M.node(i), t.id + ' → ' + i)); if (t.brand) assert.ok(M.brand(t.brand), t.id); }
  M.STAGES.forEach((s) => assert.ok(M.THINGS.some((t) => t.stage === s.id), s.name + ' has things'));
});
test('eight brand houses, Apple, Tesla and Coca-Cola among them, none empty', () => {
  assert.equal(M.BRANDS.length, 8); for (const id of ['apple', 'tesla', 'cocacola']) assert.ok(M.brand(id));
  for (const b of M.BRANDS) assert.ok(M.THINGS.filter((t) => t.brand === b.id).length >= 1, b.name);
});
test('what the things teach: every idea is reached, every subject is used, ideas are shared', () => {
  const used = {}; M.THINGS.forEach((t) => t.ideas.forEach((i) => { used[i] = (used[i] || 0) + 1; }));
  for (const n of M.NODES) { assert.ok(used[n.id] >= 2, n.id + ' is shared by at least two things'); assert.ok(M.subject(n.subject)); }
  for (const s of M.SUBJECTS) assert.ok(M.NODES.some((n) => n.subject === s.id));
  assert.equal(M.threads(), 150);
});
test('where things stand: on the 3x expanded island, houses widely separated, ideas under it', () => {
  const L = M.layout(), ids = Object.keys(L.things); assert.equal(ids.length, 50);
  for (const id of ids) assert.ok(Math.hypot(L.things[id].x, L.things[id].z) < 88, id + ' is on the land');
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) assert.ok(Math.hypot(L.things[ids[i]].x - L.things[ids[j]].x, L.things[ids[i]].z - L.things[ids[j]].z) > 2, ids[i] + ' / ' + ids[j]);
  const hids = Object.keys(L.houses); assert.equal(hids.length, 8);
  for (let i = 0; i < hids.length; i++) for (let j = i + 1; j < hids.length; j++) {
    const d = Math.hypot(L.houses[hids[i]].x - L.houses[hids[j]].x, L.houses[hids[i]].z - L.houses[hids[j]].z);
    assert.ok(d >= 34, hids[i] + ' & ' + hids[j] + ' are widely separated (' + d.toFixed(1) + 'm)');
  }
});
test('all 50 items have real binary glTF 2.0 (.glb) 3D models and CC0 attribution', () => {
  const attr = JSON.parse(fs.readFileSync(path.join(ROOT, 'material-world/models/ATTRIBUTION.json'), 'utf8'));
  const documented = new Set([...Object.keys(attr.polyPizzaCC0 || {}), ...(attr.sculptedCAD_CC0 || [])]);
  for (const t of M.THINGS) {
    const file = t.id + '.glb';
    const fp = path.join(ROOT, 'material-world/models', file);
    assert.ok(fs.existsSync(fp), file + ' exists');
    const buf = fs.readFileSync(fp);
    assert.equal(buf.toString('ascii', 0, 4), 'glTF', file + ' has glTF magic');
    assert.equal(buf.readUInt32LE(4), 2, file + ' is glTF 2.0');
    assert.ok(buf.length > 2000, file + ' has geometry');
    assert.ok(documented.has(file), file + ' is in ATTRIBUTION.json');
  }
});
test('the eight houses are buildings: each builds into a few merged meshes with windows, a roof and no bad numbers', () => {
  const vm = require('node:vm'), box = { console };
  box.window = box; box.self = box; vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'philosophers-island/vendor/three.min.js'), 'utf8'), box);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'material-world/mw/houses.js'), 'utf8'), box);
  const T = box.THREE, HS = box.MaterialHouses;
  assert.deepEqual([...HS.ids].sort(), M.BRANDS.map((b) => b.id).sort());
  for (const b of M.BRANDS) {
    const n = M.THINGS.filter((t) => t.brand === b.id).length, w = Math.max(7.2, n * 2.68 + 2.6), g = new T.Group(), info = HS.build(T, b.id, w, n * 2.55, g);
    assert.ok(g.children.length >= 3 && g.children.length <= 6, b.id + ' is a few meshes, not hundreds: ' + g.children.length);
    let tris = 0, top = 0; for (const m of g.children) { const p = m.geometry.attributes.position; tris += p.count / 3; for (let i = 0; i < p.count; i++) { const y = p.getY(i); assert.ok(y === y, b.id + ' NaN'); if (y > top) top = y; } }
    assert.ok(tris > 2500, b.id + ' has detail: ' + tris + ' triangles'); assert.ok(top > 4.5, b.id + ' stands taller than one storey: ' + top.toFixed(1));
    assert.ok(g.children.some((m) => /gloss|glass/.test(m.name)), b.id + ' has glazing'); assert.ok(info.y > 2 && info.ink, b.id + ' says where its name goes');
  }
});
