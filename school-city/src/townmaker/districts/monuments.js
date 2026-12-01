import { columnIndex, key, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { CLAIM } from '../grower.js';
import { search } from '../frame.js';
import { fits, fromSquare, rectFlat, startDistrict, Local } from '../town.js';
import { pave } from '../route.js';
export function buildAcropolis(town) {
    const { g } = town;
    const found = search(g, 'temple', (f)=>{
        if (!fits(g, f, 0, 0, 3, 8)) return null;
        const h = rectFlat(g, f, 0, 0, 3, 8);
        if (h < 0) return null;
        const d = fromSquare(town, f.x(1, 8), f.z(1, 8));
        if (d < 7) return null;
        return {
            score: Math.abs(d - 13) - h * 1.5,
            data: h
        };
    }, {
        turns: [
            1,
            2
        ]
    });
    if (!found) return false;
    const f = found.frame;
    const h = found.data;
    const A = new Local(g, f);
    const d = startDistrict(town, 'acropolis', f.x(1, 4), f.z(1, 4));
    A.claim(0, 0, 3, 8, CLAIM.built);
    A.claim(-1, -1, 4, 9, CLAIM.open);
    for(let v = 0; v <= 3; v++)for(let u = 0; u <= 3; u++)if (!(u >= 1 && u <= 2 && v >= 1)) A.floor('plaza', u, v, h);
    for(let v = 4; v <= 8; v++)for (const u of [
        0,
        3
    ])pave(g, f.x(u, v), f.z(u, v));
    for(let u = 1; u <= 2; u++)pave(g, f.x(u, 8), f.z(u, 8));
    const marble = A.color('marble', [
        [
            1,
            h + 2,
            1
        ]
    ], 'temple');
    for(let v = 1; v <= 3; v++)for(let u = 1; u <= 2; u++)A.stack('pillar', u, v, 2, 0);
    for(let v = 1; v <= 3; v++)for(let u = 1; u <= 2; u++)A.put('marble', u, h + 2, v, marble);
    const steps = (marble + 4) % 8;
    for(let u = 1; u <= 2; u++){
        A.stack('marble', u, 7, 1, steps);
        A.stack('marble', u, 6, 2, steps);
        A.stack('marble', u, 5, 3, steps);
        A.stack('marble', u, 4, 3, steps);
    }
    A.way(d, 0, 8);
    A.way(d, 3, 8);
    const camp = search(g, 'campanile', (c)=>{
        if (!fits(g, c, 0, 0, 0, 0)) return null;
        const dist = Math.abs(c.ox - f.x(1, 4)) + Math.abs(c.oz - f.z(1, 4));
        if (dist < 4) return null;
        return {
            score: dist,
            data: null
        };
    }, {
        turns: [
            0
        ]
    });
    if (camp) {
        const C = new Local(g, camp.frame);
        C.claim(0, 0, 0, 0, CLAIM.built);
        C.claim(-1, -1, 1, 1, CLAIM.keep);
        C.stack('tower', 0, 0, 7, C.color('tower', [
            [
                0,
                g.h(camp.frame.ox, camp.frame.oz),
                0
            ]
        ], 'campanile'));
        if (g.h(camp.frame.x(0, 1), camp.frame.z(0, 1)) > 0) {
            pave(g, camp.frame.x(0, 2), camp.frame.z(0, 2));
            d.ways.push([
                camp.frame.x(0, 2),
                camp.frame.z(0, 2)
            ]);
        }
    }
    const bel = search(g, 'belvedere', (b)=>{
        if (!fits(g, b, 0, 0, 1, 3)) return null;
        const bh = rectFlat(g, b, 0, 0, 1, 3);
        if (bh < 0) return null;
        const dist = Math.abs(b.ox - f.x(1, 4)) + Math.abs(b.oz - f.z(1, 4));
        if (dist < 5 || town.site.waterDist[columnIndex(b.ox, b.oz)] < 3) return null;
        return {
            score: dist - bh,
            data: bh
        };
    }, {
        turns: [
            0
        ]
    });
    if (bel) {
        const B = new Local(g, bel.frame);
        const bh = bel.data;
        B.claim(-1, -1, 2, 2, CLAIM.built);
        B.mark(0, 3, CLAIM.open);
        const c = B.color('marble', [
            [
                0,
                bh,
                0
            ]
        ], 'belvedere');
        for(let v = 0; v <= 1; v++)for(let u = 0; u <= 1; u++)B.put('marble', u, bh, v, c);
        for(let u = 0; u <= 1; u++)B.edge(u, bh + 1, 0, 0, 'fence');
        for(let v = 0; v <= 1; v++)B.edge(1, bh + 1, v, 1, 'fence');
        B.edge(0, bh + 1, 0, 3, 'fence');
        pave(g, bel.frame.x(0, 3), bel.frame.z(0, 3));
        g.stairs(bel.frame.x(0, 2), bel.frame.z(0, 2), bel.frame.dir(0));
        d.ways.push([
            bel.frame.x(0, 3),
            bel.frame.z(0, 3)
        ]);
    }
    return true;
}
export function buildChapel(town) {
    const { g } = town;
    const found = search(g, 'chapel', (f)=>{
        if (!fits(g, f, 0, -3, 3, 1)) return null;
        const h = rectFlat(g, f, 0, -3, 3, 1);
        if (h < 0) return null;
        const d = fromSquare(town, f.x(1, 1), f.z(1, 1));
        if (d < 6) return null;
        return {
            score: Math.abs(d - 9),
            data: h
        };
    });
    if (!found) return false;
    const f = found.frame;
    const h = found.data;
    const C = new Local(g, f);
    const d = startDistrict(town, 'chapel', f.x(1, 0), f.z(1, 0));
    C.claim(0, -3, 3, 1, CLAIM.built);
    C.claim(-1, -4, 4, 2, CLAIM.open);
    for(let u = -1; u <= 3; u++)pave(g, f.x(u, 1), f.z(u, 1));
    pave(g, f.x(1, 2), f.z(1, 2));
    C.house(0, 0, 2, 0, 2, 'chapel');
    C.stack('tower', 3, 0, 5, C.color('tower', [
        [
            3,
            h,
            0
        ]
    ], 'steeple'));
    C.put('arch', 1, h + 1, -1, 0);
    for(let v = -3; v <= -1; v++)for(let u = 0; u <= 2; u++)C.floor('garden', u, v, h);
    for(let u = 0; u <= 2; u++)C.edge(u, h, -3, 0, 'wall');
    for(let v = -3; v <= -1; v++){
        C.edge(0, h, v, 3, 'wall');
        C.edge(2, h, v, 1, 'wall');
    }
    C.way(d, 1, 2);
    C.way(d, -1, 1);
    return true;
}
export function buildLighthouse(town) {
    const { g, site } = town;
    const found = search(g, 'lighthouse', (f)=>{
        if (!g.free(f.ox, f.oz) || !g.free(f.x(0, 1), f.z(0, 1)) || !g.free(f.x(1, 1), f.z(1, 1))) return null;
        const h = g.h(f.ox, f.oz);
        if (h === 0 || g.h(f.x(0, 1), f.z(0, 1)) !== h || g.h(f.x(1, 1), f.z(1, 1)) !== h) return null;
        if (site.waterDist[columnIndex(f.ox, f.oz)] !== 1) return null;
        const way = g.h(f.x(0, 2), f.z(0, 2));
        if (way === 0 || Math.abs(way - h) > 1 || !g.free(f.x(0, 2), f.z(0, 2))) return null;
        const d = fromSquare(town, f.ox, f.oz);
        return {
            score: -site.exposure[columnIndex(f.ox, f.oz)] + (d < 10 ? 10 : 0) + d * 0.1,
            data: h
        };
    });
    if (!found) return false;
    const f = found.frame;
    const L = new Local(g, f);
    const d = startDistrict(town, 'lighthouse', f.ox, f.oz);
    L.claim(0, 0, 1, 1, CLAIM.built);
    pave(g, f.x(0, 2), f.z(0, 2));
    L.stack('lighthouse', 0, 0, 6, 0);
    L.house(0, 1, 1, 1, 1, 'keeper');
    L.way(d, 0, 2);
    return true;
}
export function buildWatchtower(town) {
    const { g, site } = town;
    const found = search(g, 'watchtower', (f)=>{
        if (!fits(g, f, 0, 0, 0, 1, 3)) return null;
        const h = g.h(f.ox, f.oz);
        if (h === 0 || h === site.maxH) return null;
        if (Math.abs(g.h(f.x(0, 1), f.z(0, 1)) - h) > 1 || g.h(f.x(0, 1), f.z(0, 1)) === 0) return null;
        const d = fromSquare(town, f.ox, f.oz);
        if (d < 10) return null;
        return {
            score: -h * 2 + Math.abs(d - 16) * 0.3,
            data: h
        };
    }, {
        turns: [
            0,
            1,
            2,
            3
        ]
    });
    if (!found) return false;
    const W = new Local(g, found.frame);
    const d = startDistrict(town, 'watchtower', found.frame.ox, found.frame.oz);
    W.claim(0, 0, 0, 0, CLAIM.built);
    W.claim(-1, -1, 1, 1, CLAIM.keep);
    W.stack('tower', 0, 0, 4, W.color('tower', [
        [
            0,
            found.data,
            0
        ]
    ], 'watch'));
    d.anyWay = true;
    for (const [u, v] of [
        [
            0,
            1
        ],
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
            -1
        ]
    ])if (g.h(found.frame.x(u, v), found.frame.z(u, v)) > 0) W.way(d, u, v);
    return true;
}
export function buildHilltop(town) {
    const { g, site } = town;
    const top = site.maxH;
    const tops = [];
    for(let z = 0; z < SIZE_Z; z++)for(let x = 0; x < SIZE_X; x++)if (g.h(x, z) === top && g.free(x, z)) tops.push([
        x,
        z
    ]);
    if (tops.length === 0 || top < 2) return false;
    const d = startDistrict(town, 'hilltop', tops[0][0], tops[0][1]);
    const clearAround = (x, z, r)=>{
        for(let dz = -r; dz <= r; dz++){
            for(let dx = -r + Math.abs(dz); dx <= r - Math.abs(dz); dx++){
                if (!g.inMap(x + dx, z + dz)) continue;
                if (g.claimed(x + dx, z + dz, CLAIM.built)) return false;
                for(let y = 0; y < 12; y++)if (g.world.blocks.has(key(x + dx, y, z + dz))) return false;
            }
        }
        return true;
    };
    const obsOk = ([x, z])=>g.free(x, z) && site.waterDist[columnIndex(x, z)] > 4 && clearAround(x, z, 1);
    const lookOk = ([x, z])=>g.free(x, z) && clearAround(x, z, 3);
    const order = g.chance(0.5, 'hill-first') ? [
        'obs',
        'look'
    ] : [
        'look',
        'obs'
    ];
    let made = 0;
    for (const what of order){
        const spots = tops.filter((p)=>what === 'obs' ? obsOk(p) : lookOk(p));
        if (spots.length === 0) continue;
        const [x, z] = spots[Math.floor(g.rand('hill', what) * spots.length)];
        if (what === 'obs') {
            g.stack('tower', x, z, 4, g.colorFor('tower', [
                [
                    x,
                    top,
                    z
                ]
            ], 'observatory'));
            g.mark(x, z, CLAIM.built);
        } else {
            g.put('house', x, top, z, g.colorFor('house', [
                [
                    x,
                    top,
                    z
                ]
            ], 'lookout'));
            for(let dz = -3; dz <= 3; dz++)for(let dx = -3 + Math.abs(dz); dx <= 3 - Math.abs(dz); dx++)g.mark(x + dx, z + dz, CLAIM.clear);
            g.mark(x, z, CLAIM.built);
        }
        made++;
        const sub = startDistrict(town, what === 'obs' ? 'observatory' : 'lookout', x, z);
        sub.anyWay = true;
        for (const [dx, dz] of [
            [
                0,
                1
            ],
            [
                1,
                0
            ],
            [
                0,
                -1
            ],
            [
                -1,
                0
            ]
        ]){
            const wx = x + dx, wz = z + dz;
            if (g.h(wx, wz) > 0 && Math.abs(g.h(wx, wz) - top) <= 1 && !g.groundTaken(wx, wz)) sub.ways.push([
                wx,
                wz
            ]);
        }
        g.district = d.id;
    }
    let pines = 0;
    for(let z = 0; z < SIZE_Z && pines < 6; z++){
        for(let x = 0; x < SIZE_X && pines < 6; x++){
            if (g.h(x, z) < 4 || !g.free(x, z) || g.groundTaken(x, z)) continue;
            if (!g.chance(0.18, 'pine', x, z)) continue;
            if (g.put('tree', x, g.h(x, z), z, 0)) {
                g.mark(x, z, CLAIM.built);
                pines++;
            }
        }
    }
    return made > 0;
}
export function buildCliffHouse(town) {
    const { g, site } = town;
    for (const w of [
        2,
        1
    ]){
        const found = search(g, `cliff-house${w}`, (f)=>{
            if (!fits(g, f, 0, 0, w - 1, 0, 0) || !fits(g, f, 0, 0, w - 1, 1)) return null;
            const h = rectFlat(g, f, 0, 0, w - 1, 0);
            if (h < 0) return null;
            if (g.h(f.x(0, -1), f.z(0, -1)) < h + 2) return null;
            for(let u = 0; u < w; u++)if (site.waterDist[columnIndex(f.x(u, 0), f.z(u, 0))] < 2) return null;
            const front = g.h(f.x(0, 1), f.z(0, 1));
            if (front === 0 || Math.abs(front - h) > 1) return null;
            return {
                score: fromSquare(town, f.ox, f.oz) * 0.2,
                data: h
            };
        });
        if (!found) continue;
        const f = found.frame;
        const C = new Local(g, f);
        const d = startDistrict(town, 'cliff-house', f.ox, f.oz);
        C.claim(0, 0, w - 1, 0, CLAIM.built);
        C.claim(-1, 0, w, 1, CLAIM.keep);
        C.house(0, 0, w - 1, 0, 2, 'cliff');
        const [wx, wz] = [
            f.x(0, 2),
            f.z(0, 2)
        ];
        if (g.h(wx, wz) > 0 && Math.abs(g.h(wx, wz) - g.h(f.x(0, 1), f.z(0, 1))) <= 1 && pave(g, wx, wz)) C.way(d, 0, 2);
        return true;
    }
    return false;
}
