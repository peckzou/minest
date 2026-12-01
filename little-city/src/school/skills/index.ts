// The skills of every school, by school id (minest). Each file in this folder is one group of schools and exports
// a record from school id to skills; add a file and list it here. A skill is one entry:
//   { id, name, icon, lesson, activity: { kind, ...params } }
// The kinds and their params are in src/ui/school/activities/kinds/<kind>.ts, and
// tests/school-city/activities.test.cjs plays every skill's solution against its kind.

import type { Skill } from '../activity';
import { EARLY_SKILLS } from './early';
import { EXTRAS_SKILLS } from './extras';
import { K12_HUMAN_SKILLS } from './k12-human';
import { K12_LIFE_SKILLS } from './k12-life';
import { K12_STEM_SKILLS } from './k12-stem';
import { STRANDS_SKILLS } from './strands';
import { STRANDS_B_SKILLS } from './strands-b';
import { UNI_A_SKILLS } from './uni-a';
import { UNI_HUMAN_SKILLS } from './uni-human';
import { UNI_LIFE_SKILLS } from './uni-life';
import { UNI_STEM_SKILLS } from './uni-stem';
import { US_SKILLS } from './us';

const GROUPS: readonly Record<string, readonly Skill[]>[] = [UNI_A_SKILLS, EXTRAS_SKILLS, UNI_STEM_SKILLS, K12_STEM_SKILLS, UNI_LIFE_SKILLS, K12_LIFE_SKILLS, UNI_HUMAN_SKILLS, K12_HUMAN_SKILLS, EARLY_SKILLS, US_SKILLS, STRANDS_SKILLS, STRANDS_B_SKILLS];

export const SKILLS_BY_SCHOOL: Readonly<Record<string, readonly Skill[]>> = (() => {
  const out: Record<string, Skill[]> = {};
  for (const group of GROUPS) {
    for (const [school, skills] of Object.entries(group)) (out[school] ??= []).push(...skills);
  }
  return out;
})();
