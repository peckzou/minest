// What the player has learned in the School City's skills panel (minest). Pure apart from the Storage it is
// given, so it runs in Node tests. Kept in localStorage under 'lc:school:v2', never part of a town.
//
//   { "<skill id>": { "done": true, "tries": <wrong tries so far> } }
//
// A skill is learned when its activity was solved once. The old 'lc:school' (text answers) is not read.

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
