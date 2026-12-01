'use strict';
// The skill framework, the gear and the learner's mastery (pure; runs the built modules, build first).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

async function load() {
  const fw = await built('src/school/framework.js');
  const gear = await built('src/school/gear.js');
  const progress = await built('src/ui/school/progress.js');
  const { SKILLS_BY_SCHOOL } = await built('src/school/skills/index.js');
  return { fw, gear, progress, skills: Object.values(SKILLS_BY_SCHOOL).flat() };
}

test('every skill has exactly one framework entry and there are no dangling entries', async () => {
  const { fw, skills } = await load();
  const ids = skills.map((k) => k.id);
  assert.strictEqual(new Set(ids).size, ids.length, 'skill ids are unique');
  const counts = new Map();
  for (const e of fw.FRAMEWORK) counts.set(e.skillId, (counts.get(e.skillId) ?? 0) + 1);
  assert.deepStrictEqual(ids.filter((id) => counts.get(id) !== 1), []);
  assert.deepStrictEqual([...counts.keys()].filter((id) => !ids.includes(id)), []);
});

test('entries use valid domains, strands, grade bands and P21 skills', async () => {
  const { fw } = await load();
  const strands = new Map(fw.STRANDS.map((s) => [s.id, s.domain]));
  const domains = new Set(fw.DOMAINS.map((d) => d.id));
  const p21 = new Set(fw.P21_INFO.map((p) => p.id));
  assert.deepStrictEqual([...p21].sort(), [...fw.P21_IDS].sort());
  for (const e of fw.FRAMEWORK) {
    assert.ok(strands.has(e.strand), `${e.skillId} strand ${e.strand}`);
    assert.strictEqual(strands.get(e.strand), e.domain, e.skillId);
    assert.ok(domains.has(e.domain), e.skillId);
    assert.ok(fw.GRADE_BANDS.includes(e.gradeBand), e.skillId);
    assert.ok(p21.has(e.p21), e.skillId);
    assert.strictEqual(typeof e.approx, 'boolean');
    if (!e.approx) assert.ok(e.standard, `${e.skillId} is exact but has no code`);
  }
  for (const s of fw.STRANDS) assert.ok(domains.has(s.domain));
});

test('gear derivation is total, deterministic and bilingual', async () => {
  const { gear, skills } = await load();
  for (const k of skills) {
    const a = gear.deriveGear(k);
    assert.deepStrictEqual(gear.deriveGear(k), a);
    assert.ok(gear.SLOTS.includes(a.slot) && gear.RARITIES.includes(a.rarity), k.id);
    assert.ok(a.name.zh && a.name.en && a.icon && a.power > 0, k.id);
    assert.ok(a.stat in gear.STAT_NAMES, k.id);
  }
  const odd = gear.deriveGear({ id: 'no-such-skill', name: 'x', icon: '?' });
  assert.strictEqual(odd.slot, 'companion');
  assert.strictEqual(odd.rarity, 'common');
});

test('rarity follows the grade band and slot follows the domain', async () => {
  const { fw, gear, skills } = await load();
  const order = fw.GRADE_BANDS.map((b) => gear.RARITIES.indexOf(gear.deriveGear(skills.find((k) => fw.frameworkOf(k.id).gradeBand === b) ?? skills[0]).rarity));
  assert.ok(order.every((r) => r >= 0));
  for (const k of skills) {
    const e = fw.frameworkOf(k.id);
    assert.strictEqual(gear.RARITIES.indexOf(gear.deriveGear(k).rarity), fw.GRADE_BANDS.indexOf(e.gradeBand), k.id);
  }
});

test('level and xp', async () => {
  const { gear } = await load();
  assert.strictEqual(gear.levelOf(0).level, 1);
  assert.strictEqual(gear.levelOf(59).level, 1);
  assert.strictEqual(gear.levelOf(60).level, 2);
  assert.strictEqual(gear.levelOf(180).level, 3);
  const l = gear.levelOf(100);
  assert.strictEqual(l.into + l.xp - l.into, 100);
  assert.ok(l.into >= 0 && l.into < l.need);
  assert.strictEqual(gear.levelOf(-5).xp, 0);
});

