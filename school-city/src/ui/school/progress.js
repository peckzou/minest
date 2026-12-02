import { deriveGear, learnerOf, masteryOf, scoreOf } from '../../school/gear.js';
import { SCHOOLS } from '../../school/schools.js';
export const SCHOOL_KEY = 'lc:school:v2';
export function readProgress(storage) {
    try {
        const v = JSON.parse(storage?.getItem(SCHOOL_KEY) ?? '{}');
        if (typeof v !== 'object' || v === null || Array.isArray(v)) return {};
        const out = {};
        for (const [id, rec] of Object.entries(v)){
            if (typeof rec !== 'object' || rec === null) continue;
            const r = rec;
            const tries = typeof r.tries === 'number' && Number.isInteger(r.tries) && r.tries >= 0 ? r.tries : 0;
            out[id] = {
                done: r.done === true,
                tries
            };
        }
        return out;
    } catch  {
        return {};
    }
}
export function writeProgress(storage, progress) {
    try {
        storage?.setItem(SCHOOL_KEY, JSON.stringify(progress));
    } catch  {}
}
export function markDone(progress, skill) {
    const rec = progress[skill.id] ??= {
        done: false,
        tries: 0
    };
    rec.done = true;
}
export function recordMiss(progress, skill) {
    const rec = progress[skill.id] ??= {
        done: false,
        tries: 0
    };
    rec.tries++;
}
export function learned(progress, skill) {
    return progress[skill.id]?.done === true;
}
export function schoolProgress(progress, school) {
    return {
        done: school.skills.filter((k)=>learned(progress, k)).length,
        total: school.skills.length
    };
}
export function totalProgress(progress) {
    let done = 0, total = 0;
    for (const s of SCHOOLS){
        const p = schoolProgress(progress, s);
        done += p.done;
        total += p.total;
    }
    return {
        done,
        total
    };
}
let bonusSource = ()=>0;
export function setBonusXpSource(source) {
    bonusSource = source;
}
const bonusXpNow = ()=>bonusSource();
export function learnerOfProgress(progress, bonusXp = bonusXpNow()) {
    return learnerOf(progress, undefined, bonusXp);
}
export function gearForSkill(skill) {
    return deriveGear(skill);
}
export function strandMastery(progress, strand) {
    return masteryOf(strand, progress);
}
export function learnOutcome(progress, skill, bonusXp = bonusXpNow()) {
    const was = progress[skill.id]?.done === true;
    const before = learnerOf(progress, undefined, bonusXp);
    const setsBefore = new Set(before.bonuses.map((b)=>b.strand));
    const trial = {
        ...progress,
        [skill.id]: {
            done: true,
            tries: progress[skill.id]?.tries ?? 0
        }
    };
    const after = learnerOf(trial, undefined, bonusXp);
    return {
        gear: deriveGear(skill),
        before: before.level,
        after: was ? before.level : after.level,
        newSets: was ? [] : after.bonuses.filter((b)=>!setsBefore.has(b.strand)),
        fresh: !was
    };
}
export function schoolMastery(progress, school) {
    let learnedCount = 0, tries = 0;
    for (const k of school.skills){
        const r = progress[k.id];
        if (r?.done === true) learnedCount++;
        if (r) tries += r.tries;
    }
    return scoreOf(learnedCount, school.skills.length, tries);
}
