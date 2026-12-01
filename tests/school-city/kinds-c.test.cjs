'use strict';
// The pure rules of the batch C kinds (humanities, economics, music, geography, language, early childhood): a broken
// spec is refused, a wrong play does not finish, and the kind's own solution does. Also the totals of the whole set.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

const ev = [{ name: 'a', year: '1' }, { name: 'b', year: '2' }, { name: 'c', year: '3' }];
const CASES = {
  timeline: {
    ok: { kind: 'timeline', events: ev },
    bad: { kind: 'timeline', events: ev.slice(0, 2) },
    wrong: [{ type: 'place', card: 0, slot: 2 }, { type: 'place', card: 1, slot: 0 }],
  },
  'map-pin': {
    ok: { kind: 'map-pin', map: 'china', targets: [{ name: 'x', lon: 116, lat: 40, tol: 3 }, { name: 'y', lon: 121, lat: 31, tol: 3 }] },
    bad: { kind: 'map-pin', map: 'mars', targets: [{ name: 'x', lon: 116, lat: 40, tol: 3 }] },
    wrong: [{ type: 'pin', lon: 90, lat: 30 }],
  },
  'supply-demand': {
    ok: { kind: 'supply-demand', goal: [1, -1], story: 's' },
    bad: { kind: 'supply-demand', goal: [0, 0], story: 's' },
    wrong: [{ type: 'set', which: 0, v: -1 }, { type: 'set', which: 1, v: 1 }],
  },
  'piano-rhythm': {
    ok: { kind: 'piano-rhythm', melody: [0, 2, 4, 2, 0] },
    bad: { kind: 'piano-rhythm', melody: [0, 9, 4, 2, 0] },
    wrong: [{ type: 'press', key: 3 }, { type: 'press', key: 0 }],
  },
  'stroke-trace': {
    ok: { kind: 'stroke-trace', glyph: '十' },
    bad: { kind: 'stroke-trace', glyph: 'Q' },
    wrong: [{ type: 'stroke', stroke: 1 }],
  },
  'memory-flip': {
    ok: { kind: 'memory-flip', pairs: [['a', 'b'], ['c', 'd'], ['e', 'f']] },
    bad: { kind: 'memory-flip', pairs: [['a', 'b'], ['a', 'd'], ['e', 'f']] },
    wrong: [{ type: 'flip', card: 0 }, { type: 'flip', card: 2 }],
  },
  'count-tap': {
    ok: { kind: 'count-tap', items: ['1', '2', '3', '4'], good: [1, 3], ask: 'even' },
    bad: { kind: 'count-tap', items: ['1', '2', '3', '4'], good: [1, 7], ask: 'even' },
    wrong: [{ type: 'tap', item: 0 }, { type: 'tap', item: 1 }],
  },
  'sentence-build': {
    ok: { kind: 'sentence-build', words: ['a', 'b', 'a'] },
    bad: { kind: 'sentence-build', words: ['a', 'b'] },
    wrong: [{ type: 'place', card: 0, slot: 1 }, { type: 'place', card: 1, slot: 0 }],
  },
  'lighthouse-sail': {
    ok: { kind: 'lighthouse-sail', legs: [90, 270] },
    bad: { kind: 'lighthouse-sail', legs: [90, 400] },
    wrong: [{ type: 'sail', heading: 180 }],
  },
  'color-paint': {
    ok: { kind: 'color-paint', regions: [{ name: 'o', shape: 'circle', mix: [1, 1, 0, 0] }] },
    bad: { kind: 'color-paint', regions: [{ name: 'o', shape: 'blob', mix: [1, 1, 0, 0] }] },
    wrong: [{ type: 'dab', region: 0, color: 2 }],
  },
};

