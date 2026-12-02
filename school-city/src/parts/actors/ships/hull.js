import { face, faceMirror, flat, unit } from '../boats/hull.js';
const clamp01 = (v)=>v < 0 ? 0 : v > 1 ? 1 : v;
export const smooth = (v)=>{
    const x = clamp01(v);
    return x * x * (3 - 2 * x);
};
const sub = (a, b)=>[
        a[0] - b[0],
        a[1] - b[1],
        a[2] - b[2]
    ];
const cross = (a, b)=>[
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
const UP = [
    0,
    1,
    0
];
const mirror = (p)=>[
        -p[0],
        p[1],
        p[2]
    ];
export function shipShape(spec) {
    const half = spec.beam / 2;
    const keel = (t)=>{
        const f = clamp01((t - 0.6) / 0.4), a = clamp01((0.25 - t) / 0.25);
        return spec.draft * (1 - 0.7 * f * f) * (1 - 0.3 * a * a);
    };
    const plan = (t)=>{
        if (t <= spec.widest) {
            const a = (spec.widest - t) / spec.widest;
            return half * (spec.transom + (1 - spec.transom) * (1 - a * a));
        }
        const u = clamp01((t - spec.widest) / (1 - spec.widest));
        return half * Math.max(0, 1 - u * u) ** spec.bowPoint;
    };
    const outer = (t, y)=>{
        const k = keel(t);
        const p = spec.round + (spec.vee - spec.round) * smooth((t - 0.5) / 0.5);
        if (y <= spec.widestY) return plan(t) * clamp01((y + k) / (spec.widestY + k)) ** p;
        return plan(t) * Math.max(0.55, 1 - spec.tumble * (y - spec.widestY) ** 1.15);
    };
    const deck = (t)=>{
        for (const d of spec.decks)if (t >= d.t0 - 1e-9 && t <= d.t1 + 1e-9) return d.y;
        return spec.decks[spec.decks.length - 1].y;
    };
    const l0 = spec.length - spec.stemRake * spec.rail(1) - spec.transomRake * spec.rail(0);
    const z = (t, y)=>(t - 0.5) * l0 + spec.stemRake * y * t * t * t - spec.transomRake * y * (1 - t) ** 3;
    return {
        spec,
        z,
        t: (zz)=>zz / l0 + 0.5,
        keel,
        outer,
        inner: (t, y)=>Math.max(0, outer(t, y) - spec.skin),
        deck,
        rail: spec.rail
    };
}
const WALE_T = [
    0.015,
    0.97
];
export function drawShipHull(b, spec, colors, bands) {
    const hull = shipShape(spec);
    const ts = spec.stations;
    const n = ts.length - 1;
    const rowsOf = (t)=>{
        const top = hull.rail(t), k = -hull.keel(t);
        const cap = (y)=>Math.min(top, y);
        return [
            k,
            k * 0.45,
            0,
            cap(bands.boot),
            cap(bands.wale[0]),
            cap(bands.wale[1]),
            cap((bands.wale[1] + top) / 2),
            top
        ];
    };
    const ROWS = 8;
    const grid = ts.map((t)=>rowsOf(t).map((y)=>[
                hull.outer(t, y),
                y,
                hull.z(t, y)
            ]));
    const normalAt = (g, i, j, rows)=>{
        let up = sub(g[i][Math.min(rows - 1, j + 1)], g[i][Math.max(0, j - 1)]);
        for(let k = 2; Math.hypot(up[0], up[1], up[2]) < 1e-6 && k < rows; k++)up = sub(g[i][Math.min(rows - 1, j + k)], g[i][Math.max(0, j - k)]);
        const along = sub(g[Math.min(n, i + 1)][j], g[Math.max(0, i - 1)][j]);
        return unit(cross(up, along), [
            1,
            0,
            0
        ]);
    };
    const outerN = grid.map((row, i)=>row.map((_, j)=>normalAt(grid, i, j, ROWS)));
    const bandColor = [
        colors.bottom,
        colors.bottom,
        colors.boot,
        colors.hull,
        colors.hull,
        colors.upper,
        colors.upper
    ];
    b.with({
        ink: 'hull'
    }, ()=>{
        for(let j = 0; j + 1 < ROWS; j++){
            b.setColor(bandColor[j]);
            for(let i = 0; i < n; i++){
                const p = [
                    grid[i][j],
                    grid[i + 1][j],
                    grid[i + 1][j + 1],
                    grid[i][j + 1]
                ];
                const q = [
                    outerN[i][j],
                    outerN[i + 1][j],
                    outerN[i + 1][j + 1],
                    outerN[i][j + 1]
                ];
                face(b, p, q);
                faceMirror(b, p, q);
            }
        }
        const stern = grid[0];
        b.setColor(colors.upper);
        const outline = [
            ...stern.slice(2).map(mirror),
            ...stern.slice(2).reverse()
        ];
        flat(b, [
            [
                0,
                0,
                stern[2][2]
            ],
            ...outline
        ], [
            0,
            0,
            -1
        ]);
        b.setColor(colors.bottom);
        flat(b, [
            stern[0],
            stern[1],
            stern[2],
            mirror(stern[2]),
            mirror(stern[1])
        ], [
            0,
            0,
            -1
        ]);
    });
    wale(b, hull, bands.wale[0], bands.wale[1], bands.waleOut, WALE_T[0], WALE_T[1], colors.wale, 'wale');
    b.with({
        ink: 'rail',
        color: colors.rail
    }, ()=>{
        for(let i = 0; i < n; i++){
            const a = grid[i][ROWS - 1], c = grid[i + 1][ROWS - 1];
            const ai = [
                Math.max(0, a[0] - spec.skin),
                a[1],
                a[2]
            ], ci = [
                Math.max(0, c[0] - spec.skin),
                c[1],
                c[2]
            ];
            face(b, [
                a,
                c,
                ci,
                ai
            ], [
                UP,
                UP,
                UP,
                UP
            ]);
            faceMirror(b, [
                a,
                c,
                ci,
                ai
            ], [
                UP,
                UP,
                UP,
                UP
            ]);
        }
        const top = grid[0][ROWS - 1];
        const tx = Math.max(0, top[0] - spec.skin);
        face(b, [
            [
                -top[0],
                top[1],
                top[2]
            ],
            [
                top[0],
                top[1],
                top[2]
            ],
            [
                tx,
                top[1],
                top[2] + spec.skin
            ],
            [
                -tx,
                top[1],
                top[2] + spec.skin
            ]
        ], [
            UP,
            UP,
            UP,
            UP
        ]);
    });
    const decks = spec.decks;
    decks.forEach((d)=>{
        const dts = ts.filter((t)=>t >= d.t0 - 1e-9 && t <= d.t1 + 1e-9);
        b.with({
            ink: 'bulwark',
            color: colors.upper
        }, ()=>{
            for(let i = 0; i + 1 < dts.length; i++){
                const a = dts[i], c = dts[i + 1];
                const p = [
                    [
                        hull.inner(a, d.y),
                        d.y,
                        hull.z(a, d.y)
                    ],
                    [
                        hull.inner(c, d.y),
                        d.y,
                        hull.z(c, d.y)
                    ],
                    [
                        hull.inner(c, hull.rail(c)),
                        hull.rail(c),
                        hull.z(c, hull.rail(c))
                    ],
                    [
                        hull.inner(a, hull.rail(a)),
                        hull.rail(a),
                        hull.z(a, hull.rail(a))
                    ]
                ];
                const nIn = unit([
                    -1,
                    0.08,
                    0
                ]);
                face(b, p, [
                    nIn,
                    nIn,
                    nIn,
                    nIn
                ]);
                faceMirror(b, p, [
                    nIn,
                    nIn,
                    nIn,
                    nIn
                ]);
            }
            if (d.t0 <= 1e-9) {
                const y0 = d.y, y1 = hull.rail(0);
                const x0 = hull.inner(0, y0), x1 = hull.inner(0, y1);
                const z0 = hull.z(0, y0) + spec.skin, z1 = hull.z(0, y1) + spec.skin;
                flat(b, [
                    [
                        -x0,
                        y0,
                        z0
                    ],
                    [
                        x0,
                        y0,
                        z0
                    ],
                    [
                        x1,
                        y1,
                        z1
                    ],
                    [
                        -x1,
                        y1,
                        z1
                    ]
                ], [
                    0,
                    0,
                    1
                ]);
            }
        });
        b.with({
            ink: 'deck',
            color: colors.deck
        }, ()=>{
            for(let i = 0; i + 1 < dts.length; i++){
                const a = dts[i], c = dts[i + 1];
                const xa = hull.inner(a, d.y) + 0.002, xc = hull.inner(c, d.y) + 0.002;
                const za = hull.z(a, d.y) + (a <= 1e-9 ? spec.skin : 0), zc = hull.z(c, d.y);
                face(b, [
                    [
                        -xa,
                        d.y,
                        za
                    ],
                    [
                        xa,
                        d.y,
                        za
                    ],
                    [
                        xc,
                        d.y,
                        zc
                    ],
                    [
                        -xc,
                        d.y,
                        zc
                    ]
                ], [
                    UP,
                    UP,
                    UP,
                    UP
                ]);
            }
        });
    });
    for(let i = 0; i + 1 < decks.length; i++){
        const a = decks[i], c = decks[i + 1];
        if (Math.abs(a.y - c.y) < 1e-6) continue;
        const t = a.t1;
        const lo = Math.min(a.y, c.y), hi = Math.max(a.y, c.y);
        const toward = a.y > c.y ? 1 : -1;
        const x0 = hull.inner(t, lo), x1 = hull.inner(t, hi);
        const z0 = hull.z(t, lo), z1 = hull.z(t, hi);
        b.with({
            ink: `bulkhead${i}`,
            color: colors.bulkhead
        }, ()=>flat(b, [
                [
                    -x0,
                    lo,
                    z0
                ],
                [
                    x0,
                    lo,
                    z0
                ],
                [
                    x1,
                    hi,
                    z1
                ],
                [
                    -x1,
                    hi,
                    z1
                ]
            ], [
                0,
                0,
                toward
            ]));
    }
    return hull;
}
export function wale(b, hull, y0, y1, out, t0, t1, color, ink) {
    b.with({
        ink,
        color
    }, ()=>{
        const wt = hull.spec.stations.filter((t)=>t > t0 && t < t1);
        wt.unshift(t0);
        wt.push(t1);
        const pt = (t, y, o)=>[
                hull.outer(t, y) + o,
                y,
                hull.z(t, y)
            ];
        for (const side of [
            1,
            -1
        ]){
            const s = (p)=>side > 0 ? p : mirror(p);
            for(let i = 0; i + 1 < wt.length; i++){
                const a = wt[i], c = wt[i + 1];
                const nOut = [
                    side,
                    0,
                    0
                ];
                face(b, [
                    s(pt(a, y0, out)),
                    s(pt(c, y0, out)),
                    s(pt(c, y1, out)),
                    s(pt(a, y1, out))
                ], [
                    nOut,
                    nOut,
                    nOut,
                    nOut
                ]);
                face(b, [
                    s(pt(a, y1, 0)),
                    s(pt(a, y1, out)),
                    s(pt(c, y1, out)),
                    s(pt(c, y1, 0))
                ], [
                    UP,
                    UP,
                    UP,
                    UP
                ]);
                const dn = [
                    0,
                    -1,
                    0
                ];
                face(b, [
                    s(pt(a, y0, 0)),
                    s(pt(a, y0, out)),
                    s(pt(c, y0, out)),
                    s(pt(c, y0, 0))
                ], [
                    dn,
                    dn,
                    dn,
                    dn
                ]);
            }
            for (const [t, dir] of [
                [
                    wt[0],
                    -1
                ],
                [
                    wt[wt.length - 1],
                    1
                ]
            ]){
                flat(b, [
                    s(pt(t, y0, 0)),
                    s(pt(t, y0, out)),
                    s(pt(t, y1, out)),
                    s(pt(t, y1, 0))
                ], [
                    0,
                    0,
                    dir
                ]);
            }
        }
    });
}
export function onSide(hull, t, y, side, out = 0) {
    return [
        side * (hull.outer(t, y) + out),
        y,
        hull.z(t, y)
    ];
}
export function sidePanel(b, hull, t, y, w, h, side, out) {
    const zc = hull.z(t, y);
    const ta = hull.t(zc - w / 2), tc = hull.t(zc + w / 2);
    const p = (tt, yy)=>[
            side * (hull.outer(tt, yy) + out),
            yy,
            hull.z(tt, yy) + (hull.z(t, y) - hull.z(t, yy))
        ];
    flat(b, [
        p(ta, y - h / 2),
        p(tc, y - h / 2),
        p(tc, y + h / 2),
        p(ta, y + h / 2)
    ], [
        side,
        0,
        0
    ]);
}
