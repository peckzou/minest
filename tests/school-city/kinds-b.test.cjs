'use strict';
// The pure rules of the batch B kinds (life science, chemistry, earth and space, medicine, environment): a broken spec
// is refused, a wrong play does not finish, and the kind's own solution does. Also the totals the batch promises.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

const heartSpots = [{ name: 'a', x: 0.3, y: 0.3 }, { name: 'b', x: 0.7, y: 0.3 }, { name: 'c', x: 0.5, y: 0.7 }];
const water = { kind: 'element-merge', items: ['H', 'H', 'O', 'He'], goal: 'H2O', recipes: [['H', 'H', 'H2'], ['H2', 'O', 'H2O']] };
const nodes = [{ name: 'g', icon: 'x', x: 0.5, y: 1 }, { name: 'r', icon: 'x', x: 0.1, y: 0.5 }, { name: 'h', icon: 'x', x: 0.9, y: 0.1 }];
const CASES = {
  'label-drag': {
    ok: { kind: 'label-drag', diagram: 'heart', spots: heartSpots },
    bad: { kind: 'label-drag', diagram: 'nothing', spots: heartSpots },
    wrong: [{ type: 'place', tag: 0, spot: 1 }, { type: 'place', tag: 1, spot: 0 }],
  },
  'food-web': {
    ok: { kind: 'food-web', nodes, edges: [[0, 1], [1, 2]] },
    bad: { kind: 'food-web', nodes, edges: [[0, 0], [1, 2]] },
    wrong: [{ type: 'link', from: 1, to: 0 }, { type: 'link', from: 0, to: 1 }],
  },
  'atom-balance': {
    ok: { kind: 'atom-balance', max: 4, answer: [2, 1, 2], reactants: [{ f: 'H2', atoms: { H: 2 } }, { f: 'O2', atoms: { O: 2 } }], products: [{ f: 'H2O', atoms: { H: 2, O: 1 } }] },
    bad: { kind: 'atom-balance', max: 4, answer: [1, 1, 1], reactants: [{ f: 'H2', atoms: { H: 2 } }, { f: 'O2', atoms: { O: 2 } }], products: [{ f: 'H2O', atoms: { H: 2, O: 1 } }] },
    wrong: [{ type: 'set', i: 0, n: 2 }, { type: 'set', i: 2, n: 3 }],
  },
  mixer: {
    ok: { kind: 'mixer', mode: 'color', max: 2, target: [1, 0, 1] },
    bad: { kind: 'mixer', mode: 'color', max: 2, target: [3, 0, 1] },
    wrong: [{ type: 'set', i: 0, n: 2 }, { type: 'set', i: 2, n: 1 }],
  },
  'orbit-sim': {
    ok: { kind: 'orbit-sim', mode: 'kepler', target: 4, start: 1, caption: 'x' },
    bad: { kind: 'orbit-sim', mode: 'moon', target: 100, start: 0, caption: 'x' },
    wrong: [{ type: 'set', v: 3 }],
  },
  'cycle-order': {
    ok: { kind: 'cycle-order', stages: ['a', 'b', 'c', 'd'] },
    bad: { kind: 'cycle-order', stages: ['a', 'b'] },
    wrong: [{ type: 'tap', stage: 2 }, { type: 'tap', stage: 3 }],
  },
  'grow-sim': {
    ok: { kind: 'grow-sim', thing: 'plant', start: [0, 0], knobs: [{ name: 'a', levels: ['x', 'y', 'z'], ideal: 2 }, { name: 'b', levels: ['x', 'y', 'z'], ideal: 1 }] },
    bad: { kind: 'grow-sim', thing: 'plant', start: [2, 1], knobs: [{ name: 'a', levels: ['x', 'y', 'z'], ideal: 2 }, { name: 'b', levels: ['x', 'y', 'z'], ideal: 1 }] },
    wrong: [{ type: 'set', i: 0, n: 1, v: 2 }],
  },
  'element-merge': {
    ok: water,
    bad: { ...water, goal: 'CO2' },
    wrong: [{ type: 'merge', a: 2, b: 3 }, { type: 'merge', a: 0, b: 2 }],
  },
  'anatomy-tap': {
    ok: { kind: 'anatomy-tap', ask: 'x', path: ['stomach', 'small-intestine'] },
    bad: { kind: 'anatomy-tap', ask: 'x', path: ['spleen'] },
    wrong: [{ type: 'tap', organ: 'small-intestine' }, { type: 'tap', organ: 'heart' }],
  },
  'dna-pair': {
    ok: { kind: 'dna-pair', strand: 'ATGC', hidden: [0, 2] },
    bad: { kind: 'dna-pair', strand: 'ATXC', hidden: [0, 2] },
    wrong: [{ type: 'place', slot: 0, base: 'A' }, { type: 'place', slot: 2, base: 'G' }],
  },
  'weather-draw': {
    ok: { kind: 'weather-draw', goal: 'rain', start: { H: [0, 1], L: [4, 0] } },
    bad: { kind: 'weather-draw', goal: 'rain', start: { H: [0, 1], L: [2, 1] } },
    wrong: [{ type: 'place', token: 'H', x: 1, y: 1 }],
  },
  'energy-flow': {
    ok: { kind: 'energy-flow', demand: 5, maxCo2: 0, sources: [{ type: 'sun', out: 2 }, { type: 'wind', out: 3 }, { type: 'coal', out: 4 }] },
    bad: { kind: 'energy-flow', demand: 9, maxCo2: 0, sources: [{ type: 'sun', out: 2 }, { type: 'wind', out: 3 }, { type: 'coal', out: 4 }] },
    wrong: [{ type: 'toggle', i: 2 }, { type: 'toggle', i: 0 }],
  },
};
// grow-sim's wrong play: move the second knob to the wrong place (action shape is {type, i, v}).
CASES['grow-sim'].wrong = [{ type: 'set', i: 1, v: 2 }];

