// A clean demo account for the App Store pictures: three boards a student would really keep, in Chinese or English.
// Loaded into localStorage (focusboard_boards_v7_2) before the page starts, so the app seeds itself from it.
const T = (zh, en) => ({ zh, en });
const LABELS = [
  ['l-bio', '#34c759', T('生物', 'Biology')], ['l-his', '#ff9f0a', T('历史', 'History')],
  ['l-eng', '#0a84ff', T('英语', 'English')], ['l-math', '#bf5af2', T('数学', 'Math')], ['l-life', '#ff6482', T('生活', 'Life')]
];
const card = (id, title, labels, extra = {}) => ({ id, title, labels, complete: false, ...extra });
const chk = (id, items) => items.map((t, i) => ({ id: id + '-' + i, text: t[0], done: !!t[1] }));

function boards(lang) {
  const L = o => o[lang];
  const labelDefinitions = LABELS.map(([id, color, name]) => ({ id, color, name: L(name), pattern: 'solid' }));
  const c = (id, zh, en, labels, extra) => card(id, lang === 'zh' ? zh : en, labels, extra);
  const list = (id, zh, en, color, cards) => ({ id, title: lang === 'zh' ? zh : en, color, showCardCount: true, cards });
  return [
    { id: 'board-demo-finals', title: L(T('期末冲刺', 'Finals Sprint')), deadline: '2027-01-15 23:59:59', background: '#e8eef6', showLabelNames: true, labelDefinitions, archivedCards: [], columns: [
      list('col-today', '今天', 'Today', '#0a84ff', [
        c('d-cell', '细胞呼吸：三个阶段', 'Cellular respiration: 3 stages', ['l-bio'], { cover: { type: 'color', value: '#34c759' }, checklistItems: chk('d-cell', lang === 'zh' ? [['糖酵解', 1], ['柠檬酸循环', 1], ['电子传递链']] : [['Glycolysis', 1], ['Krebs cycle', 1], ['Electron transport']]) }),
        c('d-essay', '英语作文初稿 600 字', 'English essay draft, 600 words', ['l-eng']),
        c('d-quad', '二次函数错题 12 道', '12 quadratic practice problems', ['l-math'], { checklistItems: chk('d-quad', [['1–4', 1], ['5–8'], ['9–12']]) })
      ]),
      list('col-week', '这周', 'This week', '#ff9f0a', [
        c('d-ww1', '一战起因时间线', 'WWI causes timeline', ['l-his'], { cover: { type: 'color', value: '#ff9f0a' } }),
        c('d-vocab', '单词卡 Unit 7–9', 'Vocab cards, units 7–9', ['l-eng']),
        c('d-lab', '实验报告：酶活性', 'Lab report: enzyme activity', ['l-bio']),
        c('d-mock', '数学模拟卷 B', 'Math mock exam B', ['l-math'])
      ]),
      list('col-review', '复习', 'Review', '#bf5af2', [
        c('d-mitosis', '有丝分裂 vs 减数分裂', 'Mitosis vs meiosis', ['l-bio']),
        c('d-cold', '冷战关键事件', 'Cold War key events', ['l-his']),
        c('d-trig', '三角恒等式', 'Trig identities', ['l-math'])
      ]),
      list('col-done', '完成', 'Done', '#34c759', [
        c('d-photo', '光合作用笔记', 'Photosynthesis notes', ['l-bio'], { complete: true }),
        c('d-read', '读完《动物农场》', 'Finished Animal Farm', ['l-eng'], { complete: true })
      ])
    ] },
    { id: 'board-demo-japanese', title: L(T('日语 N3', 'Spanish A2')), deadline: '2027-03-01 23:59:59', background: '#f3ece4', showLabelNames: false, labelDefinitions, archivedCards: [], columns: [
      list('col-words', '单词', 'Words', '#ff6482', (lang === 'zh' ? ['約束 やくそく', '経験 けいけん', '準備 じゅんび', '比べる くらべる'] : ['la cita · appointment', 'el viaje · trip', 'aprender · to learn', 'todavía · still'])
        .map((t, i) => c('d-w' + i, t, t, ['l-eng']))),
      list('col-grammar', '语法', 'Grammar', '#0a84ff', (lang === 'zh' ? ['〜ようにする', '〜ばかり', '〜ところだ'] : ['ser vs estar', 'Preterite vs imperfect', 'Por vs para'])
        .map((t, i) => c('d-g' + i, t, t, ['l-eng'])))
    ] },
    { id: 'board-demo-life', title: L(T('生活', 'Life')), deadline: '', background: '#eaf3ea', showLabelNames: false, labelDefinitions, archivedCards: [], columns: [
      list('col-habits', '习惯', 'Habits', '#34c759', [
        c('d-run', '晨跑 3 公里', 'Morning run, 3 km', ['l-life']), c('d-sleep', '11 点前睡觉', 'Lights out by 11', ['l-life']), c('d-book', '每天读 20 页', 'Read 20 pages a day', ['l-life'])
      ]),
      list('col-plans', '计划', 'Plans', '#ff9f0a', [
        c('d-trip', '寒假去青岛', 'Winter break trip', ['l-life']), c('d-gift', '妈妈的生日礼物', 'Birthday gift for Mom', ['l-life'])
      ])
    ] }
  ];
}

// the demo boards, each also an island on My World's sky (scenes.mjs registers them)
export const DEMO_BOARDS = ['board-demo-finals', 'board-demo-japanese', 'board-demo-life'];

export function demoStorage(lang) {
  return {
    focusboard_boards_v7_2: JSON.stringify(boards(lang)),
    focusboard_active_id_v7_2: 'board-demo-finals',
    // the board view with its labels and checklist progress (Pure, the default, hides them)
    'minest.kanban.view.v1': 'original',
    // My World's sky with every island, the demo boards too ("Show all islands"; by default only the built-in ones)
    'minest.bi.all': '1'
  };
}
