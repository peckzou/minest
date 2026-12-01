import { DIR4 } from '../../core/grid.js';
import { rotationY, translation } from '../../core/mat4.js';
import { PATTERN } from '../mesh.js';
import { normalOf, offset, TAN8 } from '../../rules/roles/pavilion.lib.js';
import { PALETTE } from '../../style/palette.js';
export { cellOf, offset, pavilionLayout } from '../../rules/roles/pavilion.lib.js';
import { cellOf } from '../../rules/roles/pavilion.lib.js';
export function drawPavilionColumns(b, pv, cx, cz, color, shade) {
    let n = 0;
    const r = pv.radius;
    const y0 = pv.floor, y1 = pv.architrave;
    for (const p of pv.columns){
        const [x, z] = cellOf(p);
        if (x !== cx || z !== cz) continue;
        n++;
        b.at(translation(p[0], 0, p[1]), ()=>{
            b.with({
                color: shade,
                pattern: PATTERN.none,
                ink: 'col-base'
            }, ()=>{
                b.boxAt([
                    0,
                    y0,
                    0
                ], [
                    r * 2 + 0.06,
                    0.05,
                    r * 2 + 0.06
                ], {
                    skip: [
                        'bottom'
                    ]
                });
                b.lathe([
                    [
                        r + 0.022,
                        y0 + 0.05
                    ],
                    [
                        r + 0.026,
                        y0 + 0.075
                    ],
                    [
                        r + 0.004,
                        y0 + 0.1
                    ]
                ], {
                    segments: 8
                });
            });
            const neck = y1 - 0.11;
            b.with({
                color,
                pattern: PATTERN.marble,
                ink: 'col-shaft'
            }, ()=>b.lathe([
                    [
                        r + 0.006,
                        y0 + 0.1
                    ],
                    [
                        r + 0.004,
                        y0 + 0.1 + (neck - y0) * 0.35
                    ],
                    [
                        r - 0.006,
                        neck
                    ]
                ], {
                    segments: 8
                }));
            b.with({
                color: shade,
                pattern: PATTERN.none,
                ink: 'col-cap'
            }, ()=>{
                b.lathe([
                    [
                        r - 0.006,
                        neck
                    ],
                    [
                        r + 0.012,
                        neck + 0.02
                    ],
                    [
                        r + 0.012,
                        neck + 0.035
                    ],
                    [
                        r + 0.04,
                        y1 - 0.035
                    ]
                ], {
                    segments: 8
                });
                b.boxAt([
                    0,
                    y1 - 0.035,
                    0
                ], [
                    r * 2 + 0.1,
                    0.035,
                    r * 2 + 0.1
                ], {
                    skip: [
                        'top'
                    ]
                });
            });
        });
    }
    return n;
}
export function doorBays(pv, entries) {
    const cols = pv.columns, n = cols.length;
    const open = new Set();
    const cross = (p, q, a, c)=>{
        const s = (u, v, w)=>(v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
        return s(p, q, a) * s(p, q, c) < 0 && s(a, c, p) * s(a, c, q) < 0;
    };
    for (const e of entries){
        const [dx, dz] = DIR4[e.dir];
        const p = [
            e.cell[0] + 0.5,
            e.cell[1] + 0.5
        ], q = [
            p[0] + dx,
            p[1] + dz
        ];
        for(let i = 0; i < n; i++)if (cross(p, q, cols[i], cols[(i + 1) % n])) open.add(i);
    }
    for(let i = 0; i < n; i++)if (open.has((i + n - 1) % n) && open.has((i + 1) % n)) open.add(i);
    return open;
}
export function drawPavilion(b, pv, col, entries) {
    const P = pv.outline;
    const up = (pts, y)=>pts.map((p)=>[
                p[0],
                y,
                p[1]
            ]);
    b.with({
        color: col.shade,
        pattern: PATTERN.stone,
        ink: 'plinth'
    }, ()=>{
        let y = pv.foot;
        pv.steps.forEach((s, i)=>{
            const last = i === pv.steps.length - 1;
            const plan = i === 0 ? offset(pv.cellsOutline, -0.02) : offset(P, s.offset);
            b.with(last ? {
                color: col.stone,
                pattern: PATTERN.marble,
                ink: 'floor'
            } : {}, ()=>b.extrude(plan, y, s.top, {
                    cap: 'top'
                }));
            y = s.top;
        });
    });
    const cols = pv.columns;
    const open = doorBays(pv, entries);
    const railH = 0.24, railW = 0.05;
    b.with({
        color: col.stone,
        pattern: PATTERN.none,
        ink: 'rail'
    }, ()=>{
        for(let i = 0; i < cols.length; i++){
            if (open.has(i)) continue;
            const a = cols[i], c = cols[(i + 1) % cols.length];
            const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
            const span = len - pv.radius * 2 + 0.01;
            if (span <= 0.04) continue;
            const m = [
                (a[0] + c[0]) / 2,
                (a[1] + c[1]) / 2
            ];
            b.at(translation(m[0], 0, m[1]), ()=>b.at(rotationY(-Math.atan2(dz, dx)), ()=>{
                    const y = pv.floor;
                    b.box([
                        -span / 2,
                        y,
                        -0.035
                    ], [
                        span / 2,
                        y + 0.035,
                        0.035
                    ], {
                        skip: [
                            'bottom'
                        ]
                    });
                    b.box([
                        -span / 2,
                        y + railH - 0.04,
                        -railW / 2
                    ], [
                        span / 2,
                        y + railH,
                        railW / 2
                    ]);
                    const n = Math.max(1, Math.round(span / 0.16));
                    for(let j = 0; j < n; j++){
                        const x = -span / 2 + span * (j + 0.5) / n;
                        b.box([
                            x - 0.021,
                            y + 0.035,
                            -0.021
                        ], [
                            x + 0.021,
                            y + railH - 0.04,
                            0.021
                        ], {
                            skip: [
                                'top',
                                'bottom'
                            ]
                        });
                    }
                }));
        }
    });
    const band = (inner, outer, y0, y1, ink, color)=>{
        const o = offset(P, pv.ring + outer), n = offset(P, pv.ring + inner);
        b.with({
            color,
            pattern: PATTERN.none,
            ink
        }, ()=>{
            for(let i = 0; i < o.length; i++){
                const j = (i + 1) % o.length;
                const a = o[i], c = o[j], ai = n[i], ci = n[j];
                b.quad([
                    c[0],
                    y0,
                    c[1]
                ], [
                    a[0],
                    y0,
                    a[1]
                ], [
                    a[0],
                    y1,
                    a[1]
                ], [
                    c[0],
                    y1,
                    c[1]
                ]);
                b.quad([
                    ai[0],
                    y0,
                    ai[1]
                ], [
                    ci[0],
                    y0,
                    ci[1]
                ], [
                    ci[0],
                    y1,
                    ci[1]
                ], [
                    ai[0],
                    y1,
                    ai[1]
                ]);
                b.quad([
                    a[0],
                    y0,
                    a[1]
                ], [
                    c[0],
                    y0,
                    c[1]
                ], [
                    ci[0],
                    y0,
                    ci[1]
                ], [
                    ai[0],
                    y0,
                    ai[1]
                ]);
            }
        });
    };
    const archTop = pv.architrave + 0.1;
    band(-0.075, 0.075, pv.architrave, archTop, 'architrave', col.stone);
    band(-0.09, 0.11, archTop, pv.eave, 'cornice', col.shade);
    const eaveLine = offset(P, pv.eaveOut);
    b.with({
        color: col.stone,
        pattern: PATTERN.none,
        ink: 'soffit'
    }, ()=>b.polygon(up(eaveLine, pv.eave)));
    if (!pv.round) {
        for (const h of pv.hubs){
            const n = h.joined.filter(Boolean).length;
            if (n === 2 && h.joined[0] === h.joined[2]) continue;
            const y = pv.eave - 0.46;
            b.at(translation(h.c[0], 0, h.c[1]), ()=>{
                b.with({
                    color: PALETTE.metal,
                    pattern: PATTERN.metal,
                    ink: 'lamp'
                }, ()=>{
                    b.boxAt([
                        0,
                        y + 0.13,
                        0
                    ], [
                        0.022,
                        pv.eave - y - 0.13,
                        0.022
                    ], {
                        skip: [
                            'top',
                            'bottom'
                        ]
                    });
                    b.lathe([
                        [
                            0.085,
                            y + 0.13
                        ],
                        [
                            0.025,
                            y + 0.175
                        ]
                    ], {
                        segments: 6,
                        smooth: false,
                        capBottom: true
                    });
                });
                b.with({
                    color: PALETTE.yellow,
                    pattern: PATTERN.glow,
                    ink: 'lamp-glass'
                }, ()=>b.lathe([
                        [
                            0.04,
                            y
                        ],
                        [
                            0.064,
                            y + 0.04
                        ],
                        [
                            0.064,
                            y + 0.115
                        ],
                        [
                            0.054,
                            y + 0.13
                        ]
                    ], {
                        segments: 6,
                        smooth: false,
                        capBottom: true
                    }));
            });
        }
    }
    const t = 0.045;
    const base = pv.eave + t;
    if (!pv.tier) {
        const top = roofTier(b, pv, pv.eaveOut, base, null, col.roof, 'roof');
        crown(b, pv, top, col);
    } else {
        const { inset, drum, eave: e2 } = pv.tier;
        const cut = inset + pv.eaveOut;
        roofTier(b, pv, pv.eaveOut, base, cut, col.roof, 'roof');
        const y0 = base + pv.pitch * cut - 0.03, y1 = y0 + 0.03 + drum;
        const Q = offset(P, -inset);
        b.with({
            color: col.stone,
            pattern: PATTERN.marble,
            ink: 'drum'
        }, ()=>b.extrude(Q, y0, y1, {
                cap: 'none'
            }));
        b.with({
            color: PALETTE.glass,
            pattern: PATTERN.glass,
            ink: 'drum-glass'
        }, ()=>{
            for(let i = 0; i < Q.length; i++){
                const a = Q[i], c = Q[(i + 1) % Q.length];
                const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
                const w = Math.min(len * 0.5, 0.2);
                if (w < 0.06) continue;
                const n = normalOf(Q, i), m = [
                    (a[0] + c[0]) / 2 + n[0] * 0.012,
                    (a[1] + c[1]) / 2 + n[1] * 0.012
                ];
                const ux = (c[0] - a[0]) / len, uz = (c[1] - a[1]) / len;
                const wy0 = y0 + 0.03 + drum * 0.25, wy1 = y1 - drum * 0.2;
                faceOut(b, [
                    [
                        m[0] - ux * w / 2,
                        wy0,
                        m[1] - uz * w / 2
                    ],
                    [
                        m[0] + ux * w / 2,
                        wy0,
                        m[1] + uz * w / 2
                    ],
                    [
                        m[0] + ux * w / 2,
                        wy1,
                        m[1] + uz * w / 2
                    ],
                    [
                        m[0] - ux * w / 2,
                        wy1,
                        m[1] - uz * w / 2
                    ]
                ], [
                    n[0],
                    0,
                    n[1]
                ]);
            }
        });
        const e = e2 - inset;
        b.with({
            color: col.stone,
            pattern: PATTERN.none,
            ink: 'soffit2'
        }, ()=>b.polygon(up(offset(P, e), y1)));
        const top = roofTier(b, pv, e, y1 + t, null, col.roof, 'roof2');
        crown(b, pv, top, col);
    }
}
function faceOut(b, pts, out) {
    const [a, c, d] = pts;
    const u = [
        c[0] - a[0],
        c[1] - a[1],
        c[2] - a[2]
    ], v = [
        d[0] - a[0],
        d[1] - a[1],
        d[2] - a[2]
    ];
    const n = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0]
    ];
    const p = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? pts : [
        ...pts
    ].reverse();
    if (p.length === 3) b.tri(p[0], p[1], p[2]);
    else b.quad(p[0], p[1], p[2], p[3]);
}
function roofFan(pv, e) {
    const E = offset(pv.outline, e);
    const P = pv.outline;
    const tris = [];
    if (pv.round) {
        const c = pv.centre;
        for(let i = 0; i < E.length; i++)tris.push({
            p: [
                c,
                E[i],
                E[(i + 1) % E.length]
            ],
            h: [
                1 + e,
                0,
                0
            ]
        });
        return tris;
    }
    const where = (p)=>{
        for(let i = 0; i < P.length; i++)if (Math.abs(P[i][0] - p[0]) < 1e-6 && Math.abs(P[i][1] - p[1]) < 1e-6) return E[i];
        for(let i = 0; i < P.length; i++){
            const a = P[i], c = P[(i + 1) % P.length];
            const cross = (c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0]);
            const dot = (p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1]);
            const l2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2;
            if (Math.abs(cross) < 1e-6 && dot > -1e-6 && dot < l2 + 1e-6) {
                const n = normalOf(P, i);
                return [
                    p[0] + n[0] * e,
                    p[1] + n[1] * e
                ];
            }
        }
        return p;
    };
    const cut = 0.5 * (1 - TAN8);
    for (const hub of pv.hubs){
        const [cx, cz] = hub.c;
        const x = cx - 0.5, z = cz - 0.5;
        const corners = [
            [
                x,
                z
            ],
            [
                x + 1,
                z
            ],
            [
                x + 1,
                z + 1
            ],
            [
                x,
                z + 1
            ]
        ];
        const ring = [];
        for(let k = 0; k < 4; k++){
            const v = corners[k];
            const prevOpen = !hub.joined[k + 3 & 3], thisOpen = !hub.joined[k];
            if (prevOpen && thisOpen) {
                const a = corners[k + 3 & 3], n = corners[k + 1 & 3];
                const back = [
                    v[0] + Math.sign(a[0] - v[0]) * cut,
                    v[1] + Math.sign(a[1] - v[1]) * cut
                ];
                const on = [
                    v[0] + Math.sign(n[0] - v[0]) * cut,
                    v[1] + Math.sign(n[1] - v[1]) * cut
                ];
                ring.push({
                    p: where(back),
                    h: 0
                }, {
                    p: where(on),
                    h: 0
                });
            } else ring.push({
                p: where(v),
                h: 0
            });
            const m = [
                (v[0] + corners[k + 1 & 3][0]) / 2,
                (v[1] + corners[k + 1 & 3][1]) / 2
            ];
            ring.push(thisOpen ? {
                p: where(m),
                h: 0
            } : {
                p: m,
                h: 0.5 + e
            });
        }
        for(let i = 0; i < ring.length; i++){
            const a = ring[i], c = ring[(i + 1) % ring.length];
            tris.push({
                p: [
                    hub.c,
                    a.p,
                    c.p
                ],
                h: [
                    0.5 + e,
                    a.h,
                    c.h
                ]
            });
        }
    }
    return tris;
}
function roofLines(pv, e) {
    const lines = [];
    const E = offset(pv.outline, e);
    const P = pv.outline;
    if (pv.round) {
        for (const v of E)lines.push([
            pv.centre,
            v,
            1 + e,
            0
        ]);
        return lines;
    }
    for (const hub of pv.hubs){
        for(let i = 0; i < P.length; i++){
            const v = P[i], a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length];
            const convex = (v[0] - a[0]) * (c[1] - v[1]) - (v[1] - a[1]) * (c[0] - v[0]) > 0;
            if (!convex) continue;
            if (Math.abs(v[0] - hub.c[0]) > 0.5 + 1e-6 || Math.abs(v[1] - hub.c[1]) > 0.5 + 1e-6) continue;
            lines.push([
                hub.c,
                E[i],
                0.5 + e,
                0
            ]);
        }
        [
            [
                0,
                -0.5
            ],
            [
                0.5,
                0
            ],
            [
                0,
                0.5
            ],
            [
                -0.5,
                0
            ]
        ].forEach(([dx, dz], k)=>{
            if (hub.joined[k]) lines.push([
                hub.c,
                [
                    hub.c[0] + dx,
                    hub.c[1] + dz
                ],
                0.5 + e,
                0.5 + e
            ]);
        });
    }
    return lines;
}
function roofTier(b, pv, e, base, cut, roofColor, ink) {
    const t = 0.045;
    const Y = (h)=>base + h * pv.pitch;
    const lim = cut ?? Infinity;
    b.with({
        color: roofColor,
        pattern: PATTERN.shingles,
        ink
    }, ()=>{
        for (const f of roofFan(pv, e)){
            if (Math.abs(f.h[0] - f.h[1]) < 1e-9 && Math.abs(f.h[1] - f.h[2]) < 1e-9 && f.h[0] > 0.01) continue;
            const kept = [];
            for(let i = 0; i < 3; i++){
                const p = f.p[i], hp = f.h[i], q = f.p[(i + 1) % 3], hq = f.h[(i + 1) % 3];
                if (hp <= lim + 1e-9) kept.push([
                    p[0],
                    Y(hp),
                    p[1]
                ]);
                if ((hp - lim) * (hq - lim) < -1e-12) {
                    const k = (lim - hp) / (hq - hp);
                    kept.push([
                        p[0] + (q[0] - p[0]) * k,
                        Y(lim),
                        p[1] + (q[1] - p[1]) * k
                    ]);
                }
            }
            if (kept.length === 3) faceOut(b, kept, [
                0,
                1,
                0
            ]);
            else if (kept.length === 4) faceOut(b, kept, [
                0,
                1,
                0
            ]);
        }
        const E = offset(pv.outline, e);
        for(let i = 0; i < E.length; i++){
            const a = E[i], c = E[(i + 1) % E.length];
            b.quad([
                c[0],
                base - t,
                c[1]
            ], [
                a[0],
                base - t,
                a[1]
            ], [
                a[0],
                base,
                a[1]
            ], [
                c[0],
                base,
                c[1]
            ]);
        }
    });
    const w = 0.03, lift = 0.028;
    b.with({
        color: roofColor,
        pattern: PATTERN.none,
        ink: `${ink}-hips`
    }, ()=>{
        for (const [a0, c, ha0, hc] of roofLines(pv, e)){
            let a = a0, ha = ha0;
            if (ha > lim) {
                if (hc >= lim) continue;
                const k = (ha - lim) / (ha - hc);
                a = [
                    a0[0] + (c[0] - a0[0]) * k,
                    a0[1] + (c[1] - a0[1]) * k
                ];
                ha = lim;
            }
            const dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1;
            const sx = -dz / l * w, sz = dx / l * w;
            const ya = Y(ha), yc = Y(hc);
            const drop = w * pv.pitch * 0.9 + 0.004;
            const A = [
                a[0],
                ya + lift,
                a[1]
            ], C = [
                c[0],
                yc + lift,
                c[1]
            ];
            const Al = [
                a[0] + sx,
                ya - drop,
                a[1] + sz
            ], Cl = [
                c[0] + sx,
                yc - drop,
                c[1] + sz
            ];
            const Ar = [
                a[0] - sx,
                ya - drop,
                a[1] - sz
            ], Cr = [
                c[0] - sx,
                yc - drop,
                c[1] - sz
            ];
            faceOut(b, [
                Al,
                Cl,
                C,
                A
            ], [
                sx,
                w,
                sz
            ]);
            faceOut(b, [
                Cr,
                Ar,
                A,
                C
            ], [
                -sx,
                w,
                -sz
            ]);
            if (hc === 0) faceOut(b, [
                Cl,
                Cr,
                C
            ], [
                dx,
                0,
                dz
            ]);
        }
    });
    return Y((pv.round ? 1 : 0.5) + e);
}
function crown(b, pv, top, col) {
    const finial = (x, y, z, s)=>{
        b.at(translation(x, y, z), ()=>b.lathe([
                [
                    0.025 * s,
                    -0.03
                ],
                [
                    0.04 * s,
                    0.03 * s
                ],
                [
                    0.012 * s,
                    0.07 * s
                ],
                [
                    0.022 * s,
                    0.1 * s
                ],
                [
                    0,
                    0.15 * s
                ]
            ], {
                segments: 6
            }));
    };
    if (pv.round) {
        const [cx, cz] = pv.centre;
        if (pv.tier) {
            b.with({
                color: PALETTE.yellow,
                pattern: PATTERN.metal,
                ink: 'finial'
            }, ()=>finial(cx, top, cz, 1.15));
            return;
        }
        const r = 0.15;
        const yb = top - pv.pitch * (r + 0.04);
        b.at(translation(cx, 0, cz), ()=>b.at(rotationY(Math.PI / 8), ()=>{
                b.with({
                    color: col.shade,
                    pattern: PATTERN.none,
                    ink: 'lantern'
                }, ()=>b.lathe([
                        [
                            r,
                            yb
                        ],
                        [
                            r,
                            top + 0.1
                        ],
                        [
                            r + 0.03,
                            top + 0.1
                        ],
                        [
                            r + 0.03,
                            top + 0.13
                        ]
                    ], {
                        segments: 8,
                        smooth: false
                    }));
                b.with({
                    color: PALETTE.glass,
                    pattern: PATTERN.glass,
                    ink: 'lantern-glass'
                }, ()=>{
                    const ap = r * Math.cos(Math.PI / 8) + 0.008, hw = 0.045;
                    for(let k = 0; k < 8; k++){
                        const a = (k + 0.5) * Math.PI / 4, nx = Math.cos(a), nz = Math.sin(a);
                        const m = [
                            nx * ap,
                            nz * ap
                        ];
                        faceOut(b, [
                            [
                                m[0] - nz * hw,
                                top + 0.015,
                                m[1] + nx * hw
                            ],
                            [
                                m[0] + nz * hw,
                                top + 0.015,
                                m[1] - nx * hw
                            ],
                            [
                                m[0] + nz * hw,
                                top + 0.085,
                                m[1] - nx * hw
                            ],
                            [
                                m[0] - nz * hw,
                                top + 0.085,
                                m[1] + nx * hw
                            ]
                        ], [
                            nx,
                            0,
                            nz
                        ]);
                    }
                });
                b.with({
                    color: col.roof,
                    pattern: PATTERN.shingles,
                    ink: 'lantern-roof'
                }, ()=>b.lathe([
                        [
                            r + 0.06,
                            top + 0.13
                        ],
                        [
                            0.02,
                            top + 0.13 + (r + 0.04) * 1.15
                        ]
                    ], {
                        segments: 8,
                        smooth: false,
                        capBottom: true
                    }));
            }));
        b.with({
            color: PALETTE.yellow,
            pattern: PATTERN.metal,
            ink: 'finial'
        }, ()=>finial(cx, top + 0.13 + (r + 0.04) * 1.15, cz, 1));
        return;
    }
    b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.metal,
        ink: 'finial'
    }, ()=>{
        for (const hub of pv.hubs){
            const n = hub.joined.filter(Boolean).length;
            if (n !== 1 && !(n === 2 && hub.joined[0] !== hub.joined[2]) && n !== 3) continue;
            finial(hub.c[0], top + 0.01, hub.c[1], 0.85);
        }
    });
}