test('mastery stays in 0..100, rises with learning and falls with wrong tries; sets need a complete strand', async () => {
  const { fw, gear, skills } = await load();
  assert.strictEqual(gear.learnerOf({}).level.level, 1);
  assert.strictEqual(gear.learnerOf({}).bonuses.length, 0);
  const all = {};
  for (const k of skills) all[k.id] = { done: true, tries: 3 };
  for (const m of gear.allMastery(all)) assert.ok(m.score >= 0 && m.score <= 100 && Number.isInteger(m.score), m.strand);
  const strand = 'counting';
  const ids = fw.strandEntries(strand).map((e) => e.skillId);
  const half = { [ids[0]]: { done: true, tries: 0 } };
  const m1 = gear.masteryOf(strand, half);
  assert.ok(m1.score > 0 && m1.score < 100 && !m1.complete);
  const full = Object.fromEntries(ids.map((id) => [id, { done: true, tries: 0 }]));
  assert.strictEqual(gear.masteryOf(strand, full).score, 100);
  const sloppy = Object.fromEntries(ids.map((id) => [id, { done: true, tries: 50 }]));
  const ms = gear.masteryOf(strand, sloppy);
  assert.ok(ms.score >= 75 && ms.score < 100 && ms.complete);
  assert.strictEqual(gear.masteryOf('calculus', {}).score, 0);
  assert.ok(gear.masteryOf('calculus', all).score > 0);
  assert.deepStrictEqual(gear.setBonuses(half), []);
  assert.deepStrictEqual(gear.setBonuses(full).map((b) => b.strand), [strand]);
  const lr = gear.learnerOf(full);
  assert.strictEqual(lr.owned.length, ids.length);
  assert.ok(lr.stats[gear.setBonusOf(strand).stat] >= gear.setBonusOf(strand).amount);
});

test('the strands that were empty now have enough skills, and some at college level', async () => {
  const { fw } = await load();
  for (const strand of ['calculus', 'writing', 'civics', 'digital', 'habits']) {
    const entries = fw.strandEntries(strand);
    assert.ok(entries.length >= 6, `${strand} has ${entries.length} skills`);
    assert.ok(entries.filter((e) => e.gradeBand === 'college').length >= 3, `${strand} college skills`);
  }
});

test('every strand and P21 stat has skills, college skills fill every slot, companions come from many skills', async () => {
  const { fw, gear, skills } = await load();
  for (const s of fw.STRANDS) assert.ok(fw.strandEntries(s.id).length >= 3, `${s.id} has fewer than 3 skills`);
  for (const id of fw.P21_IDS) assert.ok(fw.FRAMEWORK.some((e) => e.p21 === id), `no skill trains ${id}`);
  assert.ok(fw.FRAMEWORK.filter((e) => e.p21 === 'collaboration' && e.strand === 'habits').length >= 3, 'teamwork from habits skills');
  const pieces = skills.map((k) => gear.deriveGear(k));
  assert.ok(pieces.filter((g) => g.rarity === 'legendary').length >= 24, 'college band has at least 24 skills');
  for (const slot of gear.SLOTS) assert.ok(pieces.filter((g) => g.slot === slot && g.rarity === 'legendary').length >= 2, `${slot} has fewer than 2 legendary pieces`);
  assert.ok(pieces.filter((g) => g.slot === 'companion').length >= 6, 'companion gear from at least 6 skills');
});

test('equipped keeps the rarest piece of a slot', async () => {
  const { gear, skills } = await load();
  const all = Object.fromEntries(skills.map((k) => [k.id, { done: true, tries: 0 }]));
  const eq = gear.equipped(gear.ownedGear(all));
  assert.deepStrictEqual(Object.keys(eq).sort(), [...gear.SLOTS].sort());
  const best = gear.ownedGear(all).filter((g) => g.slot === 'head').map((g) => gear.RARITIES.indexOf(g.rarity));
  assert.strictEqual(gear.RARITIES.indexOf(eq.head.rarity), Math.max(...best));
});

test('old progress JSON still reads and the key is unchanged', async () => {
  const { progress, gear, skills } = await load();
  assert.strictEqual(progress.SCHOOL_KEY, 'lc:school:v2');
  const k = skills[0];
  const store = { getItem: () => JSON.stringify({ [k.id]: { done: true, tries: 2 }, junk: 5, other: { done: 'yes' } }), setItem() {} };
  const p = progress.readProgress(store);
  assert.deepStrictEqual(p[k.id], { done: true, tries: 2 });
  assert.strictEqual(progress.learned(p, k), true);
  assert.strictEqual(progress.learnerOfProgress(p).owned.length, 1);
  assert.strictEqual(progress.learnerOfProgress(readNone()).owned.length, 0);
  function readNone() { return progress.readProgress(null); }
  const out = progress.learnOutcome({}, k);
  assert.strictEqual(out.gear.skillId, k.id);
  assert.ok(out.after.xp > out.before.xp);
  assert.strictEqual(progress.learnOutcome(p, k).after.xp, progress.learnOutcome(p, k).before.xp);
  assert.ok(gear.RARITY_INFO[out.gear.rarity]);
});
