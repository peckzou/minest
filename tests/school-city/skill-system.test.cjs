'use strict';
// 技能体系 (little-city/src/school/skill-system.ts): ladders, stars, what to play next, visits.
// Runs the built modules: build first (node tools/little-city/build-static.mjs).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

test('every skill sits on exactly one ladder, and each ladder climbs from the youngest grade band up', async () => {
  const S = await built('src/school/skill-system.js');
  const F = await built('src/school/framework.js');
  const seen = new Map();
  for (const d of S.DOMAIN_IDS) {
    for (const strand of S.strandsOf(d)) {
      const l = S.ladder(strand);
      assert.ok(l.length > 0, strand);
      let band = -1;
      for (const r of l) {
        assert.strictEqual(r.entry.strand, strand);
        assert.strictEqual(r.entry.domain, d);
        const b = F.GRADE_BANDS.indexOf(r.entry.gradeBand);
        assert.ok(b >= band, `${strand}: ${r.skill.id} comes after a higher band`);
        band = b;
        assert.ok(!seen.has(r.skill.id), `${r.skill.id} on two ladders`);
        seen.set(r.skill.id, strand);
      }
    }
  }
  assert.strictEqual(seen.size, S.ALL_SKILLS.length, 'every skill is on a ladder');
});

test('neighbours are the rungs either side', async () => {
  const S = await built('src/school/skill-system.js');
  const F = await built('src/school/framework.js');
  const id = S.ALL_SKILLS[5].skill.id;
  const l = S.ladder(F.frameworkOf(id).strand);
  const n = S.neighbours(id);
  assert.strictEqual(n.of, l.length);
  assert.strictEqual(l[n.at].skill.id, id);
  assert.strictEqual(n.prev?.skill.id, l[n.at - 1]?.skill.id);
  assert.strictEqual(n.next?.skill.id, l[n.at + 1]?.skill.id);
  assert.deepStrictEqual(S.neighbours('no-such-skill'), { prev: null, next: null, at: -1, of: 0 });
});

test('stars: ★ a win, ★★ without the hint, ★★★ first time without the hint; the best one counts', async () => {
  const S = await built('src/school/skill-system.js');
  const J = await built('src/school/journey.js');
  const j = J.emptyJourney();
  const win = (skill, data) => J.record(j, 'activity.win', { skill, school: 'x', data });
  win('a', { hinted: true, misses: 0 });
  win('b', { hinted: false, misses: 2 });
  win('c', { hinted: false, misses: 0 });
  win('a', { hinted: false, misses: 1 });
  win('c', { hinted: true, misses: 3 });
  const st = S.starsAll(j);
  assert.strictEqual(st.get('a'), 2);
  assert.strictEqual(st.get('b'), 2);
  assert.strictEqual(st.get('c'), 3);
  assert.strictEqual(S.starsOf(st, 'd', true), 1, 'learned before the log: one star');
  assert.strictEqual(S.starsOf(st, 'd', false), 0);
  assert.strictEqual(S.starsOf(st, 'c', true), 3);
});

test('what to play next: the first rung with no star, then the first below three', async () => {
  const S = await built('src/school/skill-system.js');
  const strand = S.strandsOf(S.DOMAIN_IDS[0])[0];
  const l = S.ladder(strand);
  const stars = new Map();
  const star = (id) => stars.get(id) ?? 0;
  assert.strictEqual(S.nextRung(l, star), l[0]);
  stars.set(l[0].skill.id, 1);
  if (l.length > 1) assert.strictEqual(S.nextRung(l, star), l[1]);
  for (const r of l) stars.set(r.skill.id, 3);
  stars.set(l[0].skill.id, 2);
  assert.strictEqual(S.nextRung(l, star), l[0]);
  stars.set(l[0].skill.id, 3);
  assert.strictEqual(S.nextRung(l, star), null);
  const t = S.strandTally(strand, star);
  assert.deepStrictEqual(t, { stars: l.length * 3, max: l.length * 3, done: l.length, total: l.length });
  assert.strictEqual(S.allTally(() => 0).max, S.ALL_SKILLS.length * S.MAX_STARS);
});

test('visits are the schools logged once each', async () => {
  const S = await built('src/school/skill-system.js');
  const J = await built('src/school/journey.js');
  const j = J.emptyJourney();
  J.record(j, 'school.visit', { school: 'mit' });
  J.record(j, 'school.visit', { school: 'kinder' });
  J.record(j, 'school.visit', { school: 'mit' });
  assert.deepStrictEqual([...S.visited(j)].sort(), ['kinder', 'mit']);
});
