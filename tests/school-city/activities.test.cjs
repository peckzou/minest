'use strict';
// The safety net of the interactive skills: every skill's activity is valid, can be won by replaying the kind's own
// solution on a fresh session, and is not won before the first action. Runs the built modules (build first).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

test('the registry holds the kinds, none of them a list of text options', async () => {
  const { kindIds, getKind } = await built('src/ui/school/activities/index.js');
  const ids = kindIds();
  assert.ok(ids.length >= 4, ids.join());
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const id of ids) {
    const kind = getKind(id);
    for (const f of ['validate', 'create', 'solve', 'mount']) assert.strictEqual(typeof kind[f], 'function', `${id}.${f}`);
    assert.ok(!/choice|option|quiz/.test(id), id);
  }
});

test('every skill: valid, not solved at the start, solved by its own solution', async () => {
  const { getKind } = await built('src/ui/school/activities/index.js');
  const { SKILLS_BY_SCHOOL } = await built('src/school/skills/index.js');
  const skills = Object.values(SKILLS_BY_SCHOOL).flat();
  assert.ok(skills.length >= 6, 'the framework ships with a few skills');
  for (const k of skills) {
    const kind = getKind(k.activity.kind);
    assert.ok(kind, `${k.id}: unknown kind ${k.activity.kind}`);
    assert.strictEqual(kind.validate(k.activity), null, `${k.id} validate`);
    assert.strictEqual(kind.create(k.activity).done, false, `${k.id} is solved before it starts`);
    const session = kind.create(k.activity);
    const steps = kind.solve(k.activity);
    assert.ok(steps.length > 0, `${k.id} has no solution`);
    for (const a of steps) {
      assert.notStrictEqual(session.act(a), 'miss', `${k.id}: its own solution missed`);
    }
    assert.strictEqual(session.done, true, `${k.id}: the solution does not solve it`);
  }
});

test('wrong tries are misses and do not solve anything', async () => {
  const { getKind } = await built('src/ui/school/activities/index.js');
  const pair = getKind('pair-connect').create({ kind: 'pair-connect', left: ['a', 'b'], right: ['1', '2'] });
  assert.strictEqual(pair.act({ type: 'link', l: 0, r: 1 }), 'miss');
  assert.strictEqual(pair.done, false);
  assert.strictEqual(pair.state.misses, 1);
  const zones = getKind('drag-sort').create({ kind: 'drag-sort', mode: 'zones', zones: ['x', 'y'], cards: [{ label: 'a', zone: 0 }, { label: 'b', zone: 1 }, { label: 'c', zone: 1 }] });
  assert.strictEqual(zones.act({ type: 'drop', card: 0, zone: 1 }), 'miss');
  assert.strictEqual(zones.act({ type: 'drop', card: 0, zone: 0 }), 'ok');
  const shot = getKind('launch').create({ kind: 'launch', g: 9.8, distance: 40, width: 6, maxPower: 30 });
  assert.strictEqual(shot.act({ type: 'fire', angle: 80, power: 5 }), 'miss');
  assert.strictEqual(shot.done, false);
});

test('validate refuses broken specs', async () => {
  const { getKind } = await built('src/ui/school/activities/index.js');
  assert.ok(getKind('slider-match').validate({ kind: 'slider-match', shape: 'line', sliders: [{ label: 'a', min: 0, max: 2, step: 0.1, start: 0.5 }], target: [0.5] }));
  assert.ok(getKind('drag-sort').validate({ kind: 'drag-sort', mode: 'order', cards: ['a', 'b', 'c'], start: [0, 1, 2] }));
  assert.ok(getKind('pair-connect').validate({ kind: 'pair-connect', left: ['a'], right: ['b'] }));
  assert.ok(getKind('launch').validate({ kind: 'launch', g: 9.8, distance: 400, width: 2, maxPower: 10 }));
});
