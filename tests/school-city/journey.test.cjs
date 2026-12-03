'use strict';
// 求学之旅 (little-city/src/school/journey.ts): growth comes from evidence (wins, fixes, reflections, using a method
// somewhere new), never from clicks; errors are milestones, not penalties. Runs the built module: build first
// (node tools/little-city/build-static.mjs).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

const memStore = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const level = (J, j, a) => J.abilities(j).find((x) => x.ability === a).level;

test('only opening screens and hints gives no ability at all', async () => {
  const J = await built('src/school/journey.js');
  const j = J.emptyJourney();
  for (let i = 0; i < 30; i++) {
    J.record(j, 'skill.open', { skill: 'k' + i, school: 's' + (i % 4) });
    J.record(j, 'hint.open', { skill: 'k' + i, school: 's' + (i % 4) });
  }
  J.record(j, 'reflect', { skill: 'k1', school: 's1', data: { step: 'see', text: '' } }); // an icon alone is not evidence
  assert.deepStrictEqual(J.abilities(j).map((a) => a.level), [0, 0, 0, 0, 0, 0]);
  assert.strictEqual(J.evidenceOf(j).length, 0);
});

test('a win is read from its try: first try, hint, misses', async () => {
  const J = await built('src/school/journey.js');
  const j = J.emptyJourney();
  J.record(j, 'skill.open', { skill: 'a', school: 'x' });
  J.record(j, 'activity.miss', { skill: 'a', school: 'x' });
  J.record(j, 'activity.miss', { skill: 'a', school: 'x' });
  const w = J.recordWin(j, 'a', 'x', 'count-tap');
  assert.deepStrictEqual(w.data, { firstTry: false, hinted: false, misses: 2, kind: 'count-tap' });
  // a new try starts clean
  J.record(j, 'skill.open', { skill: 'a', school: 'x' });
  J.record(j, 'hint.open', { skill: 'a', school: 'x' });
  const w2 = J.recordWin(j, 'a', 'x', 'count-tap');
  assert.deepStrictEqual(w2.data, { firstTry: true, hinted: true, misses: 0, kind: 'count-tap' });
  const ev = J.evidenceOf(j);
  // the fix after wrong tries is critical thinking, not a penalty
  assert.ok(ev.some((e) => e.ability === 'critical' && e.event === w.id));
  assert.ok(!ev.some((e) => e.ability === 'reason' && e.event === w.id));
  assert.ok(!ev.some((e) => e.ability === 'observe' && e.event === w2.id), 'a hinted win is not observation');
  assert.strictEqual(J.conceptLevels(j).get('a'), 3);
});

test('every piece of evidence points at a real event of the log', async () => {
  const J = await built('src/school/journey.js');
  const j = J.emptyJourney();
  for (const [k, s] of [['a', 'x'], ['b', 'y'], ['c', 'z']]) {
    J.record(j, 'skill.open', { skill: k, school: s });
    J.recordWin(j, k, s, 'memory-flip');
    J.record(j, 'reflect', { skill: k, school: s, data: { step: 'think', text: '先找规律再翻牌' } });
  }
  const ids = new Set(j.events.map((e) => e.id));
  for (const e of J.evidenceOf(j)) assert.ok(ids.has(e.event), `evidence ${e.ability} → #${e.event}`);
  assert.strictEqual(level(J, j, 'reflect'), 2);
});

test('levels need evidence from several schools; transferable needs an application', async () => {
  const J = await built('src/school/journey.js');
  const j = J.emptyJourney();
  // six clean wins at one school: observation stays at "forming"
  for (let i = 0; i < 6; i++) {
    J.record(j, 'skill.open', { skill: 'k' + i, school: 'one' });
    J.recordWin(j, 'k' + i, 'one', 'kind' + i);
  }
  assert.strictEqual(level(J, j, 'observe'), 2);
  // more wins at other schools, of other kinds: steady
  for (let i = 6; i < 10; i++) {
    J.record(j, 'skill.open', { skill: 'k' + i, school: 'school' + i });
    J.recordWin(j, 'k' + i, 'school' + i, 'other' + i);
  }
  assert.strictEqual(level(J, j, 'observe'), 3);
  assert.strictEqual(level(J, j, 'apply'), 0);
  // the same kind solved alone at a new school: application, and observation can now reach transferable
  J.record(j, 'skill.open', { skill: 'z', school: 'two' });
  const w = J.recordWin(j, 'z', 'two', 'kind0');
  assert.ok(J.evidenceOf(j).some((e) => e.ability === 'apply' && e.event === w.id && e.why === 'sameKindNew'));
  assert.strictEqual(level(J, j, 'observe'), 4);
  assert.strictEqual(J.conceptLevels(j).get('k0'), 4, 'the first skill of that kind was carried somewhere new');
});

test('milestones: each first time once, including the first wrong try', async () => {
  const J = await built('src/school/journey.js');
  const j = J.emptyJourney();
  J.record(j, 'place.find', { data: { place: 'p' } });
  J.record(j, 'skill.open', { skill: 'a', school: 'x' });
  J.record(j, 'activity.miss', { skill: 'a', school: 'x' });
  J.recordWin(j, 'a', 'x', 'k');
  J.record(j, 'skill.open', { skill: 'b', school: 'x' });
  J.recordWin(j, 'b', 'x', 'k');
  J.record(j, 'reflect', { skill: 'b', school: 'x', data: { step: '', text: '这次我先观察' } });
  const keys = J.milestones(j).map((m) => m.key);
  assert.deepStrictEqual(keys, ['firstPlace', 'firstOpen', 'firstMiss', 'firstWin', 'firstRevise', 'firstAlone', 'firstReflect']);
  assert.strictEqual(new Set(keys).size, keys.length);
});

test('replay runs from the blank start to now, a frame per change', async () => {
  const J = await built('src/school/journey.js');
  const j = J.emptyJourney();
  assert.deepStrictEqual(J.replay(j), []);
  for (const k of ['a', 'b', 'c']) {
    J.record(j, 'skill.open', { skill: k, school: 'x' });
    J.recordWin(j, k, 'x', 'kind-' + k);
  }
  const frames = J.replay(j);
  assert.ok(frames.length >= 2);
  assert.strictEqual(frames.at(-1).done, 3);
  const now = Object.fromEntries(J.abilities(j).map((a) => [a.ability, a.level]));
  assert.deepStrictEqual(frames.at(-1).levels, now);
  for (let i = 1; i < frames.length; i++) assert.ok(frames[i].event > frames[i - 1].event);
});

test('the log survives a round trip and bad data reads as empty', async () => {
  const J = await built('src/school/journey.js');
  const store = memStore();
  const j = J.emptyJourney();
  J.record(j, 'skill.open', { skill: 'a', school: 'x' }, 1000);
  J.recordWin(j, 'a', 'x', 'k', 2000);
  J.writeJourney(store, j);
  const back = J.readJourney(store);
  assert.deepStrictEqual(back.events, j.events);
  assert.strictEqual(back.next, 3);
  store.setItem(J.JOURNEY_KEY, '{nope');
  assert.deepStrictEqual(J.readJourney(store).events, []);
  store.setItem(J.JOURNEY_KEY, JSON.stringify({ v: 1, next: 1, events: [{ id: 5, t: 1, type: 'hack' }, { id: 7, t: 1, type: 'reflect' }] }));
  const r = J.readJourney(store);
  assert.deepStrictEqual(r.events.map((e) => e.id), [7]);
  assert.strictEqual(r.next, 8);
  assert.deepStrictEqual(J.readJourney(null).events, []);
});
