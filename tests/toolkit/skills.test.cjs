// School City skill cards in the Cognitive Toolkit (tools/toolkit/skills.js): nothing written on its own, "Add to my
// knowledge" makes one object only, recommendations both ways, the evidence panel, the graph's read-only part.
// node tests/toolkit/skills.test.cjs → "toolkit skills: ok"
const fs = require('fs'), path = require('path'), assert = require('assert');
const R = path.join(__dirname, '..', '..'), rd = p => JSON.parse(fs.readFileSync(path.join(R, p), 'utf8'));
function backend() { const m = {}; let writes = 0; return { get: k => m[k] ? JSON.parse(m[k]) : null, set: (k, v) => { writes++; if (v == null) delete m[k]; else m[k] = JSON.stringify(v); }, keys: p => Object.keys(m).filter(k => k.startsWith(p)), _m: m, writes: () => writes }; }
const KS = require(path.join(R, 'tools/toolkit/store.js'));
const SK = require(path.join(R, 'tools/knowledge/skill-knowledge.js'));
const K = require(path.join(R, 'tools/toolkit/skills.js'));
const table = rd('school-city/skills.json'), MD = rd('tools/toolkit/data/models.json'), tax = rd('tools/compass/taxonomy.json');
assert(SK.use(table), 'the skills table loads');
const pick = (st, i) => table.strands.find(s => s.id === st).ladder[i || 0];

