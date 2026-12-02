// Minest 个人知识库 5.0 · Active 8-Engine Organisers, One-Click Self-Heal, and Search 5 卡 & Knowledge Bidirectional Bridge
// (node tests/living-knowledge/v5.test.mjs)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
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
const B = require(join(root, 'living-knowledge/js/lk-bridge.js'));
require(join(root, 'living-knowledge/js/lk-ec6.js'));
const EC = globalThis.MinestLKEC6;

const results = [];
async function test(name, fn) { await fn(); results.push(name); }

function memStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] || null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); }
  };
}

await test('5.0 active organisers: weavePages, applyClusterTags, compileOutlines, enrichTemporal, promoteInsight, scaffoldGaps, resolveConflict, healLibrary', async () => {
  let t = 1798000000000;
  const st = S.createStore({ now: () => (t += 30000) });
  const tr = L.transport({});

  // 1. Ingest EC-6 outline + notes
  for (const src of [EC.outline, EC.notes]) {
    const rep = await IM.importAll(st, [{ text: src.text, title: src.title }]);
    const run = await A.ingest(st, { transport: tr, local: true, sourceIds: [rep.added[0].id] });
    const ch = {};
    run.proposals.forEach((g) => g.items.forEach((it) => { if (it.type !== 'claim' || it.claim.origin === 'verified') ch[it.key] = true; }));
    await A.apply(st, run.id, ch);
  }

  // 2. Links + Weave [[wiki links]] into page Markdown (protecting locked pages)
  await K.suggest(st, { local: true });
  for (const r of (await st.list('relation')).filter((x) => x.status === 'suggested' && x.confidence >= 0.6 && x.evidence.length)) {
    await K.decide(st, r.id, 'confirmed');
  }
  const wv = await E.weavePages(st);
  assert.ok(wv.wovenPages >= 10 && wv.addedLinks >= 8, 'pages gain structured Markdown and [[wiki links]]');

  // 3. Cluster auto-tagging
  const cl = await E.applyClusterTags(st);
  assert.equal(cl.groups, 5);
  assert.ok(cl.tagged >= 20, 'unlocked pages receive 主题:* tags');
  const mathConcept = await st.get('page', M.pageId('位值'));
  assert.ok((mathConcept.tags || []).some((tg) => tg.startsWith('主题:')));

  // 4. Outline compilation onto topic/umbrella hubs
  const ol = await E.compileOutlines(st, true);
  assert.ok(ol.compiledHubs >= 4, 'topic hubs gain ## 下属目录 blocks');
  const rootHub = await st.get('page', M.pageId('EC-6 核心科目考试'));
  assert.match(rootHub.markdown, /## 下属目录/);

  // 5. Temporal enrichment marks multi-source corroborated pages
  const tm = await E.enrichTemporal(st);
  assert.ok(tm.corroborated >= 1);

  // 6. Insight promotion into a 专题综述 wiki page
  const insRes = await Y.synthesize(st, [M.pageId('音素意识'), M.pageId('字母原则'), M.pageId('阅读流利度')], 'synthesize', { local: true });
  const prom = await E.promoteInsight(st, insRes.doc.id);
  assert.ok(prom.ok && prom.pageId.startsWith('pg_'));
  assert.equal((await st.get('insight', insRes.doc.id)).status, 'Confirmed');

  // 7. Gap scaffolding creates study stub pages for uncovered exam points
  const scaf = await E.scaffoldGaps(st, 3);
  assert.equal(scaf.created, 3);

  // 8. Conflict marking & 1-click resolution
  await E.markConflicts(st);
  let cfs = E.conflicts({ pages: await st.list('page'), relations: await st.list('relation') });
  assert.equal(cfs.length, 1);
  const resW = await E.resolveConflict(st, cfs[0], 'keep-a');
  assert.ok(resW.ok);
  cfs = E.conflicts({ pages: await st.list('page'), relations: await st.list('relation') });
  assert.equal(cfs.length, 0, 'conflict is cleanly resolved');

  // 9. Add a missing [[link]] and an orphan page, then run healLibrary()
  await st.put('page', { id: 'pg_orphan_note', title: '零散随想', type: 'note', markdown: '参见 [[尚未创建的延伸概念]]。', claims: [] }, { baseRev: 0 });
  await st.put('page', { id: 'pg_totally_alone', title: '完全孤立页', type: 'note', markdown: '单独的一句话。', claims: [] }, { baseRev: 0 });
  const heal = await E.healLibrary(st, { confirmGrounded: true });
  assert.ok(heal.createdMissing >= 1, 'missing [[link]] stub page created');
  assert.ok(heal.linkedOrphans >= 1, 'orphan page connected');
  assert.ok(heal.afterScore >= heal.beforeScore, `health improved: ${heal.beforeScore} -> ${heal.afterScore}`);
});

await test('5.0 Minest ecosystem bridge: Search 5 卡 (minest.lab.kw.*) ⇄ 个人知识库 ⇄ Knowledge (minest.knowledge.v1 / Golden Frameworks)', async () => {
  let t = 1799000000000;
  const st = S.createStore({ now: () => (t += 10000) });
  const storage = memStorage({
    'minest.lab.kw.cc:c1': JSON.stringify({ id: 'c1', labels: { zh: '最小可行行动', en: 'Minimum Viable Action' }, aliases: ['MVA'], kind: 'concept', definition: '把任务缩减到两分钟可启动的最小动作。', provenance: 'user' }),
    'minest.lab.kw.cc:c2': JSON.stringify({ id: 'c2', labels: { zh: '启动阻力', en: 'Activation Friction' }, aliases: [], kind: 'concept', definition: '开始一件事所需的初始能量阈值。', provenance: 'user' }),
    'minest.lab.kw.ko:k1': JSON.stringify({ id: 'k1', title: '克服拖延课题', original_input: '如何克服复杂项目的启动拖延', concept_ids: ['c1', 'c2'], notes: [{ text: '先切小动作' }] }),
    'minest.lab.kw.kr:r1': JSON.stringify({ id: 'r1', from: 'cc:c1', to: 'cc:c2', type: 'applies-to', note: '降低启动阻力', provenance: 'user', ko: 'k1' }),
    'minest_boards': JSON.stringify([{
      id: 'b-test', title: '哲学随笔看板',
      columns: [{ id: 'col-1', title: '伦理', cards: [{ id: 'card-1', title: 'Categorical Imperative', titleZh: '定言令式', meaning: '只按照你同时能够愿意它成为普遍法则的准则行动。' }] }]
    }])
  });

  const stat0 = B.status({ storage });
  assert.equal(stat0.search5.objects, 1);
  assert.equal(stat0.search5.concepts, 2);
  assert.equal(stat0.knowledge.boards, 1);

  // Pull from Search 5 卡
  const p5 = await B.pullSearch5(st, { storage });
  assert.ok(p5.pages >= 3 && p5.relations >= 1);
  const mvaPage = await st.get('page', M.pageId('最小可行行动'));
  assert.ok(mvaPage && mvaPage.aliases.includes('Minimum Viable Action'));

  // Pull from Minest Knowledge boards
  const pk = await B.pullKnowledge(st, { storage });
  assert.ok(pk.boards === 1 && pk.pages >= 1);
  assert.ok(await st.get('page', M.pageId('定言令式')));

  // Import real Minest Golden Framework JSON (philosophy.json)
  const philJson = JSON.parse(readFileSync(join(root, 'tools/knowledge/frameworks/philosophy.json'), 'utf8'));
  const fw = await B.importFrameworkCollection(st, philJson);
  assert.ok(fw.ok && fw.frameworks >= 1 && fw.pages >= 4);

  // Push back to Search 5 卡 and Minest Knowledge
  const out5 = await B.pushSearch5(st, { storage, title: '导出的哲学与行为工具箱', forgeRun: { toolId: 'kant', conclusion: '通过普遍化检验', actionStep: '公开透明执行' } });
  assert.ok(out5.ok && out5.concepts >= 5);
  assert.ok(JSON.parse(storage.getItem('minest.lab.kw.ko:' + out5.koId)).model_run_ids.length === 1);

  const outKn = await B.pushKnowledge(st, E, { storage });
  assert.ok(outKn.ok && outKn.items >= 5);
  const savedKn = JSON.parse(storage.getItem('minest.knowledge.v1'));
  assert.equal(savedKn.x['kn:course:personal-kb'].v.format, 'minest.knowledge/1');
});

console.log('personal-kb v5.0: ' + results.length + ' tests passed\n - ' + results.join('\n - '));
