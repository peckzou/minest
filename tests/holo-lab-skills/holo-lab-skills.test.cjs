// 知识星图 · one sky: the Minest side of Holo Lab (spatial-home/js/holo-lab.js) sends School City skill cards, the
// Compass places and thinking models they are matched to, and the toolkit's knowledge objects; it reads the learner's
// record without writing it, refuses edits of that content and routes its open / toolkit messages.
//   node --test tests/holo-lab-skills/holo-lab-skills.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'spatial-home', 'js', 'holo-lab.js'), 'utf8');
const TABLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'school-city', 'skills.json'), 'utf8'));
const SK_PATH = path.join(ROOT, 'tools', 'knowledge', 'skill-knowledge.js');

function freshSK() { delete require.cache[require.resolve(SK_PATH)]; const K = require(SK_PATH); K.use(TABLE); return K; }
function storage(init) {
  const m = new Map(Object.entries(init || {}));
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, _m: m };
}
function el() {
  const e = { style: { setProperty() {} }, classList: { _s: new Set(), add(c) { this._s.add(c); }, contains(c) { return this._s.has(c); }, remove(c) { this._s.delete(c); } },
    children: [], setAttribute() {}, addEventListener() {}, appendChild(c) { this.children.push(c); return c; }, remove() {} };
  return e;
}
/* a page with the lab's host code loaded; returns the window and what was posted to the lab / called on Minest */
function page(opts) {
  opts = opts || {};
  const posted = [], calls = [], listeners = [], sets = [];
  const learner = opts.learner === undefined ? null : JSON.stringify(opts.learner);
  const city = opts.city === undefined ? null : JSON.stringify(opts.city);
  const win = {
    location: { protocol: 'https:', pathname: '/index.html', origin: 'https://minest.test', href: 'https://minest.test/index.html' },
    localStorage: storage(opts.ls),
    MinestKnowledge: { get: (k) => (k === 'uv:school:learner' ? learner : k === 'uv:city:skills' ? city : null), set: (k, v) => { sets.push([k, v]); } },
    MinestSchoolCity: { open: (id) => calls.push(['school', id]) },
    MinestOmni: { openCard: (c, q) => calls.push(['omni', c, q]) },
    MinestToolkitHost: { open: (o) => calls.push(['host', o]) },
    setInterval() { return 0; }, clearTimeout, requestAnimationFrame() {}, innerWidth: 800, innerHeight: 600,
    setTimeout: (f) => { f(); return 0; },
    addEventListener: (t, f) => { if (t === 'message') listeners.push(f); }, removeEventListener() {}, dispatchEvent() {},
    CustomEvent: function () {}, JSON, Math, Date, Object, Array, String, Number, RegExp, Promise,
  };
  if (opts.withSK !== false) win.MinestSkillKnowledge = freshSK();
  if (opts.omniSkill) win.MinestOmni.openSkill = (id) => calls.push(['openSkill', id]);
  win.window = win;
  win.document = { createElement: () => el(), body: el(), querySelector: () => null };
  win.fetch = () => Promise.resolve({ ok: false });
  vm.runInNewContext(SRC, win, { filename: 'holo-lab.js' });
  const H = win.SpatialHoloLab;
  function openLab() {
    H.open(null, { mode: 'stars' });
    const frame = win.document.body.children[0].children[0];
    frame.contentWindow = { postMessage: (m) => posted.push(m) };
    return (data) => listeners.forEach((f) => f({ source: frame.contentWindow, data: Object.assign({ holo: 1 }, data) }));
  }
  return { win, H, posted, calls, sets, openLab };
}
const ID0 = TABLE.skills[0].id, ID1 = TABLE.skills[1].id, ID2 = TABLE.skills[2].id;
const LEARNER = { v: 1, j: [[1000, 3, ID0, 's', { firstTry: true, hinted: false, misses: 0 }], [1100, 4, ID0, 's', { step: 1, text: '电流跟着电压走' }], [900, 3, ID1, 's', { hinted: true, misses: 2 }]], p: { [ID0]: { done: true, tries: 1 } } };
const KO = { id: 'kotest1', title: '欧姆定律', original_input: 'Why does current grow with voltage?', content_type: 'concept', concept_ids: ['c1'],
  placement: { suggested: { primary: 'nature.measurement', related: [] }, confirmed: null }, sources: [{ kind: 'school-skill', id: ID0 }], notes: [], created_at: 5, updated_at: 6, version: 2 };
const LS = { 'minest.lab.kw.ko:kotest1': JSON.stringify(KO), 'minest.lab.kw.cc:c1': JSON.stringify({ id: 'c1', labels: { en: 'current', zh: '电流' } }) };

