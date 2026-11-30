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

function boot(source, seeded = true) {
  const effects = [], layoutEffects = [], state = [];
  let stored, reads = 0, storedKey;
  const context = vm.createContext({
    setTimeout: (fn, ms) => setTimeout(fn, ms).unref(),
    clearTimeout,
    isRemoteUpdateRef: { current: false },
    DEFAULT_PRESET_LABELS: [],
    localStorage: { getItem: key => source === 'localStorage' && key === storedKey ? stored : null },
    indexedDB: {
      open(name) {
        assert.equal(name, 'focusboard_idb_v1');
        const request = { result: {
          transaction(name, mode) {
            assert.equal(name, 'kv');
            const tx = { objectStore: () => ({ put(value, key) {
              assert.equal(mode, 'readwrite');
              assert.equal(key, 'boards');
              stored = value;
            }, get(key) {
              assert.equal(key, 'boards');
              reads++;
              const read = { result: source === 'IndexedDB' ? stored : undefined };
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
  stored = JSON.stringify(seeded ? [outline] : [{ id: 'custom', title: 'Custom', columns: [] }]);
  storedKey = context.STORAGE_BOARDS_KEY;
  vm.runInContext(section('  var boardsState = (0, _.useState)', '  var viewModeState ='), context);
  if (!seeded) {
    vm.runInContext(section('  var idbSaveTokenRef =', '  (0, _.useEffect)(function() {\n    var warn'), context);
    layoutEffects.forEach(fn => fn());
  }
  const layout = () => { context.boards = state[0]; layoutEffects.forEach(fn => fn()); };
  return {
    start: async () => { effects.forEach(fn => fn()); await context.minestBoardsBoot; layout(); },
    boards: () => state[0],
    stored: () => typeof stored === 'string' ? JSON.parse(stored) : stored,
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
