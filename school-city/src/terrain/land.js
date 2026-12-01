import { columnIndex, inColumnBounds, SIZE_X, SIZE_Z } from '../core/grid.js';
import { MAT } from '../core/world.js';
import { ISLAND2 } from '../style/island2.js';
import { components, D4, distanceFrom, fbm, N } from './noise.js';
import { MAT_RIVER } from './terrain2.js';
export const MAT_POND = 5;
export const LAND_MAX = 10;
export const LAND_BORDER = 5;
export function landEditable(x, z) {
    return x >= LAND_BORDER && z >= LAND_BORDER && x < SIZE_X - LAND_BORDER && z < SIZE_Z - LAND_BORDER;
}
export function isSeaWater(t, i) {
    const m = t.material[i];
    return t.height[i] === 0 && m !== MAT_RIVER && m !== MAT_POND;
}
const bases = new WeakMap();
const derived = new WeakMap();
export function baseOf(t) {
    return bases.get(t) ?? t;
}
export function islandOf(w, t) {
    const base = baseOf(t);
    const edits = w.terrainEdits;
    if (!edits || edits.size === 0) return base;
    const hit = derived.get(edits);
    if (hit && hit.base === base) return hit.terrain;
    const terrain = deriveTerrain(base, edits);
    if (terrain !== base) bases.set(terrain, base);
    derived.set(edits, {
        base,
        terrain
    });
    return terrain;
}
export function editsOf(t) {
    const base = bases.get(t);
    if (!base) return undefined;
    const out = new Map();
    for(let i = 0; i < N; i++)if (t.height[i] !== base.height[i]) out.set(i, t.height[i]);
    if (!out.size) return undefined;
    derived.set(out, {
        base,
        terrain: t
    });
    return out;
}
const xOf = (i)=>i % SIZE_X;
const zOf = (i)=>i / SIZE_X | 0;
export function deriveTerrain(base, edits) {
    const bh = base.height;
    const h = bh.slice();
    for (const [i, v] of edits){
        if (Number.isInteger(i) && i >= 0 && i < N) h[i] = Math.max(0, Math.min(LAND_MAX, v | 0));
    }
    const changed = new Uint8Array(N);
    let any = false;
    for(let i = 0; i < N; i++){
        if (h[i] !== bh[i]) {
            changed[i] = 1;
            any = true;
        }
    }
    if (!any) return base;
    return {
        seed: base.seed,
        height: h,
        material: deriveMaterials(base, h, changed)
    };
}
function deriveMaterials(base, h, changed) {
    const bh = base.height;
    const bm = base.material;
    const m = bm.slice();
    const at = (x, z)=>inColumnBounds(x, z) ? h[columnIndex(x, z)] : 0;
    const water = components((i)=>h[i] === 0);
    const seaLabels = new Set();
    for(let x = 0; x < SIZE_X; x++){
        for (const z of [
            0,
            SIZE_Z - 1
        ]){
            const l = water.label[columnIndex(x, z)];
            if (l >= 0) seaLabels.add(l);
        }
    }
    for(let z = 0; z < SIZE_Z; z++){
        for (const x of [
            0,
            SIZE_X - 1
        ]){
            const l = water.label[columnIndex(x, z)];
            if (l >= 0) seaLabels.add(l);
        }
    }
    const dug = (i)=>h[i] === 0 && bh[i] > 0;
    const narrow = (i)=>{
        const x = xOf(i), z = zOf(i);
        for (const [dx, dz] of [
            [
                1,
                0
            ],
            [
                0,
                1
            ]
        ]){
            let a = 0, b = 0;
            while(a < 3 && at(x - dx * (a + 1), z - dz * (a + 1)) === 0 && inColumnBounds(x - dx * (a + 1), z - dz * (a + 1)))a++;
            while(b < 3 && at(x + dx * (b + 1), z + dz * (b + 1)) === 0 && inColumnBounds(x + dx * (b + 1), z + dz * (b + 1)))b++;
            const landA = inColumnBounds(x - dx * (a + 1), z - dz * (a + 1)) && at(x - dx * (a + 1), z - dz * (a + 1)) > 0;
            const landB = inColumnBounds(x + dx * (b + 1), z + dz * (b + 1)) && at(x + dx * (b + 1), z + dz * (b + 1)) > 0;
            if (landA && landB && a + b + 1 <= 3) return true;
        }
        return false;
    };
    const baseRiver = (i)=>h[i] === 0 && bh[i] === 0 && bm[i] === MAT_RIVER;
    const channel = new Uint8Array(N);
    for(let i = 0; i < N; i++)if (dug(i) && narrow(i) || baseRiver(i)) channel[i] = 1;
    const runs = components((i)=>channel[i] === 1);
    const runRiver = new Uint8Array(runs.sizes.length);
    for(let i = 0; i < N; i++){
        const l = runs.label[i];
        if (l < 0) continue;
        if (baseRiver(i) || runs.sizes[l] >= 3) runRiver[l] = 1;
    }
    for(let i = 0; i < N; i++){
        if (h[i] !== 0) continue;
        if (!seaLabels.has(water.label[i])) m[i] = MAT_POND;
        else if (bh[i] === 0) m[i] = bm[i] === MAT_POND ? MAT.water : bm[i];
        else m[i] = runs.label[i] >= 0 && runRiver[runs.label[i]] ? MAT_RIVER : MAT.water;
    }
    const dirty = new Uint8Array(N);
    for(let i = 0; i < N; i++){
        const reclassed = h[i] === 0 && m[i] !== bm[i];
        if (!changed[i] && !reclassed) continue;
        const x = xOf(i), z = zOf(i);
        const r = changed[i] ? 1 : 0;
        for(let dz = -1; dz <= 1; dz++){
            for(let dx = -1; dx <= 1; dx++){
                if (!r && dx !== 0 && dz !== 0) continue;
                if (inColumnBounds(x + dx, z + dz)) dirty[columnIndex(x + dx, z + dz)] = 1;
            }
        }
    }
    const isSea = (i)=>h[i] === 0 && m[i] !== MAT_RIVER && m[i] !== MAT_POND;
    let toSea = null;
    const seaDistance = (i)=>(toSea ??= distanceFrom(isSea))[i];
    const seed = base.seed;
    const rimDrop = ISLAND2.rockRimDrop;
    for(let i = 0; i < N; i++){
        if (!dirty[i] || h[i] === 0) continue;
        const x = xOf(i), z = zOf(i);
        const here = h[i];
        let bySea = false, byRiver = false, drop = 0, highest = true;
        for (const [dx, dz] of D4){
            const nx = x + dx, nz = z + dz;
            const v = at(nx, nz);
            drop = Math.max(drop, here - v);
            if (v > here) highest = false;
            if (v !== 0 || !inColumnBounds(nx, nz)) continue;
            const j = columnIndex(nx, nz);
            if (m[j] === MAT_RIVER) byRiver = true;
            else if (m[j] !== MAT_POND) bySea = true;
        }
        const same = here === bh[i];
        if (here === 1) {
            if (bySea) m[i] = MAT.sand;
            else if (byRiver) m[i] = seaDistance(i) >= 0 && seaDistance(i) <= 3 ? MAT.sand : same && bm[i] === MAT.sand ? MAT.sand : MAT.grass;
            else m[i] = MAT.grass;
            continue;
        }
        if (here < 3) {
            m[i] = MAT.grass;
            continue;
        }
        if (same && bm[i] === MAT.rock) continue;
        const n = fbm(seed, 'rock', x, z, 4);
        let rock = false;
        if (drop >= rimDrop && n > 0.28) rock = true;
        if (byRiver) rock = true;
        if (here >= LAND_MAX - 1 || here >= 7 && n > 0.3 || here >= 5 && highest && n > 0.42) rock = true;
        m[i] = rock ? MAT.rock : same && bm[i] !== MAT.sand ? bm[i] : MAT.grass;
    }
    const next = m.slice();
    for(let i = 0; i < N; i++){
        if (!dirty[i] || h[i] < 3) continue;
        const x = xOf(i), z = zOf(i);
        let rocky = 0, sides = 0;
        for (const [dx, dz] of D4){
            const nx = x + dx, nz = z + dz;
            if (!inColumnBounds(nx, nz) || h[columnIndex(nx, nz)] === 0) continue;
            sides++;
            if (m[columnIndex(nx, nz)] === MAT.rock) rocky++;
        }
        if (m[i] === MAT.grass && sides >= 3 && rocky >= sides) next[i] = MAT.rock;
        else if (m[i] === MAT.rock && rocky === 0 && sides === 4 && !(h[i] === bh[i] && bm[i] === MAT.rock)) next[i] = MAT.grass;
    }
    return next;
}
export function editsWith(base, edits, heights) {
    const out = new Map(edits ?? []);
    for (const [i, v] of heights){
        if (v === base.height[i]) out.delete(i);
        else out.set(i, v);
    }
    if (out.size === 0) return null;
    return new Map([
        ...out
    ].sort((a, b)=>a[0] - b[0]));
}
