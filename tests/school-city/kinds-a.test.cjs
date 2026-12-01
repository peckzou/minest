'use strict';
// The pure rules of the batch A kinds (math, physics, engineering, computer science): a broken spec is refused, a wrong
// sequence of actions does not finish, and the kind's own solution does. Also the totals the batch promises.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

const maze = ['#####', 'S..*G', '#####'];
const CASES = {
  circuit: {
    ok: { kind: 'circuit', slots: 3, goal: 1, parts: [{ t: 'battery', v: 6 }, { t: 'bulb', r: 6 }, { t: 'switch' }] },
    bad: { kind: 'circuit', slots: 3, goal: 5, parts: [{ t: 'battery', v: 6 }, { t: 'bulb', r: 6 }, { t: 'switch' }] },
    wrong: [{ type: 'place', part: 0, slot: 0 }, { type: 'place', part: 2, slot: 1 }],
  },
  'balance-scale': {
    ok: { kind: 'balance-scale', left: [5], right: [2], weights: [1, 3, 4] },
    bad: { kind: 'balance-scale', left: [5], right: [5], weights: [1, 3, 4] },
    wrong: [{ type: 'put', w: 0, side: 'R' }],
  },
  'fraction-cut': {
    ok: { kind: 'fraction-cut', shape: 'bar', parts: 4, grid: 24, shade: 1 },
    bad: { kind: 'fraction-cut', shape: 'bar', parts: 5, grid: 24, shade: 1 },
    wrong: [{ type: 'cut', at: 5 }, { type: 'cut', at: 12 }, { type: 'cut', at: 19 }, { type: 'shade', piece: 0 }],
  },
  'clock-set': {
    ok: { kind: 'clock-set', start: [3, 0], target: [7, 25], step: 5, prompt: 'x' },
    bad: { kind: 'clock-set', start: [3, 0], target: [3, 0], step: 5, prompt: 'x' },
    wrong: [{ type: 'set', t: 5 }],
  },
  bits: {
    ok: { kind: 'bits', bits: 6, target: 37, rule: 'value' },
    bad: { kind: 'bits', bits: 3, target: 9, rule: 'value' },
    wrong: [{ type: 'toggle', i: 0 }],
  },
  'block-code': {
    ok: { kind: 'block-code', grid: maze, dir: 1, blocks: ['F', 'L', 'R', 'LOOP'], loopN: 4, max: 2 },
    bad: { kind: 'block-code', grid: maze, dir: 1, blocks: ['F', 'L', 'R', 'LOOP'], loopN: 4, max: 1 },
    wrong: [{ type: 'add', block: 'F' }, { type: 'run' }],
  },
  'graph-plot': {
    ok: { kind: 'graph-plot', mode: 'line', range: 5, target: { m: 2, b: 1 }, start: [[0, 0], [1, 0]] },
    bad: { kind: 'graph-plot', mode: 'line', range: 5, target: { m: 2, b: 1 }, start: [[0, 1], [1, 3]] },
    wrong: [{ type: 'move', i: 1, x: 1, y: 2 }],
  },
  'geometry-drag': {
    ok: { kind: 'geometry-drag', cols: 10, rows: 7, start: [[1, 1], [4, 1], [7, 6]], fixed: [0, 1], goals: [{ type: 'right' }, { type: 'area', n: 6 }], caption: 'x' },
    bad: { kind: 'geometry-drag', cols: 10, rows: 7, start: [[1, 1], [4, 1], [1, 5]], goals: [{ type: 'right' }, { type: 'area', n: 6 }], caption: 'x' },
    wrong: [{ type: 'move', i: 2, x: 4, y: 3 }],
  },
  'sort-algo': {
    ok: { kind: 'sort-algo', values: [3, 1, 2], rule: 'adjacent', order: 'asc', limit: 2 },
    bad: { kind: 'sort-algo', values: [3, 1, 2], rule: 'adjacent', order: 'asc', limit: 1 },
    wrong: [{ type: 'swap', i: 0, j: 2 }, { type: 'swap', i: 0, j: 1 }],
  },
  probability: {
    ok: { kind: 'probability', rows: 6, target: 3, min: 0.3, start: 8, balls: 20, seed: 1 },
    bad: { kind: 'probability', rows: 6, target: 3, min: 0.3, start: 5, balls: 20, seed: 1 },
    wrong: [{ type: 'drop' }],
  },
  'wave-tune': {
    ok: { kind: 'wave-tune', a: { amp: 1, freq: 2 }, target: { amp: 2, freq: 3 }, start: { amp: 1, freq: 1 }, ampMax: 3, freqMax: 5 },
    bad: { kind: 'wave-tune', a: { amp: 1, freq: 2 }, target: { amp: 2, freq: 3 }, start: { amp: 2, freq: 3 }, ampMax: 3, freqMax: 5 },
    wrong: [{ type: 'set', amp: 3, freq: 3 }],
  },
  'lever-pulley': {
    ok: { kind: 'lever-pulley', mode: 'lever', load: 60, effort: 15, len: 10, rise: 6, travel: 30, start: 6 },
    bad: { kind: 'lever-pulley', mode: 'lever', load: 60, effort: 15, len: 10, rise: 6, travel: 30, start: 2 },
    wrong: [{ type: 'set', n: 7 }, { type: 'go' }],
  },
};

