'use strict';
// 技能卡 (little-city/src/ui/school/cards/art.ts): every skill has its own animated card art, drawn from its real activity.
// Runs the built modules: build first (node tools/little-city/build-static.mjs).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

async function load() {
  const A = await built('src/ui/school/cards/art.js');
  const S = await built('src/school/skill-system.js');
  return { A, S };
}

test('every kind a skill uses has its own card motif', async () => {
  const { A, S } = await load();
  const missing = new Set();
  for (const { skill } of S.ALL_SKILLS) {
    const k = A.artSpec(skill.activity).kind;
    if (!A.ART_KINDS.includes(k)) missing.add(`${k} (${skill.id})`);
  }
  assert.deepStrictEqual([...missing], []);
});

test('every skill draws its art without falling back, with clean numbers and a loop', async () => {
  const { A, S } = await load();
  const bad = [];
  for (const { skill } of S.ALL_SKILLS) {
    for (const lang of ['zh', 'en']) {
      const a = A.artOf(skill, '#6d8ccf', lang);
      const why = [];
      if (/NaN|undefined|Infinity|\[object /.test(a.svg)) why.push('bad value');
      if (a.body.startsWith('<text x="80" y="74" text-anchor="middle" font-size="44">')) why.push('fell back to the emoji');
      if (!(a.T > 0) || !(a.poster >= 0 && a.poster <= a.T)) why.push(`loop T=${a.T} poster=${a.poster}`);
      if (!/<animate/.test(a.body)) why.push('does not move');
      if ((a.svg.match(/<svg/g) || []).length !== 1 || !a.svg.endsWith('</svg>')) why.push('not one svg');
      if (why.length) bad.push(`${skill.id} ${lang}: ${why.join(', ')}`);
    }
  }
  assert.deepStrictEqual(bad, []);
});

test('the art is the same each time for a skill (seeded), and different skills look different', async () => {
  const { A, S } = await load();
  const [a, b] = S.ALL_SKILLS;
  assert.strictEqual(A.artOf(a.skill, '#e56b58', 'zh').svg, A.artOf(a.skill, '#e56b58', 'zh').svg);
  const all = new Set(S.ALL_SKILLS.map(({ skill }) => A.artOf(skill, '#e56b58', 'zh').body));
  assert.ok(all.size >= S.ALL_SKILLS.length * 0.95, `${all.size} distinct of ${S.ALL_SKILLS.length}`);
  assert.notStrictEqual(A.artOf(a.skill, '#e56b58', 'zh').body, A.artOf(b.skill, '#e56b58', 'zh').body);
});
