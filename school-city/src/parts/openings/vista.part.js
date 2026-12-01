import { compose, rotationZ, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { clockFace } from '../monuments/openings.js';
import { PALETTE } from '../../style/palette.js';
import { archPts, bar, bead, circlePts, face, personaOf, plate, slab } from './lib.js';
function oriel(b, body, roof, y0, y1, w, out) {
    const f = w * 0.3;
    const L = [
        -w / 2,
        0
    ], R = [
        w / 2,
        0
    ];
    const FL = [
        -f,
        out
    ], FR = [
        f,
        out
    ];
    const wall = (a, c, ya, yc)=>{
        b.quad([
            a[0],
            ya,
            a[1]
        ], [
            c[0],
            ya,
            c[1]
        ], [
            c[0],
            yc,
            c[1]
        ], [
            a[0],
            yc,
            a[1]
        ]);
    };
    b.with({
        color: body,
        pattern: PATTERN.none,
        ink: 'oriel'
    }, ()=>{
        wall(L, FL, y0, y1);
        wall(FL, FR, y0, y1);
        wall(FR, R, y0, y1);
    });
    b.with({
        color: PALETTE.glass,
        pattern: PATTERN.glass,
        ink: 'oriel'
    }, ()=>{
        const pane = (a, c)=>{
            const nx = -(c[1] - a[1]), nz = c[0] - a[0];
            const len = Math.hypot(nx, nz) || 1;
            const ox = nx / len * 0.004, oz = nz / len * 0.004;
            const k = 0.16;
            const p0 = [
                a[0] + (c[0] - a[0]) * k + ox,
                a[1] + (c[1] - a[1]) * k + oz
            ];
            const p1 = [
                a[0] + (c[0] - a[0]) * (1 - k) + ox,
                a[1] + (c[1] - a[1]) * (1 - k) + oz
            ];
            b.quad([
                p0[0],
                y0 + 0.06,
                p0[1]
            ], [
                p1[0],
                y0 + 0.06,
                p1[1]
            ], [
                p1[0],
                y1 - 0.06,
                p1[1]
            ], [
                p0[0],
                y1 - 0.06,
                p0[1]
            ]);
        };
        pane(L, FL);
        pane(FL, FR);
        pane(FR, R);
    });
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.stone,
        ink: 'oriel-corbel'
    }, ()=>{
        const d = 0.2;
        const tip = [
            0,
            y0 - d,
            0
        ];
        b.tri([
            FL[0],
            y0,
            FL[1]
        ], tip, [
            FR[0],
            y0,
            FR[1]
        ]);
        b.tri([
            L[0],
            y0,
            L[1]
        ], tip, [
            FL[0],
            y0,
            FL[1]
        ]);
        b.tri([
            FR[0],
            y0,
            FR[1]
        ], tip, [
            R[0],
            y0,
            R[1]
        ]);
    });
    b.with({
        color: roof,
        pattern: PATTERN.shingles,
        ink: 'oriel-roof'
    }, ()=>{
        const e = 0.03, rise = 0.16;
        const l = [
            L[0] - e,
            y1,
            0
        ], r = [
            R[0] + e,
            y1,
            0
        ];
        const fl = [
            FL[0] - e * 0.6,
            y1,
            FL[1] + e
        ], fr = [
            FR[0] + e * 0.6,
            y1,
            FR[1] + e
        ];
        const top = [
            0,
            y1 + rise,
            0
        ];
        b.tri(l, fl, top);
        b.tri(fl, fr, top);
        b.tri(fr, r, top);
        b.polygon([
            l,
            r,
            fr,
            fl
        ]);
    });
}
export default definePart({
    feature: 'vista',
    build (item, ctx) {
        const b = ctx.mesh();
        const p = personaOf(ctx);
        const variant = item.variant ?? 'oriel';
        const anchors = {};
        const lean = (ctx.rand('lean') - 0.5) * 0.012;
        b.at(rotationZ(lean), ()=>{
            if (variant === 'clock') {
                const cy = 0.43 + (ctx.rand('y') - 0.5) * 0.02, r = 0.2;
                b.with({
                    color: PALETTE.stoneShade,
                    pattern: PATTERN.none,
                    ink: 'roundel'
                }, ()=>{
                    plate(b, circlePts(r + 0.045, 0, cy, 16), 0, 0.03);
                    slab(b, -0.04, 0.04, cy + r + 0.02, cy + r + 0.1, 0, 0.045);
                });
                b.at(translation(0, cy, 0.0), ()=>{
                    const hands = clockFace(b, 'dial', r - 0.01, Math.floor(ctx.rand('hour') * 12));
                    for (const [k, m] of Object.entries(hands))anchors[k] = compose(translation(0, cy, 0), m);
                });
                anchors['flag-mount'] = translation(0.36, 0.5, 0.02);
            } else if (variant === 'niche') {
                const y0 = 0.16, w = 0.3, straight = 0.24;
                b.with({
                    color: PALETTE.stoneShade,
                    pattern: PATTERN.none,
                    ink: 'niche'
                }, ()=>{
                    plate(b, archPts(w + 0.08, straight + 0.02, y0 - 0.04, 0, 8), 0, 0.025);
                    slab(b, -0.15, 0.15, y0 - 0.06, y0, 0, 0.09);
                    b.quad([
                        -0.08,
                        y0 - 0.06,
                        0.09
                    ], [
                        -0.04,
                        y0 - 0.14,
                        0
                    ], [
                        0.04,
                        y0 - 0.14,
                        0
                    ], [
                        0.08,
                        y0 - 0.06,
                        0.09
                    ]);
                });
                b.with({
                    color: PALETTE.glass,
                    pattern: PATTERN.none,
                    ink: 'niche-inside'
                }, ()=>face(b, archPts(w, straight, y0, 0, 8), 0.03));
                b.with({
                    color: PALETTE.yellow,
                    pattern: PATTERN.none,
                    ink: 'niche-inside'
                }, ()=>face(b, circlePts(0.065, 0, y0 + 0.3, 10), 0.034));
                b.with({
                    color: PALETTE.white,
                    pattern: PATTERN.marble,
                    ink: 'saint'
                }, ()=>{
                    b.at(translation(0, y0, 0.06), ()=>b.lathe([
                            [
                                0.06,
                                0
                            ],
                            [
                                0.055,
                                0.12
                            ],
                            [
                                0.035,
                                0.2
                            ],
                            [
                                0.02,
                                0.22
                            ]
                        ], {
                            segments: 7,
                            capTop: true
                        }));
                    bead(b, 0, y0 + 0.255, 0.06, 0.035);
                });
            } else if (variant === 'doorway') {
                const stone = p.trim;
                b.with({
                    color: stone,
                    pattern: PATTERN.none,
                    ink: 'doorway'
                }, ()=>{
                    for (const k of [
                        -1,
                        1
                    ]){
                        const x = k * 0.215;
                        slab(b, x - 0.035, x + 0.035, 0, 0.56, 0, 0.045, [
                            'n',
                            'bottom'
                        ]);
                        slab(b, x - 0.05, x + 0.05, 0, 0.05, 0, 0.06, [
                            'n',
                            'bottom'
                        ]);
                        slab(b, x - 0.05, x + 0.05, 0.53, 0.58, 0, 0.06, [
                            'n'
                        ]);
                    }
                    const t = 0.58, apex = 0.75;
                    slab(b, -0.3, 0.3, t, t + 0.05, 0, 0.07);
                    const u = t + 0.05;
                    b.tri([
                        -0.31,
                        u,
                        0.07
                    ], [
                        0.31,
                        u,
                        0.07
                    ], [
                        0,
                        apex,
                        0.07
                    ]);
                    b.quad([
                        0,
                        apex,
                        0.07
                    ], [
                        0.31,
                        u,
                        0.07
                    ], [
                        0.31,
                        u,
                        0
                    ], [
                        0,
                        apex,
                        0
                    ]);
                    b.quad([
                        -0.31,
                        u,
                        0.07
                    ], [
                        0,
                        apex,
                        0.07
                    ], [
                        0,
                        apex,
                        0
                    ], [
                        -0.31,
                        u,
                        0
                    ]);
                });
                b.with({
                    color: PALETTE.yellow,
                    pattern: PATTERN.none,
                    ink: 'doorway-boss'
                }, ()=>face(b, circlePts(0.028, 0, 0.675, 8), 0.074));
            } else {
                oriel(b, p.trim, p.roofColor, 0.2, 0.62, 0.54, 0.19);
                b.with({
                    color: p.trim,
                    pattern: PATTERN.none,
                    ink: 'oriel'
                }, ()=>bar(b, 0, 0.26, 0, 0.56, 0.022, 0.196));
            }
        });
        return {
            mesh: b.build(),
            anchors
        };
    }
});
