'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const launch = read('spatial-home/js/launch.js');
const three = read('vendor/three.min.js');
const bundle = (html, id) => html.match(new RegExp('<script[^>]* id="' + id + '">([\\s\\S]*?)</script>'))[1];
const petBridge = html => html.match(/<script>\n(\/\* 41\.377 Mini Pet bridge:[\s\S]*?)<\/script>/)[1];
const base = ['iphone.html', 'ipad.html', 'index.html'];
const pages = [...base, ...[...base, 'iphone18.0.html'].map(file => 'ios/Minest/Minest/' + file)];
const iphone = read('iphone.html');
const modelSource = bundle(read('ios/Minest/Minest/iphone.html'), 'mn-backpack-models');
const backpackSource = read('spatial-home/js/backpack.js');
const petSource = petBridge(iphone);

for (const page of ['spatial-home/clun/index.html', 'spatial-home/clun-2/index.html']) {
  const html = read(page);
  assert.match(html, /<script src="\.\.\/\.\.\/vendor\/three\.min\.js"><\/script>\s*<script src="js\/params\.js/,
    'Clun initializes Three.js in the iframe before its scene scripts');
}

for (const page of pages) {
  const html = read(page);
  const web = base.includes(page);
  const launchInline = bundle(html, 'mn-daily-launch');
  if (web) {
    assert.ok(launchInline.includes("root.MinestWebPayload.load('mn-spatial-home'"), page);
    assert.ok(launchInline.includes("root.MinestWebPayload.script('mn-backpack-models'"), page);
    assert.ok(html.includes('id="mn-spatial-home" data-src="/spatial-home/web/room.js"></script>'), page);
    assert.ok(html.includes('id="mn-backpack-models" data-src="/spatial-home/web/backpack-models.js"></script>'), page);
  } else {
    assert.equal(launchInline, '\n' + launch, page);
  }
  assert.doesNotMatch(html, /mn-three-preload|document\.write[^\n]+(?:three\.min|GLTFLoader)\.js|schedulePrefetch[^\n]+prefetchPetRaising/, page);
  const roomSource = web ? read('spatial-home/web/room.js') : bundle(html, 'mn-spatial-home');
  assert.match(roomSource, /if \(window\.Minest3D \|\| !bootsFirst\(\)\) return;/, page);
  assert.ok(roomSource.includes("'https://minest-app.vercel.app/spatial-home/clun-2/' + q : 'spatial-home/clun-2/index.html' + q"), page);
  assert.ok(roomSource.includes("'https://minest-app.vercel.app/holo-lab-2/index.html'"), page);
  assert.ok(roomSource.includes("'../holo-lab-2/index.html' : 'holo-lab-2/index.html'"), page);
  assert.ok(roomSource.includes("url: '../hologram-2/index.html', web: 'hologram-2/index.html', flat: 'https://minest-app.vercel.app/hologram-2/index.html', entry: 'hologram-2/index.html'"), page);
  if (page !== 'ios/Minest/Minest/index.html')
    assert.ok(html.includes("new URL('type3d-2/index.html', location.href).href : SITE + 'type3d-2/index.html'"), page);
  assert.equal(web ? read('spatial-home/web/backpack-models.js') : bundle(html, 'mn-backpack-models'), modelSource, page);
  const support = bundle(html, 'mn-spatial-home-support');
  assert.match(support, /function openInWorld\(\) \{\s+if \(root\.Minest3D\) return root\.Minest3D\.backpack\(\)\.then\(showWorldBackpack\)/, page);
  const drop = backpackSource.match(/    dropFromHome: function [\s\S]*?\n    }/)[0];
  assert.ok(support.includes(drop), page);
  if (html.includes('function packOpen()')) assert.match(html, /function packOpen\(\) \{[^]*?return Minest3D\.backpack\(\)\.then\(function \(T\)/, page);
  assert.equal(petBridge(html), petSource, page);
  assert.match(html, /new ResizeObserver\(function \(\) \{ resize\(\); \}\)\.observe\(root\);\s+function resize\(\) \{\s+if \(!renderer \|\| !camera \|\| !root\.clientWidth\) return;/, page + ': the Mini Pet is measured when it comes on screen');
}

function run({query = '', boot, student = false, framed = false, storage = {}, web = false} = {}) {
  const requests = [], actions = [], entries = new Map(), events = new Map();
  let modelRuns = 0;
  function el(tag) {
    const node = {
      tag, style: {}, listeners: {},
      setAttribute() {},
      appendChild(child) { if (child.id) entries.set(child.id, child); },
      addEventListener(type, fn) { this.listeners[type] = fn; },
      querySelector(selector) { return this[selector] ||= el(selector); },
      getContext() { return { createImageData: () => ({data: new Uint8Array(1024)}), putImageData() {} }; },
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
      if (node.src.endsWith('three.min.js')) {
        vm.runInContext(three, context);
        win.THREE = context.THREE;
      }
      else if (node.src.endsWith('GLTFLoader.js')) win.THREE.GLTFLoader = function () {};
      node.onload();
    } },
    body: { appendChild(node) {
      if (node.tag === 'script') {
        if (node.textContent === modelSource) {
          modelRuns++;
          vm.runInContext(modelSource, context);
          return;
        }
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
    localStorage: {
      get length() { return Object.keys(storage).length; },
      key: i => Object.keys(storage)[i] ?? null,
      getItem: key => key === 'minest.spatialHome.v1' ? JSON.stringify({boot}) : storage[key] ?? null,
      setItem: (key, value) => { storage[key] = value; }
    },
    isStudentMode: () => student, dispatchEvent() {}, addEventListener() {}, setTimeout
  };
  win.top = framed ? {} : win;
  const context = vm.createContext({ window: win, self: win, document: doc, URLSearchParams, Event, localStorage: win.localStorage, setTimeout: (f, ms) => setTimeout(f, ms).unref(), clearTimeout, setInterval() {} });
  if (web) {
    const payloads = {
      '/spatial-home/web/room.js': 'room bundle',
      '/spatial-home/web/backpack-models.js': modelSource
    };
    entries.set('mn-spatial-home', {getAttribute: () => '/spatial-home/web/room.js'});
    entries.set('mn-backpack-models', {getAttribute: () => '/spatial-home/web/backpack-models.js'});
    win.fetch = async url => {
      requests.push(url);
      return {ok: url in payloads, text: async () => payloads[url]};
    };
    vm.runInContext(bundle(iphone, 'mn-web-payload'), context);
  } else {
    entries.set('mn-spatial-home', {textContent: 'room bundle'});
    entries.set('mn-backpack-models', {textContent: modelSource});
  }
  vm.runInContext(web ? bundle(iphone, 'mn-daily-launch') : launch, context);
  context.Minest3D = win.Minest3D;
  const boots = win.MinestSpatialHome.bootsFirst();
  events.get('DOMContentLoaded')();
  return {win, boots, requests, actions, entries, context, modelRuns: () => modelRuns};
}

(async () => {
  const opening0 = run();
  assert.equal(opening0.boots, true, 'nothing saved: Minest starts on the opening');
  assert.ok(opening0.entries.has('mn-boot-cover'), 'its picture is up while the 3D scripts load');
  await opening0.win.Minest3D.gltf(); await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(opening0.actions, ['home'], 'the opening, not the room');
  assert.equal(run({boot: null}).boots, true, 'the setting left alone is saved as null');

  const webOpening = run({web: true});
  assert.equal(webOpening.boots, true);
  assert.ok(webOpening.entries.has('mn-boot-cover'));
  await webOpening.win.Minest3D.gltf(); await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(webOpening.actions, ['home']);
  assert.deepEqual(webOpening.requests.filter(url => url.startsWith('/spatial-home/web/')), [
    '/spatial-home/web/backpack-models.js', '/spatial-home/web/room.js'
  ]);
  assert.deepEqual(run({web: true, boot: false}).requests, [], 'Web opt-out keeps the room and models off the launch path');

  const daily = run({boot: false});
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

  const world = run({boot: false});
  vm.runInContext(backpackSource, world.context);
  const first = world.win.Minest3D.backpack();
  const oia = iphone.match(/  function open\(opts\) \{\n    if \(!window\.SpatialVoxel[\s\S]*?\n    sound\(true\);\n  }/)[0];
  const oiaStart = vm.runInContext(`(function () {
    var H = {}, pendingAt, started = false;
    var document = {documentElement: {classList: {add: function () {}}}};
    function start() { window.islandStarted = true; }
    function sound() {}
    ${oia}
    return open();
  })()`, world.context);
  assert.equal(first, world.win.Minest3D.backpack(), 'Backpack entries share one initialization');
  const T = await first;
  await oiaStart;
  assert.equal(world.win.islandStarted, true);
  assert.deepEqual(world.requests, ['vendor/three.min.js']);
  assert.deepEqual(world.actions, [], 'Backpack does not initialize the room');
  assert.ok(world.win.SpatialFurnitureCatalog.some(item => item.id === 'vic-desk'));
  const pedestal = world.win.MinestBackpack.model(T, {kind: 'pedestal'});
  assert.equal(pedestal.group.children.length, 1);
  const bp = world.win.MinestBackpack;
  const ref = { sid: 'one-only' }, other = { sid: 'unrelated' };
  bp.store.set('bp:home:victorian', { extras: [{uid: 'old', ref}, {uid: 'other', ref: other}] });
  const synced = new Map([['bp:home:study', { extras: [{uid: 'remote', ref}] }]]);
  world.win.MinestKnowledge = {
    get: key => synced.get(key),
    set: (key, value) => synced.set(key, value),
    keys: prefix => [...synced.keys()].filter(key => key.startsWith(prefix))
  };
  bp.owned.set(ref, {w: 'home', env: 'victorian', uid: 'old'});
  assert.equal(world.win.SpatialRoom, undefined);
  bp.owned.set(ref, {w: 'oia', bid: 'island', id: 'placed'});
  bp.owned.dropFromHome(ref, null, null);
  bp.owned.clear(ref);
  assert.equal(bp.owned.get(ref), null);
  assert.deepEqual(Array.from(bp.store.get('bp:home:victorian').extras, x => x.uid), ['other']);
  assert.equal(bp.store.get('bp:home:study').extras.length, 0);
  const bridge = world.win.SpatialBridge = {};
  const albumCalls = [];
  world.win.MinestV70 = { _albumWire: bridge => albumCalls.push(bridge) };
  await world.win.MinestSpatialHome.open();
  assert.equal(world.modelRuns(), 1, 'Opening the room reuses Backpack model definitions');
  assert.deepEqual(world.actions, ['open']);
  assert.deepEqual(albumCalls, [bridge]);

  assert.deepEqual(world.requests, ['vendor/three.min.js', 'vendor/GLTFLoader.js'],
    'Santorini, Backpack and Spatial Home share a single Three.js load in the parent');

  const storage = {'minest.octoHidden': '0', 'minest.miniPetP0.visible': 'true'};
  const openPet = page => {
    const petLoads = [];
    page.win.Minest3D.showPet = () => {
      petLoads.push('pet');
      return page.win.Minest3D.gltf();
    };
    vm.runInContext(petSource, page.context);
    return petLoads;
  };
  const legacy = run({boot: false, storage});
  const petLoads = openPet(legacy);
  assert.equal(legacy.win.MinestMiniPet.isVisible(), false);
  assert.deepEqual(petLoads, [], 'Legacy pet defaults do not start the model');
  assert.deepEqual(legacy.requests, []);
  legacy.win.MinestMiniPet.toggle();
  await legacy.win.Minest3D.gltf();
  assert.deepEqual(petLoads, ['pet']);
  assert.deepEqual(legacy.requests, ['vendor/three.min.js', 'vendor/GLTFLoader.js']);
  const optedIn = run({boot: false, storage});
  assert.deepEqual(openPet(optedIn), ['pet'], 'An explicit choice survives a reload');
  await optedIn.win.Minest3D.gltf();
  optedIn.win.MinestMiniPet.hide();
  assert.deepEqual(openPet(run({boot: false, storage})), [], 'Hiding the pet clears the startup opt-in');

  for (const opts of [{boot: false}, {boot: true, query: '?home=0'}, {boot: true, framed: true}, {query: '?home=1', student: true}]) {
    const result = run(opts);
    assert.equal(result.boots, false);
    assert.deepEqual(result.requests, []);
  }
  assert.equal(run({boot: true}).boots, true);
  assert.equal(run({query: '?home=1'}).boots, true);
  console.log('daily launch: preview stays lightweight; Backpack builds without opening the room; only explicit pet opt-in starts the pet');
})().catch(error => { console.error(error); process.exitCode = 1; });
