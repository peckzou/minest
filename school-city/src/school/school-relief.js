const BUMPS = [
    [
        24,
        44,
        7.5,
        20
    ],
    [
        122,
        50,
        4.5,
        22
    ],
    [
        50,
        93,
        4,
        15
    ],
    [
        112,
        92,
        4.5,
        16
    ],
    [
        30,
        128,
        4,
        20
    ],
    [
        126,
        126,
        4.5,
        20
    ],
    [
        76,
        100,
        -2,
        26
    ],
    [
        76,
        78,
        -1.5,
        18
    ],
    [
        140,
        60,
        1.5,
        12
    ]
];
export function field(x, z) {
    let h = 2.4 + 1.5 * Math.sin(x / 14 + 1) * Math.cos(z / 11);
    for (const [bx, bz, amp, r] of BUMPS){
        const d2 = (x - bx) ** 2 + (z - bz) ** 2;
        h += amp * Math.exp(-d2 / (2 * (r / 2) ** 2));
    }
    return Math.max(1, h);
}
export function designRelief(inp) {
    const { size, area, natural, zone, water } = inp;
    const M = 12;
    const x0 = Math.max(5, area.x0 - M), x1 = Math.min(size - 6, area.x1 + M), z0 = Math.max(5, area.z0 - M), z1 = Math.min(size - 6, area.z1 + M);
    const at = (x, z)=>x + z * size;
    const inRegion = (x, z)=>x >= x0 && x <= x1 && z >= z0 && z <= z1;
    const T = new Int8Array(size * size).fill(-1);
    const isLand = new Uint8Array(size * size);
    const locked = new Uint8Array(size * size);
    for(let z = 0; z < size; z++){
        for(let x = 0; x < size; x++){
            const i = at(x, z);
            if (water[i]) continue;
            if (natural[i] >= 1 || inRegion(x, z) && zone[i]) isLand[i] = 1;
        }
    }
    const dist = new Int16Array(size * size).fill(99);
    const queue = [];
    for(let i = 0; i < size * size; i++){
        if (!isLand[i]) {
            dist[i] = 0;
            queue.push(i);
        }
    }
    for(let head = 0; head < queue.length; head++){
        const i = queue[head];
        const x = i % size, z = i / size | 0;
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
            if (nx < 0 || nz < 0 || nx >= size || nz >= size) continue;
            const n = at(nx, nz);
            if (dist[n] > dist[i] + 1) {
                dist[n] = dist[i] + 1;
                queue.push(n);
            }
        }
    }
    for(let z = z0; z <= z1; z++){
        for(let x = x0; x <= x1; x++){
            const i = at(x, z);
            if (!isLand[i]) {
                T[i] = 0;
                continue;
            }
            const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z);
            const w = Math.min(1, edge / M);
            const own = Math.max(1, natural[i]);
            let h = own * (1 - w) + field(x, z) * w;
            h = Math.min(h, 1 + dist[i]);
            T[i] = Math.max(1, Math.round(h));
        }
    }
    for (const r of inp.lots){
        let sum = 0, n = 0, cap = 99;
        for(let z = r.z0; z <= r.z1; z++){
            for(let x = r.x0; x <= r.x1; x++){
                if (!inRegion(x, z) || !isLand[at(x, z)]) continue;
                sum += T[at(x, z)];
                n++;
                cap = Math.min(cap, dist[at(x, z)]);
            }
        }
        if (n === 0) continue;
        const level = Math.max(1, Math.min(Math.round(sum / n), cap, 9));
        for(let z = r.z0; z <= r.z1; z++){
            for(let x = r.x0; x <= r.x1; x++){
                if (!inRegion(x, z) || !isLand[at(x, z)]) continue;
                T[at(x, z)] = level;
                locked[at(x, z)] = 1;
            }
        }
    }
    for(let pass = 0; pass < 300; pass++){
        let changed = false;
        for(let k = 0; k < 2; k++){
            for(let zi = z0; zi <= z1; zi++){
                for(let xi = x0; xi <= x1; xi++){
                    const x = k === 0 ? xi : x0 + x1 - xi, z = k === 0 ? zi : z0 + z1 - zi;
                    const i = at(x, z);
                    if (!isLand[i] || locked[i]) continue;
                    let lo = 1, hi = 99;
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
                        if (!inRegion(nx, nz) || !isLand[at(nx, nz)]) continue;
                        const t = T[at(nx, nz)];
                        lo = Math.max(lo, t - 1);
                        hi = Math.min(hi, t + 1);
                    }
                    const want = Math.min(Math.max(T[i], lo), Math.max(hi, 1));
                    if (want !== T[i]) {
                        T[i] = want;
                        changed = true;
                    }
                }
            }
        }
        if (!changed) break;
    }
    return T;
}
