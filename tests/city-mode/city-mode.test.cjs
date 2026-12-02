'use strict';
// City mode (tools/city-mode/): the pure part, the pages, and the messages both sides agree on. The whole walk is tools/city-mode/walk.cjs.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { spawnSync } = require('node:child_process');
const repo = path.resolve(__dirname, '../..'), C = require('../../tools/city-mode/city-mode.js');
const read = (p) => fs.readFileSync(path.join(repo, p), 'utf8');

test('the newer town opens; what is not a town counts as none', () => {
  const a = { c: 'A', at: 1 }, b = { c: 'B', at: 2 };
  assert.strictEqual(C.newest(a, b).c, 'B'); assert.strictEqual(C.newest(b, a).c, 'B');
  assert.strictEqual(C.newest(null, a).c, 'A'); assert.strictEqual(C.newest({ c: '', at: 9 }, a).c, 'A'); assert.strictEqual(C.newest({ c: 'x', at: NaN }, a).c, 'A');
  assert.strictEqual(C.newest(undefined, 'x'), null);
});
test('half folded: console below; wide: beside; else a sheet', () => {
  assert.strictEqual(C.shape(669, 951, true), 'fold'); assert.strictEqual(C.shape(1280, 800, false), 'side'); assert.strictEqual(C.shape(390, 844, false), 'sheet'); assert.strictEqual(C.shape(834, 1112, false), 'sheet');
});
test('what comes from the town is taken as plain strings and colours', () => {
  assert.deepStrictEqual(C.drawers([{ id: 'build', label: 'Build', items: [{ id: 'house', label: 'House', icon: '<svg/>' }, null, { id: 3 }] }, 'x']), [{ id: 'build', label: 'Build', items: [{ id: 'house', label: 'House', icon: '<svg/>' }] }]);
  assert.deepStrictEqual(C.drawers('no'), []);
  assert.strictEqual(C.colour('#f2c13d'), '#f2c13d'); assert.strictEqual(C.colour('red;background:url(x)'), '#888');
});
test('every main page has the current module', () => {
  const r = spawnSync('python3', [path.join(repo, 'tools/city-mode/patch_city_mode.py'), '--check'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stdout);
});
test('every key of the console is an act the town knows', () => {
  const keys = read('little-city/src/ui/console-keys.ts'), js = read('tools/city-mode/city-mode.js');
  for (const a of ['undo', 'redo', 'turn', 'zoom', 'home', 'schools', 'select', 'drawer', 'idle', 'swatch', 'length', 'lang', 'flush', 'enter', 'rest', 'stamp', 'almanac', 'look', 'decor', 'chosen']) {
    assert.match(keys, new RegExp('^    ' + a + ': ', 'm'), a); assert.match(js, new RegExp("'" + a + "[:']"), a);
  }
});
test('the console keeps off other modules: its own names, no title on its key in the levels console', () => {
  const js = read('tools/city-mode/city-mode.js');
  assert.ok(!/root\.MinestCity\b(?!Mode)/.test(js)); assert.ok(!/\bb\.title ?=|b\.setAttribute\('(title|aria-label)'/.test(js));
});
test('in the console nothing is read from or written to the browser\'s own towns', () => {
  const m = read('little-city/src/app/main.ts');
  assert.match(m, /storage: consoleMode \? null : storage\(\)/); assert.match(m, /const saved = consoleMode \?/); assert.match(m, /if \(!consoleMode\) return keeper\.save\(w\);/); assert.match(m, /\.\.\.\(consoleMode \? \{\} : \{ towns:/);
});
