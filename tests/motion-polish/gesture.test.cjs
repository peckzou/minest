'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => readFileSync(path.join(__dirname, '../..', file), 'utf8').trim();
const source = read('tools/system-bar/motion-gesture.js');
const dock = read('tools/system-bar/system-bar.js');
const universe = read('tools/myworld3/universe.js');
const native = 'ios/Minest/Minest/';
const section = (script, start, end) => script.slice(script.indexOf(start), script.indexOf(end));
const dockMotion = section(dock, '  var EQ =', '  /* every other key');
const stageMotion = section(universe, '  function animate(from, dir)', '  function back()');
for (const file of ['index.html', 'iphone.html', 'ipad.html', native + 'iphone.html', native + 'iphone18.0.html', native + 'ipad.html']) {
  const html = read(file);
  const start = html.indexOf('<script id="mn-motion-gesture">\n' + source + '\n</script>');
  assert.ok(start >= 0 && start < html.indexOf('/* Minest · My World 3.0'), file + ': shared spec precedes Universe');
  assert.ok(html.includes(stageMotion), file + ': current Universe navigation');
  assert.ok(html.includes(dockMotion), file + ': current dock behavior');
  if (file.startsWith(native)) {
    assert.equal(html.match(/<script type="text\/plain" id="mn-assets3d-src">([\s\S]*?)<\/script>/)[1].trim(), read('tools/myworld3/dist/assets3d-lib6.js'));
  } else {
    assert.ok(html.includes('id="mn-assets3d-src" data-src="/tools/myworld3/dist/assets3d-lib6.js"></script>'));
  }
}

let now = 100, next = 0, change;
const frames = new Map(), timers = new Map();
const preference = { matches: false, addEventListener(_name, handler) { change = handler; } };
const classes = new Set(['mn-dock-h', 'mn-sys-tools-off']);
const bars = [{ style: {} }, { style: {} }];
const style = { setProperty(prop, value) { this[prop] = value; }, removeProperty(prop) { delete this[prop]; } };
const dockEl = {
  style, classList: { add: name => classes.add(name), remove: name => classes.delete(name) },
  getBoundingClientRect: () => ({ width: style.width ? parseFloat(style.width) : classes.has('mn-sys-tools-off') ? 100 : 300 })
};
const stage = { style: {} }, ui = { stage, body: { getBoundingClientRect: () => ({ width: 400 }) } };
const ctx = vm.createContext({
  window: { matchMedia: () => preference }, ui,
  performance: { now: () => now },
  requestAnimationFrame(fn) { const id = ++next; frames.set(id, fn); return id; },
  cancelAnimationFrame(id) { frames.delete(id); },
  setTimeout(fn) { const id = ++next; timers.set(id, fn); return id; },
  clearTimeout(id) { timers.delete(id); },
  toolsKey: { querySelectorAll: () => bars }, R: { classList: { contains: name => classes.has(name) } },
  dock: () => dockEl, setTools(on) { if (on) classes.delete('mn-sys-tools-off'); else classes.add('mn-sys-tools-off'); },
  fit() {}, getComputedStyle: () => ({ boxSizing: 'border-box' })
});
vm.runInContext(source + '\nvar motion = window.MinestMotion, T = motion.time, EZ = motion.ease, tween = motion.tween;\n' + dockMotion + stageMotion, ctx);
function advance(ms) {
  now += ms;
  for (const [id, fn] of [...frames]) { if (frames.delete(id)) fn(now); }
}
function reduced(value) { preference.matches = value; change(); }
const { gesture } = ctx.motion;
const point = { pointerId: 7, clientX: 10, clientY: 20, button: 0 };
assert.equal(gesture.start({ ...point, isPrimary: false }), null);
assert.equal(gesture.start({ ...point, button: 2 }), null);
assert.equal(gesture.tap(gesture.start(point), { ...point, pointerId: 8 }, gesture.dragSlop), false);
assert.equal(gesture.tap(gesture.start(point), { ...point, clientY: 28 }, gesture.dragSlop), false);
assert.equal(gesture.tap(gesture.start(point), { ...point, clientY: 23 }, gesture.dragSlop), true);
const held = gesture.start(point);
advance(901);
assert.equal(gesture.tap(held, point, gesture.dragSlop), false);

ctx.toggleTools();
advance(80);
const first = style.width, pose = bars[0].style.transform;
assert.ok(parseFloat(first) > 100 && parseFloat(first) < 300);
ctx.toggleTools();
assert.equal(style.width, first, 'reversal starts at the rendered width');
assert.equal(bars[0].style.transform, pose, 'reversal starts at the rendered icon pose');
assert.ok(classes.has('mn-sys-tools-off'), 'the controls switch immediately even mid-tween');
advance(80);
assert.ok(parseFloat(style.width) < parseFloat(first), 'the old expansion cannot overwrite folding');
ctx.toggleTools();
advance(300);
assert.equal(style.width, undefined);
assert.equal(classes.has('mn-dock-anim'), false);
assert.equal(dockEl.getBoundingClientRect().width, 300);

ctx.animate(null, 'in');
advance(70);
const { transform, opacity } = stage.style;
ctx.animate(null, 'out');
assert.equal(stage.style.transform, transform, 'navigation reversal keeps the rendered scale');
assert.equal(stage.style.opacity, opacity, 'navigation reversal keeps the rendered opacity');
reduced(true);
assert.equal(stage.style.transform, '');
assert.equal(stage.style.opacity, '');
ctx.animate(null, null);
ctx.toggleTools();
assert.equal(stage.style.opacity, '', 'reduced motion does not run the mode-switch fade');
assert.equal(style.width, undefined, 'reduced motion switches dock size immediately');
assert.equal(dockEl.getBoundingClientRect().width, 100);
assert.equal(frames.size, 0);
assert.equal(timers.size, 0);
assert.doesNotThrow(() => ctx.motion.animate({ animate() { throw Error('reduced: do not animate'); } }, [], 10));

const onClickPrefix = section(universe, "    if ((g = t.closest('[data-xzoom]')", "    if (t.closest('[data-explore]')");
const calls = [];
ctx.liveX = { zoom: step => calls.push(step) };
vm.runInContext('function clickZoom(t) { var g;\n' + onClickPrefix + '}', ctx);
for (const xzoom of ['in', 'out']) ctx.clickZoom({ closest: () => ({ dataset: { xzoom } }) });
assert.deepEqual(calls, [1, -1], 'native button click activates either zoom direction without a multi-touch gesture');
assert.match(universe, /<button type="button" data-xzoom="out" aria-label="Zoom out" disabled>/);
assert.match(universe, /<button type="button" data-xzoom="in" aria-label="Zoom in" disabled>/);
console.log('motion/gesture regression: ok');
