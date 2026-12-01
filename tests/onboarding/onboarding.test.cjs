'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const source = read('tools/onboarding/onboarding.js');
const done = 'minest.onboarding.v1';

async function start({ storage = new Map(), databases = {}, glance = false, search = '' } = {}) {
  const calls = [];
  let dialog, watch, watching, screen = glance ? null : 'inner';
  const create = () => Object.assign(new EventTarget(), {
    setAttribute() {},
    showModal() { this.open = true; },
    close() { this.open = false; },
    remove() {},
    querySelector() { return this.cards ||= {}; }
  });
  const nav = {
    querySelector(selector) {
      const entry = selector.match(/^\[data-core="(today|study|journal)"\]$/)[1];
      return { click() { calls.push([entry, storage.get(done), dialog.open]); } };
    }
  };
  const document = Object.assign(new EventTarget(), {
    documentElement: {},
    body: { appendChild(el) { dialog = el; } },
    head: { appendChild() {} },
    createElement: create,
    getElementById: id => id === 'mn-core-nav' ? nav : null,
    querySelector: sel => sel === '.duo-gl:not([hidden])' && glance ? {} : null
  });
  const window = { MinestDuo: { screen: () => screen } };
  window.top = window;
  const context = vm.createContext({
    document, window, location: { search }, URLSearchParams,
    localStorage: {
      get length() { return storage.size; },
      key: i => Array.from(storage.keys())[i],
      getItem: k => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v)
    },
    indexedDB: {
      open(name) {
        const request = {};
        queueMicrotask(() => {
          if (!(name in databases)) {
            request.transaction = { abort: () => request.onerror() };
            request.onupgradeneeded();
            return;
          }
          request.result = {
            objectStoreNames: { contains: store => store === 'kv' },
            transaction() {
              return { objectStore: () => ({
                openKeyCursor() {
                  const keys = Array.from(databases[name]);
                  const cursor = {};
                  const next = () => {
                    const key = keys.shift();
                    cursor.result = key === undefined ? null : { key, continue: next };
                    queueMicrotask(() => cursor.onsuccess());
                  };
                  next();
                  return cursor;
                }
              }) };
            },
            close() {}
          };
          request.onsuccess();
        });
        return request;
      }
    },
    MutationObserver: class {
      constructor(callback) { watch = () => { if (watching) callback(); }; }
      observe() { watching = true; }
      disconnect() { watching = false; }
    }
  });
  vm.runInContext(read('tools/design-baseline/terms.js'), context);
  vm.runInContext(source, context);
  document.dispatchEvent(new Event('DOMContentLoaded'));
  await new Promise(setImmediate);
  return {
    storage, calls,
    get dialog() { return dialog; },
    showGlance() { screen = 'outer'; watch(); },
    closeGlance() { glance = false; watch(); },
    choose(entry) {
      const event = new Event('click');
      Object.defineProperty(event, 'target', { value: { closest: () => ({ dataset: { ob: entry } }) } });
      dialog.dispatchEvent(event);
    }
  };
}

test('fresh profile sees only the three core cards, even with an empty app database', async () => {
  const app = await start({ databases: { 'minest.durable.v1': [] } });
  assert.equal(app.dialog.open, true);
  assert.match(app.dialog.innerHTML, /data-ob="skip"/);
  assert.deepEqual(Array.from(app.dialog.cards.innerHTML.matchAll(/data-ob="(\w+)"/g), m => m[1]),
    ['today', 'study', 'journal']);
  assert.equal(app.storage.has(done), false);
});

test('waits for startup Glance to close before showing', async () => {
  const app = await start({ glance: true });
  assert.equal(app.dialog, undefined);
  app.showGlance();
  assert.equal(app.dialog, undefined);
  app.closeGlance();
  assert.equal(app.dialog.open, true);
});

test('a clean iOS WebView can show onboarding with the document-start token already set', async () => {
  const app = await start({ storage: new Map([['minest_ai_token', 'test-token']]) });
  assert.equal(app.dialog.open, true);
  assert.equal(app.storage.has(done), false);
});

