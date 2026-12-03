// The story in the town (minest; not upstream): a quest card at the top right (the chapter, its question, its three
// steps and a "take me there" key), a glowing ❓ over the chapter's school (walk near and press E, or tap it, to play)
// and the transfer question that ends a chapter. The story itself is src/school/quests.ts; the character card is
// ./character-sheet.ts. Markers follow the camera once a frame (`frame()`, called from src/app/main.ts).

import { CELL_H } from '@/core/grid';
import { readCharacter, writeCharacter, DEFAULT_CHARACTER, type Character } from '@/school/character';
import { record, type Journey } from '@/school/journey';
import { CHAPTERS, questState, type Chapter, type QuestState } from '@/school/quests';
import { centerOf, slotOf } from '@/school/school-town';
import { SCHOOL_BY_ID, SCHOOLS, type School, type Skill } from '@/school/schools';
import { MAX_STARS, starsAll, starsOf, visited } from '@/school/skill-system';
import { tr } from '@/school/i18n-en';
import type { TownView } from '@/render/api';
import { el } from '../../dom';
import type { Hero } from '../hero/hero';
import { openCharacterSheet, portrait } from './character-sheet';
import { createNavCompass } from './nav-compass';
import './journey.css';

const W = {
  journey: { zh: '求学之旅', en: 'Learning journey' },
  start: { zh: '开始求学之旅', en: 'Start the journey' },
  startSub: { zh: '七章故事，从幼儿园走到大学。先设定你的角色。', en: 'Seven chapters, from kindergarten to university. First, make your character.' },
  go: { zh: '走到', en: 'Walk to' },
  win: { zh: '完成', en: 'Win' },
  transfer: { zh: '新情境挑战', en: 'New situation' },
  takeMe: { zh: '带我去', en: 'Take me there' },
  enter: { zh: '进入', en: 'Enter' },
  answer: { zh: '回答', en: 'Answer' },
  walking: { zh: '正在走过去……', en: 'On the way…' },
  noWay: { zh: '走不过去，镜头先带你看看。', en: 'No way there; the camera shows you.' },
  right: { zh: '答对了！', en: 'Right!' },
  wrong: { zh: '再想想刚才在学校里是怎么做到的。', en: 'Think again about how you did it at the school.' },
  chapterDone: { zh: '本章完成', en: 'Chapter complete' },
  nextCh: { zh: '下一章', en: 'Next chapter' },
  allDone: { zh: '求学之旅完成了！', en: 'The journey is complete!' },
  allDoneSub: { zh: '七章都走完了。去「成长」看看你的能力和里程碑。', en: 'All seven chapters done. See your abilities and milestones in Growth.' },
  me: { zh: '我的角色', en: 'My character' },
  fold: { zh: '收起', en: 'Fold' },
  unfold: { zh: '展开任务', en: 'Show the quest' },
  pressE: { zh: 'E 进入', en: 'E to enter' },
  tapEnter: { zh: '点这里进入', en: 'Tap to enter' },
  close: { zh: '关闭', en: 'Close' },
  newPlace: { zh: '在新情境里用一用', en: 'Use it somewhere new' },
  landE: { zh: 'E 降落', en: 'E to land' },
} as const;

/** How close (map columns, from the building's edge) the figure must be to enter a school with E. */
export const NEAR = 3.5;
const UI_KEY = 'lc:school:quest-ui';

export interface QuestDeps {
  host: HTMLElement;
  view: TownView;
  hero: Hero | null;
  lang(): 'zh' | 'en';
  store: Storage | null;
  journey(): Journey;
  saveJourney(): void;
  learned(skillId: string): boolean;
  /** Opens a skill's game screen. */
  play(school: School, skill: Skill): void;
  /** The school sheet (or another sheet) covers the town now. */
  covered(): boolean;
  locateOn?(x: number, y: number, z: number): void;
  fly: { active(): boolean; enter(): boolean; exit(): void; /** Hand fly mode a key handler (it swallows every key while flying). */ key(fn: ((e: KeyboardEvent) => boolean) | null): void };
  /** Opens a school's path of levels. */
  openSchool(s: School): void;
  /** The Growth view. */
  showGrowth(): void;
}

