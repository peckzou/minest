const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const universe = read('tools/myworld3/universe.js');
const discovery = read('tools/discovery/discovery.js');
const captureSource = read('tools/knowledge/capture.js');
const section = (source, start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));

test('Inspiration receipt updates are bundled in active My World pages', () => {
  execFileSync('python3', ['tools/myworld3/patch_inspiration_receipt.py', '--check'], { cwd: root });
});

for (const inboxCopy of [true, false]) {
  test(inboxCopy ? 'Inspiration Undo leaves a synced Inbox item alone' : 'A journal-only save does not produce a receipt for a sync arrival', async () => {
    const stack = [{ id: 'existing', title: 'Existing item' }];
    const fakeLogs = [];
    const undone = [];
    const receipts = [];
    const timers = new Map();
    let nextTimer = 0;
    let finishSave;
    const localLog = { id: 'local-log', stacks: [{ bid: 'world', id: 'local' }] };
    const capture = {
      logs: () => fakeLogs,
      async undo(id) {
        undone.push(id);
        const log = fakeLogs.find(entry => entry.id === id);
        for (const added of log.stacks) stack.splice(stack.findIndex(item => item.id === added.id), 1);
      },
    };
    const ctx = vm.createContext({
      L: { open: false, el: { remove() {} }, body: { querySelector: selector => selector === '[data-dtext]' ? { value: 'Local answer' } : { checked: inboxCopy } } },
      ui: { open: true, body: { scrollTop: 40 } },
      worlds: () => [{ bid: 'world', b: { columns: [{ id: 'col', cards: [{ id: 'inbox', title: 'My Inbox', stack }] }] } }],
      window: { MinestCapture: capture }, MinestCapture: capture,
      document: { querySelector: selector => selector.split(',').some(layer => layer === '.st' || (ctx.L.open && layer === '.ins')) },
      setTimeout(fn) { timers.set(++nextTimer, fn); return nextTimer; },
      clearTimeout(id) { timers.delete(id); },
      draw() {}, toast() {}, answerMessage() {}, render() {}, closeSheet() {}, rerender() {},
      shell() { ctx.L.open = true; },
      answer(_prompt, _text, options) {
        assert.equal(options.inbox, inboxCopy);
        return new Promise(resolve => { finishSave = resolve; });
      },
      saved: (label, actions) => receipts.push({ label, actions: new Map(actions) }),
    });
    vm.runInContext(
      section(universe, '  function snapshot(', '  // Change:') +
      section(universe, '  function onTop(', '  function openItem(') +
      section(universe, '  function openInspiration(', '  function secAction(') +
      section(discovery, '  function closeLib(', '  function head(title, back)') +
      section(discovery, '  function onLib(', '  // ---------------------------------------------------------------- Smart Suggestions') +
      'window.MinestInspire = { library }; this.MinestInspire = window.MinestInspire; openInspiration();',
      ctx,
    );
    ctx.onLib({ target: { closest: selector => selector === '[data-dsave]' ? {} : null } });
    if (inboxCopy) {
      stack.push({ id: 'local', title: 'Local answer' });
      fakeLogs.unshift(localLog);
    }
    stack.push({ id: 'remote', title: 'Synced answer' });
    fakeLogs.unshift({ id: 'remote-log', src: 'inspiration', stacks: [{ bid: 'world', id: 'remote' }] });
    ctx.closeLib();
    for (let i = 0; i < 2; i++) {
      for (const [id, fn] of [...timers]) { timers.delete(id); fn(); }
    }
    finishSave(inboxCopy ? { log: localLog } : {});
    await new Promise(setImmediate);
    if (inboxCopy) {
      assert.deepEqual(receipts.map(receipt => receipt.label), ['Saved “Local answer” → My Inbox']);
      assert.deepEqual([...receipts[0].actions.keys()], ['Open', 'Change', 'Undo']);
      receipts[0].actions.get('Undo')();
      await new Promise(setImmediate);
      assert.deepEqual(undone, ['local-log']);
    } else {
      assert.deepEqual(receipts, []);
    }
    assert.deepEqual(stack.map(item => item.id), ['existing', 'remote']);
  });
}

