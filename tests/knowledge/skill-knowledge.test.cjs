// School City skill cards as knowledge: the strand -> place table, school-city/skills.json (v2, written by
// tools/little-city/export-skills.mjs) and tools/knowledge/skill-knowledge.js (window.MinestSkillKnowledge).
// Compares against the built School City modules in school-city/src (stars: skill-system.js starsAll/starsOf).
//   node --test tests/knowledge/skill-knowledge.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const TAX = read('tools/compass/taxonomy.json').nodes;
const NODE = new Map(TAX.map((n) => [n.id, n]));
const PLACES = read('tools/knowledge/skill-places.json').strands;
const MODELS = new Map(read('tools/toolkit/data/models.json').models.map((m) => [m.id, m]));
const SKILLS_FILE = path.join(ROOT, 'school-city', 'skills.json');
const D = JSON.parse(fs.readFileSync(SKILLS_FILE, 'utf8'));
const K = require(path.join(ROOT, 'tools', 'knowledge', 'skill-knowledge.js'));
K.use(D);

const built = (p) => import(pathToFileURL(path.join(ROOT, 'school-city', 'src', 'school', p)).href);
let S, F, LS;
test.before(async () => { [S, F, LS] = await Promise.all([built('skill-system.js'), built('framework.js'), built('learner-sync.js')]); });

const related = (p, q) => p === q || q.startsWith(p + '.') || p.startsWith(q + '.');

test('every strand has one place, and every place is a taxonomy node', () => {
  const ids = F.STRANDS.map((s) => s.id);
  assert.equal(ids.length, 26);
  assert.deepEqual(Object.keys(PLACES).sort(), [...ids].sort());
  for (const id of ids) {
    const p = PLACES[id];
    assert.ok(NODE.has(p.place), `${id}: ${p.place} is not in tools/compass/taxonomy.json`);
    for (const r of p.related || []) assert.ok(NODE.has(r), `${id}: related ${r} is not in the taxonomy`);
    assert.ok(typeof p.why === 'string' && p.why.length > 20, `${id}: say why`);
  }
});

test('skills.json: v2, every skill of School City once, v1 fields kept, under 400 KB', () => {
  const size = fs.statSync(SKILLS_FILE).size;
  assert.ok(size < 400 * 1024, `skills.json is ${size} bytes`);
  assert.equal(D.v, 2);
  const ids = S.ALL_SKILLS.map((x) => x.skill.id);
  assert.deepEqual(D.skills.map((k) => k.id), ids);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(D.strands.length, F.STRANDS.length);
  assert.equal(D.domains.length, 7);
  for (const k of D.skills) {
    for (const f of ['id', 'zh', 'en', 'icon', 'school', 'd', 's', 'se']) assert.ok(typeof k[f] === 'string' && k[f], `${k.id}: v1 field ${f}`);
    const e = F.frameworkOf(k.id);
    assert.equal(k.st, e.strand); assert.equal(k.d, e.domain); assert.equal(k.g, e.gradeBand);
    assert.equal(k.place, PLACES[k.st].place);
    assert.ok(k.lz && k.le, `${k.id}: lesson zh + en`);
  }
  // the places carry their ancestors, so a page can show a path without the taxonomy
  for (const p of D.places) if (p.parent) assert.ok(D.places.some((q) => q.id === p.parent), `${p.id}: parent missing`);
});

test('every skill has 1-3 thinking models whose fits.places relate to its place (or a related place of its strand)', () => {
  for (const k of D.skills) {
    assert.ok(k.models.length >= 1 && k.models.length <= 3, `${k.id}: ${k.models.length} models`);
    const near = [k.place, ...(PLACES[k.st].related || [])];
    for (const id of k.models) {
      const m = MODELS.get(id);
      assert.ok(m, `${k.id}: model ${id} is not in models.json`);
      assert.ok(m.fits.places.some((p) => near.some((q) => related(p, q) || p.split('.')[0] === k.place.split('.')[0])), `${k.id}: ${id} does not fit ${k.place}`);
      assert.ok(D.models.some((x) => x.id === id && x.zh && x.en), `${id}: titles in skills.json`);
    }
    assert.deepEqual(K.modelsFor(k.id).map((m) => m.id), k.models);
  }
  // an exact model for the skill's own place always comes before one only above or below it
  const k = D.skills.find((x) => x.st === 'economics');
  assert.ok(MODELS.get(k.models[0]).fits.places.includes('society.economy'));
});

