import { compose, rotationY, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { SLOT_INSET } from '../../gen/frames.js';
import { PATTERN } from '../../gen/mesh.js';
import { soft } from '../../gen/soft.js';
import { PALETTE } from '../../style/palette.js';
import { bush, dab, flowerColors, localTone, lump, mixColor, rngOf, roundedRect, tube, vary, TONE } from './kit.js';
const LINE = -(0.5 - SLOT_INSET);
const INK_HEDGE = 61010, INK_TRACK = 61011, INK_HEDGE_WILD = 61012;
export const bench = definePart({
    prop: 'bench',
    build (item, ctx) {
        const b = ctx.mesh();
        const w = 0.48, seatY = 0.13;
        b.rotateY((ctx.rand('askew') - 0.5) * 0.08);
        if (item.variant === 'stone') {
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.stone,
                ink: 'legs'
            }, ()=>{
                for (const x of [
                    -0.15,
                    0.15
                ])b.boxAt([
                    x,
                    0,
                    0
                ], [
                    0.07,
                    seatY - 0.03,
                    0.13
                ], {
                    skip: [
                        'bottom',
                        'top'
                    ]
                });
            });
            b.with({
                color: PALETTE.stone,
                pattern: PATTERN.none,
                ink: 'seat'
            }, ()=>b.box([
                    -w / 2,
                    seatY - 0.03,
                    -0.085
                ], [
                    w / 2,
                    seatY + 0.015,
                    0.085
                ]));
        } else {
            b.with({
                color: PALETTE.metal,
                pattern: PATTERN.metal,
                ink: 'ends'
            }, ()=>{
                for (const x of [
                    -w / 2 + 0.035,
                    w / 2 - 0.035
                ]){
                    b.box([
                        x - 0.016,
                        0,
                        -0.075
                    ], [
                        x + 0.016,
                        seatY,
                        0.075
                    ], {
                        skip: [
                            'bottom',
                            'top'
                        ]
                    });
                    b.box([
                        x - 0.016,
                        seatY,
                        -0.095
                    ], [
                        x + 0.016,
                        0.3,
                        -0.06
                    ]);
                }
            });
            b.with({
                color: vary(PALETTE.wood, ctx.rand('wood')),
                pattern: PATTERN.planks,
                ink: 'seat'
            }, ()=>{
                b.box([
                    -w / 2,
                    seatY,
                    -0.08
                ], [
                    w / 2,
                    seatY + 0.028,
                    0.09
                ]);
                b.box([
                    -w / 2,
                    0.2,
                    -0.1
                ], [
                    w / 2,
                    0.31,
                    -0.072
                ]);
            });
        }
        const y = seatY + 0.028;
        return {
            mesh: b.build(),
            anchors: {
                'seat-0': translation(-0.11, y, 0.01),
                'seat-1': translation(0.11, y, 0.01)
            }
        };
    }
});
export const hedge = definePart({
    prop: 'hedge',
    build (item, ctx) {
        const b = ctx.mesh();
        const from = item.params?.from ?? 1, to = item.params?.to ?? 1;
        if (item.variant === 'wild') return {
            mesh: hedgerow(b, item.params?.look ?? 0, ctx.seed, from, to, item.params?.face ?? 2).build()
        };
        const h = 0.2, t = 0.085;
        const x0 = from === 1 ? -0.44 : -0.5, x1 = to === 1 ? 0.44 : 0.5;
        const piece = (a, c, ra, rc)=>{
            const rad = t * 0.95;
            const outline = roundedRect(a, LINE - t, c, LINE + t, [
                ra ? rad : 0,
                rc ? rad : 0,
                rc ? rad : 0,
                ra ? rad : 0
            ], 3);
            b.extrude(outline, 0, h, {
                cap: 'top',
                smooth: true
            });
        };
        b.setColor(mixColor(PALETTE.bush, PALETTE.leafDark, 0.35)).setPattern(PATTERN.leaves).setInkId(INK_HEDGE);
        if (item.variant === 'gap') {
            piece(x0, -0.2, from === 1, true);
            piece(0.2, x1, true, to === 1);
        } else piece(x0, x1, from === 1, to === 1);
        return {
            mesh: b.build()
        };
    }
});
function hedgerow(b, look, seed, from, to, face) {
    const r = rngOf(seed ^ look * 787);
    const tone = localTone(face);
    const x0 = from === 1 ? -0.4 : -0.5, x1 = to === 1 ? 0.4 : 0.5;
    const base = vary(mixColor(PALETTE.bush, PALETTE.leafDark, 0.25), r('c'), 0.6);
    const n = 4;
    b.setInkId(INK_HEDGE_WILD).setPattern(PATTERN.leaves).setSway(0.12);
    for(let i = 0; i < n; i++){
        const x = x0 + (i + 0.5) / n * (x1 - x0) + (r('x', i) - 0.5) * 0.04;
        const h = 0.34 + r('h', i) * 0.08, rx = (x1 - x0) / n * 0.78, rz = 0.11 + r('z', i) * 0.02;
        b.with({
            color: base
        }, ()=>lump(b, x, h * 0.48, LINE, rx, h * 0.52, rz, {
                seg: 7,
                rings: 4,
                normal: tone.lit,
                twist: i
            }));
        b.with({
            color: mixColor(base, PALETTE.leafDark, 0.4)
        }, ()=>lump(b, x + 0.03, h * 0.38, LINE - 0.045, rx * 0.8, h * 0.4, rz * 0.75, {
                seg: 7,
                rings: 3,
                normal: tone.shade,
                twist: i + 1
            }));
    }
    const flower = r('fl') < 0.5 ? PALETTE.white : PALETTE.pink;
    b.with({
        color: flower,
        pattern: PATTERN.none,
        sway: 0.12
    }, ()=>{
        for(let i = 0; i < 3; i++){
            if (r('f', i) < 0.35) continue;
            const x = x0 + r('fx', i) * (x1 - x0), y = 0.17 + r('fy', i) * 0.12;
            dab(b, x, y, LINE + 0.12, 0.025, tone.lit, 5, 0.015);
        }
    });
    return b;
}
export const shrub = definePart({
    prop: 'shrub',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 733);
        const rad = 0.13 + r('rad') * 0.04;
        b.setInk('shrub');
        bush(b, 0, 0, 0, rad, r, 'a', PALETTE.bush, 0.25);
        if (item.variant === 'flowering') {
            const colors = flowerColors();
            const c = colors[((item.params?.flowers ?? Math.floor(r('fc') * 5)) % 5 + 5) % 5];
            b.with({
                color: c,
                pattern: PATTERN.none,
                sway: 0.25
            }, ()=>{
                for(let i = 0; i < 6; i++){
                    const a = (i / 6 + r('fa', i) * 0.1) * Math.PI * 2, up = 0.35 + r('fu', i) * 0.5;
                    const rr = rad * Math.sqrt(1 - up * up * 0.8);
                    dab(b, Math.cos(a) * rr * 0.9, rad * 0.95 * up + 0.01, Math.sin(a) * rr * 0.9, 0.03, TONE.lit, 5, 0.02);
                }
            });
        }
        return {
            mesh: b.build()
        };
    }
});
export const wornTrack = definePart({
    prop: 'worn-track',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 577);
        const mask = item.params?.mask ?? 0;
        const y = 0.012, w = 0.12;
        const up = [
            0,
            1,
            0
        ];
        const n = [
            up,
            up,
            up,
            up
        ];
        b.setColor(PALETTE.dirt).setPattern(PATTERN.dirt).setInkId(INK_TRACK);
        const hub = [];
        for(let i = 0; i < 8; i++){
            const a = i / 8 * Math.PI * 2, rad = w * (1.25 + r('hub', i) * 0.3);
            hub.push([
                Math.cos(a) * rad,
                Math.sin(a) * rad
            ]);
        }
        b.extrude(hub, y, y, {
            cap: 'top'
        });
        const arms = [
            [
                0,
                -1
            ],
            [
                1,
                0
            ],
            [
                0,
                1
            ],
            [
                -1,
                0
            ]
        ];
        for(let d = 0; d < 4; d++){
            if (!(mask & 1 << d)) continue;
            const [dx, dz] = arms[d];
            const px = -dz, pz = dx;
            const P = (along, side, half)=>[
                    dx * along + px * side * half,
                    y,
                    dz * along + pz * side * half
                ];
            const mid = w * (0.85 + r('arm', d) * 0.3);
            b.quad(P(0.08, -1, w), P(0.08, 1, w), P(0.3, 1, mid), P(0.3, -1, mid), {
                normals: n
            });
            b.quad(P(0.3, -1, mid), P(0.3, 1, mid), P(0.5, 1, w), P(0.5, -1, w), {
                normals: n
            });
        }
        return {
            mesh: b.build()
        };
    }
});
export const espalier = definePart({
    prop: 'espalier',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 431);
        const tone = localTone(item.params?.face ?? 2);
        const z = LINE + 0.16;
        const tiers = [
            0.13,
            0.25,
            0.37
        ];
        b.with({
            color: PALETTE.trunk,
            pattern: PATTERN.bark,
            ink: 'tree'
        }, ()=>{
            tube(b, [
                [
                    0,
                    0,
                    z
                ],
                [
                    0,
                    0.43,
                    z
                ]
            ], [
                0.022,
                0.013
            ], {
                seg: 4
            });
            for (const y of tiers)tube(b, [
                [
                    -0.33,
                    y + 0.015,
                    z
                ],
                [
                    0,
                    y,
                    z
                ],
                [
                    0.33,
                    y + 0.015,
                    z
                ]
            ], 0.01, {
                seg: 3
            });
        });
        const leaf = vary(PALETTE.leaf, r('leaf'));
        b.with({
            pattern: PATTERN.leaves,
            ink: 'tree',
            sway: 0.12
        }, ()=>{
            for (const [i, y] of tiers.entries()){
                for (const side of [
                    -1,
                    1
                ]){
                    for(let k = 0; k < 2; k++){
                        const x = side * (0.1 + k * 0.14 + (r('lx', i, side, k) - 0.5) * 0.02);
                        b.with({
                            color: (k + i) % 2 ? leaf : mixColor(leaf, PALETTE.leafDark, 0.35)
                        }, ()=>lump(b, x, y + 0.025, z + 0.012, 0.068, 0.036, 0.03, {
                                seg: 5,
                                rings: 3,
                                normal: side > 0 ? tone.lit : tone.mid,
                                twist: k
                            }));
                    }
                }
            }
            b.with({
                color: leaf
            }, ()=>lump(b, 0, 0.45, z + 0.01, 0.05, 0.04, 0.03, {
                    seg: 6,
                    rings: 3,
                    normal: tone.lit
                }));
        });
        b.with({
            color: r('fruit') < 0.5 ? PALETTE.red : PALETTE.yellow,
            pattern: PATTERN.none,
            ink: 'tree'
        }, ()=>{
            for(let i = 0; i < 6; i++)dab(b, (i % 2 ? 1 : -1) * (0.1 + r('fx', i) * 0.2), tiers[i % 3] - 0.025, z + 0.045, 0.02, tone.lit, 5, 0.012);
        });
        return {
            mesh: b.build()
        };
    }
});
export const trough = definePart({
    prop: 'trough',
    build (_item, ctx) {
        const b = ctx.mesh();
        const wood = vary(PALETTE.wood, ctx.rand('wood'));
        b.with({
            color: wood,
            pattern: PATTERN.planks,
            ink: 'trough'
        }, ()=>{
            b.box([
                -0.24,
                0.03,
                -0.09
            ], [
                0.24,
                0.16,
                0.09
            ], {
                skip: [
                    'top'
                ]
            });
            for (const x of [
                -0.19,
                0.19
            ])b.box([
                x - 0.03,
                0,
                -0.1
            ], [
                x + 0.03,
                0.03,
                0.1
            ], {
                skip: [
                    'bottom',
                    'top'
                ]
            });
        });
        b.with({
            color: PALETTE.sea,
            pattern: PATTERN.water,
            ink: 'trough'
        }, ()=>b.quad([
                -0.215,
                0.135,
                0.065
            ], [
                0.215,
                0.135,
                0.065
            ], [
                0.215,
                0.135,
                -0.065
            ], [
                -0.215,
                0.135,
                -0.065
            ]));
        b.with({
            color: mixColor(wood, PALETTE.trunk, 0.4),
            pattern: PATTERN.none,
            ink: 'trough'
        }, ()=>b.box([
                -0.25,
                0.16,
                -0.1
            ], [
                0.25,
                0.175,
                -0.07
            ]));
        return {
            mesh: b.build()
        };
    }
});
export const grazer = definePart({
    prop: 'grazer',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 269);
        const cow = item.variant === 'cow';
        const k = cow ? 1.35 : 1;
        b.at(compose(translation((r('ox') - 0.5) * 0.2, 0, (r('oz') - 0.5) * 0.2), rotationY((item.params?.turn ?? 0) * Math.PI / 4)), ()=>{
            const coat = cow ? r('coat') < 0.5 ? PALETTE.trunk : PALETTE.white : mixColor(PALETTE.white, PALETTE.stoneShade, r('coat') * 0.5);
            const dark = cow ? mixColor(PALETTE.trunk, PALETTE.metal, 0.4) : PALETTE.metal;
            b.with({
                color: dark,
                pattern: PATTERN.none,
                ink: 'legs'
            }, ()=>{
                const legH = cow ? 0.09 : 0.075;
                for (const [x, z] of [
                    [
                        -0.075,
                        -0.04
                    ],
                    [
                        -0.075,
                        0.04
                    ],
                    [
                        0.07,
                        -0.04
                    ],
                    [
                        0.07,
                        0.04
                    ]
                ])b.boxAt([
                    x * k,
                    0,
                    z * k
                ], [
                    0.026 * k,
                    legH * k,
                    0.026 * k
                ], {
                    skip: [
                        'bottom',
                        'top'
                    ]
                });
            });
            if (cow) {
                b.with({
                    color: coat,
                    pattern: PATTERN.none,
                    ink: 'body'
                }, ()=>{
                    lump(b, 0, 0.135 * k, 0, 0.125 * k, 0.075 * k, 0.07 * k, {
                        seg: 8,
                        rings: 5
                    });
                    b.with({
                        color: coat === PALETTE.white ? PALETTE.trunk : PALETTE.white
                    }, ()=>lump(b, -0.03, 0.17 * k, 0.045, 0.06, 0.05, 0.04, {
                            seg: 6,
                            rings: 4
                        }));
                });
                b.with({
                    color: coat,
                    pattern: PATTERN.none,
                    ink: 'head'
                }, ()=>lump(b, 0.155 * k, 0.07 * k, 0, 0.05 * k, 0.04 * k, 0.036 * k, {
                        seg: 6,
                        rings: 4
                    }));
            } else {
                soft(b, {
                    ink: 'body'
                }, (s)=>{
                    s.b.setColor(coat).setPattern(PATTERN.none);
                    const puffs = [
                        [
                            0,
                            0.15,
                            0,
                            0.1
                        ],
                        [
                            -0.07,
                            0.135,
                            0.02,
                            0.075
                        ],
                        [
                            0.06,
                            0.14,
                            -0.02,
                            0.075
                        ],
                        [
                            0.01,
                            0.13,
                            0.055,
                            0.07
                        ],
                        [
                            -0.01,
                            0.135,
                            -0.055,
                            0.07
                        ]
                    ];
                    for (const [x, y, z, rr] of puffs)s.ball(x, y, z, rr, rr * 0.85, rr, 6, 4);
                });
                const graze = r('graze') < 0.6;
                b.with({
                    color: dark,
                    pattern: PATTERN.none,
                    ink: 'head'
                }, ()=>{
                    lump(b, 0.135, graze ? 0.075 : 0.15, 0, 0.045, 0.04, 0.035, {
                        seg: 6,
                        rings: 3
                    });
                    for (const z of [
                        -0.035,
                        0.035
                    ])b.boxAt([
                        0.115,
                        graze ? 0.1 : 0.175,
                        z
                    ], [
                        0.02,
                        0.012,
                        0.03
                    ]);
                });
            }
        });
        return {
            mesh: b.build()
        };
    }
});
