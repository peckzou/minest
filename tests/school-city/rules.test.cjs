'use strict';
// The School City on Little City: the school rules, the data, the preset town, the panel, the portal entry.
// Runs the built modules in school-city/ (node tools/little-city/build-static.mjs first).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

test('the school rules exist, are unique and have the rule shape', async () => {
  const { allRules } = await built('src/resolve/engine/discover.js');
  const rules = allRules();
  const ids = rules.map((r) => r.id);
  assert.strictEqual(new Set(ids).size, ids.length, 'rule ids are unique');
  for (const id of ['R-S01.university', 'R-S02.high-school', 'R-S03.primary-school', 'R-S04.kindergarten', 'S10.school-fronts']) {
    const r = rules.find((x) => x.id === id);
    assert.ok(r, id);
    assert.strictEqual(typeof r.find, 'function', id);
    assert.strictEqual(typeof r.apply, 'function', id);
    assert.ok(r.part === 'roles' || r.part === 'joinery', id);
    assert.ok(Number.isFinite(r.priority), id);
  }
});

test('the data has 73 schools; every skill is an interactive activity of a registered kind', async () => {
  const { SCHOOLS } = await built('src/school/schools.js');
  const { getKind } = await built('src/ui/school/activities/index.js');
  assert.strictEqual(SCHOOLS.length, 73);
  const ofKind = (k) => SCHOOLS.filter((s) => s.kind === k).length;
  assert.strictEqual(ofKind('university'), 40);
  assert.strictEqual(ofKind('high-school'), 15);
  assert.strictEqual(ofKind('primary-school'), 15);
  assert.strictEqual(new Set(SCHOOLS.map((s) => s.id)).size, 73);
  const skills = SCHOOLS.flatMap((s) => s.skills);
  assert.ok(skills.length >= 140, `skills: ${skills.length}`);
  for (const s of SCHOOLS) assert.ok(s.skills.length >= 1, `${s.id} has no skill`);
  assert.strictEqual(new Set(skills.map((k) => k.id)).size, skills.length);
  for (const k of skills) {
    for (const f of ['id', 'name', 'icon', 'lesson']) assert.ok(typeof k[f] === 'string' && k[f].length > 0, `${k.id} ${f}`);
    assert.ok(k.activity && typeof k.activity.kind === 'string', k.id);
    assert.ok(!('quiz' in k), `${k.id} still has a quiz`);
    const kind = getKind(k.activity.kind);
    assert.ok(kind, `${k.id}: kind ${k.activity.kind} is not registered`);
    assert.strictEqual(kind.validate(k.activity), null, k.id);
  }
  const kinds = new Set(SCHOOLS.map((s) => s.kind));
  for (const k of ['university', 'high-school', 'primary-school', 'kindergarten', 'chapel', 'lighthouse']) assert.ok(kinds.has(k), k);
  for (const id of ['mit', 'harvard', 'oxford', 'cambridge', 'stanford', 'tsinghua', 'pku']) assert.ok(SCHOOLS.some((s) => s.id === id && s.kind === 'university'), id);
});

test('the school-city scenario is discovered and its town has every school role', async () => {
  const { findScenario } = await built('src/scenario/discover.js');
  const { resolveScenario } = await built('src/scenario/scenario.js');
  const s = findScenario('school-city');
  assert.ok(s, 'scenario discovered');
  const r = resolveScenario(s);
  const count = (role) => [...r.shape.roles.values()].filter((v) => v.role === role).length;
  assert.strictEqual(count('university'), 40);
  assert.strictEqual(count('high-school'), 15);
  assert.strictEqual(count('primary-school'), 15);
  assert.strictEqual(count('kindergarten'), 1);
  assert.ok(count('chapel') >= 1);
  assert.ok(count('lighthouse') >= 1);
  assert.strictEqual(r.shape.world.seed, 100);
});

