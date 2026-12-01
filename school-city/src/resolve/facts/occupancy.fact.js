import { columnIndex, key, SIZE_X, SIZE_Z, SIZE_Y } from '../../core/grid.js';
import { ALL_KINDS, KINDS } from '../../core/kinds.js';
import { defineFact } from './api.js';
export const KIND_CODES = ALL_KINDS;
export const FLOOR_CODES = [
    null,
    'path',
    'plaza',
    'garden',
    'field'
];
export const SOLID = 1;
export const TERRAIN = 2;
export const BULKY = 4;
const SIZE = SIZE_Y << 12;
export const occupancy = defineFact('occupancy', (f)=>{
    const kind = new Uint8Array(SIZE);
    const flags = new Uint8Array(SIZE);
    const floor = new Uint8Array(SIZE);
    const structure = new Int32Array(SIZE).fill(-1);
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const h = f.terrain.height[columnIndex(x, z)];
            for(let y = 0; y < h; y++)flags[key(x, y, z)] = SOLID | TERRAIN;
        }
    }
    const codes = new Map(ALL_KINDS.map((k, i)=>[
            k,
            i + 1
        ]));
    for (const [c, k] of f.kinds){
        kind[c] = codes.get(k);
        const info = KINDS[k];
        flags[c] = (info.solid ? SOLID : 0) | (info.solid || info.building ? BULKY : 0);
        structure[c] = f.structureAt.get(c) ?? -1;
    }
    for (const [c, k] of f.world.floors)floor[c] = FLOOR_CODES.indexOf(k);
    return {
        kind,
        flags,
        floor,
        structure,
        kindAt: (c)=>c >= 0 && kind[c] ? ALL_KINDS[kind[c] - 1] : undefined
    };
});