test('snapshot: every skill card as its own kind, with stars from the learner record', () => {
  const P = page({ learner: LEARNER, city: { [ID2]: { done: true, tries: 3 } }, ls: LS });
  const d = P.H.snapshot();
  assert.equal(d.skills.length, TABLE.skills.length);
  const s0 = d.skills.find((k) => k.id === ID0), s1 = d.skills.find((k) => k.id === ID1), s2 = d.skills.find((k) => k.id === ID2);
  assert.equal(s0.collected, true); assert.equal(s0.stars, 3); assert.equal(s0.firstTry, true); assert.deepEqual(s0.refl, ['电流跟着电压走']);
  assert.equal(s1.stars, 1); assert.equal(s1.firstTry, false);
  assert.equal(s2.stars, 1, 'learned in City mode counts one star');
  assert.ok(d.skills.filter((k) => !k.collected).length > 150, 'cards not collected are sent too (the lab shows them dim)');
  const raw = TABLE.skills[0];
  assert.equal(s0.place, raw.place); assert.deepEqual(s0.models, raw.models.slice(0, 3)); assert.equal(s0.band, raw.g); assert.equal(s0.thumb, true);
  assert.ok(/^#[0-9a-f]{6}$/i.test(s0.dcolor));
  // knowledge objects are not mixed into the Kanban knowledge any more
  assert.ok(!d.knowledge.some((k) => /^school:/.test(k.id)));
});

test('snapshot: places and models are exactly the ones linked, with titles from the table', () => {
  const P = page({ ls: LS });
  const d = P.H.snapshot();
  const want = new Set(TABLE.skills.map((k) => k.place).concat(['nature.measurement']));
  assert.deepEqual(new Set(d.places.map((p) => p.id)), want);
  const wm = new Set(); TABLE.skills.forEach((k) => k.models.slice(0, 3).forEach((m) => wm.add(m)));
  assert.deepEqual(new Set(d.models.map((m) => m.id)), wm);
  d.models.forEach((m) => assert.ok(m.title && m.title !== m.id, m.id + ' has a title'));
});

test('snapshot: a knowledge object links to its skill card and place, and shows the evidence', () => {
  const P = page({ learner: LEARNER, ls: LS });
  const d = P.H.snapshot();
  assert.equal(d.kos.length, 1);
  const o = d.kos[0];
  assert.equal(o.id, 'kotest1'); assert.equal(o.skill, ID0); assert.equal(o.place, 'nature.measurement'); assert.deepEqual(o.tags, ['电流']);
  assert.match(o.text, /★★★/); assert.match(o.text, /一次做对/); assert.match(o.text, /电流跟着电压走/);
});

test('read only: the learner record, School City and the toolkit store are not written', () => {
  const P = page({ learner: LEARNER, ls: LS });
  const before = JSON.stringify([...P.win.localStorage._m]);
  P.H.snapshot(); P.H.snapshot();
  assert.equal(JSON.stringify([...P.win.localStorage._m]), before);
  assert.deepEqual(P.sets, []);
});

test('without skill-knowledge.js and without a table: no skill stars, nothing breaks', () => {
  const P = page({ withSK: false, learner: LEARNER, ls: LS });
  const d = P.H.snapshot();
  assert.equal(d.skills.length, 0); assert.equal(d.places.length, 0); assert.equal(d.models.length, 0);
  assert.equal(d.kos.length, 1, 'knowledge objects still come');
});

test('messages: edits of skill / model / place / object are refused politely', () => {
  const P = page({ ls: LS }), send = P.openLab();
  ['school:' + ID0, 'tm:systems-thinking', 'place:nature', 'ko:kotest1'].forEach((id) => {
    P.posted.length = 0; send({ op: 'edit', id, title: 'x', text: 'y' });
    assert.equal(P.posted.length, 1); assert.equal(P.posted[0].op, 'toast'); assert.match(P.posted[0].text, /不在这里修改/);
  });
});

test('messages: open routes a skill to School City, a model / object to the toolkit', () => {
  let P = page(), send = P.openLab(); send({ op: 'open', kind: 'skill', id: 'school:' + ID0 }); assert.deepEqual(P.calls, [['school', ID0]]);
  P = page(); send = P.openLab(); send({ op: 'open', kind: 'model', id: 'tm:systems-thinking' }); assert.deepEqual(JSON.parse(JSON.stringify(P.calls)), [['host', { card: 'models', model: 'systems-thinking' }]]);
  P = page(); send = P.openLab(); send({ op: 'open', kind: 'ko', id: 'ko:kotest1' }); assert.deepEqual(JSON.parse(JSON.stringify(P.calls)), [['host', { objectId: 'kotest1', card: 'compass' }]]);
});

test('messages: {op:toolkit, skill} uses MinestOmni.openSkill when there is one, else the compass with the name', () => {
  let P = page({ omniSkill: true }), send = P.openLab(); send({ op: 'toolkit', skill: ID0 }); assert.deepEqual(P.calls, [['openSkill', ID0]]);
  P = page(); send = P.openLab(); send({ op: 'toolkit', skill: ID0 }); assert.deepEqual(P.calls, [['omni', 'compass', TABLE.skills[0].zh]]);
  P = page({ omniSkill: true }); send = P.openLab(); send({ op: 'toolkit', skill: '../evil' }); assert.deepEqual(P.calls, [['omni', 'compass', '']], 'a bad id is not passed on');
});

test('the 2.0 route rewrite still matches (tools/v2-routes swaps these literals)', () => {
  assert.ok(SRC.includes("WEB = 'https://minest-app.vercel.app/holo-lab/index.html'"));
  assert.ok(SRC.includes("'../holo-lab/index.html' : 'holo-lab/index.html'"));
});
