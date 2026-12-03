export const JOURNEY_KEY = 'lc:school:journey:v1';
export const MAX_EVENTS = 6000;
export const emptyJourney = ()=>({
        v: 1,
        next: 1,
        events: []
    });
const TYPES = new Set([
    'skill.open',
    'hint.open',
    'activity.miss',
    'activity.win',
    'reflect',
    'transfer.attempt',
    'place.find',
    'school.visit'
]);
export function readJourney(store) {
    try {
        const v = JSON.parse(store?.getItem(JOURNEY_KEY) ?? 'null');
        if (!v || v.v !== 1 || !Array.isArray(v.events)) return emptyJourney();
        const events = v.events.filter((e)=>!!e && typeof e === 'object' && typeof e.id === 'number' && typeof e.t === 'number' && TYPES.has(e.type));
        const next = Math.max(typeof v.next === 'number' ? v.next : 1, ...events.map((e)=>e.id + 1), 1);
        return {
            v: 1,
            next,
            events
        };
    } catch  {
        return emptyJourney();
    }
}
export function writeJourney(store, j) {
    try {
        store?.setItem(JOURNEY_KEY, JSON.stringify(j));
    } catch  {}
}
export function record(j, type, fields = {}, now = Date.now()) {
    const e = {
        id: j.next++,
        t: now,
        type,
        ...fields
    };
    j.events.push(e);
    if (j.events.length > MAX_EVENTS) j.events.splice(0, j.events.length - MAX_EVENTS);
    return e;
}
function sinceOpen(j, skill) {
    let i = j.events.length - 1;
    while(i >= 0 && !(j.events[i].type === 'skill.open' && j.events[i].skill === skill))i--;
    return j.events.slice(i + 1).filter((e)=>e.skill === skill);
}
export function recordWin(j, skill, school, kind, now = Date.now()) {
    const tryEvents = sinceOpen(j, skill);
    const misses = tryEvents.filter((e)=>e.type === 'activity.miss').length;
    const hinted = tryEvents.some((e)=>e.type === 'hint.open');
    return record(j, 'activity.win', {
        skill,
        school,
        data: {
            firstTry: misses === 0,
            hinted,
            misses,
            kind
        }
    }, now);
}
export const ABILITIES = [
    'observe',
    'concept',
    'reason',
    'critical',
    'reflect',
    'apply'
];
export const ABILITY_INFO = {
    observe: {
        zh: '观察',
        en: 'Observation',
        icon: '👀',
        color: '#3f86b5',
        what: {
            zh: '没看提示，从画面里看出了规律',
            en: 'Saw the rule in the scene, without the hint'
        }
    },
    concept: {
        zh: '概念理解',
        en: 'Concepts',
        icon: '🧩',
        color: '#8b5cb8',
        what: {
            zh: '把一个概念弄懂到能自己用',
            en: 'Understood a concept well enough to use it alone'
        }
    },
    reason: {
        zh: '逻辑推理',
        en: 'Reasoning',
        icon: '🧠',
        color: '#d0703a',
        what: {
            zh: '想清楚了再动手，一次做对',
            en: 'Thought it through and got it right first time'
        }
    },
    critical: {
        zh: '批判性思考',
        en: 'Critical thinking',
        icon: '🔍',
        color: '#c24a5b',
        what: {
            zh: '错了以后改变做法，最后做到',
            en: 'Changed the approach after a wrong try, and got there'
        }
    },
    reflect: {
        zh: '反思',
        en: 'Reflection',
        icon: '🪞',
        color: '#4b9a6b',
        what: {
            zh: '用自己的话说出是怎么做到的',
            en: 'Said in own words how it was done'
        }
    },
    apply: {
        zh: '应用迁移',
        en: 'Application',
        icon: '🚀',
        color: '#c99a1d',
        what: {
            zh: '把学会的方法用到了新地方',
            en: 'Used what was learned somewhere new'
        }
    }
};
export const LEVELS = [
    {
        zh: '还没有证据',
        en: 'No evidence yet'
    },
    {
        zh: '萌芽',
        en: 'Sprouting'
    },
    {
        zh: '形成中',
        en: 'Forming'
    },
    {
        zh: '稳定',
        en: 'Steady'
    },
    {
        zh: '能迁移',
        en: 'Transferable'
    }
];
const NEEDS = [
    [
        1,
        1
    ],
    [
        3,
        1
    ],
    [
        6,
        2
    ],
    [
        10,
        3
    ]
];
function levelOf(ev, anyApply) {
    const schools = new Set(ev.map((e)=>e.school ?? '')).size;
    let level = 0;
    NEEDS.forEach(([n, s], i)=>{
        if (ev.length >= n && schools >= s && (i < 3 || anyApply)) level = i + 1;
    });
    return level;
}
export function evidenceOf(j) {
    const out = [];
    const conceptAt = new Map();
    const kindsWonClean = new Map();
    const add = (ability, e, why)=>{
        out.push({
            ability,
            event: e.id,
            t: e.t,
            skill: e.skill,
            school: e.school,
            why
        });
    };
    for (const e of j.events){
        if (e.type === 'activity.win' && e.skill) {
            const d = e.data ?? {};
            const hinted = d.hinted === true;
            const misses = typeof d.misses === 'number' ? d.misses : 0;
            if (!hinted) add('observe', e, 'noHint');
            if (!hinted && misses === 0) add('reason', e, 'firstTry');
            if (misses > 0) add('critical', e, 'revised');
            const lv = hinted ? 2 : 3;
            if (lv === 3 && (conceptAt.get(e.skill) ?? 0) < 3) add('concept', e, 'ownConcept');
            conceptAt.set(e.skill, Math.max(conceptAt.get(e.skill) ?? 0, lv));
            const kind = typeof d.kind === 'string' ? d.kind : '';
            if (kind && !hinted) {
                const seen = kindsWonClean.get(kind) ?? new Set();
                if (seen.size > 0 && e.school && !seen.has(e.school) && misses === 0) add('apply', e, 'sameKindNew');
                if (e.school) seen.add(e.school);
                kindsWonClean.set(kind, seen);
            }
        } else if (e.type === 'reflect') {
            const text = typeof e.data?.text === 'string' ? e.data.text.trim() : '';
            if ([
                ...text
            ].length >= 4) add('reflect', e, 'wrote');
        } else if (e.type === 'transfer.attempt' && e.data?.ok === true) {
            add('apply', e, 'transfer');
        }
    }
    return out;
}
export function abilities(j) {
    const ev = evidenceOf(j);
    const anyApply = ev.some((e)=>e.ability === 'apply');
    return ABILITIES.map((a)=>{
        const mine = ev.filter((e)=>e.ability === a);
        return {
            ability: a,
            level: levelOf(mine, anyApply),
            evidence: mine,
            schools: new Set(mine.map((e)=>e.school ?? '')).size
        };
    });
}
export const CONCEPT_LEVELS = [
    {
        zh: '还没接触',
        en: 'Not met'
    },
    {
        zh: '见过',
        en: 'Seen'
    },
    {
        zh: '看提示做到',
        en: 'Done with the hint'
    },
    {
        zh: '自己做到',
        en: 'Done alone'
    },
    {
        zh: '能用到新地方',
        en: 'Used somewhere new'
    }
];
export function conceptLevels(j) {
    const out = new Map();
    const up = (skill, lv)=>{
        out.set(skill, Math.max(out.get(skill) ?? 0, lv));
    };
    const kindSkills = new Map();
    for (const e of j.events){
        if (!e.skill) continue;
        if (e.type === 'skill.open') up(e.skill, 1);
        else if (e.type === 'activity.win') {
            const alone = e.data?.hinted !== true;
            up(e.skill, alone ? 3 : 2);
            const kind = typeof e.data?.kind === 'string' ? e.data.kind : '';
            if (alone && kind) {
                const list = kindSkills.get(kind) ?? [];
                for (const s of list)if (s !== e.skill && (out.get(s) ?? 0) >= 3) up(s, 4);
                if (!list.includes(e.skill)) list.push(e.skill);
                kindSkills.set(kind, list);
            }
        } else if (e.type === 'transfer.attempt' && e.data?.ok === true) up(e.skill, 4);
    }
    return out;
}
export const MILESTONE_INFO = {
    firstOpen: {
        zh: '第一次走进课堂',
        en: 'First lesson opened',
        icon: '🚪'
    },
    firstWin: {
        zh: '第一次做到',
        en: 'First activity done',
        icon: '⭐'
    },
    firstMiss: {
        zh: '第一次做错',
        en: 'First wrong try',
        icon: '💥'
    },
    firstRevise: {
        zh: '第一次改正后做到',
        en: 'First fix after a wrong try',
        icon: '🔁'
    },
    firstAlone: {
        zh: '第一次不看提示做到',
        en: 'First done without the hint',
        icon: '👀'
    },
    firstReflect: {
        zh: '第一次写下反思',
        en: 'First reflection written',
        icon: '🪞'
    },
    firstApply: {
        zh: '第一次用到新地方',
        en: 'First used somewhere new',
        icon: '🚀'
    },
    firstPlace: {
        zh: '第一次发现城里的地方',
        en: 'First Place found',
        icon: '🗺'
    }
};
export function milestones(j) {
    const got = new Map();
    const hit = (key, e)=>{
        if (!got.has(key)) got.set(key, {
            key,
            event: e.id,
            t: e.t,
            skill: e.skill,
            school: e.school
        });
    };
    const ev = evidenceOf(j);
    const applyAt = new Set(ev.filter((x)=>x.ability === 'apply').map((x)=>x.event));
    const reflectAt = new Set(ev.filter((x)=>x.ability === 'reflect').map((x)=>x.event));
    for (const e of j.events){
        if (e.type === 'skill.open') hit('firstOpen', e);
        else if (e.type === 'activity.miss') hit('firstMiss', e);
        else if (e.type === 'activity.win') {
            hit('firstWin', e);
            if (e.data?.misses > 0) hit('firstRevise', e);
            if (e.data?.hinted !== true) hit('firstAlone', e);
        } else if (e.type === 'place.find') hit('firstPlace', e);
        if (reflectAt.has(e.id)) hit('firstReflect', e);
        if (applyAt.has(e.id)) hit('firstApply', e);
    }
    return [
        ...got.values()
    ].sort((a, b)=>a.event - b.event);
}
export function replay(j) {
    const frames = [];
    const part = emptyJourney();
    const done = new Set();
    let last = '';
    for (const e of j.events){
        part.events.push(e);
        if (e.type === 'activity.win' && e.skill) done.add(e.skill);
        if (e.type !== 'activity.win' && e.type !== 'reflect' && e.type !== 'transfer.attempt' && e.type !== 'place.find') continue;
        const levels = Object.fromEntries(abilities(part).map((a)=>[
                a.ability,
                a.level
            ]));
        const concepts = [
            ...conceptLevels(part).values()
        ].filter((v)=>v >= 3).length;
        const key = JSON.stringify([
            done.size,
            levels,
            concepts
        ]);
        if (key === last) continue;
        last = key;
        frames.push({
            event: e.id,
            t: e.t,
            type: e.type,
            skill: e.skill,
            done: done.size,
            levels,
            concepts
        });
    }
    return frames;
}
export function tryOf(j, skill) {
    const ev = sinceOpen(j, skill);
    return {
        misses: ev.filter((e)=>e.type === 'activity.miss').length,
        hinted: ev.some((e)=>e.type === 'hint.open')
    };
}
