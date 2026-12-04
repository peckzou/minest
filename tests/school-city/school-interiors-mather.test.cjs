'use strict';
// School City interiors — Mather School, the primary-school showcase (school-interiors/scenes/mather.js).
// The engine's own suite (school-interiors.test.cjs) checks every scene against the engine's rules; this file checks
// what the Mather plan (DOCS/school-interiors-mather.md) promises on top: one loop of six representative spaces, one way
// out, five bees, the room colours, the story, honest captions and the real Mather skill. Pure Node.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const repo = path.resolve(__dirname, '../..');
const P = require('../../school-interiors/plan.js');
const S = require('../../school-interiors/scenes/mather.js');
const read = (f) => fs.readFileSync(path.join(repo, f), 'utf8');
const sp = (id) => S.spaces.find((s) => s.id === id);
const items = (id) => P.expand(sp(id));

test('mather: the scene the School City opens, valid under the strict rules', () => {
  assert.strictEqual(S.id, 'mather'); assert.strictEqual(S.kind, 'primary');
  assert.ok(P.INTERIORS.includes('mather')); assert.strictEqual(P.sceneFile('mather'), 'scenes/mather.js');
  assert.deepStrictEqual(P.validate(S, { strict: true }), []);
  assert.deepStrictEqual(S.spawn, { space: 'front', x: 0, z: 5, face: 'N' });
});

test('mather: six representative spaces in one loop, every door linked, one way out (the yard gate)', () => {
  assert.deepStrictEqual(S.spaces.map((s) => s.id), ['front', 'entry', 'corridor', 'class', 'lib', 'aud']);
  for (const s of S.spaces) assert.strictEqual(s.representative, true, s.id + ' is representative');
  const doors = S.spaces.flatMap((s) => s.doors.map((d) => Object.assign({ key: s.id + ':' + d.id }, d)));
  assert.deepStrictEqual(doors.filter((d) => d.exit).map((d) => d.key), ['front:out']);
  assert.ok(!doors.some((d) => d.blocked || d.stairs), 'no blocked or fake doors');
  const linked = S.links.flat().sort(), rest = doors.filter((d) => !d.exit).map((d) => d.key).sort();
  assert.deepStrictEqual(linked, rest, 'every other door is linked exactly once');
  // no dead ends: every inside space has two or more ways on
  for (const s of S.spaces) if (s.id !== 'front') assert.ok(s.doors.length >= 2, s.id + ' has no dead end');
});

test('mather: walkable from the spawn to every door and every point of interest', () => {
  const g = {}; for (const s of S.spaces) g[s.id] = P.grid(s);
  for (const p of S.pois) {
    const st = P.standOf(g[p.space], p), d = Math.hypot(st.x - p.x, st.z - p.z);
    assert.ok(d <= 4, p.id + ' stand is within 4 m (' + d.toFixed(2) + ')');
  }
  const from = sp('front'), path0 = P.path(g.front, { x: S.spawn.x, z: S.spawn.z }, P.doorSpot(from, from.doors[0]));
  assert.ok(path0 && path0.length, 'spawn → the front door');
  // up the steps onto the stage (0.9 m) in the auditorium
  const top = P.path(g.aud, { x: 0, z: 2 }, { x: 0, z: -5 }); assert.ok(top && top.length, 'the stage top is reachable');
  assert.ok(Math.abs(P.heightAt(g.aud, { x: 0, z: -5 }) - 0.9) < 0.05, 'the stage stands 0.9 m');
});

test('mather: five Mather Bees, each says its line once; at most two reactive things a room', () => {
  const bees = S.spaces.flatMap((s) => P.expand(s).filter((i) => i.k === 'bee').map((i) => Object.assign({ space: s.id }, i)));
  assert.deepStrictEqual(bees.map((b) => b.space), ['front', 'corridor', 'class', 'lib', 'aud']);
  for (const b of bees) {
    const r = P.reactOf(b); assert.strictEqual(r.kind, 'bob'); assert.ok(r.say && /蜜蜂/.test(r.say.zh) && /Mather Bee/.test(r.say.en));
    assert.ok(typeof b.y === 'number' && b.y > 0.3, 'a bee sits on top of something');
  }
  for (const s of S.spaces) assert.ok(P.expand(s).filter((i) => P.reactOf(i)).length <= 2, s.id);
  assert.strictEqual(P.reactOf(items('lib').find((i) => i.k === 'globe')).kind, 'spin');
  const kit = read('school-interiors/kit.js'); assert.ok(/'bee': \(b\)/.test(kit), 'kit.js draws the bee');
});

