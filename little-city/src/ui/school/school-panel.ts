// The School City's skills panel (minest; not upstream Little City). A button at the top centre opens a sheet
// that lists the schools in four groups (universities, high schools, primary schools, others; the list scrolls); a school
// shows how to build it in the town and its skills, and a skill shows its lesson and an activity (an animation
// the player works with the pointer, ./activities) that starts on a button and is torn down when the page or the
// panel is left. What is learned is kept in localStorage (./progress.ts). Nothing here touches a town.
// Mounted by one line in src/app/main.ts.
//
// The skills are written in Chinese (src/school/skills); the labels here follow the player's language: Chinese,
// or English for any other, and so do the skill names, the lessons and the activities (src/school/i18n-en.ts).

import { currentLang, type Lang } from '@/i18n';
import { tr } from '@/school/i18n-en';
import { centerOf, slotOf } from '@/school/school-town';
import { SCHOOLS, type School, type Skill } from '@/school/schools';
import { el } from '../dom';
import { getKind } from './activities';
import type { Mounted } from './activities/types';
import { RARITY_INFO, SLOT_INFO, STAT_NAMES } from '@/school/gear';
import { learned, learnOutcome, markDone, gearForSkill, readProgress, recordMiss, schoolMastery, schoolProgress, totalProgress, writeProgress, type LearnOutcome, type Progress } from './progress';
import { say, word } from './hero/labels';
import { readJourney, writeJourney, record, conceptLevels, type Journey } from '@/school/journey';
import { openSkillScreen, pips, type SkillScreen } from './journey/skill-screen';
import { growthView } from './journey/growth';
import { compassView } from './journey/skill-compass';
import { starsAll, starsOf } from '@/school/skill-system';
import { frameworkOf } from '@/school/framework';
import { artElement, play as playArt, stillAt } from './cards/art';
import { colorOf } from './cards/skill-card';
import './school-panel.css';

const LABELS = {
  open: { zh: '学校', en: 'Schools' },
  title: { zh: '学校之城', en: 'School City' },
  hint: { zh: '点一所学校，学它的技能，完成小互动就学会了。', en: 'Pick a school, learn its skills, finish the little activity to learn one.' },
  close: { zh: '关闭', en: 'Close' },
  back: { zh: '返回学校', en: 'All schools' },
  build: { zh: '怎么搭', en: 'How to build it' },
  where: { zh: '小城里的位置', en: 'In the town at' },
  locate: { zh: '定位', en: 'Show on map' },
  right: { zh: '做到了！', en: 'Done!' },
  start: { zh: '开始', en: 'Start' },
  replay: { zh: '再玩一次', en: 'Replay' },
  unknown: { zh: '这个互动暂时打不开：', en: 'This activity cannot open: ' },
  none: { zh: '这所学校的技能还在准备中。', en: 'The skills of this school are on their way.' },
  learned: { zh: '已学会', en: 'Learned' },
  skills: { zh: '个技能', en: 'skills' },
  gUni: { zh: '大学', en: 'Universities' },
  gHigh: { zh: '中学', en: 'High schools' },
  gPrimary: { zh: '小学', en: 'Primary schools' },
  gOther: { zh: '其他', en: 'Others' },
  basedOn: { zh: '改编自 Little City（Derek Yao 与贡献者），非官方版', en: 'Adapted from Little City by Derek Yao and contributors; not an official version' },
  licence: { zh: 'MIT 许可声明', en: 'MIT licence' },
  growth: { zh: '成长', en: 'Growth' },
  compass: { zh: '罗盘', en: 'Compass' },
  enter: { zh: '走进学校', en: 'Go inside' },
} as const;
type Label = keyof typeof LABELS;
const panelLang = (): 'zh' | 'en' => (currentLang() === 'zh' ? 'zh' : 'en');
/** The school's name in the player's language (English: the English name, which every school has). */
const schoolName = (s: School): string => (panelLang() === 'zh' ? s.name : s.en);
const label = (k: Label): string => LABELS[k][panelLang()];

/** The groups of the list, in order. */
const GROUPS: readonly { label: Label; has: (s: School) => boolean }[] = [
  { label: 'gUni', has: (s) => s.kind === 'university' },
  { label: 'gHigh', has: (s) => s.kind === 'high-school' },
  { label: 'gPrimary', has: (s) => s.kind === 'primary-school' },
  { label: 'gOther', has: (s) => s.kind !== 'university' && s.kind !== 'high-school' && s.kind !== 'primary-school' },
];

