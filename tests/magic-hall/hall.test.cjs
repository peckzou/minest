/* 魔法大礼堂: four House tables, dais, lectern, hourglasses, skies & card questions.
   node --test tests/magic-hall/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const P = require(path.join(ROOT, 'magic-hall/mh/plan.js'));

test('four 24-meter House banquet tables, clear aisles, raised staff dais & walkable entrance', () => {
  assert.equal(P.TABLES.length, 4);
  assert.equal(P.DEFAULT_HOUSES.length, 4);
  assert.ok(P.inside(0, 0), 'center nave aisle is walkable');
  assert.ok(P.inside(0, 16.5), 'entrance inside south double doors is walkable');
  assert.equal(P.floorY(0), 0);
  assert.equal(P.floorY(-15), P.HALL.daisY, 'north dais is elevated');
  for (const t of P.TABLES) {
    assert.ok(!P.inside(t.x, 0), t.id + ' banquet table blocks walking through it');
  }
});

test('four enchanted sky modes and House-Cup questions generated from cards', () => {
  assert.equal(P.SKIES.length, 4);
  const qs = P.buildQuestions(P.waterCards(), 77);
  assert.equal(qs.length, 9);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.equal(q.options.filter((o) => o === q.right).length, 1);
  }
});

test('Spatial Home portal registry lists great-hall and links to magic-hall/index.html', () => {
  const entry = fs.readFileSync(path.join(ROOT, 'my-world-interiors/entry.js'), 'utf8');
  assert.match(entry, /'great-hall':\{[^}]*magic-hall\/index\.html/);
});
