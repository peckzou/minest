/* 魔法火车站台 (Platform 9¾): trolley run through brick wall, slow bounce, and 3 Express boarding doors.
   node --test tests/magic-platform/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const P = require(path.join(ROOT, 'magic-platform/mpf/plan.js'));

test('walking slowly into the brick barrier bounces back; running with the trolley passes straight through to the Express platform', () => {
  const st = { x: 0, z: 0.9, zone: 'muggle', speed: 0, charging: false };
  // Slow hesitant walk (1.5 m/s) -> bounces gently off the brick wall
  const evSlow = P.step(st, 0, -0.45, 0.3);
  assert.equal(evSlow, 'bounced');
  assert.equal(st.zone, 'muggle');

  // Running briskly (>= 4.0 m/s) -> crosses through the brick barrier into the Secret Platform!
  const evRun = P.step(st, 0, -0.65, 0.1);
  assert.equal(evRun, 'crossed');
  assert.equal(st.zone, 'magic');
  assert.ok(st.z < -1.0);

  // Walking South back into the archway returns to the muggle concourse
  st.x = 0; st.z = -0.7;
  const evBack = P.step(st, 0, 0.3, 0.1);
  assert.equal(evBack, 'returned');
  assert.equal(st.zone, 'muggle');
});

test('three Scarlet Express carriage doors connect to Great Hall, Grand Staircase & Potions Dungeon, and Spatial Home lists platform-934', () => {
  assert.equal(P.TRAIN_DOORS.length, 3);
  assert.deepEqual(P.TRAIN_DOORS.map((d) => d.target).sort(), ['hall', 'potions', 'stairs']);
  const qs = P.buildTicketQuestions(P.waterCards(), 99);
  assert.ok(qs.length >= 9);
  const entry = fs.readFileSync(path.join(ROOT, 'my-world-interiors/entry.js'), 'utf8');
  assert.match(entry, /'platform-934':\{[^}]*magic-platform\/index\.html/);
});
