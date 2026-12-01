import { columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { defineFact } from '../../resolve/facts/api.js';
import { MAT_RIVER } from '../../terrain/terrain2.js';
import { graphFrom, routeTo, seaField } from './ship-routes.js';
export const BARGE_CLEAR = 0.45;
export const BARGE_HALF = 0.53;
export function lowObstacles(f) {
    const m = new Uint8Array(SIZE_X * SIZE_Z);
    for(let i = 0; i < m.length; i++)if (f.terrain.height[i] > 0) m[i] = 1;
    for (const c of f.kinds.keys())if (keyY(c) <= 1) m[columnIndex(keyX(c), keyZ(c))] = 1;
    return m;
}
export const RIVER_WIDE = 3;
export const RIVER_RUN = 6;
export function riverWater(f, low) {
    const wet = (x, z)=>inColumnBounds(x, z) && f.terrain.height[columnIndex(x, z)] === 0;
    const across = (x, z, dx, dz)=>{
        let n = 1;
        for(let k = 1; wet(x + dx * k, z + dz * k) && n <= RIVER_WIDE; k++)n++;
        for(let k = 1; wet(x - dx * k, z - dz * k) && n <= RIVER_WIDE; k++)n++;
        return n;
    };
    const run = (x, z, ax, az, cx, cz)=>{
        let n = 1;
        for(let k = 1; wet(x + ax * k, z + az * k) && across(x + ax * k, z + az * k, cx, cz) <= RIVER_WIDE && n < RIVER_RUN; k++)n++;
        for(let k = 1; wet(x - ax * k, z - az * k) && across(x - ax * k, z - az * k, cx, cz) <= RIVER_WIDE && n < RIVER_RUN; k++)n++;
        return n;
    };
    return (x, z)=>{
        if (!inColumnBounds(x, z) || low[columnIndex(x, z)] !== 0) return false;
        if (f.terrain.material[columnIndex(x, z)] === MAT_RIVER) return true;
        return across(x, z, 1, 0) <= RIVER_WIDE && run(x, z, 0, 1, 1, 0) >= RIVER_RUN || across(x, z, 0, 1) <= RIVER_WIDE && run(x, z, 1, 0, 0, 1) >= RIVER_RUN;
    };
}
function riverOnly(low, river) {
    const m = new Uint8Array(low);
    for(let z = 0; z < SIZE_Z; z++)for(let x = 0; x < SIZE_X; x++)if (!river(x, z)) m[columnIndex(x, z)] = 1;
    return m;
}
export function bargeWater(f) {
    const low = lowObstacles(f);
    return riverOnly(low, riverWater(f, low));
}
export function riverRun(f) {
    const docks = [
        ...f.structures.values()
    ].filter((s)=>s.kind === 'dock').sort((a, b)=>a.id - b.id);
    if (!docks.length) return null;
    const low = lowObstacles(f);
    const river = riverWater(f, low);
    const onRiver = docks.filter((s)=>s.cells.some((c)=>keyY(c) === 0 && DIR4.some(([dx, dz])=>river(keyX(c) + dx, keyZ(c) + dz))));
    if (!onRiver.length) return null;
    const water = seaField(low);
    const ends = [];
    for (const s of onRiver){
        let best = null;
        let room = -1;
        const alongZ = s.cells.some((c)=>keyZ(c) !== keyZ(s.cells[0]));
        for (const c of [
            ...s.cells
        ].sort((a, b)=>a - b)){
            if (keyY(c) !== 0) continue;
            for (const [dx, dz] of DIR4){
                const x = keyX(c) + dx, z = keyZ(c) + dz;
                const r = water.at(x + 0.5, z + 0.5) + ((alongZ ? dx : dz) !== 0 ? 0.5 : 0);
                const off = 0.5 + 0.08 + BARGE_HALF;
                const bx = keyX(c) + 0.5 + dx * off, bz = keyZ(c) + 0.5 + dz * off;
                if (river(x, z) && water.at(bx, bz) >= BARGE_HALF && r > room + 1e-6) {
                    best = [
                        bx,
                        bz
                    ];
                    room = r;
                }
            }
        }
        if (best) ends.push(best);
    }
    if (!ends.length) return null;
    const run = (a, b, route)=>{
        let length = 0;
        for(let k = 1; k < route.length; k++)length += Math.hypot(route[k][0] - route[k - 1][0], route[k][1] - route[k - 1][1]);
        return {
            a,
            b,
            route,
            length
        };
    };
    const riverField = seaField(riverOnly(low, river));
    for(let i = 0; i < ends.length; i++){
        const g = graphFrom(riverField, ends[i], BARGE_CLEAR);
        for(let j = i + 1; j < ends.length; j++){
            if (Math.hypot(ends[j][0] - ends[i][0], ends[j][1] - ends[i][1]) < 3) continue;
            const route = routeTo(g, ends[i], ends[j]);
            if (route) return run(ends[i], ends[j], route);
        }
    }
    for (const a of ends){
        const g = graphFrom(water, a, BARGE_CLEAR);
        let mouth = -1, best = Infinity;
        for(let z = 0; z < SIZE_Z; z++){
            for(let x = 0; x < SIZE_X; x++){
                const i = columnIndex(x, z);
                if (low[i] || river(x, z) || g.cost[i] === Infinity || g.cost[i] >= best) continue;
                if (!DIR4.some(([dx, dz])=>river(x + dx, z + dz))) continue;
                best = g.cost[i];
                mouth = i;
            }
        }
        if (mouth < 0) continue;
        const gr = graphFrom(riverField, a, BARGE_CLEAR);
        const mx = mouth % SIZE_X + 0.5, mz = Math.floor(mouth / SIZE_X) + 0.5;
        let b = null, near = Infinity;
        for(let z = Math.floor(mz) - 3; z <= Math.floor(mz) + 3; z++){
            for(let x = Math.floor(mx) - 3; x <= Math.floor(mx) + 3; x++){
                if (!inColumnBounds(x, z) || gr.cost[columnIndex(x, z)] === Infinity) continue;
                const d = Math.hypot(x + 0.5 - mx, z + 0.5 - mz);
                if (d < near) {
                    near = d;
                    b = [
                        x + 0.5,
                        z + 0.5
                    ];
                }
            }
        }
        if (!b) continue;
        const route = routeTo(gr, a, b);
        const r = route ? run(a, b, route) : null;
        if (r && r.length >= 4) return r;
    }
    return null;
}
export const bargeRun = defineFact('bargeRun', (f)=>riverRun(f));
export default defineRule({
    id: 'L41.river-barge',
    part: 'life',
    tier: 3,
    priority: 590,
    townWide: true,
    about: 'Reads: docks, river water (MAT_RIVER, or a channel), open water. Emits: one ship-call (barge) between two river docks, or between a river dock and the river mouth.',
    find ({ facts }) {
        const run = bargeRun(facts);
        return run ? [
            {
                anchor: key(Math.floor(run.a[0]), 0, Math.floor(run.a[1])),
                key: 'barge',
                data: run
            }
        ] : [];
    },
    apply (c, out, ctx) {
        const { a, b } = c.data;
        out.actor({
            type: 'ship-call',
            variant: 'barge',
            at: null,
            params: {
                look: hash(ctx.seed, 'L41', 'look') % 48,
                x: a[0],
                z: a[1],
                x2: b[0],
                z2: b[1]
            }
        });
    }
});
