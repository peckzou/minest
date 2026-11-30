/* 我的物质世界: 500 things, 20 architectural buildings (including Clun House, Dream Garage & Marina Club), and .glb 3D assets.
   node --test tests/material-world/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const M = require(path.join(ROOT, 'material-world/mw/data.js'));

test('500 curated things across 6 stages of life, each with a sentence and three distinct ideas', () => {
  assert.equal(M.THINGS.length, 500);
  assert.equal(new Set(M.THINGS.map((t) => t.id)).size, 500);
  for (const t of M.THINGS) {
    for (const k of ['icon', 'name', 'en', 'about', 'model', 'color']) assert.ok(t[k], t.id + ' ' + k);
    assert.ok(M.STAGES[t.stage], t.id);
    assert.equal(t.ideas.length, 3, t.id);
    assert.equal(new Set(t.ideas).size, 3, t.id + ' unique ideas');
    t.ideas.forEach((i) => assert.ok(M.node(i), t.id + ' → ' + i));
    if (t.brand) assert.ok(M.brand(t.brand), t.id);
  }
  M.STAGES.forEach((s) => assert.ok(M.THINGS.filter((t) => t.stage === s.id).length >= 20, s.name + ' has rich collection'));
  // Includes Clun House, Dream Cars & Boats explicitly requested by the user!
  assert.ok(M.thing('clun_manor'), 'includes Clun House manor');
  assert.ok(M.thing('dream_v12') && M.thing('dream_911gt'), 'includes Dream Cars');
  assert.ok(M.thing('boat_yacht') && M.thing('boat_sloop'), 'includes Yachts & Sailboats');
});

test('20 architectural brand & theme buildings (including Clun, Dream Garage, Marina, Apple, Tesla, Coca-Cola), none empty', () => {
  assert.equal(M.BRANDS.length, 20);
  for (const id of ['apple', 'tesla', 'cocacola', 'clun', 'dreamcar', 'marina', 'lego', 'nike', 'ikea', 'nintendo', 'pampers']) {
    assert.ok(M.brand(id), 'has building ' + id);
  }
  for (const b of M.BRANDS) {
    assert.ok(M.THINGS.filter((t) => t.brand === b.id).length >= 2, b.name + ' has multiple exhibits');
  }
});

test('what the 500 things teach: every idea is reached, every subject is used, 1,500 threads', () => {
  const used = {};
  M.THINGS.forEach((t) => t.ideas.forEach((i) => { used[i] = (used[i] || 0) + 1; }));
  for (const n of M.NODES) {
    assert.ok(used[n.id] >= 2, n.id + ' is shared by multiple things');
    assert.ok(M.subject(n.subject));
  }
  for (const s of M.SUBJECTS) assert.ok(M.NODES.some((n) => n.subject === s.id));
  assert.equal(M.threads(), 1500);
});

test('zero loose ground items: all 500 items are shelved inside 20 Expo Buildings or 24 Multi-Tier Category Racks', () => {
  const L = M.layout(), ids = Object.keys(L.things);
  assert.equal(ids.length, 500);
  assert.equal(M.RACKS.length, 24);
  for (const t of M.THINGS) {
    const q = L.things[t.id];
    assert.ok(q.house || q.rack, t.id + ' must belong to an Expo building or a Category Display Rack (never loose on the grass!)');
    assert.ok(Math.hypot(q.x, q.z) < 175, t.id + ' is on the Expo island');
  }
  // Check 3D (x, shelfY/tier, z) slot separation so no two items occupy the same rack/building slot
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = L.things[ids[i]], b = L.things[ids[j]];
      const ay = a.shelfY != null ? a.shelfY : (a.tier || 0) * 1.1;
      const by = b.shelfY != null ? b.shelfY : (b.tier || 0) * 1.1;
      assert.ok(Math.hypot(a.x - b.x, ay - by, a.z - b.z) > 0.85, ids[i] + ' / ' + ids[j] + ' distinct 3D shelf slot');
    }
  }
  const hids = Object.keys(L.houses);
  assert.equal(hids.length, 20);
  for (let i = 0; i < hids.length; i++) {
    for (let j = i + 1; j < hids.length; j++) {
      const d = Math.hypot(L.houses[hids[i]].x - L.houses[hids[j]].x, L.houses[hids[i]].z - L.houses[hids[j]].z);
      assert.ok(d >= 34, hids[i] + ' & ' + hids[j] + ' are widely separated (' + d.toFixed(1) + 'm)');
    }
  }
  const rids = Object.keys(L.racks);
  assert.equal(rids.length, 24);
  for (const rid of rids) assert.ok(L.racks[rid].n >= 4, rid + ' has categorized items');
});

test('all 500 items resolve to valid binary glTF 2.0 (.glb) 3D models with CC0 attribution', () => {
  const attr = JSON.parse(fs.readFileSync(path.join(ROOT, 'material-world/models/ATTRIBUTION.json'), 'utf8'));
  const documented = new Set([...Object.keys(attr.polyPizzaCC0 || {}), ...(attr.sculptedCAD_CC0 || [])]);
  const checkedModels = new Set();
  for (const t of M.THINGS) {
    const file = (t.model || t.id) + '.glb';
    if (checkedModels.has(file)) continue;
    checkedModels.add(file);
    const fp = path.join(ROOT, 'material-world/models', file);
    assert.ok(fs.existsSync(fp), file + ' exists');
    const buf = fs.readFileSync(fp);
    assert.equal(buf.toString('ascii', 0, 4), 'glTF', file + ' has glTF magic');
    assert.equal(buf.readUInt32LE(4), 2, file + ' is glTF 2.0');
    assert.ok(buf.length > 2000, file + ' has geometry');
    assert.ok(documented.has(file), file + ' is in ATTRIBUTION.json');
  }
});

test('all 20 buildings construct cleanly into a few merged meshes with glazing, roofs and zero NaNs', () => {
  const vm = require('node:vm'), box = { console };
  box.window = box; box.self = box; vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'philosophers-island/vendor/three.min.js'), 'utf8'), box);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'material-world/mw/houses.js'), 'utf8'), box);
  const T = box.THREE, HS = box.MaterialHouses;
  assert.deepEqual([...HS.ids].sort(), M.BRANDS.map((b) => b.id).sort());
  for (const b of M.BRANDS) {
    const n = Math.min(5, M.THINGS.filter((t) => t.brand === b.id).length), w = Math.max(7.2, n * 2.68 + 2.6), g = new T.Group(), info = HS.build(T, b.id, w, n * 2.55, g);
    assert.ok(g.children.length >= 2 && g.children.length <= 6, b.id + ' merged meshes: ' + g.children.length);
    let tris = 0, top = 0;
    for (const m of g.children) {
      const p = m.geometry.attributes.position;
      tris += p.count / 3;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        assert.ok(y === y, b.id + ' NaN');
        if (y > top) top = y;
      }
    }
    assert.ok(tris > 1200, b.id + ' has rich architectural detail: ' + tris + ' triangles');
    assert.ok(top > 4.2, b.id + ' stands multi-storey tall: ' + top.toFixed(1));
    assert.ok(info.y > 2 && info.ink, b.id + ' fascia placement');
  }
});
