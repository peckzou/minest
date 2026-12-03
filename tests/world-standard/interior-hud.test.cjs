'use strict';
/* The shared HUD (voxel-shell/interior-hud.js) and the console Walk in of Alpine, Admont, Trinity and the Study. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const HUD = read('tools/myworld/voxel-shell/interior-hud.js');

function el() {
  const e = { children: [], hidden: false, textContent: '', className: '', attrs: {}, handlers: {},
    appendChild(c) { this.children.push(c); }, setAttribute(k, v) { this.attrs[k] = v; }, remove() { this.removed = true; },
    addEventListener(t, f) { this.handlers[t] = f; }, getContext: () => ({ clearRect() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {}, moveTo() {}, lineTo() {}, stroke() {} }),
    querySelector(sel) { return this.q[sel] || (this.q[sel] = el()); }, q: {}, width: 168, height: 168 };
  return e;
}
function load() {
  const raf = []; const body = el();
  const win = { performance: { now: () => 0 }, requestAnimationFrame: (f) => raf.push(f) };
  win.window = win;
  const ctx = vm.createContext({ window: win, document: { body, head: el(), createElement: el, getElementById: () => null }, performance: win.performance, requestAnimationFrame: win.requestAnimationFrame, Math, Date, Array, Object, console, globalThis: win });
  vm.runInContext(HUD, ctx);
  return { win, raf, body };
}

test('bounds: the world bounds, else the footprints with a margin, else the single room', () => {
  const H = load().win.MinestInteriorHud;
  assert.strictEqual(JSON.stringify(H.bounds({ bounds: { x0: -5, z0: -6, x1: 7, z1: 8 } })), JSON.stringify([-5, -6, 7, 8]));
  assert.strictEqual(JSON.stringify(H.bounds({ buildings: [{ x0: 10, z0: 20, x1: 30, z1: 40 }, { x0: 0, z0: 5, x1: 12, z1: 9 }] })), JSON.stringify([-4, 1, 34, 44]));
  assert.strictEqual(JSON.stringify(H.bounds({ X0: 1, Z0: 2, X1: 3, Z1: 4, buildings: [] })), JSON.stringify([1, 2, 3, 4]));
});

test('clock: hours to hh:mm, wrapped to the day', () => {
  const H = load().win.MinestInteriorHud;
  assert.strictEqual(H.clock(9.5), '09:30'); assert.strictEqual(H.clock(25.25), '01:15'); assert.strictEqual(H.clock(-0.5), '23:30');
});

test('mount: fps, clock and map are drawn only while the page is open; the world clock starts', () => {
  const { win, raf, body } = load(); let open = true;
  const sa = { S: {}, player: { pos: { x: 5, z: 5 }, yaw: 0 }, world: { buildings: [{ x0: 0, z0: 0, x1: 10, z1: 10 }] } };
  const h = win.MinestInteriorHud.mount(sa, { key: 'x', root: body, on: () => open });
  assert.ok(h && body.children.length === 1 && typeof sa.S.time === 'number');
  const t0 = sa.S.time; raf.shift()(1000);
  assert.notStrictEqual(sa.S.time, t0, 'the clock runs while open');
  open = false; const t1 = sa.S.time; raf.shift()(2000);
  assert.strictEqual(sa.S.time, t1, 'paused while closed');
  assert.strictEqual(win.MinestInteriorHud.mount(null, {}), null);
  h.stop(); assert.ok(h.el.removed);
});

for (const [w, dir, key] of [['alpine', 'alpine-world', 'alp'], ['admont', 'admont/admont-world', 'adm'], ['trinity', 'trinity/trinity-world', 'tr'], ['study', 'study/study-world', 'st']]) {
  test(w + ': the engine exposes controls.input / stop and movePlayer reads the console input', () => {
    const s = read(dir + '/app.js');
    assert.ok(/const consoleControls = \{\s*input: function \(next\)/.test(s) && /stop: function \(\) \{ consoleInput = \{\}/.test(s));
    assert.ok(/controls: consoleControls, world/.test(s));
    assert.ok(/n\.forward/.test(s) && /n\.moveX/.test(s) && /n\.lookLeft/.test(s) && /n\.fast/.test(s));
  });
  test(w + ': the pages carry the engine with the console input' + (w === 'alpine' ? '' : ' and the HUD'), () => {
    const page = read('iPhoneDuo.html'), i = page.indexOf('id="mn-' + key + '-src"'); assert.ok(i > 0);
    const blk = page.slice(i, page.indexOf('</script>', i));
    assert.ok(blk.includes('consoleControls'));
    if (w !== 'alpine') assert.ok(blk.includes('root.MinestInteriorHud = {') && blk.includes('MinestInteriorHud.mount('));
  });
}
