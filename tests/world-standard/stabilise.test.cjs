'use strict';
/* FEAT-001 of task-six-worlds: edit record stays on the device, native timers run only while needed, the picker works without ui/world-series.js. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('the edit record is local: nothing posts minestWorldEdit and the header says so', () => {
  const b = read('tools/myworld/voxel-shell/buildings.js');
  assert.ok(!/minestWorldEdit/.test(b));
  assert.ok(!/postMessage\(/.test(b));
  assert.ok(/edits stay on this device/.test(b));
  ['tools/voxel-common/native.js', 'tools/myworld/voxel-shell/parent.js'].forEach((f) => assert.ok(!/minestWorldEdit/.test(read(f)), f));
});

test('native timers start on open and link, stop on close', () => {
  const n = read('tools/voxel-common/native.js');
  const reg = n.slice(n.indexOf('function register'), n.indexOf('var tick = null'));
  assert.ok(!/setInterval/.test(reg), 'no timer is created while registering');
  assert.strictEqual((n.match(/setInterval\(doorTick/g) || []).length, 1);
  const open = n.slice(n.indexOf('function open(opts)'), n.indexOf('function close()'));
  assert.ok(/if \(!tick\) tick = setInterval\(doorTick, 250\)/.test(open));
  const close = n.slice(n.indexOf('function close()'), n.indexOf('var api = {'));
  assert.ok(/clearInterval\(tick\); tick = null/.test(close));
  assert.ok(/if \(LINK && !linkTimer\) linkTimer = setInterval\(linkCheck, 500\)/.test(n));
  assert.ok(/clearInterval\(linkTimer\); linkTimer = null/.test(n));
});

test('the picker lists every world when MinestWorldSeries is missing', () => {
  const src = read('ui/my-world-controls.js');
  const series = require('../../ui/world-series.js');
  const names = [];
  const mk = () => ({ style: {}, setAttribute() {}, appendChild(c) { names.push(c); }, querySelector() { return mk(); }, remove() {}, set innerHTML(v) {} });
  const list = mk(); list.appendChild = (b) => names.push(b);
  const host = mk(); host.appendChild = () => {}; host.querySelector = (q) => (q === '#oia-world-picker' ? null : mk());
  const sandbox = { document: { getElementById: (id) => (id === 'oia-world-pane' ? host : null), createElement: () => { const e = mk(); e.querySelector = () => list; return e; }, querySelectorAll: () => [], body: {} }, MutationObserver: function () { this.observe = () => {}; }, requestAnimationFrame: (f) => f(), addEventListener() {} };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  sandbox.openWorldOverlay3D = () => {};
  series.worlds.filter((w) => w.global).forEach((w) => { sandbox[w.global] = { open() {} }; });
  vm.runInContext(src.replace('prepare();\n})();', 'window.__choose = chooseWorld;\n})();'), sandbox);
  sandbox.__choose();
  assert.strictEqual(names.length, series.worlds.length);
  assert.deepStrictEqual(names.map((b) => b.textContent), series.worlds.map((w) => w.name));
});
