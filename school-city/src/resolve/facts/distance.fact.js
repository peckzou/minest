import { columnIndex, keyX, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { defineFact } from './api.js';
import { columnDistance, openWater } from './lib.js';
export { NONE } from './lib.js';
export const distToWater = defineFact('distToWater', (f)=>columnDistance((x, z)=>openWater(f, x, z)));
export const distToFloor = defineFact('distToFloor', (f)=>{
    const has = new Uint8Array(SIZE_X * SIZE_Z);
    for (const c of f.world.floors.keys())has[columnIndex(keyX(c), keyZ(c))] = 1;
    return columnDistance((x, z)=>has[columnIndex(x, z)] === 1);
});
export const distToStructure = defineFact('distToStructure', (f)=>{
    const has = new Uint8Array(SIZE_X * SIZE_Z);
    for (const c of f.kinds.keys())has[columnIndex(keyX(c), keyZ(c))] = 1;
    return columnDistance((x, z)=>has[columnIndex(x, z)] === 1);
});
export const distToPath = defineFact('distToPath', (f)=>{
    const has = new Uint8Array(SIZE_X * SIZE_Z);
    for (const [c, k] of f.world.floors)if (k === 'path') has[columnIndex(keyX(c), keyZ(c))] = 1;
    return columnDistance((x, z)=>has[columnIndex(x, z)] === 1);
});
