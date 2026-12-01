import { columnIndex, DIR4, inColumnBounds, key, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { defineFact } from './api.js';
import { openWater } from './lib.js';
export const shelteredWater = defineFact('shelteredWater', (f)=>{
    const sides = new Map();
    const firm = (x, z)=>inColumnBounds(x, z) && (f.terrain.height[columnIndex(x, z)] > 0 || f.kinds.get(key(x, 0, z)) === 'dock');
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            if (!openWater(f, x, z)) continue;
            let n = 0;
            for (const [dx, dz] of DIR4)if (firm(x + dx, z + dz)) n++;
            if (n >= 2) sides.set(key(x, 0, z), n);
        }
    }
    const cells = [
        ...sides.keys()
    ].sort((a, b)=>a - b);
    return {
        cells,
        sides,
        has: (c)=>sides.has(c)
    };
});
