// Minest Living Knowledge · the health check — what it finds, and that it changes nothing (node tests/living-knowledge/lint.test.mjs).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..');
const require = createRequire(import.meta.url);
const M = require(join(root, 'living-knowledge/js/lk-model.js'));
const S = require(join(root, 'living-knowledge/js/lk-store.js'));
const C = require(join(root, 'living-knowledge/js/lk-cases.js'));
const X = require(join(root, 'living-knowledge/js/lk-lint.js'));
const results = [];
async function test(name, fn) { await fn(); results.push(name); }
const page = (title, extra) => ({ id: M.pageId(title), title, markdown: '', claims: [], links: [], ...extra });
const kinds = (r) => r.items.map((i) => i.kind);

await test('an empty or a tidy library is healthy', async () => {
  assert.equal(X.lint({}).score, 100); assert.deepEqual(X.lint({}).items, []);
  const a = page('A', { links: ['pg_b'] }), b = page('B', { claims: [{ id: 'cl_1', text: 't', kind: 'fact', sources: [{ sourceId: 'src_1', quote: 't' }] }], sourceIds: ['src_1'] });
  const r = X.lint({ pages: [a, b], sources: [{ id: 'src_1', title: 's' }] });
  assert.deepEqual(r.items, []); assert.equal(r.score, 100); assert.equal(r.checked.pages, 2);
});

await test('it finds contradictions, stale pages, missing pages, orphans, claims without a source, the same name twice, and what waits', async () => {
  const a = page('间隔复习', { aliases: ['Spaced repetition'], links: ['pg_遗忘曲线', 'pg_主动回忆'], claims: [{ id: 'cl_a', text: '隔一天复习最好', kind: 'fact', sources: [{ sourceId: 'src_old', quote: 'x' }], conflictsWith: ['cl_b'] }] });
  const b = page('遗忘曲线', { claims: [{ id: 'cl_b', text: '隔一周复习最好', kind: 'opinion', conflictsWith: ['cl_a'] }, { id: 'cl_c', text: '一天忘一半', kind: 'fact', sources: [] }] });
  const c = page('Spaced repetition'), lone = page('孤岛');
  const data = { pages: [a, b, c, lone], sources: [{ id: 'src_old', title: '旧文' }, { id: 'src_new', title: '新文', supersedes: 'src_old' }],
    relations: [{ id: 'rl_1', from: a.id, to: b.id, type: 'supports', status: 'suggested' }, { id: 'rl_2', from: a.id, to: c.id, type: 'contradicts', status: 'confirmed', explanation: 'why' }],
    insights: [{ id: 'ins_1', status: 'Draft', supportingNodeIds: [a.id] }], decisions: [{ id: 'dc_1', title: 'D', state: 'Proposed' }] };
  const before = JSON.stringify(data), r = X.lint(data);
  assert.equal(JSON.stringify(data), before, 'nothing is changed');
  assert.deepEqual(r.counts, { contradiction: 2, stale: 1, missing: 1, unsourced: 1, duplicate: 1, orphan: 1, pending: 3 });
  assert.equal(kinds(r)[0], 'contradiction', 'the gravest first');
  const con = r.items[0]; assert.deepEqual(con.ids, [a.id, b.id]); assert.ok(con.text.includes('隔一天') && con.text.includes('隔一周'));
  assert.equal(r.items.filter((i) => i.kind === 'contradiction').length, 2, 'a pair marked on both sides is counted once');
  assert.equal(r.items.find((i) => i.kind === 'missing').title, '主动回忆');
  assert.deepEqual(r.items.find((i) => i.kind === 'orphan').ids, [lone.id]);
  assert.deepEqual(r.items.find((i) => i.kind === 'stale').ids, [a.id]);
  assert.deepEqual(r.items.find((i) => i.kind === 'duplicate').ids.sort(), [a.id, c.id].sort());
  assert.deepEqual(r.items.find((i) => i.kind === 'unsourced').ids, [b.id]);
  assert.ok(r.score < 70 && r.score > 0);
  // the page that cites the newer source too is not stale
  a.sourceIds = ['src_new']; assert.equal(X.lint(data).counts.stale, undefined);
});

await test('on a real library (a case): the confirmed contradiction and what waits are found', async () => {
  const clock = { t: 0 }, st = S.createStore({ now: () => clock.t });
  await C.build('kant', st, clock);
  const r = X.lint({ pages: await st.list('page'), decisions: await st.list('decision'), sources: await st.list('source'), relations: await st.list('relation'), insights: await st.list('insight') });
  assert.equal(r.counts.pending, 1); assert.ok(r.items.find((i) => i.kind === 'pending').title.startsWith('5 '));
  assert.equal(r.counts.contradiction, undefined, 'a contradiction that is only suggested is not one yet');
  assert.ok(r.score > 80);
});
console.log('living-knowledge lint: ' + results.length + ' tests passed\n - ' + results.join('\n - '));
