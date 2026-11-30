/* 地下魔药课教室: room bounds, collision, 6 cauldrons & 3-step card-driven potion recipes.
   node --test tests/magic-potions/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const P = require(path.join(ROOT, 'magic-potions/mp/plan.js'));

test('six cauldrons in two rows, central aisle and exit door clear for walking', () => {
  assert.equal(P.CAULDRONS.length, 6);
  assert.ok(P.inside(0, 0), 'center aisle is walkable');
  assert.ok(P.inside(0, 9.2), 'standing inside south stairs door is walkable');
  for (const c of P.CAULDRONS) {
    assert.ok(!P.inside(c.x, c.z), c.id + ' table itself blocks walking through it');
    const aisleX = c.x + (c.x < 0 ? 2.15 : -2.15);
    assert.ok(P.inside(aisleX, c.z), c.id + ' standing spot in aisle is walkable');
  }
});

test('six 3-step alchemical recipes generated from water-cycle cards or custom vocabulary decks', () => {
  const recs = P.buildRecipes(P.waterCards(), 42);
  assert.equal(recs.length, 6);
  for (const r of recs) {
    assert.ok(r.name && r.en && r.liquid && r.glow);
    assert.equal(r.steps.length, 3);
    for (const s of r.steps) {
      assert.equal(s.options.length, 4);
      assert.equal(new Set(s.options).size, 4, 'no duplicate reagent labels');
      assert.equal(s.options.filter((o) => o === s.right).length, 1, 'exact single right reagent');
    }
  }
  const custom = P.buildRecipes([
    { term: '光', en: 'light', meaning: '沿直线传播的能量' },
    { term: '声音', en: 'sound', meaning: '由物体振动产生' },
    { term: '重力', en: 'gravity', meaning: '地球吸引物体的力' },
    { term: '磁铁', en: 'magnet', meaning: '能吸引铁钴镍的物体' }
  ], 9);
  assert.equal(custom.length, 6);
});

test('Spatial Home portal registry lists potions-dungeon and connects to magic-potions/index.html', () => {
  const entry = fs.readFileSync(path.join(ROOT, 'my-world-interiors/entry.js'), 'utf8');
  assert.match(entry, /'potions-dungeon':\{[^}]*magic-potions\/index\.html/);
  const html = fs.readFileSync(path.join(ROOT, 'magic-potions/index.html'), 'utf8');
  assert.match(html, /mp\/plan\.js/);
  assert.match(html, /mp\/build\.js/);
  assert.match(html, /mp\/app\.js/);
});
