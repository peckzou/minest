/* node quest/tests/quest.test.cjs — the learner's record and the toolbox, without a browser */
const assert = require('assert');
const Core = require('../quest-core.js'), Data = require('../quest-data.js'), Levels = require('../quest-levels.js'), Sync = require('../quest-sync.js');
const LKM = require('../../../living-knowledge/js/lk-model.js'), LKS = require('../../../living-knowledge/js/lk-store.js');
let clock = 1000; const mem = {}; const storage = { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
const Q = Core.create(storage, { now: () => (clock += 10) });
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok ' + n + ' ' + name); };

t('a new explorer knows nothing', () => { assert.strictEqual(Q.items().length, 0); const ab = Q.abilities(); Core.ABILITIES.forEach((a) => assert.strictEqual(ab[a.id].level, 0)); assert.strictEqual(Q.replay().length, 1); assert.strictEqual(Q.replay()[0].type, 'initial'); });
t('a wrong first run is recorded as it happened', () => {
  Q.startRun('q1', 'story');
  Q.log('anomaly.found', { text: '桨折了', short: '桨折了' });
  Q.log('observe', { method: 'sight', label: '看' });
  Q.log('question.ask', { text: '看到就是知道吗', own: false });
  Q.log('hypothesis.set', { id: 'bent', text: '桨是弯的', confidence: 90 });
  Q.log('observe', { method: 'touch', label: '摸', discrepancy: '眼和手不一致', bearing: 'refutes' });
  Q.log('classify.answer', { text: '桨断了', answer: 'fact', correct: false, first: true }); Q.log('reasoning.error', { what: '把推测当成了事实' });
  Q.log('classify.answer', { text: '桨断了', answer: 'infer', correct: true, first: false });
  Q.unlockTool('counterexample'); Q.log('predict', { correct: true }); Q.useTool('counterexample', { name: '反例检验', sound: true, context: 'story' });
  Q.log('judgement.revise', { changed: true, towardEvidence: true, calibrated: true, text: '桨是直的', confidence: 85 });
  Q.gainConcept('observation', { title: '观察' }); Q.gainConcept('inference', { title: '推测' });
  Q.correct('inference', '推测就是瞎猜', '推测是从观察多走的一步'); Q.setLevel('inference', 3, '用自己的话说出来了');
  Q.link('observation', 'inference', 'leads-to', '多走了一步');
  Q.log('transfer.attempt', { title: '没回的消息', success: true, hints: 0, concepts: ['observation', 'inference'] });
  Q.log('reflect', { text: '我一开始把看起来当成了就是', namedError: true });
  Q.finishRun({ ok: true });
  const f = Q.firsts(); f.forEach((x) => assert.ok(x.event, x.title + ' is recorded'));
  assert.strictEqual(Q.firsts().filter((x) => x.id === 'first_error')[0].event.data.what, '把推测当成了事实');
});
t('a concept keeps its level, its uses, its corrections and its links', () => { const c = Q.item('inference'); assert.strictEqual(c.level, 3); assert.strictEqual(c.corrections.length, 1); Q.useConcept('inference', 'test'); assert.strictEqual(Q.item('inference').uses, 1); assert.strictEqual(Q.item('observation').links[0].to, 'inference'); assert.strictEqual(Q.link('observation', 'inference', 'leads-to'), null, 'the same link is not made twice'); });
t('abilities come from evidence, each with the events behind it', () => { const ab = Q.abilities(); assert.ok(ab.observation.score > 0 && ab.critical.score >= 3 && ab.application.score >= 3 && ab.reflection.score >= 2); Object.keys(ab).forEach((k) => ab[k].evidence.forEach((e) => assert.ok(e.event && e.text))); assert.ok(ab.application.level >= 1 && ab.application.level < 4, 'one quest does not max an ability'); });
t('clicking around earns nothing', () => { const before = JSON.stringify(Q.abilities()); for (let i = 0; i < 50; i++) Q.log('ui.open', { panel: 'hub' }); assert.strictEqual(JSON.stringify(Q.abilities()), before); });
t('the replay grows from nothing, one event at a time', () => { const fr = Q.replay(); assert.strictEqual(fr[0].nodes.length, 0); let last = 0; fr.forEach((x) => { assert.ok(x.nodes.length >= last); last = x.nodes.length; }); const end = fr[fr.length - 1]; assert.ok(end.nodes.some((x) => x.kind === 'concept')); assert.ok(end.links.some((l) => l.type === 'leads-to')); assert.ok(fr.some((x) => x.first === '第一次推理错误') && fr.some((x) => x.first === '第一次成功迁移应用')); });
t('the record survives a reload', () => { const Q2 = Core.create(storage); assert.strictEqual(Q2.items('concept').length, 2); assert.strictEqual(Q2.state().events.length, Q.state().events.length); });
t('the backpack exports as Markdown', () => { const md = Q.markdown(); assert.ok(/## 概念/.test(md) && /推测/.test(md) && /修正过的误解/.test(md) && /思考能力/.test(md)); });
t('every tool has steps, a boundary and a check that reads the inputs', () => { assert.strictEqual(Data.TOOLS.length, 10); Data.TOOLS.forEach((tl) => { assert.ok(tl.when && tl.limits && tl.steps.length >= 4, tl.id); const empty = tl.check({}); assert.strictEqual(empty.sound, false, tl.id + ' rejects empty input'); assert.ok(empty.notes.length); }); });
t('the checks tell good reasoning from bad', () => {
  const T = Data.tool;
  assert.strictEqual(T('deduction').check({ p: '下雨', q: '地湿', second: 'q', c: '下雨了' }).sound, false);   // affirming the consequent
  assert.strictEqual(T('deduction').check({ p: '下雨', q: '地湿', second: 'nq', c: '没下雨' }).sound, true);
  assert.strictEqual(T('socratic').check({ claim: '勇敢是好的', word: '勇敢', def: '勇敢就是很勇敢的样子', example: 'x', revised: 'y' }).sound, false);   // circular
  assert.strictEqual(T('induction').check({ cases: ['a', 'b'], rule: '都是白的', varied: 'same' }).sound, false);
  assert.strictEqual(T('counterexample').check({ claim: '所有天鹅都是白的', predict: '每只都是白的', case: '澳洲的天鹅', found: 'yes', revised: '我见过的天鹅多数是白的' }).sound, true);
  assert.strictEqual(T('dialectic').check({ thesis: 'A', anti: 'B', rightA: 'x', rightB: 'y', tension: 'z', higher: 'A' }).sound, false);   // picking a side is not a synthesis
  assert.strictEqual(T('mva').check({ insight: 'x', act: '回消息之前先问自己这是看到的还是猜的', when: '今晚', sign: '少误会一次' }).sound, true);
});
t('the first quest has what it needs', () => { const L = Data.LEVEL1; assert.ok(L.observations.length >= 4 && L.statements.length >= 5 && L.concepts.length === 4); assert.ok(L.statements.some((s) => s.a === 'fact') && L.statements.some((s) => s.a === 'infer')); L.concepts.filter((c) => c.options).forEach((c) => assert.strictEqual(c.options.filter((o) => o[0] === 'right').length, 1)); Data.TRANSFER.forEach((c) => assert.strictEqual(c.next.options.filter((o) => o[0] === 'good').length, 1)); assert.strictEqual(Data.QUESTS.length, 7); Data.QUESTS.forEach((q) => { assert.strictEqual(q.status, 'playable', q.id + ' is playable'); q.unlocks.forEach((id) => assert.ok(Data.tool(id), id)); }); const all = {}; Data.QUESTS.forEach((q) => q.unlocks.forEach((id) => { all[id] = 1; })); assert.strictEqual(Object.keys(all).length, 10, 'every tool is unlocked by some quest'); });

t('quests 2 to 7 have complete playable specs and challenges cover all 10 tools', () => {
  ['q2', 'q3', 'q4', 'q5', 'q6', 'q7'].forEach((id) => {
    const S = Levels.SPECS[id];
    assert.ok(S && S.observations.length >= 4 && S.questions.length >= 2 && S.hypotheses.length >= 3 && S.drills.length >= 3 && S.concepts.length >= 3 && S.links.length >= 2 && S.transfers.length >= 2, id + ' spec complete');
    S.drills.forEach((d) => assert.ok(d.opts.some((o) => o[0] === d.right), id + ' drill has right option'));
    S.concepts.filter((c) => c.options).forEach((c) => assert.strictEqual(c.options.filter((o) => o[0] === 'right').length, 1, id + ' ' + c.id));
    S.links.forEach((l) => assert.strictEqual(l.options.filter((o) => o[0] === 'right').length, 1, id + ' link'));
    S.transfers.forEach((tr) => assert.strictEqual(tr.next.options.filter((o) => o[0] === 'good').length, 1, tr.id));
  });
  assert.strictEqual(Data.CHALLENGES.length, 10);
  const covered = {};
  Data.CHALLENGES.forEach((c) => { covered[c.tool] = 1; if (c.combo) covered[c.combo] = 1; });
  assert.strictEqual(Object.keys(covered).length, 10, 'all 10 tools appear in challenges');
});

t('open-text evaluation distinguishes genuine questions, paraphrases and reflections from filler', () => {
  assert.strictEqual(Q.evalQuestion('啊啊啊啊啊啊').ok, false);
  assert.strictEqual(Q.evalQuestion('这支桨明明是直的').ok, false, 'bare statement is rejected');
  const qEmp = Q.evalQuestion('这支木桨在水面下断了吗？');
  assert.strictEqual(qEmp.ok, true); assert.strictEqual(qEmp.philosophical, false);
  const qPhil = Q.evalQuestion('我亲眼看到的样子，凭什么能算作真正的知道？');
  assert.strictEqual(qPhil.ok, true); assert.strictEqual(qPhil.philosophical, true);

  const obsC = Data.LEVEL1.concepts[0];
  assert.strictEqual(Q.evalDefinition(obsC.def, obsC).ok, false, 'verbatim copy rejected');
  assert.strictEqual(Q.evalDefinition('观察就是去观察一下', obsC).ok, false, 'circular definition rejected');
  const para = Q.evalDefinition('只记下感官直接接触到的现象，还不急着往下推原因', obsC);
  assert.strictEqual(para.ok, true); assert.strictEqual(para.level3, true);

  assert.strictEqual(Q.evalReflection('很好玩不错').ok, false, 'generic praise rejected');
  const ref = Q.evalReflection('我原本以为眼睛看到折了就是断了，后来摸过才发现把推测当成了事实。');
  assert.strictEqual(ref.ok, true); assert.strictEqual(ref.substantive, true);
});

t('mergeState combines multi-device records without losing events, concepts or links', () => {
  const mA = {}, mB = {};
  const QA = Core.create({ getItem: (k) => mA[k] || null, setItem: (k, v) => { mA[k] = v; } }, { now: () => 5000 });
  const QB = Core.create({ getItem: (k) => mB[k] || null, setItem: (k, v) => { mB[k] = v; } }, { now: () => 6000 });
  QA.gainConcept('observation', { title: '观察', level: 2 });
  QB.gainConcept('definition', { title: '定义', level: 3, mine: '划清概念包含什么与排除什么的边界条件' });
  QB.unlockTool('socratic', 'q2');
  assert.strictEqual(QA.mergeState(QB.state()), true);
  assert.strictEqual(QA.item('definition').level, 3);
  assert.strictEqual(QA.toolOpen('socratic'), true);
});

t('the open world: every blueprint is a toolbox tool with a reason for each part, and every wisp yields to one tool', () => {
  const WD = require('../quest-world-data.js');
  assert.strictEqual(WD.BLUEPRINTS.length, 10); assert.strictEqual(WD.WISPS.length, 20);
  assert.strictEqual(new Set(WD.BLUEPRINTS.map((b) => b.tool)).size, 10, 'one blueprint per tool');
  WD.BLUEPRINTS.forEach((b) => { assert.ok(Data.tool(b.tool) && b.concept.def && b.misfit && b.pitch, b.id); b.slots.forEach((s) => assert.ok(WD.mat(s.need) && s.hint && s.because, b.id + ' ' + s.n)); assert.strictEqual(WD.WISPS.filter((w) => w.tool === b.id).length, 2, b.id + ' has two wisps'); });
  WD.WISPS.forEach((w) => { assert.ok(w.claim && w.after, w.id); w.rounds.forEach((r) => { assert.ok(r.tiles.some((x) => x[1]) && r.tiles.some((x) => !x[1]), w.id + ' has right and wrong tiles'); r.tiles.forEach((x) => assert.ok(x[2], w.id + ' explains every tile')); }); });
  WD.MATS.forEach((m) => assert.ok(WD.BLUEPRINTS.some((b) => b.slots.some((s) => s.need === m.id)), m.id + ' is used'));
  WD.INTERESTS.forEach((i) => i.bps.forEach((b) => assert.ok(WD.bp(b), i.id)));
});

(async () => {
  const store = LKS.createStore({ local: LKS.memoryLocal(), userId: 'tester' });
  Q.addItem('reasoning', { id: 'r-tool-1', title: '概念辨析 · 观察与推测', text: '把看到的与推出来的分开', tool: 'distinguish' });
  const rep = await Sync.writeQuestToLK(Q, LKM, store);
  assert.strictEqual(rep.ok, true);
  assert.ok(rep.pages >= 2 && rep.relations >= 1 && rep.decisions >= 1, 'synced pages, relations and decisions into Personal KB 5.0');
  const pages = await store.list('page'), rels = await store.list('relation'), decs = await store.list('decision');
  assert.ok(pages.some((p) => p.title === '观察' && p.tags.includes('哲学岛')));
  assert.ok(rels.some((r) => r.status === 'confirmed' && r.type === 'evolved_from'));
  assert.ok(decs.some((d) => d.state === 'Proposed'));
  n++; console.log('ok ' + n + ' direct sync into Personal Knowledge Base 5.0 (MinestLKStore) passes planWrite');
  console.log('\n' + n + ' passed');
})().catch((e) => { console.error(e); process.exit(1); });

// ---- the tools' pictures (quest-figures.js): one for every tool, a beacon for every step, and the island's own copy of the stage
(() => {
  const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), dir = path.join(__dirname, '..');
  const made = []; const win = { MinestFxStage: { model: (id) => made.push(id) }, MinestFxModels: { figure: Object.assign(() => ({}), { sky() {}, person() {}, star() {}, gear() {}, lerp() {} }) } };
  new Function('window', fs.readFileSync(path.join(dir, 'quest-figures.js'), 'utf8').replace("typeof window !== 'undefined' ? window : this", 'window'))(win);
  const src = fs.readFileSync(path.join(dir, 'quest-figures.js'), 'utf8');
  t('every tool of the toolbox has a picture, with a beacon for each of its steps', () => {
    Data.TOOLS.forEach((tool) => {
      assert.ok(win.PIQuestFigures.has(tool.id), 'no picture for ' + tool.id);
      const head = src.split("tool('" + tool.id + "'")[1].split('draw:')[0].split('spots:')[1];
      assert.deepStrictEqual([...head.matchAll(/id: '([^']+)'/g)].map((x) => x[1]).sort(), tool.steps.map((s) => s.id).sort(), tool.id);
    });
    assert.deepStrictEqual(made, Data.TOOLS.map((x) => 'q:' + x.id));
  });
  t('the island carries its own copy of the stage, in step with the source', () => {
    const out = execFileSync('/usr/bin/python3', [path.join(dir, 'build_stage.py'), '--check'], { encoding: 'utf8' });
    assert.ok(/up to date/.test(out));
    assert.ok(/up to date/.test(execFileSync('/usr/bin/python3', [path.join(dir, 'build_codex.py'), '--check'], { encoding: 'utf8' })), 'the codex files are in step with tools/toolkit');
    const page = fs.readFileSync(path.join(dir, '..', 'philosophers.html'), 'utf8');
    assert.ok(page.indexOf('quest/quest-stage.js') < page.indexOf('quest/quest-figures.js') && page.indexOf('quest/quest-figures.js') < page.indexOf('quest/quest-ui.js'), 'stage, then figures, then the UI');
  });
  t('the codex has all three shelves: 10 tools, 100 concepts, 106 models, each with a scene to draw its thumbnail from', () => {
    const w2 = {}; new Function('window', fs.readFileSync(path.join(dir, 'quest-codex-data.js'), 'utf8'))(w2);
    const d = w2.PICodexData; assert.strictEqual(d.models.length, 106); assert.strictEqual(d.concepts.length, 100); assert.strictEqual(Data.TOOLS.length, 10);
    const figs = fs.readFileSync(path.join(dir, 'quest-codex-figures.js'), 'utf8');
    d.models.forEach((m) => assert.ok(figs.includes("tk('" + m.id + "'"), 'no scene for the model ' + m.id));
    d.concepts.forEach((c) => { assert.ok(figs.includes("cc('" + c.id + "'"), 'no scene for the concept ' + c.id); ['title', 'definition', 'example', 'use', 'misuse'].forEach((k) => assert.ok(c[k], c.id + ' has no ' + k)); });
    d.models.forEach((m) => assert.ok(/[\u4e00-\u9fff]/.test(m.title), m.id + ' has a Chinese title'));
    const page = fs.readFileSync(path.join(dir, '..', 'philosophers.html'), 'utf8');
    assert.ok(page.indexOf('quest/quest-codex.js') > page.indexOf('quest/quest-ui.js') && page.indexOf('quest/quest-codex.js') < page.indexOf('quest/quest-bag.js'), 'the codex loads after the UI and before the bag that shows its shelf');
    assert.ok(!page.includes('quest-codex-data.js') && !page.includes('quest-codex-figures.js'), 'the two big files are loaded on demand, not with the page');
  });
})();
