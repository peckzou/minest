import { columnIndex, key, keyY, SIZE_X, SIZE_Y, SIZE_Z } from '../../core/grid.js';
import { isFloorKind, KINDS } from '../../core/kinds.js';
import { defineFact } from './api.js';
import { standable } from './lib.js';
export const townFacts = defineFact('townFacts', (f)=>{
    const structuresByKind = new Map();
    const cellsByKind = new Map();
    const floorCells = new Map();
    let topLevel = -1;
    for (const s of f.structures.values())structuresByKind.set(s.kind, (structuresByKind.get(s.kind) ?? 0) + 1);
    for (const [cell, kind] of f.kinds){
        cellsByKind.set(kind, (cellsByKind.get(kind) ?? 0) + 1);
        topLevel = Math.max(topLevel, keyY(cell));
    }
    for (const k of f.world.floors.values())floorCells.set(k, (floorCells.get(k) ?? 0) + 1);
    let tallest = null;
    const tallestByKind = new Map();
    for (const id of [
        ...f.structures.keys()
    ].sort((a, b)=>a - b)){
        const s = f.structures.get(id);
        if (!s.cells.length || isFloorKind(s.kind)) continue;
        let lo = 99;
        let hi = -1;
        for (const c of s.cells){
            lo = Math.min(lo, keyY(c));
            hi = Math.max(hi, keyY(c));
        }
        if (!tallest || hi + 1 > tallest.top) tallest = {
            id,
            top: hi + 1
        };
        const best = tallestByKind.get(s.kind);
        if (!best || hi - lo + 1 > best.storeys) tallestByKind.set(s.kind, {
            id,
            storeys: hi - lo + 1
        });
    }
    let highestWalkable = null;
    const better = (c)=>{
        if (!standable(f, c)) return;
        if (highestWalkable === null || keyY(c) > keyY(highestWalkable) || keyY(c) === keyY(highestWalkable) && c < highestWalkable) highestWalkable = c;
    };
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const h = f.terrain.height[columnIndex(x, z)];
            if (h > 0) better(key(x, h, z));
        }
    }
    for (const [c, k] of f.kinds)if (KINDS[k].solid && keyY(c) < SIZE_Y - 1) better(c + (1 << 16));
    return {
        structuresByKind,
        cellsByKind,
        topLevel,
        blocks: f.kinds.size,
        tallest,
        tallestByKind,
        highestWalkable,
        streetLength: floorCells.get('path') ?? 0,
        floorCells
    };
});
export const townRoles = defineFact('townRoles', (f)=>{
    const out = new Map();
    for (const { role } of f.shape.roles.values())out.set(role, (out.get(role) ?? 0) + 1);
    return out;
});