// ---------------------------------------------------------------- 1 · nothing is written unless the user adds the card
let b = backend(), ks = KS.create(b);
const thought = ks.createObject('What is freedom?', { topic: { en: 'Freedom', zh: '自由' } });
ks.updateObject(thought.id, { placement: { suggested: { primary: 'nature.biology', related: [] }, confirmed: null } });
const snap = JSON.stringify(b._m), w0 = b.writes();
const frac = pick('fractions', 1), cell = pick('life-science', 0);
K.practice(SK, { placement: { primary: 'nature.biology', related: [] }, text: '' });
K.practice(SK, { placement: null, text: '分数怎么比较大小？' });
K.ladderHTML(SK, frac, null, true); K.ladderHTML(SK, frac, { [frac]: { stars: 2 } }, false);
K.graphParts(SK, Object.assign({}, ks.object(thought.id), { sources: [{ kind: 'school-skill', id: cell }] }), false);
K.modelWhy(SK, frac, SK.modelsFor(frac)[0].id);
K.evidenceHTML(SK.evidenceOf(frac, null, null));
assert.strictEqual(K.koForSkill(ks, frac), null);
assert.strictEqual(K.skillIdOf(ks.object(thought.id)), null, 'a plain thought is not a skill card');
assert.strictEqual(b.writes(), w0, 'showing skill cards writes nothing');
assert.strictEqual(JSON.stringify(b._m), snap, 'the store is unchanged');
// the only place in the page code that creates a knowledge object is addSkill (behind the "Add to my knowledge" button)
const src = fs.readFileSync(path.join(R, 'tools/toolkit/skills.js'), 'utf8');
assert.strictEqual((src.match(/createObject\(/g) || []).length, 1, 'one createObject call');
assert(/function addSkill[\s\S]*?createObject\(/.test(src) && !/localStorage/.test(src), 'it sits in addSkill; no localStorage use');
assert(/\[data-skadd\]/.test(src) && /TK\.addSkill = function/.test(src), 'addSkill is reached from the button');
// the host's learner action only reads
const host = fs.readFileSync(path.join(R, 'tools/toolkit/host.js'), 'utf8'), learnerBlock = host.slice(host.indexOf("m.action === 'school-learner'"), host.indexOf("if (m.action === 'holo') { close();"));
assert(learnerBlock.length > 20 && /K\.get/.test(learnerBlock) && !/\.set\(|setItem|knSet/.test(learnerBlock), 'school-learner is read-only');
assert(/m\.action === 'school'\)[\s\S]{0,200}\^\[\\w-\]\{1,80\}\$/.test(host), 'school validates the skill id');

// ---------------------------------------------------------------- 2 · "Add to my knowledge" — one object, once
const r1 = K.addSkill(ks, SK, frac, { zh: true });
assert(r1.created && r1.ko, 'created');
const k1 = ks.object(r1.ko.id), sk = SK.skill(frac);
assert.strictEqual(k1.title, sk.zh, 'title = the skill name (zh)');
assert.deepStrictEqual(k1.sources.map(s => [s.kind, s.id]), [['school-skill', frac]]);
assert.strictEqual(K.skillIdOf(k1), frac);
assert.strictEqual(k1.content_type, 'concept');
assert(k1.root_concept && ks.label(k1.root_concept), 'root concept = the skill');
assert.strictEqual(ks.getConcept(k1.root_concept).labels.zh, sk.zh);
assert.strictEqual(k1.placement.suggested.primary, sk.place, 'placement = the strand place');
assert.deepStrictEqual(k1.placement.suggested.related, SK.strand(sk.st).related);
assert(tax.nodes.some(n => n.id === k1.placement.suggested.primary), 'a real taxonomy place');
assert.strictEqual(k1.placement.confirmed, null, 'a suggestion, for the user to confirm');
const n0 = ks.objects().length, w1 = b.writes();
const r2 = K.addSkill(ks, SK, frac, { zh: false });
assert(!r2.created && r2.ko.id === r1.ko.id, 'the second press returns the first object');
assert.strictEqual(ks.objects().length, n0, 'no second object');
assert.strictEqual(b.writes(), w1, 'and nothing is written');
assert.strictEqual(K.koForSkill(ks, frac).id, r1.ko.id);
assert.strictEqual(K.addSkill(ks, SK, 'no-such-skill').ko, null, 'an unknown id makes nothing');
assert.strictEqual(K.addSkill(ks, SK, '<script>').ko, null);
// an English add uses the English name
const r3 = K.addSkill(ks, SK, cell, { zh: false });
assert.strictEqual(ks.object(r3.ko.id).title, SK.skill(cell).en);

// ---------------------------------------------------------------- 3 · recommendations
// the reverse way: a placed thought → skill cards at (or near) its place
const bio = K.practice(SK, { placement: { primary: 'nature.biology', related: [] } });
assert(bio.length && bio[0].skill.place === 'nature.biology', 'nature.biology → life-science cards first');
assert(bio.every(x => SK.skill(x.id)), 'real cards');
const fr = K.practice(SK, { text: '分数是什么？', placement: { primary: 'nature.measurement', related: [] } });
assert(fr.length && fr[0].skill.st === 'fractions', 'a thought about fractions → a fractions card first: ' + (fr[0] && fr[0].id));
const ex = K.practice(SK, { placement: { primary: 'nature.biology', related: [] }, exclude: [bio[0].id] });
assert(!ex.some(x => x.id === bio[0].id), 'exclude leaves the card itself out');
assert.deepStrictEqual(K.practice(SK, { placement: { primary: null, related: [] }, text: '' }), [], 'nothing to go on → nothing');
assert(K.practice(SK, { placement: { primary: 'nature.biology', related: [] }, limit: 2 }).length <= 2);
// the skill → its matched models (real ids of models.json) with a reason that names a place
SK.table().skills.forEach(k => {
  const ms = SK.modelsFor(k.id);
  assert(ms.length >= 1, k.id + ' has a model');
  ms.forEach(m => { assert(MD.models.some(x => x.id === m.id), m.id + ' is a toolkit model'); const w = K.modelWhy(SK, k.id, m.id); assert(w && w.place && w.place.id, k.id + ' / ' + m.id + ' says why'); });
});
const w = K.modelWhy(SK, frac, SK.modelsFor(frac)[0].id);
assert(['same', 'broader', 'narrower', 'related', 'near'].includes(w.kind));
// the toolkit's own scorer agrees: the skill's placement as a thought ranks a matched model in its top suggestions
global.window = { MinestToolkit: { register() {}, icon: () => '', esc: s => s, ks, data: { models: MD.models, concepts: MD.concepts }, silently: f => f(), C: require(path.join(R, 'tools/compass/compass.js')) } };
const TKs = global.window.MinestToolkit;
TKs.C.load({ taxonomy: tax, ext: rd('tools/compass/frameworks-ext.json'), frameworks: [], store: backend() });
TKs.placement = ko => ({ primary: ko.placement.suggested.primary, related: ko.placement.suggested.related || [] });
require(path.join(R, 'tools/toolkit/cards/models.js'));
const recs = TKs.recommendModels(k1).slice(0, 12).map(m => m.id);
assert(SK.modelsFor(frac).some(m => recs.includes(m.id)), 'a matched model is among the toolkit’s suggestions for the card');

// ---------------------------------------------------------------- 4 · evidence (read-only, from the learner's School City record)
const learner = JSON.stringify({ v: 1, j: [
  [1000, 0, frac, 'x'], [2000, 2, frac, 'x'], [3000, 3, frac, 'x', { firstTry: false, hinted: true, misses: 1 }],
  [4000, 3, frac, 'x', { firstTry: true, hinted: false, misses: 0 }], [5000, 4, frac, 'x', { step: 1, text: '分母一样时比较分子 <b>' }],
  [6000, 3, cell, 'x', { hinted: true, misses: 2 }]
], p: { [frac]: { done: true, tries: 2 } } });
const before = learner;
const ev = SK.evidenceOf(frac, learner, null);
assert.strictEqual(learner, before);
const html = K.evidenceHTML(ev);
assert(ev.available && ev.stars === 3 && ev.firstTry && ev.wins === 2);
assert(html.includes('★★★') && html.includes('First try') && html.includes('Wins'), 'stars, first try and wins are shown');
assert(html.includes('分母一样时比较分子 &lt;b&gt;') && !html.includes('<b>分'), 'reflections shown, escaped');
const ev2 = K.evidenceHTML(SK.evidenceOf(cell, learner, null));
assert(ev2.includes('★☆☆') && !ev2.includes('First try'), 'a hinted win is one star');
assert(K.evidenceHTML(SK.evidenceOf(frac, null, null)).includes('No School City record is readable here'), 'no record → said so, not "0 stars"');
assert(K.evidenceHTML(SK.evidenceOf(frac, { v: 1, j: [], p: {} }, null)).includes('Not played yet'), 'an empty record → not played yet');
// the ladder marks the card and the collected ones
const got = SK.collected(learner, null), lad = K.ladderHTML(SK, frac, got, false);
assert(lad.includes('aria-current="true"') && lad.includes('This card'), 'this card is marked');
assert(/data-skopen="[^"]+"/.test(lad) && (lad.match(/class="sk-rung/g) || []).length === SK.ladderOf(frac).of, 'every rung of the strand');
assert(lad.includes('class="sk-st"'), 'a collected card shows ★');
SK.table().bands.forEach(bd => assert(lad.includes('>' + bd + '<'), 'band ' + bd));

