'use strict';
// 学习者同步 (little-city/src/school/learner-sync.ts): two devices' learners are merged, never one put over the other.
// Runs the built modules: build first (node tools/little-city/build-static.mjs).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

const memStore = () => {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

async function load() {
  return { L: await built('src/school/learner-sync.js'), J: await built('src/school/journey.js') };
}

function device(J, L, wins, t0) {
  const s = memStore();
  const j = J.emptyJourney();
  for (const [i, skill] of wins.entries()) {
    J.record(j, 'skill.open', { skill, school: 'k' }, t0 + i * 10);
    J.record(j, 'hint.open', { skill, school: 'k' }, t0 + i * 10 + 1);
    J.record(j, 'skill.open', { skill, school: 'k' }, t0 + i * 10 + 2);
    J.recordWin(j, skill, 'k', 'count-tap', t0 + i * 10 + 3);
  }
  J.writeJourney(s, j);
  s.setItem(L.SCHOOL_PROGRESS_KEY, JSON.stringify(Object.fromEntries(wins.map((w) => [w, { done: true, tries: 1 }]))));
  s.setItem('lc:school:places', JSON.stringify(wins.map((w) => 'place-' + w)));
  return s;
}

test('two devices together: every win, learned skill and Place of both, nothing twice', async () => {
  const { L, J } = await load();
  const a = device(J, L, ['a1', 'a2'], 1000);
  const b = device(J, L, ['b1'], 5000);
  const m = L.mergeBundles(L.snapshot(a), L.snapshot(b));
  assert.deepStrictEqual(Object.keys(m.p).sort(), ['a1', 'a2', 'b1']);
  assert.deepStrictEqual(m.f, ['place-a1', 'place-a2', 'place-b1']);
  // a lesson read and a skill opened again do not travel; the win (with hinted) does
  assert.strictEqual(m.j.length, 6);
  // merged twice is the same as once
  assert.deepStrictEqual(L.mergeBundles(m, L.snapshot(a)), m);

  L.applyBundle(a, m);
  const j = J.readJourney(a);
  const wins = j.events.filter((e) => e.type === 'activity.win').map((e) => e.skill);
  assert.deepStrictEqual(wins, ['a1', 'a2', 'b1']);
  assert.ok(j.events.some((e) => e.type === 'hint.open'), "the device's own events stay");
  assert.deepStrictEqual(j.events.map((e) => e.id), j.events.map((_, i) => i + 1));
  assert.ok(j.next > j.events.length);
  // and what the views read from it counts b1 as won here too
  assert.ok(J.evidenceOf(j).some((e) => e.skill === 'b1'));
  // applying again adds nothing
  L.applyBundle(a, m);
  assert.strictEqual(J.readJourney(a).events.length, j.events.length);
});

test('learned: done on either device stays done, tries is the most', async () => {
  const { L } = await load();
  const x = { ...L.emptyBundle(), p: { s: { done: false, tries: 3 }, t: { done: true, tries: 1 } } };
  const y = { ...L.emptyBundle(), p: { s: { done: true, tries: 1 } } };
  assert.deepStrictEqual(L.mergeBundles(x, y).p, { s: { done: true, tries: 3 }, t: { done: true, tries: 1 } });
});

test('the character: the newer change wins, and a change is noticed by itself', async () => {
  const { L } = await load();
  const s = memStore();
  assert.strictEqual(L.snapshot(s, undefined, 10).c, null);
  s.setItem('lc:school:character:v1', JSON.stringify({ name: 'Mo', hat: 'cap' }));
  const one = L.snapshot(s, undefined, 100);
  assert.strictEqual(one.c.name, 'Mo');
  assert.strictEqual(one.ct, 100);
  assert.strictEqual(L.snapshot(s, undefined, 200).ct, 100, 'unchanged keeps its time');
  const other = { ...L.emptyBundle(), c: { ...one.c, name: 'Lu' }, ct: 150 };
  const m = L.mergeBundles(one, other);
  assert.strictEqual(m.c.name, 'Lu');
  L.applyBundle(s, m);
  assert.strictEqual(JSON.parse(s.getItem('lc:school:character:v1')).name, 'Lu');
  assert.strictEqual(L.snapshot(s, undefined, 300).ct, 150, 'what came from elsewhere is not a change here');
  // an older one does not undo it
  assert.strictEqual(L.mergeBundles(m, one).c.name, 'Lu');
});

test('anything malformed from elsewhere is absent, never a crash or a bad value', async () => {
  const { L } = await load();
  for (const bad of [null, 1, 'x{', '{"v":2}', { v: 1, j: 'no', p: [1], f: {}, c: 7 }]) {
    const b = L.readBundle(bad);
    assert.ok(Array.isArray(b.j) && Array.isArray(b.f) && typeof b.p === 'object');
  }
  const b = L.readBundle({ v: 1, j: [[1, 3, 'a', 'k', { firstTry: true, x: { deep: 1 }, text: 'y'.repeat(5000) }], [2, 99, 'a', 'k'], ['t', 3]], p: { a: { done: 'yes', tries: -2 } } });
  assert.strictEqual(b.j.length, 1);
  assert.deepStrictEqual(Object.keys(b.j[0][4]), ['firstTry', 'text']);
  assert.ok(b.j[0][4].text.length <= 600);
  assert.deepStrictEqual(b.p.a, { done: false, tries: 0 });
});

test('the bundle stays under its size: misses give way before wins', async () => {
  const { L } = await load();
  const j = [];
  for (let i = 0; i < 3000; i++) j.push([i * 3, 2, 'skill-' + (i % 90), 'school-x']); // misses
  for (let i = 0; i < 400; i++) j.push([i * 3 + 1, 3, 'skill-' + (i % 90), 'school-x', { firstTry: false, hinted: false, misses: 2, kind: 'count-tap' }]);
  const b = { ...L.emptyBundle(), j: j.sort((x, y) => x[0] - y[0]) };
  const s = L.encodeBundle(b, 40000);
  assert.ok(s.length <= 40000, String(s.length));
  const back = L.readBundle(s);
  assert.strictEqual(back.j.filter((e) => e[1] === 3).length, 400, 'every win kept');
});