test('every school has its own building: slots are on the island, apart, and match the resolved roles', async () => {
  const { SCHOOLS } = await built('src/school/schools.js');
  const town = await built('src/school/school-town.js');
  const { findScenario } = await built('src/scenario/discover.js');
  const { resolveScenario } = await built('src/scenario/scenario.js');
  const r = resolveScenario(findScenario('school-city'));
  const seen = new Set();
  // the island with the town's own land edits (the water in the town's footprint rises to shore level)
  const { islandOf } = await built('src/terrain/land.js');
  const ground = islandOf(r.world, r.terrain);
  const { SIZE_X } = await built('src/core/grid.js');
  for (const s of SCHOOLS) {
    const slot = town.slotOf(s);
    assert.ok(slot, s.id + ' has a slot');
    const k = slot.x + ',' + slot.z;
    assert.ok(!seen.has(k), s.id + ' has its own slot');
    seen.add(k);
    // the ground under the building is land
    for (let dx = 0; dx < slot.w; dx++) for (let dz = 0; dz < slot.d; dz++) {
      assert.strictEqual(ground.height[slot.x + dx + (slot.z + dz) * SIZE_X] >= 1, true, s.id + ' stands on land');
    }
  }
  assert.strictEqual(seen.size, 73);
  // the building at each slot has the role of the school's kind
  const roleOfKind = { university: 'university', 'high-school': 'high-school', 'primary-school': 'primary-school', kindergarten: 'kindergarten', chapel: 'chapel', lighthouse: 'lighthouse' };
  const at = new Map();
  for (const [id, v] of r.shape.roles) at.set(id, v);
  const cellsOf = (slot) => { const out = []; for (let dx = 0; dx < slot.w; dx++) for (let dz = 0; dz < slot.d; dz++) out.push([slot.x + dx, slot.z + dz]); return out; };
  const { keyX, keyZ } = await built('src/core/grid.js');
  let matched = 0;
  for (const s of SCHOOLS) {
    const slot = town.slotOf(s);
    const cells = new Set(cellsOf(slot).map(([x, z]) => x + ',' + z));
    const hit = [...r.shape.structures.values()].find((st) => st.cells.some((c) => cells.has(keyX(c) + ',' + keyZ(c))) && r.shape.roles.get(st.id)?.role === roleOfKind[s.kind]);
    if (hit) matched++;
  }
  assert.strictEqual(matched, 73, 'every school slot holds a building with that school kind role');
});

test('the town has room: 6-column gaps, 4 across the malls (at least 4), slots inside the block and the island, 3 times the room a school had', async () => {
  const { SCHOOLS } = await built('src/school/schools.js');
  const town = await built('src/school/school-town.js');
  const slots = SCHOOLS.map((s) => ({ s, slot: town.slotOf(s) }));
  const gap = (a, b) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.z - (a.z + a.d), a.z - (b.z + b.d));
  const k12 = (s) => ['high-school', 'primary-school'].includes(s.kind);
  let least = Infinity;
  for (let i = 0; i < slots.length; i++) {
    const a = slots[i].slot;
    const A = town.TOWN_AREA;
    assert.ok(a.x >= A.x0 && a.x + a.w - 1 <= A.x1 && a.z >= A.z0 && a.z + a.d - 1 <= A.z1, slots[i].s.id + ' is inside the town block');
    for (let j = i + 1; j < slots.length; j++) {
      const g = gap(a, slots[j].slot);
      least = Math.min(least, g);
      // 6 columns is the promise; only a high school or primary school facing another across a mall has 4
      if (g < 6) assert.ok(k12(slots[i].s) && k12(slots[j].s) && g === 4, `${slots[i].s.id} and ${slots[j].s.id} are ${g} apart`);
    }
  }
  assert.ok(least >= town.MIN_GAP, `the least gap between two buildings is ${least}`);
  // the chapel's tower is part of the chapel's building: it keeps the gap to every other school too
  const t = { x: town.CHAPEL_TOWER.x, z: town.CHAPEL_TOWER.z, w: 1, d: 1 };
  for (const { s, slot } of slots) if (s.kind !== 'chapel') assert.ok(gap(t, slot) >= town.MIN_GAP, s.id + ' is clear of the tower');
  const A = town.TOWN_AREA;
  const perSchool = ((A.x1 - A.x0 + 1) * (A.z1 - A.z0 + 1)) / 73;
  assert.ok(perSchool >= 3 * town.OLD_COLUMNS_PER_SCHOOL, `columns of town block per school: ${perSchool}`);
  // the avenue and the main street lie in the block, where the hero starts
  assert.ok(A.x0 < town.AVENUE_X && town.AVENUE_X < A.x1 && A.z0 < town.MAIN_STREET_Z && town.MAIN_STREET_Z < A.z1);
});