test('a fresh web profile can reload before answering, even after startup writes defaults', async () => {
  const initial = await start();
  assert.equal(initial.dialog.open, true);
  const startup = new Map([
    ['focusboard_active_id_v7_2', 'board-ec6-outline'], ['focusboard_theme_mode_v7', 'dark'],
    ['focusboard_view_mode_v7', 'board'], ['minest.cardStyle', 'default'],
    ['minest.duo.kind', '{"k":"outer"}'], ['minest.homeStore.outbox.v1', '{}'],
    ['minest.iphone.dockPos', 'right'], ['minest.ipad.dockPos', 'bottom'],
    ['minest.learn.device', 'device'], ['minest.web.sim', '0'],
    ['minest.rewards.day.v1', '{"day":"2026-11-30"}'], ['minest.stand.uid', 'null'],
    ['minest.sync-device.v1', 'device'], ['minest.sync-management.v1.anonymous', '{}'],
    ['minest_immersive_hint', '1'], ['mn_dock_pill_v1', '1'], ['mn_sys_tools_v1', '0']
  ]);
  for (const [key, value] of startup) initial.storage.set(key, value);
  const reloaded = await start({
    storage: initial.storage,
    databases: {
      'focusboard_idb_v1': [],
      'minest.durable.v1': ['minest.sync-device.v1', 'minest.sync-management.v1.anonymous']
    },
    glance: true
  });
  assert.equal(reloaded.storage.has(done), false);
  reloaded.showGlance();
  assert.equal(reloaded.dialog, undefined);
  reloaded.closeGlance();
  assert.equal(reloaded.dialog.open, true);
});

test('Skip and Escape persist dismissal without dispatching a core entry', async () => {
  for (const dismiss of [
    app => app.choose('skip'),
    app => app.dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
  ]) {
    const app = await start();
    dismiss(app);
    assert.equal(app.dialog.open, false);
    assert.equal(app.storage.get(done), '1');
    assert.deepEqual(app.calls, []);
    assert.equal((await start({ storage: app.storage })).dialog, undefined);
  }
});

test('each card completes onboarding before opening the matching core entry', async () => {
  for (const entry of ['today', 'study', 'journal']) {
    const app = await start();
    app.choose(entry);
    assert.deepEqual(app.calls, [[entry, '1', false]]);
    assert.equal((await start({ storage: app.storage })).dialog, undefined);
  }
});

test('returning profiles with sync, routine, knowledge, or board data are marked done silently', async () => {
  for (const profile of [
    { storage: new Map([['minest.knowledge.v1', '{}']]) },
    { storage: new Map([['liquid-routine.v1', '{}']]) },
    { storage: new Map([['focusboard_boards_v7_2', '[]']]) },
    { storage: new Map([['focusboard_theme_mode_v7', 'light']]) },
    { storage: new Map([['minest.rewards.day.v1', '{"day":"2026-11-30","focus":1}']]) },
    { databases: { 'focusboard_idb_v1': ['boards'] } },
    { databases: { 'minest.durable.v1': ['minest.sync-device.v1', 'routine.envelope'] } }
  ]) {
    const app = await start(profile);
    assert.equal(app.dialog, undefined);
    assert.equal(app.storage.get(done), '1');
  }
});

test('explicit Spatial Home opening is not interrupted or marked done', async () => {
  const app = await start({ search: '?home=1' });
  assert.equal(app.dialog, undefined);
  assert.equal(app.storage.has(done), false);
});

test('all six shipped app bundles are up to date; Duo is untouched', () => {
  assert.match(execFileSync('python3', ['tools/onboarding/patch_onboarding.py', '--check'], {
    cwd: root, encoding: 'utf8'
  }), /checked six app bundles/);
  assert.ok(!read('iPhoneDuo.html').includes('id="mn-onboarding-js"'));
});
