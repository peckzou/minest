import { keyX, keyZ } from '../../core/grid.js';
import { defineFact } from '../../resolve/facts/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
export const STALLS_NEAR = 3;
export const FOUNTAIN_CLEAR = 2;
export const marketCrosses = defineFact('marketCrosses', (f)=>{
    const stalls = [];
    const fountains = [];
    for (const [c, k] of f.kinds){
        if (k === 'stall') stalls.push([
            keyX(c),
            keyZ(c)
        ]);
        else if (k === 'fountain') fountains.push([
            keyX(c),
            keyZ(c)
        ]);
    }
    const out = new Set();
    for (const s of socketsOfType(f, 'statue-base')){
        const x = keyX(s.cell), z = keyZ(s.cell);
        const near = (list, d)=>list.filter(([a, b])=>Math.abs(a - x) + Math.abs(b - z) <= d).length;
        if (near(stalls, STALLS_NEAR) >= 2 && near(fountains, FOUNTAIN_CLEAR) === 0) out.add(s.id);
    }
    return out;
});
