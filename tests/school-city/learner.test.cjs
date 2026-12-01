'use strict';
// The School City learner: the pure logic (paths, jump, budget, pick, follow, saved place, radar) and the gear drawings.
// Runs the built modules, build first (node tools/little-city/build-static.mjs).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

test('XP thresholds climb and a level is worked out from them', async () => {
  const gear = await built('src/school/gear.js');
  assert.strictEqual(gear.xpForLevel(1), 0);
  for (let l = 1; l < 30; l++) assert.ok(gear.xpForLevel(l + 1) > gear.xpForLevel(l));
  for (const xp of [0, 1, 59, 60, 61, 179, 180, 1000, 99999]) {
    const v = gear.levelOf(xp);
    assert.ok(gear.xpForLevel(v.level) <= xp && xp < gear.xpForLevel(v.level + 1), `xp ${xp}`);
    assert.strictEqual(v.into + gear.xpForLevel(v.level), v.xp);
  }
});

test('every skill has a drawing for the slot it gives, and richer rarities draw more', async () => {
  const gear = await built('src/school/gear.js');
  const art = await built('src/ui/school/hero/gear-art.js');
  const { SKILLS_BY_SCHOOL } = await built('src/school/skills/index.js');
  const skills = Object.values(SKILLS_BY_SCHOOL).flat();
  const wearOf = { head: [0], body: [0], back: [0], hands: [4], feet: [1, 2] };
  for (const k of skills) {
    const g = gear.deriveGear(k);
    if (g.slot === 'aura') {
      assert.ok(art.auraMesh(g).position.length > 0, k.id);
      continue;
    }
    if (g.slot === 'companion') {
      assert.ok(art.companionMesh(g).position.length > 0, k.id);
      continue;
    }
    const a = art.wornArt(g);
    assert.ok(a, k.id);
    assert.ok(wearOf[g.slot].includes(a.wear), `${k.id} ${g.slot} worn on ${a.wear}`);
    assert.ok(a.mesh.position.length > 0 && a.mesh.position.every(Number.isFinite), k.id);
    assert.strictEqual(a.mesh.position.length, a.mesh.normal.length);
    const again = art.wornArt(g);
    assert.deepStrictEqual(Array.from(again.mesh.position), Array.from(a.mesh.position), `${k.id} is deterministic`);
  }
  // The same slot at each rarity: the top tier is drawn with more than the bottom one.
  for (const slot of ['head', 'body', 'back', 'hands', 'feet']) {
    const counts = gear.RARITIES.map((rarity) => art.wornArt({ skillId: 'x', slot, rarity, stat: 'life', power: 1, icon: '', name: { zh: '', en: '' }, strand: 'habits' }).mesh.position.length);
    assert.ok(counts[4] > counts[0], `${slot}: ${counts}`);
  }
  const bit = (kind) => art.bitMesh(kind, '#ffffff').position.length;
  for (const kind of ['star', 'dot', 'ink', 'ring', 'disc']) assert.ok(bit(kind) > 0, kind);
  assert.ok(art.bookMesh().position.length > 0);
});

test('the effect budget: reduced motion has no particles or motion, a low tier is lighter than the full one', async () => {
  const { effectBudget } = await built('src/school/hero-logic.js');
  const reduced = effectBudget(true, false, false);
  assert.strictEqual(reduced.particles, 0);
  assert.strictEqual(reduced.motion, false);
  assert.strictEqual(reduced.aura, false);
  assert.ok(reduced.pace < 1);
  const full = effectBudget(false, false, false), phone = effectBudget(false, false, true), low = effectBudget(false, true, false);
  assert.ok(full.particles > phone.particles && phone.particles > low.particles && low.particles > 0);
  assert.strictEqual(low.aura, false);
  assert.strictEqual(low.trail, false);
  assert.ok(full.motion && low.motion);
});

test('the unlock timeline keeps its order', async () => {
  const { timelineOf } = await built('src/school/hero-logic.js');
  for (const [lv, set] of [[false, false], [true, false], [true, true]]) {
    const t = timelineOf(lv, set, 1);
    assert.ok(t.jump <= t.flash, 'the crouch starts before the flash');
    assert.ok(t.flash <= t.numbers && t.numbers <= t.level && t.level <= t.set && t.set < t.end);
    assert.ok(timelineOf(lv, set, 0.5).end < t.end, 'reduced motion is shorter');
  }
});

