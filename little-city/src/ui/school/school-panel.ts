// The School City's skills panel (minest; not upstream Little City). A button at the top centre opens a sheet
// that lists the twelve schools; a school shows how to build it in the town and its three skills, and a skill
// shows its lesson and two questions with right or wrong feedback. Answers are kept in localStorage
// (./progress.ts). Nothing here touches a town. Mounted by one line in src/app/main.ts.
//
// The words follow the player's language: Chinese (src/school/schools.ts), or English for any other
// (src/school/schools.en.ts over it). The 中文 / EN button beside the schools button switches between the two.

import { currentLang, type Lang } from '@/i18n';
import { schoolsIn, type School, type Skill } from '@/school/schools.en';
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
  right: { zh: '答对了！', en: 'Right!' },
  wrong: { zh: '不对，再想想。', en: 'Not quite. Try again.' },
  learned: { zh: '已学会', en: 'Learned' },
  skills: { zh: '个技能', en: 'skills' },
  basedOn: { zh: '改编自 Little City（Derek Yao 与贡献者），非官方版', en: 'Adapted from Little City by Derek Yao and contributors; not an official version' },
  licence: { zh: 'MIT 许可声明', en: 'MIT licence' },
} as const;
type Label = keyof typeof LABELS;
const zh = (): boolean => currentLang() === 'zh';
const label = (k: Label): string => LABELS[k][zh() ? 'zh' : 'en'];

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

export interface SchoolPanelOptions {
  store?: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** Opens the page again in this language; without it there is no 中文 / EN button. */
  chooseLanguage?: (lang: Lang) => void;
}

/** Makes the buttons and the sheet and puts both in `parent`. */
export function mountSchoolPanel(parent: HTMLElement, { store = storage(), chooseLanguage }: SchoolPanelOptions = {}): SchoolPanel {
  const SCHOOLS = schoolsIn(currentLang());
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
    body.replaceChildren(
      el('div', { class: 'lc-school-grid' }, SCHOOLS.map((s) => {
        const p = schoolProgress(answers, s);
        return el('button', {
          class: 'lc-school-card',
          attrs: { type: 'button', 'data-school': s.id, style: `--school-color:${s.color}` },
          on: { click: () => showSchool(s) },
        }, [
          el('span', { class: 'lc-school-icon', text: s.icon }),
          el('span', { class: 'lc-school-name', text: s.name }),
          zh() ? el('span', { class: 'lc-school-sub', text: s.en }) : null,
          el('span', { class: 'lc-school-sub', text: `${p.done}/${p.total} ${label('skills')}` }),
          bar(p.done, p.total),
        ]);
      })),
      el('p', { class: 'lc-school-licence' }, [
        el('a', { text: label('basedOn'), attrs: { href: 'https://littlecity.io', target: '_blank', rel: 'noopener' } }),
        ' · ',
        el('a', { text: label('licence'), attrs: { href: './LICENSE.txt', target: '_blank', rel: 'license noopener' } }),
      ]),
    );
  }

  function showSchool(s: School): void {
    heading.textContent = `${s.icon} ${s.name}`;
    sub.textContent = zh() ? `${s.en} · ${s.motto}` : s.motto;
    upBtn.removeAttribute('hidden');
    body.replaceChildren(
      el('p', { class: 'lc-school-build', text: `${label('build')}${zh() ? '：' : ': '}${s.build}` }),
      ...s.skills.map((k) => skillCard(s, k)),
    );
    body.scrollTop = 0;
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
  // Named in the language it leads to, so it can be read by someone who cannot read this page.
  const langBtn = chooseLanguage
    ? el('button', {
        class: 'lc-btn lc-school-btn lc-school-lang',
        title: zh() ? 'Switch to English' : '切换到中文',
        text: zh() ? 'EN' : '中文',
        attrs: { type: 'button', 'aria-label': zh() ? 'Switch to English' : '切换到中文', lang: zh() ? 'en' : 'zh-Hans', 'data-ui': 'school-lang' },
        on: { click: () => chooseLanguage(zh() ? 'en' : 'zh') },
      })
    : null;
  const pill = el('div', { class: 'lc-card lc-school-pill', attrs: { 'data-ui': 'school-card' } }, [button, langBtn]);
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
