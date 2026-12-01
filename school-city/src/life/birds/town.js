import { CELL_H, columnIndex, inColumnBounds, key, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { ruinUninhabitable } from '../../world/damage.js';
import { glide } from '../motion/ease.js';
export function openWater(shape, x, z) {
    return inColumnBounds(x, z) && shape.terrain.height[columnIndex(x, z)] === 0 && !shape.kinds.has(key(x, 0, z));
}
export function waterCentre(shape, hx, hz, reach) {
    const r = Math.ceil(reach);
    let best = null;
    let bestScore = 0;
    for(let dz = -r; dz <= r; dz++){
        for(let dx = -r; dx <= r; dx++){
            const x = hx + dx, z = hz + dz;
            const dist = Math.hypot(dx, dz);
            if (dist > reach || !openWater(shape, x, z)) continue;
            let wet = 0;
            for(let j = -2; j <= 2; j++)for(let i = -2; i <= 2; i++)if (openWater(shape, x + i, z + j)) wet++;
            const score = wet - Math.abs(dist - 3) * 0.6;
            if (!best || score > bestScore + 1e-9) {
                best = {
                    x: x + 0.5,
                    z: z + 0.5
                };
                bestScore = score;
            }
        }
    }
    return best;
}
export function floatSpot(shape, hx, hz, reach, seed) {
    const r = Math.ceil(reach);
    let best = null;
    let bestHash = Infinity;
    for(let dz = -r; dz <= r; dz++){
        for(let dx = -r; dx <= r; dx++){
            const x = hx + dx, z = hz + dz;
            if (Math.hypot(dx, dz) > reach || !openWater(shape, x, z)) continue;
            const h = hash(seed, 'float', x, z);
            if (h < bestHash) {
                bestHash = h;
                best = {
                    x: x + 0.5,
                    z: z + 0.5
                };
            }
        }
    }
    return best;
}
const ABOVE = {
    house: 0.6,
    tower: 0.9,
    lighthouse: 0.9,
    windmill: 1.0,
    tree: 0.5,
    stall: 0.2
};
export function tallestNear(shape, cx, cz, radius, except) {
    let top = SEA_Y;
    const x0 = Math.floor(cx - radius), x1 = Math.floor(cx + radius), z0 = Math.floor(cz - radius), z1 = Math.floor(cz + radius);
    for(let z = z0; z <= z1; z++){
        for(let x = x0; x <= x1; x++){
            if (inColumnBounds(x, z)) top = Math.max(top, shape.terrain.height[columnIndex(x, z)] * CELL_H);
        }
    }
    for (const [cell, kind] of shape.kinds){
        const x = keyX(cell), z = keyZ(cell);
        if (x < x0 || x > x1 || z < z0 || z > z1) continue;
        if (except !== undefined && shape.structureAt.get(cell) === except) continue;
        top = Math.max(top, (keyY(cell) + 1) * CELL_H + (ABOVE[kind] ?? 0.1));
    }
    return top;
}
const TOPS = new WeakMap();
export function columnTops(shape) {
    let tops = TOPS.get(shape);
    if (tops) return tops;
    tops = new Float32Array(SIZE_X * SIZE_Z);
    for(let z = 0; z < SIZE_Z; z++)for(let x = 0; x < SIZE_X; x++)tops[columnIndex(x, z)] = Math.max(SEA_Y, shape.terrain.height[columnIndex(x, z)] * CELL_H);
    for (const [cell, kind] of shape.kinds){
        const i = columnIndex(keyX(cell), keyZ(cell));
        tops[i] = Math.max(tops[i], (keyY(cell) + 1) * CELL_H + (ABOVE[kind] ?? 0.1));
    }
    TOPS.set(shape, tops);
    return tops;
}
export function topUnder(tops, x, z, r) {
    let top = SEA_Y;
    for(let j = Math.floor(z - r); j <= Math.floor(z + r); j++){
        for(let i = Math.floor(x - r); i <= Math.floor(x + r); i++)if (inColumnBounds(i, j)) top = Math.max(top, tops[columnIndex(i, j)]);
    }
    return top;
}
const RUINED = new WeakMap();
export function wrecked(shape) {
    let out = RUINED.get(shape);
    if (out) return out;
    const set = new Set();
    for (const [cell, b] of shape.world.blocks){
        if (!ruinUninhabitable(b.ruin)) continue;
        const sid = shape.structureAt.get(cell);
        if (sid !== undefined) set.add(sid);
    }
    RUINED.set(shape, out = set);
    return out;
}
export const HOME_GLIDE = 0.9;
export function drift(cur, want, dt, rate = HOME_GLIDE) {
    const d = want - cur;
    return Math.abs(d) < 1e-4 ? want : cur + d * glide(rate, dt);
}
