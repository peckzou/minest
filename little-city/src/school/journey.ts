// 求学之旅 · the School City's learning record (minest; not upstream Little City). Built to the standard of the
// Philosophers' Island quest (philosophers-island/quest/docs/02, 06): growth is read from evidence, never from clicks.
//
// One append-only log of learning events, kept in localStorage under 'lc:school:journey:v1'. Everything else is worked
// out from it again: the level of each skill's concept (0-4), the six abilities with the event behind every piece of
// evidence, the milestones (each "first time") and the replay frames. Opening a panel or a hint is logged, but gives no
// evidence: only doing the activity, writing a reflection or using what was learned somewhere new does.
// Wrong tries are evidence too (of revising), never a penalty here.
// Pure: no DOM, only the Storage it is given, so it runs in Node tests.

import type { Label } from './framework';

export const JOURNEY_KEY = 'lc:school:journey:v1';
/** The log keeps its last this many events (a learner who plays for months still stays well inside localStorage). */
export const MAX_EVENTS = 6000;

export type EventType =
  | 'skill.open' // the game screen of a skill was opened
  | 'hint.open' // the lesson (💡) was read
  | 'activity.miss' // a wrong try
  | 'activity.win' // the activity was solved; data: { firstTry, hinted, misses, kind }
  | 'reflect' // after a win: which step was hard, and in the player's own words; data: { step, text }
  | 'transfer.attempt' // a question in a new situation; data: { ok, hints }
  | 'place.find' // a Place of the town was found; data: { place }
  | 'school.visit'; // the learner came near a school for the first time (walking or flying): exploring, not evidence

export interface JEvent {
  id: number;
  /** ms since 1970 */
  t: number;
  type: EventType;
  skill?: string;
  school?: string;
  data?: Record<string, unknown>;
}

export interface Journey {
  v: 1;
  next: number;
  events: JEvent[];
}

export const emptyJourney = (): Journey => ({ v: 1, next: 1, events: [] });

type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

const TYPES: ReadonlySet<string> = new Set(['skill.open', 'hint.open', 'activity.miss', 'activity.win', 'reflect', 'transfer.attempt', 'place.find', 'school.visit']);

export function readJourney(store: Store): Journey {
  try {
    const v = JSON.parse(store?.getItem(JOURNEY_KEY) ?? 'null') as Partial<Journey> | null;
    if (!v || v.v !== 1 || !Array.isArray(v.events)) return emptyJourney();
    const events = v.events.filter((e): e is JEvent =>
      !!e && typeof e === 'object' && typeof e.id === 'number' && typeof e.t === 'number' && TYPES.has(e.type as string));
    const next = Math.max(typeof v.next === 'number' ? v.next : 1, ...events.map((e) => e.id + 1), 1);
    return { v: 1, next, events };
  } catch {
    return emptyJourney();
  }
}

export function writeJourney(store: Store, j: Journey): void {
  try {
    store?.setItem(JOURNEY_KEY, JSON.stringify(j));
  } catch {
    // A full or blocked store: the record lasts for this visit only.
  }
}

/** Appends one event and returns it. */
export function record(j: Journey, type: EventType, fields: { skill?: string; school?: string; data?: Record<string, unknown> } = {}, now: number = Date.now()): JEvent {
  const e: JEvent = { id: j.next++, t: now, type, ...fields };
  j.events.push(e);
  if (j.events.length > MAX_EVENTS) j.events.splice(0, j.events.length - MAX_EVENTS);
  return e;
}

/** The events of the current try at a skill: everything since its last 'skill.open'. */
function sinceOpen(j: Journey, skill: string): JEvent[] {
  let i = j.events.length - 1;
  while (i >= 0 && !(j.events[i]!.type === 'skill.open' && j.events[i]!.skill === skill)) i--;
  return j.events.slice(i + 1).filter((e) => e.skill === skill);
}

