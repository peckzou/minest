// Types and small builders for the School City data (minest; not part of upstream Little City).

export interface Question {
  q: string;
  options: readonly string[];
  /** Index into options of the right answer. */
  a: number;
}

export interface Skill {
  id: string;
  name: string;
  icon: string;
  lesson: string;
  quiz: readonly Question[];
}

export type SchoolKind = 'university' | 'high-school' | 'primary-school' | 'kindergarten' | 'chapel' | 'lighthouse';

export interface School {
  id: string;
  name: string;
  short: string;
  en: string;
  icon: string;
  uni: boolean;
  motto: string;
  color: string;
  /** The Little City building role that stands for this school. */
  kind: SchoolKind;
  /** How to build it, in Chinese. */
  build: string;
  skills: readonly Skill[];
}

const BUILD: Record<'university' | 'high-school' | 'primary-school', string> = {
  university: '搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。',
  'high-school': '搭一栋 2～3 层、占 4～16 格的楼，紧挨着路，旁边留 6 格以上空草地，并用栅栏围起来：它会成为中学。',
  'primary-school': '搭一栋只有一层、占 3～9 格的楼，紧挨着路，旁边留 4 格以上空草地，并用栅栏围起来：它会成为小学。',
};

// The right answer goes to a different place each time (0, 1, 2, 3, 0, …), so the position tells nothing.
let turn = 0;

/** A question with four options: the right one and three wrong ones, the right one put in the next place in turn. */
export function ask(q: string, right: string, wrong: readonly [string, string, string]): Question {
  const at = turn++ % 4;
  const options = [...wrong];
  options.splice(at, 0, right);
  return { q, options, a: at };
}

export function skill(id: string, name: string, icon: string, lesson: string, q1: Question, q2: Question): Skill {
  return { id, name, icon, lesson, quiz: [q1, q2] };
}

/** A school with 2 skills; `build` follows from the kind (a university also gets `tip`, how to make it look like this one). */
export function school(
  kind: 'university' | 'high-school' | 'primary-school',
  id: string,
  name: string,
  short: string,
  en: string,
  icon: string,
  motto: string,
  color: string,
  skills: readonly [Skill, Skill],
): School {
  return { id, name, short, en, icon, uni: kind === 'university', motto, color, kind, build: BUILD[kind], skills };
}
