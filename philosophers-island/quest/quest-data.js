/* Philosophers' Island · Quest — the content (window.PIQuestData; also a Node module for the tests).
   · TOOLS      the thought toolbox: ten tools, each with when to use it, its steps (real inputs), a check that reads what
                the player actually entered and answers it, and where the tool stops being useful. Where Minest's five
                cards already hold the fuller version of a tool, `card` names it, and the island opens that card.
   · QUESTS     the seven quests of Story mode, each tied to a place and people the island already has.
                Only the first is playable in this round; the others are the design the round was asked for.
   · LEVEL1     the first quest in full: the oar in the water at the landing pier.
   · TRANSFER   everyday cases for carrying the first quest's tools to a new problem.
   · CHALLENGES independent problems for Philosophy Challenge mode.
   · SPOTS      places for Free Exploration: existing scenes as things to wonder about.
   All text is written for this project. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PIQuestData = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  function has(v) { return Array.isArray(v) ? v.filter(function (x) { return String(x || '').trim(); }).length > 0 : String(v || '').trim().length > 0; }
  function len(v) { return String(v || '').trim().length; }
  function n(ok, text) { return { ok: ok, text: text }; }

  var TOOLS = [
    { id: 'distinguish', name: '概念辨析', en: 'Telling concepts apart', by: 'q1', glyph: '辨',
      when: '两个词常被混着用，而混用会让你下错结论的时候。比如"看到的"和"推出来的"。',
      limits: '分清了概念，并不等于知道哪个说法是对的；它只帮你看清自己在说什么。有些概念的边界本来就是模糊的。',
      card: { card: 'framework', template: 'concept-analysis', label: '在「知识框架」里做完整的概念分析' },
      steps: [{ id: 'a', label: '第一个概念', type: 'text' }, { id: 'b', label: '容易和它混在一起的概念', type: 'text' }, { id: 'same', label: '它们像在哪里', type: 'text' }, { id: 'diff', label: '它们差在哪里（一句话）', type: 'text' }, { id: 'edge', label: '举一个分不太清的例子', type: 'text', optional: true }, { id: 'test', label: '用什么问题可以把两者分开', type: 'text', hint: '比如：这是我直接看到的吗？' }],
      check: function (v) { var notes = [n(has(v.a) && has(v.b) && v.a.trim() !== v.b.trim(), '说出了两个不同的概念'), n(len(v.diff) >= 6, len(v.diff) >= 6 ? '说出了差别' : '差别要说得具体一点，别只写"不一样"'), n(has(v.test), has(v.test) ? '有一个可以拿来检验的问题，以后能反复用' : '还缺一个能把两者分开的检验问题'), n(true, has(v.edge) ? '找到了边界上的例子：这正是概念最需要小心的地方' : '可以再找一个分不太清的例子')];
        var sound = notes[0].ok && notes[1].ok && notes[2].ok; return { sound: sound, notes: notes, result: sound ? '「' + v.a + '」和「' + v.b + '」：' + v.diff + '。检验的问题：' + v.test : '' }; } },
    { id: 'counterexample', name: '反例检验', en: 'Testing with a counterexample', by: 'q1', glyph: '反',
      when: '有人（或你自己）说了一句带"都""总是""一定"的话，或者你有一个想法，想知道它站不站得住。',
      limits: '找到一个反例，足以推翻"所有都是"；但没找到反例，并不证明这句话是对的，只说明它暂时没倒。反例也要是真的，不能是想象里才有的。',
      card: { card: 'models', model: 'conditions', label: '在「思维模型」里做必要与充分条件分析' },
      steps: [{ id: 'claim', label: '要检验的说法', type: 'text' }, { id: 'predict', label: '如果它成立，应该会看到什么', type: 'text', hint: '说得越具体越好检验' }, { id: 'case', label: '去找：有没有一个情况，本该这样却不是这样', type: 'text', hint: '写下你检查的那个情况' }, { id: 'found', label: '结果', type: 'choice', options: [['yes', '找到了反例'], ['no', '没有找到']] }, { id: 'revised', label: '修改后的说法（找到反例时填）', type: 'text', optional: true }],
      check: function (v) { var notes = [n(has(v.claim), '写出了要检验的说法'), n(len(v.predict) >= 4, len(v.predict) >= 4 ? '从说法里推出了一个能检验的预测' : '先说清楚：如果它是对的，应该看到什么'), n(has(v['case']), has(v['case']) ? '真的去检查了一个情况' : '还没有去检查具体的情况')];
        if (v.found === 'yes') notes.push(n(has(v.revised), has(v.revised) ? '找到反例之后，把说法改得更准了' : '找到了反例：原来的说法需要修改，试着把它改准'));
        if (v.found === 'no') notes.push(n(true, '没找到反例。记住：这只说明它暂时站得住，不等于被证明了'));
        var sound = notes.slice(0, 3).every(function (x) { return x.ok; }) && !!v.found && (v.found === 'no' || has(v.revised));
        return { sound: sound, notes: notes, result: !sound ? '' : v.found === 'yes' ? '「' + v.claim + '」遇到了反例，改成：「' + v.revised + '」' : '「' + v.claim + '」这一次没有找到反例' }; } },
    { id: 'socratic', name: '苏格拉底诘问法', en: 'Socratic questioning', by: 'q2', glyph: '问',
      when: '一个观点听起来很对，但你说不清它到底是什么意思、凭什么成立的时候。',
      limits: '它擅长拆开一个说法，不擅长替你建一个新的。问到最后可能只知道"原来的说法不行"，这本身就是进展。',
      card: { card: 'models', model: 'socratic', label: '在「思维模型」里走完整的苏格拉底式定义' },
      steps: [{ id: 'claim', label: '要追问的说法', type: 'text' }, { id: 'word', label: '里面最关键的那个词', type: 'text' }, { id: 'def', label: '你说的这个词是什么意思', type: 'text' }, { id: 'example', label: '举一个符合的例子', type: 'text' }, { id: 'counter', label: '有没有符合定义、却不算数的例子（或反过来）', type: 'text', optional: true }, { id: 'revised', label: '现在你会怎么说', type: 'text' }],
      check: function (v) { var circ = has(v.word) && has(v.def) && v.def.indexOf(v.word.trim()) >= 0;
        var notes = [n(has(v.claim) && has(v.word), '找出了说法里的关键词'), n(len(v.def) >= 6 && !circ, circ ? '定义里又用了「' + v.word + '」这个词本身，等于没有解释。换别的词说' : len(v.def) >= 6 ? '给出了定义' : '定义再说具体一点'), n(has(v.example), has(v.example) ? '有例子' : '缺一个例子'), n(true, has(v.counter) ? '找到了让定义吃力的例子' : '没有找到反例：可以请别人帮你找'), n(has(v.revised), has(v.revised) ? (v.revised.trim() === String(v.claim).trim() ? '说法没有变：如果确实经住了追问，这也是结果' : '说法比开始时更准了') : '最后写下你现在的说法')];
        var sound = notes[0].ok && notes[1].ok && notes[2].ok && notes[4].ok; return { sound: sound, notes: notes, result: sound ? '从「' + v.claim + '」到「' + v.revised + '」' : '' }; } },
    { id: 'deduction', name: '演绎推理', en: 'Deduction', by: 'q3', glyph: '演',
      when: '你想确认：只要前提是真的，结论是不是非真不可。',
      limits: '形式有效不等于结论为真：前提错了，推得再严密结论也可能是错的。它也不告诉你前提从哪里来。',
      card: { card: 'models', model: 'conditions', label: '在「思维模型」里检查必要与充分条件' },
      steps: [{ id: 'p', label: '如果……（条件）', type: 'text' }, { id: 'q', label: '那么……（结果）', type: 'text' }, { id: 'second', label: '第二个前提', type: 'choice', options: [['p', '条件成立了'], ['q', '结果出现了'], ['np', '条件没有成立'], ['nq', '结果没有出现']] }, { id: 'c', label: '你想得出的结论', type: 'text' }],
      check: function (v) { var form = { p: [true, '肯定前件：条件成立，所以结果成立。这一步有效'], nq: [true, '否定后件：结果没出现，所以条件没成立。这一步有效'], q: [false, '肯定后件：结果出现了，不能推出条件成立，因为别的原因也可能带来同样的结果'], np: [false, '否定前件：条件没成立，不能推出结果不会出现，因为它可能由别的原因带来'] }[v.second];
        var notes = [n(has(v.p) && has(v.q), '写出了"如果……那么……"'), n(!!form && form[0], form ? form[1] : '选一个第二前提'), n(has(v.c), has(v.c) ? '写出了结论' : '写下结论')];
        if (form && form[0]) notes.push(n(true, '形式有效。接下来要问的是：前提本身是真的吗？'));
        var sound = notes[0].ok && !!form && form[0] && notes[2].ok; return { sound: sound, notes: notes, result: sound ? '如果' + v.p + '，那么' + v.q + '；' + (v.second === 'p' ? v.p : '并非' + v.q) + '；所以' + v.c : (form && !form[0] ? '这个推理的形式无效：' + form[1] : '') }; } },
    { id: 'induction', name: '归纳推理', en: 'Induction', by: 'q3', glyph: '归',
      when: '你手里有好几个例子，想从中说出一条一般的规律。',
      limits: '归纳的结论永远只是"很可能"。例子再多，下一个也可能不一样；例子要够多、够不同，才值得信。',
      card: { card: 'models', model: 'causal-analysis', label: '在「思维模型」里做因果分析' },
      steps: [{ id: 'cases', label: '你看到的例子（每行一个）', type: 'list' }, { id: 'rule', label: '你想说的规律', type: 'text' }, { id: 'except', label: '已知的例外（没有就空着）', type: 'text', optional: true }, { id: 'varied', label: '这些例子的来源', type: 'choice', options: [['same', '都来自差不多的情况'], ['varied', '来自很不一样的情况']] }],
      check: function (v) { var cs = (v.cases || []).filter(function (x) { return String(x || '').trim(); }), all = /所有|全部|都|总是|一定|永远/.test(v.rule || '');
        var notes = [n(cs.length >= 3, cs.length >= 3 ? '有 ' + cs.length + ' 个例子' : '例子太少：至少要三个，才谈得上规律'), n(has(v.rule), has(v.rule) ? '说出了规律' : '写下你想说的规律'), n(!(all && has(v.except)), all && has(v.except) ? '你写了例外，规律里却说"都"：改成"多数""通常"' : all ? '规律里用了"都/总是"：归纳撑不起这么强的话，除非你查过全部' : '规律的口气和证据相称'), n(v.varied === 'varied', v.varied === 'varied' ? '例子来自不同的情况，规律更可信' : '例子都来自相似的情况：换一种情况可能就不成立')];
        var sound = notes[0].ok && notes[1].ok && notes[2].ok; return { sound: sound, notes: notes, result: sound ? '从 ' + cs.length + ' 个例子得出：' + v.rule + '（很可能，不是一定）' : '' }; } },
    { id: 'four-causes', name: '亚里士多德四因说', en: 'The four causes', by: 'q3', glyph: '因',
      when: '想把"这是什么、为什么是这样"问全的时候，尤其是人造的东西和有目的的活动。',
      limits: '对自然物问"目的"要小心：石头落地没有目的。四因是四个提问的方向，不是四个必须填满的格子。',
      card: { card: 'framework', template: 'aristotle-four-causes', label: '在「知识框架」里用四因模板' },
      steps: [{ id: 'thing', label: '要分析的东西', type: 'text' }, { id: 'material', label: '质料因：它由什么构成', type: 'text' }, { id: 'formal', label: '形式因：是什么让它成为这种东西', type: 'text' }, { id: 'efficient', label: '动力因：是谁、是什么把它造成的', type: 'text' }, { id: 'final', label: '目的因：它是为了什么', type: 'text', optional: true }],
      check: function (v) { var same = has(v.material) && v.material.trim() === String(v.formal || '').trim();
        var notes = [n(has(v.thing), '选定了对象'), n(has(v.material) && has(v.formal) && !same, same ? '质料和形式写成了一样的：质料是"用什么做的"，形式是"做成了什么样"' : (has(v.material) && has(v.formal) ? '分开了质料和形式' : '质料因和形式因都要填')), n(has(v.efficient), has(v.efficient) ? '找到了动力因' : '缺动力因'), n(true, has(v['final']) ? '给出了目的因。再想一下：这个目的是它自己的，还是使用它的人的？' : '没有填目的因：如果它是自然物，这可能正是对的')];
        var sound = notes[0].ok && notes[1].ok && notes[2].ok; return { sound: sound, notes: notes, result: sound ? v.thing + '：由' + v.material + '构成，形式是' + v.formal + '，由' + v.efficient + '造成' + (has(v['final']) ? '，为了' + v['final'] : '') : '' }; } },
    { id: 'dialectic', name: '辩证关系分析', en: 'Dialectical analysis', by: 'q5', glyph: '辩',
      when: '两个说法互相打架，可是各自又都有道理的时候；或者一件事在变化，你想看清它是怎么变的。',
      limits: '不是所有对立都能"综合"。有些冲突里确实有一方是错的；硬要调和，只会得到一句两边都不得罪的空话。',
      card: { card: 'framework', template: 'hegel-development', label: '在「知识框架」里用黑格尔的发展模板' },
      steps: [{ id: 'thesis', label: '一方的说法', type: 'text' }, { id: 'anti', label: '相反的说法', type: 'text' }, { id: 'rightA', label: '第一方说对了什么', type: 'text' }, { id: 'rightB', label: '第二方说对了什么', type: 'text' }, { id: 'tension', label: '两者真正冲突在哪一点', type: 'text' }, { id: 'higher', label: '有没有一个说法，能保住两边说对的部分', type: 'text' }],
      check: function (v) { var copy = has(v.higher) && (v.higher.trim() === String(v.thesis || '').trim() || v.higher.trim() === String(v.anti || '').trim());
        var notes = [n(has(v.thesis) && has(v.anti), '摆出了对立的两方'), n(has(v.rightA) && has(v.rightB), has(v.rightA) && has(v.rightB) ? '两边各自的道理都找到了' : '两边都要找出它说对的地方：只找一边，就不是辩证'), n(has(v.tension), has(v.tension) ? '指出了真正的冲突点' : '缺：它们到底冲突在哪里'), n(has(v.higher) && !copy, copy ? '新的说法只是重复了其中一方：那是选边，不是综合' : (has(v.higher) ? '给出了一个更高的说法。检查一下：两边说对的部分，它都留住了吗？' : '试着写一个能保住两边的说法；写不出来也可以，说明这场冲突可能真有一方错了'))];
        var sound = notes.every(function (x) { return x.ok; }); return { sound: sound, notes: notes, result: sound ? '「' + v.thesis + '」与「' + v.anti + '」→「' + v.higher + '」' : '' }; } },
    { id: 'ethics', name: '伦理视角分析', en: 'Ethical lenses', by: 'q6', glyph: '伦',
      when: '要判断一件事该不该做，而你只凭感觉拿不准的时候。',
      limits: '三个视角常常给出不同的答案，工具不会替你裁决。它的用处是让你看见自己的判断靠的是哪一种理由。',
      card: { card: 'models', model: 'perspectives', label: '在「思维模型」里做多视角分析' },
      steps: [{ id: 'act', label: '要判断的行为', type: 'text' }, { id: 'conseq', label: '后果：谁会得益，谁会受损', type: 'text' }, { id: 'c', label: '只看后果，该做吗', type: 'choice', options: [['y', '该'], ['n', '不该'], ['u', '说不准']] }, { id: 'rule', label: '规则：如果人人都这样做，可以吗？为什么', type: 'text' }, { id: 'd', label: '只看规则，该做吗', type: 'choice', options: [['y', '该'], ['n', '不该'], ['u', '说不准']] }, { id: 'virtue', label: '品格：一个你敬重的人会怎么做', type: 'text' }, { id: 'v', label: '只看品格，该做吗', type: 'choice', options: [['y', '该'], ['n', '不该'], ['u', '说不准']] }],
      check: function (v) { var votes = [v.c, v.d, v.v].filter(Boolean), agree = votes.length === 3 && votes[0] === votes[1] && votes[1] === votes[2];
        var notes = [n(has(v.act), '说清了要判断的行为'), n(has(v.conseq) && has(v.rule) && has(v.virtue), has(v.conseq) && has(v.rule) && has(v.virtue) ? '三个视角都看过了' : '三个视角都要填，少一个就少一种理由'), n(votes.length === 3, votes.length === 3 ? (agree ? '三个视角的结论一致：这个判断比较稳' : '三个视角的结论不一致：这正是这件事难的地方。你更看重哪一个？为什么？') : '每个视角都给一个结论')];
        var sound = notes.every(function (x) { return x.ok; }); return { sound: sound, notes: notes, result: sound ? v.act + '：后果说' + ({ y: '该', n: '不该', u: '说不准' })[v.c] + '，规则说' + ({ y: '该', n: '不该', u: '说不准' })[v.d] + '，品格说' + ({ y: '该', n: '不该', u: '说不准' })[v.v] : '' }; } },
    { id: 'thought-experiment', name: '思想实验', en: 'Thought experiment', by: 'q4', glyph: '想',
      when: '想检验一个想法，而现实里做不了实验：太贵、太危险、不可能，或者只想看清自己的直觉。',
      limits: '思想实验检验的是我们的概念和直觉，不是世界。直觉会因为讲法不同而变；设定得越离奇，结论越要小心。',
      card: { card: 'lab', lab: 'plato-cave', label: '在「思维实验室」里亲身走一遍洞穴' },
      steps: [{ id: 'idea', label: '要检验的想法', type: 'text' }, { id: 'change', label: '设想：只改变哪一件事', type: 'text' }, { id: 'keep', label: '其他什么保持不变', type: 'text' }, { id: 'intuit', label: '这时你的直觉说什么', type: 'text' }, { id: 'shows', label: '这说明了原来的想法什么', type: 'text' }, { id: 'doubt', label: '这个设想可能在哪里骗了你', type: 'text', optional: true }],
      check: function (v) { var notes = [n(has(v.idea), '有一个要检验的想法'), n(has(v.change) && has(v.keep), has(v.change) && has(v.keep) ? '只动一件事，其余不变：这才看得出是它在起作用' : '要说清改了什么、没改什么'), n(has(v.intuit) && has(v.shows), has(v.intuit) && has(v.shows) ? '从直觉走回到了原来的想法' : '写下直觉，以及它说明了什么'), n(true, has(v.doubt) ? '想到了设想本身的弱点' : '再问一句：换一种讲法，直觉会不会变？')];
        var sound = notes[0].ok && notes[1].ok && notes[2].ok; return { sound: sound, notes: notes, result: sound ? '设想' + v.change + '：' + v.shows : '' }; } },
    { id: 'mva', name: '最小可行行动', en: 'Smallest workable action', by: 'q7', glyph: '行',
      when: '想明白了一点什么，想把它带回生活，又怕只停在"想明白了"的时候。',
      limits: '它只保证你开始，不保证方向对。行动之后要回头看结果，再决定下一步。',
      card: { card: 'framework', template: 'problem-analysis', label: '在「知识框架」里做完整的问题分析' },
      steps: [{ id: 'insight', label: '你想带走的那个想法', type: 'text' }, { id: 'act', label: '一天之内能做完的最小动作', type: 'text' }, { id: 'when', label: '什么时候、在哪里做', type: 'text', hint: '比如：今晚回消息之前' }, { id: 'sign', label: '怎么知道它起了作用', type: 'text' }],
      check: function (v) { var timed = /今|明|早|晚|点|之前|之后|时|周|下次|每/.test(v.when || '');
        var notes = [n(has(v.insight), '有一个要带走的想法'), n(len(v.act) >= 4 && len(v.act) <= 60, len(v.act) > 60 ? '这个动作太大了：把它切到一天之内能做完' : (len(v.act) >= 4 ? '动作够小' : '写一个具体的动作')), n(timed, timed ? '有了时间和场合：到时候不用再做决定' : '加上具体的时间或场合，比如"今晚……之前"'), n(has(v.sign), has(v.sign) ? '有办法知道它有没有用' : '缺：怎么知道它起了作用')];
        var sound = notes.every(function (x) { return x.ok; }); return { sound: sound, notes: notes, result: sound ? v.when + '，我会' + v.act : '' }; } }
  ];

  var QUESTS = [
    { id: 'q1', no: 1, title: '事实与推测', question: '观察是否等于知道？', status: 'playable', spot: 'pier', place: '南岸栈桥（登岛的地方）', who: '没有老师：只有一支插在水里的桨',
      anomaly: '靠在栈桥边的桨，在水面的地方看起来折断了。', does: '从不同位置看、伸手摸、把桨提出水面；把说法分成"看到的"和"推出来的"；带着预测去做一次检验。',
      cards: ['compass'], tools: ['distinguish', 'counterexample'], unlocks: ['distinguish', 'counterexample'], concepts: ['观察', '推测', '表象与实在', '证据'], records: '每次观察、提问、假设与把握度、分类的对错、预测、修正、概念的理解程度、迁移题的结果、反思。' },
    { id: 'q2', no: 2, title: '概念与定义', question: '什么使一个事物属于某个类别？', status: 'playable', spot: 'socrates', place: '苏格拉底的柱廊与中央广场', who: '苏格拉底（已有的对谈与圆桌）',
      anomaly: '广场上三样东西都被人叫作"椅子"：馆里的圆桌椅、路边的石墩、康德小径上的长椅；可修屋顶的四脚木马架却没人叫它椅子。苏格拉底问：凭什么？', does: '给"椅子"下定义；苏格拉底用岛上的实物逐个当反例；改定义，直到分得清必要条件和充分条件。',
      cards: ['models', 'framework'], tools: ['socratic', 'distinguish', 'counterexample'], unlocks: ['socratic'], concepts: ['定义', '必要条件', '充分条件', '家族相似'], records: '每一版定义、被哪个反例推翻、最后保留了什么。' },
    { id: 'q3', no: 3, title: '逻辑与推理', question: '一个结论为什么成立？', status: 'playable', spot: 'aristotle', place: '亚里士多德的吕克昂学园', who: '亚里士多德',
      anomaly: '学园门口的石板上刻着一个论证："凡哲人皆好问，苏格拉底好问，所以苏格拉底是哲人。"结论明明是对的，亚里士多德却说这推理坏了。', does: '把论证拆成前提和结论；找出是哪一步的形式坏了；再用岛上的例子做归纳与四因拆解。',
      cards: ['models', 'framework'], tools: ['deduction', 'induction', 'four-causes', 'counterexample'], unlocks: ['deduction', 'induction', 'four-causes'], concepts: ['前提', '结论', '有效', '可靠', '归纳'], records: '选了哪种推理形式、在哪一步出错、改正的次数。' },
    { id: 'q4', no: 4, title: '知识与怀疑', question: '我们凭什么相信某个观点？', status: 'playable', spot: 'plato', place: '柏拉图的洞穴与笛卡尔的书房', who: '柏拉图、笛卡尔',
      anomaly: '洞穴墙上有一匹晃动的"马"，洞里人发誓亲眼看见了；笛卡尔炉边的蜂蜡融化后全变了样，你却说它还是同一块蜡。', does: '走下洞穴看影子与火光，再去笛卡尔书房筛查信念，亲手做一次思想实验。',
      cards: ['lab', 'compass'], tools: ['thought-experiment', 'counterexample', 'socratic'], unlocks: ['thought-experiment'], concepts: ['信念', '理由', '怀疑', '确定性'], records: '每个信念的理由、被怀疑动摇了没有、把握度的变化。' },
    { id: 'q5', no: 5, title: '矛盾与变化', question: '事物如何发生发展？', status: 'playable', spot: 'hegel', place: '感性之溪、综合之桥与黑格尔馆', who: '黑格尔（桥两头是经验论者和唯理论者的馆）',
      anomaly: '桥两头的人各说各的："知识都来自经验""必然知识只能来自理性"。两边都拿得出铁证。', does: '在两岸各收集对方说对的地方；找出真正的冲突点；到桥中间试着写一个保得住两边的扬弃说法。',
      cards: ['framework', 'graph'], tools: ['dialectic', 'distinguish'], unlocks: ['dialectic'], concepts: ['矛盾', '否定', '扬弃', '发展'], records: '两边各自成立的部分、冲突点、综合是否只是选了边。' },
    { id: 'q6', no: 6, title: '自由与责任', question: '选择意味着什么？', status: 'playable', spot: 'kant', place: '康德的散步小径与萨特的咖啡馆', who: '康德、萨特',
      anomaly: '椴树小径的长椅边落下一只钱袋，里面夹着买药的急信，四周空无一人。', does: '用后果、规则、品格三个视角分别判断；检验"人人如此"能否成立；辨认把责任推给借口的"自欺"。',
      cards: ['models', 'lab'], tools: ['ethics', 'thought-experiment', 'socratic'], unlocks: ['ethics'], concepts: ['自由', '责任', '义务', '后果', '自欺'], records: '三个视角各自的结论、是否一致、最后凭哪种理由做的决定。' },
    { id: 'q7', no: 7, title: '综合实践', question: '怎样运用多种思想工具解决复杂问题？', status: 'playable', spot: 'council', place: '广场东南的圆桌会议', who: '你自己召集的几位思想者',
      anomaly: '岛上要决定一件真事：新来的人越来越多，时光图书馆该不该通宵开放并取消珍本限制？支持与反对吵成一团。', does: '自己选工具、自己排顺序拆解提案，最后定出一个明天就能试行的最小可行行动，以及带回现实生活的一步行动。',
      cards: ['compass', 'framework', 'models', 'lab', 'graph'], tools: ['mva', 'distinguish', 'socratic', 'dialectic', 'ethics'], unlocks: ['mva'], concepts: ['问题的结构', '权衡', '行动'], records: '用了哪些工具、顺序、每一步改变了什么、行动之后的回看。' }
  ];

  var LEVEL1 = {
    id: 'q1', title: '水中的桨', sub: '第一个哲学问题 · 事实与推测', at: { x: 196.4, z: 358.2 },
    intro: '船靠了岸。你转身去拿桨，却看到它靠在栈桥边，在水面的地方折成了两截。',
    observations: [
      { id: 'look', method: 'sight', label: '站在栈桥上看', short: '看：折了', result: '桨在水面的地方像是折断了，水下那一截歪向一边。' },
      { id: 'angle', method: 'angle', label: '换个位置再看', short: '换位置：弯得不一样', result: '走到桨的正上方往下看，折得没那么厉害；蹲低了看，折得更厉害。', discrepancy: '位置一变，"弯"的程度也跟着变' },
      { id: 'touch', method: 'touch', label: '伸手顺着桨摸下去', short: '摸：是直的', result: '从上到下是一根直的木头。水面那里没有折痕。', discrepancy: '眼睛说它折了，手说它是直的', bearing: 'refutes' },
      { id: 'lift', method: 'lift', label: '把桨提出水面', short: '提出水面：直的', result: '整支桨是直的，一点没坏。', bearing: 'refutes' },
      { id: 'back', method: 'return', label: '再把桨放回水里', short: '放回去：又折了', result: '一进水，它又"折"了。', needs: 'lift', discrepancy: '同一支桨，在水里折，出了水就直' }
    ],
    questions: [
      { id: 'thing', text: '这支桨到底是弯的还是直的？', kind: '这个问题问的是这支桨。' },
      { id: 'know', text: '我看到它弯了，就等于我知道它弯了吗？', kind: '这个问题问的不是桨，而是"看见"本身。哲学问题常常是这样开始的。' },
      { id: 'trust', text: '眼睛和手说的不一样，该信哪一个？凭什么？', kind: '这个问题问的是：两种观察打架时，拿什么来裁决。' }
    ],
    hypotheses: [{ id: 'bent', text: '桨是弯的（或者断了）', short: '桨是弯的' }, { id: 'straight', text: '桨是直的，是水让它看起来弯', short: '桨是直的' }, { id: 'unknown', text: '现在还不能确定', short: '还不确定' }],
    statements: [
      { id: 's1', text: '在水面的地方，桨看起来折了。', a: 'fact', why: '"看起来折了"是你直接看到的。注意这句话只说了看起来怎样。' },
      { id: 's2', text: '桨断了。', a: 'infer', why: '你没有看到断口。这是从"看起来折了"往前多走的一步。' },
      { id: 's3', text: '顺着桨摸下去，没有摸到折痕。', a: 'fact', why: '这是手直接告诉你的。' },
      { id: 's4', text: '是水让光拐了弯。', a: 'infer', why: '这是一个解释。你并没有直接看到光拐弯；它要靠别的检验来支持。' },
      { id: 's5', text: '换一个位置看，弯的程度不一样。', a: 'fact', why: '这是两次观察的比较，都是看到的。' },
      { id: 's6', text: '所以眼睛是不可信的。', a: 'infer', why: '这是推测，而且推得太远：眼睛在这一件事上骗了你，不等于它总在骗你。' }
    ],
    test: { claim: '桨是弯的', ask: '如果「桨是弯的」是对的，把它提出水面，你应该看到什么？', options: [['bent', '提出来还是弯的'], ['straight', '提出来是直的'], ['unsure', '说不准']], implied: 'bent', outcome: '你把桨提了出来：它是直的。', verdict: '「桨是弯的」推出"提出来还是弯的"，可是看到的是直的。这个说法遇到了反例。' },
    concepts: [
      { id: 'observation', title: '观察', en: 'observation', def: '直接看到、摸到、量到的东西。它只说"我看到了什么"，不说"所以是什么"。', keywords: ['直接', '看', '摸', '感官', '还没', '经验', '现象'],
        ask: '下面哪一句最接近"观察"？', options: [['right', '我直接看到、摸到的东西，还没有加上"所以"'], ['wrong', '我看到的就是事情本来的样子', '这是把"看到的"和"本来的样子"当成了一回事。桨的事正好说明它们可以不一样。'], ['wrong', '我认为对的事情', '认为对，已经是判断了。观察在判断之前。']] },
      { id: 'inference', title: '推测', en: 'inference', def: '从观察出发，往前多走的一步：一个观察没有直接给你的结论。', keywords: ['推出', '结论', '多走', '解释', '判断', '根据', '出发'],
        ask: '下面哪一句最接近"推测"？', options: [['wrong', '没有根据的瞎猜', '推测可以有很好的根据。它和观察的区别不在于好坏，而在于它多走了一步。'], ['right', '从看到的东西出发，得出一个没有直接看到的结论'], ['wrong', '和观察是一回事，只是说法不同', '如果是一回事，你就不会把"看起来折了"说成"断了"之后又发现错了。']] },
      { id: 'appearance', title: '表象与实在', en: 'appearance and reality', def: '东西看起来的样子，和它本来的样子，可以不一样。', keywords: ['看起来', '本来', '显现', '真实', '实际', '表面', '检验'],
        ask: '桨的事说明了什么？', options: [['wrong', '感官永远不可信', '一次出错不等于永远出错。而且你正是靠另一种感官（手）和另一次观察发现了错。'], ['right', '东西看起来怎样，和它本来怎样，可以不一样，所以需要检验'], ['wrong', '只要看得够仔细，看到的就一定是真的', '你看得再仔细，水里的桨还是折的。问题不在仔细，在于只有一种观察。']] },
      { id: 'evidence', title: '证据', en: 'evidence', def: '能让一个说法更可信或更不可信的观察。', keywords: ['支持', '推翻', '检验', '观察', '可信', '理由'] }
    ],
    links: [
      { from: 'observation', to: 'inference', type: 'leads-to', ask: '"观察"和"推测"是什么关系？', options: [['right', '推测从观察出发，但比观察多说了一步', '观察 → 推测'], ['wrong', '它们是一回事', ''], ['wrong', '推测不需要观察', '']] },
      { from: 'evidence', to: 'inference', type: 'supports', ask: '"证据"和"推测"是什么关系？', options: [['wrong', '有了推测就不需要证据', ''], ['right', '证据可以支持一个推测，也可以推翻它', '证据 → 推测'], ['wrong', '证据就是推测', '']] }
    ],
    reflect: { ask: '回头看：刚才哪一步你想错了，或者差点想错？', steps: [['hyp', '一开始的判断'], ['classify', '分"看到的"和"推出来的"'], ['predict', '做预测'], ['concept', '理解概念'], ['none', '这次没有明显的错']] }
  };

  var TRANSFER = [
    { id: 't-message', title: '没有回的消息', short: '没回的消息', text: '你给朋友发了一条消息，三个小时过去了，没有回复。你心里冒出一句：他生气了。',
      statements: [['消息发出去三个小时，没有回复。', 'fact'], ['他生气了。', 'infer'], ['他今天上午还发过一条动态。', 'fact'], ['他是故意不理我。', 'infer']],
      next: { ask: '接下来你会怎么做？', options: [['good', '想一想还有哪些别的原因也会让人三小时不回，再直接问他'], ['bad', '既然他生气了，我也先不理他'], ['bad', '回想自己哪里得罪了他，开始道歉']], why: '"他生气了"是推测。在把它当成事实之前，先找别的解释，再去拿一个新的观察。' } },
    { id: 't-headline', title: '一条新闻标题', short: '新闻标题', text: '标题写着："研究发现：喝咖啡的人更长寿"。你正想多喝两杯。',
      statements: [['在这项调查里，喝咖啡的人平均活得更久。', 'fact'], ['咖啡让人长寿。', 'infer'], ['调查里喝咖啡的人，收入也普遍更高。', 'fact'], ['所以我多喝咖啡就能多活几年。', 'infer']],
      next: { ask: '接下来你会怎么做？', options: [['bad', '每天多喝两杯'], ['good', '问一句：有没有别的东西，能同时让人既爱喝咖啡又活得久'], ['bad', '认定这种研究都是骗人的']], why: '调查看到的是"一起出现"，"是咖啡造成的"是推测。先看有没有别的解释。' } },
    { id: 't-sun', title: '太阳和大地', short: '太阳和大地', text: '一位岛民指着天说："我每天都亲眼看见太阳绕着我们转，这还用问吗？"',
      statements: [['每天看到太阳从东边升起，从西边落下。', 'fact'], ['太阳绕着大地转。', 'infer'], ['站在地上，感觉不到大地在动。', 'fact'], ['所以大地是不动的。', 'infer']],
      next: { ask: '你会怎么回答他？', options: [['bad', '你亲眼看见的，那一定是对的'], ['bad', '你的眼睛根本不可信'], ['good', '你看到的我都同意；我们来找一个观察，在"太阳转"和"大地转"两种说法下结果会不一样']], why: '他看到的是事实，"太阳绕着转"是推测。两种推测都能解释同样的观察时，要找一个能分开它们的检验。' } },
    { id: 't-meeting', title: '会上的手机', short: '会上的手机', text: '开会时，新来的同事一直低头看手机。散会后有人说："她根本不重视这个项目。"',
      statements: [['开会时她一直在看手机。', 'fact'], ['她不重视这个项目。', 'infer'], ['会后她发来了一份很细的会议记录。', 'fact'], ['她在手机上做别的事。', 'infer']],
      next: { ask: '接下来你会怎么做？', options: [['good', '把"看手机"和"不重视"分开，先去看她用手机在做什么'], ['bad', '提醒大家以后少和她合作'], ['bad', '当面批评她不尊重人']], why: '"一直看手机"是看到的；"不重视"是推测，而且那份会议记录正好是它的反例。' } },
    { id: 't-shadow', title: '洞穴墙上的马', short: '墙上的马', text: '在柏拉图的洞穴里，墙上有一个马的形状在动。旁边的人说："看，一匹马。"',
      statements: [['墙上有一个马的形状。', 'fact'], ['洞里有一匹马。', 'infer'], ['这个形状会随着火光晃动。', 'fact'], ['影子就是马本身。', 'infer']],
      next: { ask: '接下来你会怎么做？', options: [['bad', '相信他：这么多人都看见了'], ['good', '转过身，看看是什么东西把这个形状投到了墙上'], ['bad', '盯着影子再看久一点']], why: '看到的是"墙上的形状"。要知道它是什么，得换一个位置去观察，就像把桨提出水面。' } }
  ];

  var CHALLENGES = [
    { id: 'c-swan', title: '所有的天鹅', tool: 'counterexample', text: '有人说："我见过的天鹅都是白的，所以所有天鹅都是白的。"用反例检验这句话。', seed: { claim: '所有天鹅都是白的' }, hint: '澳大利亚有黑天鹅。', pass: function (r) { return r.sound && r.inputs.found === 'yes'; }, why: '只要一只黑天鹅就够了。改过的说法应该比"所有"弱，比如"我见过的"或"多数"。' },
    { id: 'c-know', title: '"知道"和"相信"', tool: 'distinguish', text: '"我知道明天会下雨"和"我相信明天会下雨"有什么不同？把这两个概念分开。', seed: { a: '知道', b: '相信' }, hint: '相信可以是错的；说"知道"的时候，你在承诺更多的东西。', pass: function (r) { return r.sound; }, why: '常见的分法：相信可以为假；知道要求它是真的，而且你有站得住的理由。' },
    { id: 'c-rumor', title: '岛上的传言', tool: 'counterexample', combo: 'distinguish', text: '有人说："图书馆夜里有灯，一定是有人偷偷住在里面。"先分清这里什么是看到的、什么是推出来的，再用反例检验"有灯就有人住"。', seed: { claim: '夜里有灯就是有人住在里面' }, hint: '灯可以是定时的，也可以是忘了关。', pass: function (r) { return r.sound; }, why: '"夜里有灯"是观察，"有人住"是推测。找一个有灯却没人住的情况，就是反例。' },
    { id: 'c-courage', title: '什么算"勇敢"', tool: 'socratic', text: '雅典少年拉凯斯说："勇敢就是在战场上绝不后退。"用苏格拉底诘问法追问这句话。', seed: { claim: '勇敢就是在战场上绝不后退', word: '勇敢' }, hint: '诱敌深入而假装后退算不算勇敢？面对病痛或权势直言算不算勇敢？', pass: function (r) { return r.sound && r.inputs.revised.trim() !== '勇敢就是在战场上绝不后退'; }, why: '只盯住"战场上不退"既太窄（漏掉战场外的勇敢），又太宽（鲁莽蛮干也不退）。' },
    { id: 'c-wet', title: '石板湿了', tool: 'deduction', text: '有人推理："如果昨夜下雨，广场石板就会湿；今早石板湿了；所以昨夜一定下了雨。"请用演绎推理检查并改成一个真正有效的推理。', seed: { p: '昨夜下了雨', q: '广场石板湿了' }, hint: '石板湿了可能是早晨有人洒水；只有"条件成立了"或"结果没出现"才能必然推出结论。', pass: function (r) { return r.sound; }, why: '从"结果出现"倒推"条件成立"是肯定后件谬误；只有肯定前件或否定后件才必然有效。' },
    { id: 'c-herbs', title: '草药的规律', tool: 'induction', text: '你在岛上东岸摘了四株同一种蓝花草，泡水喝了都提神。你想总结一条稳妥的规律。', seed: { cases: ['东岸第一株蓝花泡水提神', '东岸第二株蓝花泡水提神', '北坡一株蓝花泡水提神'] }, hint: '别用"所有/一定"，而且留意样本来自不同地点才更稳。', pass: function (r) { return r.sound; }, why: '归纳来自有限样本，结论应当保持或然（如"通常能提神"），并留意例外。' },
    { id: 'c-bridge', title: '拆解综合之桥', tool: 'four-causes', text: '用亚里士多德四因说完整分析岛上的「综合之桥」为什么存在。', seed: { thing: '综合之桥' }, hint: '分清石料（质料）、拱桥结构（形式）、建造者（动力）和连接两岸交通与思想汇合（目的）。', pass: function (r) { return r.sound && has(r.inputs['final']); }, why: '人造物最适合四因齐备：石块本身不会自己变成桥，目的和形式决定了它怎样被建造。' },
    { id: 'c-gyges', title: '隐身戒指', tool: 'thought-experiment', text: '柏拉图在《理想国》里讲过牧羊人古各斯的戒指：转一下戒面就会隐身。用思想实验检验"人守规矩只是怕被惩罚"。', seed: { idea: '人守规矩只是怕被惩罚', change: '戴上隐身戒指，做任何事都绝不会被发现' }, hint: '保持此人的日常处境与心智不变，只去掉"被发现的可能"，看直觉里是否仍有人不作恶。', pass: function (r) { return r.sound; }, why: '思想实验通过剥离现实中的奖惩干扰，暴露出我们究竟把道德看成外在约束还是内在选择。' },
    { id: 'c-rules', title: '严格与灵活', tool: 'dialectic', text: '读书会里两派争执不下：一派说"必须严格按计划每天读二十页"，另一派说"读书全凭兴致，定计划只会败坏胃口"。用辩证关系分析处理它。', seed: { thesis: '读书必须严格按每日定量计划执行', anti: '读书应当全凭兴致，不设定量计划' }, hint: '定量保住了持续积累，兴致保住了理解深度；冲突在于把计划当成死命令还是脚手架。', pass: function (r) { return r.sound; }, why: '扬弃不是各退五十步，而是找到把"稳定节奏"和"问题驱动的兴致"同时保住的做法。' },
    { id: 'c-pledge', title: '代签点名册', tool: 'mva', combo: 'ethics', text: '好朋友熬夜赶工睡过了头，发消息求你在晨会点名册上替他签个名。先用伦理视角分析三面衡量，再用最小可行行动定出你此刻怎么做。', comboSeed: { act: '替缺席的好朋友在点名册上代签' }, seed: { insight: '不替人虚假代签，如实帮他请假并记下晨会要点' }, hint: '先看完后果、普遍规则和诚实品格三个视角，再给出今天就能做的具体回应动作（含时间场合与检验标志）。', pass: function (r) { return r.sound; }, why: '当情面与诚信冲突时，先看清三种理由的分量，再用一个具体诚实的小动作（如如实请假并帮他记笔记）把判断落地。' }
  ];

  var SPOTS = [
    { id: 'pier', name: '南岸栈桥', hall: null, at: [192, 356], see: '一支桨插在水里，在水面的地方折了。', seed: '看到的和本来的样子，是一回事吗？', quest: 'q1' },
    { id: 'socrates', name: '苏格拉底的柱廊', hall: 'socrates', see: '一个人站在廊下，逢人就问"你说的这个词是什么意思"。', seed: '我每天在用的词，我说得清它的意思吗？', quest: 'q2' },
    { id: 'plato', name: '柏拉图的洞穴', hall: 'plato', see: '洞穴的墙上有影子在动，背后有火。', seed: '我现在看到的，会不会也只是影子？', quest: 'q4' },
    { id: 'aristotle', name: '亚里士多德的学园', hall: 'aristotle', see: '架子上的东西分门别类，每一样都标着"由什么做成""为了什么"。', seed: '说清一样东西"是什么"，要回答几个问题？', quest: 'q3' },
    { id: 'descartes', name: '笛卡尔的书房', hall: 'descartes', see: '炉火边的桌上只有一张纸，上面写满又划掉。', seed: '有没有一件事，是我怎么怀疑都怀疑不掉的？', quest: 'q4' },
    { id: 'hume', name: '休谟的台球桌', hall: 'hume', see: '一颗球撞上另一颗，另一颗就动了。每次都是这样。', seed: '我看到了"撞"和"动"，我看到"因为"了吗？', quest: 'q3' },
    { id: 'kant', name: '康德的散步小径', hall: 'kant', see: '一个人每天同一时刻出门，邻居拿他对表。', seed: '如果人人都照我这样做，可以吗？', quest: 'q6' },
    { id: 'hegel', name: '黑格尔馆与综合之桥', hall: 'hegel', see: '桥的两头，两群人各说各的，都很有道理。', seed: '两个相反的说法，能不能各对一部分？', quest: 'q5' },
    { id: 'sartre', name: '海德格尔与萨特的馆', hall: 'heidegger_sartre', see: '咖啡馆的黑板上写着：今天没有菜单，你自己决定。', seed: '没有人替我选的时候，我还能把责任推给谁？', quest: 'q6' },
    { id: 'cone', name: '时光岛的光锥', hall: null, at: [471.5, 70], see: '三百万年的事一圈圈卷向一个点。', seed: '事情是一点点变的，还是到了某一刻突然变的？', quest: 'q5' },
    { id: 'council', name: '广场旁的圆桌议事台', hall: null, at: [206.5, 223], see: '一张围着石凳的大圆桌，桌上摊着一份争执不下的图书馆提案。', seed: '几个好理由互相冲突时，怎么做出经得起检验的决定？', quest: 'q7' }
  ];

  var CARDS = [   /* the five cards as they are in tools/toolkit — named here only to be opened, never redefined */
    { id: 'compass', zh: '思想罗盘', en: 'Thought Compass', does: '给一个想法定位：它属于哪个领域、可以从哪些角度去想' },
    { id: 'framework', zh: '知识框架', en: 'Framework', does: '用模板把它组织成有结构的大纲' },
    { id: 'models', zh: '思维模型', en: 'Thinking Models', does: '按步骤分析它' },
    { id: 'lab', zh: '思维实验室', en: 'Thinking Lab', does: '亲身走一遍思想实验' },
    { id: 'graph', zh: '知识图谱', en: 'Knowledge Graph', does: '看见并连接概念之间的关系' }
  ];
  function tool(id) { return TOOLS.filter(function (t) { return t.id === id; })[0] || null; }
  return { TOOLS: TOOLS, QUESTS: QUESTS, LEVEL1: LEVEL1, TRANSFER: TRANSFER, CHALLENGES: CHALLENGES, SPOTS: SPOTS, CARDS: CARDS, tool: tool };
});
