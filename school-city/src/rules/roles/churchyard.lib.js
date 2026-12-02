import { columnIndex, edgeOf, inBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
const DIRS = [
    0,
    1,
    2,
    3
];
export const YARD_MAX = 40;
export function chapels(plan) {
    const out = [];
    for (const [id, { role }] of plan.roles){
        if (role !== 'chapel') continue;
        const s = plan.structures.get(id);
        let steeple = null;
        for (const c of s.cells){
            for (const d of DIRS){
                const o = plan.structureAt.get(neighbor(c, d));
                if (o !== undefined && plan.roles.get(o)?.role === 'steeple') steeple = o;
            }
        }
        out.push({
            chapel: id,
            steeple
        });
    }
    return out.sort((a, b)=>a.chapel - b.chapel);
}
export function isChurchyard(f, cells, church) {
    if (cells.length < 2 || cells.length > YARD_MAX) return false;
    const mine = new Set(cells);
    let sides = 0, closed = 0, touchesChurch = false;
    const houses = new Map();
    for (const c of cells){
        if (keyY(c) !== f.terrain.height[columnIndex(keyX(c), keyZ(c))]) return false;
        for (const d of DIRS){
            const n = neighbor(c, d);
            if (n !== NO_CELL && mine.has(n)) continue;
            const other = n === NO_CELL ? undefined : f.structureAt.get(n);
            if (other !== undefined && church.has(other)) {
                touchesChurch = true;
                continue;
            }
            if (other !== undefined && f.kinds.get(n) === 'house') houses.set(other, (houses.get(other) ?? 0) + 1);
            sides++;
            const e = edgeOf(c, d);
            const kind = n === NO_CELL ? undefined : f.kinds.get(n);
            if (e !== NO_CELL && f.world.edges.has(e) || kind === 'wall' || kind === 'fence') closed++;
        }
    }
    if (!touchesChurch || sides === 0 || closed < sides * 0.6) return false;
    if ([
        ...houses.values()
    ].some((n)=>n >= 2)) return false;
    for (const c of cells){
        for(let dx = -2; dx <= 2; dx++){
            for(let dz = -2; dz <= 2; dz++){
                for(let y = keyY(c); y <= keyY(c) + 2; y++){
                    const x = keyX(c) + dx, z = keyZ(c) + dz;
                    if (inBounds(x, y, z) && f.kinds.get(key(x, y, z)) === 'windmill') return false;
                }
            }
        }
    }
    return true;
}
export function grassYard(f, from) {
    const free = (c)=>c !== NO_CELL && !f.kinds.has(c) && !f.world.floors.has(c) && keyY(c) === f.terrain.height[columnIndex(keyX(c), keyZ(c))] && keyY(c) > 0;
    if (!free(from)) return null;
    const seen = new Set([
        from
    ]);
    const queue = [
        from
    ];
    for(let i = 0; i < queue.length; i++){
        const c = queue[i];
        for (const d of DIRS){
            const e = edgeOf(c, d);
            if (e !== NO_CELL && f.world.edges.has(e)) continue;
            const n = neighbor(c, d);
            if (seen.has(n) || !free(n)) continue;
            seen.add(n);
            queue.push(n);
            if (seen.size > YARD_MAX) return null;
        }
    }
    return [
        ...seen
    ].sort((a, b)=>a - b);
}