export interface QuestUi {
  frame(): void;
  /** Progress changed (a win, a reset): redraw the card now. */
  refresh(): void;
  /** For the result screen of a skill: the chapter's transfer question, if this skill ends the current chapter. */
  transferFor(skill: Skill): HTMLElement | null;
  /** Points the town compass at a skill's school and walks the figure there (from the skill compass). */
  navigate(school: School, skill: Skill): void;
  dispose(): void;
}

/** Distance from a point to a building's footprint (0 inside). */
function distToSlot(x: number, z: number, s: { x: number; z: number; w: number; d: number }): number {
  const dx = Math.max(s.x - x, 0, x - (s.x + s.w));
  const dz = Math.max(s.z - z, 0, z - (s.z + s.d));
  return Math.hypot(dx, dz);
}

export function mountQuestUi(deps: QuestDeps): QuestUi {
  const L = deps.lang();
  const w = (k: keyof typeof W): string => W[k][L];
  let character: Character | null = readCharacter(deps.store);
  const uiState = ((): { folded: boolean } => {
    // On a phone the card starts folded (a small "📜 2/7" key), until the player says otherwise.
    const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 560px)').matches;
    try {
      const v = JSON.parse(deps.store?.getItem(UI_KEY) ?? '{}') as { folded?: unknown };
      return { folded: typeof v.folded === 'boolean' ? v.folded : phone };
    } catch {
      return { folded: phone };
    }
  })();
  const saveUi = (): void => {
    try {
      deps.store?.setItem(UI_KEY, JSON.stringify(uiState));
    } catch {
      /* per-visit only */
    }
  };

  // ---- the markers over the schools ----
  const layer = el('div', { class: 'lc-q-layer', attrs: { 'data-ui': 'quest-layer' } });
  const markers = new Map<string, { node: HTMLButtonElement; prompt: HTMLButtonElement; ch: Chapter; at: [number, number, number] }>();
  for (const ch of CHAPTERS) {
    const school = SCHOOL_BY_ID.get(ch.school);
    const slot = school ? slotOf(school) : undefined;
    if (!school || !slot) continue;
    const c = centerOf(slot);
    const node = el('button', {
      class: 'lc-q-mark',
      attrs: { type: 'button', hidden: '', 'data-chapter': ch.id, 'aria-label': `${ch.title[L]} · ${L === 'zh' ? school.name : school.en}` },
      on: { click: () => markerTapped(ch) },
    }, [el('span', { class: 'lc-q-mark-icon', text: '❓' })]);
    const prompt = el('button', {
      class: 'lc-q-prompt',
      attrs: { type: 'button', hidden: '', 'data-q': 'enter' },
      text: w('pressE'),
      on: { click: () => enter(ch) },
    });
    layer.append(node, prompt);
    markers.set(ch.id, { node, prompt, ch, at: [c.x, (1 + slot.floors + 1.3) * CELL_H, c.z] });
  }

  // ---- the card ----
  const card = el('section', { class: 'lc-card lc-q-card', attrs: { 'data-ui': 'quest-card', 'aria-live': 'polite' } });
  const said = el('div', { class: 'lc-q-said', attrs: { 'aria-live': 'polite' } });
  deps.host.append(layer, card);

  let state: QuestState = questState(deps.learned, deps.journey());
  let near: Chapter | null = null;
  let modal: HTMLElement | null = null;

  const schoolOf = (ch: Chapter): School => SCHOOL_BY_ID.get(ch.school)!;
  const skillOf = (ch: Chapter): Skill => schoolOf(ch).skills.find((k) => k.id === ch.skill)!;
  const schoolName = (s: School): string => (L === 'zh' ? s.name : s.en);

  function say(text: string): void {
    said.textContent = text;
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => (said.textContent = ''), 3500);
  }
  let sayTimer: ReturnType<typeof setTimeout> | undefined;

  function takeMe(ch: Chapter): void {
    target = null;
    takeMeSchool(schoolOf(ch));
  }
  function takeMeSchool(s: School): void {
    const slot = slotOf(s);
    if (deps.hero?.goToSchool(s)) {
      say(`🧒 ${w('walking')}`);
      return;
    }
    if (slot && deps.locateOn) {
      const c = centerOf(slot);
      deps.locateOn(c.x, c.y, c.z);
    }
    say(w('noWay'));
  }

  function enter(ch: Chapter): void {
    const st = state.steps[CHAPTERS.indexOf(ch)];
    if (st === 'transfer') openTransfer(ch);
    else deps.play(schoolOf(ch), skillOf(ch));
  }

  function markerTapped(ch: Chapter): void {
    if (!deps.hero || near === ch) enter(ch);
    else takeMe(ch);
  }

  /** The first time: the character card, then the first chapter. */
  function begin(): void {
    openCharacterSheet(deps.host, character ?? DEFAULT_CHARACTER, L, (c) => {
      character = c;
      writeCharacter(deps.store, c);
      deps.hero?.setCharacter(c);
    }, () => draw(), character === null);
  }

  function stepRow(icon: string, text: string, status: 'done' | 'now' | 'todo', key: string): HTMLElement {
    return el('li', { class: 'lc-q-step', attrs: { 'data-status': status, 'data-step': key } }, [
      el('span', { class: 'lc-q-step-mark', text: status === 'done' ? '✓' : icon }),
      el('span', { text }),
    ]);
  }

  function draw(): void {
    card.replaceChildren();
    card.toggleAttribute('data-folded', uiState.folded);
    const pipsRow = el('div', { class: 'lc-q-pips', attrs: { 'aria-hidden': 'true' } }, state.steps.map((s, i) =>
      el('i', { attrs: { 'data-status': s === 'done' ? 'done' : i === state.index ? 'now' : 'todo' } })));
    const foldBtn = el('button', {
      class: 'lc-btn lc-q-icon',
      text: uiState.folded ? '▾' : '▴',
      attrs: { type: 'button', 'aria-label': uiState.folded ? w('unfold') : w('fold'), title: uiState.folded ? w('unfold') : w('fold'), 'data-q': 'fold' },
      on: { click: () => ((uiState.folded = !uiState.folded), saveUi(), draw()) },
    });
    const meBtn = el('button', {
      class: 'lc-btn lc-q-icon lc-q-me',
      attrs: { type: 'button', 'aria-label': w('me'), title: w('me'), 'data-q': 'character' },
      on: { click: () => begin() },
    }, [character ? portrait(character, 26) : el('span', { text: '👤' })]);
    const head = el('div', { class: 'lc-q-head' }, [
      el('button', {
        class: 'lc-q-title',
        attrs: { type: 'button', 'data-q': 'title' },
        on: { click: () => uiState.folded && ((uiState.folded = false), saveUi(), draw()) },
      }, [el('span', { text: '📜' }), el('b', { text: w('journey') }), el('span', { class: 'lc-q-count', text: `${state.done}/${CHAPTERS.length}` })]),
      meBtn,
      foldBtn,
    ]);
    card.append(head);
    if (uiState.folded) return;

    if (!character && state.done === 0 && state.step === 'learn') {
      card.append(
        el('p', { class: 'lc-q-ask', text: w('startSub') }),
        el('button', { class: 'lc-btn lc-q-main', text: `✨ ${w('start')}`, attrs: { type: 'button', 'data-q': 'start' }, on: { click: begin } }),
        pipsRow,
      );
      return;
    }
    const ch = state.chapter;
    if (!ch) {
      card.append(
        el('p', { class: 'lc-q-chapter', text: `🎓 ${w('allDone')}` }),
        el('p', { class: 'lc-q-ask', text: w('allDoneSub') }),
        el('button', { class: 'lc-btn lc-q-main', text: '🌱', attrs: { type: 'button', 'data-q': 'growth' }, on: { click: () => deps.showGrowth() } }),
        pipsRow,
      );
      return;
    }
    const s = schoolOf(ch);
    const k = skillOf(ch);
    const isNear = near === ch;
    const learnedIt = state.step !== 'learn';
    const steps = el('ol', { class: 'lc-q-steps' }, [
      stepRow('🏫', `${w('go')} ${s.icon} ${schoolName(s)}`, learnedIt || isNear ? 'done' : 'now', 'go'),
      stepRow(k.icon, `${w('win')}「${tr(k.name, L)}」`, learnedIt ? 'done' : isNear ? 'now' : 'todo', 'learn'),
      stepRow('🚀', w('transfer'), state.step === 'transfer' ? 'now' : 'todo', 'transfer'),
    ]);
    const main = state.step === 'transfer'
      ? el('button', { class: 'lc-btn lc-q-main', text: `🚀 ${w('answer')}`, attrs: { type: 'button', 'data-q': 'answer' }, on: { click: () => openTransfer(ch) } })
      : isNear || !deps.hero
        ? el('button', { class: 'lc-btn lc-q-main', text: `${k.icon} ${w('enter')}${deps.hero ? ' (E)' : ''}`, attrs: { type: 'button', 'data-q': 'enter' }, on: { click: () => enter(ch) } })
        : el('button', { class: 'lc-btn lc-q-main', text: `🧭 ${w('takeMe')}`, attrs: { type: 'button', 'data-q': 'take-me' }, on: { click: () => takeMe(ch) } });
    card.append(
      el('p', { class: 'lc-q-chapter', text: ch.title[L] }),
      el('p', { class: 'lc-q-ask', text: `❓ ${ch.question[L]}` }),
      steps,
      main,
      said,
      pipsRow,
    );
  }

  // ---- the transfer question ----
  function transferBlock(ch: Chapter, onRight: () => void): HTMLElement {
    const why = el('p', { class: 'lc-q-why', attrs: { hidden: '' } });
    const status = el('p', { class: 'lc-q-status', attrs: { 'aria-live': 'polite' } });
    let solved = false;
    const btns = ch.transfer.options.map((op, i) => el('button', {
      class: 'lc-btn lc-q-opt',
      attrs: { type: 'button', 'data-option': String(i) },
      on: {
        click: () => {
          if (solved) return;
          const ok = i === ch.transfer.answer;
          const j = deps.journey();
          record(j, 'transfer.attempt', { skill: ch.skill, school: ch.school, data: { ok, chapter: ch.id, choice: i } });
          deps.saveJourney();
          const b = btns[i]!;
          if (ok) {
            solved = true;
            b.setAttribute('data-right', '1');
            status.textContent = `✅ ${w('right')}`;
            why.textContent = ch.transfer.why[L];
            why.removeAttribute('hidden');
            for (const x of btns) if (x !== b) x.setAttribute('disabled', '');
            onRight();
          } else {
            b.setAttribute('data-wrong', '1');
            b.setAttribute('disabled', '');
            status.textContent = `💥 ${w('wrong')}`;
          }
        },
      },
    }, [el('span', { class: 'lc-q-opt-icon', text: op.icon }), el('span', { text: op[L] })]));
    return el('div', { class: 'lc-q-transfer', attrs: { 'data-transfer': ch.id } }, [
      el('div', { class: 'lc-q-tlabel', text: `🚀 ${w('newPlace')}` }),
      el('p', { class: 'lc-q-task', text: ch.transfer.ask[L] }),
      el('div', { class: 'lc-q-opts' }, btns),
      status,
      why,
    ]);
  }

  function chapterDone(ch: Chapter, into: HTMLElement): void {
    state = questState(deps.learned, deps.journey());
    draw();
    const next = state.chapter;
    into.append(el('div', { class: 'lc-q-done', attrs: { 'data-q': 'chapter-done' } }, [
      el('b', { text: `🏅 ${ch.title[L]} · ${w('chapterDone')}` }),
      ...(next ? [el('span', { text: `${w('nextCh')}: ${next.title[L]}` })] : [el('span', { text: `🎓 ${w('allDone')}` })]),
    ]));
  }

  function openTransfer(ch: Chapter): void {
    modal?.remove();
    const box = el('div', { class: 'lc-pop lc-q-modal', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': w('transfer'), 'data-ui': 'quest-transfer' } });
    const closeBtn = el('button', { class: 'lc-btn lc-q-x', text: '✕', attrs: { type: 'button', 'aria-label': w('close'), 'data-q': 'close' }, on: { click: () => closeModal() } });
    box.append(el('div', { class: 'lc-q-mhead' }, [el('b', { text: ch.title[L] }), closeBtn]), transferBlock(ch, () => chapterDone(ch, box)));
    const back = el('div', { class: 'lc-q-back' }, [box]);
    back.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') closeModal();
    });
    back.addEventListener('pointerdown', (e) => {
      if (e.target === back) closeModal();
    });
    modal = back;
    deps.host.append(back);
    (box.querySelector('.lc-q-opt') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  function closeModal(): void {
    modal?.remove();
    modal = null;
    refresh();
  }

  // ---- exploring: every school, the town compass, flying ----
  interface Spot { school: School; slot: NonNullable<ReturnType<typeof slotOf>>; c: { x: number; y: number; z: number }; at: [number, number, number]; tag: HTMLElement | null }
  const spots: Spot[] = SCHOOLS.flatMap((school) => {
    const slot = slotOf(school);
    if (!slot) return [];
    const c = centerOf(slot);
    return [{ school, slot, c, at: [c.x, (1 + slot.floors + 0.6) * CELL_H, c.z] as [number, number, number], tag: null }];
  });
  const seen = visited(deps.journey());
  /** Flying: the school under the eye, where E lands. */
  let landAt: Spot | null = null;
  /** The compass's target: a rung picked on the skill compass; null follows the story's chapter. */
  let target: { school: School; skill?: Skill } | null = null;
  const nav = createNavCompass(deps.host, L, {
    take: () => {
      const s = target?.school ?? (state.chapter ? schoolOf(state.chapter) : null);
      if (s) takeMeSchool(s);
    },
    fly: () => deps.fly.enter(),
  });
  let tagText = new Map<string, string>();

  function land(sp: Spot): void {
    deps.fly.exit();
    deps.hero?.placeAt(sp.c.x, sp.slot.z + sp.slot.d + 1);
    deps.locateOn?.(sp.c.x, sp.c.y, sp.c.z);
    const ch = state.chapter;
    if (ch && ch.school === sp.school.id) enter(ch);
    else if (target?.skill && target.school === sp.school) deps.play(sp.school, target.skill);
    else deps.openSchool(sp.school);
  }

  // ---- E to enter (or to land) ----
  const typing = (e: KeyboardEvent): boolean => {
    const t = e.target as HTMLElement | null;
    return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key.toLowerCase() !== 'e' || e.metaKey || e.ctrlKey || e.altKey || e.repeat || typing(e)) return;
    if (modal || deps.covered() || document.querySelector('.lc-ch-back')) return;
    if (deps.fly.active()) {
      flyKey(e);
      return;
    }
    if (!near) return;
    e.preventDefault();
    enter(near);
  };
  /** E while flying (fly mode hands keys over before it swallows them): land at the school ahead. */
  function flyKey(e: KeyboardEvent): boolean {
    if (e.key.toLowerCase() !== 'e' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return false;
    if (!landAt || modal || deps.covered()) return false;
    e.preventDefault();
    land(landAt);
    return true;
  }
  deps.fly.key(flyKey);
  window.addEventListener('keydown', onKey);

  // ---- once a frame ----
  let clock = 0;
  const offset = (): { x: number; y: number } => {
    const c = deps.view.canvas.getBoundingClientRect();
    const r = layer.getBoundingClientRect();
    return { x: c.left - r.left, y: c.top - r.top };
  };
  /** Screen point of a world point: through the flying eye when there is one (worldToScreen keeps to the orbit camera). */
  function project(p: readonly [number, number, number], r: DOMRect): [number, number] | null {
    const eye = deps.view.getEyeCamera();
    if (!eye) return deps.view.worldToScreen(p as [number, number, number]);
    const yaw = (eye.yaw * Math.PI) / 180, pitch = (eye.pitch * Math.PI) / 180;
    const f = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    const rt = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const up = [rt[1]! * f[2]! - rt[2]! * f[1]!, rt[2]! * f[0]! - rt[0]! * f[2]!, rt[0]! * f[1]! - rt[1]! * f[0]!];
    const d = [p[0] - eye.eye[0], p[1] - eye.eye[1], p[2] - eye.eye[2]];
    const dot = (a: number[], b: number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
    const z = dot(d, f);
    if (z < 0.5) return null;
    const focal = r.height / 2 / Math.tan(((eye.fov * Math.PI) / 180) / 2);
    return [r.width / 2 + (dot(d, rt) * focal) / z, r.height / 2 - (dot(d, up) * focal) / z];
  }
  function refresh(): void {
    state = questState(deps.learned, deps.journey());
    draw();
  }
  let lastKey = '';
  function frame(): void {
    const covered = deps.covered();
    layer.toggleAttribute('hidden', covered);
    nav.el.toggleAttribute('hidden', covered);
    if (covered) return;
    const flying = deps.fly.active();
    const eye = deps.view.getEyeCamera();
    const h = deps.hero?.state;
    const heroAt = h && (h.x !== 0 || h.z !== 0) ? { x: h.x, z: h.z } : null;
    const me = eye ? { x: eye.eye[0], z: eye.eye[2] } : heroAt ?? { x: deps.view.getCamera().target[0], z: deps.view.getCamera().target[2] };
    // Proximity, visits and the story are checked a few times a second; the markers move every frame.
    const now = performance.now();
    if (now - clock > 250) {
      clock = now;
      const j = deps.journey();
      const st = questState(deps.learned, j);
      let n: Chapter | null = null;
      if (!flying && heroAt && st.chapter) {
        const slot = slotOf(schoolOf(st.chapter));
        if (slot && distToSlot(heroAt.x, heroAt.z, slot) <= NEAR) n = st.chapter;
      }
      // where the eye could land, and the schools come near (walking or flying) for the first time
      landAt = null;
      let best = Infinity;
      const from = flying && eye ? { x: eye.eye[0], z: eye.eye[2] } : heroAt;
      // Flying, the school to land at is the one where the eye looks: the ground a little ahead, not the one below.
      let look: { x: number; z: number } | null = null;
      if (flying && eye) {
        const yaw = (eye.yaw * Math.PI) / 180;
        const down = Math.max((10 * Math.PI) / 180, (-eye.pitch * Math.PI) / 180);
        const ahead = Math.min(16, Math.max(2, eye.eye[1] / Math.tan(down)));
        look = { x: eye.eye[0] - Math.sin(yaw) * ahead, z: eye.eye[2] - Math.cos(yaw) * ahead };
      }
      if (from) {
        for (const sp of spots) {
          const dd = distToSlot(from.x, from.z, sp.slot);
          const dl = look ? distToSlot(look.x, look.z, sp.slot) : Infinity;
          if (look && eye && dl <= 6 && eye.eye[1] < 40 && dl < best) ((best = dl), (landAt = sp));
          if (dd <= (flying ? 8 : NEAR) && !seen.has(sp.school.id)) {
            seen.add(sp.school.id);
            record(j, 'school.visit', { school: sp.school.id });
            deps.saveJourney();
          }
        }
      }
      if (flying) {
        const stars = starsAll(j);
        tagText = new Map(spots.map((sp) => {
          const ids = sp.school.skills.map((k) => k.id);
          const got = ids.reduce((nn, id) => nn + starsOf(stars, id, deps.learned(id)), 0);
          return [sp.school.id, `${sp.school.icon} ${schoolName(sp.school)} ★${got}/${ids.length * MAX_STARS}`];
        }));
      }
      const key = `${st.steps.join()}|${n?.id ?? ''}|${character ? 1 : 0}`;
      state = st;
      if (key !== lastKey) {
        lastKey = key;
        near = n;
        draw();
      }
    }
    const r = deps.view.canvas.getBoundingClientRect();
    const o = offset();
    // the town compass
    const tSchool = target?.school ?? (state.chapter ? schoolOf(state.chapter) : null);
    const tSlot = tSchool ? slotOf(tSchool) : undefined;
    const tc = tSlot ? centerOf(tSlot) : null;
    nav.update(eye ? eye.yaw : deps.view.getCamera().yaw, me, tSchool && tc ? { x: tc.x, z: tc.z, icon: target?.skill?.icon ?? tSchool.icon, name: target?.skill ? tr(target.skill.name, L) : schoolName(tSchool) } : null, flying);

    // names over the schools while flying: the nearest ones in front of the eye
    const shown = new Set<Spot>();
    if (flying && eye) {
      const near12 = spots
        .map((sp) => ({ sp, d: Math.hypot(sp.c.x - eye.eye[0], sp.c.z - eye.eye[2]) }))
        .filter((x) => x.d < 46)
        .sort((a, b) => a.d - b.d)
        .slice(0, 10);
      for (const { sp } of near12) {
        const p = project(sp.at, r);
        if (!p || p[0] < -40 || p[1] < -40 || p[0] > r.width + 40 || p[1] > r.height + 40) continue;
        if (!sp.tag) {
          sp.tag = el('div', { class: 'lc-q-tag', attrs: { 'data-school-tag': sp.school.id } });
          layer.append(sp.tag);
        }
        const text = sp === landAt ? `${w('landE')} · ${tagText.get(sp.school.id) ?? sp.school.name}` : tagText.get(sp.school.id) ?? sp.school.name;
        if (sp.tag.textContent !== text) sp.tag.textContent = text;
        sp.tag.toggleAttribute('data-land', sp === landAt);
        sp.tag.toggleAttribute('data-target', sp.school === tSchool);
        sp.tag.style.transform = `translate(${Math.round(p[0] + o.x)}px, ${Math.round(p[1] + o.y)}px) translate(-50%, -100%)`;
        sp.tag.removeAttribute('hidden');
        shown.add(sp);
      }
    }
    for (const sp of spots) if (sp.tag && !shown.has(sp) && !sp.tag.hasAttribute('hidden')) sp.tag.setAttribute('hidden', '');

    const started = character !== null || state.done > 0 || state.step !== 'learn';
    for (const m of markers.values()) {
      const i = CHAPTERS.indexOf(m.ch);
      const st = state.steps[i]!;
      const current = i === state.index;
      const show = started && (current || st === 'done');
      const p = show ? project(m.at, r) : null;
      if (!p) {
        if (!m.node.hasAttribute('hidden')) m.node.setAttribute('hidden', '');
        if (!m.prompt.hasAttribute('hidden')) m.prompt.setAttribute('hidden', '');
        continue;
      }
      const inside = p[0] > -20 && p[1] > -20 && p[0] < r.width + 20 && p[1] < r.height + 20;
      m.node.toggleAttribute('hidden', !inside);
      m.node.setAttribute('data-status', current ? (st === 'transfer' ? 'transfer' : 'now') : 'done');
      const icon = current ? (st === 'transfer' ? '🚀' : '❓') : '⭐';
      const iconEl = m.node.firstElementChild as HTMLElement;
      if (iconEl.textContent !== icon) iconEl.textContent = icon;
      // Lifted well above the roof, so the figure standing by the door stays in sight.
      const x = Math.round(p[0] + o.x), y = Math.round(p[1] + o.y - 34);
      m.node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      const showPrompt = !flying && inside && current && near === m.ch;
      m.prompt.toggleAttribute('hidden', !showPrompt);
      if (showPrompt) {
        m.prompt.textContent = matchMedia('(pointer: coarse)').matches ? w('tapEnter') : w('pressE');
        m.prompt.style.transform = `translate(${x}px, ${y - 60}px) translate(-50%, -100%)`;
      }
    }
  }

  if (character) deps.hero?.setCharacter(character);
  draw();

  return {
    frame,
    refresh,
    transferFor(skill) {
      const st = questState(deps.learned, deps.journey());
      const ch = st.chapter;
      if (!ch || ch.skill !== skill.id || st.step !== 'transfer') return null;
      const holder = el('div', { class: 'lc-q-inline' });
      holder.append(transferBlock(ch, () => chapterDone(ch, holder)));
      return holder;
    },
    navigate(school, skill) {
      target = { school, skill };
      takeMeSchool(school);
    },
    dispose() {
      window.removeEventListener('keydown', onKey);
      deps.fly.key(null);
      nav.el.remove();
      layer.remove();
      card.remove();
      modal?.remove();
    },
  };
}