test('ladders: prev/next agree with skill-system neighbours(), and ladderOf() walks them', () => {
  for (const k of D.skills) {
    const n = S.neighbours(k.id);
    assert.equal(k.prev, n.prev ? n.prev.skill.id : null, `${k.id} prev`);
    assert.equal(k.next, n.next ? n.next.skill.id : null, `${k.id} next`);
    assert.equal(k.n, n.at);
    const l = K.ladderOf(k.id);
    assert.equal(l.at, n.at); assert.equal(l.of, n.of);
    assert.equal(l.prev ? l.prev.id : null, k.prev); assert.equal(l.next ? l.next.id : null, k.next);
    if (k.prev) assert.equal(K.skill(k.prev).next, k.id);
    const nb = K.neighbours(k.id);
    assert.equal(nb.below.length, n.at); assert.equal(nb.below.length + nb.above.length + 1, n.of);
    for (const x of nb.samePlace) assert.ok(x.place === k.place && x.st !== k.st);
  }
  for (const s of D.strands) assert.deepEqual(s.ladder, S.ladder(s.id).map((r) => r.skill.id));
});

test('thumbnails: one static SVG a skill, no animation left', () => {
  for (const k of D.skills) {
    const f = path.join(ROOT, 'school-city', k.th);
    assert.ok(fs.existsSync(f), `${k.th} missing`);
    const svg = fs.readFileSync(f, 'utf8');
    assert.ok(svg.startsWith('<svg') && svg.trim().endsWith('</svg>'), k.th);
    assert.ok(!/repeatCount="indefinite"/.test(svg), `${k.th} still animates`);
    assert.ok(!/font-family="[^"]*"[^ >\/]/.test(svg), `${k.th}: quotes inside font-family`);
  }
});

// a journey as School City keeps it, and the same thing as the 'uv:school:learner' bundle
const TYPES = ['skill.open', 'hint.open', 'activity.miss', 'activity.win', 'reflect', 'transfer.attempt', 'place.find', 'school.visit'];
const bundleOf = (events, p = {}) => ({ v: 1, j: events.map((e) => (e.data ? [e.t, TYPES.indexOf(e.type), e.skill || '', e.school || '', e.data] : [e.t, TYPES.indexOf(e.type), e.skill || '', e.school || ''])), p, f: [], c: null, ct: 0 });
const ev = (t, type, skill, data) => ({ id: t, t, type, skill, school: 'x', ...(data ? { data } : {}) });

test('evidence: stars equal skill-system starsAll/starsOf for crafted journeys', () => {
  const journeys = [
    [ev(1, 'activity.win', 'a', { firstTry: true, hinted: false, misses: 0, kind: 'k' })],                          // ★★★
    [ev(1, 'activity.win', 'a', { firstTry: false, hinted: false, misses: 2 })],                                   // ★★
    [ev(1, 'activity.win', 'a', { firstTry: true, hinted: true, misses: 0 })],                                     // ★
    [ev(1, 'activity.win', 'a', { hinted: true, misses: 1 }), ev(2, 'activity.win', 'a', { misses: 0 })],           // max
    [ev(1, 'activity.win', 'a', { misses: 0 }), ev(2, 'activity.win', 'a', { hinted: true, misses: 3 })],
    [ev(1, 'activity.win', 'a')],                                                                                  // no data: ★★
    [ev(1, 'activity.miss', 'a'), ev(2, 'hint.open', 'a'), ev(3, 'activity.win', 'b', { firstTry: true })],
    [ev(1, 'reflect', 'a', { step: 'x', text: 'hard' })],
    [],
  ];
  const ids = ['a', 'b', 'c'];
  for (const events of journeys) {
    for (const p of [{}, { a: { done: true, tries: 2 } }, { c: { done: true, tries: 0 }, a: { done: false, tries: 5 } }]) {
      const map = S.starsAll({ v: 1, next: events.length + 1, events });
      const b = bundleOf(events, p);
      // through learner-sync's own reader too: what is stored is what readBundle accepts
      for (const bundle of [b, LS.readBundle(JSON.stringify(b)), JSON.stringify(b)]) {
        const all = K.collected(bundle);
        for (const id of ids) {
          const want = S.starsOf(map, id, !!(p[id] && p[id].done));
          assert.equal(K.evidenceOf(id, bundle).stars, want, `${id} in ${JSON.stringify(events)} with ${JSON.stringify(p)}`);
          assert.equal(all[id] ? all[id].stars : 0, want);
        }
      }
    }
  }
});