test('progress: tries are counted, solved skills are kept and scored', async () => {
  const { SCHOOLS } = await built('src/school/schools.js');
  const p = await built('src/ui/school/progress.js');
  const data = new Map();
  const store = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const a = p.readProgress(store);
  const k = SCHOOLS.flatMap((s) => s.skills)[0];
  p.recordMiss(a, k);
  assert.strictEqual(p.learned(a, k), false);
  p.markDone(a, k);
  p.writeProgress(store, a);
  assert.ok(data.has('lc:school:v2'));
  const back = p.readProgress(store);
  assert.deepStrictEqual(back[k.id], { done: true, tries: 1 });
  assert.strictEqual(p.learned(back, k), true);
  const total = SCHOOLS.reduce((n, s) => n + s.skills.length, 0);
  assert.deepStrictEqual(p.totalProgress(back), { done: 1, total });
  data.clear();
  data.set('lc:school', JSON.stringify({ [k.id]: [1, 1] }));
  assert.deepStrictEqual(p.readProgress(store), {});
});

test('the panel and the default town are wired into the built page', () => {
  const main = fs.readFileSync(path.join(repo, 'school-city/src/app/main.js'), 'utf8');
  assert.match(main, /mountSchoolPanel\(ui\.el, consoleMode \?/);   // in My World (City mode) the answers are Minest's
  assert.match(main, /school-city\.scenario/);
  assert.ok(fs.existsSync(path.join(repo, 'school-city/src/ui/school/school-panel.css')));
});

test('English unless the player chose: the browser languages are not asked', () => {
  const main = fs.readFileSync(path.join(repo, 'little-city/src/app/main.ts'), 'utf8');
  assert.ok(!/navigator\.languages?/.test(main));
  assert.ok(!/navigator\.languages?/.test(fs.readFileSync(path.join(repo, 'little-city/index.html'), 'utf8')));
});

test('the licence notice and the 中文 / EN key are in the skills panel', () => {
  const panel = fs.readFileSync(path.join(repo, 'school-city/src/ui/school/school-panel.js'), 'utf8');
  assert.match(panel, /LICENSE\.txt/);
  assert.match(panel, /school-lang/);
  assert.ok(fs.existsSync(path.join(repo, 'school-city/LICENSE.txt')));
});

test('in My World the town hides its own tray and pill: those rules stand at the top level of the stylesheet', () => {
  const css = fs.readFileSync(path.join(repo, 'little-city/src/ui/school/school-panel.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const at = css.indexOf('.lc-console .lc-tray'); assert.ok(at > 0);
  let depth = 0; for (const ch of css.slice(0, at)) depth += ch === '{' ? 1 : ch === '}' ? -1 : 0;
  assert.strictEqual(depth, 0, 'inside a block (an @media?)');
  assert.strictEqual([...css].reduce((d, ch) => d + (ch === '{') - (ch === '}'), 0), 0, 'braces balance');
});

test('Spatial Home portal lists the school city', () => {
  const entry = fs.readFileSync(path.join(repo, 'my-world-interiors/entry.js'), 'utf8');
  assert.match(entry, /'school-city':\{[^}]*school-city\/index\.html/);
});

test('exactly 5 real Chinese schools remain and the replaced ones are gone', async () => {
  const { SCHOOLS } = await built('src/school/schools.js');
  const { SKILLS_BY_SCHOOL } = await built('src/school/skills/index.js');
  const ids = new Set(SCHOOLS.map((s) => s.id));
  const removed = ['fudan', 'zju', 'sjtu', 'ustc', 'hku', 'cuhk', 'hkust', 'thufz', 'shs', 'nankai', 'yali', 'cd7', 'szms', 'pkufx', 'rdfx', 'bsdsx', 'shijia', 'jingshan', 'nsfx'];
  for (const id of removed) {
    assert.ok(!ids.has(id), `${id} is still a school`);
    assert.ok(!(id in SKILLS_BY_SCHOOL), `${id} still has skills`);
  }
  // The generic extras (kindergarten, music school, sea school) are not real Chinese schools; the rest are, if the Chinese name is not a transliteration.
  const chinese = ['tsinghua', 'pku', 'rdfz', 'bj4', 'thufx'];
  for (const id of chinese) assert.ok(ids.has(id), id);
  const real = SCHOOLS.filter((s) => !['kinder', 'music', 'sea'].includes(s.id) && /China|Chinese|Beijing|Shanghai|Tsinghua|Peking|Hong Kong|Shenzhen|Tianjin|Chengdu|Nanjing|Zhejiang/.test(s.en));
  assert.deepStrictEqual(real.map((s) => s.id).sort(), [...chinese].sort());
  for (const id of ['duke', 'northwestern', 'cmu', 'brown', 'dartmouth', 'rice', 'vanderbilt', 'andover', 'blatin', 'tjhsst', 'bxsci', 'lowell', 'lakeside', 'mather', 'parker', 'lrsh', 'ethical', 'hunter', 'gfs']) assert.ok(ids.has(id), id);
});
