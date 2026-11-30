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

function boot(source) {
  const effects = [], state = [];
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
            assert.equal(mode, 'readonly');
            const tx = { objectStore: () => ({ get(key) {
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
      useEffect(fn) { effects.push(fn); }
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
  stored = JSON.stringify([outline]);
  storedKey = context.STORAGE_BOARDS_KEY;
  vm.runInContext(section('  var boardsState = (0, _.useState)', '  var viewModeState ='), context);
  return {
    start: () => { effects.forEach(fn => fn()); return context.minestBoardsBoot; },
    boards: () => state[0],
    stored: () => JSON.parse(stored),
    reads: () => reads
  };
}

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
