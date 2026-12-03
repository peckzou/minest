'use strict';
// 求学之旅's story (little-city/src/school/quests.ts) and the character (little-city/src/school/character.ts).
// Runs the built modules: build first (node tools/little-city/build-static.mjs).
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

test('every chapter points at a real school with a building and a real skill, and has a fair transfer question', async () => {
  const Q = await built('src/school/quests.js');
  const { SCHOOL_BY_ID } = await built('src/school/schools.js');
  const { slotOf } = await built('src/school/school-town.js');
  assert.strictEqual(Q.CHAPTERS.length, 7);
  const ids = new Set();
  for (const ch of Q.CHAPTERS) {
    assert.ok(!ids.has(ch.id), ch.id);
    ids.add(ch.id);
    const s = SCHOOL_BY_ID.get(ch.school);
    assert.ok(s, `${ch.id}: school ${ch.school}`);
    assert.ok(slotOf(s), `${ch.id}: ${ch.school} has a building in the town`);
    assert.ok(s.skills.some((k) => k.id === ch.skill), `${ch.id}: skill ${ch.skill}`);
    for (const lab of [ch.title, ch.question, ch.transfer.ask, ch.transfer.why]) assert.ok(lab.zh && lab.en, ch.id);
    assert.ok(ch.transfer.options.length >= 2 && ch.transfer.options.length <= 4, ch.id);
    assert.ok(Number.isInteger(ch.transfer.answer) && ch.transfer.options[ch.transfer.answer], ch.id);
    for (const o of ch.transfer.options) assert.ok(o.icon && o.zh && o.en, ch.id);
  }
  assert.strictEqual(new Set(Q.CHAPTERS.map((c) => c.school)).size, 7, 'one chapter per school (one ❓ each)');
});

test('the story moves on only when the skill is learned and its transfer question answered right', async () => {
  const Q = await built('src/school/quests.js');
  const J = await built('src/school/journey.js');
  const j = J.emptyJourney();
  const learned = new Set();
  const st = () => Q.questState((id) => learned.has(id), j);
  assert.strictEqual(st().index, 0);
  assert.strictEqual(st().step, 'learn');
  const ch = Q.CHAPTERS[0];
  learned.add(ch.skill);
  assert.strictEqual(st().step, 'transfer');
  J.record(j, 'transfer.attempt', { skill: ch.skill, school: ch.school, data: { ok: false, chapter: ch.id, choice: 1 } });
  assert.strictEqual(st().step, 'transfer', 'a wrong answer does not finish it');
  J.record(j, 'transfer.attempt', { skill: ch.skill, school: ch.school, data: { ok: true, chapter: ch.id, choice: ch.transfer.answer } });
  assert.strictEqual(st().index, 1);
  assert.strictEqual(st().done, 1);
  // a right answer is evidence of applying it somewhere new
  assert.ok(J.evidenceOf(j).some((e) => e.ability === 'apply' && e.why === 'transfer'));
  assert.strictEqual(J.conceptLevels(j).get(ch.skill), 4);
  for (const c of Q.CHAPTERS) {
    learned.add(c.skill);
    J.record(j, 'transfer.attempt', { skill: c.skill, school: c.school, data: { ok: true, chapter: c.id } });
  }
  assert.strictEqual(st().chapter, null);
  assert.strictEqual(st().done, 7);
  assert.strictEqual(st().step, 'done');
});

test('the character keeps only what the card offers', async () => {
  const C = await built('src/school/character.js');
  const store = memStore();
  assert.strictEqual(C.readCharacter(store), null);
  C.writeCharacter(store, { ...C.DEFAULT_CHARACTER, name: '  小宇  ', hairStyle: 'bun', top: C.TOPS[4], dress: true, hat: 'cap' });
  const c = C.readCharacter(store);
  assert.strictEqual(c.name, '小宇');
  assert.strictEqual(c.hairStyle, 'bun');
  assert.strictEqual(c.top, C.TOPS[4]);
  assert.strictEqual(c.dress, true);
  store.setItem(C.CHARACTER_KEY, JSON.stringify({ name: '<b>an extremely long name indeed</b>', skin: 'red', hat: 'crown', hairStyle: 7 }));
  const bad = C.readCharacter(store);
  assert.ok(!/[<>]/.test(bad.name));
  assert.ok([...bad.name].length <= C.NAME_MAX);
  assert.strictEqual(bad.skin, C.DEFAULT_CHARACTER.skin);
  assert.strictEqual(bad.hat, 'none');
  assert.strictEqual(bad.hairStyle, 'short');
  store.setItem(C.CHARACTER_KEY, '{oops');
  assert.strictEqual(C.readCharacter(store), null);
});
