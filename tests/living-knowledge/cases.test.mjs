// Minest Living Knowledge · the cases — every case is written through the same gate as the user's own knowledge, has a
// history to show, and leaves something for the user to decide (node tests/living-knowledge/cases.test.mjs).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..');
const require = createRequire(import.meta.url);
const M = require(join(root, 'living-knowledge/js/lk-model.js'));
const S = require(join(root, 'living-knowledge/js/lk-store.js'));
const K = require(join(root, 'living-knowledge/js/lk-link.js'));
const T = require(join(root, 'living-knowledge/js/lk-time.js'));
const Y = require(join(root, 'living-knowledge/js/lk-synth.js'));
const C = require(join(root, 'living-knowledge/js/lk-cases.js'));

const results = [];
async function test(name, fn) { await fn(); results.push(name); }
const END = 1795900000000;
async function open(id) { const clock = { t: 0 }, st = S.createStore({ now: () => clock.t }); const n = await C.build(id, st, clock, { end: END }); return { st, n, clock }; }

await test('every case builds through the gate: valid documents, a history spread over days that ends before today, links waiting to be decided', async () => {
  assert.deepEqual(C.list.map((c) => c.id), ['spatial-home', 'kant', 'ec6', 'journal']);
  for (const c of C.list) {
    const { st, n, clock } = await open(c.id);
    assert.ok(n.pages >= 5 && n.relations >= 2, c.id);
    assert.ok(['links', 'time', 'synth'].includes(c.mode) && c.art.dots.length && c.title && c.line);
    c.art.lines.forEach((l) => assert.ok(c.art.dots[l[0]] && c.art.dots[l[1]]));
    const rels = await st.list('relation'), h = await st.history();
    assert.ok(rels.some((r) => r.status === 'suggested'), c.id + ': something is left to decide');
    rels.forEach((r) => { assert.equal(r.engine, 'example'); assert.equal(r.createdBy, 'agent:link'); assert.ok(r.explanation); });
    rels.filter((r) => r.status === 'confirmed').forEach((r) => assert.equal(r.updatedBy, 'user:me', 'a confirmed link was confirmed as the user'));
    const times = Object.values(h).flatMap((m) => Object.values(m).flat().map((e) => e.at));
    assert.ok(Math.max(...times) <= END && Math.max(...times) - Math.min(...times) > 2 * 86400000, c.id + ': the history covers days');
    assert.equal(clock.t <= END, true);
    for (const p of await st.list('page')) { assert.deepEqual(M.validate('page', p), []); assert.ok(p.tags.includes('案例')); }
    assert.equal(C.isCase(C.storeName(c.id)), true);
  }
  assert.equal(C.isCase('guest'), false);
  await assert.rejects(C.build('nope', S.createStore({}), { t: 0 }), /没有这个案例/);
});

await test('一个决定是怎么来的: the first decision is replaced, the second is in force, two candidates were rejected', async () => {
  const { st } = await open('spatial-home');
  const ds = await st.list('decision'), old = ds.find((d) => d.state === 'Superseded'), cur = ds.find((d) => d.state === 'Confirmed');
  assert.ok(old && cur); assert.equal(old.supersededBy, cur.id);
  const ch = T.chain(ds, old.id);
  assert.equal(ch.currentId, cur.id); assert.deepEqual(ch.items.map((x) => x.decision.id), [old.id, cur.id]);
  const h = await st.history();
  assert.deepEqual(h.decision[cur.id].map((e) => e.state), ['Proposed', 'Confirmed']);
  assert.deepEqual(h.decision[old.id].map((e) => e.state), ['Proposed', 'Superseded']);
  const pages = await st.list('page');
  assert.equal(pages.filter((p) => p.state === 'Rejected').length, 2); assert.equal(pages.find((p) => p.title === 'Clun 住宅').state, 'Confirmed');
});

await test('the cases can be worked on: a link is confirmed or rejected, the insight is a draft with one hypothesis and can be built on once reviewed', async () => {
  const { st } = await open('kant');
  const sug = (await st.list('relation')).filter((r) => r.status === 'suggested');
  assert.equal(sug.length, 5); assert.ok(new Set(sug.map((r) => r.type)).size >= 4, 'several kinds of relation to look at');
  assert.equal((await K.decide(st, sug[0].id, 'confirmed')).doc.status, 'confirmed');
  assert.equal((await K.decide(st, sug[1].id, 'rejected')).doc.status, 'rejected');
  const again = await K.suggest(st, { local: true });
  assert.ok(!again.suggested.some((r) => r.id === sug[1].id), 'the rejected link is not brought back');

  const ec = await open('ec6');
  const ins = (await ec.st.list('insight'))[0];
  assert.equal(ins.status, 'Draft'); assert.equal(ins.createdBy, 'agent:synth'); assert.deepEqual(M.validate('insight', ins), []);
  assert.deepEqual(ins.points.map((p) => p.kind), ['supported', 'supported', 'supported', 'hypothesis']);
  const claims = new Set((await ec.st.list('page')).flatMap((p) => p.claims.map((c) => c.id)));
  ins.points.forEach((p) => p.claimIds.forEach((id) => assert.ok(claims.has(id), 'every citation is a claim of the case')));
  await assert.rejects(Y.synthesize(ec.st, [ins.id, 'pg_遗忘曲线'], 'insight', { local: true }), (e) => e.code === 'insight-not-reviewed');
  await Y.setStatus(ec.st, ins.id, 'Confirmed');
  const res = await Y.synthesize(ec.st, [ins.id, 'pg_遗忘曲线'], 'insight', { local: true });
  assert.equal(res.doc.status, 'Draft'); assert.ok(res.doc.supportingNodeIds.includes(ins.id));

  const j = await open('journal');
  const cross = (await j.st.list('relation')).filter((r) => /^dc_/.test(r.from) || /^dc_/.test(r.to));
  assert.equal(cross.length, 2, 'a decision is an end of a link');
});

console.log('living-knowledge cases: ' + results.length + ' tests passed\n - ' + results.join('\n - '));
