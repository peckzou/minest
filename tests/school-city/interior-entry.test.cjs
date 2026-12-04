'use strict';
// Walking into a school from the School City: little-city/src/school/interiors.ts (which schools, the page's address,
// the message check, where one stands) and its wiring (src/ui/school/interior.ts, the school sheet, app/main.ts).
// Runs the built modules: build first (node tools/little-city/build-static.mjs).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);
const src = (p) => fs.readFileSync(path.join(repo, 'little-city/src', p), 'utf8');
const Plan = require('../../school-interiors/plan.js');

test('only Mather can be walked into for now; every id is a school with a building and an interior page entry', async () => {
  const I = await built('src/school/interiors.js');
  const { SCHOOL_BY_ID } = await built('src/school/schools.js');
  const { slotOf } = await built('src/school/school-town.js');
  assert.deepStrictEqual([...I.INTERIORS], ['mather']);
  for (const id of I.INTERIORS) {
    const s = SCHOOL_BY_ID.get(id);
    assert.ok(s, id);
    assert.ok(slotOf(s), `${id} has a building in the town`);
    assert.ok(Plan.INTERIORS.includes(id), `${id} is listed in school-interiors/plan.js INTERIORS`);
    assert.ok(Plan.sceneFile(id), `${id} has a scene file in plan.js`);
    assert.ok(I.hasInterior(id));
  }
  for (const id of ['harvard', 'lrchs', 'demo', 'kinder', '__proto__']) assert.ok(!I.hasInterior(id), id);
});

test('the page sits beside school-city/ and is offered only over http(s)', async () => {
  const I = await built('src/school/interiors.js');
  const at = (base, id = 'mather', lang = 'zh') => I.interiorUrl(id, lang, base);
  assert.strictEqual(at('https://minest-app.vercel.app/school-city/index.html?lang=en#x'), 'https://minest-app.vercel.app/school-interiors/index.html?school=mather&lang=zh');
  assert.strictEqual(at('http://localhost:8123/school-city/', 'mather', 'en'), 'http://localhost:8123/school-interiors/index.html?school=mather&lang=en');
  assert.strictEqual(at('file:///var/app/web/school-city/index.html'), null, 'file:// has an opaque origin: no way back from the frame');
  assert.strictEqual(at('https://minest-app.vercel.app/school-city/index.html', 'harvard'), null, 'not enabled yet');
  assert.strictEqual(at('not a url'), null);
});

test('a message counts only from the open frame, at this origin, of the interiors type, for the open school', async () => {
  const I = await built('src/school/interiors.js');
  const frame = {};
  const O = 'https://minest-app.vercel.app';
  const ok = { origin: O, source: frame, data: { type: 'minest-interior', op: 'skill', school: 'mather', skill: 'mather-apples' } };
  assert.deepStrictEqual(I.interiorMessage(ok, frame, O, 'mather'), { op: 'skill', school: 'mather', skill: 'mather-apples' });
  assert.strictEqual(I.interiorMessage({ ...ok, data: { ...ok.data, op: 'leave' } }, frame, O, 'mather').op, 'leave');
  const no = (e, f = frame, o = O, s = 'mather') => assert.strictEqual(I.interiorMessage(e, f, o, s), null);
  no({ ...ok, source: {} }); // another window
  no(ok, null); // no frame open
  no({ ...ok, origin: 'https://evil.example' });
  no({ ...ok, origin: 'null' }, frame, 'null'); // opaque origins never match
  no({ ...ok, data: { ...ok.data, type: 'minest-room' } });
  no({ ...ok, data: { ...ok.data, school: 'harvard' } });
  no({ ...ok, data: { ...ok.data, op: 'eval' } });
  no({ ...ok, data: 'leave' });
  no({ ...ok, data: null });
  // only the known string fields are carried over
  const extra = I.interiorMessage({ ...ok, data: { ...ok.data, skill: 3, html: '<b>' } }, frame, O, 'mather');
  assert.deepStrictEqual(extra, { op: 'skill', school: 'mather' });
});

