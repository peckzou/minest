import { columnIndex } from '../../core/grid.js';
import { CLAIM } from '../grower.js';
import { search } from '../frame.js';
import { chebFromSquare, fits, fromSquare, rectFlat, rectFree, startDistrict, Local } from '../town.js';
import { pave } from '../route.js';
function place(town, name, u1, v1, near, minD = 5, turns = [
    0,
    1,
    2,
    3
], ok = ()=>true) {
    const { g, site } = town;
    return search(g, name, (f)=>{
        if (!ok(f)) return null;
        if (!fits(g, f, 0, 0, u1, v1)) return null;
        const h = rectFlat(g, f, 0, 0, u1, v1);
        if (h < 0) return null;
        if (site.waterDist[columnIndex(f.x(u1 >> 1, v1 >> 1), f.z(u1 >> 1, v1 >> 1))] < 2) return null;
        const d = fromSquare(town, f.x(u1 >> 1, v1 >> 1), f.z(u1 >> 1, v1 >> 1));
        if (d < minD) return null;
        return {
            score: Math.abs(d - near),
            data: h
        };
    }, {
        turns
    });
}
export function buildVillageGreen(town, near = 9) {
    const { g } = town;
    const found = place(town, 'green', 7, 8, near, 6);
    if (!found) return false;
    const f = found.frame, h = found.data;
    const V = new Local(g, f);
    const d = startDistrict(town, 'village-green', f.x(4, 4), f.z(4, 4));
    V.claim(0, 0, 7, 8, CLAIM.built);
    for(let v = 0; v <= 8; v++)pave(g, f.x(0, v), f.z(0, v));
    for(let u = 1; u <= 7; u++){
        pave(g, f.x(u, 0), f.z(u, 0));
        pave(g, f.x(u, 8), f.z(u, 8));
    }
    for (const u of [
        1,
        3,
        5
    ]){
        V.house(u, 1, u, 1, 1 + (g.chance(0.5, 'green-n', u) ? 1 : 0), `green-n${u}`);
        V.house(u, 7, u, 7, 1 + (g.chance(0.5, 'green-s', u) ? 1 : 0), `green-s${u}`);
    }
    V.put('tree', 6, h, 4, 0);
    V.way(d, 0, 0);
    V.way(d, 0, 8);
    return true;
}
export function buildBarn(town, n, near = 14) {
    const { g } = town;
    const found = place(town, `barn${n}`, 8, 5, Math.max(near, 14), 10, [
        0,
        1,
        2,
        3
    ], (f)=>chebFromSquare(town, f, 0, 0, 3, 1) >= 9 && rectFree(g, f, -1, -1, 4, 2, CLAIM.street));
    if (!found) return false;
    const f = found.frame, h = found.data;
    const B = new Local(g, f);
    const d = startDistrict(town, `farm${n}`, f.x(4, 2), f.z(4, 2));
    B.claim(0, 0, 8, 4, CLAIM.built);
    B.claim(-1, -1, 4, 2, CLAIM.keep);
    for(let u = 0; u <= 8; u++)pave(g, f.x(u, 5), f.z(u, 5));
    for(let v = 0; v <= 2; v++)for(let u = 4; u <= 7; u++)B.floor('garden', u, v, h);
    B.house(0, 0, 3, 1, 1, `barn${n}`);
    B.house(0, 3, 1, 3, 2, `farmhouse${n}`);
    if (g.chance(0.5, 'farm-tree', n)) B.put('tree', 3, h, 3, 0);
    B.way(d, 0, 5);
    return true;
}
export function buildOrchard(town, n, near = 13) {
    const { g, site } = town;
    for (const [cols, rows] of [
        [
            4,
            3
        ],
        [
            3,
            3
        ],
        [
            3,
            2
        ]
    ]){
        const u1 = (cols - 1) * 2, v1 = (rows - 1) * 2;
        const found = place(town, `orchard${n}-${cols}${rows}`, u1, v1 + 1, near, 6, [
            0,
            1,
            2,
            3
        ], (f)=>{
            for(let v = 0; v <= v1; v += 2)for(let u = 0; u <= u1; u += 2)if (site.isSand(f.x(u, v), f.z(u, v))) return false;
            return true;
        });
        if (!found) continue;
        const f = found.frame, h = found.data;
        const O = new Local(g, f);
        const d = startDistrict(town, `orchard${n}`, f.x(u1 >> 1, v1 >> 1), f.z(u1 >> 1, v1 >> 1));
        O.claim(0, 0, u1, v1, CLAIM.built);
        O.claim(-1, -1, u1 + 1, -1, CLAIM.keep);
        O.claim(-1, 0, -1, v1, CLAIM.keep);
        O.claim(u1 + 1, 0, u1 + 1, v1, CLAIM.keep);
        for(let v = 0; v <= v1; v += 2)for(let u = 0; u <= u1; u += 2)O.put('tree', u, h, v, 0);
        for(let u = 0; u <= u1; u++)pave(g, f.x(u, v1 + 1), f.z(u, v1 + 1));
        O.way(d, 0, v1 + 1);
        return true;
    }
    return false;
}
export function buildSmithy(town, near = 7) {
    const { g } = town;
    const found = place(town, 'smithy', 2, 2, near, 4);
    if (!found) return false;
    const f = found.frame, h = found.data;
    const S = new Local(g, f);
    const d = startDistrict(town, 'smithy', f.x(1, 0), f.z(1, 0));
    S.claim(0, 0, 2, 1, CLAIM.built);
    S.house(1, 0, 2, 0, 1, 'smithy');
    S.stack('tower', 0, 0, 2, S.color('tower', [
        [
            0,
            h,
            0
        ]
    ], 'forge'));
    for(let u = 0; u <= 2; u++)pave(g, f.x(u, 2), f.z(u, 2));
    S.way(d, 0, 2);
    return true;
}
export function buildSchool(town, near = 9) {
    const { g } = town;
    const found = place(town, 'school', 5, 3, near, 5);
    if (!found) return false;
    const f = found.frame, h = found.data;
    const S = new Local(g, f);
    const d = startDistrict(town, 'school', f.x(1, 0), f.z(1, 0));
    S.claim(0, 0, 5, 2, CLAIM.built);
    for(let u = 0; u <= 5; u++)pave(g, f.x(u, 3), f.z(u, 3));
    S.house(0, 0, 1, 0, 1, 'school');
    for(let v = 0; v <= 2; v++)for(let u = 3; u <= 5; u++)S.floor('field', u, v, h);
    for(let u = 3; u <= 5; u++){
        S.edge(u, h, 0, 0, 'fence');
        S.edge(u, h, 2, 2, 'fence');
    }
    for(let v = 0; v <= 2; v++){
        S.edge(3, h, v, 3, 'fence');
        S.edge(5, h, v, 1, 'fence');
    }
    S.way(d, 0, 3);
    return true;
}
export function buildFields(town, near = 11) {
    const { g } = town;
    const grounds = [
        g.chance(0.5, 'fields-big') ? [
            4,
            6,
            [
                [
                    0,
                    0,
                    3,
                    5
                ]
            ]
        ] : [
            4,
            5,
            [
                [
                    0,
                    0,
                    3,
                    4
                ]
            ]
        ],
        g.chance(0.5, 'fields-long') ? [
            2,
            5,
            [
                [
                    0,
                    0,
                    1,
                    4
                ]
            ]
        ] : [
            3,
            6,
            [
                [
                    0,
                    0,
                    0,
                    5
                ],
                [
                    2,
                    0,
                    2,
                    2
                ]
            ]
        ],
        g.chance(0.5, 'fields-square') ? [
            4,
            4,
            [
                [
                    0,
                    0,
                    3,
                    3
                ]
            ]
        ] : [
            2,
            2,
            [
                [
                    0,
                    0,
                    1,
                    1
                ]
            ]
        ]
    ];
    let made = 0;
    for (const [i, [w, dd, rects]] of grounds.entries()){
        const found = place(town, `ground${i}`, w - 1, dd, near + i * 2, 6);
        if (!found) continue;
        const f = found.frame, h = found.data;
        const P = new Local(g, f);
        const d = startDistrict(town, made === 0 ? 'fields' : `fields${i}`, f.x(w >> 1, dd >> 1), f.z(w >> 1, dd >> 1));
        P.claim(0, 0, w - 1, dd - 1, CLAIM.built);
        for (const [u0, v0, u1, v1] of rects)for(let v = v0; v <= v1; v++)for(let u = u0; u <= u1; u++)P.floor('field', u, v, h);
        for(let u = 0; u < w; u++)pave(g, f.x(u, dd), f.z(u, dd));
        P.way(d, 0, dd);
        made++;
    }
    return made > 0;
}
export function buildPark(town, near = 10) {
    const { g } = town;
    const found = place(town, 'park', 4, 5, near, 5);
    if (!found) return false;
    const f = found.frame, h = found.data;
    const P = new Local(g, f);
    const d = startDistrict(town, 'park', f.x(2, 2), f.z(2, 2));
    P.claim(0, 0, 4, 4, CLAIM.built);
    for(let v = 0; v <= 4; v++)for(let u = 0; u <= 4; u++)P.floor('garden', u, v, h);
    const color = P.color('marble', [
        [
            1,
            h + 2,
            1
        ]
    ], 'bandstand');
    for (const [u, v] of [
        [
            1,
            1
        ],
        [
            2,
            1
        ],
        [
            1,
            2
        ],
        [
            2,
            2
        ]
    ]){
        P.put('pillar', u, h, v, 0);
        P.put('pillar', u, h + 1, v, 0);
    }
    for (const [u, v] of [
        [
            1,
            1
        ],
        [
            2,
            1
        ],
        [
            1,
            2
        ],
        [
            2,
            2
        ]
    ])P.put('marble', u, h + 2, v, color);
    for (const [u, v] of [
        [
            0,
            0
        ],
        [
            4,
            0
        ],
        [
            0,
            4
        ],
        [
            4,
            4
        ]
    ])P.put('tree', u, h, v, 0);
    for(let u = 0; u <= 4; u++)pave(g, f.x(u, 5), f.z(u, 5));
    P.way(d, 0, 5);
    return true;
}
export function buildFollyTower(town) {
    const { g, site } = town;
    const found = search(g, 'folly-tower', (f)=>{
        if (!fits(g, f, 0, 0, 0, 1)) return null;
        const i = columnIndex(f.ox, f.oz);
        if (site.waterDist[i] < 8 || g.h(f.ox, f.oz) === 0) return null;
        if (Math.abs(g.h(f.x(0, 1), f.z(0, 1)) - g.h(f.ox, f.oz)) > 1) return null;
        return {
            score: -g.h(f.ox, f.oz) * 2 + Math.abs(fromSquare(town, f.ox, f.oz) - 12) * 0.3,
            data: null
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
    const f = found.frame;
    const T = new Local(g, f);
    const d = startDistrict(town, 'folly-tower', f.ox, f.oz);
    T.claim(0, 0, 0, 0, CLAIM.built);
    T.claim(-1, -1, 1, 1, CLAIM.keep);
    T.stack('lighthouse', 0, 0, 5, 0);
    if (pave(g, f.x(0, 1), f.z(0, 1))) T.way(d, 0, 1);
    return true;
}
