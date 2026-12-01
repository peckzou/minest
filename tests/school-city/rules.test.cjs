'use strict';
// The School City on Little City: the school rules, the data, the preset town, the panel, the portal entry.
// Runs the unbundled modules (build-static.mjs --modules) from a temporary folder.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-rules-'));
test.after(() => fs.rmSync(out, { recursive: true, force: true }));
test.before(() => {
  const res = spawnSync(process.execPath, ['--no-warnings', path.join(repo, 'tools/little-city/build-static.mjs'), '--modules', '--out', out], { encoding: 'utf8' });
  assert.strictEqual(res.status, 0, res.stderr);
  fs.writeFileSync(path.join(out, 'package.json'), '{"type":"module"}\n');
});
const built = (p) => import(pathToFileURL(path.join(out, p)).href);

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

test('the data has 12 schools and 36 skills with 2 questions each', async () => {
  const { SCHOOLS } = await built('src/school/schools.js');
  assert.strictEqual(SCHOOLS.length, 12);
  const skills = SCHOOLS.flatMap((s) => s.skills);
  assert.strictEqual(skills.length, 36);
  assert.strictEqual(new Set(skills.map((k) => k.id)).size, 36);
  for (const k of skills) {
    assert.strictEqual(k.quiz.length, 2, k.id);
    for (const q of k.quiz) {
      assert.strictEqual(q.options.length, 4, k.id);
      assert.strictEqual(new Set(q.options).size, 4, k.id);
      assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < 4, k.id);
    }
  }
  const kinds = new Set(SCHOOLS.map((s) => s.kind));
  for (const k of ['university', 'high-school', 'primary-school', 'kindergarten', 'chapel', 'lighthouse']) assert.ok(kinds.has(k), k);
  for (const id of ['mit', 'harvard', 'oxford', 'cambridge', 'stanford', 'tsinghua', 'pku']) assert.ok(SCHOOLS.some((s) => s.id === id && s.kind === 'university'), id);
  const first = skills.flatMap((k) => k.quiz).filter((q) => q.a === 0).length;
  assert.ok(first < 72, 'right answers are not all the first option');
});

test('every school has English words: same skills, same options, no Chinese left but quoted characters', async () => {
  const { SCHOOLS } = await built('src/school/schools.js');
  const { EN, schoolsIn } = await built('src/school/schools.en.js');
  assert.strictEqual(schoolsIn('zh'), SCHOOLS);
  assert.deepStrictEqual(Object.keys(EN), SCHOOLS.map((s) => s.id));
  const en = schoolsIn('en');
  SCHOOLS.forEach((s, i) => {
    assert.deepStrictEqual(Object.keys(EN[s.id].skills), s.skills.map((k) => k.id), s.id);
    s.skills.forEach((k, j) => {
      const e = en[i].skills[j];
      assert.strictEqual(EN[s.id].skills[k.id].quiz.length, 2, k.id);
      e.quiz.forEach((q, n) => {
        assert.strictEqual(q.a, k.quiz[n].a, k.id);
        assert.strictEqual(new Set(q.options).size, 4, k.id);
        // answers that are numbers or symbols must be the same ones, in the same order
        k.quiz[n].options.forEach((o, m) => { if (/^[\d:−A-Z]+$/.test(o)) assert.strictEqual(q.options[m], o, `${k.id} ${m}`); });
        assert.ok(!/[\u4e00-\u9fff]/.test(q.options.join('')), k.id);
      });
      assert.ok(!/[\u4e00-\u9fff]/.test(e.name), k.id);
    });
    assert.ok(!/[\u4e00-\u9fff]/.test(en[i].name + en[i].motto + en[i].build), s.id);
  });
});

test('English unless the player chose: the browser languages are not asked', () => {
  const main = fs.readFileSync(path.join(repo, 'little-city/src/app/main.ts'), 'utf8');
  assert.ok(!/navigator\.languages?/.test(main));
  assert.ok(!/navigator\.languages?/.test(fs.readFileSync(path.join(repo, 'little-city/index.html'), 'utf8')));
});

test('the school-city scenario is discovered and its town has every school role', async () => {
  const { findScenario } = await built('src/scenario/discover.js');
  const { resolveScenario } = await built('src/scenario/scenario.js');
  const s = findScenario('school-city');
  assert.ok(s, 'scenario discovered');
  const r = resolveScenario(s);
  const count = (role) => [...r.shape.roles.values()].filter((v) => v.role === role).length;
  assert.strictEqual(count('university'), 4);
  assert.strictEqual(count('high-school'), 1);
  assert.strictEqual(count('primary-school'), 1);
  assert.strictEqual(count('kindergarten'), 1);
  assert.ok(count('chapel') >= 1);
  assert.ok(count('lighthouse') >= 1);
  assert.strictEqual(r.shape.world.seed, 100);
});

test('progress: answers are kept and scored', async () => {
  const { SCHOOLS } = await built('src/school/schools.js');
  const p = await built('src/ui/school/progress.js');
  const data = new Map();
  const store = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const a = p.readAnswers(store);
  const k = SCHOOLS[0].skills[0];
  assert.strictEqual(p.answer(a, k, 0, (k.quiz[0].a + 1) % 4), false);
  assert.strictEqual(p.answer(a, k, 0, k.quiz[0].a), true);
  assert.strictEqual(p.answer(a, k, 1, k.quiz[1].a), true);
  p.writeAnswers(store, a);
  assert.strictEqual(p.learned(p.readAnswers(store), k), true);
  assert.deepStrictEqual(p.totalProgress(p.readAnswers(store)), { done: 1, total: 36 });
});

test('the panel and the default town are wired into the built page', () => {
  const main = fs.readFileSync(path.join(out, 'src/app/main.js'), 'utf8');
  assert.match(main, /mountSchoolPanel\(ui\.el, \{\s*chooseLanguage\s*\}\)/);
  assert.match(main, /school-city\.scenario/);
  assert.ok(fs.existsSync(path.join(out, 'src/ui/school/school-panel.css')));
});

test('Spatial Home portal lists the school city', () => {
  const entry = fs.readFileSync(path.join(repo, 'my-world-interiors/entry.js'), 'utf8');
  assert.match(entry, /'school-city':\{[^}]*school-city\/index\.html/);
});
