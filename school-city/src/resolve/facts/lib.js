import { columnIndex, edgeOf, inColumnBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL, SIZE_X, SIZE_Y, SIZE_Z } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { MAT } from '../../core/world.js';
export const DIRS = [
    0,
    1,
    2,
    3
];
export function ground(f, x, z) {
    return inColumnBounds(x, z) ? f.terrain.height[columnIndex(x, z)] : 0;
}
export function inTerrain(f, cell) {
    return cell !== NO_CELL && keyY(cell) < f.terrain.height[columnIndex(keyX(cell), keyZ(cell))];
}
export function solid(f, cell) {
    if (cell === NO_CELL) return false;
    if (inTerrain(f, cell)) return true;
    const k = f.kinds.get(cell);
    return k !== undefined && KINDS[k].solid;
}
export function bulky(f, cell) {
    const k = f.kinds.get(cell);
    return k !== undefined && (KINDS[k].solid || KINDS[k].building);
}
export function onWalkableTop(f, cell) {
    if (cell === NO_CELL) return false;
    const y = keyY(cell);
    const h = f.terrain.height[columnIndex(keyX(cell), keyZ(cell))];
    if (y < h) return false;
    if (y === h) return h > 0;
    const under = cell - (1 << 12);
    const k = f.kinds.get(under);
    return k !== undefined && KINDS[k].solid;
}
export function standable(f, cell) {
    return onWalkableTop(f, cell) && !solid(f, cell);
}
export function groundCell(f, x, z) {
    if (!inColumnBounds(x, z)) return NO_CELL;
    const h = f.terrain.height[columnIndex(x, z)];
    return h > 0 && h < SIZE_Y ? key(x, h, z) : NO_CELL;
}
export function openWater(f, x, z) {
    if (!inColumnBounds(x, z)) return false;
    return f.terrain.height[columnIndex(x, z)] === 0 && !f.kinds.has(key(x, 0, z));
}
export function isGrass(f, x, z) {
    return inColumnBounds(x, z) && f.terrain.height[columnIndex(x, z)] > 0 && f.terrain.material[columnIndex(x, z)] === MAT.grass;
}
export function edgeBetween(f, cell, d) {
    const e = edgeOf(cell, d);
    return e === NO_CELL ? undefined : f.world.edges.get(e);
}
export function step(cell, d, steps) {
    let c = cell;
    for(let i = 0; i < steps && c !== NO_CELL; i++)c = neighbor(c, d);
    return c;
}
export function boxOf(cells) {
    const b = {
        x0: 99,
        z0: 99,
        x1: -1,
        z1: -1,
        y0: 99,
        y1: -1
    };
    for (const c of cells){
        const x = keyX(c), y = keyY(c), z = keyZ(c);
        if (x < b.x0) b.x0 = x;
        if (x > b.x1) b.x1 = x;
        if (z < b.z0) b.z0 = z;
        if (z > b.z1) b.z1 = z;
        if (y < b.y0) b.y0 = y;
        if (y > b.y1) b.y1 = y;
    }
    return b;
}
export function largestSquare(cells) {
    if (!cells.length) return 0;
    const box = boxOf(cells);
    const w = box.x1 - box.x0 + 1;
    const d = box.z1 - box.z0 + 1;
    const levels = box.y1 - box.y0 + 1;
    const at = new Uint8Array(w * d * levels);
    for (const c of cells)at[(keyY(c) - box.y0) * w * d + (keyZ(c) - box.z0) * w + keyX(c) - box.x0] = 1;
    let best = 0;
    const dp = new Uint8Array(w * d);
    for(let y = 0; y < levels; y++){
        const base = y * w * d;
        for(let z = 0; z < d; z++){
            for(let x = 0; x < w; x++){
                const i = z * w + x;
                if (!at[base + i]) {
                    dp[i] = 0;
                    continue;
                }
                const v = x > 0 && z > 0 ? 1 + Math.min(dp[i - 1], dp[i - w], dp[i - 1 - w]) : 1;
                dp[i] = v;
                if (v > best) best = v;
            }
        }
    }
    return best;
}
export function edgeCellsOf(cells) {
    const set = new Set(cells);
    return cells.filter((c)=>DIRS.some((d)=>!set.has(neighbor(c, d))));
}
export const NONE = 0xffff;
export function columnDistance(isSource) {
    const grid = new Uint16Array(SIZE_X * SIZE_Z).fill(NONE);
    const queue = [];
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            if (isSource(x, z)) {
                grid[columnIndex(x, z)] = 0;
                queue.push(columnIndex(x, z));
            }
        }
    }
    for(let q = 0; q < queue.length; q++){
        const i = queue[q];
        const x = i % SIZE_X;
        const z = i / SIZE_X | 0;
        const d = grid[i] + 1;
        const visit = (j)=>{
            if (grid[j] > d) {
                grid[j] = d;
                queue.push(j);
            }
        };
        if (x > 0) visit(i - 1);
        if (x < SIZE_X - 1) visit(i + 1);
        if (z > 0) visit(i - SIZE_X);
        if (z < SIZE_Z - 1) visit(i + SIZE_X);
    }
    return {
        grid,
        at: (x, z)=>inColumnBounds(x, z) ? grid[columnIndex(x, z)] : NONE
    };
}
export function pushTo(m, k, v) {
    const list = m.get(k);
    if (list) list.push(v);
    else m.set(k, [
        v
    ]);
}
