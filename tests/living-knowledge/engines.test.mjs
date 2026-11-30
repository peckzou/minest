// Minest 个人知识库 · the five local engines, and the EC-6 walk-through end to end on the device
// (node tests/living-knowledge/engines.test.mjs). Nothing is sent anywhere.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..');
const require = createRequire(import.meta.url);
const M = require(join(root, 'living-knowledge/js/lk-model.js'));
const S = require(join(root, 'living-knowledge/js/lk-store.js'));
const IM = require(join(root, 'living-knowledge/js/lk-import.js'));
const A = require(join(root, 'living-knowledge/js/lk-agent.js'));
const L = require(join(root, 'living-knowledge/js/lk-local.js'));
const K = require(join(root, 'living-knowledge/js/lk-link.js'));
const Y = require(join(root, 'living-knowledge/js/lk-synth.js'));
const X = require(join(root, 'living-knowledge/js/lk-lint.js'));
const E = require(join(root, 'living-knowledge/js/lk-engines.js'));
require(join(root, 'living-knowledge/js/lk-ec6.js'));
const EC = globalThis.MinestLKEC6;
const results = [];
async function test(name, fn) { await fn(); results.push(name); }
const page = (title, extra) => ({ id: M.pageId(title), title, markdown: '', claims: [], links: [], ...extra });
const cl = (id, text, extra) => ({ id, text, kind: 'fact', sources: [{ sourceId: 'src_notes', quote: text }], ...extra });

await test('提纲: a page stands under what it is part of; no page is its own ancestor', async () => {
  const a = page('阅读', { type: 'topic', links: ['pg_词汇'] }), b = page('音素意识'), c = page('字母原则'), d = page('词汇'), lone = page('体育');
  const rel = (f, t) => ({ id: 'rl_' + f + t, from: f, to: t, type: 'part_of', status: 'confirmed' });
  const o = E.outline({ pages: [a, b, c, d, lone], relations: [rel(b.id, a.id), rel(c.id, b.id), rel(a.id, c.id), { ...rel(lone.id, a.id), status: 'suggested' }] });
  assert.deepEqual(o.roots.map((r) => r.title), ['阅读', '体育']);
  assert.deepEqual(o.roots[0].children.map((k) => k.title), ['音素意识', '词汇']);
  assert.deepEqual(o.roots[0].children[0].children.map((k) => k.title), ['字母原则']);
  assert.equal(o.placed, 3); assert.equal(E.outline({}).roots.length, 0);
});

await test('覆盖: the points of a syllabus against what other sources say; what only the syllabus says does not count', async () => {
  assert.deepEqual(E.points('# 科目\n- 音素意识：听出声音\n正文不算\n2. 位值和分数的运算').map((p) => [p.head, p.text]), [['科目', '音素意识：听出声音'], ['科目', '位值和分数的运算']]);
  const syl = { id: 'src_syl', title: '大纲', text: '科目一：阅读\n- 音素意识：听出并操作口语里最小的声音单位\n- 阅读流利度：读得准、读得快\n- 戏剧：用表演和角色扮演来学习' };
  const own = page('大纲页', { claims: [{ id: 'c0', text: '戏剧：用表演和角色扮演来学习', sources: [{ sourceId: 'src_syl' }] }] });
  const note = page('音素意识', { claims: [cl('c1', '音素意识是听出并操作口语里最小的声音单位的能力。'), cl('c2', '流利度要多练。')] });
  const r = E.coverage({ pages: [own, note], sources: [syl, { id: 'src_notes', title: '笔记', text: '没有要点' }] });
  assert.equal(r.source.id, 'src_syl');
  assert.deepEqual(r.items.map((i) => i.level), ['full', 'part', 'none']);
  assert.equal(r.items[0].pageId, note.id); assert.deepEqual(r.groups, [{ head: '阅读', full: 1, part: 1, none: 1 }]);
  assert.equal(E.coverage({ pages: [], sources: [] }).source, null);
});