test('coming out, the learner stands just outside the school, on its walk side', async () => {
  const I = await built('src/school/interiors.js');
  const { SCHOOL_BY_ID } = await built('src/school/schools.js');
  const { slotOf } = await built('src/school/school-town.js');
  const slot = slotOf(SCHOOL_BY_ID.get('mather'));
  const f = I.frontOf(slot);
  assert.ok(f.x > slot.x && f.x < slot.x + slot.w);
  const outside = f.z < slot.z || f.z >= slot.z + slot.d;
  assert.ok(outside, 'not inside the footprint');
  if (slot.yard === 'S') assert.strictEqual(f.z, slot.z - 1, 'a yard-S school faces north, onto its walk');
  assert.deepStrictEqual(I.frontOf({ x: 0, z: 10, w: 4, d: 4, door: 'N' }), { x: 2, z: 9 });
  assert.deepStrictEqual(I.frontOf({ x: 0, z: 10, w: 4, d: 4, door: 'S' }), { x: 2, z: 14 });
  assert.deepStrictEqual(I.frontOf({ x: 0, z: 10, w: 4, d: 4 }), { x: 2, z: 15 });
});

test('the wiring: bubble + sheet header open a full-screen frame; the town rests; leave/Escape/✕ close; not in the console', () => {
  const main = src('app/main.ts');
  assert.match(main, /const interior: Interior \| null = consoleMode \? null : mountInterior\(/, 'not in My World\'s console');
  assert.match(main, /interior\?\.frame\(\);/, 'the bubble follows the learner each frame');
  assert.match(main, /covered: \(\) => schools\.isOpen \|\| heroPanel\.isOpen \|\| interior\?\.isOpen === true/, 'the story stays quiet under the frame');
  assert.match(main, /enterInterior: \(s\) => void interior\?\.open\(s\)/);
  assert.match(main, /skill: \(s, k\) => schools\.play\(s, k\)/, 'a skill from inside opens in the school sheet');
  assert.match(main, /\n\s+rest,\n/, 'the frame loop rests while it is up');

  const ui = src('ui/school/interior.ts');
  assert.match(ui, /deps\.rest\.on = true/);
  assert.match(ui, /deps\.rest\.on = restWas/);
  assert.match(ui, /interiorMessage\(e, frame\.contentWindow, location\.origin, openId\)/, 'origin and source are checked');
  assert.match(ui, /m\.op === 'leave'\) api\.close\(\)/);
  assert.match(ui, /e\.key !== 'Escape'/);
  assert.match(ui, /frameWin\?\.addEventListener\('keydown', onFrameKey\)/, 'Escape inside the frame too');
  assert.match(ui, /!e\.defaultPrevented/, 'the interior uses Escape first (closing a card)');
  assert.match(ui, /op: 'close'/, 'the frame is told before it goes');
  assert.match(ui, /deps\.hero\.placeAt\(f\.x, f\.z\)/, 'back at the school');
  assert.match(ui, /to\?\.focus\(/, 'focus restored');
  assert.ok(!/postMessage\([^)]*'\*'\)/.test(ui), 'never posts to any origin');

  const panel = src('ui/school/school-panel.ts');
  assert.match(panel, /\[heading, sub\]\), enterBtn, upBtn, closeBtn\]/, '🚪 sits in the school sheet\'s header');
  assert.match(panel, /enter: \{ zh: '走进学校', en: 'Go inside' \}/);
  assert.match(panel, /hooks\?\.enterInterior && hooks\.canEnter\?\.\(s\)/, 'only for a school that can be walked into');

  const I = src('school/interiors.ts');
  assert.match(I, /'\.\.\/school-interiors\/index\.html'/, 'the address is a literal (the offline manifest finds files by references)');
  const bundle = fs.readFileSync(path.join(repo, 'school-city/assets/main.js'), 'utf8');
  assert.ok(bundle.includes('../school-interiors/index.html'), 'built into the page');
});
