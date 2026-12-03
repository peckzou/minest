import { DOMAINS, FRAMEWORK, GRADE_BANDS, STRANDS, frameworkOf } from './framework.js';
import { SCHOOLS } from './schools.js';
const KIND_ORDER = [
    'kindergarten',
    'primary-school',
    'high-school',
    'university'
];
const kindRank = (s)=>{
    const i = KIND_ORDER.indexOf(s.kind);
    return i < 0 ? 1.5 : i;
};
export const ALL_SKILLS = SCHOOLS.flatMap((school)=>school.skills.map((skill)=>({
            skill,
            school
        })));
const BY_ID = new Map(ALL_SKILLS.map((x)=>[
        x.skill.id,
        x
    ]));
export const skillById = (id)=>BY_ID.get(id);
export function ladder(strand) {
    return FRAMEWORK.filter((e)=>e.strand === strand).map((entry, i)=>({
            entry,
            i,
            at: BY_ID.get(entry.skillId)
        })).filter((x)=>!!x.at).sort((a, b)=>GRADE_BANDS.indexOf(a.entry.gradeBand) - GRADE_BANDS.indexOf(b.entry.gradeBand) || kindRank(a.at.school) - kindRank(b.at.school) || a.i - b.i).map((x)=>({
            skill: x.at.skill,
            school: x.at.school,
            entry: x.entry
        }));
}
export const strandsOf = (d)=>STRANDS.filter((s)=>s.domain === d && FRAMEWORK.some((e)=>e.strand === s.id)).map((s)=>s.id);
export function neighbours(skillId) {
    const e = frameworkOf(skillId);
    if (!e) return {
        prev: null,
        next: null,
        at: -1,
        of: 0
    };
    const l = ladder(e.strand);
    const i = l.findIndex((r)=>r.skill.id === skillId);
    return {
        prev: l[i - 1] ?? null,
        next: l[i + 1] ?? null,
        at: i,
        of: l.length
    };
}
export const MAX_STARS = 3;
export function starsAll(j) {
    const out = new Map();
    for (const e of j.events){
        if (e.type !== 'activity.win' || !e.skill) continue;
        const alone = e.data?.hinted !== true;
        const first = e.data?.misses === 0 || e.data?.firstTry === true;
        const s = alone && first ? 3 : alone ? 2 : 1;
        if (s > (out.get(e.skill) ?? 0)) out.set(e.skill, s);
    }
    return out;
}
export function starsOf(stars, skillId, learned) {
    return Math.max(stars.get(skillId) ?? 0, learned ? 1 : 0);
}
export function nextRung(l, star) {
    return l.find((r)=>star(r.skill.id) === 0) ?? l.find((r)=>star(r.skill.id) < MAX_STARS) ?? null;
}
const tally = (ids, star)=>({
        stars: ids.reduce((n, id)=>n + star(id), 0),
        max: ids.length * MAX_STARS,
        done: ids.filter((id)=>star(id) > 0).length,
        total: ids.length
    });
export const strandTally = (s, star)=>tally(FRAMEWORK.filter((e)=>e.strand === s).map((e)=>e.skillId), star);
export const domainTally = (d, star)=>tally(FRAMEWORK.filter((e)=>e.domain === d).map((e)=>e.skillId), star);
export const allTally = (star)=>tally(ALL_SKILLS.map((x)=>x.skill.id), star);
export const bandTally = (b, star)=>tally(FRAMEWORK.filter((e)=>e.gradeBand === b).map((e)=>e.skillId), star);
export const DOMAIN_IDS = DOMAINS.map((d)=>d.id);
export function visited(j) {
    const out = new Set();
    for (const e of j.events)if (e.type === 'school.visit' && e.school) out.add(e.school);
    return out;
}
