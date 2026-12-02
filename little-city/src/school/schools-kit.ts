// Types and the small school builder for the School City data (minest; not part of upstream Little City).

export type { ActivitySpec, Skill } from './activity';
import type { Skill } from './activity';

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

/** A school before its skills are added (they come from ./skills, by school id). */
export type SchoolBase = Omit<School, 'skills'>;

const BUILD: Record<'university' | 'high-school' | 'primary-school', string> = {
  university: '搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。',
  'high-school': '搭一栋 2～3 层、占 4～16 格的楼，紧挨着路，旁边留 6 格以上空草地，并用栅栏围起来：它会成为中学。',
  'primary-school': '搭一栋只有一层、占 3～9 格的楼，紧挨着路，旁边留 4 格以上空草地，并用栅栏围起来：它会成为小学。',
};

/** A school without skills; `build` follows from the kind (a university also gets `tip`, how to make it look like this one). */
export function school(
  kind: 'university' | 'high-school' | 'primary-school',
  id: string,
  name: string,
  short: string,
  en: string,
  icon: string,
  motto: string,
  color: string,
): SchoolBase {
  return { id, name, short, en, icon, uni: kind === 'university', motto, color, kind, build: BUILD[kind] };
}