test('the celebration jump crouches, leaves the ground, lands and settles', async () => {
  const { jumpAt, JUMP_SECONDS, widthFor } = await built('src/school/hero-logic.js');
  const f = { lift: 0, tall: 1, air: 0 };
  jumpAt(0, f);
  assert.strictEqual(f.lift, 0);
  assert.ok(Math.abs(f.tall - 1) < 1e-9);
  let maxLift = 0, minTall = 9, maxTall = 0, crouchedBeforeLaunch = false;
  for (let t = 0; t <= JUMP_SECONDS; t += 0.005) {
    jumpAt(t, f);
    assert.ok(f.lift >= -1e-9 && f.tall > 0.5 && f.tall < 1.5 && f.air >= 0 && f.air <= 1.0001, `t ${t}`);
    if (f.lift === 0 && f.tall < 0.8 && t < JUMP_SECONDS * 0.3) crouchedBeforeLaunch = true;
    maxLift = Math.max(maxLift, f.lift);
    minTall = Math.min(minTall, f.tall);
    maxTall = Math.max(maxTall, f.tall);
  }
  assert.ok(crouchedBeforeLaunch, 'anticipation: a crouch on the ground before the launch');
  assert.ok(maxLift > 0.8 && maxTall > 1.15 && minTall < 0.75, `${maxLift} ${maxTall} ${minTall}`);
  jumpAt(JUMP_SECONDS, f);
  assert.ok(Math.abs(f.tall - 1) < 0.02 && f.lift === 0);
  // Squash and stretch keeps bulk.
  assert.ok(widthFor(0.7) > 1 && widthFor(1.3) < 1 && widthFor(1) === 1);
});

test('a path cuts its corners but keeps its ends, and a walk comes to rest at the end', async () => {
  const L = await built('src/school/hero-logic.js');
  const pts = [0, 0, 0, 4, 0, 0, 4, 0, 4, 8, 1, 4];
  const p = L.makePath(pts, true);
  assert.deepStrictEqual([p.p[0], p.p[1], p.p[2]], [0, 0, 0]);
  assert.deepStrictEqual([p.p[(p.count - 1) * 3], p.p[(p.count - 1) * 3 + 1], p.p[(p.count - 1) * 3 + 2]], [8, 1, 4]);
  assert.ok(p.length < 12 && p.length > 10, `length ${p.length}`);
  const s = { x: 0, y: 0, z: 0, heading: 0 };
  L.sampleAt(p, 0, s);
  assert.deepStrictEqual([s.x, s.z], [0, 0]);
  L.sampleAt(p, p.length, s);
  assert.ok(Math.abs(s.x - 8) < 1e-5 && Math.abs(s.z - 4) < 1e-5 && Math.abs(s.y - 1) < 1e-5);
  L.sampleAt(p, 1, s);
  assert.ok(Math.abs(s.heading - Math.PI / 2) < 1e-6, 'walking toward +x faces +x');
  // A straight path is left alone.
  assert.strictEqual(L.makePath([0, 0, 0, 2, 0, 0, 5, 0, 0], true).count, 3);
  // Walking: speed climbs, never exceeds the top, and the walk ends in finite time with the speed near zero.
  let speed = 0, at = 0, t = 0;
  while (at < p.length - 0.02 && t < 60) {
    speed = L.walkSpeed(speed, p.length - at, L.WALK_SPEED, 5, 1 / 60);
    assert.ok(speed <= L.WALK_SPEED + 1e-9 && speed >= 0);
    at += speed / 60;
    t += 1 / 60;
  }
  assert.ok(t < 60, 'arrives');
  assert.ok(speed < 1.0, `slow at the end: ${speed}`);
  assert.ok(L.RUN_SPEED > L.WALK_SPEED && L.RUN_FROM > 0);
});

test('picking a node: the one nearest the ray, none when the ray misses', async () => {
  const { pickNode, nearestNode } = await built('src/school/hero-logic.js');
  const xs = [1.5, 5.5, 9.5], ys = [0, 0, 0.8], zs = [1.5, 1.5, 1.5];
  // A ray straight down onto the second node.
  assert.strictEqual(pickNode(5.5, 10, 1.5, 0, -1, 0, xs, ys, zs, 3), 1);
  assert.strictEqual(pickNode(9.4, 10, 1.4, 0, -1, 0, xs, ys, zs, 3), 2);
  assert.strictEqual(pickNode(30, 10, 30, 0, -1, 0, xs, ys, zs, 3), -1);
  // Two nodes under the same ray: the nearer to the eye wins a tie.
  assert.strictEqual(pickNode(3, 10, 3, 0, -1, 0, [3, 3], [0, 4], [3, 3], 2), 1);
  assert.strictEqual(nearestNode(5, 2, xs, zs, 3), 1);
  assert.strictEqual(nearestNode(5, 2, xs, zs, 3, (i) => i !== 1), 0);
  assert.strictEqual(nearestNode(5, 2, xs, zs, 0), -1);
});

