import { columnIndex, key, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { CLAIM } from '../grower.js';
import { pave } from '../route.js';
import { D4 } from '../site.js';
import { startDistrict } from '../town.js';
import { buildBoathouse } from './harbour.js';
function openWater(g, x, z) {
    return g.inMap(x, z) && g.h(x, z) === 0 && !g.world.blocks.has(key(x, 0, z)) && !g.claimed(x, z, CLAIM.keep | CLAIM.built);
}
function banks(town) {
    const { g, site } = town;
    const out = [];
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            if (g.h(x, z) === 0 || !g.free(x, z) || g.groundTaken(x, z)) continue;
            for (const [dx, dz] of D4){
                const wx = x + dx, wz = z + dz;
                if (!g.inMap(wx, wz) || !site.river[columnIndex(wx, wz)] || !openWater(g, wx, wz)) continue;
                out.push({
                    x,
                    z,
                    water: [
                        wx,
                        wz
                    ]
                });
                break;
            }
        }
    }
    return out;
}
function byWater(g, a, b) {
    const dist = new Int32Array(SIZE_X * SIZE_Z).fill(-1);
    const q = [
        columnIndex(a[0], a[1])
    ];
    dist[q[0]] = 0;
    const goal = columnIndex(b[0], b[1]);
    for(let i = 0; i < q.length; i++){
        const c = q[i];
        if (c === goal) return dist[c];
        const x = c % SIZE_X, z = Math.floor(c / SIZE_X);
        for (const [dx, dz] of D4){
            const nx = x + dx, nz = z + dz;
            if (!g.inMap(nx, nz) || g.h(nx, nz) !== 0) continue;
            const j = columnIndex(nx, nz);
            if (dist[j] !== -1) continue;
            dist[j] = dist[c] + 1;
            q.push(j);
        }
    }
    return Infinity;
}
export function buildRiverside(town) {
    const { g, site } = town;
    let any = false;
    for(let i = 0; i < site.river.length; i++)if (site.river[i]) any = true;
    if (!any) return false;
    const all = banks(town);
    if (all.length === 0) return false;
    const mid = all[Math.floor(all.length / 2)];
    const d = startDistrict(town, 'riverside', mid.x, mid.z);
    const order = all.map((b)=>({
            b,
            r: g.rand('bank', b.x, b.z)
        })).sort((p, q)=>p.r - q.r).map((p)=>p.b);
    const landings = [];
    for (const b of order){
        if (landings.length >= 2) break;
        if (!g.free(b.x, b.z) || g.h(b.x, b.z) > 2 || !openWater(g, b.water[0], b.water[1])) continue;
        const [wx, wz] = b.water;
        let neighbours = 0;
        for (const [dx, dz] of D4)if (g.inMap(wx + dx, wz + dz) && g.world.blocks.has(key(wx + dx, 0, wz + dz))) neighbours++;
        if (neighbours > 0) continue;
        if (landings.length === 1 && byWater(g, landings[0].water, b.water) < 10) continue;
        landings.push(b);
    }
    if (landings.length === 2) {
        for (const b of landings){
            g.put('auto', b.water[0], 0, b.water[1], 'auto');
            g.mark(b.water[0], b.water[1], CLAIM.built);
            if (pave(g, b.x, b.z)) d.ways.push([
                b.x,
                b.z
            ]);
            g.floor('path', b.water[0], b.water[1], 1);
        }
    }
    const willows = [];
    for (const b of order){
        if (willows.length >= 10) break;
        if (!g.free(b.x, b.z) || site.isSand(b.x, b.z) || g.groundTaken(b.x, b.z)) continue;
        if (willows.some(([x, z])=>Math.abs(x - b.x) + Math.abs(z - b.z) < 3)) continue;
        if (g.put('tree', b.x, g.h(b.x, b.z), b.z, 0)) {
            g.mark(b.x, b.z, CLAIM.built);
            willows.push([
                b.x,
                b.z
            ]);
        }
    }
    for (const b of order){
        if (!g.free(b.x, b.z)) continue;
        const next = D4.map(([dx, dz])=>[
                b.x + dx,
                b.z + dz
            ]).find(([x, z])=>g.free(x, z) && g.h(x, z) === g.h(b.x, b.z) && !g.groundTaken(x, z));
        if (!next) continue;
        g.floor('garden', b.x, b.z);
        g.floor('garden', next[0], next[1]);
        g.mark(b.x, b.z, CLAIM.keep);
        g.mark(next[0], next[1], CLAIM.keep);
        break;
    }
    buildWatermill(town);
    buildBoathouse(town, d, [
        mid.water[0],
        mid.water[1]
    ]);
    return true;
}
export function buildWatermill(town) {
    const { g, site } = town;
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            for(let d = 0; d < 4; d++){
                const [dx, dz] = D4[d];
                const [ax, az] = D4[(d + 1) % 4];
                const x2 = x + ax, z2 = z + az;
                const ok = (cx, cz)=>g.free(cx, cz) && !g.groundTaken(cx, cz) && g.h(cx, cz) > 0 && g.h(cx, cz) === g.h(x, z) && site.river[columnIndex(cx + dx, cz + dz)] === 1 && openWater(g, cx + dx, cz + dz);
                if (!g.inMap(x2, z2) || !ok(x, z) || !ok(x2, z2)) continue;
                const bx = x - dx, bz = z - dz;
                if (g.h(bx, bz) === 0 || Math.abs(g.h(bx, bz) - g.h(x, z)) > 1) continue;
                if (!g.free(bx, bz) && !g.claimed(bx, bz, CLAIM.street)) continue;
                const h = g.h(x, z);
                const d0 = startDistrict(town, 'watermill', x, z);
                const color = g.colorFor('house', [
                    [
                        x,
                        h,
                        z
                    ],
                    [
                        x2,
                        h,
                        z2
                    ]
                ], 'watermill');
                for (const [cx, cz] of [
                    [
                        x,
                        z
                    ],
                    [
                        x2,
                        z2
                    ]
                ]){
                    g.put('house', cx, h, cz, color);
                    g.put('house', cx, h + 1, cz, color);
                    g.mark(cx, cz, CLAIM.built);
                }
                if (pave(g, bx, bz)) d0.ways.push([
                    bx,
                    bz
                ]);
                return true;
            }
        }
    }
    return false;
}
