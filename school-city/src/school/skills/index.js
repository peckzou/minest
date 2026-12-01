import { EARLY_SKILLS } from './early.js';
import { EXTRAS_SKILLS } from './extras.js';
import { K12_HUMAN_SKILLS } from './k12-human.js';
import { K12_LIFE_SKILLS } from './k12-life.js';
import { K12_STEM_SKILLS } from './k12-stem.js';
import { STRANDS_SKILLS } from './strands.js';
import { STRANDS_B_SKILLS } from './strands-b.js';
import { UNI_A_SKILLS } from './uni-a.js';
import { UNI_HUMAN_SKILLS } from './uni-human.js';
import { UNI_LIFE_SKILLS } from './uni-life.js';
import { UNI_STEM_SKILLS } from './uni-stem.js';
import { US_SKILLS } from './us.js';
const GROUPS = [
    UNI_A_SKILLS,
    EXTRAS_SKILLS,
    UNI_STEM_SKILLS,
    K12_STEM_SKILLS,
    UNI_LIFE_SKILLS,
    K12_LIFE_SKILLS,
    UNI_HUMAN_SKILLS,
    K12_HUMAN_SKILLS,
    EARLY_SKILLS,
    US_SKILLS,
    STRANDS_SKILLS,
    STRANDS_B_SKILLS
];
export const SKILLS_BY_SCHOOL = (()=>{
    const out = {};
    for (const group of GROUPS){
        for (const [school, skills] of Object.entries(group))(out[school] ??= []).push(...skills);
    }
    return out;
})();