test('evidence: wins, first try, last win, reflections; City answers count as learned; nothing is written', () => {
  const events = [
    ev(10, 'activity.miss', 'gfs-flower'),
    ev(20, 'activity.win', 'gfs-flower', { firstTry: false, hinted: true, misses: 1 }),
    ev(30, 'reflect', 'gfs-flower', { step: 'drag', text: '  先找花瓣  ' }),
    ev(40, 'activity.win', 'gfs-flower', { firstTry: true, hinted: false, misses: 0 }),
    ev(50, 'reflect', 'gfs-flower', { step: 'x', text: '' }),
    ev(60, 'activity.win', 'mit-ohm', { misses: 2 }),
  ];
  const b = bundleOf(events, { 'gfs-flower': { done: true, tries: 3 } });
  const before = JSON.stringify(b);
  const e = K.evidenceOf('gfs-flower', b);
  assert.deepEqual(e, { id: 'gfs-flower', available: true, stars: 3, wins: 2, firstTry: true, alone: true, lastWin: 40, learned: true, tries: 3, reflections: ['先找花瓣'] });
  assert.equal(JSON.stringify(b), before, 'the bundle is not changed');
  const city = JSON.stringify({ 'kin-chicks': { done: true, tries: 1 } });
  assert.deepEqual(K.evidenceOf('kin-chicks', null, city), { id: 'kin-chicks', available: true, stars: 1, wins: 0, firstTry: false, alone: false, lastWin: 0, learned: true, tries: 1, reflections: [] });
  assert.equal(K.evidenceOf('kin-chicks', null, null).available, false);
  assert.equal(K.evidenceOf('kin-chicks', '{bad json', null).available, false);
  assert.equal(K.evidenceOf('a', { v: 2, j: [[1, 3, 'a', 'x']] }).stars, 0, 'only a v1 bundle is read');
  assert.equal(K.evidenceOf('a', { v: 1, j: [[1, 9, 'a', 'x'], ['1', 3, 'a', 'x'], 'x'] }).wins, 0, 'malformed events are skipped');
  assert.deepEqual(Object.keys(K.collected(b, city)).sort(), ['gfs-flower', 'kin-chicks', 'mit-ohm']);
  assert.equal(K.collected(b, city)['mit-ohm'].stars, 2);
});

test('skillsFor: a place, a Compass placement, or text', () => {
  const bio = K.skillsFor('nature.biology');
  assert.ok(bio.length > 0 && bio[0].skill.place === 'nature.biology' && bio[0].why === 'place');
  assert.ok(bio.every((r, i) => i === 0 || r.score <= bio[i - 1].score));
  const eco = K.skillsFor({ primary: { id: 'society.economy' }, related: [{ id: 'systems.decision' }] }, { limit: 4 });
  assert.equal(eco[0].skill.st, 'economics');
  assert.ok(eco.length <= 4);
  // at most two cards of a strand by default
  const counts = {};
  K.skillsFor('nature', { limit: 20 }).forEach((r) => { counts[r.skill.st] = (counts[r.skill.st] || 0) + 1; });
  assert.ok(Object.values(counts).every((n) => n <= 2));
  const fr = K.skillsFor('我想弄懂分数为什么能比较大小');
  assert.ok(fr.length && fr.every((r) => r.skill.st === 'fractions' && r.why === 'text'));
  assert.deepEqual(K.skillsFor('completely unrelated words here'), []);
  assert.deepEqual(K.skillsFor('philosophy.metaphysics.free-will'), []);
  // a placement passed with text
  const both = K.skillsFor('supply and demand', { placement: { primary: 'society.economy', related: [] } });
  assert.equal(both[0].skill.st, 'economics');
});

test('urls: the published site outside http(s); this site on http(s); ids checked', () => {
  assert.equal(K.skillUrl('har-fraction'), 'https://minest-app.vercel.app/school-city/index.html?skill=har-fraction');
  assert.equal(K.skillUrl('har-fraction', { lang: 'en' }), 'https://minest-app.vercel.app/school-city/index.html?skill=har-fraction&lang=en');
  assert.equal(K.skillUrl('../x'), null);
  assert.equal(K.thumbUrl('har-fraction'), 'https://minest-app.vercel.app/school-city/skill-thumbs/har-fraction.svg');
  assert.equal(K.dataUrl(), 'https://minest-app.vercel.app/school-city/skills.json');
  const saved = globalThis.location;
  globalThis.location = { protocol: 'http:', origin: 'http://127.0.0.1:8080' };
  try {
    assert.equal(K.skillUrl('mit-ohm'), 'http://127.0.0.1:8080/school-city/index.html?skill=mit-ohm');
    globalThis.location = { protocol: 'file:', origin: 'null' };
    assert.equal(K.base(), 'https://minest-app.vercel.app/');
  } finally { if (saved === undefined) delete globalThis.location; else globalThis.location = saved; }
});

test('the browser module is plain ES5 (no arrows, let/const, template strings)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'knowledge', 'skill-knowledge.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  assert.ok(!/=>|\blet\s|\bconst\s|`/.test(src));
});