test('each batch A kind refuses a broken spec, ignores a wrong play and is solved by its solution', async () => {
  const { getKind } = await built('src/ui/school/activities/index.js');
  for (const [id, c] of Object.entries(CASES)) {
    const kind = getKind(id);
    assert.ok(kind, `${id} is registered`);
    assert.strictEqual(kind.validate(c.ok), null, `${id}: a good spec validates`);
    assert.ok(kind.validate(c.bad), `${id}: a broken spec is refused`);
    const wrong = kind.create(c.ok);
    for (const a of c.wrong) wrong.act(a);
    assert.strictEqual(wrong.done, false, `${id}: a wrong play does not finish`);
    const right = kind.create(c.ok);
    for (const a of kind.solve(c.ok)) right.act(a);
    assert.strictEqual(right.done, true, `${id}: solve() finishes`);
  }
});

test('pure details: the circuit current, the pizza cuts, the maze loop', async () => {
  const { getKind } = await built('src/ui/school/activities/index.js');
  const circuit = getKind('circuit').create(CASES.circuit.ok);
  circuit.act({ type: 'place', part: 0, slot: 0 });
  circuit.act({ type: 'place', part: 1, slot: 1 });
  circuit.act({ type: 'place', part: 2, slot: 2 });
  assert.strictEqual(circuit.done, false, 'the switch is still open');
  circuit.act({ type: 'toggle', slot: 2 });
  assert.strictEqual(circuit.done, true);
  const cut = getKind('fraction-cut').create({ kind: 'fraction-cut', shape: 'pizza', parts: 4, grid: 24, shade: 0 });
  for (const at of [0, 6, 12]) cut.act({ type: 'cut', at });
  assert.strictEqual(cut.act({ type: 'cut', at: 20 }), 'ok');
  assert.strictEqual(cut.done, false, 'unequal pieces');
  assert.strictEqual(cut.act({ type: 'cut', at: 3 }), 'miss', 'a fifth cut is too many');
  const robot = getKind('block-code').create(CASES['block-code'].ok);
  robot.act({ type: 'add', block: 'LOOP' });
  robot.act({ type: 'add', block: 'F' });
  assert.strictEqual(robot.act({ type: 'run' }), 'ok');
  assert.strictEqual(robot.done, true);
});

test('the registry and the skills reach the batch A totals', async () => {
  const { kindIds } = await built('src/ui/school/activities/index.js');
  const { SKILLS_BY_SCHOOL } = await built('src/school/skills/index.js');
  assert.ok(kindIds().length >= 14, `kinds: ${kindIds().length}`);
  const skills = Object.values(SKILLS_BY_SCHOOL).flat();
  assert.ok(skills.length >= 45, `skills: ${skills.length}`);
  const schools = Object.values(SKILLS_BY_SCHOOL).filter((l) => l.length).length;
  assert.ok(schools >= 10, `schools: ${schools}`);
  assert.strictEqual(new Set(skills.map((k) => k.id)).size, skills.length, 'skill ids are unique');
  const used = new Set(skills.flatMap((k) => [k.activity.kind, ...(k.activity.kind === 'seq' ? k.activity.stages : []).map((x) => x.kind)]));
  for (const id of kindIds()) assert.ok(used.has(id), `kind ${id} has a skill`);
});