test('Inspiration receipt Undo preserves the Capture link and record for a Grow move to another world', async () => {
  const copies = ['stays', 'moves', 'moves-too'].map(id => ({ id, title: id }));
  const boards = [
    { id: 'origin', columns: [{ id: 'col', cards: [{ id: 'inbox', title: 'My Inbox', stack: [] }] }] },
    { id: 'target', columns: [{ id: 'col', cards: [{ id: 'target-list', stack: [] }] }] },
  ];
  const knowledge = new Map();
  const undoToast = [];
  const timers = [];
  let trackSave;
  let libraryOpen = false;
  const api = {
    boards: () => boards,
    updateBoard(bid, edit) { const i = boards.findIndex(b => b.id === bid); boards[i] = edit(boards[i]); },
  };
  const inbox = () => boards[0].columns[0].cards[0].stack;
  const destination = () => boards[1].columns[0].cards[0].stack;
  const ctx = vm.createContext({
    window: {},
    MinestInspire: { library(_tab, track) { trackSave = track; libraryOpen = true; } },
    worlds: () => boards.map(b => ({ bid: b.id, b })),
    boards: api.boards, boardById: bid => boards.find(b => b.id === bid), A: () => api,
    KN: () => ({
      get: key => knowledge.get(key),
      keys: prefix => [...knowledge.keys()].filter(key => key.startsWith(prefix)),
      setMany(entries) { for (const [key, value] of Object.entries(entries)) knowledge.set(key, value); },
    }),
    written: () => Promise.resolve(),
    ui: { open: true, body: { scrollTop: 0 } },
    document: { querySelector: () => libraryOpen },
    setTimeout(fn) { timers.push(fn); }, clearTimeout() {},
    closeSheet() {}, render() {}, toast() {},
    saved: (label, actions) => undoToast.push({ label, undo: new Map(actions).get('Undo') }),
  });
  vm.runInContext(
    section(universe, '  function snapshot(', '  // Change:') +
    section(universe, '  function onTop(', '  function openItem(') +
    section(universe, '  function openInspiration(', '  function secAction(') +
    section(captureSource, '  function unlink(', '  // the graph:') +
    section(discovery, '  function applyGrow(', '  window.MinestDiscovery =') +
    'this.MinestCapture = { undo: undoLog }; window.MinestInspire = MinestInspire; openInspiration();',
    ctx,
  );
  for (const copy of copies) {
    const key = 'ki:cap:' + copy.id;
    inbox().push(copy);
    knowledge.set('pk:' + copy.id, key);
    knowledge.set(key, { title: copy.title });
  }
  for (const [id, savedCopies] of [['partial', copies.slice(0, 2)], ['all-moved', copies.slice(2)]]) {
    const log = { id, stacks: savedCopies.map(copy => ({ bid: 'origin', card: 'inbox', id: copy.id })) };
    knowledge.set('wl:' + id, log);
    trackSave(Promise.resolve({ log }));
  }
  await ctx.applyGrow({ kind: 'move', data: {
    to: { bid: 'target', id: 'target-list' },
    items: copies.slice(1).map(s => ({ s, from: { bid: 'origin' } })),
  } });
  assert.deepEqual(Array.from(inbox(), item => item.id), ['stays']);
  assert.deepEqual(Array.from(destination(), item => item.id), ['moves', 'moves-too']);
  libraryOpen = false;
  timers.shift()();
  timers.shift()();
  await new Promise(setImmediate);
  assert.deepEqual(undoToast.map(receipt => receipt.label), ['Saved “stays” → My Inbox']);
  undoToast[0].undo();
  await new Promise(setImmediate);
  assert.equal(inbox().length, 0);
  assert.deepEqual(Array.from(destination(), item => item.id), ['moves', 'moves-too']);
  assert.equal(knowledge.get('pk:stays'), null);
  assert.equal(knowledge.get('ki:cap:stays'), null);
  assert.equal(knowledge.get('wl:all-moved').undone, undefined);
  for (const { id } of copies.slice(1)) {
    assert.equal(knowledge.get('pk:' + id), 'ki:cap:' + id);
    assert.deepEqual(knowledge.get('ki:cap:' + id), { title: id });
  }
});
