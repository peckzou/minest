// The School City's skills panel (minest; not upstream Little City). A button at the top centre opens a sheet
// that lists the schools in four groups (universities, high schools, primary schools, others; the list scrolls); a school
// shows how to build it in the town and its skills, and a skill
// shows its lesson and two questions with right or wrong feedback. Answers are kept in localStorage
// (./progress.ts). Nothing here touches a town. Mounted by one line in src/app/main.ts.
//
// The lessons are Chinese (src/school/schools.ts); the labels here follow the player's language: Chinese,
// or English for any other.

import { currentLang } from '@/i18n';
import { centerOf, slotOf } from '@/school/school-town';
import { SCHOOLS, type School, type Skill } from '@/school/schools';
import { el } from '../dom';
import { answer, isRight, learned, readAnswers, schoolProgress, totalProgress, writeAnswers, type Answers } from './progress';
import './school-panel.css';

const LABELS = {
  open: { zh: '学校', en: 'Schools' },
  title: { zh: '学校之城', en: 'School City' },
  hint: { zh: '点一所学校，学它的技能，答对两道题就学会了。', en: 'Pick a school, learn its skills, answer both questions to learn one.' },
  close: { zh: '关闭', en: 'Close' },
  back: { zh: '返回学校', en: 'All schools' },
  build: { zh: '怎么搭', en: 'How to build it' },
  where: { zh: '小城里的位置', en: 'In the town at' },
  locate: { zh: '定位', en: 'Show on map' },
  right: { zh: '答对了！', en: 'Right!' },
  wrong: { zh: '不对，再想想。', en: 'Not quite. Try again.' },
  learned: { zh: '已学会', en: 'Learned' },
  skills: { zh: '个技能', en: 'skills' },
  gUni: { zh: '大学', en: 'Universities' },
  gHigh: { zh: '中学', en: 'High schools' },
  gPrimary: { zh: '小学', en: 'Primary schools' },
  gOther: { zh: '其他', en: 'Others' },
} as const;
type Label = keyof typeof LABELS;
const label = (k: Label): string => LABELS[k][currentLang() === 'zh' ? 'zh' : 'en'];

/** The groups of the list, in order. */
const GROUPS: readonly { label: Label; has: (s: School) => boolean }[] = [
  { label: 'gUni', has: (s) => s.kind === 'university' },
  { label: 'gHigh', has: (s) => s.kind === 'high-school' },
  { label: 'gPrimary', has: (s) => s.kind === 'primary-school' },
  { label: 'gOther', has: (s) => s.kind !== 'university' && s.kind !== 'high-school' && s.kind !== 'primary-school' },
];

