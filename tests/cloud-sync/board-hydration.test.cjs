const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..');
const bundle = process.env.MINEST_HYDRATION_BUNDLE || path.join(root, 'iphone.html');
const html = fs.readFileSync(bundle, 'utf8');
const title = 'QA50 Board baseline';

function section(start, end) {
  const from = html.indexOf(start);
  const to = html.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, start);
  return html.slice(from, to);
}

function boot(source, seeded = true, fixture = {}) {
  const effects = [], layoutEffects = [], state = [];
  let reads = 0;
  const storedKey = section('var STORAGE_BOARDS_KEY =', '// 32.0: cloud boards').match(/var STORAGE_BOARDS_KEY = "([^"]+)"/)[1];
  const context = vm.createContext({
    setTimeout: (fn, ms) => setTimeout(fn, ms).unref(),
    clearTimeout,
    isRemoteUpdateRef: { current: false },
    DEFAULT_PRESET_LABELS: [],
    detectUrlInText: () => null,
    localStorage: { getItem: key => source === 'localStorage' && key === storedKey ? fixture.legacy : null },
    indexedDB: {
      open(name) {
        assert.equal(name, 'focusboard_idb_v1');
        const request = { result: {
          transaction(name, mode) {
            assert.equal(name, 'kv');
            const tx = { objectStore: () => ({ put(value, key) {
              assert.equal(mode, 'readwrite');
              assert.equal(key, 'boards');
              fixture.disk = value;
            }, get(key) {
              assert.equal(key, 'boards');
              reads++;
              const read = { result: fixture.disk };
              queueMicrotask(() => { read.onsuccess(); tx.oncomplete?.(); });
              return read;
            } }) };
            return tx;
          }
        } };
        queueMicrotask(() => request.onsuccess());
        return request;
      }
    },
    _: {
      useState(fn) {
        const i = state.push(fn()) - 1;
        return [state[i], update => { state[i] = update(state[i]); }];
      },
      useEffect(fn) { effects.push(fn); },
      useRef(current) { return { current }; },
      useLayoutEffect(fn) { layoutEffects.push(fn); }
    }
  });
  context.window = context;
  if (html.includes('function record(storage,db,key,')) {
    context.MinestDurable = require('../../tools/storage/durable.js');
    context.MinestBoardMerge = require('../../tools/cloud-transport/board-merge.js');
  }
  vm.runInContext(section('var STORAGE_BOARDS_KEY =', '// 32.0: cloud boards'), context);
  vm.runInContext(section('var PREFS_KEY_PREFIX =', 'var Be = function()'), context);
  const outline = structuredClone(context.MINEST_EC6_OUTLINE);
  assert.equal(outline.columns[0].title, '开始与学习路线');
  outline.columns[0].title = title;
  const storage = source === 'IndexedDB' ? 'disk' : 'legacy';
  fixture[storage] ??= JSON.stringify(seeded ? [outline] : [{ id: 'custom', title: 'Custom', columns: [] }]);
  vm.runInContext(section('  var boardsState = (0, _.useState)', '  var viewModeState ='), context);
  if (!seeded) {
    vm.runInContext(section('  var idbSaveTokenRef =', '  (0, _.useEffect)(function() {\n    var warn'), context);
    layoutEffects.forEach(fn => fn());
  }
  const layout = () => { context.boards = state[0]; layoutEffects.forEach(fn => fn()); };
  return {
    start: async () => { effects.forEach(fn => fn()); await context.minestBoardsBoot; layout(); },
    boards: () => state[0],
    stored: () => {
      const data = fixture.disk ?? fixture.legacy;
      return typeof data === 'string' ? JSON.parse(data) : data;
    },
    edit(update) { state[0] = update(state[0]); layout(); return context.localBoardSaveRef.current; },
    reads: () => reads
  };
}

test('editing a default board added during hydration creates its missing IndexedDB record entry', async () => {
  const page = boot('IndexedDB', false);
  await page.start();
  const id = 'board-ec6-outline';
  assert.ok(page.boards().some(b => b.id === id), 'the missing stock board is displayed');
  assert.ok(!page.stored().some(b => b.id === id), 'the stock board does not yet exist in the boards record');
  await page.edit(boards => boards.map(b => b.id === 'custom' ? {...b, title: 'Edited custom'} : b));
  assert.ok(!page.stored().some(b => b.id === id), 'an unrelated edit does not persist the stock board or mark it as persisted');
  await page.edit(boards => boards.map(b => b.id === id ? {
    ...b, columns: b.columns.map((col, i) => i === 0 ? { ...col, title } : col)
  } : b));
  assert.equal(page.stored().find(b => b.id === id)?.columns[0].title, title);
});

test('two tabs editing a default board absent from IndexedDB merge against the same seed', async () => {
  const fixture = {};
  const first = boot('IndexedDB', false, fixture);
  const second = boot('IndexedDB', false, fixture);
  await Promise.all([first.start(), second.start()]);
  const id = 'board-ec6-outline';
  const edit = (tab, index, title) => tab.edit(boards => boards.map(b => b.id === id ? {
    ...b, columns: b.columns.map((col, i) => i === index ? { ...col, title } : col)
  } : b));
  const earlierTitle = 'First tab changed list one', laterTitle = 'Second tab changed list two';
  await edit(first, 0, earlierTitle);
  await edit(second, 1, laterTitle);
  const reload = boot('IndexedDB', false, fixture);
  await reload.start();
  assert.deepEqual(Array.from(reload.boards().find(b => b.id === id).columns.slice(0, 2), c => c.title), [earlierTitle, laterTitle]);
});

test('first save of a legacy-only board preserves deleted lists and cards through reload', async () => {
  const id = 'custom';
  const fixture = { legacy: JSON.stringify([{ id, title: 'Legacy', columns: [
    { id: 'remove-list', title: 'Remove list', cards: [] },
    { id: 'keep-list', title: 'Keep list', cards: [{ id: 'remove-card', title: 'Remove card' }] }
  ] }]) };
  const page = boot('localStorage', false, fixture);
  await page.start();
  assert.equal(fixture.disk, undefined);
  const legacyBoard = page.boards().find(b => b.id === id);
  assert.equal(legacyBoard.columns[1].cards[0].createdAt, 1600000000000, 'the real loader normalized the legacy card');
  await page.edit(boards => boards.map(b => b.id === id ? {
    ...b, columns: [{ ...b.columns[1], cards: [] }]
  } : b));
  const reload = boot('IndexedDB', false, fixture);
  await reload.start();
  const restored = reload.boards().find(b => b.id === id);
  assert.deepEqual(Array.from(restored.columns, c => c.id), ['keep-list']);
  assert.equal(restored.columns[0].cards.length, 0);
});

for (const source of ['IndexedDB', 'localStorage']) {
  test(`EC6 Outline keeps a stored list rename when loading from ${source}`, async () => {
    const page = boot(source);
    const firstList = boards => boards.find(b => b.id === 'board-ec6-outline').columns[0];
    if (source === 'localStorage') assert.equal(firstList(page.boards()).title, title, 'initial paint');
    await page.start();
    assert.equal(page.reads(), 1, 'the mount effect read the boards record');
    assert.equal(firstList(page.stored()).title, title, 'the stored copy contains the edit');
    assert.equal(firstList(page.boards()).title, title, 'hydrated list title');
    assert.ok(page.boards().some(b => b.id === 'board-ec6-glossary'), 'missing built-in boards are still seeded');
  });
}
