'use strict';
// City room (city-room/): places, walking, and what City mode takes from the island's cards.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const P = require('../../city-room/plan.js'), C = require('../../tools/city-mode/city-mode.js'), repo = path.resolve(__dirname, '../..');

test('a bigger building has a bigger room with more places, all inside it and apart', () => {
  assert.deepStrictEqual([1, 2, 3, 6, 7, 40].map(P.size), ['s', 's', 'm', 'm', 'l', 'l']);
  const n = ['s', 'm', 'l'].map((z) => P.slots(z).length); assert.deepStrictEqual(n, [8, 12, 18]);
  for (const z of ['s', 'm', 'l']) {
    const L = P.slots(z), S = P.SIZES[z]; assert.strictEqual(new Set(L.map((s) => s.id)).size, L.length);
    for (const s of L) { assert.ok(Math.abs(s.x) <= S.w / 2 && Math.abs(s.z) <= S.d / 2, s.id); assert.match(s.id, /^[blrf]\d{1,2}$/); }
    for (const a of L) for (const b of L) if (a !== b && a.on === b.on) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.4, z + ' ' + a.id + ' ' + b.id);
  }
});
test('every place can be walked to from the door with everything on show', () => {
  for (const z of ['s', 'm', 'l']) {
    const L = P.slots(z), g = P.grid(z, L.filter((s) => s.on === 'floor').map((s) => ({ x: s.x, z: s.z, r: .68 })));
    for (const s of L) {
      const p = P.path(g, P.door(z), P.stand(s)); assert.ok(p.length, z + ' ' + s.id); const e = p[p.length - 1], q = P.stand(s);
      assert.ok(Math.hypot(e.x - q.x, e.z - q.z) < .75, z + ' ' + s.id + ' ends near it');
      for (let i = 1; i < p.length; i++) assert.ok(P.clear(g, p[i - 1], p[i]), 'through nothing');
    }
  }
});
test('the stand kinds go round, and a kind of the other sort becomes the first', () => {
  const w = { on: 'wall' }, f = { on: 'floor' }; assert.strictEqual(P.nextKind(w, 'banner'), 'frame'); assert.strictEqual(P.kindOf(f, 'frame'), 'pedestal');
});
test('City mode names the same places and stands as the room', () => {
  const js = fs.readFileSync(path.join(repo, 'tools/city-mode/city-mode.js'), 'utf8');
  assert.match(js, /var SLOTS = \{ s: \[3, 1, \[3\]\], m: \[4, 2, \[2, 2\]\], l: \[5, 3, \[4, 3\]\] \}/);
  for (const z of ['s', 'm', 'l']) { const S = P.SIZES[z]; assert.deepStrictEqual([S.back, S.side, S.floor], { s: [3, 1, [3]], m: [4, 2, [2, 2]], l: [5, 3, [4, 3]] }[z]); }
  assert.match(js, /\['pedestal', 'case', 'easel'\] : \['frame', 'shelf', 'banner'\]/); assert.deepStrictEqual([P.FLOOR, P.WALL], [['pedestal', 'case', 'easel'], ['frame', 'shelf', 'banner']]);
  for (const k of Object.keys(P.THEMES)) assert.match(js, new RegExp("\\['" + k + "', '#"), k);
});
test('a column of cards and a list with a stack are both things to show; headings are not', () => {
  const b = { columns: [{ id: 'c1', title: 'One', cards: [{ id: 'h', title: 'Heading' }, { id: 'a', title: 'A', titleZh: '甲', meaning: '**m** [x](http://y)', cover: { url: 'https://i/x.webp' } }, { id: 'L', title: 'List', stack: [{ id: 'i1', title: 'T1', image: 'javascript:alert(1)' }, { id: 'i2' }] }] }] };
  const s = C.sources(b, (id) => id === 'h');
  assert.deepStrictEqual(s.map((x) => [x.id, x.things.map((t) => t.ref)]), [['l:L', ['L/i1']], ['c:c1', ['a']]]);
  assert.strictEqual(s[1].things[0].img, 'https://i/x.webp'); assert.strictEqual(s[1].things[0].d, 'm x'); assert.strictEqual(s[0].things[0].img, '');
  assert.deepStrictEqual(C.sources(null), []);
});
test('rooms come back as they were kept; what is not a room is dropped', () => {
  const r = C.rooms({ 120: { kind: 'house', role: 'chapel', size: 'l', src: 'c:x', theme: 'sky', slots: { b0: { k: 'shelf', ref: 'a' }, zz: { ref: 'b' } } }, bad: { slots: {} }, 7: null });
  assert.deepStrictEqual(Object.keys(r), ['120']); assert.deepStrictEqual(r[120].slots, { b0: { k: 'shelf', ref: 'a' } });
  assert.deepStrictEqual(C.town({ c: 'x', at: 1, r: { 120: r[120] } }).r[120], r[120]);
  assert.strictEqual(C.roomOf(r, { cell: 5, cells: [5, 120] }), '120', 'found again when the building grew'); assert.strictEqual(C.roomOf(r, { cell: 5, cells: [5] }), null);
  assert.strictEqual(C.roomName({ role: 'chapel' }, true), '音乐学院'); assert.strictEqual(C.roomName({ role: 'town-hall', kind: 'house' }, false), 'Town hall');
});
test('the buildings of an island that the town has too are counted by building', () => {
  const L = C.buildings([{ id: 'museum', name: 'Museum', how: 'x', own: true, mw: ['museum', 'gallery'] }, { id: 'bad id' }, null]);
  assert.strictEqual(L.length, 1); assert.deepStrictEqual(C.fromIsland(L, [{ k: 'museum' }, { k: 'gallery' }, { k: 'tree' }, null]).map((x) => [x.b.id, x.n]), [['museum', 2]]); assert.deepStrictEqual(C.fromIsland(L, null), []);
});
test('how a town is painted is kept with it, and only what is one of its words', () => {
  assert.deepStrictEqual(C.town({ c: 'x', at: 1, l: { coat: 'pocket', season: 'winter', original: 'on', bad: 'x', time: '<b>' } }).l, { coat: 'pocket', season: 'winter', original: 'on' });
});
test('what is set out is kept as rows, and the backpack is searched by name in either language', () => {
  assert.deepStrictEqual(C.decor([['BD-161', 1, 1, 2, 0, 1], ['x y', 1, 1, 1, 0, 1], ['a', 1], null, ['BD-1', 1, 1, 1, 0, NaN]]), [['BD-161', 1, 1, 2, 0, 1]]);
  const L = [{ k: 'building', n: 'Eiffel Tower', s: '埃菲尔铁塔', c: 'A' }, { k: 'object', n: 'Cup', s: '杯子', c: 'B' }]; assert.strictEqual(C.found(L, 'object', '', '埃菲').length, 1); assert.strictEqual(C.found(L, 'object', '', '').length, 1); assert.strictEqual(C.found(L, 'object', 'Z', '').length, 0);
});
