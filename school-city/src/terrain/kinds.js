import { hash } from '../core/rand.js';
import { generateTerrain } from './terrain.js';
import { generateIsland2, rollCharacter } from './terrain2.js';
export const ISLAND_KINDS = [
    'plains',
    'hills',
    'mountain',
    'valley',
    'islands'
];
export const ISLAND_KIND_NAMES = {
    plains: 'Plains',
    hills: 'Hills',
    mountain: 'Mountain',
    valley: 'River valley',
    islands: 'Islands'
};
export function highest(isl) {
    let top = 0;
    for(let i = 0; i < isl.terrain.height.length; i++)top = Math.max(top, isl.terrain.height[i]);
    return top;
}
export function islandKindOf(isl) {
    if (isl.fellBack) return null;
    if (isl.character === 'steep') return highest(isl) >= 7 ? 'mountain' : null;
    if (isl.character === 'archipelago') return 'islands';
    if (isl.through > 0) return 'valley';
    if (isl.character === 'gentle') return isl.rivers === 0 ? 'plains' : null;
    return highest(isl) >= 5 ? 'hills' : null;
}
const LIKELY = {
    plains: (r)=>r.character === 'gentle' && r.rivers === 0,
    hills: (r)=>r.character === 'hilly' && !r.through,
    mountain: (r)=>r.character === 'steep',
    valley: (r)=>(r.character === 'gentle' || r.character === 'hilly') && r.through,
    islands: (r)=>r.character === 'archipelago'
};
export const SEARCH_BUDGET = {
    draws: 4000,
    islands: 40
};
export function island2(seed) {
    return generateIsland2(seed, (s)=>generateTerrain(s, 1));
}
export function candidate(start, salt, n) {
    return hash(start, 'kind-search', salt, n) | 0;
}
export function* searchSeeds(start, salt, likely, score, budget = SEARCH_BUDGET) {
    let best = null;
    let bestScore = -Infinity;
    let generated = 0;
    for(let n = 0; n < budget.draws && generated < budget.islands; n++){
        const seed = candidate(start, salt, n);
        if (!likely(rollCharacter(seed))) continue;
        const island = island2(seed);
        generated++;
        const s = score(island, seed);
        if (s >= 1) return {
            seed,
            island,
            exact: true,
            generated
        };
        if (s > bestScore) {
            bestScore = s;
            best = {
                seed,
                island,
                exact: false,
                generated
            };
        }
        yield;
    }
    if (best) return {
        ...best,
        generated
    };
    const seed = candidate(start, salt, 0);
    return {
        seed,
        island: island2(seed),
        exact: false,
        generated: generated + 1
    };
}
function kindScore(kind, isl) {
    if (islandKindOf(isl) === kind) return 1;
    const want = {
        plains: 'gentle',
        hills: 'hilly',
        mountain: 'steep',
        valley: 'gentle',
        islands: 'archipelago'
    };
    return isl.character === want[kind] ? 0.5 : 0;
}
export function findIsland(kind, start, budget = SEARCH_BUDGET) {
    return searchSeeds(start, kind, LIKELY[kind], (isl)=>kindScore(kind, isl), budget);
}
export function runSearch(search) {
    for(;;){
        const r = search.next();
        if (r.done) return r.value;
    }
}
