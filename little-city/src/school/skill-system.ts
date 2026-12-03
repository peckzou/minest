// 技能体系 · the skills as one system (minest; not upstream). The framework (./framework.ts) places every skill in a
// domain, a strand and a grade band; here they become ladders: a strand's skills from K-2 up to college, so a learner
// sees where a skill sits, what comes before and after it, and what to play next. Stars make it a game to come back
// to: ★ done, ★★ done without the hint, ★★★ right first time without the hint (all read from the journey log).
// Visits: the schools the learner has been to (walking or flying near), for exploring the town. Pure: no DOM.

import { DOMAINS, FRAMEWORK, GRADE_BANDS, STRANDS, frameworkOf, type Domain, type FrameworkEntry, type GradeBand, type Strand } from './framework';
import type { Journey } from './journey';
import { SCHOOLS, type School, type Skill } from './schools';

export interface Rung {
  skill: Skill;
  school: School;
  entry: FrameworkEntry;
}

const KIND_ORDER = ['kindergarten', 'primary-school', 'high-school', 'university'];
const kindRank = (s: School): number => {
  const i = KIND_ORDER.indexOf(s.kind);
  return i < 0 ? 1.5 : i;
};

/** Every skill with its school, in the order of the schools. */
export const ALL_SKILLS: readonly { skill: Skill; school: School }[] = SCHOOLS.flatMap((school) => school.skills.map((skill) => ({ skill, school })));
const BY_ID = new Map(ALL_SKILLS.map((x) => [x.skill.id, x] as const));
export const skillById = (id: string): { skill: Skill; school: School } | undefined => BY_ID.get(id);

/** A strand's skills, from the youngest grade band up (then the younger school first, then the order of the list). */
export function ladder(strand: Strand): Rung[] {
  return FRAMEWORK.filter((e) => e.strand === strand)
    .map((entry, i) => ({ entry, i, at: BY_ID.get(entry.skillId) }))
    .filter((x): x is { entry: FrameworkEntry; i: number; at: { skill: Skill; school: School } } => !!x.at)
    .sort((a, b) =>
      GRADE_BANDS.indexOf(a.entry.gradeBand) - GRADE_BANDS.indexOf(b.entry.gradeBand) ||
      kindRank(a.at.school) - kindRank(b.at.school) ||
      a.i - b.i)
    .map((x) => ({ skill: x.at.skill, school: x.at.school, entry: x.entry }));
}

export const strandsOf = (d: Domain): Strand[] => STRANDS.filter((s) => s.domain === d && FRAMEWORK.some((e) => e.strand === s.id)).map((s) => s.id);

/** The rung before and after a skill on its ladder. */
export function neighbours(skillId: string): { prev: Rung | null; next: Rung | null; at: number; of: number } {
  const e = frameworkOf(skillId);
  if (!e) return { prev: null, next: null, at: -1, of: 0 };
  const l = ladder(e.strand);
  const i = l.findIndex((r) => r.skill.id === skillId);
  return { prev: l[i - 1] ?? null, next: l[i + 1] ?? null, at: i, of: l.length };
}

// ---- stars ----

export const MAX_STARS = 3;

/** Stars of every skill won so far: ★ a win, ★★ a win without the hint, ★★★ a first-try win without the hint. */
export function starsAll(j: Journey): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of j.events) {
    if (e.type !== 'activity.win' || !e.skill) continue;
    const alone = e.data?.hinted !== true;
    const first = (e.data?.misses as number | undefined) === 0 || e.data?.firstTry === true;
    const s = alone && first ? 3 : alone ? 2 : 1;
    if (s > (out.get(e.skill) ?? 0)) out.set(e.skill, s);
  }
  return out;
}

/** Stars with what the progress record says too: a skill learned before the log existed counts one star. */
export function starsOf(stars: ReadonlyMap<string, number>, skillId: string, learned: boolean): number {
  return Math.max(stars.get(skillId) ?? 0, learned ? 1 : 0);
}

/** What to play next on a ladder: the first rung with no star, else the first below three, else null (all ★★★). */
export function nextRung(l: readonly Rung[], star: (id: string) => number): Rung | null {
  return l.find((r) => star(r.skill.id) === 0) ?? l.find((r) => star(r.skill.id) < MAX_STARS) ?? null;
}

export interface Tally {
  stars: number;
  max: number;
  done: number;
  total: number;
}
const tally = (ids: readonly string[], star: (id: string) => number): Tally => ({
  stars: ids.reduce((n, id) => n + star(id), 0),
  max: ids.length * MAX_STARS,
  done: ids.filter((id) => star(id) > 0).length,
  total: ids.length,
});
export const strandTally = (s: Strand, star: (id: string) => number): Tally => tally(FRAMEWORK.filter((e) => e.strand === s).map((e) => e.skillId), star);
export const domainTally = (d: Domain, star: (id: string) => number): Tally => tally(FRAMEWORK.filter((e) => e.domain === d).map((e) => e.skillId), star);
export const allTally = (star: (id: string) => number): Tally => tally(ALL_SKILLS.map((x) => x.skill.id), star);
export const bandTally = (b: GradeBand, star: (id: string) => number): Tally => tally(FRAMEWORK.filter((e) => e.gradeBand === b).map((e) => e.skillId), star);

export const DOMAIN_IDS: readonly Domain[] = DOMAINS.map((d) => d.id);

// ---- exploring ----

/** The schools the learner has been to (a 'school.visit' each, logged once per school). */
export function visited(j: Journey): Set<string> {
  const out = new Set<string>();
  for (const e of j.events) if (e.type === 'school.visit' && e.school) out.add(e.school);
  return out;
}
