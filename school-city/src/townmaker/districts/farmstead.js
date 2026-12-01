import { columnIndex, keyX, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { DEPTH } from '../../style/depth.js';
import { CLAIM } from '../grower.js';
import { fromSquare, startDistrict } from '../town.js';
function floorDistance(town) {
    const { g } = town;
    const dist = new Int32Array(SIZE_X * SIZE_Z).fill(-1);
    const queue = [];
    for (const c of g.world.floors.keys()){
        const i = columnIndex(keyX(c), keyZ(c));
        if (dist[i] === -1) {
            dist[i] = 0;
            queue.push(i);
        }
    }
    for(let q = 0; q < queue.length; q++){
        const i = queue[q];
        const x = i % SIZE_X, z = Math.floor(i / SIZE_X);
        for (const [dx, dz] of [
            [
                1,
                0
            ],
            [
                -1,
                0
            ],
            [
                0,
                1
            ],
            [
                0,
                -1
            ]
        ]){
            const nx = x + dx, nz = z + dz;
            if (nx < 0 || nz < 0 || nx >= SIZE_X || nz >= SIZE_Z) continue;
            const j = columnIndex(nx, nz);
            if (dist[j] === -1) {
                dist[j] = dist[i] + 1;
                queue.push(j);
            }
        }
    }
    return dist;
}
export function reserveFarmstead(town) {
    const { g, site } = town;
    const reach = Math.round(DEPTH.edgeReach) + 1;
    const dist = floorDistance(town);
    let best = null;
    let bestCost = Infinity;
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const i = columnIndex(x, z);
            if (g.h(x, z) === 0 || !g.free(x, z) || site.waterDist[i] < 2 || dist[i] < reach) continue;
            if (fromSquare(town, x, z) < 14) continue;
            let cost = 0;
            for(let dz = -reach; dz <= reach; dz++){
                for(let dx = -reach + Math.abs(dz); dx <= reach - Math.abs(dz); dx++)if (g.h(x + dx, z + dz) > 0 && g.free(x + dx, z + dz)) cost++;
            }
            if (cost < bestCost) {
                bestCost = cost;
                best = [
                    x,
                    z
                ];
            }
        }
    }
    if (!best || bestCost > Math.min(95, town.site.land * 0.11)) return;
    const [bx, bz] = best;
    for(let dz = -reach; dz <= reach; dz++){
        for(let dx = -reach + Math.abs(dz); dx <= reach - Math.abs(dz); dx++){
            if (!g.claimed(bx + dx, bz + dz, CLAIM.built)) g.mark(bx + dx, bz + dz, CLAIM.keep);
        }
    }
    town.farm = best;
}
export function buildFarmstead(town) {
    if (town.farm) {
        const { g } = town;
        const [x, z] = town.farm;
        const h = g.h(x, z);
        startDistrict(town, 'farmstead', x, z);
        g.put('house', x, h, z, g.colorFor('house', [
            [
                x,
                h,
                z
            ]
        ], 'farm'));
        if (g.h(x + 2, z) === h) g.put('house', x + 2, h, z, g.colorFor('house', [
            [
                x + 2,
                h,
                z
            ]
        ], 'barn'));
        g.put('tree', x + 1, h, z + 1, 0);
        return true;
    }
    const { g } = town;
    const reach = Math.round(DEPTH.edgeReach) + 1;
    const dist = new Int32Array(SIZE_X * SIZE_Z).fill(-1);
    const queue = [];
    for (const c of g.world.floors.keys()){
        const i = columnIndex(keyX(c), keyZ(c));
        if (dist[i] === -1) {
            dist[i] = 0;
            queue.push(i);
        }
    }
    if (queue.length === 0) return false;
    for(let q = 0; q < queue.length; q++){
        const i = queue[q];
        const x = i % SIZE_X, z = Math.floor(i / SIZE_X);
        for (const [dx, dz] of [
            [
                1,
                0
            ],
            [
                -1,
                0
            ],
            [
                0,
                1
            ],
            [
                0,
                -1
            ]
        ]){
            const nx = x + dx, nz = z + dz;
            if (nx < 0 || nz < 0 || nx >= SIZE_X || nz >= SIZE_Z) continue;
            const j = columnIndex(nx, nz);
            if (dist[j] === -1) {
                dist[j] = dist[i] + 1;
                queue.push(j);
            }
        }
    }
    let best = null;
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const i = columnIndex(x, z);
            if (dist[i] < reach || !g.free(x, z) || g.h(x, z) === 0 || g.groundTaken(x, z) || town.site.waterDist[i] < 2) continue;
            if (!best || dist[i] > dist[columnIndex(best[0], best[1])]) best = [
                x,
                z
            ];
        }
    }
    if (!best) return false;
    const [x, z] = best;
    startDistrict(town, 'farmstead', x, z);
    const h = g.h(x, z);
    g.put('house', x, h, z, g.colorFor('house', [
        [
            x,
            h,
            z
        ]
    ], 'farm'));
    g.mark(x, z, CLAIM.built);
    for (const [dx, dz] of [
        [
            2,
            0
        ],
        [
            0,
            2
        ],
        [
            -2,
            0
        ],
        [
            0,
            -2
        ]
    ]){
        const bx = x + dx, bz = z + dz;
        if (g.free(bx, bz) && g.h(bx, bz) === h && !g.groundTaken(bx, bz) && dist[columnIndex(bx, bz)] >= reach) {
            g.put('house', bx, h, bz, g.colorFor('house', [
                [
                    bx,
                    h,
                    bz
                ]
            ], 'barn'));
            g.mark(bx, bz, CLAIM.built);
            break;
        }
    }
    return true;
}
