const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { test } = require('node:test');

const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const host = read('tools/privacy-data-access/settings.js');

test('supported Settings bundles contain the generated privacy entry, not Duo', () => {
  execFileSync('python3', ['tools/privacy-data-access/patch.py', '--check'], { cwd: root });
  assert.doesNotMatch(read('iPhoneDuo.html'), /minest-privacy-settings/);
});

test('privacy offers the existing knowledge permission controls, without reading user content', () => {
  const html = read('privacy-data-access/index.html');
  for (const id of ['profile', 'journal', 'knowledge', 'agent', 'account']) {
    assert.match(html, new RegExp(`aria-labelledby="${id}"`));
  }
  const links = [...html.matchAll(/href="([^"]+\?tab=perms)"/g)];
  assert.equal(links.length, 2);
  for (const [, href] of links) {
    const target = new URL(href, 'https://example.test/privacy-data-access/');
    assert.match(read(target.pathname.slice(1)), /data-tab="perms"/);
  }
  assert.doesNotMatch(html + read('privacy-data-access/privacy.js'), /indexedDB[.(]|localStorage[.(]|firebase[.(]|fetch\(/);
});

test('host actions use the existing controls and reject unrelated messages', () => {
  function launch() {
    const calls = [];
    const origin = 'https://example.test';
    const current = {};
    const frameWindow = {};
    const frame = { style: {}, contentWindow: frameWindow, focus() {} };
    const trigger = { isConnected: true, focus: () => calls.push('trigger') };
    const body = { appendChild() {} };
    let listener, onClose;
    const dialog = {
      style: {}, setAttribute() {}, appendChild(value) { assert.equal(value, frame); },
      addEventListener(type, value) { assert.equal(type, 'close'); onClose = value; },
      showModal() {}, close() { onClose(); }, remove() { calls.push('remove'); },
    };
    const name = { focus: () => calls.push('profile') };
    const cloud = { click: () => calls.push('sync') };
    const window = {
      MinestUniverse: { openInspiration: tab => calls.push('journal:' + tab) },
      MinestInspire: { library: () => assert.fail('Journal must open through My World') },
      addEventListener(type, receive) { assert.equal(type, 'message'); listener = receive; },
      removeEventListener(type, receive) { assert.equal(receive, listener); listener = null; },
    };
    vm.runInNewContext(host + '\nopenPrivacy(trigger);', {
      window, trigger, location: { origin, protocol: 'https:' },
      document: {
        body, activeElement: current, createElement: tag => tag === 'dialog' ? dialog : frame,
        querySelector: selector => selector === '[data-mn="cloud"]' ? cloud : null,
      },
      el: { querySelector: selector => selector === '[data-sname]' ? name : null },
      close: () => calls.push('close-settings'),
    });
    assert.equal(frame.src, 'privacy-data-access/?embedded=1');
    const send = (action, overrides) => listener?.({
      origin, source: frameWindow, data: { type: 'minest-privacy-action', action }, ...overrides,
    });
    return { calls, send };
  }
  const ignored = launch();
  ignored.send('sync', { origin: 'https://other.test' });
  ignored.send('journal', { source: {} });
  ignored.send('profile', { data: { type: 'other', action: 'profile' } });
  ignored.send('other');
  assert.deepEqual(ignored.calls, []);
  for (const [action, result] of [
    ['profile', ['profile']], ['journal', ['close-settings', 'journal:answered']], ['sync', ['close-settings', 'sync']], ['close', []],
  ]) {
    const page = launch();
    page.send(action);
    page.send('sync');
    assert.deepEqual(page.calls, ['remove', ...result]);
  }
});

test('My World shows only the local Inbox copy after My answers closes even with the voxel stage mounted', async () => {
  const source = read('tools/myworld3/universe.js');
  const between = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));
  const inbox = { id: 'inbox', title: 'My Inbox', stack: [] };
  const overlays = [
    new Set(['.st']),
    new Set(['.ins']),
  ];
  const timers = new Map();
  let nextTimer = 0;
  const receipts = [];
  const tabs = [];
  let trackSave;
  const MinestInspire = { library(tab, track) { tabs.push(tab); trackSave = track; } };
  const context = vm.createContext({
    window: { MinestInspire }, MinestInspire,
    document: { querySelector: selector => overlays.find(el => selector.split(',').some(part => el.has(part))) },
    ui: { open: true, body: { scrollTop: 27 } },
    setTimeout(fn) { timers.set(++nextTimer, fn); return nextTimer; },
    clearTimeout(id) { timers.delete(id); },
    closeSheet() {},
    render() { context.ui.body.scrollTop = 0; },
    worlds: () => [{ bid: 'world', b: { columns: [{ cards: [inbox] }] } }],
    saved: (text, actions) => receipts.push([text, ...actions.map(action => action[0])]),
  });
  vm.runInContext(
    between('  function snapshot()', '  function undoArrivals(') +
    between('  function onTop(', '  function openItem(') +
    between('  function openInspiration(', '  function secAction(') +
    "openInspiration('answered');", context,
  );
  assert.deepEqual(tabs, ['answered']);
  inbox.stack.push({ id: 'copy', title: 'Journal answer' });
  inbox.stack.push({ id: 'synced', title: 'Synced answer' });
  trackSave(Promise.resolve({ log: { id: 'save', stacks: [{ bid: 'world', id: 'copy' }] } }));
  overlays.pop();
  for (const [id, fn] of [...timers]) { timers.delete(id); fn(); }
  for (const [id, fn] of [...timers]) { timers.delete(id); fn(); }
  await new Promise(setImmediate);
  assert.deepEqual(receipts, [['Saved “Journal answer” → My Inbox', 'Open', 'Change', 'Undo']]);
  assert.equal(context.ui.body.scrollTop, 27);
});

test('file-based app opens the privacy page via the existing native bridge', () => {
  let call;
  vm.runInNewContext(host + '\nopenPrivacy(null);', {
    location: { protocol: 'file:' },
    window: { webkit: { messageHandlers: { minestBridge: { postMessage: event => { call = event; } } } } },
  });
  assert.equal(call.action, 'openPage');
  assert.equal(call.url, 'https://minest-app.vercel.app/privacy-data-access/?native=1');
});

test('native view shows app routes rather than opening controls without the native sign-in bridge', () => {
  const permissions = [{}], routes = [{ hidden: true }];
  const back = { parentElement: { removeChild: link => { assert.equal(link, back); } } };
  const window = {};
  vm.runInNewContext(read('privacy-data-access/privacy.js'), {
    parent: window, window, location: { search: '?native=1' }, URLSearchParams,
    document: {
      getElementById: () => back,
      querySelectorAll: selector => ({
        '[data-native-route]': routes,
        'a[href*="tab=perms"]': permissions,
      })[selector],
    },
  });
  assert.equal(permissions[0].hidden, true);
  assert.equal(routes[0].hidden, false);
});

test('standalone page shows directions; only an app dialog reveals host control buttons', () => {
  const html = read('privacy-data-access/index.html');
  for (const action of ['profile', 'journal', 'sync']) {
    assert.match(html, new RegExp(`<button [^>]*data-host-action="${action}" hidden>`));
  }
  assert.equal([...html.matchAll(/data-fallback>/g)].length, 3);
  assert.match(html, /Inspiration Library → My answers/);

  function setup(embedded) {
    const button = { hidden: true }, note = { hidden: false }, back = { dataset: {} };
    const window = {}, origin = 'https://example.test';
    vm.runInNewContext(read('privacy-data-access/privacy.js'), {
      window, parent: embedded ? { location: { origin } } : window,
      location: { origin, search: '?embedded=1' }, URLSearchParams,
      document: {
        getElementById: () => back,
        querySelectorAll: selector => ({
          '[data-host-action]': [button], '[data-fallback]': [note], 'a[href*="tab=perms"]': [],
        })[selector],
        addEventListener() {},
      },
    });
    return [button.hidden, note.hidden];
  }
  assert.deepEqual(setup(false), [true, false]);
  assert.deepEqual(setup(true), [false, true]);
});