/** Logs a win and works out from this try whether it was the first try and whether the lesson was read first. */
export function recordWin(j: Journey, skill: string, school: string, kind: string, now: number = Date.now()): JEvent {
  const tryEvents = sinceOpen(j, skill);
  const misses = tryEvents.filter((e) => e.type === 'activity.miss').length;
  const hinted = tryEvents.some((e) => e.type === 'hint.open');
  return record(j, 'activity.win', { skill, school, data: { firstTry: misses === 0, hinted, misses, kind } }, now);
}

// ---- abilities ----

export const ABILITIES = ['observe', 'concept', 'reason', 'critical', 'reflect', 'apply'] as const;
export type Ability = (typeof ABILITIES)[number];

export const ABILITY_INFO: Record<Ability, Label & { icon: string; color: string; what: Label }> = {
  observe: { zh: '观察', en: 'Observation', icon: '👀', color: '#3f86b5', what: { zh: '没看提示，从画面里看出了规律', en: 'Saw the rule in the scene, without the hint' } },
  concept: { zh: '概念理解', en: 'Concepts', icon: '🧩', color: '#8b5cb8', what: { zh: '把一个概念弄懂到能自己用', en: 'Understood a concept well enough to use it alone' } },
  reason: { zh: '逻辑推理', en: 'Reasoning', icon: '🧠', color: '#d0703a', what: { zh: '想清楚了再动手，一次做对', en: 'Thought it through and got it right first time' } },
  critical: { zh: '批判性思考', en: 'Critical thinking', icon: '🔍', color: '#c24a5b', what: { zh: '错了以后改变做法，最后做到', en: 'Changed the approach after a wrong try, and got there' } },
  reflect: { zh: '反思', en: 'Reflection', icon: '🪞', color: '#4b9a6b', what: { zh: '用自己的话说出是怎么做到的', en: 'Said in own words how it was done' } },
  apply: { zh: '应用迁移', en: 'Application', icon: '🚀', color: '#c99a1d', what: { zh: '把学会的方法用到了新地方', en: 'Used what was learned somewhere new' } },
};

/** Levels of an ability, as in the island: no evidence yet, then sprouting, forming, steady, transferable. */
export const LEVELS: readonly Label[] = [
  { zh: '还没有证据', en: 'No evidence yet' },
  { zh: '萌芽', en: 'Sprouting' },
  { zh: '形成中', en: 'Forming' },
  { zh: '稳定', en: 'Steady' },
  { zh: '能迁移', en: 'Transferable' },
];

export interface Evidence {
  ability: Ability;
  event: number;
  t: number;
  skill?: string;
  school?: string;
  /** Which rule gave it: the key of a sentence in the UI (with the skill's name). */
  why: 'noHint' | 'firstTry' | 'revised' | 'ownConcept' | 'wrote' | 'sameKindNew' | 'transfer';
}

export interface AbilityState {
  ability: Ability;
  level: number;
  evidence: Evidence[];
  schools: number;
}

/** The thresholds: [evidence pieces, different schools] for levels 1..4. Level 4 also needs a piece of 'apply' evidence. */
const NEEDS: ReadonlyArray<readonly [number, number]> = [[1, 1], [3, 1], [6, 2], [10, 3]];

function levelOf(ev: readonly Evidence[], anyApply: boolean): number {
  const schools = new Set(ev.map((e) => e.school ?? '')).size;
  let level = 0;
  NEEDS.forEach(([n, s], i) => {
    if (ev.length >= n && schools >= s && (i < 3 || anyApply)) level = i + 1;
  });
  return level;
}

