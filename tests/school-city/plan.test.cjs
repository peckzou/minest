/* 学校之城: block kinds, school rules, the preset town, saving, and the lessons.
   node --test tests/school-city/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const P = require(path.join(ROOT, 'school-city/sc/plan.js'));
const S = require(path.join(ROOT, 'school-city/sc/schools.js'));

function roleAt(res, x, y, z) { return res.roles[res.at[P.key(x, y, z)]].role; }
function stack(w, x, z, n) { for (let y = 0; y < n; y++) assert.ok(P.place(w, x, y, z)); }

test('the preset town resolves to every school, once each', () => {
  const res = P.resolve(P.presetWorld());
  const got = res.schools.map((s) => s.school).sort();
  assert.deepEqual(got, S.SCHOOLS.map((s) => s.id).sort());
});

test('four blocks by the sea are a lighthouse; inland, a tower; three by the sea, a tower', () => {
  const w = P.emptyWorld();
  stack(w, 3, 13, 4); stack(w, 13, 13, 4); stack(w, 24, 13, 3);
  const res = P.resolve(w);
  assert.equal(res.kinds[P.key(3, 0, 13)], 'lighthouse');
  assert.equal(roleAt(res, 3, 0, 13), 'sea');
  assert.equal(res.kinds[P.key(13, 0, 13)], 'tower');
  assert.equal(roleAt(res, 13, 0, 13), 'clock');
  assert.equal(res.kinds[P.key(24, 0, 13)], 'tower');
});

test('a house with one tower over it is a music school (Little City: a chapel); with two, Oxford', () => {
  const w = P.emptyWorld();
  P.place(w, 10, 0, 10); P.place(w, 11, 0, 10); for (let y = 1; y <= 3; y++) P.place(w, 10, y, 10);
  let res = P.resolve(w);
  assert.equal(roleAt(res, 11, 0, 10), 'music');
  assert.equal(roleAt(res, 10, 3, 10), 'bell');
  P.place(w, 12, 0, 10); for (let y = 1; y <= 3; y++) P.place(w, 12, y, 10);
  res = P.resolve(w);
  assert.equal(roleAt(res, 11, 0, 10), 'oxford');
  assert.equal(roleAt(res, 12, 3, 10), 'spire');
});

test('one block on a 3 × 3 roof is the MIT dome; a ring round grass is Harvard Yard', () => {
  const w = P.emptyWorld();
  for (let x = 5; x <= 7; x++) for (let z = 5; z <= 7; z++) P.place(w, x, 0, z);
  P.place(w, 6, 1, 6);
  let res = P.resolve(w);
  assert.equal(roleAt(res, 6, 1, 6), 'mit');
  P.remove(w, 6, 1, 6); P.remove(w, 6, 0, 6);
  res = P.resolve(w);
  assert.equal(roleAt(res, 5, 0, 5), 'harvard');
});

test('a floating block between two pillars is an arch; a hall behind it makes it Tsinghua\'s gate', () => {
  const w = P.emptyWorld();
  stack(w, 10, 10, 2); stack(w, 12, 10, 2);
  assert.ok(P.place(w, 11, 1, 10), 'an overhang beside a block can be placed');
  let res = P.resolve(w);
  assert.equal(res.kinds[P.key(11, 1, 10)], 'arch');
  assert.equal(roleAt(res, 10, 0, 10), 'pillar');
  for (let x = 10; x <= 12; x++) for (let z = 12; z <= 13; z++) { P.place(w, x, 0, z); P.place(w, x, 1, z); }
  res = P.resolve(w);
  assert.equal(roleAt(res, 11, 1, 10), 'gate');
  assert.equal(roleAt(res, 11, 0, 12), 'tsinghua');
  // Taking a pillar away drops nothing that is still held from the other side.
  P.remove(w, 10, 1, 10); P.remove(w, 10, 0, 10);
  assert.ok(P.has(w, 11, 1, 10), 'the arch still hangs from the other pillar');
  P.remove(w, 12, 1, 10);
  assert.ok(!P.has(w, 11, 1, 10), 'nothing holds it any more: it falls');
});

test('a tower by the lake is Peking University; a long hall by water is Cambridge', () => {
  const w = P.emptyWorld();
  P.setGround(w, 8, 8, P.G.LAKE);
  stack(w, 9, 8, 3);
  for (let x = 12; x <= 15; x++) { P.setGround(w, x, 16, P.G.RIVER); P.place(w, x, 0, 15); P.place(w, x, 1, 15); }
  const res = P.resolve(w);
  assert.equal(roleAt(res, 9, 0, 8), 'pku');
  assert.equal(roleAt(res, 12, 0, 15), 'cambridge');
});

test('Stanford, the middle and primary schools and the kindergarten', () => {
  const w = P.emptyWorld();
  for (let x = 2; x <= 25; x++) P.setGround(w, x, 12, P.G.PATH);
  for (let x = 4; x <= 7; x++) P.place(w, x, 0, 6);
  for (let y = 1; y <= 5; y++) P.place(w, 5, y, 6);
  for (let x = 10; x <= 11; x++) for (let z = 9; z <= 10; z++) { P.place(w, x, 0, z); P.place(w, x, 1, z); }
  P.place(w, 16, 0, 10); P.place(w, 17, 0, 10);
  P.place(w, 22, 0, 6); P.plantTree(w, 21, 6); P.plantTree(w, 23, 7);
  const res = P.resolve(w);
  assert.equal(roleAt(res, 4, 0, 6), 'stanford');
  assert.equal(roleAt(res, 5, 5, 6), 'hoover');
  assert.equal(roleAt(res, 10, 0, 9), 'middle');
  assert.equal(roleAt(res, 16, 0, 10), 'primary');
  assert.equal(roleAt(res, 22, 0, 6), 'kinder');
});

test('blocks on water are docks; the sea round the island cannot be built over', () => {
  const w = P.emptyWorld();
  P.setGround(w, 10, 10, P.G.LAKE); P.place(w, 10, 0, 10);
  assert.equal(roleAt(P.resolve(w), 10, 0, 10), 'dock');
  assert.equal(P.setGround(w, 0, 0, P.G.PATH), false);
});

test('a town saves and loads the same', () => {
  const w = P.presetWorld();
  const back = P.deserialize(P.serialize(w));
  assert.deepEqual(back.ground, w.ground);
  assert.deepEqual(Object.keys(back.blocks).sort(), Object.keys(w.blocks).sort());
  assert.deepEqual(Object.keys(back.trees).sort(), Object.keys(w.trees).sort());
  assert.equal(P.deserialize('not json'), null);
});

test('every school teaches three skills, each with two well-formed questions', () => {
  const ids = new Set();
  for (const s of S.SCHOOLS) {
    assert.equal(s.skills.length, 3, s.id);
    assert.ok(s.build && s.name && s.motto, s.id);
    for (const k of s.skills) {
      assert.ok(!ids.has(k.id), 'unique skill id ' + k.id); ids.add(k.id);
      assert.ok(k.lesson.length > 40, k.id);
      assert.equal(k.quiz.length, 2, k.id);
      for (const q of k.quiz) {
        assert.equal(q.options.length, 4, k.id);
        assert.equal(new Set(q.options).size, 4, k.id + ' options differ');
        assert.ok(q.a >= 0 && q.a < 4, k.id);
      }
    }
  }
  assert.equal(ids.size, 36);
});

test('the school city is a default island of My World (not an Interiors / portal entry)', () => {
  const entry = fs.readFileSync(path.join(ROOT, 'my-world-interiors/entry.js'), 'utf8');
  assert.ok(!/'school-city':\{/.test(entry));
  for (const page of ['iphone.html', 'ios/Minest/Minest/iphone18.0.html']) {
    const s = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.ok(s.includes("{ id: 'school', title: 'School City', zh: '学校之城', go: function () { schoolcity(); } }"), page);
    assert.ok(s.includes("fullApart(SITE + 'school-city/index.html'"), page);
  }
});
