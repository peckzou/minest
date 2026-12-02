import { ENTRIES } from './entries.js';
import { holds, propsOf } from './proof.js';
export const BUILDING_GROUPS = new Set([
    'my-world',
    'schools',
    'houses',
    'towers',
    'stone',
    'bridges',
    'waterfront',
    'green',
    'town',
    'play'
]);
export const COLLECTION = ENTRIES.filter((e)=>BUILDING_GROUPS.has(e.group));
const ids = new Set(COLLECTION.map((e)=>e.id));
export const collectable = (id)=>ids.has(id);
const byRole = new Map();
for (const e of COLLECTION){
    if (!('role' in e.proof)) continue;
    const list = byRole.get(e.proof.role) ?? [];
    list.push(e);
    byRole.set(e.proof.role, list);
}
const DRESSED = COLLECTION.filter((e)=>'prop' in e.proof || 'actor' in e.proof);
export function madeByEdit(before, after) {
    const out = [];
    const seen = new Set();
    for (const [structure, { role }] of after.roles){
        const entries = byRole.get(role);
        if (!entries || before.roles.get(structure)?.role === role) continue;
        for (const entry of entries){
            if (seen.has(entry.id)) continue;
            seen.add(entry.id);
            out.push({
                entry,
                structure
            });
        }
    }
    return out;
}
export const dressingFacts = (d)=>propsOf(d);
export function madeInDressing(before, after) {
    const town = (props)=>({
            roles: new Set(),
            autoKinds: new Set(),
            props
        });
    const was = town(before), now = town(after);
    return DRESSED.filter((e)=>holds(e.proof, now) === true && holds(e.proof, was) !== true);
}
export function readRecord(raw) {
    if (!raw) return [];
    try {
        const v = JSON.parse(raw);
        const built = v?.built;
        if (!Array.isArray(built)) return [];
        return [
            ...new Set(built.filter((x)=>typeof x === 'string' && /^[a-z][a-z0-9-]*$/.test(x)))
        ];
    } catch  {
        return [];
    }
}
export function writeRecord(built) {
    return JSON.stringify({
        v: 1,
        built: [
            ...built
        ]
    });
}
export function progress(built) {
    return {
        got: COLLECTION.filter((e)=>built.has(e.id)).length,
        all: COLLECTION.length
    };
}
