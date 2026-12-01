import { columnIndex, key, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { CLAIM } from '../grower.js';
import { fromSquare, startDistrict } from '../town.js';
import { D4 } from '../site.js';
const AVOID = new Set([
    'tower',
    'lighthouse',
    'windmill',
    'marble',
    'pillar',
    'arch',
    'auto',
    'stairs',
    'fountain',
    'stall',
    'dock',
    'wall',
    'fence'
]);
function quietAround(g, x, z, levels) {
    const h = g.h(x, z);
    for (const [dx, dz] of D4){
        if (!g.inMap(x + dx, z + dz)) return false;
        const i = columnIndex(x + dx, z + dz);
        if ((g.claim[i] & CLAIM.keep) !== 0) return false;
        for(let y = h - 1; y <= h + levels; y++){
            const b = g.block(x + dx, y, z + dz);
            if (b && AVOID.has(b.kind)) return false;
        }
    }
    return true;
}
function buildable(g, x, z) {
    if (!g.inMap(x, z) || g.h(x, z) === 0 || g.groundTaken(x, z)) return false;
    if (g.claimed(x, z, CLAIM.street | CLAIM.built | CLAIM.keep | CLAIM.clear)) return false;
    return !g.world.floors.has(key(x, g.h(x, z), z));
}
function streetSides(g, x, z) {
    let bits = 0;
    D4.forEach(([dx, dz], i)=>{
        if (g.claimed(x + dx, z + dz, CLAIM.street) && g.h(x + dx, z + dz) === g.h(x, z)) bits |= 1 << i;
    });
    return bits;
}
export function buildInfill(town, ring, scale = 1) {
    const { g, site } = town;
    const d = startDistrict(town, `infill${ring}`, town.square?.x ?? 24, town.square?.z ?? 24);
    const lo = ring * 7, hi = ring >= 3 ? 999 : lo + 7;
    const streets = [];
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            if (!g.claimed(x, z, CLAIM.street)) continue;
            const dist = fromSquare(town, x, z);
            if (dist < lo || dist >= hi) continue;
            streets.push([
                x,
                z,
                g.rand('infill', x, z)
            ]);
        }
    }
    streets.sort((a, b)=>a[2] - b[2]);
    const density = [
        0.95,
        0.8,
        0.55,
        0.3
    ][Math.min(ring, 3)] * scale;
    const heart = ring <= 1;
    let n = 0;
    const build = (hx, hz, floors)=>{
        const h = g.h(hx, hz);
        if (!quietAround(g, hx, hz, floors)) return false;
        const color = g.colorFor('house', [
            [
                hx,
                h,
                hz
            ],
            [
                hx,
                h + floors - 1,
                hz
            ]
        ], `infill${ring}-${n}`);
        let ok = true;
        for(let f = 0; f < floors; f++)ok = g.put('house', hx, h + f, hz, color) && ok;
        if (!ok) return false;
        g.mark(hx, hz, CLAIM.built);
        n++;
        return true;
    };
    for (const [sx, sz] of streets){
        for (const [dx, dz] of D4){
            if (!g.chance(density, 'infill-try', sx, sz, dx, dz)) continue;
            const x = sx + dx, z = sz + dz;
            const h = g.h(x, z);
            if (h !== g.h(sx, sz) || !buildable(g, x, z) || site.waterDist[columnIndex(x, z)] < 2) continue;
            const sides = streetSides(g, x, z);
            const corner = (sides & 0b0011) === 0b0011 || (sides & 0b0110) === 0b0110 || (sides & 0b1100) === 0b1100 || (sides & 0b1001) === 0b1001;
            if (heart || corner) {
                build(x, z, 2 + (heart && g.chance(0.3, 'tall', x, z) ? 1 : 0));
                continue;
            }
            const bx = x + dx, bz = z + dz;
            const back = buildable(g, bx, bz) && g.h(bx, bz) === h && g.chance(0.5, 'setback', x, z) && !g.claimed(bx + dx, bz + dz, CLAIM.street);
            if (back) {
                if (build(bx, bz, 2)) g.mark(x, z, CLAIM.keep);
            } else build(x, z, 1);
        }
    }
    d.ways.length = 0;
}
