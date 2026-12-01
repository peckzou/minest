import { columnIndex, key, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { CLAIM } from '../grower.js';
import { search } from '../frame.js';
import { fromSquare, rectFlat, rectFree, startDistrict, Local } from '../town.js';
import { joinedStreets, pave } from '../route.js';
import { D4 } from '../site.js';
function mills(g) {
    const out = [];
    const seen = new Set();
    for (const [c, b] of g.world.blocks){
        if (b.kind !== 'windmill' || seen.has(c & 16383)) continue;
        seen.add(c & 16383);
        out.push([
            c & 127,
            c >> 7 & 127
        ]);
    }
    return out;
}
function clearAround(g, x, z, r) {
    for(let dz = -r; dz <= r; dz++){
        for(let dx = -r; dx <= r; dx++){
            const nx = x + dx, nz = z + dz;
            if (!g.inMap(nx, nz)) return false;
            if (g.claimed(nx, nz, CLAIM.built | CLAIM.keep | CLAIM.clear)) return false;
            if (g.groundTaken(nx, nz)) return false;
        }
    }
    return true;
}
function airClear(g, x, z, top) {
    for(let dz = -2; dz <= 2; dz++)for(let dx = -2; dx <= 2; dx++)if ((dx || dz) && g.top(x + dx, z + dz) >= top) return false;
    return true;
}
function spareGardens(town, x, z) {
    const { g } = town;
    for(let dz = -2; dz <= 2; dz++){
        for(let dx = -2; dx <= 2; dx++){
            const nx = x + dx, nz = z + dz;
            if (!g.inMap(nx, nz) || g.world.floors.get(key(nx, g.h(nx, nz), nz)) !== 'garden') continue;
            const owner = town.districts.find((d)=>d.id === g.owner[columnIndex(nx, nz)]);
            if (!owner || !/^(wheat|windmill|mill)/.test(owner.name)) return false;
        }
    }
    return true;
}
function streetSteps(town) {
    const { g } = town;
    const dist = new Int32Array(SIZE_X * SIZE_Z).fill(1 << 20);
    const sq = town.districts.find((d)=>d.name === 'square') ?? town.districts.find((d)=>g.streetOf.includes(d.id));
    if (!sq) return dist;
    const roots = [];
    for(let i = 0; i < g.streetOf.length; i++)if (g.streetOf[i] === sq.id) roots.push(key(i % SIZE_X, g.h(i % SIZE_X, Math.floor(i / SIZE_X)), Math.floor(i / SIZE_X)));
    const queue = [];
    for (const c of joinedStreets(g, roots)){
        const i = columnIndex(keyX(c), keyZ(c));
        if (dist[i] === 0 || keyY(c) !== g.h(keyX(c), keyZ(c))) continue;
        dist[i] = 0;
        queue.push(i);
    }
    for(let q = 0; q < queue.length; q++){
        const i = queue[q], x = i % SIZE_X, z = Math.floor(i / SIZE_X);
        for (const [dx, dz] of D4){
            const nx = x + dx, nz = z + dz;
            if (!g.inMap(nx, nz) || g.h(nx, nz) === 0 || Math.abs(g.h(nx, nz) - g.h(x, z)) > 1) continue;
            const j = columnIndex(nx, nz);
            if (dist[j] <= dist[i] + 1 || g.groundTaken(nx, nz) || (g.claim[j] & (CLAIM.built | CLAIM.keep)) !== 0) continue;
            const fl = g.world.floors.get(key(nx, g.h(nx, nz), nz));
            if (fl !== undefined && fl !== 'path' && fl !== 'plaza') continue;
            dist[j] = dist[i] + 1;
            queue.push(j);
        }
    }
    return dist;
}
function reach(g, dist, x, z) {
    let best = 1 << 20;
    for (const [dx, dz] of D4){
        const nx = x + dx, nz = z + dz;
        if (!g.inMap(nx, nz) || g.h(nx, nz) === 0 || Math.abs(g.h(nx, nz) - g.h(x, z)) > 1) continue;
        best = Math.min(best, dist[columnIndex(nx, nz)]);
    }
    return best;
}
export function buildWindmill(town, form, n, anywhere = false) {
    const { g, site } = town;
    const others = mills(g);
    const toStreet = streetSteps(town);
    const spaced = (x, z)=>others.every(([mx, mz])=>Math.abs(mx - x) + Math.abs(mz - z) >= 7);
    const height = form === 'town' ? 2 : form === 'small' ? 2 : 2 + (g.rand('mill-height', n) < 0.5 ? 1 : 0);
    if (form === 'town') {
        let best = null;
        for(let z = 2; z < SIZE_Z - 2; z++){
            for(let x = 2; x < SIZE_X - 2; x++){
                if (!spaced(x, z) || !g.free(x, z) || g.groundTaken(x, z) || g.h(x, z) === 0) continue;
                if (g.world.floors.has(key(x, g.h(x, z), z))) continue;
                const d = fromSquare(town, x, z);
                if (d < 5 || d > 14) continue;
                let ok = true;
                for (const [dx, dz] of D4){
                    const nx = x + dx, nz = z + dz;
                    if (g.block(nx, g.h(nx, nz), nz) || g.world.floors.get(key(nx, g.h(nx, nz), nz)) === 'garden') ok = false;
                }
                if (!ok || reach(g, toStreet, x, z) > 0 || !spareGardens(town, x, z) || !airClear(g, x, z, g.h(x, z) + 4)) continue;
                let built = 0;
                for(let dz = -3; dz <= 3; dz++)for(let dx = -3; dx <= 3; dx++)if (g.groundTaken(x + dx, z + dz)) built++;
                const score = -built + g.rand('town-mill', x, z);
                if (built >= 8 && (!best || score < best[2])) best = [
                    x,
                    z,
                    score
                ];
            }
        }
        if (!best) return false;
        const [x, z] = best;
        startDistrict(town, `windmill-town${n}`, x, z);
        const h = g.h(x, z);
        g.stack('tower', x, z, 2, g.colorFor('tower', [
            [
                x,
                h,
                z
            ]
        ], `mill-tower${n}`));
        g.put('windmill', x, h + 2, z, 0);
        g.put('windmill', x, h + 3, z, 0);
        g.mark(x, z, CLAIM.built);
        for (const [dx, dz] of D4)g.mark(x + dx, z + dz, CLAIM.open | CLAIM.clear);
        return true;
    }
    const r = form === 'hill' || form === 'shore' ? 1 : 2;
    const found = search(g, `windmill-${form}${n}`, (f)=>{
        const x = f.ox, z = f.oz;
        const h = g.h(x, z);
        if (h === 0 || !spaced(x, z)) return null;
        const i = columnIndex(x, z);
        const water = site.waterDist[i];
        if (form === 'shore' ? water > 2 || water < 1 : water < 2) return null;
        if (!clearAround(g, x, z, r) || !spareGardens(town, x, z) || !airClear(g, x, z, h + height)) return null;
        if (form !== 'hill' && form !== 'shore') {
            const len = form === 'field' ? 3 : 2;
            if (rectFlat(g, f, 0, 0, len, 1) !== h || !rectFree(g, f, 1, 0, len, 1)) return null;
        }
        if ((form === 'small' || form === 'market') && rectFlat(g, f, -1, 0, -1, 0) !== h) return null;
        const d = fromSquare(town, x, z);
        let score;
        switch(form){
            case 'hill':
                if (h < 2) return null;
                score = -h * 3 - site.exposure[i] * 0.2 + Math.abs(d - 13) * 0.2;
                break;
            case 'shore':
                score = d * 0.3;
                break;
            case 'field':
                {
                    let near = 0;
                    for(let dz = -5; dz <= 5; dz++)for(let dx = -5; dx <= 5; dx++)if (g.world.floors.get(key(x + dx, g.h(x + dx, z + dz), z + dz)) === 'garden') near++;
                    if (near === 0) return null;
                    score = -near * 0.3 + Math.abs(d - 13) * 0.2;
                    break;
                }
            case 'market':
                if (d < 5 || d > 11 || reach(g, toStreet, x, z) > 2) return null;
                score = Math.abs(d - 7) * 0.5;
                break;
            default:
                if (d < 6) return null;
                score = Math.abs(d - 11) * 0.5;
        }
        const steps = reach(g, toStreet, x, z);
        if (steps > 8 && !anywhere) return null;
        if (steps > 8) score += 20;
        score += steps * 0.25;
        return {
            score,
            data: h
        };
    }, {
        turns: form === 'hill' || form === 'shore' ? [
            0
        ] : [
            0,
            1,
            2,
            3
        ]
    });
    if (!found) return false;
    const f = found.frame, h = found.data;
    const M = new Local(g, f);
    const d = startDistrict(town, `windmill-${form}${n}`, f.ox, f.oz);
    M.claim(-2, -2, 2, 2, CLAIM.open | CLAIM.clear);
    M.claim(0, 0, 0, 0, CLAIM.built);
    M.stack('windmill', 0, 0, height, 0);
    if (form !== 'hill' && form !== 'shore') {
        const len = form === 'field' ? 3 : 2;
        M.claim(1, 0, len, 1, CLAIM.built);
        for(let u = 1; u <= len; u++)for(let v = 0; v <= 1; v++)M.floor('garden', u, v, h);
        for(let u = 1; u <= len; u++)M.edge(u, h, 1, 2, 'fence');
        M.edge(len, h, 0, 1, 'fence');
        M.edge(len, h, 1, 1, 'fence');
    }
    if (form === 'small' || form === 'market') M.mark(-1, 0, CLAIM.built);
    if (form === 'small' || form === 'market') M.house(-1, 0, -1, 0, 1 + (g.rand('mill-cottage', n) < 0.5 ? 1 : 0), `mill-house${n}`);
    const doors = [
        [
            0,
            -1
        ],
        [
            0,
            1
        ],
        [
            -1,
            0
        ],
        [
            1,
            0
        ]
    ].map(([u, v])=>[
            f.x(u, v),
            f.z(u, v)
        ]).filter(([x, z])=>g.h(x, z) > 0 && Math.abs(g.h(x, z) - h) <= 1 && !g.groundTaken(x, z) && !g.claimed(x, z, CLAIM.built | CLAIM.keep)).filter(([x, z])=>{
        const fl = g.world.floors.get(key(x, g.h(x, z), z));
        return fl === undefined || fl === 'path' || fl === 'plaza';
    }).sort((a, b)=>toStreet[columnIndex(a[0], a[1])] - toStreet[columnIndex(b[0], b[1])]);
    for (const [x, z] of doors){
        if (pave(g, x, z)) {
            d.ways.push([
                x,
                z
            ]);
            break;
        }
    }
    return true;
}
export const MILL_PLANS = {
    harbour: {
        forms: [
            'shore',
            'hill',
            'small',
            'town'
        ],
        want: 2
    },
    marble: {
        forms: [
            'hill',
            'small',
            'shore'
        ],
        want: 2
    },
    castle: {
        forms: [
            'hill',
            'small',
            'town',
            'hill'
        ],
        want: 2
    },
    market: {
        forms: [
            'market',
            'small',
            'town',
            'hill'
        ],
        want: 2
    },
    river: {
        forms: [
            'small',
            'hill',
            'field',
            'town'
        ],
        want: 2
    },
    farming: {
        forms: [
            'field',
            'hill',
            'field',
            'small',
            'field'
        ],
        want: 3
    },
    hill: {
        forms: [
            'hill',
            'hill',
            'small',
            'hill',
            'town'
        ],
        want: 4
    },
    gardens: {
        forms: [
            'field',
            'small',
            'hill',
            'field',
            'town'
        ],
        want: 3
    }
};
export function buildWindmills(town, kind) {
    const plan = MILL_PLANS[kind] ?? {
        forms: [
            'hill',
            'small'
        ],
        want: 2
    };
    const count = ()=>mills(town.g).length;
    let n = 0;
    for (const form of [
        ...plan.forms,
        ...plan.forms,
        'small',
        'hill',
        'field',
        'market',
        'shore',
        'town'
    ]){
        if (count() >= plan.want) break;
        buildWindmill(town, form, n++);
    }
    for (const form of [
        'hill',
        'small'
    ]){
        if (count() >= 1) break;
        buildWindmill(town, form, n++, true);
    }
    return count();
}
