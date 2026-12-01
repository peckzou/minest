import { EN_ACTIVITIES } from './i18n-en-data/activities.js';
import { EN_SCHOOL_BUILDS, EN_SCHOOL_MOTTOS } from './i18n-en-data/schools.js';
import { EN_SKILLS_A } from './i18n-en-data/skills-a.js';
import { EN_SKILLS_K12_HUMAN } from './i18n-en-data/skills-k12-human.js';
import { EN_SKILLS_K12_LIFE } from './i18n-en-data/skills-k12-life.js';
import { EN_SKILLS_K12_STEM } from './i18n-en-data/skills-k12-stem.js';
import { EN_SKILLS_STRANDS } from './i18n-en-data/skills-strands.js';
import { EN_SKILLS_STRANDS_B } from './i18n-en-data/skills-strands-b.js';
import { EN_SKILLS_UNI_HUMAN } from './i18n-en-data/skills-uni-human.js';
import { EN_SKILLS_UNI_LIFE } from './i18n-en-data/skills-uni-life.js';
import { EN_SKILLS_UNI_STEM } from './i18n-en-data/skills-uni-stem.js';
import { EN_SKILLS_US } from './i18n-en-data/skills-us.js';
const DICT = Object.assign(Object.create(null), EN_SKILLS_A, EN_SKILLS_K12_HUMAN, EN_SKILLS_K12_STEM, EN_SKILLS_K12_LIFE, EN_SKILLS_UNI_STEM, EN_SKILLS_UNI_HUMAN, EN_SKILLS_UNI_LIFE, EN_SKILLS_US, EN_SKILLS_STRANDS, EN_SKILLS_STRANDS_B, EN_ACTIVITIES, EN_SCHOOL_MOTTOS, EN_SCHOOL_BUILDS);
export const hasEn = (text)=>text in DICT;
export function tr(text, lang) {
    return lang === 'en' && text in DICT ? DICT[text] : text;
}
let current = 'zh';
export function setActLang(lang) {
    current = lang === 'en' ? 'en' : 'zh';
}
export const getActLang = ()=>current;
export const T = (text)=>tr(text, current);
export const L = (zh, en)=>current === 'en' ? en : zh;
