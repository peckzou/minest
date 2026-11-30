/* Minest Games 20: the twenty games, the water-cycle pack, and how they join Minest Live.  node --test tests/live-games/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const root = path.resolve(__dirname, '../..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
function load(win) {
  const events = [], listeners = {};
  const window = Object.assign({ addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); }, dispatchEvent: e => { events.push(e); return true; } }, win || {});
  const ctx = { window, document: { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] }, localStorage: { getItem: () => null, setItem() {} }, console, setTimeout, clearTimeout, setInterval, clearInterval,
    CustomEvent: class { constructor(type, o) { this.type = type; this.detail = o && o.detail; } } };
  vm.createContext(ctx);
  for (const f of ['core', 'pack-water', 'learn', 'teach']) vm.runInContext(read('live-games/games20/' + f + '.js'), ctx, { filename: f + '.js' });
  return { G: window.MinestGames20, window, events };
}
const { G } = load();
const zh = (a, b) => a, plainBoard = n => ({ id: 'p', title: 'Fruit', columns: [{ id: 'c', cards: ['apple|a red fruit', 'banana|a long yellow fruit', 'grape|small and purple', 'lemon|sour and yellow', 'melon|big and green'].slice(0, n).map((x, i) => ({ id: 'f' + i, title: x.split('|')[0], desc: x.split('|')[1] })) }] });

test('twenty games: ten to learn with, ten to teach with', () => {
  assert.equal(G.games.length, 20);
  assert.equal(G.games.filter(g => g.kind === 'learn').length, 10);
  assert.equal(G.games.filter(g => g.kind === 'teach').length, 10);
  assert.equal(new Set(G.games.map(g => g.id)).size, 20);
  for (const g of G.games) for (const k of ['icon', 'name', 'nameEn', 'tag', 'tagEn', 'color']) assert.ok(g[k], g.id + ' has ' + k);
});

for (const lang of ['zh', 'en']) test('the water-cycle list plays every game (' + lang + ')', () => {
  const d = G.deck(G.waterCycle.board(lang));
  assert.equal(d.pack, 'water-cycle'); assert.equal(d.cards.length, 9); assert.equal(d.zh, lang === 'zh');
  for (const c of d.cards) { assert.ok(c.def, c.term + ' has a meaning'); assert.ok(c.img.startsWith('data:image/svg+xml'), c.term + ' has a picture'); assert.ok(G.cloze(c), c.term + ' has a sentence with the word in it once'); }
  assert.equal(d.orders[0].ids.map(id => d.byId[id].key).join(' → '), '蒸发 → 凝结 → 降水 → 汇集');
  assert.ok(d.relations.length >= 6); assert.ok(d.questions.length >= 6); assert.equal(d.diagram.labels.length, 4);
  for (const q of d.questions) { assert.equal(q.statement.split(q.wrong).length, 2, q.statement); assert.notEqual(q.fix, q.wrong); assert.ok(q.lures.length >= 2); }
  for (const g of G.games) assert.equal(G.why(g, d), '', g.id);
});

test('a board that only has titles in common with the pack still gets its pictures and steps', () => {
  const d = G.deck({ columns: [{ cards: ['蒸发', '凝结', '降水', '汇集', '云朵'].map((t, i) => ({ id: i, title: t })) }] });
  assert.equal(d.pack, 'water-cycle'); assert.equal(d.askable.length, 5); assert.equal(d.orders.length, 1); assert.ok(d.cards[0].py);
});

test('any word list with meanings plays every game without a pack; too small a list plays none', () => {
  const d = G.deck(plainBoard(5));
  assert.equal(d.pack, null);
  for (const g of G.games) assert.equal(G.why(g, d), '', g.id);
  const tiny = G.deck(plainBoard(2));
  for (const g of G.games) assert.ok(G.why(g, tiny), g.id + ' refuses two cards');
  const noBack = G.deck({ columns: [{ cards: ['a', 'b', 'c', 'd'].map(t => ({ title: t })) }] });
  assert.ok(G.why(G.game('journey'), noBack)); assert.equal(G.why(G.game('echo'), noBack), '');
});

test('a question has exactly one right answer and no repeated options', () => {
  for (const board of [G.waterCycle.board('zh'), G.waterCycle.board('en'), plainBoard(5)]) {
    const d = G.deck(board);
    for (const c of d.askable) for (const dir of ['term', 'def']) {
      const m = G.mcq(d, c, dir);
      assert.equal(m.options.filter(o => o.ok).length, 1); assert.equal(new Set(m.options.map(o => o.text)).size, m.options.length); assert.ok(m.options.length >= 3);
    }
  }
});

test('game plans: sorting, detective cases, labels, clues, odd one out', () => {
  const d = G.deck(G.waterCycle.board('zh')), p = G.deck(plainBoard(5));
  const s = G.sortPlan(d, zh); assert.equal(s.mode, 'cat'); assert.ok(s.items.every(i => s.bins.some(b => b.k === i.bin)));
  const s2 = G.sortPlan(p, zh); assert.equal(s2.mode, 'pair'); assert.ok(s2.items.every(i => (i.pair === i.card.def) === (i.bin === 'y')));
  for (const f of G.caseFiles(d, zh, 6).concat(G.caseFiles(p, zh, 5))) { assert.notEqual(f.wrong, f.fix); assert.ok(f.lures.indexOf(f.fix) < 0); assert.ok(f.lures.length >= 2); }
  assert.equal(G.labelPlan(d)[0].kind, 'diagram'); assert.equal(G.labelPlan(p)[0].kind, 'defs');
  for (const c of d.cards) { const list = G.clues(d, zh, c); assert.ok(list.length >= 3); assert.ok(list.slice(0, 2).every(t => t.indexOf(c.term) < 0), 'early clues do not say ' + c.term); }
  for (const r of G.oddRounds(d, zh, 6).concat(G.oddRounds(p, zh, 3))) { assert.equal(r.items.length, 4); assert.equal(r.items.filter(i => i.odd).length, 1); }
  assert.ok(G.teachKinds(d, zh).length >= 4); assert.ok(G.teachKinds(p, zh).length >= 2);
});

test('Minest Live: the ten learning games are levels; other levels still go to the runtime that was there', () => {
  const calls = [], live = { levels: [{ k: 'flinger' }] };
  const { G: g2, window } = load({ MinestLive: live, MinestLiveTeach: { start: (b, m, k) => { calls.push(m); return 'old'; }, stop: () => calls.push('stop'), active: () => false } });
  const mine = live.levels.filter(l => l.group === 'g20');
  assert.equal(mine.length, 10); assert.ok(mine.every(l => l.teach === l.k && l.k.startsWith('g20-') && l.name && l.icon && l.tag));
  g2.registerLive(); assert.equal(live.levels.length, 11, 'registering twice adds nothing');
  assert.equal(window.MinestLiveTeach.start({ columns: [] }, 'ttt3', 'tt-ttt3'), 'old'); assert.deepEqual(calls, ['ttt3']);
  assert.equal(window.MinestLiveTeach.start({ columns: [] }, 'g20-journey', 'g20-journey'), false, 'an empty board does not start, so the level is not marked done');
  assert.equal(window.MinestLiveTeach.active(), false);
  window.MinestLiveTeach.stop(); assert.deepEqual(calls, ['ttt3', 'stop']);
});

test('the live pages load the games after the shared runtime, and send pinyin and sentences to students', () => {
  for (const f of ['iphone.html', 'index.html', 'ipad.html', 'iPhoneDuo.html', 'ios/Minest/Minest/ipad.html']) {
    const s = read(f), at = x => s.indexOf(x);
    assert.ok(at('live-games/extra-runtime.js') > 0, f);
    let last = at('live-games/extra-runtime.js');
    for (const x of ['games20/core.js', 'games20/pack-water.js', 'games20/learn.js', 'games20/teach.js']) { assert.ok(at(x) > last, f + ' loads ' + x + ' in order'); last = at(x); }
    assert.ok(s.includes("['pinyin', 'en', 'sent', 'sentEn'].forEach"), f + ' snapshot');
    assert.ok(s.includes("l.group === 'g20'"), f + ' picker heading'); assert.ok(s.includes('data-g20'), f + ' teacher button');
  }
});