test('mather: the room colours — each door sign and the mat in front of that door share the room\'s colour', () => {
  const LEM = '#f3db8e', MINT = '#b9dcbd', SKY = '#b7d2ea', PEACH = '#f6c48a';
  const colour = { class: LEM, lib: MINT, aud: SKY, corridor: PEACH };
  for (const [a, b] of S.links) for (const [here, there] of [[a, b], [b, a]]) {
    const [sid, did] = here.split(':'), to = there.split(':')[0]; if (sid === 'front' || sid === 'entry' || !colour[to]) continue;
    const s = sp(sid), d = s.doors.find((x) => x.id === did), spot = P.onWall(s, d.wall, d.at, 0);
    const sign = P.expand(s).find((i) => i.k === 'sign' && i.wall === d.wall && Math.abs(i.at - d.at) < 0.01);
    assert.ok(sign && sign.bg === colour[to], here + ' sign is ' + colour[to]);
    if (to === 'corridor') continue;   // the hallway's colour is on its signs; mats mark the three rooms
    const mat = P.expand(s).find((i) => i.k === 'rug' && i.color === colour[to] && Math.hypot(i.x - spot.x, i.z - spot.z) < 1);
    assert.ok(mat, here + ' has a ' + colour[to] + ' mat at its door');
  }
});

test('mather: the story — nine cards in walking order, sourced, bilingual, honest', () => {
  assert.deepStrictEqual(S.pois.map((p) => p.id), ['building-1905', 'founded-1639', 'richard-mather', 'one-room-1694', 'girls-1784', 'carpet-corner', 'school-library', 'auditorium-375', 'motto-bee']);
  const order = S.spaces.map((s) => s.id); let last = 0;
  for (const p of S.pois) { const i = order.indexOf(p.space); assert.ok(i >= last, p.id + ' follows the walk'); last = i; }
  const doc = read('DOCS/school-interiors-sources.md');
  for (const p of S.pois) for (const id of p.src) { assert.ok(S.sourceNames[id], id + ' has a short name'); assert.ok(new RegExp('\\*\\*' + id + '\\*\\*.*https?://').test(doc), id + ' in the sources doc'); }
  const txt = (id) => S.pois.find((p) => p.id === id).text;
  assert.ok(/常被称为/.test(txt('founded-1639').zh) && /often called/.test(txt('founded-1639').en), '"oldest" is hedged');
  assert.ok(/不是真的/.test(txt('founded-1639').zh) && /not a real one/.test(txt('founded-1639').en), 'the tablet is said to be drawn');
  assert.ok(/不是它真正的样子/.test(txt('building-1905').zh) && /not a copy/.test(txt('building-1905').en), 'the building is said to be drawn');
  assert.ok(/画出来的/.test(txt('auditorium-375').zh) && /drawn hall/.test(txt('auditorium-375').en), 'the hall is said to be drawn');
  assert.ok(!/\bhere\b|in its auditorium/.test(txt('auditorium-375').en) && !/在这里庆祝/.test(txt('auditorium-375').zh));
  assert.ok(/会堂山/.test(txt('building-1905').zh));
  for (const p of S.pois) if (p.src.includes('G')) assert.ok(/很多|常|Many|often/i.test(p.text.zh + p.text.en) || p.id === 'school-library', p.id + ' is general');
});

test('mather: an operating school — nothing real that is not public, nothing claimed that is not sourced', () => {
  const text = JSON.stringify(S);
  assert.ok(!P.SAFETY.test(text), String(text.match(P.SAFETY)));
  assert.ok(!/冥想屋山/.test(text), 'Meetinghouse Hill is 会堂山');
  assert.ok(!/office|buzzer|vestibule|exit sign|办公室|门铃/i.test(text));
  assert.ok(!/1798|\bK-?[05]\b|K0|enrol|Parish St|473/.test(text), 'no 1798 building, grade span, enrolment or address');
  for (const s of S.spaces) assert.ok(!P.expand(s).some((i) => i.k === 'frame' || i.k === 'statue'), s.id + ': no portrait of anyone');
  const buildings = items('front').filter((i) => i.k === 'building');
  assert.strictEqual(buildings.length, 1); assert.strictEqual(buildings[0].style, 'georgian'); assert.ok(!buildings[0].cupola && !buildings[0].chimneys);
  assert.strictEqual(S.pois.filter((p) => /flag/i.test(p.title.en + p.text.en)).length, 0, 'the flag is never captioned');
});

test('mather: the real Mather skill only — 找苹果 mather-apples, as the School City names it', () => {
  assert.deepStrictEqual(Object.keys(S.skillNames), ['mather-apples']);
  assert.deepStrictEqual(S.skillNames['mather-apples'], { zh: '找苹果', en: 'Find the apples' });
  assert.deepStrictEqual(S.pois.flatMap((p) => p.skills), ['mather-apples']);
  const us = read('little-city/src/school/skills/us.ts');
  assert.ok(/id: 'mather-apples', name: '找苹果'/.test(us), 'the skill exists in School City');
});
