import { columnIndex, DIR4, key, keyX, keyZ, SIZE_X, SIZE_Y, SIZE_Z } from '../../core/grid.js';
import { defineFact } from './api.js';
import { DIRS, openWater, standable } from './lib.js';
export const waterfront = defineFact('waterfront', (f)=>{
    const sides = new Map();
    const consider = (cell)=>{
        if (!standable(f, cell)) return;
        const x = keyX(cell), z = keyZ(cell);
        const wet = DIRS.filter((d)=>openWater(f, x + DIR4[d][0], z + DIR4[d][1]));
        if (wet.length) sides.set(cell, wet);
    };
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const h = f.terrain.height[columnIndex(x, z)];
            if (h > 0 && h < SIZE_Y) consider(key(x, h, z));
            else if (h === 0 && f.kinds.get(key(x, 0, z)) === 'dock') consider(key(x, 1, z));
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
