// EC–6 布告栏 2.0 (ec6-board-2/): 1.0's board runs unchanged, sharing the real board and isolating the sample.
// node tests/ec6-board-2/board2.test.cjs → "ec6-board-2: ok"
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const R = path.join(__dirname, '..', '..'), rd = p => fs.readFileSync(path.join(R, p), 'utf8');
const html = rd('ec6-board-2/index.html'), v1 = rd('spatial-home/js/board-ec6.js'), v2 = rd('ec6-board-2/v2.js');
const K1 = 'minest.ec6board.v1', KD = 'minest.ec6board2.demo', KG = 'minest.gptstudy.v1';

// ---------------------------------------------------------------- 1 · the page: 1.0's script as it is, then 2.0's
const scripts = [...html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)].map(m => ({ src: m[1], code: m[2] }));
const srcs = scripts.filter(s => s.src).map(s => s.src);
assert.deepStrictEqual(srcs, ['../v2-bridge/bridge.js'], 'the bridge is the only script loaded eagerly');
const keys = scripts.find(s => !s.src && s.code.includes(KD));
assert(keys && scripts.indexOf(keys) > scripts.findIndex(s => s.src === srcs[0]), 'the bootstrap can use the bridge before loading 1.0');

// ---------------------------------------------------------------- 2 · the real board is shared, the sample is isolated
function page(search, stored, bridge) {
  const m = Object.assign({}, stored);
  const loaded = [];
  function Storage() {}
  Storage.prototype.getItem = function (k) { return k in m ? m[k] : null; };
  Storage.prototype.setItem = function (k, v) { m[k] = String(v); };
  Storage.prototype.removeItem = function (k) { delete m[k]; };
  const document = { hidden: false, createElement: () => ({}), body: { appendChild(el) {
    loaded.push(el.src);
    if (el.src === '../spatial-home/js/board-ec6.js') vm.runInContext(v1, w);
    if (el.onload) el.onload();
  } } };
  const w = { Storage, localStorage: new Storage(), MinestV2Bridge: bridge, location: { search, pathname: '/ec6-board-2/', hash: '' }, document, addEventListener() {}, setInterval() { return 0; }, clearInterval() {}, setTimeout, console };
  w.window = w; vm.createContext(w);
  vm.runInContext(keys.code, w);
  return { w, m, loaded };
}
const mine = JSON.stringify({ v: 1, exam: { name: 'x', date: '2027-05-01' }, src: {}, picks: {}, skip: {}, mastered: [], opened: {}, big3: {}, words: {}, layout: null, pins: [] });
let p = page('', { [K1]: mine });
assert.deepStrictEqual(p.loaded, ['../spatial-home/js/board-ec6.js', 'v2.js'], '1.0 is loaded from its own file, 2.0 after it');
assert.strictEqual(p.w.EC6V2_FRESH, true, 'the first visit is marked');
assert.strictEqual(p.w.SpatialEC6._.S().exam.date, '2027-05-01', '2.0 starts from 1.0\'s board as it is now');
p.w.SpatialEC6._.S().exam.date = '2027-06-01'; p.w.localStorage.setItem(K1, JSON.stringify(p.w.SpatialEC6._.S()));
assert.strictEqual(JSON.parse(p.m[K1]).exam.date, '2027-06-01', '2.0 saves back to the shared board');
p = page('', p.m);
assert(!p.w.EC6V2_FRESH && p.w.SpatialEC6._.S().exam.date === '2027-06-01', 'later visits open the latest shared board');
p = page('?demo=1', { [K1]: mine });
assert(p.w.EC6V2_DEMO && p.w.SpatialEC6._.S().exam.date === '2027-02-28' && !(KD in p.m), 'the sample board starts clean and apart');
p.w.localStorage.setItem(K1, '{"v":1}'); assert(KD in p.m && p.m[K1] === mine);
p.w.localStorage.setItem('minest.gptstudy.v1', '{}'); assert(p.m['minest.gptstudy.demo'] === '{}' && !('minest.gptstudy.v1' in p.m), 'sample words never reach the study store');
p.w.localStorage.setItem('other', '1'); assert.strictEqual(p.w.localStorage.getItem('other'), '1', 'every other key is left alone');
assert(/UI_KEY = 'minest\.ec6board2\.ui' \+ \(window\.EC6V2_DEMO \? '\.demo' : ''\)/.test(v2), 'the sample keeps its own tool settings');
p = page('', {}); p.w.localStorage.setItem('minest.gptstudy.v1', '{}'); assert('minest.gptstudy.v1' in p.m, 'your own words still go to the study store');

