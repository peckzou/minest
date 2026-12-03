import { JOURNEY_KEY, MAX_EVENTS, readJourney, writeJourney } from './journey.js';
import { CHARACTER_KEY, cleanCharacter } from './character.js';
import { PLACES_KEY } from './places.js';
export const SCHOOL_PROGRESS_KEY = 'lc:school:v2';
export const SYNC_META_KEY = 'lc:school:sync:v1';
export const BUNDLE_LIMIT = 60000;
const TYPES = [
    'skill.open',
    'hint.open',
    'activity.miss',
    'activity.win',
    'reflect',
    'transfer.attempt',
    'place.find',
    'school.visit'
];
export const emptyBundle = ()=>({
        v: 1,
        j: [],
        p: {},
        f: [],
        c: null,
        ct: 0
    });
const keyOf = (e)=>`${e[0]}|${e[1]}|${e[2]}|${e[3]}`;
function eventsOf(j) {
    const opened = new Set();
    const out = [];
    for (const e of j.events){
        const ti = TYPES.indexOf(e.type);
        if (ti < 0) continue;
        if (e.type === 'hint.open') continue;
        if (e.type === 'skill.open') {
            if (!e.skill || opened.has(e.skill)) continue;
            opened.add(e.skill);
        }
        out.push(e.data && Object.keys(e.data).length ? [
            e.t,
            ti,
            e.skill ?? '',
            e.school ?? '',
            e.data
        ] : [
            e.t,
            ti,
            e.skill ?? '',
            e.school ?? ''
        ]);
    }
    return out;
}
function cleanData(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
    const out = {};
    for (const [k, x] of Object.entries(v).slice(0, 12)){
        if (typeof x === 'string') out[k.slice(0, 24)] = x.slice(0, 600);
        else if (typeof x === 'boolean' || typeof x === 'number' && Number.isFinite(x)) out[k.slice(0, 24)] = x;
    }
    return Object.keys(out).length ? out : undefined;
}
function cleanEvents(v) {
    if (!Array.isArray(v)) return [];
    const out = [];
    for (const e of v){
        if (!Array.isArray(e) || typeof e[0] !== 'number' || !Number.isFinite(e[0]) || typeof e[1] !== 'number' || !TYPES[e[1]]) continue;
        const skill = typeof e[2] === 'string' ? e[2].slice(0, 80) : '';
        const school = typeof e[3] === 'string' ? e[3].slice(0, 80) : '';
        const data = cleanData(e[4]);
        out.push(data ? [
            e[0],
            e[1],
            skill,
            school,
            data
        ] : [
            e[0],
            e[1],
            skill,
            school
        ]);
    }
    return out;
}
export function readBundle(v) {
    try {
        const o = typeof v === 'string' ? JSON.parse(v) : v;
        if (!o || typeof o !== 'object' || o.v !== 1) return emptyBundle();
        const p = {};
        for (const [id, r] of Object.entries(o.p && typeof o.p === 'object' ? o.p : {}).slice(0, 2000)){
            if (!r || typeof r !== 'object' || id.length > 80) continue;
            const tries = typeof r.tries === 'number' && Number.isInteger(r.tries) && r.tries >= 0 ? r.tries : 0;
            p[id] = {
                done: r.done === true,
                tries
            };
        }
        return {
            v: 1,
            j: cleanEvents(o.j),
            p,
            f: Array.isArray(o.f) ? o.f.filter((x)=>typeof x === 'string').slice(0, 500) : [],
            c: o.c ? cleanCharacter(o.c) : null,
            ct: typeof o.ct === 'number' && Number.isFinite(o.ct) ? o.ct : 0
        };
    } catch  {
        return emptyBundle();
    }
}
export function mergeBundles(a, b) {
    const seen = new Map();
    for (const e of [
        ...a.j,
        ...b.j
    ])if (!seen.has(keyOf(e))) seen.set(keyOf(e), e);
    const j = [
        ...seen.values()
    ].sort((x, y)=>x[0] - y[0] || x[1] - y[1]);
    const p = {};
    for (const src of [
        a.p,
        b.p
    ]){
        for (const [id, r] of Object.entries(src)){
            const was = p[id];
            p[id] = was ? {
                done: was.done || r.done,
                tries: Math.max(was.tries, r.tries)
            } : {
                ...r
            };
        }
    }
    const newer = b.ct > a.ct ? b : a;
    return {
        v: 1,
        j,
        p,
        f: [
            ...new Set([
                ...a.f,
                ...b.f
            ])
        ].sort(),
        c: newer.c ?? a.c ?? b.c,
        ct: Math.max(a.ct, b.ct)
    };
}
export function encodeBundle(b, limit = BUNDLE_LIMIT) {
    let j = b.j.slice(-MAX_EVENTS);
    let s = JSON.stringify({
        ...b,
        j
    });
    const drop = (type)=>{
        const i = j.findIndex((e)=>e[1] === type);
        if (i < 0) return false;
        j = [
            ...j.slice(0, i),
            ...j.slice(i + 1)
        ];
        return true;
    };
    const MISS = TYPES.indexOf('activity.miss'), VISIT = TYPES.indexOf('school.visit');
    while(s.length > limit && j.length){
        const n = Math.max(1, Math.ceil((s.length - limit) / s.length * j.length));
        for(let k = 0; k < n && j.length; k++)if (!drop(MISS) && !drop(VISIT)) j = j.slice(1);
        s = JSON.stringify({
            ...b,
            j
        });
    }
    return s;
}
function readMeta(store) {
    try {
        const m = JSON.parse(store?.getItem(SYNC_META_KEY) ?? 'null');
        return {
            ct: typeof m?.ct === 'number' ? m.ct : 0,
            cs: typeof m?.cs === 'string' ? m.cs : ''
        };
    } catch  {
        return {
            ct: 0,
            cs: ''
        };
    }
}
function writeMeta(store, m) {
    try {
        store?.setItem(SYNC_META_KEY, JSON.stringify(m));
    } catch  {}
}
function readJson(store, key, fallback) {
    try {
        const v = JSON.parse(store?.getItem(key) ?? 'null');
        return v ?? fallback;
    } catch  {
        return fallback;
    }
}
export function snapshot(store, answers = store, now = Date.now()) {
    const meta = readMeta(store);
    const raw = store?.getItem(CHARACTER_KEY) ?? '';
    let ct = meta.ct;
    if (raw && raw !== meta.cs) {
        ct = now;
        writeMeta(store, {
            ct,
            cs: raw
        });
    }
    const c = raw ? cleanCharacter(readJson(store, CHARACTER_KEY, null)) : null;
    const p = readBundle({
        v: 1,
        p: readJson(answers, SCHOOL_PROGRESS_KEY, {})
    }).p;
    const f = readJson(store, PLACES_KEY, []).filter((x)=>typeof x === 'string');
    return {
        v: 1,
        j: eventsOf(readJourney(store)),
        p,
        f,
        c,
        ct
    };
}
export function applyBundle(store, b, answers = store) {
    const j = readJourney(store);
    const have = new Set(eventsOf({
        v: 1,
        next: 0,
        events: j.events
    }).map(keyOf));
    for (const e of j.events)have.add(keyOf([
        e.t,
        TYPES.indexOf(e.type),
        e.skill ?? '',
        e.school ?? ''
    ]));
    const add = [];
    for (const e of b.j){
        if (have.has(keyOf(e))) continue;
        const ev = {
            id: 0,
            t: e[0],
            type: TYPES[e[1]],
            ...e[2] ? {
                skill: e[2]
            } : {},
            ...e[3] ? {
                school: e[3]
            } : {},
            ...e[4] ? {
                data: e[4]
            } : {}
        };
        add.push(ev);
    }
    if (add.length) {
        const events = [
            ...j.events,
            ...add
        ].sort((x, y)=>x.t - y.t);
        let id = 1;
        for (const e of events)e.id = id++;
        writeJourney(store, {
            v: 1,
            next: id,
            events: events.slice(-MAX_EVENTS)
        });
    }
    try {
        const p = JSON.stringify(b.p);
        if (answers?.getItem(SCHOOL_PROGRESS_KEY) !== p) answers?.setItem(SCHOOL_PROGRESS_KEY, p);
        store?.setItem(PLACES_KEY, JSON.stringify(b.f));
        if (b.c) {
            const raw = JSON.stringify(b.c);
            if (store?.getItem(CHARACTER_KEY) !== raw) store?.setItem(CHARACTER_KEY, raw);
            writeMeta(store, {
                ct: b.ct,
                cs: raw
            });
        }
    } catch  {}
}
export { JOURNEY_KEY };
