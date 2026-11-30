/* node quest/tests/quest.test.cjs — the learner's record and the toolbox, without a browser */
const assert = require('assert');
const Core = require('../quest-core.js'), Data = require('../quest-data.js');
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
t('the first quest has what it needs', () => { const L = Data.LEVEL1; assert.ok(L.observations.length >= 4 && L.statements.length >= 5 && L.concepts.length === 4); assert.ok(L.statements.some((s) => s.a === 'fact') && L.statements.some((s) => s.a === 'infer')); L.concepts.filter((c) => c.options).forEach((c) => assert.strictEqual(c.options.filter((o) => o[0] === 'right').length, 1)); Data.TRANSFER.forEach((c) => assert.strictEqual(c.next.options.filter((o) => o[0] === 'good').length, 1)); assert.strictEqual(Data.QUESTS.length, 7); Data.QUESTS.forEach((q) => q.unlocks.forEach((id) => assert.ok(Data.tool(id), id))); const all = {}; Data.QUESTS.forEach((q) => q.unlocks.forEach((id) => { all[id] = 1; })); assert.strictEqual(Object.keys(all).length, 10, 'every tool is unlocked by some quest'); });
console.log('\n' + n + ' passed');
