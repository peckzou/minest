import { SIZE_X, SIZE_Z } from '../core/grid.js';
import { candidate, island2 } from '../terrain/kinds.js';
import { rollCharacter } from '../terrain/terrain2.js';
import { CHARACTERS, characterWeights, islandTraits } from './character.js';
import { planTown } from './index.js';
import { readSite } from './site.js';
export const MAY_FALL_BACK = [
    'marble',
    'castle'
];
export function kindWeights(terrain) {
    return characterWeights(islandTraits(readSite(terrain)));
}
export function planKind(terrain, seed, kind, weights = kindWeights(terrain)) {
    if (!(weights[kind] > 0)) return null;
    if (MAY_FALL_BACK.includes(kind)) {
        const plan = planTown(terrain, seed, {
            avoid: CHARACTERS.filter((c)=>c !== kind)
        });
        return plan.character === kind ? plan : null;
    }
    return planTown(terrain, seed, {
        character: kind
    });
}
const BEST = characterWeights({
    flat: SIZE_X,
    maxH: 10,
    river: SIZE_X * SIZE_Z,
    land: SIZE_X * SIZE_Z,
    coast: SIZE_X * SIZE_Z
});
export function suits(weights, kind) {
    return weights[kind] >= BEST[kind];
}
const LIKELY = {
    harbour: ()=>true,
    marble: (r)=>r.character === 'gentle',
    castle: (r)=>r.character === 'steep',
    market: ()=>true,
    river: (r)=>r.rivers > 0,
    farming: (r)=>r.character === 'gentle',
    hill: (r)=>r.character === 'steep',
    gardens: ()=>true
};
export const TOWN_BUDGET = {
    islands: 60,
    plans: 4
};
export function* findIslandForTown(kind, start, budget = TOWN_BUDGET) {
    let generated = 0;
    let plans = 0;
    for(let n = 0;; n++){
        const relaxed = generated >= budget.islands || plans >= budget.plans;
        const seed = candidate(start, `town-${kind}`, n);
        if (!relaxed && !LIKELY[kind](rollCharacter(seed))) continue;
        const island = island2(seed);
        generated++;
        yield;
        if (island.fellBack) continue;
        const weights = kindWeights(island.terrain);
        if (!(weights[kind] > 0) || !relaxed && !suits(weights, kind)) continue;
        plans++;
        const plan = planKind(island.terrain, seed, kind, weights);
        if (plan) return {
            seed,
            island,
            plan,
            exact: !relaxed,
            generated,
            plans
        };
        if (plans >= budget.plans + 20) return {
            seed,
            island,
            plan: planTown(island.terrain, seed, {
                character: kind
            }),
            exact: false,
            generated,
            plans
        };
        yield;
    }
}
