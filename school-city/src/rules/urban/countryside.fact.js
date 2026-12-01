import { keyX, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { defineFact } from '../../resolve/facts/api.js';
import { columnDistance, NONE } from '../../resolve/facts/lib.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { onGround } from '../decoration/lib.js';
import { landUse } from './land-use.fact.js';
export const FRONTAGE = 3;
export const APPROACH = 2;
export const RUN_MIN = 4;
export const countryside = defineFact('countryside', (f)=>{
    const built = new Uint8Array(SIZE_X * SIZE_Z);
    const approach = new Uint8Array(SIZE_X * SIZE_Z);
    for (const [cell, kind] of f.kinds){
        const i = keyX(cell) + keyZ(cell) * SIZE_X;
        if (KINDS[kind]?.building && kind !== 'windmill' || kind === 'stall' || kind === 'fountain') built[i] = 1;
        else if (kind === 'dock' || kind === 'arch') approach[i] = 1;
    }
    for (const [cell, floor] of f.world.floors)if (floor === 'plaza') built[keyX(cell) + keyZ(cell) * SIZE_X] = 1;
    for (const g of landUse(f).greens)for (const c of g.cells)built[keyX(c) + keyZ(c) * SIZE_X] = 1;
    const country = new Set();
    const runs = [];
    if (!built.includes(1)) return {
        isCountry: ()=>false,
        runs,
        frontage: ()=>NONE
    };
    const near = columnDistance((x, z)=>built[x + z * SIZE_X] === 1);
    const toDock = columnDistance((x, z)=>approach[x + z * SIZE_X] === 1);
    for (const street of streets(f).list){
        const out = new Set();
        for (const c of street.cells){
            if (!onGround(f, c)) continue;
            const x = keyX(c), z = keyZ(c);
            if (near.at(x, z) <= FRONTAGE || toDock.at(x, z) <= APPROACH) continue;
            out.add(c);
        }
        if (!street.cells.some((c)=>onGround(f, c) && !out.has(c))) continue;
        const seen = new Set();
        for (const c of street.cells){
            if (!out.has(c) || seen.has(c)) continue;
            const run = [];
            const stack = [
                c
            ];
            seen.add(c);
            while(stack.length){
                const a = stack.pop();
                run.push(a);
                for (const l of street.links.get(a) ?? []){
                    if (out.has(l.cell) && !seen.has(l.cell)) {
                        seen.add(l.cell);
                        stack.push(l.cell);
                    }
                }
            }
            if (run.length < RUN_MIN) continue;
            runs.push({
                street,
                cells: run.sort((a, b)=>a - b)
            });
            for (const k of run)country.add(k);
        }
    }
    return {
        isCountry: (c)=>country.has(c),
        runs,
        frontage: near.at
    };
});
