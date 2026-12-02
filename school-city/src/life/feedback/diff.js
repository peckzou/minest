import { CELL_H, keyX, keyY, keyZ, unedge, SIZE_X } from '../../core/grid.js';
import { FLOOR_ID_BASE } from '../../resolve/plan.js';
function diffMaps(a, b, added, removed, changed, same) {
    if (a === b) return;
    for (const [k, v] of b){
        const old = a.get(k);
        if (old === undefined) added.push(k);
        else if (changed && !same(old, v)) changed.push(k);
    }
    for (const k of a.keys())if (!b.has(k)) removed.push(k);
}
export function cellCentre(c) {
    return [
        keyX(c) + 0.5,
        (keyY(c) + 0.5) * CELL_H,
        keyZ(c) + 0.5
    ];
}
export function edgeCentre(e) {
    const { cell, side } = unedge(e);
    return [
        keyX(cell) + (side === 'E' ? 1 : 0.5),
        keyY(cell) * CELL_H,
        keyZ(cell) + (side === 'S' ? 1 : 0.5)
    ];
}
export function diffTowns(prev, next) {
    const a = prev.world, b = next.world;
    const d = {
        placed: [],
        erased: [],
        altered: [],
        floorsLaid: [],
        floorsLifted: [],
        edgesPlaced: [],
        edgesErased: [],
        morphed: [],
        ground: new Map(),
        carried: [],
        count: 0,
        centre: null
    };
    diffMaps(a.blocks, b.blocks, d.placed, d.erased, d.altered, (x, y)=>x.kind === y.kind && x.color === y.color && x.rot === y.rot);
    diffMaps(a.floors, b.floors, d.floorsLaid, d.floorsLifted, d.floorsLaid, (x, y)=>x === y);
    diffMaps(a.edges, b.edges, d.edgesPlaced, d.edgesErased, d.edgesPlaced, (x, y)=>x === y);
    if (prev.terrain !== next.terrain) carriedByGround(prev, next, d);
    d.count = d.placed.length + d.erased.length + d.altered.length + d.floorsLaid.length + d.floorsLifted.length + d.edgesPlaced.length + d.edgesErased.length + d.ground.size + d.carried.length;
    if (d.count === 0) return d;
    if (prev.kinds !== next.kinds) {
        for (const [c, block] of b.blocks){
            if (block.kind !== 'auto' || a.blocks.get(c)?.kind !== 'auto') continue;
            const was = prev.kinds.get(c);
            if (was !== undefined && was !== next.kinds.get(c)) d.morphed.push(c);
        }
    }
    let x = 0, y = 0, z = 0, n = 0;
    const add = (p)=>{
        x += p[0];
        y += p[1];
        z += p[2];
        n++;
    };
    for (const c of d.placed)add(cellCentre(c));
    for (const c of d.erased)add(cellCentre(c));
    for (const c of d.altered)add(cellCentre(c));
    for (const c of d.floorsLaid)add(cellCentre(c));
    for (const c of d.floorsLifted)add(cellCentre(c));
    for (const e of d.edgesPlaced)add(edgeCentre(e));
    for (const e of d.edgesErased)add(edgeCentre(e));
    for (const [i, dy] of d.ground)add([
        i % SIZE_X + 0.5,
        (next.terrain.height[i] + (dy > 0 ? 0 : 0.5)) * CELL_H,
        Math.floor(i / SIZE_X) + 0.5
    ]);
    d.centre = [
        x / n,
        y / n,
        z / n
    ];
    return d;
}
function carriedByGround(prev, next, d) {
    const ha = prev.terrain.height, hb = next.terrain.height;
    for(let i = 0; i < ha.length; i++)if (ha[i] !== hb[i]) d.ground.set(i, hb[i] > ha[i] ? 1 : -1);
    if (d.ground.size === 0) return;
    const dyOf = (c)=>d.ground.get(keyX(c) + keyZ(c) * SIZE_X) ?? 0;
    const step = 1 << 16;
    const a = prev.world, b = next.world;
    const placed = new Set(d.placed);
    const gone = new Set();
    for (const c of d.erased){
        const dy = dyOf(c);
        const to = c + dy * step;
        if (dy !== 0 && placed.has(to) && a.blocks.get(c)?.seq === b.blocks.get(to)?.seq) {
            gone.add(c);
            placed.delete(to);
            d.carried.push(to);
        }
    }
    for (const c of d.altered){
        const dy = dyOf(c);
        if (dy !== 0 && a.blocks.get(c - dy * step)?.seq === b.blocks.get(c)?.seq) d.carried.push(c);
    }
    d.altered = d.altered.filter((c)=>!(dyOf(c) !== 0 && a.blocks.get(c - dyOf(c) * step)?.seq === b.blocks.get(c)?.seq));
    d.erased = d.erased.filter((c)=>!gone.has(c));
    d.placed = d.placed.filter((c)=>placed.has(c));
    const laid = new Set(d.floorsLaid);
    const lifted = [];
    for (const c of d.floorsLifted){
        const to = c + dyOf(c) * step;
        if (dyOf(c) !== 0 && laid.has(to) && a.floors.get(c) === b.floors.get(to)) laid.delete(to);
        else lifted.push(c);
    }
    d.floorsLifted = lifted;
    d.floorsLaid = d.floorsLaid.filter((c)=>laid.has(c));
    const put = new Set(d.edgesPlaced);
    const erased = [];
    for (const e of d.edgesErased){
        const c = e >> 1;
        const dy = dyOf(c) || dyOf(c + (e & 1 ? 256 : 1));
        const to = e + dy * step * 2;
        if (dy !== 0 && put.has(to)) put.delete(to);
        else erased.push(e);
    }
    d.edgesErased = erased;
    d.edgesPlaced = d.edgesPlaced.filter((e)=>put.has(e));
}
export function footOf(s) {
    if (s.cells.length === 0) {
        let x = 0, y = 0, z = 0;
        for (const e of s.edges){
            const p = edgeCentre(e);
            x += p[0];
            y += p[1];
            z += p[2];
        }
        const n = Math.max(1, s.edges.length);
        return [
            x / n,
            y / n,
            z / n
        ];
    }
    let low = Infinity;
    for (const c of s.cells)low = Math.min(low, keyY(c));
    let x = 0, z = 0, n = 0;
    for (const c of s.cells){
        if (keyY(c) !== low) continue;
        x += keyX(c) + 0.5;
        z += keyZ(c) + 0.5;
        n++;
    }
    return [
        x / n,
        low * CELL_H,
        z / n
    ];
}
export function changedStructures(prev, next) {
    const out = [];
    for (const s of next.structures.values()){
        if (prev.structures.get(s.id)?.hash !== s.hash) out.push(s);
    }
    return out;
}
export const isFloorStructure = (id)=>id >= FLOOR_ID_BASE && id < FLOOR_ID_BASE * 2;
