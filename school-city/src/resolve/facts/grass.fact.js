import { key, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { defineFact } from './api.js';
import { ground, isGrass } from './lib.js';
export const wildGrass = defineFact('wildGrass', (f)=>{
    const cells = [];
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            if (!isGrass(f, x, z)) continue;
            const c = key(x, ground(f, x, z), z);
            if (!f.kinds.has(c) && !f.world.floors.has(c)) cells.push(c);
        }
    }
    cells.sort((a, b)=>a - b);
    const set = new Set(cells);
    return {
        cells,
        has: (c)=>set.has(c)
    };
});
