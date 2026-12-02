// English for the School City's Chinese text (minest; not part of upstream Little City). Pure: no DOM, so Node tests load it.
//
// The skills and the activity kinds are written in Chinese. `tr(text, lang)` gives the English of an exact Chinese string
// when `lang` is 'en' and the string has an entry, and the text itself otherwise. The entries are in ./i18n-en-data, one file
// per group of sources. A text with numbers or names in it is not an entry: the code that builds it picks its words with
// `L(zh, en)`.
//
// The activities draw through one place (ui/school/activities/ink.ts), which does not know whose text it draws. So the
// language of the activities on screen is kept here, set by mountScene from ctx.lang, and `T(text)` and `L(zh, en)` follow it.

import { EN_ACTIVITIES } from './i18n-en-data/activities';
import { EN_SCHOOL_BUILDS, EN_SCHOOL_MOTTOS } from './i18n-en-data/schools';
import { EN_SKILLS_A } from './i18n-en-data/skills-a';
import { EN_SKILLS_K12_HUMAN } from './i18n-en-data/skills-k12-human';
import { EN_SKILLS_K12_LIFE } from './i18n-en-data/skills-k12-life';
import { EN_SKILLS_K12_STEM } from './i18n-en-data/skills-k12-stem';
import { EN_SKILLS_STRANDS } from './i18n-en-data/skills-strands';
import { EN_SKILLS_STRANDS_B } from './i18n-en-data/skills-strands-b';
import { EN_SKILLS_UNI_HUMAN } from './i18n-en-data/skills-uni-human';
import { EN_SKILLS_UNI_LIFE } from './i18n-en-data/skills-uni-life';
import { EN_SKILLS_UNI_STEM } from './i18n-en-data/skills-uni-stem';
import { EN_SKILLS_US } from './i18n-en-data/skills-us';

export type ActLang = 'zh' | 'en';

/** Exact Chinese string to English. No prototype, so a key such as "constructor" is not found by accident. */
const DICT: Record<string, string> = Object.assign(
  Object.create(null) as Record<string, string>,
  EN_SKILLS_A,
  EN_SKILLS_K12_HUMAN,
  EN_SKILLS_K12_STEM,
  EN_SKILLS_K12_LIFE,
  EN_SKILLS_UNI_STEM,
  EN_SKILLS_UNI_HUMAN,
  EN_SKILLS_UNI_LIFE,
  EN_SKILLS_US,
  EN_SKILLS_STRANDS,
  EN_SKILLS_STRANDS_B,
  EN_ACTIVITIES,
  EN_SCHOOL_MOTTOS,
  EN_SCHOOL_BUILDS,
);

/** Is there an English text for this Chinese string? */
export const hasEn = (text: string): boolean => text in DICT;

/** The English of `text` when `lang` is 'en' and it has an entry; otherwise `text` as it is. */
export function tr(text: string, lang: string): string {
  return lang === 'en' && text in DICT ? DICT[text]! : text;
}

let current: ActLang = 'zh';

/** Sets the language of the activities on screen (mountScene does it, from ctx.lang). */
export function setActLang(lang: ActLang): void {
  current = lang === 'en' ? 'en' : 'zh';
}

export const getActLang = (): ActLang => current;

/** `tr` in the language of the activities on screen. */
export const T = (text: string): string => tr(text, current);

/** For a text with numbers or names in it: the Chinese or the English one, as the activities on screen speak. */
export const L = (zh: string, en: string): string => (current === 'en' ? en : zh);
