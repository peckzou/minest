import { columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL, SIZE_X, SIZE_Y, SIZE_Z } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { defineFact } from './api.js';
import { distToFloor, distToStructure, distToWater } from './distance.fact.js';
import { DIRS, onWalkableTop, solid, standable } from './lib.js';
import { sunnySide } from './sun.fact.js';
export const cellInfo = defineFact('cellInfo', (f)=>{
    const top = new Int8Array(SIZE_X * SIZE_Z).fill(-1);
    for (const [c, k] of f.kinds){
        if (!KINDS[k].solid) continue;
        const i = columnIndex(keyX(c), keyZ(c));
        if (keyY(c) > top[i]) top[i] = keyY(c);
    }
    const cache = new Map();
    const sun = sunnySide(f);
    const at = (cell)=>{
        const hit = cache.get(cell);
        if (hit) return hit;
        const x = keyX(cell), y = keyY(cell), z = keyZ(cell);
        if (cell < 0 || y >= SIZE_Y || x >= SIZE_X || z >= SIZE_Z) throw new Error(`cellInfo: ${cell} is not a cell`);
        const g = f.terrain.height[columnIndex(x, z)];
        const openFaces = DIRS.filter((d)=>{
            const n = neighbor(cell, d);
            return n !== NO_CELL && !solid(f, n);
        });
        const info = {
            cell,
            x,
            y,
            z,
            ground: g,
            water: g === 0,
            inTerrain: y < g,
            kind: f.kinds.get(cell),
            placed: f.world.blocks.get(cell)?.kind,
            structure: f.structureAt.get(cell),
            floor: f.world.floors.get(cell),
            floorStructure: f.floorAt.get(cell),
            solid: solid(f, cell),
            openFaces,
            sunnyFaces: openFaces.filter((d)=>sun.isSunny(d)),
            skyOpen: top[columnIndex(x, z)] <= y,
            walkableTop: onWalkableTop(f, cell),
            standable: standable(f, cell),
            aboveGround: y - g,
            distToWater: distToWater(f).at(x, z),
            distToFloor: distToFloor(f).at(x, z),
            distToStructure: distToStructure(f).at(x, z)
        };
        cache.set(cell, info);
        return info;
    };
    return {
        at,
        topSolid: (x, z)=>top[columnIndex(x, z)]
    };
});
