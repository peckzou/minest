// What the player has learned in the School City's skills panel (minest). Pure apart from the Storage it is
// given, so it runs in Node tests. Kept in localStorage under 'lc:school:v2', never part of a town.
//
//   { "<skill id>": { "done": true, "tries": <wrong tries so far> } }
//
// A skill is learned when its activity was solved once. The old 'lc:school' (text answers) is not read.

import { deriveGear, learnerOf, masteryOf, scoreOf, type Gear, type Learner, type LevelInfo, type Mastery, type SetBonus } from '@/school/gear';
import type { Strand } from '@/school/framework';
import { SCHOOLS, type School, type Skill } from '@/school/schools';

export const SCHOOL_KEY = 'lc:school:v2';

export interface SkillRecord {
  done: boolean;
  tries: number;
}
export type Progress = Record<string, SkillRecord>;

type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

export function readProgress(storage: Store): Progress {
  try {
    const v = JSON.parse(storage?.getItem(SCHOOL_KEY) ?? '{}') as unknown;
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return {};
    const out: Progress = {};
    for (const [id, rec] of Object.entries(v)) {
      if (typeof rec !== 'object' || rec === null) continue;
      const r = rec as { done?: unknown; tries?: unknown };
      const tries = typeof r.tries === 'number' && Number.isInteger(r.tries) && r.tries >= 0 ? r.tries : 0;
      out[id] = { done: r.done === true, tries };
    }
    return out;
  } catch {
    return {};
  }
}

export function writeProgress(storage: Store, progress: Progress): void {
  try {
    storage?.setItem(SCHOOL_KEY, JSON.stringify(progress));
  } catch {
    // A full or blocked store: the progress lasts for this visit only.
  }
}

/** The skill was solved. */
export function markDone(progress: Progress, skill: Skill): void {
  const rec = (progress[skill.id] ??= { done: false, tries: 0 });
  rec.done = true;
}

/** A wrong try at the skill's activity. */
export function recordMiss(progress: Progress, skill: Skill): void {
  const rec = (progress[skill.id] ??= { done: false, tries: 0 });
  rec.tries++;
}

export function learned(progress: Progress, skill: Skill): boolean {
  return progress[skill.id]?.done === true;
}

export function schoolProgress(progress: Progress, school: School): { done: number; total: number } {
  return { done: school.skills.filter((k) => learned(progress, k)).length, total: school.skills.length };
}

export function totalProgress(progress: Progress): { done: number; total: number } {
  let done = 0, total = 0;
  for (const s of SCHOOLS) {
    const p = schoolProgress(progress, s);
    done += p.done;
    total += p.total;
  }
  return { done, total };
}

// ---- Gear, level and mastery (the learner of the School City) ----
// All of it is worked out from the record above: nothing more is stored, so old records stay valid and the key stays
// 'lc:school:v2'.

let bonusSource: () => number = () => 0;
/** Where the XP from outside the skills (the Places found) comes from; a caller that passes no `bonusXp` gets it, so it never computes a lower level. */
export function setBonusXpSource(source: () => number): void {
  bonusSource = source;
}
const bonusXpNow = (): number => bonusSource();

/** The gear, level, stats, set bonuses and strand mastery of a progress record. */
export function learnerOfProgress(progress: Progress, bonusXp: number = bonusXpNow()): Learner {
  return learnerOf(progress, undefined, bonusXp);
}

/** The piece of gear that learning `skill` gives. */
export function gearForSkill(skill: Skill): Gear {
  return deriveGear(skill);
}

/** Mastery of one strand, 0 to 100. */
export function strandMastery(progress: Progress, strand: Strand): Mastery {
  return masteryOf(strand, progress);
}

export interface LearnOutcome {
  gear: Gear;
  before: LevelInfo;
  after: LevelInfo;
  newSets: SetBonus[];
  /** False when the skill was learned before: nothing is earned again. */
  fresh: boolean;
}

/** Level before and after a skill is marked done, and the set bonuses it newly completes: for the level-up effect. */
export function learnOutcome(progress: Progress, skill: Skill, bonusXp: number = bonusXpNow()): LearnOutcome {
  const was = progress[skill.id]?.done === true;
  const before = learnerOf(progress, undefined, bonusXp);
  const setsBefore = new Set(before.bonuses.map((b) => b.strand));
  const trial: Progress = { ...progress, [skill.id]: { done: true, tries: progress[skill.id]?.tries ?? 0 } };
  const after = learnerOf(trial, undefined, bonusXp);
  return {
    gear: deriveGear(skill),
    before: before.level,
    after: was ? before.level : after.level,
    newSets: was ? [] : after.bonuses.filter((b) => !setsBefore.has(b.strand)),
    fresh: !was,
  };
}

/** Mastery of one school, 0 to 100: its skills learned, less a little for wrong tries (the same score as a strand's). */
export function schoolMastery(progress: Progress, school: School): number {
  let learnedCount = 0, tries = 0;
  for (const k of school.skills) {
    const r = progress[k.id];
    if (r?.done === true) learnedCount++;
    if (r) tries += r.tries;
  }
  return scoreOf(learnedCount, school.skills.length, tries);
}
