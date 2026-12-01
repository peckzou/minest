'use strict';
// No skill may be won by trying every option once. The rule, per skill:
//   A skill is brute-forceable when its shortest winning play is ONE action and the number of different single
//   actions the player could try (its "guess space") is at most SPACE_MAX. Guess space per kind:
//     anatomy-tap: the organs; orbit-sim: the positions of its mode (kepler 8, moon 8, season 4);
//     wave-tune: amp x freq settings; balance-scale: 2 x weights (put on a pan); clock-set: 720 / step;
//     supply-demand: 2 sliders x 4 values; mixer titrate: acid + 3; weather-draw: 2 tokens x 15 squares.
//   Kinds with a continuous or large search (sliders with a live readout, graph drawing, firing) have no entry and are
//   not measured. A `seq` skill (two or more stages in a row) counts every stage, so it passes.
//   Also, a one-organ or two-organ anatomy-tap must not name the organs of its path in its ask or lesson.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);
const SPACE_MAX = 50;

const SPACE = {
  'anatomy-tap': () => 7,
  'orbit-sim': (a) => (a.mode === 'season' ? 4 : 8),
  'wave-tune': (a) => a.ampMax * a.freqMax,
  'balance-scale': (a) => 2 * a.weights.length,
  'clock-set': (a) => 720 / a.step,
  'supply-demand': () => 2 * 4, // two sliders, four other values each
  mixer: (a) => (a.mode === 'titrate' ? a.acid + 3 : 50 + 1), // one drop count; colour mixing has three inks and is not measured as small
  'weather-draw': () => 2 * 5 * 3, // H or L onto one of 15 squares
};

/** The stages of a skill: itself, or the parts of a seq. */
const stages = (a) => (a.kind === 'seq' ? a.stages : [a]);

async function load() {
  const { getKind } = await built('src/ui/school/activities/index.js');
  const { SKILLS_BY_SCHOOL } = await built('src/school/skills/index.js');
  return { getKind, skills: Object.values(SKILLS_BY_SCHOOL).flat() };
}

/** The ids of the skills with a one-action win and a guess space of SPACE_MAX or less. */
function flagged(getKind, skills) {
  return skills
    .filter((k) => {
      const solution = getKind(k.activity.kind).solve(k.activity);
      const space = SPACE[k.activity.kind];
      return solution.length === 1 && space !== undefined && space(k.activity) <= SPACE_MAX;
    })
    .map((k) => k.id);
}

test('no skill is a single try among a few options', async () => {
  const { getKind, skills } = await load();
  assert.deepStrictEqual(flagged(getKind, skills), []);
});

test('the rule flags the old one-step skills (it can fail)', async () => {
  const { getKind } = await load();
  const single = { kind: 'orbit-sim', mode: 'moon', target: 180, start: 0, caption: 'x' };
  assert.deepStrictEqual(flagged(getKind, [{ id: 'old', activity: single }]), ['old']);
  assert.deepStrictEqual(flagged(getKind, [{ id: 'new', activity: { kind: 'seq', stages: [single, { ...single, target: 90, start: 180 }] } }]), []);
});

test('every stage of a seq skill is a different job', async () => {
  const { skills } = await load();
  for (const k of skills.filter((s) => s.activity.kind === 'seq')) {
    const keys = k.activity.stages.map((s) => JSON.stringify([s.kind, s.target, s.a, s.left, s.right, s.hidden, s.mode, s.goal, s.acid, s.start]));
    assert.strictEqual(new Set(keys).size, keys.length, `${k.id} repeats a stage`);
    for (const s of stages(k.activity)) assert.notStrictEqual(s.kind, 'seq');
  }
});

test('an anatomy question does not name the organs it asks for', async () => {
  const { skills } = await load();
  const { ORGANS } = await built('src/ui/school/activities/kinds/anatomy-tap.js');
  for (const k of skills.filter((s) => s.activity.kind === 'anatomy-tap' && s.activity.path.length < 3)) {
    for (const key of k.activity.path) {
      const name = ORGANS[key].name;
      assert.ok(!k.activity.ask.includes(name), `${k.id}: the ask names ${name}`);
      assert.ok(!k.lesson.includes(name), `${k.id}: the lesson names ${name}`);
    }
    assert.ok(k.activity.path.length >= 2, `${k.id}: path of 2 or more`);
  }
});

test('seq plays its stages in order and ignores the wrong stage', async () => {
  const { getKind } = await load();
  const seq = getKind('seq');
  const spec = { kind: 'seq', stages: [{ kind: 'orbit-sim', mode: 'moon', target: 180, start: 0, caption: 'x' }, { kind: 'orbit-sim', mode: 'moon', target: 90, start: 180, caption: 'y' }] };
  assert.strictEqual(seq.validate(spec), null);
  assert.ok(seq.validate({ kind: 'seq', stages: [spec.stages[0]] }));
  assert.ok(seq.validate({ kind: 'seq', stages: [spec.stages[0], { kind: 'seq', stages: spec.stages }] }));
  const s = seq.create(spec);
  assert.strictEqual(s.act({ i: 1, a: { type: 'set', v: 90 } }), 'ignored');
  assert.strictEqual(s.act({ i: 0, a: { type: 'set', v: 180 } }), 'ok');
  assert.strictEqual(s.done, false);
  assert.strictEqual(s.state.stage, 1);
  assert.strictEqual(s.act({ i: 1, a: { type: 'set', v: 90 } }), 'ok');
  assert.strictEqual(s.done, true);
});