test('the camera follows with a smooth, frame-rate independent glide', async () => {
  const { followStep, glideFactor } = await built('src/school/hero-logic.js');
  const run = (dt, seconds) => {
    const cam = { x: 0, y: 0, z: 0 };
    const goal = { x: 10, y: 2, z: -6 };
    for (let i = 0, n = Math.round(seconds / dt); i < n; i++) followStep(cam, goal, dt, 3.2);
    return cam;
  };
  const a = run(1 / 30, 1), b = run(1 / 120, 1);
  assert.ok(Math.abs(a.x - b.x) < 1e-6, 'the same after one second at 30 and at 120 frames a second');
  assert.ok(a.x > 9 && a.x < 10);
  const done = run(1 / 60, 6);
  assert.ok(Math.abs(done.x - 10) < 0.01 && Math.abs(done.z + 6) < 0.01);
  const cam = { x: 0, y: 0, z: 0 };
  assert.strictEqual(followStep(cam, { x: 0, y: 0, z: 0 }, 0.016), false);
  assert.ok(glideFactor(3, 0) === 0 && glideFactor(3, 100) > 0.999);
});

test('the learner is placed again where it was left, and a bad record is ignored', async () => {
  const { readHero, writeHero, HERO_KEY } = await built('src/school/hero-logic.js');
  assert.strictEqual(HERO_KEY, 'lc:school:hero');
  const mem = new Map();
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) };
  assert.strictEqual(readHero(store), null);
  assert.strictEqual(readHero(null), null);
  writeHero(store, { x: 37.456, z: 26.5, follow: true });
  assert.deepStrictEqual(readHero(store), { x: 37.46, z: 26.5, follow: true });
  for (const bad of ['', 'nope', '[]', '{"x":"a","z":1}', '{"x":-3,"z":1}', '{"x":1e9,"z":1}', 'null']) {
    mem.set(HERO_KEY, bad);
    assert.strictEqual(readHero(store), null, bad);
  }
  assert.doesNotThrow(() => writeHero({ getItem: () => null, setItem: () => { throw new Error('full'); } }, { x: 1, z: 1, follow: false }));
});

test('the stat radar draws one point for every stat and stays inside its circle', async () => {
  const { radarPoints, radarAxis } = await built('src/school/hero-logic.js');
  const pts = radarPoints([1, 2, 3, 4, 5, 6, 7, 8], 8, 100, 100, 50).split(' ');
  assert.strictEqual(pts.length, 8);
  for (const p of pts) {
    const [x, y] = p.split(',').map(Number);
    assert.ok(Math.hypot(x - 100, y - 100) <= 50.5, p);
  }
  // Axis 0 points up; a value over the maximum is clamped.
  const [ax, ay] = radarAxis(0, 8, 100, 100, 50);
  assert.ok(Math.abs(ax - 100) < 1e-9 && Math.abs(ay - 50) < 1e-9);
  const big = radarPoints([99, 0, 0, 0], 8, 0, 0, 10).split(' ')[0].split(',').map(Number);
  assert.ok(Math.hypot(big[0], big[1]) <= 10.01);
});

test('the learner outcome tells a fresh skill from a repeat, and the school mastery bar follows the skills', async () => {
  const progress = await built('src/ui/school/progress.js');
  const { SCHOOLS } = await built('src/school/schools.js');
  const school = SCHOOLS.find((s) => s.skills.length >= 2);
  const k = school.skills[0];
  const p = {};
  assert.strictEqual(progress.schoolMastery(p, school), 0);
  const first = progress.learnOutcome(p, k);
  assert.strictEqual(first.fresh, true);
  progress.markDone(p, k);
  assert.strictEqual(progress.learnOutcome(p, k).fresh, false);
  const one = progress.schoolMastery(p, school);
  assert.ok(one > 0 && one < 100);
  for (const s of school.skills) progress.markDone(p, s);
  assert.strictEqual(progress.schoolMastery(p, school), 100);
  progress.recordMiss(p, k);
  progress.recordMiss(p, k);
  assert.ok(progress.schoolMastery(p, school) < 100 && progress.schoolMastery(p, school) >= 75);
});

test('piano-rhythm makes one AudioContext for the page, however often it is replayed', () => {
  const src = fs.readFileSync(path.join(repo, 'school-city', 'src/ui/school/activities/kinds/piano-rhythm.js'), 'utf8');
  assert.strictEqual((src.match(/new Ctor\(\)/g) ?? []).length, 1, 'one construction');
  assert.ok(/let sharedAudio/.test(src), 'held at module level, not in mount');
});

test('the radar offers only stats some skill can raise, and the chime resumes a suspended context', async () => {
  const gear = await built('src/school/gear.js');
  const stats = gear.earnableStats();
  assert.ok(!stats.includes('collaboration'), 'no skill trains Teamwork yet');
  for (const k of gear.ALL_SKILLS) assert.ok(stats.includes(gear.deriveGear(k).stat));
  const hero = fs.readFileSync(path.join(repo, 'school-city', 'src/ui/school/hero/hero.js'), 'utf8');
  assert.ok(/state === 'suspended'/.test(hero) && /resume/.test(hero));
});