/** Every piece of evidence in the log, in order. */
export function evidenceOf(j: Journey): Evidence[] {
  const out: Evidence[] = [];
  const conceptAt = new Map<string, number>(); // skill → highest concept level reached so far
  const kindsWonClean = new Map<string, Set<string>>(); // activity kind → schools where it was won without the hint
  const add = (ability: Ability, e: JEvent, why: Evidence['why']): void => {
    out.push({ ability, event: e.id, t: e.t, skill: e.skill, school: e.school, why });
  };
  for (const e of j.events) {
    if (e.type === 'activity.win' && e.skill) {
      const d = e.data ?? {};
      const hinted = d.hinted === true;
      const misses = typeof d.misses === 'number' ? d.misses : 0;
      if (!hinted) add('observe', e, 'noHint');
      if (!hinted && misses === 0) add('reason', e, 'firstTry');
      if (misses > 0) add('critical', e, 'revised');
      const lv = hinted ? 2 : 3;
      if (lv === 3 && (conceptAt.get(e.skill) ?? 0) < 3) add('concept', e, 'ownConcept');
      conceptAt.set(e.skill, Math.max(conceptAt.get(e.skill) ?? 0, lv));
      // The same kind of problem, at a school where it was not met before, solved alone: the method went somewhere new.
      const kind = typeof d.kind === 'string' ? d.kind : '';
      if (kind && !hinted) {
        const seen = kindsWonClean.get(kind) ?? new Set<string>();
        if (seen.size > 0 && e.school && !seen.has(e.school) && misses === 0) add('apply', e, 'sameKindNew');
        if (e.school) seen.add(e.school);
        kindsWonClean.set(kind, seen);
      }
    } else if (e.type === 'reflect') {
      const text = typeof e.data?.text === 'string' ? e.data.text.trim() : '';
      if ([...text].length >= 4) add('reflect', e, 'wrote');
    } else if (e.type === 'transfer.attempt' && e.data?.ok === true) {
      add('apply', e, 'transfer');
    }
  }
  return out;
}

export function abilities(j: Journey): AbilityState[] {
  const ev = evidenceOf(j);
  const anyApply = ev.some((e) => e.ability === 'apply');
  return ABILITIES.map((a) => {
    const mine = ev.filter((e) => e.ability === a);
    return { ability: a, level: levelOf(mine, anyApply), evidence: mine, schools: new Set(mine.map((e) => e.school ?? '')).size };
  });
}

// ---- concepts ----

/** How well a skill's concept is understood: 0 not met, 1 seen, 2 done with the hint, 3 done alone, 4 used somewhere new. */
export const CONCEPT_LEVELS: readonly Label[] = [
  { zh: '还没接触', en: 'Not met' },
  { zh: '见过', en: 'Seen' },
  { zh: '看提示做到', en: 'Done with the hint' },
  { zh: '自己做到', en: 'Done alone' },
  { zh: '能用到新地方', en: 'Used somewhere new' },
];

export function conceptLevels(j: Journey): Map<string, number> {
  const out = new Map<string, number>();
  const up = (skill: string, lv: number): void => {
    out.set(skill, Math.max(out.get(skill) ?? 0, lv));
  };
  const kindSkills = new Map<string, string[]>(); // kind → skills won alone with it
  for (const e of j.events) {
    if (!e.skill) continue;
    if (e.type === 'skill.open') up(e.skill, 1);
    else if (e.type === 'activity.win') {
      const alone = e.data?.hinted !== true;
      up(e.skill, alone ? 3 : 2);
      const kind = typeof e.data?.kind === 'string' ? e.data.kind : '';
      if (alone && kind) {
        const list = kindSkills.get(kind) ?? [];
        // The kind used alone again on another skill: the earlier ones were carried somewhere new.
        for (const s of list) if (s !== e.skill && (out.get(s) ?? 0) >= 3) up(s, 4);
        if (!list.includes(e.skill)) list.push(e.skill);
        kindSkills.set(kind, list);
      }
    } else if (e.type === 'transfer.attempt' && e.data?.ok === true) up(e.skill, 4);
  }
  return out;
}

// ---- milestones and replay ----

export type MilestoneKey = 'firstOpen' | 'firstWin' | 'firstMiss' | 'firstRevise' | 'firstAlone' | 'firstReflect' | 'firstApply' | 'firstPlace';