test('each batch B kind refuses a broken spec, ignores a wrong play and is solved by its solution', async () => {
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

test('pure details: balance needs lowest terms, the weather rules, the merge notebook, the wrong DNA base', async () => {
  const { getKind } = await built('src/ui/school/activities/index.js');
  const bal = getKind('atom-balance').create(CASES['atom-balance'].ok);
  for (const [i, n] of [[0, 4], [1, 2], [2, 4]]) bal.act({ type: 'set', i, n });
  assert.strictEqual(bal.done, false, '4, 2, 4 is balanced but not in lowest terms');
  const { weatherAt } = await built('src/ui/school/activities/kinds/weather-draw.js');
  assert.strictEqual(weatherAt({ H: [0, 0], L: [4, 2] }), 'westerly');
  assert.strictEqual(weatherAt({ H: [4, 0], L: [0, 2] }), 'easterly');
  assert.strictEqual(weatherAt({ H: [2, 1], L: [4, 2] }), 'clear');
  assert.strictEqual(weatherAt({ H: [0, 0], L: [2, 1] }), 'rain');
  assert.strictEqual(weatherAt({ H: [1, 0], L: [1, 2] }), 'calm');
  const merge = getKind('element-merge').create(water);
  assert.strictEqual(merge.act({ type: 'merge', a: 0, b: 1 }), 'ok');
  assert.deepStrictEqual(merge.state.found, [0]);
  assert.strictEqual(merge.act({ type: 'merge', a: 0, b: 1 }), 'miss', 'O and He do not react');
  const dna = getKind('dna-pair').create(CASES['dna-pair'].ok);
  assert.strictEqual(dna.act({ type: 'place', slot: 0, base: 'A' }), 'miss');
  assert.strictEqual(dna.act({ type: 'place', slot: 0, base: 'T' }), 'ok');
  const rna = getKind('dna-pair').create({ kind: 'dna-pair', strand: 'TACG', rna: true, hidden: [1, 2] });
  assert.strictEqual(rna.act({ type: 'place', slot: 1, base: 'U' }), 'ok', 'A pairs with U in RNA');
  const cycle = getKind('cycle-order').create(CASES['cycle-order'].ok);
  assert.strictEqual(cycle.act({ type: 'tap', stage: 2 }), 'miss');
  assert.strictEqual(cycle.act({ type: 'tap', stage: 1 }), 'ok');
});

test('the registry and the skills reach the batch B totals', async () => {
  const { kindIds } = await built('src/ui/school/activities/index.js');
  const { SKILLS_BY_SCHOOL } = await built('src/school/skills/index.js');
  assert.ok(kindIds().length >= 24, `kinds: ${kindIds().length}`);
  const skills = Object.values(SKILLS_BY_SCHOOL).flat();
  assert.ok(skills.length >= 85, `skills: ${skills.length}`);
  assert.strictEqual(new Set(skills.map((k) => k.id)).size, skills.length, 'skill ids are unique');
  const used = new Set(skills.flatMap((k) => [k.activity.kind, ...(k.activity.kind === 'seq' ? k.activity.stages : []).map((x) => x.kind)]));
  for (const id of kindIds()) assert.ok(used.has(id), `kind ${id} has a skill`);
  const times = skills.flatMap((k) => k.activity.kind === 'seq' ? k.activity.stages : [k.activity]).filter((a) => a.kind === 'clock-set').map((a) => a.target.join(':'));
  assert.strictEqual(new Set(times).size, times.length, 'no two clock skills share a target time');
});
