import { key, keyX, keyZ } from '../../core/grid.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
import { schoolYard } from './R-H21.schoolhouse.rule.js';
export function freeHouses(ctx) {
    const info = structureInfo(ctx.facts);
    const out = [];
    for (const s of houseStructures(ctx)){
        const i = info.get(s.id);
        if (!i || ctx.plan.roles.has(s.id)) continue;
        out.push({
            s,
            storeys: i.storeys,
            footprint: i.footprint
        });
    }
    return out;
}
export function onStreet(ctx, s) {
    return (facades(ctx.facts).byStructure.get(s.id) ?? []).some((f)=>f.storey === 1 && f.street !== undefined && f.street <= 2);
}
export function yardOf(ctx, s) {
    return schoolYard(ctx.facts, s);
}
export function treesNear(ctx, s, r) {
    const seen = new Set();
    for (const c of s.cells){
        for(let dx = -r; dx <= r; dx++){
            for(let dz = -r; dz <= r; dz++){
                for(let y = 0; y < 4; y++){
                    const n = key(keyX(c) + dx, y, keyZ(c) + dz);
                    if (ctx.facts.kinds.get(n) === 'tree') seen.add(n);
                }
            }
        }
    }
    return seen.size;
}
