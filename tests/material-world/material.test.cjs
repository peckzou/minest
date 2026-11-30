/* 我的物质世界: the fifty things, the houses, the threads.  node --test tests/material-world/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const M = require(path.resolve(__dirname, '../../material-world/mw/data.js'));
test('fifty things, each in a stage of life, each with a sentence and three ideas that exist', () => {
  assert.equal(M.THINGS.length, 50); assert.equal(new Set(M.THINGS.map((t) => t.id)).size, 50);
  for (const t of M.THINGS) { for (const k of ['icon', 'name', 'en', 'about', 'shape', 'color']) assert.ok(t[k], t.id + ' ' + k); assert.ok(M.STAGES[t.stage], t.id); assert.equal(t.ideas.length, 3, t.id); assert.equal(new Set(t.ideas).size, 3); t.ideas.forEach((i) => assert.ok(M.node(i), t.id + ' → ' + i)); if (t.brand) assert.ok(M.brand(t.brand), t.id); }
  M.STAGES.forEach((s) => assert.ok(M.THINGS.some((t) => t.stage === s.id), s.name + ' has things'));
});
test('eight brand houses, Apple, Tesla and Coca-Cola among them, none empty', () => {
  assert.equal(M.BRANDS.length, 8); for (const id of ['apple', 'tesla', 'cocacola']) assert.ok(M.brand(id));
  for (const b of M.BRANDS) assert.ok(M.THINGS.filter((t) => t.brand === b.id).length >= 1, b.name);
});
test('the web under the island: every idea is reached, every subject is used, ideas are shared', () => {
  const used = {}; M.THINGS.forEach((t) => t.ideas.forEach((i) => { used[i] = (used[i] || 0) + 1; }));
  for (const n of M.NODES) { assert.ok(used[n.id] >= 2, n.id + ' is shared by at least two things'); assert.ok(M.subject(n.subject)); }
  for (const s of M.SUBJECTS) assert.ok(M.NODES.some((n) => n.subject === s.id));
  assert.equal(M.threads(), 150);
});
test('where things stand: on the island, apart from each other, ideas under it', () => {
  const L = M.layout(), ids = Object.keys(L.things); assert.equal(ids.length, 50);
  for (const id of ids) assert.ok(Math.hypot(L.things[id].x, L.things[id].z) < 50, id + ' is on the land');
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) assert.ok(Math.hypot(L.things[ids[i]].x - L.things[ids[j]].x, L.things[ids[i]].z - L.things[ids[j]].z) > 2, ids[i] + ' / ' + ids[j]);
  for (const n of M.NODES) assert.ok(L.nodes[n.id].y < -10, n.id);
});