// ---------------------------------------------------------------- 3 · 1.0 works on a host handed to it (the app in a frame, or the sample)
p = page('?demo=1', {});
const card = (id, title) => ({ id, title, mastery: 1 });
const boards = [{ id: 'b', title: 'EC-6 Anchor Charts', columns: [['Language Arts', 'a'], ['Math', 'm'], ['Science', 's'], ['Social Studies', 'o'], ['Fine Arts', 'f']].map(([t, id]) => ({ id: 'c' + id, title: t, cards: [card(id + 1, t + ' 1'), card(id + 2, t + ' 2')] })) }];
p.w.SpatialEC6._.setHost(() => ({ MinestAI: { boards: () => boards } }));
assert.strictEqual(p.w.SpatialEC6._.chartsBoard().id, 'b');
assert.deepStrictEqual(['ela', 'math', 'sci', 'ss', 'other'].map(s => p.w.SpatialEC6._.pick(s).k.id[0]), ['a', 'm', 's', 'o', 'f'], 'one chart per subject');

// ---------------------------------------------------------------- 4 · what 2.0 presses and reads is still in 1.0
['undo', 'add', 'deco', 'tidy', 'natural', 'theme', 'reset', 'edit', 'kanban', 'close'].forEach(b => assert(v1.includes('data-b="' + b + '"'), '1.0 key: ' + b));
['class="e6-cork"', 'class="e6-bar"', "id = 'sh-ec6'", 'data-a="swap"', 'data-a="word"', "'e6-edit'", 'e6-toast', 'e6-prog', 'e6-ttl', 'e6-cal', 'e6-tools', "e.key === 'ArrowLeft'", "e.key === 'ArrowRight'", "feature: 'kanban'", 'ctx.container', 'ctx.host', "id: 'note'"]
  .forEach(h => assert(v1.includes(h), '1.0 hook: ' + h));
assert(p.w.SpatialEC6.open && p.w.SpatialEC6._.S && p.w.SpatialEC6._.daysLeft, '1.0 API');
[...v2.matchAll(/bar\('([a-z]+)'\)/g)].forEach(m => assert(v1.includes('data-b="' + m[1] + '"'), '2.0 presses a key 1.0 has: ' + m[1]));
assert(!/useSample|sampleWin\(\)[^\n]*45000/.test(v2) && /45000\) \{[^\n]*searchParams\.set\('demo', '1'\)[^\n]*location\.replace/.test(v2), 'when Minest does not come up the sample opens as its own page, not over your board');
// ---------------------------------------------------------------- 5 · what 2.0 puts away in the app before showing it is still there to press
const app = rd('index.html');
['duo-gl', 'data-duo-full', 'mn-cardsheet', 'mn-cs-x', 'openCard: function'].forEach(h => assert(app.includes(h), 'app hook: ' + h));
['.duo-gl', '[data-duo-full]', '.mn-cardsheet .mn-cs-x'].forEach(h => assert(v2.includes(h), '2.0 clears: ' + h));
new vm.Script(v2);                                                                    // 2.0 parses
async function testEmbedded() {
  let respond;
  const reply = new Promise(resolve => { respond = resolve; });
  const sent = [];
  const bridge = { embedded: true, hello: () => reply, send: (type, { key, value }) => sent.push([type, key, value]) };
  const embedded = page('', { [KG]: 'stale local words' }, bridge);
  assert.deepStrictEqual(embedded.loaded, [], 'the board waits for the host snapshot');
  respond({ ls: { [K1]: mine } });
  await reply;
  assert.deepStrictEqual(embedded.loaded, ['../spatial-home/js/board-ec6.js', 'v2.js']);
  assert.strictEqual(embedded.w.SpatialEC6._.S().exam.date, '2027-05-01', '1.0 starts from the host snapshot');
  assert.strictEqual(embedded.w.localStorage.getItem(KG), null, 'an absent host value clears stale local data');
  assert.deepStrictEqual(sent, [], 'hydration does not send local writes');
  embedded.w.localStorage.setItem(K1, '{"v":1}');
  embedded.w.localStorage.setItem(KG, '{}');
  embedded.w.localStorage.setItem('other', '1');
  assert.deepStrictEqual(sent, [['ls', K1, '{"v":1}'], ['ls', KG, '{}']], 'only shared keys write back to the host');
  const demo = page('?demo=1', { [K1]: mine }, bridge);
  demo.w.localStorage.setItem(K1, '{"v":1}');
  assert.strictEqual(demo.m[K1], mine, 'embedded demo still keeps the real board untouched');
  assert.strictEqual(sent.length, 2, 'embedded demo does not write back');
}
testEmbedded().then(() => console.log('ec6-board-2: ok')).catch(err => { console.error(err); process.exitCode = 1; });
