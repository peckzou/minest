/* 文学世界: the works, the island, and that it still matches the Philosophers' Island's block tables.  node --test tests/literature-world/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '../..'), D = require(path.join(root, 'literature-world/lit/data.js')), LW = require(path.join(root, 'literature-world/lit/world.js'));

test('four districts: ten classics, six films, six animated films, six picture books', () => {
  const n = {}; D.WORKS.forEach((w) => { n[w.district] = (n[w.district] || 0) + 1; });
  assert.deepEqual(n, { classics: 10, film: 6, animation: 6, picture: 6 });
  assert.equal(new Set(D.WORKS.map((w) => w.id)).size, 28); assert.equal(D.DISTRICTS.length, 4);
  assert.ok(/不是公认的排名/.test(D.LIST_NOTE), 'the top ten says it is a selection');
});
test('every work has what the card shows, and its doors lead somewhere else, at least one into another district', () => {
  for (const w of D.WORKS) {
    for (const k of ['icon', 'name', 'en', 'by', 'year', 'about', 'ask']) assert.ok(String(w[k]).trim(), w.id + ' ' + k);
    assert.equal(w.threads.length, 3, w.id); assert.ok(w.next.length >= 1 && w.next.length <= 3, w.id);
    assert.ok(/[？?]$/.test(w.ask), w.id + ' carries a question');
    assert.ok(w.about.length <= 60, w.id + ' is said in a sentence or two');
    for (const n of w.next) { assert.ok(D.byId(n), w.id + ' → ' + n); assert.notEqual(n, w.id); }
    assert.ok(w.next.some((n) => D.byId(n).district !== w.district), w.id + ' has a door out of its district');
    assert.equal(w.color.length, 3);
  }
});
test('the island: a house for every work, its doorway open, level ground to arrive on, the stand inside', () => {
  const w = LW.create(D.WORKS); assert.equal(w.houses.length, 28);
  for (const h of w.houses) {
    const dx = Math.floor(h.door.x), dz = Math.floor(h.door.z), ex = Math.floor(h.entry.x), ez = Math.floor(h.entry.z);
    assert.equal(w.get(dx, h.g, dz), 0, h.id + ' doorway'); assert.equal(w.get(dx, h.g + 1, dz), 0, h.id + ' doorway is two high');
    assert.equal(w.get(ex, h.entry.y, ez), 0, h.id + ' arrival is free'); assert.equal(w.get(ex, h.entry.y + 1, ez), 0); assert.notEqual(w.get(ex, h.entry.y - 1, ez), 0, h.id + ' arrival has ground');
    assert.ok(Math.abs(h.entry.y - h.g) <= 1, h.id + ' at most one step up to the door');
    assert.equal(w.get(Math.floor(h.stand.x), h.g, Math.floor(h.stand.z)), LW.B.OAKC, h.id + ' has its lectern'); assert.equal(w.get(Math.floor(h.stand.x), h.g + 1, Math.floor(h.stand.z)), 0, h.id + ' the book lies open on it');
    assert.equal(LW.districtAt(Math.floor(h.x), Math.floor(h.z)), h.district, h.id + ' stands in its own district');
  }
  for (let i = 0; i < w.houses.length; i++) for (let j = i + 1; j < w.houses.length; j++) assert.ok(Math.abs(w.houses[i].x - w.houses[j].x) >= 11 || Math.abs(w.houses[i].z - w.houses[j].z) >= 11, 'no two houses touch');
  assert.equal(w.get(Math.floor(w.spawn.x), w.spawn.y, Math.floor(w.spawn.z)), 0); assert.notEqual(w.get(Math.floor(w.spawn.x), w.spawn.y - 1, Math.floor(w.spawn.z)), 0);
  assert.equal(w.props.roofs.length, 22, 'a pitched roof on every house but the six cinemas'); assert.ok(w.props.tufts.length > 800, 'grass and flowers');
  assert.equal(JSON.stringify(LW.create(D.WORKS).houses), JSON.stringify(w.houses), 'the same island every time');
});
test('the block and tile tables are still the Philosophers\' Island\'s (its mesher and textures are used as they are)', () => {
  const PI = require(path.join(root, 'philosophers-island/pi-world/world.js'));
  assert.deepEqual(LW.T, PI.T); assert.deepEqual(LW.B, PI.B);
  assert.equal(JSON.stringify(LW.BI), JSON.stringify(PI.BI));
});
test('the page loads the island\'s own three.js, textures and mesher, and its scripts in order', () => {
  const s = fs.readFileSync(path.join(root, 'literature-world/index.html'), 'utf8'), at = (x) => s.indexOf(x);
  for (const f of ['../philosophers-island/vendor/three.min.js', '../philosophers-island/pi-world/textures.js', '../philosophers-island/pi-world/mesher.js']) assert.ok(fs.existsSync(path.join(root, 'literature-world', f.split('?')[0])), f);
  assert.ok(at('three.min.js') < at('lit/data.js') && at('lit/data.js') < at('lit/world.js') && at('lit/world.js') < at('pi-world/textures.js') && at('pi-world/mesher.js') < at('lit/app.js'));
});