/** What the learner character does for the panel (src/ui/school/hero): plays the unlock sequence, walks to a school. */
export interface SchoolHooks {
  /** A skill was won. `from` is the middle of its card on screen; `onEnd` must be called when the sequence is over. */
  learned(outcome: LearnOutcome, from: { x: number; y: number } | null, onEnd: () => void): void;
  goToSchool(s: School): boolean;
  /** minest: the school can be walked into (src/school/interiors.ts); its sheet's header then has 🚪 Go inside. */
  canEnter?(s: School): boolean;
  /** minest: walks into the school (the sheet is closed first). */
  enterInterior?(s: School): void;
  /** XP from outside the skills (the Places found), so a level-up is worked out with it. */
  bonusXp?(): number;
}

export interface SchoolPanel {
  readonly el: HTMLElement;
  /** What the player has learned so far (live: changes as skills are won). */
  progress(): Progress;
  readonly button: HTMLButtonElement;
  readonly isOpen: boolean;
  open(schoolId?: string): void;
  close(): void;
  /** Places of the town were found (ids): logged in the journey. */
  found(places: readonly string[]): void;
  /** Opens a skill's game screen straight away (the story's ❓). */
  play(school: School, skill: Skill): void;
  /** Opens the Growth view. */
  showGrowth(): void;
  /** The journey log (shared with the story), and writing it. */
  journey(): Journey;
  saveJourney(): void;
  /** The story: more for a skill's result screen, told when a skill is won, and where the town's compass points. */
  story: { extra?(k: Skill): HTMLElement | null; changed?(): void; navigate?(s: School, k: Skill): void; card?(k: Skill): void };
  /** Opens the skill compass. */
  showCompass(focus?: string): void;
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
  store: Pick<Storage, 'getItem' | 'setItem'> | null = storage(),
  /** Moves the camera to a point of the town (map columns and level). Without it the panel shows coordinates only. */
  locateOn?: (x: number, y: number, z: number) => void,
  /** The learner character. Without it the panel only records what is learned. */
  hooks?: SchoolHooks,
  /** minest: opens the page again in this language; without it there is no 中文 / EN button. */
  chooseLanguage?: (lang: Lang) => void,
): SchoolPanel {
  const answers: Progress = readProgress(store);
  /** The activities on screen now; all are destroyed when the page or the panel is left. */
  const active = new Set<Mounted>();
  const stopAll = (): void => {
    showEnter(null);
    for (const m of active) m.destroy();
    active.clear();
    closeScreen();
    stopGrowth?.();
    stopGrowth = null;
  };
  /** 求学之旅: the log of learning events (src/school/journey.ts); its own key, beside the answers. */
  const journeyStore = storage();
  const journey: Journey = readJourney(journeyStore);
  const saveJourney = (): void => writeJourney(journeyStore, journey);
  let screen: SkillScreen | null = null;
  let stopGrowth: (() => void) | null = null;
  const body = el('div', { class: 'lc-school-body', attrs: { 'data-ui': 'school-body' } });
  const heading = el('h2');
  const sub = el('small');
  const enterBtn = el('button', {
    class: 'lc-btn lc-school-up lc-school-enter',
    attrs: { type: 'button', 'data-school': 'enter', hidden: '' },
    on: { click: () => {
      const s = enterBtn.dataset.for ? SCHOOLS.find((x) => x.id === enterBtn.dataset.for) : undefined;
      if (!s || !hooks?.enterInterior) return;
      api.close();
      hooks.enterInterior(s);
    } },
  });
  /** minest: 🚪 Go inside in the header, only on the page of a school that can be walked into. */
  const showEnter = (s: School | null): void => {
    if (s && hooks?.enterInterior && hooks.canEnter?.(s)) {
      enterBtn.dataset.for = s.id;
      enterBtn.textContent = `🚪 ${label('enter')}`;
      enterBtn.title = `${label('enter')} · ${schoolName(s)}`;
      enterBtn.removeAttribute('hidden');
    } else {
      delete enterBtn.dataset.for;
      enterBtn.setAttribute('hidden', '');
    }
  };
  const upBtn = el('button', { class: 'lc-btn lc-school-up', attrs: { type: 'button', 'data-school': 'up', hidden: '' }, on: { click: () => showList() } });
  const closeBtn = el('button', { class: 'lc-btn lc-school-x', attrs: { type: 'button', 'data-school': 'close' }, on: { click: () => api.close() } });
  const panel = el('div', { class: 'lc-pop lc-school', attrs: { role: 'dialog', 'aria-modal': 'true' } }, [
    el('div', { class: 'lc-school-head' }, [el('div', { attrs: { style: 'flex:1' } }, [heading, sub]), enterBtn, upBtn, closeBtn]),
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

  const save = (): void => writeProgress(store, answers);
  const bar = (done: number, total: number): HTMLElement => el('div', { class: 'lc-school-bar' }, [el('i', { attrs: { style: `width:${total ? (done / total) * 100 : 0}%` } })]);

  function showList(): void {
    stopAll();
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
      // minest: Little City's MIT licence asks for its notice; school-city/LICENSE.txt is written by the build.
      el('p', { class: 'lc-school-licence' }, [
        el('a', { text: label('basedOn'), attrs: { href: 'https://littlecity.io', target: '_blank', rel: 'noopener' } }),
        ' · ',
        el('a', { text: label('licence'), attrs: { href: './LICENSE.txt', target: '_blank', rel: 'license noopener' } }),
      ]),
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
      el('span', { class: 'lc-school-name', text: schoolName(s) }),
      ...(panelLang() === 'zh' ? [el('span', { class: 'lc-school-sub', text: s.en })] : []),
      el('span', { class: 'lc-school-sub', text: `${p.done}/${p.total} ${label('skills')}` }),
      bar(p.done, p.total),
      el('div', { class: 'lc-school-mastery', attrs: { 'data-mastery': String(schoolMastery(answers, s)), title: `${word('total')} ${schoolMastery(answers, s)}` } }, [el('i', { attrs: { style: `width:${schoolMastery(answers, s)}%` } })]),
    ]);
  }

  /** The school as a path of levels: a node per skill (its icon, whether it is learned, how far its concept got, the
   * gear it gives). A node opens the skill's game screen; the words (how to build it) wait behind a fold. */
  function showSchool(s: School): void {
    stopAll();
    heading.textContent = `${s.icon} ${schoolName(s)}`;
    sub.textContent = panelLang() === 'zh' ? `${s.en} · ${s.motto}` : tr(s.motto, 'en');
    upBtn.removeAttribute('hidden');
    showEnter(s);
    const concepts = conceptLevels(journey);
    const starMap = starsAll(journey);
    const nextUp = s.skills.find((k) => !learned(answers, k));
    const path = el('ol', { class: 'lc-sk-path', attrs: { 'data-school-path': s.id, style: `--school-color:${s.color}` } }, s.skills.map((k, i) => {
      const got = learned(answers, k);
      const gear = gearForSkill(k);
      const lv = concepts.get(k.id) ?? 0;
      return el('li', { class: 'lc-sk-stop', attrs: { style: `--i:${i}` } }, [
        el('button', {
          class: 'lc-sk-node',
          attrs: {
            type: 'button',
            'data-skill': k.id,
            'data-learned': got ? '1' : '0',
            'data-next': k === nextUp ? '1' : '0',
            'aria-label': `${i + 1}. ${tr(k.name, panelLang())}${got ? ' ✓' : ''}`,
            title: tr(k.name, panelLang()),
          },
          on: {
            click: () => openSkill(s, k),
            // the thumbnail is the skill card's art: it plays while pointed at
            pointerenter: (e) => playArt((e.currentTarget as HTMLElement).querySelector('.lc-sk-node-art') as HTMLElement),
            pointerleave: (e) => stillAt((e.currentTarget as HTMLElement).querySelector('.lc-sk-node-art') as HTMLElement),
          },
        }, [
          el('span', { class: 'lc-sk-node-num', text: String(i + 1) }),
          artElement(k, colorOf(frameworkOf(k.id)), panelLang(), 'lc-sk-node-art'),
          el('span', { class: 'lc-sk-node-gear', attrs: { 'data-got': got ? '1' : '0', style: `--rarity:${RARITY_INFO[gear.rarity].color}`, title: `${say(gear.name)} · ${say(RARITY_INFO[gear.rarity])} · +${gear.power} ${say(STAT_NAMES[gear.stat])}` }, text: gear.icon }),
          ...(got ? [el('span', { class: 'lc-sk-node-check', text: '✓', attrs: { 'aria-hidden': 'true' } })] : []),
        ]),
        el('span', { class: 'lc-sk-node-name', text: tr(k.name, panelLang()) }),
        el('span', { class: 'lc-sk-node-stars', attrs: { 'data-stars': String(starsOf(starMap, k.id, got)), 'aria-label': `${starsOf(starMap, k.id, got)}/3 ★` }, text: '★'.repeat(starsOf(starMap, k.id, got)) + '☆'.repeat(3 - starsOf(starMap, k.id, got)) }),
        pips(lv),
      ]);
    }));
    body.replaceChildren(
      ...whereRow(s),
      ...(s.skills.length ? [path] : [el('p', { class: 'lc-school-say', text: label('none') })]),
      el('details', { class: 'lc-school-build' }, [
        el('summary', { text: `🏗 ${label('build')}` }),
        el('p', { text: panelLang() === 'zh' ? s.build : tr(s.build, 'en') }),
      ]),
    );
    body.scrollTop = 0;
  }

  /** Which building of the town is this school: icon buttons that fly the camera there, or walk the figure there. */
  function whereRow(s: School): HTMLElement[] {
    const slot = slotOf(s);
    if (!slot) return [];
    const c = centerOf(slot);
    const row = el('div', { class: 'lc-school-where', attrs: { 'data-school-where': s.id } }, [
      el('span', { class: 'lc-school-coords', text: `📍 (${slot.x}, ${slot.z})`, attrs: { title: label('where') } }),
    ]);
    if (locateOn) {
      row.append(el('button', {
        class: 'lc-btn lc-school-locate',
        text: `🗺 ${label('locate')}`,
        attrs: { type: 'button', 'data-school': 'locate' },
        on: { click: () => (api.close(), locateOn(c.x, c.y, c.z)) },
      }));
    }
    if (hooks) {
      row.append(el('button', {
        class: 'lc-btn lc-school-locate lc-school-go',
        text: `🧒 ${word('goSchool')}`,
        attrs: { type: 'button', 'data-school': 'go' },
        on: { click: () => (api.close(), hooks.goToSchool(s)) },
      }));
    }
    return [row];
  }

  /** The sheet steps aside (the town shows through) while the character plays the unlock sequence, then comes back. */
  let peeking = false;
  function playUnlock(outcome: LearnOutcome, from: HTMLElement, onEnd: () => void): void {
    const r = from.getBoundingClientRect();
    const at = { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 120) };
    let ended = false;
    const end = (): void => {
      if (ended) return;
      ended = true;
      peeking = false;
      back.classList.remove('lc-school-peek');
      syncOpen();
      onEnd();
    };
    peeking = true;
    back.classList.add('lc-school-peek');
    syncOpen();
    // The sequence ends by itself; if it somehow does not, the sheet is back after a while.
    const guard = setTimeout(end, 12000);
    hooks?.learned(outcome, at, () => {
      clearTimeout(guard);
      end();
    });
  }

  /** A skill's full-screen game (./journey/skill-screen.ts). */
  function openSkill(s: School, k: Skill): void {
    closeScreen();
    screen = openSkillScreen(back, s, k, {
      lang: panelLang,
      journey,
      save: saveJourney,
      isLearned: (x) => learned(answers, x),
      onMiss: (x) => {
        recordMiss(answers, x);
        save();
      },
      onWin: (x, from, ready) => {
        const outcome = learnOutcome(answers, x, hooks?.bonusXp?.() ?? 0);
        markDone(answers, x);
        save();
        api.story.changed?.();
        if (outcome.fresh && hooks) playUnlock(outcome, from, ready);
        else ready();
      },
      open: (x) => openSkill(s, x),
      extra: (x) => api.story.extra?.(x) ?? null,
      openAny: (school, skill) => openSkill(school, skill),
      compass: (x) => {
        closeScreen();
        showCompass(x.id);
      },
      seeCard: (x) => api.story.card?.(x),
      exit: () => {
        closeScreen();
        showSchool(s);
        (body.querySelector(`[data-skill="${k.id}"]`) as HTMLElement | null)?.focus({ preventScroll: false });
      },
    });
    back.setAttribute('data-screen', 'skill');
  }
  function closeScreen(): void {
    screen?.destroy();
    screen = null;
    back.removeAttribute('data-screen');
  }

  function showCompass(focus?: string): void {
    stopAll();
    const c = compassView({
      lang: panelLang(),
      journey,
      learned: (id) => answers[id]?.done === true,
      play: (school, skill) => openSkill(school, skill),
      navigate: (school, skill) => {
        api.close();
        api.story.navigate?.(school, skill);
      },
      focus,
    });
    heading.textContent = c.title;
    sub.textContent = c.sub;
    upBtn.removeAttribute('hidden');
    body.replaceChildren(...c.nodes);
    body.scrollTop = 0;
  }

  function showGrowth(): void {
    stopAll();
    const g = growthView(journey, panelLang());
    stopGrowth = g.stop;
    heading.textContent = g.title;
    sub.textContent = g.sub;
    upBtn.removeAttribute('hidden');
    body.replaceChildren(...g.nodes);
    body.scrollTop = 0;
  }

  const button = el('button', {
    class: 'lc-btn lc-school-btn',
    title: label('title'),
    attrs: { type: 'button', 'aria-label': label('title'), 'data-ui': 'school-open' },
    on: { click: () => api.open() },
  }, [el('span', { text: '🏫' }), el('span', { class: 'lc-school-btn-label', text: label('open') })]);
  // minest: named in the language it leads to, so it can be read by someone who cannot read this page.
  const zh = panelLang() === 'zh';
  const langBtn = chooseLanguage
    ? el('button', {
        class: 'lc-btn lc-school-btn lc-school-lang',
        title: zh ? 'Switch to English' : '切换到中文',
        text: zh ? 'EN' : '中文',
        attrs: { type: 'button', 'aria-label': zh ? 'Switch to English' : '切换到中文', lang: zh ? 'en' : 'zh-Hans', 'data-ui': 'school-lang' },
        on: { click: () => chooseLanguage(zh ? 'en' : 'zh') },
      })
    : null;
  const growthBtn = el('button', {
    class: 'lc-btn lc-school-btn lc-school-growth',
    title: label('growth'),
    attrs: { type: 'button', 'aria-label': label('growth'), 'data-ui': 'school-growth' },
    on: { click: () => (showGrowth(), back.removeAttribute('hidden'), syncOpen()) },
  }, [el('span', { text: '🌱' }), el('span', { class: 'lc-school-btn-label', text: label('growth') })]);
  const compassBtn = el('button', {
    class: 'lc-btn lc-school-btn lc-school-compass',
    title: label('compass'),
    attrs: { type: 'button', 'aria-label': label('compass'), 'data-ui': 'school-compass' },
    on: { click: () => (showCompass(), back.removeAttribute('hidden'), syncOpen()) },
  }, [el('span', { text: '🧭' }), el('span', { class: 'lc-school-btn-label', text: label('compass') })]);
  const pill = el('div', { class: 'lc-card lc-school-pill', attrs: { 'data-ui': 'school-card' } }, [button, compassBtn, growthBtn, langBtn]);
  /** While the sheet is up (not stepping aside), the figure's name tag (a layer above it) is hidden: see hero.css. */
  const syncOpen = (): void => {
    parent.classList.toggle('lc-school-open', !back.hasAttribute('hidden') && !peeking);
  };
  closeBtn.textContent = label('close');
  upBtn.textContent = label('back');

  const api: SchoolPanel = {
    el: pill,
    progress: () => answers,
    button,
    get isOpen() {
      return !back.hasAttribute('hidden');
    },
    open(schoolId) {
      const s = schoolId ? SCHOOLS.find((x) => x.id === schoolId) : undefined;
      if (s) showSchool(s);
      else showList();
      back.removeAttribute('hidden');
      syncOpen();
    },
    play(s, k) {
      stopAll();
      showSchool(s);
      back.removeAttribute('hidden');
      syncOpen();
      openSkill(s, k);
    },
    showGrowth() {
      showGrowth();
      back.removeAttribute('hidden');
      syncOpen();
    },
    showCompass(focus) {
      showCompass(focus);
      back.removeAttribute('hidden');
      syncOpen();
    },
    journey: () => journey,
    saveJourney: () => saveJourney(),
    story: {},
    found(places) {
      for (const p of places) record(journey, 'place.find', { data: { place: p } });
      if (places.length) saveJourney();
    },
    close() {
      stopAll();
      api.story.changed?.();
      peeking = false;
      back.classList.remove('lc-school-peek');
      back.setAttribute('hidden', '');
      syncOpen();
    },
  };
  parent.append(pill, back);
  return api;
}
