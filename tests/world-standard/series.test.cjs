'use strict';
/* FEAT-005: one list of the One-Tap worlds (tools/myworld/voxel-shell/world-series.json) for the picker, the mega modal and the console. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SERIES = JSON.parse(read('tools/myworld/voxel-shell/world-series.json')).worlds;
const IDS = SERIES.map((w) => w.id);
const PAGES = ['index.html', 'iphone.html', 'ipad.html', 'iPhoneDuo.html', 'iPhoneDuo72.html'].filter((f) => fs.existsSync(path.join(ROOT, f)));

test('the list has the 14 worlds: Santorini, the 12 others and the Study', () => {
  assert.strictEqual(SERIES.length, 14);
  assert.strictEqual(new Set(IDS).size, 14);
  ['santorini', 'hobbiton', 'lauterbrunnen', 'bibury', 'downton', 'hallstatt', 'giethoorn', 'neuschwanstein', 'venice', 'staubbach', 'alpchalet', 'admont', 'trinity', 'study']
    .forEach((id) => assert.ok(IDS.includes(id), id));
  SERIES.forEach((w) => ['id', 'name', 'en', 'icon', 'desc', 'type'].forEach((k) => assert.ok(w[k], w.id + ' ' + k)));
  SERIES.filter((w) => w.type === '3d_overlay').forEach((w) => assert.ok(/\.html$/.test(w.url), w.id + ' url'));
});

test('ui/world-series.js is the list (generated, not edited)', () => {
  const g = require('../../ui/world-series.js');
  assert.deepStrictEqual(g.worlds, SERIES);
  assert.strictEqual(g.byId('study').global, 'MinestStudy');
});

test('the console lists the same worlds in the same order, in both shell bundles', () => {
  ['ui/voxel-shell.js', 'ui/voxel-shell-lite.js'].forEach((f) => {
    const m = /var WORLDS = \/\*series\*\/(\[\[.*?\]\]);/.exec(read(f));
    assert.ok(m, f);
    assert.deepStrictEqual(JSON.parse(m[1].replace(/'/g, '"')).map((x) => x[0]), IDS, f);
  });
  assert.ok(read('tools/myworld/voxel-shell/console.js').includes('/*series*/[]'));
});

test('parent.js knows every world that has a page of its own', () => {
  const t = read('tools/myworld/voxel-shell/parent.js');
  SERIES.filter((w) => w.url).forEach((w) => {
    assert.ok(t.includes("'" + w.url + "':"), w.id + ' in SHELL');
    assert.ok(new RegExp('\\b' + w.id + ": \\['" + w.url.replace('.', '\\.') + "'").test(t), w.id + ' in PAGE');
  });
});

PAGES.forEach((f) => {
  const text = read(f);
  test(f + ': the picker and the mega modal read the same list', () => {
    const blk = /<script id="mn-world-series">\n([\s\S]*?)<\/script>/.exec(text);
    assert.ok(blk, 'mn-world-series');
    assert.strictEqual(blk[1], read('ui/world-series.js'));
    assert.strictEqual(text.split('id="mn-world-series"').length - 1, 1);
    assert.ok(text.includes('var series=(window.MinestWorldSeries&&MinestWorldSeries.worlds)'));
    assert.ok(!text.includes("var native=[['santorini'"));
    // the modal: evaluate WORLDS_DATA as the page does
    const a = text.indexOf('var WORLDS_DATA = ['), b = text.indexOf('\n    ];', a);
    const data = vm.runInNewContext(text.slice(a + 'var WORLDS_DATA = '.length, b + 6).replace(/;\s*$/, ''));
    const flat = JSON.parse(JSON.stringify(data)).flatMap((g) => g.items);
    const d3 = flat.filter((i) => i.type !== '2d');
    assert.deepStrictEqual(d3.map((i) => i.id), IDS);
    assert.strictEqual(flat.filter((i) => i.type === '2d').length, 4, 'the four 2D templates stay');
    ['city', 'town', 'countryside', 'alpine'].forEach((id) => assert.ok(flat.find((i) => i.id === id && i.type === '2d'), id));
    d3.forEach((i) => assert.strictEqual(i.type, SERIES.find((w) => w.id === i.id).type));
    assert.ok(text.includes("mtype === '3d_study'"));
    assert.ok(text.includes('一键系列 · ' + (4 + SERIES.length) + ' 大世界全景矩阵'));
  });
});

test('the picker of the adapter lists every world of the list when the page has the pieces (run in a stub)', () => {
  const src = read('ui/my-world-controls.js');
  const opened = [];
  const doc = { _host: null };
  const mk = () => { const e = { children: [], style: {}, setAttribute() {}, appendChild(c) { this.children.push(c); c.parent = this; }, querySelector() { return e; }, remove() {}, set innerHTML(v) {}, get innerHTML() { return ''; } }; return e; };
  const host = mk(); host.querySelector = (q) => (q === '#oia-world-picker' ? null : mk());
  const list = mk();
  const made = [];
  const sandbox = {
    window: {}, document: { getElementById: (id) => (id === 'oia-world-pane' ? host : null), createElement: () => { const e = mk(); made.push(e); e.querySelector = () => list; return e; }, querySelectorAll: () => [], body: {} },
    MutationObserver: function () { this.observe = () => {}; }, requestAnimationFrame: (f) => f(), addEventListener() {},
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  require('vm').createContext(sandbox);
  sandbox.window.MinestWorldSeries = require('../../ui/world-series.js');
  sandbox.window.openWorldOverlay3D = (u, n) => opened.push(u);
  SERIES.filter((w) => w.global).forEach((w) => { sandbox[w.global] = { open() { opened.push(w.id); } }; });
  const names = [];
  list.appendChild = (b) => names.push(b);
  vm.runInContext(src.replace('prepare();\n})();', 'window.__choose = chooseWorld;\n})();'), sandbox);
  sandbox.__choose();
  assert.strictEqual(names.length, 14);
  assert.deepStrictEqual(names.map((b) => b.textContent), SERIES.map((w) => w.name));
});