export const MILESTONE_INFO: Record<MilestoneKey, Label & { icon: string }> = {
  firstOpen: { zh: '第一次走进课堂', en: 'First lesson opened', icon: '🚪' },
  firstWin: { zh: '第一次做到', en: 'First activity done', icon: '⭐' },
  firstMiss: { zh: '第一次做错', en: 'First wrong try', icon: '💥' },
  firstRevise: { zh: '第一次改正后做到', en: 'First fix after a wrong try', icon: '🔁' },
  firstAlone: { zh: '第一次不看提示做到', en: 'First done without the hint', icon: '👀' },
  firstReflect: { zh: '第一次写下反思', en: 'First reflection written', icon: '🪞' },
  firstApply: { zh: '第一次用到新地方', en: 'First used somewhere new', icon: '🚀' },
  firstPlace: { zh: '第一次发现城里的地方', en: 'First Place found', icon: '🗺' },
};

export interface Milestone {
  key: MilestoneKey;
  event: number;
  t: number;
  skill?: string;
  school?: string;
}

export function milestones(j: Journey): Milestone[] {
  const got = new Map<MilestoneKey, Milestone>();
  const hit = (key: MilestoneKey, e: JEvent): void => {
    if (!got.has(key)) got.set(key, { key, event: e.id, t: e.t, skill: e.skill, school: e.school });
  };
  const ev = evidenceOf(j);
  const applyAt = new Set(ev.filter((x) => x.ability === 'apply').map((x) => x.event));
  const reflectAt = new Set(ev.filter((x) => x.ability === 'reflect').map((x) => x.event));
  for (const e of j.events) {
    if (e.type === 'skill.open') hit('firstOpen', e);
    else if (e.type === 'activity.miss') hit('firstMiss', e);
    else if (e.type === 'activity.win') {
      hit('firstWin', e);
      if ((e.data?.misses as number) > 0) hit('firstRevise', e);
      if (e.data?.hinted !== true) hit('firstAlone', e);
    } else if (e.type === 'place.find') hit('firstPlace', e);
    if (reflectAt.has(e.id)) hit('firstReflect', e);
    if (applyAt.has(e.id)) hit('firstApply', e);
  }
  return [...got.values()].sort((a, b) => a.event - b.event);
}

/** One picture of the learner after an event that changed something: skills done, each ability's level, concepts at 3+. */
export interface Frame {
  event: number;
  t: number;
  type: EventType;
  skill?: string;
  done: number;
  levels: Record<Ability, number>;
  concepts: number;
}

/** The growth, frame by frame, from the blank start to now (only events that move something make a frame). */
export function replay(j: Journey): Frame[] {
  const frames: Frame[] = [];
  const part: Journey = emptyJourney();
  const done = new Set<string>();
  let last = '';
  for (const e of j.events) {
    part.events.push(e);
    if (e.type === 'activity.win' && e.skill) done.add(e.skill);
    if (e.type !== 'activity.win' && e.type !== 'reflect' && e.type !== 'transfer.attempt' && e.type !== 'place.find') continue;
    const levels = Object.fromEntries(abilities(part).map((a) => [a.ability, a.level])) as Record<Ability, number>;
    const concepts = [...conceptLevels(part).values()].filter((v) => v >= 3).length;
    const key = JSON.stringify([done.size, levels, concepts]);
    if (key === last) continue;
    last = key;
    frames.push({ event: e.id, t: e.t, type: e.type, skill: e.skill, done: done.size, levels, concepts });
  }
  return frames;
}

/** For a game screen: the events of a skill, so the screen can say how this try went. */
export function tryOf(j: Journey, skill: string): { misses: number; hinted: boolean } {
  const ev = sinceOpen(j, skill);
  return { misses: ev.filter((e) => e.type === 'activity.miss').length, hinted: ev.some((e) => e.type === 'hint.open') };
}
