'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const launch = read('spatial-home/js/launch.js');
const base = ['iphone.html', 'ipad.html', 'index.html'];
const pages = [...base, ...[...base, 'iphone18.0.html'].map(file => 'ios/Minest/Minest/' + file)];

for (const page of pages) {
  const html = read(page);
  assert.ok(html.includes('<script id="mn-daily-launch">\n' + launch + '</script>'), page);
  assert.ok(html.includes('<script type="text/plain" id="mn-spatial-home">'), page);
  assert.doesNotMatch(html, /mn-three-preload|document\.write[^\n]+(?:three\.min|GLTFLoader)\.js|schedulePrefetch[^\n]+prefetchPetRaising/, page);
  assert.match(html, /if \(window\.Minest3D \|\| !bootsFirst\(\)\) return;/, page);
}

function run({query = '', boot, student = false, framed = false} = {}) {
  const requests = [], actions = [], entries = new Map(), events = new Map();
  function el(tag) {
    const node = {
      tag, style: {}, listeners: {},
      setAttribute() {},
      appendChild(child) { if (child.id) entries.set(child.id, child); },
      addEventListener(type, fn) { this.listeners[type] = fn; },
      querySelector(selector) { return this[selector] ||= el(selector); },
      remove() { entries.delete(this.id); },
      showModal() {},
      click() { this.listeners.click(); }
    };
    return node;
  }
  const doc = {
    addEventListener(type, fn) { events.set(type, fn); },
    createElement: el,
    getElementById(id) { return entries.get(id); },
    head: { appendChild(node) {
      if (node.tag !== 'script') return;
      requests.push(node.src);
      if (node.src.endsWith('three.min.js')) win.THREE = {};
      else if (node.src.endsWith('GLTFLoader.js')) win.THREE.GLTFLoader = function () {};
      node.onload();
    } },
    body: { appendChild(node) {
      if (node.tag === 'script') {
        assert.equal(node.textContent, 'room bundle');
        win.MinestSpatialHome = {
          enter() { actions.push('open'); },
          home() { actions.push('home'); }
        };
      } else entries.set(node.id, node);
    } }
  };
  const win = {
    document: doc, location: {protocol: 'https:', search: query},
    localStorage: { getItem: () => JSON.stringify({boot}) },
    isStudentMode: () => student, dispatchEvent() {}
  };
  win.top = framed ? {} : win;
  entries.set('mn-spatial-home', { textContent: 'room bundle' });
  vm.runInNewContext(launch, {window: win, URLSearchParams, Event});
  const boots = win.MinestSpatialHome.bootsFirst();
  events.get('DOMContentLoaded')();
  return {win, boots, requests, actions, entries};
}

(async () => {
  const daily = run();
  assert.equal(daily.boots, false);
  assert.deepEqual(daily.requests, []);
  assert.deepEqual(daily.actions, []);
  assert.equal(daily.win.MinestSpatialHome.isOpen(), false);

  const launcher = daily.entries.get('mn-home-preview-trigger');
  launcher.click();
  let dialog = daily.entries.get('mn-home-preview');
  assert.match(dialog.img.src, /plate-poster\.jpg/);
  dialog.returnValue = 'skip';
  dialog.listeners.close();
  assert.deepEqual(daily.requests, [], 'Preview and dismiss do not start WebGL');
  assert.ok(!daily.entries.has('mn-home-preview'));

  launcher.click();
  dialog = daily.entries.get('mn-home-preview');
  const opening = daily.win.MinestSpatialHome.open;
  dialog.returnValue = 'open';
  dialog.listeners.close();
  await opening();
  assert.deepEqual(daily.requests, ['vendor/three.min.js', 'vendor/GLTFLoader.js'], 'Concurrent entries share the pending asset loads');
  assert.deepEqual(daily.actions, ['open', 'open']);

  for (const opts of [{boot: false}, {boot: true, query: '?home=0'}, {boot: true, framed: true}, {query: '?home=1', student: true}]) {
    const result = run(opts);
    assert.equal(result.boots, false);
    assert.deepEqual(result.requests, []);
  }
  assert.equal(run({boot: true}).boots, true);
  assert.equal(run({query: '?home=1'}).boots, true);
  console.log('daily launch: no cold-start 3D scripts; preview is dismissible; room loads only on entry or opt-in');
})().catch(error => { console.error(error); process.exitCode = 1; });
