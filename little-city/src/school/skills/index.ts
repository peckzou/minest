// The skills of every school, by school id (minest). Each file in this folder is one group of schools and exports
// a record from school id to skills; add a file and list it here. A skill is one entry:
//   { id, name, icon, lesson, activity: { kind, ...params } }
// The kinds and their params are in src/ui/school/activities/kinds/<kind>.ts, and
// tests/school-city/activities.test.cjs plays every skill's solution against its kind.

import type { Skill } from '../activity';
import { EXTRAS_SKILLS } from './extras';
import { UNI_A_SKILLS } from './uni-a';

const GROUPS: readonly Record<string, readonly Skill[]>[] = [UNI_A_SKILLS, EXTRAS_SKILLS];

export const SKILLS_BY_SCHOOL: Readonly<Record<string, readonly Skill[]>> = (() => {
  const out: Record<string, Skill[]> = {};
  for (const group of GROUPS) {
    for (const [school, skills] of Object.entries(group)) (out[school] ??= []).push(...skills);
  }
  return out;
})();
