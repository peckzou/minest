// What the player has answered in the School City's skills panel (minest). Pure apart from the Storage it is
// given, so it runs in Node tests. Kept in localStorage under 'lc:school', never part of a town.
//
//   { "<skill id>": [<index of the choice made for question 0 or null>, <... question 1>] }
//
// A skill is learned when both of its questions have been answered right.

import { SCHOOLS, type School, type Skill } from '@/school/schools';

export const SCHOOL_KEY = 'lc:school';

export type Answers = Record<string, (number | null)[]>;

type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

export function readAnswers(storage: Store): Answers {
  try {
    const v = JSON.parse(storage?.getItem(SCHOOL_KEY) ?? '{}') as unknown;
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return {};
    const out: Answers = {};
    for (const [id, list] of Object.entries(v)) {
      if (Array.isArray(list)) out[id] = list.map((x) => (typeof x === 'number' && Number.isInteger(x) ? x : null));
    }
    return out;
  } catch {
    return {};
  }
}

export function writeAnswers(storage: Store, answers: Answers): void {
  try {
    storage?.setItem(SCHOOL_KEY, JSON.stringify(answers));
  } catch {
    // A full or blocked store: the answers last for this visit only.
  }
}

/** Records a choice for a question of a skill; returns whether it was right. */
export function answer(answers: Answers, skill: Skill, question: number, choice: number): boolean {
  const q = skill.quiz[question];
  if (!q || !Number.isInteger(choice) || choice < 0 || choice >= q.options.length) return false;
  const list = (answers[skill.id] ??= skill.quiz.map(() => null));
  list[question] = choice;
  return choice === q.a;
}

/** Is this question answered right? */
export function isRight(answers: Answers, skill: Skill, question: number): boolean {
  return answers[skill.id]?.[question] === skill.quiz[question]?.a;
}

export function learned(answers: Answers, skill: Skill): boolean {
  return skill.quiz.every((_, i) => isRight(answers, skill, i));
}

export function schoolProgress(answers: Answers, school: School): { done: number; total: number } {
  return { done: school.skills.filter((k) => learned(answers, k)).length, total: school.skills.length };
}

export function totalProgress(answers: Answers): { done: number; total: number } {
  let done = 0, total = 0;
  for (const s of SCHOOLS) {
    const p = schoolProgress(answers, s);
    done += p.done;
    total += p.total;
  }
  return { done, total };
}
