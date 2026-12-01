/* 空军一号总统办公区: cabin plan, walking, windows, hotspots and the daily brief.
   node --test tests/air-force-one/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const P = require(path.join(ROOT, 'air-force-one/af/plan.js'));

function walk(from, to, steps) {
  const st = { x: from[0], z: from[1] };
  for (let i = 0; i < steps; i++) P.move(st, (to[0] - from[0]) / steps, (to[1] - from[1]) / steps);
  return st;
}

test('office, conference room and corridor are walkable and joined through the two doors', () => {
  assert.equal(P.roomAt(0.6, -3.0), 'office');
  assert.equal(P.roomAt(0.6, -1.8), 'conference');
  assert.equal(P.roomAt(-2.3, 0), 'corridor');
  // corridor -> office door -> office
  let st = walk([-2.3, -2.95], [-1.0, -2.95], 60);
  assert.equal(P.roomAt(st.x, st.z), 'office');
  st = walk([-2.3, -0.75], [-1.0, -0.75], 60);
  assert.equal(P.roomAt(st.x, st.z), 'conference');
  // no way through the partitions
  assert.ok(!P.inside(-1.7, -4.5), 'corridor partition');
  assert.ok(!P.inside(0.6, -2.2), 'office / conference partition');
  st = walk([0.6, -2.7], [0.6, -1.6], 40);
  assert.ok(st.z < -2.2, 'cannot walk from the office straight into the conference room');
});

test('furniture blocks walking; the desk, chair and table are solid', () => {
  assert.ok(!P.inside(P.FURN.desk.x, P.FURN.desk.z));
  assert.ok(!P.inside(P.FURN.chair.x, P.FURN.chair.z));
  assert.ok(!P.inside(P.FURN.table.x, P.FURN.table.z));
  assert.ok(!P.inside(P.FURN.sofa.x, P.FURN.sofa.z));
});

test('windows keep the 747 pitch and stay clear of bulkheads and the partition', () => {
  const w = P.windows();
  assert.ok(w.length >= 30);
  for (const side of [-1, 1]) {
    const zs = w.filter((x) => x.side === side).map((x) => x.z).sort((a, b) => a - b);
    for (let i = 1; i < zs.length; i++) assert.ok(zs[i] - zs[i - 1] >= P.WIN.pitch - 1e-6);
    for (const z of zs) { assert.ok(z - 0.22 > P.CABIN.fwd && z + 0.22 < P.CABIN.aft); if (side > 0) assert.ok(Math.abs(z - P.CABIN.officeAft) > 0.25); }
  }
  const band = P.PROFILE[P.WIN_BAND[1]][1] - P.PROFILE[P.WIN_BAND[0]][1];
  assert.ok(Math.abs(band - P.WIN.hole.h) < 1e-9, 'the hole fills the window band of the sidewall');
});

test('hotspots: every info card has text; every stand spot is walkable and in its room', () => {
  const ids = new Set();
  for (const h of P.HOTSPOTS) {
    assert.ok(!ids.has(h.id)); ids.add(h.id);
    assert.ok(['info', 'sit', 'brief', 'facts'].includes(h.kind));
    if (h.kind === 'info') assert.ok(h.text && h.text.length);
    if (h.stand) { assert.ok(P.inside(h.stand.x, h.stand.z), h.id); assert.equal(P.roomAt(h.stand.x, h.stand.z), h.room); }
    // something walkable is within reach of each hotspot
    let ok = false;
    for (let a = 0; a < 64 && !ok; a++) for (let d = 0.2; d <= h.r && !ok; d += 0.1) {
      const x = h.x + Math.cos(a / 64 * Math.PI * 2) * d, z = h.z + Math.sin(a / 64 * Math.PI * 2) * d;
      if (P.inside(x, z) && P.roomAt(x, z) === h.room) ok = true;
    }
    assert.ok(ok, h.id + ' can be reached');
  }
});

test('daily brief: five questions, four distinct answers, one right; board cards are used when there are four', () => {
  for (const deck of [null, P.af1Cards(), [
    { term: '光', en: 'light', meaning: '沿直线传播的能量' }, { term: '声音', en: 'sound', meaning: '由物体振动产生' },
    { term: '重力', en: 'gravity', meaning: '地球吸引物体的力' }, { term: '磁铁', en: 'magnet', meaning: '能吸引铁钴镍的物体' }]]) {
    const b = P.buildBrief(deck, 7);
    assert.ok(b.length >= 4 && b.length <= 5);
    for (const it of b) {
      assert.equal(it.options.length, 4);
      assert.equal(new Set(it.options).size, 4);
      assert.equal(it.options.filter((o) => o === it.right).length, 1);
    }
  }
  const board = P.buildBrief([{ term: 'a', meaning: '1' }, { term: 'b', meaning: '2' }, { term: 'c', meaning: '3' }, { term: 'd', meaning: '4' }], 3);
  assert.ok(board.every((it) => ['a', 'b', 'c', 'd'].includes(it.right)));
});

test('Air Force One is a Spatial Home room (not an Interiors / portal entry) and the page loads its three modules', () => {
  const entry = fs.readFileSync(path.join(ROOT, 'my-world-interiors/entry.js'), 'utf8');
  assert.ok(!/'air-force-one':\{/.test(entry), 'not in the Interiors list any more');
  const env = fs.readFileSync(path.join(ROOT, 'spatial-home/js/env-af1.js'), 'utf8');
  assert.match(env, /SR\.register\(\{ id: 'air-force-one'/);
  assert.match(env, /air-force-one\/af\/plan\.js/); assert.match(env, /air-force-one\/af\/build\.js/);
  assert.match(env, /exterior: \{/, 'the 外景 view');
  for (const bundle of ['spatial-home/web/room.js', 'ios/Minest/Minest/iphone18.0.html']) {
    const s = fs.readFileSync(path.join(ROOT, bundle), 'utf8');
    assert.equal(s.split("SR.register({ id: 'air-force-one'").length - 1, 1, bundle);
    assert.ok(s.includes("id=\"sh-extBtn\""), bundle + ': the 外景 key');
  }
  const html = fs.readFileSync(path.join(ROOT, 'air-force-one/index.html'), 'utf8');
  for (const m of ['af/plan.js', 'af/build.js', 'af/app.js', '../vendor/three.min.js']) assert.ok(html.includes(m), m);
});

test('the emblem is Minest\'s own, not the presidential seal', () => {
  const b = fs.readFileSync(path.join(ROOT, 'air-force-one/af/build.js'), 'utf8');
  for (const w of ['SEAL OF THE PRESIDENT', 'E PLURIBUS UNUM', 'THE WHITE HOUSE']) assert.ok(!b.includes(w), w);
  assert.ok(b.includes('MINEST ONE'));
});