await test('术语 and 查重: defined terms with their page; claims that say the same thing twice', async () => {
  const a = page('位值', { aliases: ['place value'], claims: [cl('c1', '位值是一个数字因为所在的位置不同而代表不同大小的规则。'), cl('c2', '分数和小数都要靠位值来理解。')] });
  const b = page('数与运算', { claims: [cl('c3', '位值是一个数字因为所在位置不同而代表不同大小的规则。'), { id: 'c4', text: '稀缺指资源有限而想要的东西无限。', kind: 'definition' }] });
  const g = E.glossary({ pages: [a, b] });
  assert.deepEqual(g.map((x) => x.term).sort(), ['位值', '稀缺'].sort());
  assert.equal(g.find((x) => x.term === '位值').pageId, a.id); assert.deepEqual(g.find((x) => x.term === '位值').also, ['place value']);
  const d = E.duplicates({ pages: [a, b, page('Place Value')] });
  assert.equal(d[0].kind, 'page'); assert.equal(d[0].score, 1);
  const c = d.find((x) => x.kind === 'claim'); assert.ok(c && c.score >= 0.8); assert.deepEqual([c.a.pageId, c.b.pageId].sort(), [a.id, b.id].sort());
  assert.equal(E.duplicates({ pages: [a] }).length, 0);
});

await test('复习: a card leaves a key word blank; remembered cards come back later and later, a forgotten one in ten minutes', async () => {
  const a = page('音素意识', { claims: [cl('c1', '音素意识是学会拼读的基础。'), cl('c2', '字母原则建立在音素意识之上。'), cl('c3', '很短')] }), b = page('字母原则'), c = page('数学', { claims: [cl('c5', '数学这个科目约 40 题。')] });
  const cards = E.cards({ pages: [a, b, c] });
  assert.equal(cards.length, 3);
  assert.deepEqual(cards.map((x) => x.answer), ['音素意识', '音素意识', '40 题']);
  assert.equal(cards[1].front, '字母原则建立在____之上。'); assert.ok(cards.every((x) => x.full.includes(x.answer) && !x.front.includes(x.answer.trim()) || x.front.includes('____')));
  const now = 1e12, DAY = 86400000;
  let s = E.grade(null, true, now); assert.equal(s.due - now, DAY); s = E.grade(s, true, now); assert.equal(s.due - now, 3 * DAY); s = E.grade(s, true, now); assert.equal(s.due - now, 7 * DAY);
  s = E.grade(s, false, now); assert.equal(s.n, 0); assert.equal(s.due - now, 600000);
  for (let i = 0; i < 9; i++) s = E.grade(s, true, now); assert.equal(s.due - now, 80 * DAY);
  const st = { [cards[0].id]: { due: now - 5 }, [cards[1].id]: { due: now + 5 } };
  assert.deepEqual(E.due(cards, st, now).map((x) => x.id), [cards[0].id, cards[2].id]);
  assert.equal(E.due(cards, {}, now, 1).length, 1);
});