// ---------------------------------------------------------------- 5 · Knowledge Graph: read-only nodes and links, never kr: records
const gp = K.graphParts(SK, k1, false);
assert(gp.nodes.some(n => n.ref === 'skill:' + frac && n.kind === 'skill'));
assert(gp.nodes.every(n => /^(skill|model|place):/.test(n.ref) && n.virtual), 'skill:/model:/place: refs only');
assert(gp.edges.length && gp.edges.every(e => e.virtual && e.provenance === 'library' && ks.REL.some(r => r.id === e.type)), 'virtual links of known types');
assert(gp.edges.some(e => e.from === 'cc:' + k1.root_concept && e.to === 'skill:' + frac), 'the topic links to the card');
assert.strictEqual(ks.relations({ ko: k1.id }).length, 0, 'no relation was stored');
const below = SK.neighbours(frac).below;
if (below.length) assert(gp.nodes.some(n => n.ref === 'skill:' + below[below.length - 1].id), 'the rung below (prerequisite) is shown');
assert.strictEqual(K.graphParts(SK, ks.object(thought.id), false), null, 'a plain thought has none');

// ---------------------------------------------------------------- 6 · every new string has Chinese
Object.keys(K.UI).forEach(k => assert(K.UI[k] && (/[㐀-鿿]/.test(K.UI[k]) || /^[\/A-Za-z0-9-]+$/.test(K.UI[k])), 'zh for ' + k));
const strs = (src.match(/'([A-Z][^'<>]{3,}?)'/g) || []).map(s => s.slice(1, -1)).filter(s => !/^(School City strand|Concept \/ term)/.test(s) && /[a-z] /.test(s) && !/[{}()]/.test(s));
strs.forEach(s => assert(K.UI[s] || s.startsWith('School City skill card · strand'), 'missing zh for “' + s + '”'));
const i18n = fs.readFileSync(path.join(R, 'tools/toolkit/i18n.js'), 'utf8');
assert(i18n.includes('School City skill card · strand'), 'the placement reason has a Chinese pattern');

console.log('toolkit skills: ok');
