/* 魔法阶梯塔: the plan, the walking, the questions.  node --test tests/magic-stairs/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const P = require(path.resolve(__dirname, '../../magic-stairs/ms/plan.js'));
test('twenty-three staircases, nine of them turning, one turning staircase on every floor', () => {
  assert.equal(P.FLOORS, 10); assert.equal(P.STAIRS.length, 23); assert.equal(P.STAIRS.filter((s) => s.turns).length, 9);
  for (let k = 0; k < P.FLOORS - 1; k++) { assert.equal(P.STAIRS.filter((s) => s.k === k && s.turns).length, 1); assert.ok(P.STAIRS.some((s) => s.k === k && !s.turns), 'floor ' + k + ' always has a way up'); }
});
test('no two staircases ever use the same side of a landing, at any moment of the cycle', () => {
  for (let time = 0; time < P.CYCLE; time += 0.5) {
    const used = {};
    for (const s of P.STAIRS) {
      const p = P.pose(s, time), ends = [[s.k, s.from, p.angle]]; if (p.at >= 0) ends.push([s.k + 1, p.at, p.angle + Math.PI]);
      for (const [k, wall, ang] of ends) { if (k === 0) continue; const key = k + ':' + wall + ':' + Math.round(Math.cos(ang) * 10) + ',' + Math.round(Math.sin(ang) * 10); assert.ok(!used[key], 'two staircases at ' + key + ' at ' + time); used[key] = 1; }
    }
  }
});
test('a turning staircase waits at each wall, turns through the well, and its head is a landing only when it has stopped', () => {
  const s = P.STAIRS.find((x) => x.turns && x.k === 1); let seen = new Set(), moving = 0;
  for (let time = 0; time < P.CYCLE; time += 0.25) { const p = P.pose(s, time), top = P.world(s, p.angle, 1.02, 0); seen.add(p.at); if (p.moving) { moving++; assert.equal(p.at, -1); } else assert.ok(P.inside(s.k + 1, top.x, top.z), 'docked head is on a landing'); }
  assert.deepEqual([...seen].sort(), [-1, s.a, s.b].sort()); assert.ok(moving > 20);
  const mid = P.pose(s, P.DOCK + P.TURN / 2 - s.phase), top = P.world(s, mid.angle, 1.02, 0); assert.ok(!P.inside(s.k + 1, top.x, top.z), 'mid-turn the head hangs over the well');
});
test('where you may stand: the whole ground floor; above it the gallery and the landings, not the well', () => {
  assert.ok(P.inside(0, 0, 0)); assert.ok(!P.inside(0, 13.2, 0)); assert.ok(!P.inside(2, 0, 0)); assert.ok(P.inside(2, 12, 6)); assert.ok(P.inside(2, 0, -10.5)); assert.ok(!P.inside(2, 5, -9));
});
test('walking: up every fixed staircase from the ground to the top floor, by steps', () => {
  for (let k = 0; k < P.FLOORS - 1; k++) {
    const s = P.STAIRS.find((x) => x.k === k && !x.turns), ang = P.pose(s, 0).angle, foot = P.world(s, ang, -0.05, 0), st = { on: 'floor', k, x: foot.x, z: foot.z };
    assert.ok(P.inside(k, foot.x, foot.z), 'the foot of the staircase is somewhere you can stand');
    for (let n = 0; n < 60 && st.on === 'floor'; n++) P.move(st, Math.cos(ang) * 0.1, Math.sin(ang) * 0.1, 0);
    assert.equal(st.on, 'stair', 'onto the staircase of floor ' + k); assert.equal(st.i, s.i);
    let y0 = P.where(st, 0).y; for (let n = 0; n < 400 && st.on === 'stair'; n++) { P.move(st, Math.cos(ang) * 0.1, Math.sin(ang) * 0.1, 0); const y = P.where(st, 0).y; assert.ok(y >= y0 - 1e-9, 'never down'); y0 = y; }
    assert.equal(st.on, 'floor'); assert.equal(st.k, k + 1, 'arrived on floor ' + (k + 1)); assert.equal(P.where(st, 0).y, (k + 1) * P.H);
  }
});
test('walking: round the gallery from one landing to the next, held in by the rail on the way', () => {
  const st = { on: 'floor', k: 4, x: 0, z: -11 };
  function walkTo(x, z) { for (let n = 0; n < 4000; n++) { const d = Math.hypot(x - st.x, z - st.z); if (d < 0.12) return; P.move(st, (x - st.x) / d * 0.1, (z - st.z) / d * 0.1, 0); } }
  walkTo(0, -12); walkTo(12, -12); walkTo(12, 0); assert.equal(st.on, 'floor'); assert.ok(Math.hypot(st.x - 12, st.z) < 0.2, 'reached the east landing');
  const before = { x: st.x, z: st.z }; walkTo(0, 0); assert.ok(P.inside(4, st.x, st.z)); assert.ok(Math.hypot(st.x - 13, st.z) <= P.RL + 0.01 || Math.max(Math.abs(st.x), Math.abs(st.z)) >= 11.5, 'did not walk out over the well: ' + JSON.stringify([before, st]));
});
test('a turning staircase carries you, and will not let you off while its head is over the well', () => {
  const s = P.STAIRS.find((x) => x.turns && x.k === 2), t0 = P.DOCK - s.phase + 1, st = { on: 'stair', i: s.i, t: 0.9, s: 0 };
  const a = P.where(st, t0), p = P.pose(s, t0); assert.ok(p.moving);
  for (let n = 0; n < 100; n++) P.move(st, Math.cos(p.angle) * 0.1, Math.sin(p.angle) * 0.1, t0);
  assert.equal(st.on, 'stair'); assert.equal(st.t, 1);
  const b = P.where(st, t0 + 3); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2, 'carried sideways');
  const t1 = t0 + P.TURN; for (let n = 0; n < 10; n++) P.move(st, Math.cos(P.pose(s, t1).angle) * 0.1, Math.sin(P.pose(s, t1).angle) * 0.1, t1);
  assert.equal(st.on, 'floor'); assert.equal(st.k, 3);
});
test('the questions: one right answer, no repeats, from the water cycle or from any cards; too few cards ask nothing', () => {
  const qs = P.questions(P.waterCards(), 3); assert.equal(qs.length, 9);
  for (const q of qs) { assert.ok(q.options.length >= 3); assert.equal(new Set(q.options).size, q.options.length); assert.equal(q.options.filter((o) => o === q.right).length, 1); }
  assert.ok(qs.some((q) => q.right === 'evaporation') && qs.some((q) => /[\u4e00-\u9fa5]/.test(q.right)));
  const own = P.questions([{ term: 'Noun', meaning: 'a person, place or thing' }, { term: 'Verb', meaning: 'an action' }, { term: 'Adjective', meaning: 'describes a noun' }, { term: 'Adverb', meaning: 'describes a verb' }], 1);
  assert.equal(own.length, 4); assert.equal(P.questions([{ term: 'a', meaning: 'b' }], 1).length, 0);
});
test('nine living portraits: each its own place and voice, lines for every turn of the talk, and the portal lists the tower', () => {
  const fs = require('node:fs'), CAST = require(path.resolve(__dirname, '../../magic-stairs/ms/cast.js'));
  assert.equal(CAST.length, 9); assert.equal(new Set(CAST.map((c) => c.id)).size, 9); assert.equal(new Set(CAST.map((c) => c.k + ':' + c.wall + ':' + c.side)).size, 9);
  for (const c of CAST) { assert.ok(c.k >= 0 && c.k < P.FLOORS && c.wall >= 0 && c.wall < 4 && Math.abs(c.side) === 1, c.id); for (const k of ['greet', 'idle', 'ask', 'right', 'wrong', 'done']) assert.ok(c[k].length >= 1 && c[k].every((t) => t.length > 0), c.id + ' ' + k); assert.ok(c.name && c.en && c.role && c.spec && c.pitch); }
  assert.ok(CAST.some((c) => c.k === 0) && CAST.some((c) => c.k === P.FLOORS - 1 && c.finale), 'someone at the bottom, the last one at the top');
  /* a bay in front of a portrait is somewhere to stand, and no staircase ever passes through it */
  const WRY = [0, -Math.PI / 2, Math.PI, Math.PI / 2], bays = CAST.filter((c) => c.k > 0).map((c) => { const w = P.WALLS[c.wall], ry = WRY[c.wall], u = c.side * 7.5; return { k: c.k, x: w.x + Math.cos(ry) * u, z: w.z - Math.sin(ry) * u }; });
  P.setBays(bays);
  for (const b of bays) { const m = Math.hypot(b.x, b.z); assert.ok(P.inside(b.k, b.x * (m - 2.3) / m, b.z * (m - 2.3) / m) || P.inside(b.k, b.x - Math.sign(b.x) * (Math.abs(b.x) > 12 ? 2.3 : 0), b.z - Math.sign(b.z) * (Math.abs(b.z) > 12 ? 2.3 : 0)), 'can stand back in the bay');
    for (const s of P.STAIRS) for (let time = 0; time < P.CYCLE; time += 1) for (let t = 0; t <= 1; t += 0.1) { const w = P.world(s, P.pose(s, time).angle, t, 0); if (Math.abs(w.y - b.k * P.H) < 2.4) assert.ok(Math.hypot(w.x - b.x, w.z - b.z) > P.BR + 0.9, 'a staircase through the bay of floor ' + b.k); } }
  P.setBays([]);
  assert.match(fs.readFileSync(path.resolve(__dirname, '../../my-world-interiors/entry.js'), 'utf8'), /'grand-staircase':\{[^}]*magic-stairs\/index\.html/);
  const html = fs.readFileSync(path.resolve(__dirname, '../../magic-stairs/index.html'), 'utf8'); assert.ok(html.indexOf('ms/plan.js') < html.indexOf('ms/build.js') && html.indexOf('ms/build.js') < html.indexOf('ms/app.js'));
});