await test('EC-6, the whole way on the device: outline and notes in → pages → links → outline → coverage → glossary → cards → insight → health', async () => {
  let t = 1795000000000; const st = S.createStore({ now: () => (t += 60000) });
  const tr = L.transport({});
  const data = async () => ({ pages: await st.list('page'), decisions: await st.list('decision'), sources: await st.list('source'), relations: await st.list('relation'), insights: await st.list('insight') });
  for (const src of [EC.outline, EC.notes]) {
    const rep = await IM.importAll(st, [{ text: src.text, title: src.title }]);
    assert.equal(rep.added.length, 1, rep.errors[0]);
    const run = await A.ingest(st, { transport: tr, local: true, sourceIds: [rep.added[0].id] });
    assert.equal(run.status, 'review');
    const choice = {}; run.proposals.forEach((g) => g.items.forEach((it) => { if (it.type !== 'claim' || it.claim.origin === 'verified') choice[it.key] = true; }));
    const ap = await A.apply(st, run.id, choice); assert.deepEqual(ap.errors, []);
  }
  let d = await data();
  const titles = d.pages.map((p) => p.title);
  for (const want of ['音素意识', '字母原则', '阅读流利度', '位值']) assert.ok(titles.includes(want), want + ' is a page: ' + titles.join('、'));
  assert.ok(d.pages.length >= 10 && d.sources.length === 2);
  const links = await K.suggest(st, { local: true });
  assert.ok(links.suggested.length >= 3, 'links were found');
  for (const r of links.suggested.slice(0, 4)) await K.decide(st, r.id, 'confirmed');
  d = await data();
  const cov = E.coverage(d);
  assert.equal(cov.source.title, EC.outline.title); assert.equal(cov.items.length, 26);
  assert.ok(cov.full >= 4, 'the notes cover some points: ' + cov.full); assert.ok(cov.none >= 8, 'and leave many open: ' + cov.none);
  assert.equal(cov.items.find((i) => i.text.startsWith('音素意识')).level, 'full'); assert.equal(cov.items.find((i) => i.text.startsWith('戏剧')).level, 'none');
  assert.deepEqual(cov.groups.map((g) => g.head), ['英语语言艺术与阅读', '数学', '社会研究', '科学', '艺术、健康与体育']);
  const g = E.glossary(d); assert.ok(g.some((x) => x.term === '音素意识') && g.length >= 4, g.map((x) => x.term).join('、'));
  const cards = E.cards(d); assert.ok(cards.length >= 10); assert.ok(E.due(cards, {}, t).length === 10);
  assert.ok(E.outline(d).roots.length >= 1);
  const pick = d.pages.filter((p) => ['音素意识', '字母原则', '阅读流利度'].includes(p.title)).map((p) => p.id);
  const ins = await Y.synthesize(st, pick, 'synthesize', { local: true }); assert.equal(ins.doc.status, 'Draft');
  const ans = await A.ask(st, EC.questions[0], { transport: tr, local: true }); assert.equal(ans.status, 'answered');
  const h = X.lint(await data()); assert.ok(h.score > 50 && h.score <= 100);
});

await test('4.0 engines: 归类 separates umbrella roots into 5 EC-6 subject clusters, 提纲 builds 3+ levels, 矛盾 catches numeric clashes without cross-subject false alarms, and 查重 merges provenance', async () => {
  let t = 1796000000000; const st = S.createStore({ now: () => (t += 60000) });
  const tr = L.transport({});
  for (const src of [EC.outline, EC.notes]) {
    const rep = await IM.importAll(st, [{ text: src.text, title: src.title }]);
    const run = await A.ingest(st, { transport: tr, local: true, sourceIds: [rep.added[0].id] });
    const ch = {}; run.proposals.forEach((g) => g.items.forEach((it) => { if (it.type !== 'claim' || it.claim.origin === 'verified') ch[it.key] = true; }));
    await A.apply(st, run.id, ch);
  }
  await K.suggest(st, { local: true });
  for (const r of (await st.list('relation')).filter((x) => x.status === 'suggested' && x.confidence >= 0.6 && x.evidence.length)) {
    await K.decide(st, r.id, 'confirmed');
  }
  const d = { pages: await st.list('page'), decisions: await st.list('decision'), sources: await st.list('source'), relations: await st.list('relation'), insights: await st.list('insight') };
  assert.ok(!d.pages.some((p) => ['怎样', '学生', '科目', '考试'].includes(p.title)), 'no generic weak words become pages');
  const clu = E.clusters(d);
  assert.equal(clu.groups.length, 5, '5 distinct EC-6 subject clusters');
  assert.ok(clu.umbrellas.some((u) => u.title === 'EC-6 核心科目考试'));
  const ol = E.outline(d);
  assert.ok(ol.placed >= 28 && ol.maxDepth >= 2, 'deep curriculum outline');
  const cfs = E.conflicts(d);
  assert.equal(cfs.length, 1, 'only the real 45 vs 52 discrepancy on ELA is flagged');
  assert.equal(cfs[0].a.title, '英语语言艺术与阅读');
  const tm = E.temporal(d, await st.history());
  assert.ok(tm.totalEvents >= 30 && tm.multiSource.length >= 1, 'tracks cross-source page enrichment');
  const dups = E.duplicates(d);
  assert.ok(dups.length >= 1);
  const w = await E.mergeDuplicate(st, dups[0]);
  assert.ok(w.ok, '1-click duplicate merge succeeds and preserves sources');
  assert.equal(E.duplicates({ ...d, pages: await st.list('page') }).length, dups.length - 1);
});

console.log('living-knowledge engines: ' + results.length + ' tests passed\n - ' + results.join('\n - '));