test('each batch C kind refuses a broken spec, ignores a wrong play and is solved by its solution', async () => {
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

test('pure details: miss rules of the batch C kinds', async () => {
  const { getKind } = await built('src/ui/school/activities/index.js');
  const tl = getKind('timeline').create(CASES.timeline.ok);
  assert.strictEqual(tl.act({ type: 'place', card: 1, slot: 0 }), 'miss');
  assert.strictEqual(tl.act({ type: 'place', card: 0, slot: 0 }), 'ok');
  assert.strictEqual(tl.act({ type: 'place', card: 2, slot: 0 }), 'ignored', 'the slot is taken');
  const sb = getKind('sentence-build').create(CASES['sentence-build'].ok);
  assert.strictEqual(sb.act({ type: 'place', card: 2, slot: 0 }), 'ok', 'equal words stand in for each other');
  const sd = getKind('supply-demand').create(CASES['supply-demand'].ok);
  assert.strictEqual(sd.act({ type: 'set', which: 0, v: -1 }), 'miss', 'demand should rise');
  assert.strictEqual(sd.act({ type: 'set', which: 0, v: 2 }), 'ok');
  assert.strictEqual(sd.done, false, 'only the right amount finishes');
  const { market } = await built('src/ui/school/activities/kinds/supply-demand.js');
  assert.deepStrictEqual(market(1, 0), { q: 6, price: 6 }, 'more demand: price and quantity up');
  assert.deepStrictEqual(market(0, -1), { q: 4, price: 6 }, 'less supply: price up, quantity down');
  assert.deepStrictEqual(market(1, 1), { q: 7, price: 5 }, 'both up: quantity up, price here unchanged');
  const mp = getKind('map-pin').create(CASES['map-pin'].ok);
  assert.strictEqual(mp.act({ type: 'pin', lon: 90, lat: 30 }), 'miss');
  assert.strictEqual(mp.act({ type: 'pin', lon: 116.5, lat: 40.5 }), 'ok');
  const mf = getKind('memory-flip').create(CASES['memory-flip'].ok);
  assert.strictEqual(mf.act({ type: 'flip', card: 0 }), 'ok');
  assert.strictEqual(mf.act({ type: 'flip', card: 3 }), 'miss');
  assert.strictEqual(mf.act({ type: 'flip', card: 1 }), 'ok', 'the wrong pair turns back first');
  assert.strictEqual(mf.act({ type: 'flip', card: 0 }), 'ok');
  assert.strictEqual(mf.state.matched[0], true);
  const sail = getKind('lighthouse-sail').create(CASES['lighthouse-sail'].ok);
  assert.strictEqual(sail.act({ type: 'sail', heading: 100 }), 'ok', 'within 12 degrees');
  assert.strictEqual(sail.act({ type: 'sail', heading: 0 }), 'miss');
  const { angleDiff } = await built('src/ui/school/activities/kinds/lighthouse-sail.js');
  assert.strictEqual(angleDiff(350, 10), 20);
  const paint = getKind('color-paint').create(CASES['color-paint'].ok);
  assert.strictEqual(paint.act({ type: 'dab', region: 0, color: 0 }), 'ok');
  assert.strictEqual(paint.act({ type: 'dab', region: 0, color: 0 }), 'miss', 'too much red');
  assert.deepStrictEqual(paint.state.counts[0], [0, 0, 0, 0], 'the outline drains');
});

test('stroke matching follows the stroke, its direction and its ends', async () => {
  const { GLYPHS, matchScore, sample } = await built('src/ui/school/activities/kinds/stroke-trace.js');
  const shi = GLYPHS['十'];
  const along = (pts) => sample(pts, 12).map(([x, y]) => [x + 0.01, y - 0.01]);
  assert.notStrictEqual(matchScore(along(shi[0].pts), shi[0].pts), null, 'a good trace matches');
  assert.strictEqual(matchScore(along(shi[0].pts).reverse(), shi[0].pts), null, 'the wrong direction does not');
  assert.strictEqual(matchScore(along(shi[1].pts), shi[0].pts), null, 'another stroke does not');
  const ri = GLYPHS['日'];
  assert.strictEqual(matchScore(sample(ri[0].pts, 12), ri[1].pts), null, 'the vertical is not the turning stroke');
  for (const [ch, count] of [['十', 2], ['三', 3], ['人', 2], ['大', 3], ['口', 3], ['日', 4], ['田', 5], ['木', 4], ['山', 3], ['王', 4], ['中', 4]]) assert.strictEqual(GLYPHS[ch].length, count, `${ch} has ${count} strokes`);
});

test('the whole set: kinds, skills, every school, no kind used too little or too much', async () => {
  const { kindIds } = await built('src/ui/school/activities/index.js');
  const { SKILLS_BY_SCHOOL } = await built('src/school/skills/index.js');
  const { SCHOOLS } = await built('src/school/schools.js');
  const skills = Object.values(SKILLS_BY_SCHOOL).flat();
  assert.ok(kindIds().length >= 38, `kinds: ${kindIds().length}`);
  assert.ok(skills.length >= 140, `skills: ${skills.length}`);
  assert.strictEqual(new Set(skills.map((k) => k.id)).size, skills.length, 'skill ids are unique');
  for (const s of SCHOOLS) assert.ok(s.skills.length >= 1, `${s.id} has no skill`);
  const count = {};
  for (const k of skills) for (const a of k.activity.kind === 'seq' ? k.activity.stages : [k.activity]) count[a.kind] = (count[a.kind] ?? 0) + 1;
  count.seq = 2; // seq wraps other kinds: it is a helper, not a topic
  for (const id of kindIds()) {
    assert.ok((count[id] ?? 0) >= 2, `kind ${id} is a one-off (${count[id] ?? 0})`);
    assert.ok(count[id] <= 16, `kind ${id} is used by ${count[id]} skills`);
  }
});
