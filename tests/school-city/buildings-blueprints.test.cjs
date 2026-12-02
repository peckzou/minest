'use strict';
// Blueprints are set down whole, or refused whole, and read back as their building (a file of its own for the release runner's 30 s limit).
const test = require('node:test'), assert = require('node:assert');
const { setup } = require('./buildings-shared.js');
const M = setup();

test('a blueprint is set down whole, or refused whole, and read back as its building', async () => {
  const { blueprints, layBlueprint } = await M('minest/blueprint.js'), { flatTerrain } = await M('scenario/scenario.js'), { emptyWorld, applyEdit } = await M('world/world.js'), { resolveShape, resolveDressing } = await M('resolve/index.js'), { contentsOf, holds } = await M('guide/proof.js');
  const t = flatTerrain(3), list = blueprints(); assert.ok(list.length >= 40, String(list.length)); const bad = [];
  for (const e of list) { const l = layBlueprint(e.id, emptyWorld(3, 1), t, 24, 24); assert.ok(l.ok, e.id + ' ' + l.why); let w = emptyWorld(3, 1); for (const ed of l.edits) w = applyEdit(w, t, ed); const s = resolveShape(w, t); if (holds(e.proof, contentsOf(s, resolveDressing(s))) !== true) bad.push(e.id); }
  assert.deepStrictEqual(bad, []);
  const one = layBlueprint('museum', emptyWorld(3, 1), t, 24, 24); let w = emptyWorld(3, 1); for (const ed of one.edits) w = applyEdit(w, t, ed);
  assert.strictEqual(layBlueprint('museum', w, t, 24, 24).why, 'taken'); assert.strictEqual(layBlueprint('museum', emptyWorld(3, 1), t, 4, 24).ok, false); assert.strictEqual(layBlueprint('museum', emptyWorld(3, 1), t, 1, 1).why, 'level'); assert.strictEqual(layBlueprint('nothing', emptyWorld(3, 1), t, 24, 24).ok, false);
});
