'use strict';
const test = require('node:test');
const assert = require('node:assert');
const A = require('../../tools/world-standard/audit.cjs');

const res = A.audit();

test('Santorini, the reference, passes S1-S8', () => {
  A.SECTIONS.forEach((s) => assert.strictEqual(res.worlds.santorini[s].s, 'pass', 'santorini ' + s + ' ' + JSON.stringify(res.worlds.santorini[s])));
});

test('every in-scope world is scored on S1-S8 with a valid state', () => {
  assert.strictEqual(A.IN_SCOPE.length, 13);
  A.IN_SCOPE.forEach((id) => {
    assert.ok(res.worlds[id], id);
    A.SECTIONS.forEach((s) => assert.ok(['pass', 'partial', 'fail', 'na'].includes(res.worlds[id][s].s), id + ' ' + s));
  });
});

test('no world is below its recorded minimum, and the gate can fail', () => {
  assert.deepStrictEqual(A.regressions(res), []);
  assert.ok(A.regressions(res, Object.assign({}, A.MIN, { bibury: 9 })).length === 1);
  assert.ok(Object.keys(A.MIN).every((id) => res.worlds[id]));
  const r = require('child_process').spawnSync(process.execPath, ['tools/world-standard/audit.cjs', '--check'], { cwd: require('path').join(__dirname, '../..') });
  assert.strictEqual(r.status, 0);
});

test('the scanner tells worlds apart (not a stub)', () => {
  const states = new Set();
  A.IN_SCOPE.forEach((id) => A.SECTIONS.forEach((s) => states.add(res.worlds[id][s].s)));
  assert.ok(states.has('fail') && states.has('pass') && states.has('na'));   // no 'partial' is left in the repo: the interiors and Downton close their gaps
  const part = A.scoreWorld(W, { units: U('var consoleInput = {};'), patch: [], pages: [], shellTag: 'lite', editor: U('x'), i18n: '', tests: [], docs: [] });
  assert.strictEqual(part.S3.s, 'partial');
  assert.strictEqual(res.worlds.alpchalet.S1.s, 'pass');   // native
  assert.strictEqual(res.worlds.bibury.S1.s, 'pass');      // native since FEAT-003
});

const U = (text) => [{ file: 'fixture.js', text, line0: 1 }];
const W = { id: 'fx', name: 'fixture-world', kind: 'engine', files: ['fixture.js'], glob: '__fx' };

test('a world without the features scores fail', () => {
  const r = A.scoreWorld(W, { units: U('var a = 1;'), patch: [], pages: [], shellTag: null, editor: U('window.__santorini'), i18n: '', tests: [], docs: [] });
  ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'].forEach((s) => assert.strictEqual(r[s].s, 'fail', s));
});

test('a world with the features scores pass and the evidence points at the line', () => {
  const src = [
    "renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));",
    "new THREE.WebGLRenderer({ canvas, antialias: !isTouch });",
    "let consoleInput = {};",
    "buildings.push({ id: 'b1', kind: 'house', x0: 1, z0: 2, x1: 3, z1: 4, y: 5, floors: 2, name: 'x', door: [1, 2, 3] });",
    "localStorage.setItem('k', 1); MinestDisplay.open();",
    "fps weather minimap landmark AudioContext S.time",
  ].join('\n');
  const r = A.scoreWorld(W, { units: U(src), patch: [], pages: [], shellTag: 'full', editor: [{ file: 'ui/world-displays.js', text: 'window.__fx', line0: 1 }, { file: 'oiabld.js', text: 'window.__fx', line0: 1 }],
    i18n: 'fixture-world', tests: ['t/world_test.cjs'], docs: ['DOCS/fx.txt'] });
  ['S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'].forEach((s) => assert.strictEqual(r[s].s, 'pass', s + ' ' + JSON.stringify(r[s])));
  assert.strictEqual(r.S1.s, 'fail');   // an engine page in an iframe is never S1
  assert.ok(/^fixture\.js:1$/.test(r.S2.ev[0]), r.S2.ev[0]);
  assert.ok(/^fixture\.js:4$/.test(r.S4.ev[0]), r.S4.ev[0]);
});

test('format prints a row per world and the CLI exits 0', () => {
  const out = A.format(res);
  A.IN_SCOPE.concat(['santorini']).forEach((id) => assert.ok(out.includes(id), id));
  const cp = require('child_process').spawnSync(process.execPath, [require.resolve('../../tools/world-standard/audit.cjs')]);
  assert.strictEqual(cp.status, 0);
});
