import { EXTRAS_SKILLS } from './extras.js';
import { UNI_A_SKILLS } from './uni-a.js';
const GROUPS = [
    UNI_A_SKILLS,
    EXTRAS_SKILLS
];
export const SKILLS_BY_SCHOOL = (()=>{
    const out = {};
    for (const group of GROUPS){
        for (const [school, skills] of Object.entries(group))(out[school] ??= []).push(...skills);
    }
    return out;
})();