export interface SchoolPanel {
  readonly el: HTMLElement;
  readonly button: HTMLButtonElement;
  readonly isOpen: boolean;
  open(schoolId?: string): void;
  close(): void;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Makes the button and the sheet and puts both in `parent`. */
export function mountSchoolPanel(
  parent: HTMLElement,
  store: Storage | null = storage(),
  /** Moves the camera to a point of the town (map columns and level). Without it the panel shows coordinates only. */
  locateOn?: (x: number, y: number, z: number) => void,
): SchoolPanel {
  const answers: Answers = readAnswers(store);
  const body = el('div', { class: 'lc-school-body', attrs: { 'data-ui': 'school-body' } });
  const heading = el('h2');
  const sub = el('small');
  const upBtn = el('button', { class: 'lc-btn lc-school-up', attrs: { type: 'button', 'data-school': 'up', hidden: '' }, on: { click: () => showList() } });
  const closeBtn = el('button', { class: 'lc-btn lc-school-x', attrs: { type: 'button', 'data-school': 'close' }, on: { click: () => api.close() } });
  const panel = el('div', { class: 'lc-pop lc-school', attrs: { role: 'dialog', 'aria-modal': 'true' } }, [
    el('div', { class: 'lc-school-head' }, [el('div', { attrs: { style: 'flex:1' } }, [heading, sub]), upBtn, closeBtn]),
    body,
  ]);
  const back = el('div', { class: 'lc-school-back', attrs: { hidden: '', 'data-ui': 'school' } }, [panel]);
  back.addEventListener('pointerdown', (e) => {
    if (e.target === back) api.close();
  });
  // Keys typed here stay out of the game's shortcuts.
  back.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') api.close();
  });

  const save = (): void => writeAnswers(store, answers);
  const bar = (done: number, total: number): HTMLElement => el('div', { class: 'lc-school-bar' }, [el('i', { attrs: { style: `width:${total ? (done / total) * 100 : 0}%` } })]);

  function showList(): void {
    const all = totalProgress(answers);
    heading.textContent = `${label('title')}  ${all.done}/${all.total}`;
    sub.textContent = label('hint');
    upBtn.setAttribute('hidden', '');
    body.scrollTop = 0;
    body.replaceChildren(
      ...GROUPS.flatMap((g) => {
        const list = SCHOOLS.filter(g.has);
        if (!list.length) return [];
        const done = list.reduce((n, s) => n + schoolProgress(answers, s).done, 0);
        const total = list.reduce((n, s) => n + schoolProgress(answers, s).total, 0);
        return [
          el('h3', { class: 'lc-school-group', attrs: { 'data-group': g.label }, text: `${label(g.label)} · ${list.length}  ${done}/${total}` }),
          el('div', { class: 'lc-school-grid' }, list.map(schoolCard)),
        ];
      }),
    );
  }

  function schoolCard(s: School): HTMLElement {
    const p = schoolProgress(answers, s);
    return el('button', {
      class: 'lc-school-card',
      attrs: { type: 'button', 'data-school': s.id, style: `--school-color:${s.color}` },
      on: { click: () => showSchool(s) },
    }, [
      el('span', { class: 'lc-school-icon', text: s.icon }),
      el('span', { class: 'lc-school-name', text: s.name }),
      el('span', { class: 'lc-school-sub', text: s.en }),
      el('span', { class: 'lc-school-sub', text: `${p.done}/${p.total} ${label('skills')}` }),
      bar(p.done, p.total),
    ]);
  }

  function showSchool(s: School): void {
    heading.textContent = `${s.icon} ${s.name}`;
    sub.textContent = `${s.en} · ${s.motto}`;
    upBtn.removeAttribute('hidden');
    body.replaceChildren(
      ...whereRow(s),
      el('p', { class: 'lc-school-build', text: `${label('build')}：${s.build}` }),
      ...s.skills.map((k) => skillCard(s, k)),
    );
    body.scrollTop = 0;
  }

  /** Which building of the town is this school: its map columns, and a button that flies the camera there. */
  function whereRow(s: School): HTMLElement[] {
    const slot = slotOf(s);
    if (!slot) return [];
    const c = centerOf(slot);
    const row = el('p', { class: 'lc-school-where', attrs: { 'data-school-where': s.id }, text: `${label('where')} (${slot.x}, ${slot.z})` });
    if (locateOn) {
      row.append(
        ' ',
        el('button', {
          class: 'lc-btn lc-school-locate',
          text: label('locate'),
          attrs: { type: 'button', 'data-school': 'locate' },
          on: { click: () => (api.close(), locateOn(c.x, c.y, c.z)) },
        }),
      );
    }
    return [row];
  }

  function skillCard(s: School, k: Skill): HTMLElement {
    const card = el('section', { class: 'lc-school-skill', attrs: { 'data-skill': k.id, 'data-learned': learned(answers, k) ? '1' : '0', style: `--school-color:${s.color}` } }, [
      el('h3', { text: `${k.icon} ${k.name}${learned(answers, k) ? '  ✓ ' + label('learned') : ''}` }),
      el('p', { class: 'lc-school-lesson', text: k.lesson }),
    ]);
    k.quiz.forEach((q, qi) => {
      const say = el('div', { class: 'lc-school-say', attrs: { 'aria-live': 'polite' } });
      const opts = q.options.map((text, oi) =>
        el('button', {
          class: 'lc-school-opt',
          text,
          attrs: { type: 'button', 'data-q': String(qi), 'data-o': String(oi) },
          on: {
            click: (ev) => {
              const ok = answer(answers, k, qi, oi);
              save();
              for (const b of opts) b.removeAttribute('data-state');
              (ev.currentTarget as HTMLElement).setAttribute('data-state', ok ? 'right' : 'wrong');
              say.textContent = ok ? label('right') : label('wrong');
              if (ok && learned(answers, k)) {
                card.setAttribute('data-learned', '1');
                card.querySelector('h3')!.textContent = `${k.icon} ${k.name}  ✓ ${label('learned')}`;
              }
            },
          },
        }),
      );
      // A question already answered right shows it.
      if (isRight(answers, k, qi)) {
        opts[q.a]!.setAttribute('data-state', 'right');
        say.textContent = label('right');
      }
      card.append(el('div', { class: 'lc-school-q' }, [el('p', { text: `${qi + 1}. ${q.q}` }), el('div', { class: 'lc-school-opts' }, opts), say]));
    });
    return card;
  }

  const button = el('button', {
    class: 'lc-btn lc-school-btn',
    title: label('title'),
    attrs: { type: 'button', 'aria-label': label('title'), 'data-ui': 'school-open' },
    on: { click: () => api.open() },
  }, [el('span', { text: '🏫' }), el('span', { class: 'lc-school-btn-label', text: label('open') })]);
  const pill = el('div', { class: 'lc-card lc-school-pill', attrs: { 'data-ui': 'school-card' } }, [button]);
  closeBtn.textContent = label('close');
  upBtn.textContent = label('back');

  const api: SchoolPanel = {
    el: pill,
    button,
    get isOpen() {
      return !back.hasAttribute('hidden');
    },
    open(schoolId) {
      const s = schoolId ? SCHOOLS.find((x) => x.id === schoolId) : undefined;
      if (s) showSchool(s);
      else showList();
      back.removeAttribute('hidden');
    },
    close() {
      back.setAttribute('hidden', '');
    },
  };
  parent.append(pill, back);
  return api;
}
