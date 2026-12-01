import { SCHOOLS } from '../../school/schools.js';
export const SCHOOL_KEY = 'lc:school';
export function readAnswers(storage) {
    try {
        const v = JSON.parse(storage?.getItem(SCHOOL_KEY) ?? '{}');
        if (typeof v !== 'object' || v === null || Array.isArray(v)) return {};
        const out = {};
        for (const [id, list] of Object.entries(v)){
            if (Array.isArray(list)) out[id] = list.map((x)=>typeof x === 'number' && Number.isInteger(x) ? x : null);
        }
        return out;
    } catch  {
        return {};
    }
}
export function writeAnswers(storage, answers) {
    try {
        storage?.setItem(SCHOOL_KEY, JSON.stringify(answers));
    } catch  {}
}
export function answer(answers, skill, question, choice) {
    const q = skill.quiz[question];
    if (!q || !Number.isInteger(choice) || choice < 0 || choice >= q.options.length) return false;
    const list = answers[skill.id] ??= skill.quiz.map(()=>null);
    list[question] = choice;
    return choice === q.a;
}
export function isRight(answers, skill, question) {
    return answers[skill.id]?.[question] === skill.quiz[question]?.a;
}
export function learned(answers, skill) {
    return skill.quiz.every((_, i)=>isRight(answers, skill, i));
}
export function schoolProgress(answers, school) {
    return {
        done: school.skills.filter((k)=>learned(answers, k)).length,
        total: school.skills.length
    };
}
export function totalProgress(answers) {
    let done = 0, total = 0;
    for (const s of SCHOOLS){
        const p = schoolProgress(answers, s);
        done += p.done;
        total += p.total;
    }
    return {
        done,
        total
    };
}
