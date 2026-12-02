/* node --test tests/knowledge-fxstage/*.cjs — the parts of the live stage that need no page, against the real
   framework and template files, and the pages' copies (tools/knowledge/apply_fx.py --check). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), K = path.join(ROOT, 'tools', 'knowledge');
const FX = require(path.join(K, 'fxstage.js')), T = FX._t;
const frameworks = [];
for (const f of fs.readdirSync(path.join(K, 'frameworks')).filter((x) => x.endsWith('.json'))) JSON.parse(fs.readFileSync(path.join(K, 'frameworks', f), 'utf8')).frameworks.forEach((x) => frameworks.push(x));
const templates = fs.readdirSync(path.join(K, 'templates')).filter((x) => x.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(K, 'templates', f), 'utf8')));

test('every framework has a scene of its own type', () => {
  assert.equal(frameworks.length, 37);
  for (const f of frameworks) assert.ok(FX.types.includes(f.structureType), f.id + ' → ' + f.structureType);
  assert.ok(FX.types.includes('world'));
});

test('every framework has a picture of its own, drawn from concepts it really has', () => {
  const M = require(path.join(K, 'fxmodels.js')), src = fs.readFileSync(path.join(K, 'fxmodels.js'), 'utf8');
  for (const f of frameworks) assert.ok(M.ids.includes(f.id) || f.id === 'periodic-table', f.id + ' has no picture of its own');   // the table's own scene is in fxstage.js
  assert.equal(new Set(M.ids).size, M.ids.length);
  for (const id of M.ids) assert.ok(frameworks.some((f) => f.id === id), id + ' is not a framework');
  // a concept id written into a picture must be one the framework has (a renamed concept would silently lose its beacon)
  const all = new Set(); frameworks.forEach((f) => f.concepts.forEach((c) => all.add(c.id)));
  const named = [...src.matchAll(/id: '([a-z0-9.\-]+)'/g)].map((m) => m[1]);
  assert.ok(named.length > 50);
  for (const id of named) assert.ok(all.has(id), 'fxmodels.js names a concept that no framework has: ' + id);
});

test('a tree: closed branches wait at their parent, open ones spread, nothing lands on another', () => {
  for (const f of frameworks.filter((x) => x.structureType === 'hierarchy')) {
    const tree = T.buildTree(f.concepts), open = { [tree.rootId]: 1 };
    let L = T.treeLayout(tree, open);
    const top = tree.kids[tree.rootId];
    assert.equal(L.leaves, top.length, f.id);
    for (const c of f.concepts) { const p = L.pos[c.id]; assert.ok(p, f.id + ' places ' + c.id); if (!top.includes(c.id) && c.id !== tree.rootId) assert.equal(p.vis, false); }
    f.concepts.forEach((c) => { open[c.id] = 1; });
    L = T.treeLayout(tree, open);
    const seen = new Map();
    for (const c of f.concepts) { const p = L.pos[c.id]; assert.equal(p.vis, true); const k = Math.round(p.x) + ',' + Math.round(p.y); assert.ok(!seen.has(k), f.id + ': ' + c.id + ' on top of ' + seen.get(k)); seen.set(k, c.id); }
    // neighbours on the outer ring keep room for a name
    const leaves = f.concepts.filter((c) => !(tree.kids[c.id] || []).length).map((c) => L.pos[c.id]);
    for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) assert.ok(Math.hypot(leaves[i].x - leaves[j].x, leaves[i].y - leaves[j].y) > 40, f.id + ' leaves too close');
  }
});

test('several roots hang from one made-up root; one root stands alone', () => {
  const many = T.buildTree([{ id: 'a' }, { id: 'b' }, { id: 'c', parent: 'a' }]);
  assert.equal(many.virtual, true); assert.deepEqual(many.kids[many.rootId], ['a', 'b']);
  const one = T.buildTree([{ id: 'a' }, { id: 'c', parent: 'a' }, { id: 'd', parent: 'gone' }]);
  assert.equal(one.virtual, true, 'a parent that is not there makes a root');
  assert.equal(T.buildTree([{ id: 'a' }, { id: 'c', parent: 'a' }]).rootId, 'a');
});

test('the atom drawn for an element says only what its place in the table gives', () => {
  const pt = frameworks.find((f) => f.id === 'periodic-table'), by = (sym) => pt.concepts.find((c) => c.data.symbol === sym).data;
  assert.deepEqual(T.atomOf(by('H')), { shells: 1, valence: 1 });
  assert.deepEqual(T.atomOf(by('He')), { shells: 1, valence: 2 });
  assert.deepEqual(T.atomOf(by('C')), { shells: 2, valence: 4 });
  assert.deepEqual(T.atomOf(by('Na')), { shells: 3, valence: 1 });
  assert.deepEqual(T.atomOf(by('Cl')), { shells: 3, valence: 7 });
  assert.deepEqual(T.atomOf(by('Ar')), { shells: 3, valence: 8 });
  assert.equal(T.atomOf(by('Fe')).valence, null, 'no outer electrons are drawn for the d-block');
  assert.equal(T.atomOf(by('U')).valence, null, 'nor for the f-block');
  for (const c of pt.concepts) { const a = T.atomOf(c.data); assert.equal(a.shells, c.data.period); assert.ok(a.valence === null || (a.valence >= 1 && a.valence <= 8), c.name); }
});

test('the wheel: the step brought to the top is the one read back, by the shortest turn', () => {
  for (const n of [3, 4, 5]) for (let i = 0; i < n; i++) {
    for (const rot of [0, 1.3, -7.9, 40]) { const r = T.snapRot(i, n, rot); assert.equal(T.topStep(n, r), i); assert.ok(Math.abs(r - rot) <= Math.PI + 1e-9, 'never more than half a turn'); }
  }
  assert.equal(T.topStep(4, -Math.PI / 2 - 0.2), 1, 'a wheel let go near a step settles on it');
});

test('a world template becomes a tree with what is switched off, by the keys My World uses', () => {
  assert.ok(templates.length >= 28);
  for (const t of templates) {
    const cs = T.worldConcepts(t, {}, 'complete'), ids = new Set(cs.map((c) => c.id));
    assert.equal(ids.size, cs.length, t.id + ': ids are unique');
    assert.equal(cs.filter((c) => c.kind === 'area').length, (t.domains || []).length, t.id);
    for (const c of cs) if (c.parent) assert.ok(ids.has(c.parent), t.id + ': ' + c.id + ' hangs from something');
    assert.ok(T.worldConcepts(t, {}, 'simple').length <= T.worldConcepts(t, {}, 'standard').length);
    assert.ok(T.worldConcepts(t, {}, 'standard').length <= cs.length);
  }
  const kant = templates.find((t) => t.id === 'kant'), d = kant.domains[0], g = d.categories[0], l = g.lists[0];
  let cs = T.worldConcepts(kant, { [d.id]: 1 }, 'standard');
  assert.ok(cs.filter((c) => c.id === 'd:' + d.id || (c.parent || '').includes(d.id)).every((c) => c.off), 'an area switched off takes everything in it');
  cs = T.worldConcepts(kant, { ['l:' + g.id + '/' + l.id]: 1 }, 'standard');
  assert.equal(cs.find((c) => c.id === 'l:' + g.id + '/' + l.id).off, true);
  assert.equal(cs.find((c) => c.id === 'd:' + d.id).off, false);
});

test('the pages carry the stage as the source has it', () => {
  const out = execFileSync('python3', [path.join(K, 'apply_fx.py'), '--check'], { encoding: 'utf8', env: Object.assign({}, process.env, { PATH: '/usr/bin:' + process.env.PATH }) });
  assert.match(out, /all pages up to date/);
});
