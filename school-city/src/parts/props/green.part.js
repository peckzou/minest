import { compose, rotationY, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { SLOT_INSET } from '../../gen/frames.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { terraceGrass } from '../../style/terrain.js';
import { PALETTE } from '../../style/palette.js';
import { clothColors, dab, lump, mixColor, pot, rngOf, tube, vary, TONE } from './kit.js';
const LINE = -(0.5 - SLOT_INSET);
export const sward = definePart({
    prop: 'sward',
    build (item, ctx) {
        const b = ctx.mesh();
        const mask = item.params?.mask ?? 0;
        const stripe = item.params?.stripe ?? 0;
        const y = 0.011;
        const inset = (d)=>mask & 1 << d ? 0.5 : 0.44;
        const x0 = -inset(3), x1 = inset(1), z0 = -inset(0), z1 = inset(2);
        const up = [
            0,
            1,
            0
        ];
        b.translate(SLOT_INSET, 0, SLOT_INSET);
        const level = item.params?.level ?? 1;
        const light = mixColor(terraceGrass(level), PALETTE.grassHigh, stripe ? 0.55 : 0.32);
        b.setColor(light).setPattern(PATTERN.grass).setInkId(new MeshBuilder({
            ink: 'terrain'
        }).inkOf(`ground${level}`));
        b.quad([
            x0,
            y,
            z1
        ], [
            x1,
            y,
            z1
        ], [
            x1,
            y,
            z0
        ], [
            x0,
            y,
            z0
        ], {
            normals: [
                up,
                up,
                up,
                up
            ]
        });
        return {
            mesh: b.build()
        };
    }
});
function ribbon(b, a, c, w) {
    const dx = c[0] - a[0], dz = c[2] - a[2];
    const len = Math.hypot(dx, dz) || 1;
    const px = -dz / len * w * 0.5, pz = dx / len * w * 0.5;
    const p1 = [
        a[0] - px,
        a[1],
        a[2] - pz
    ], p2 = [
        a[0] + px,
        a[1],
        a[2] + pz
    ];
    const p3 = [
        c[0] + px,
        c[1],
        c[2] + pz
    ], p4 = [
        c[0] - px,
        c[1],
        c[2] - pz
    ];
    b.quad(p1, p2, p3, p4);
    const lo = (p)=>[
            p[0],
            p[1] - 0.004,
            p[2]
        ];
    b.quad(lo(p4), lo(p3), lo(p2), lo(p1));
}
export const maypole = definePart({
    prop: 'maypole',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 977);
        const H = 1.45, R = 0.42;
        b.rotateY(r('turn') * Math.PI);
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'pole'
        }, ()=>b.lathe([
                [
                    0.05,
                    0
                ],
                [
                    0.04,
                    H * 0.5
                ],
                [
                    0.03,
                    H
                ]
            ], {
                segments: 8,
                capTop: true
            }));
        b.with({
            color: PALETTE.red,
            pattern: PATTERN.none,
            ink: 'spiral'
        }, ()=>{
            const turns = 5, steps = 40;
            const pts = [];
            for(let i = 0; i <= steps; i++){
                const t = i / steps, a = t * turns * Math.PI * 2, y = 0.08 + t * (H - 0.25);
                const rad = 0.05 - t * 0.02 + 0.006;
                pts.push([
                    Math.cos(a) * rad,
                    y,
                    Math.sin(a) * rad
                ]);
            }
            tube(b, pts, 0.011, {
                seg: 3
            });
        });
        const crownY = H - 0.1;
        b.with({
            color: vary(PALETTE.leafDark, r('crown')),
            pattern: PATTERN.leaves,
            ink: 'crown',
            sway: 0.15
        }, ()=>{
            for(let i = 0; i < 6; i++){
                const a = i / 6 * Math.PI * 2;
                lump(b, Math.cos(a) * 0.08, crownY, Math.sin(a) * 0.08, 0.05, 0.035, 0.05, {
                    seg: 6,
                    rings: 3,
                    normal: TONE.lit,
                    twist: i
                });
            }
        });
        b.with({
            color: PALETTE.pink,
            pattern: PATTERN.none,
            ink: 'crown',
            sway: 0.15
        }, ()=>{
            for(let i = 0; i < 6; i++){
                const a = (i + 0.5) / 6 * Math.PI * 2;
                dab(b, Math.cos(a) * 0.1, crownY + 0.025, Math.sin(a) * 0.1, 0.025, TONE.up, 5, 0.012);
            }
        });
        b.with({
            color: PALETTE.yellow,
            pattern: PATTERN.none,
            ink: 'knob'
        }, ()=>lump(b, 0, H + 0.03, 0, 0.035, 0.035, 0.035, {
                seg: 6,
                rings: 4
            }));
        const colors = clothColors();
        for(let i = 0; i < 6; i++){
            const a = (i + r('ra') * 0.2) / 6 * Math.PI * 2;
            const top = [
                Math.cos(a) * 0.03,
                crownY - 0.04,
                Math.sin(a) * 0.03
            ];
            const mid = [
                Math.cos(a) * R * 0.55,
                H * 0.42,
                Math.sin(a) * R * 0.55
            ];
            const foot = [
                Math.cos(a) * R,
                0.02,
                Math.sin(a) * R
            ];
            b.with({
                color: colors[(i + Math.floor(r('rc') * 7)) % colors.length],
                pattern: PATTERN.cloth,
                ink: 'ribbons'
            }, ()=>{
                b.setSway((x, _y, z)=>Math.min(1, Math.hypot(x, z) / (R * 0.5)) * Math.max(0, 1 - Math.hypot(x, z) / R) * 1.6);
                ribbon(b, top, mid, 0.06);
                ribbon(b, mid, foot, 0.06);
                b.setSway(0);
            });
            b.with({
                color: PALETTE.trunk,
                pattern: PATTERN.none,
                ink: 'pegs'
            }, ()=>b.boxAt([
                    foot[0],
                    0,
                    foot[2]
                ], [
                    0.03,
                    0.04,
                    0.03
                ], {
                    skip: [
                        'bottom'
                    ]
                }));
        }
        return {
            mesh: b.build(),
            anchors: {
                dance: translation(0, 0, 0)
            }
        };
    }
});
export const ringBench = definePart({
    prop: 'ring-bench',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 409);
        const ri = 0.16, ro = 0.3, y = 0.12, t = 0.03;
        const wood = vary(PALETTE.wood, r('wood'));
        b.at(rotationY(Math.PI / 8), ()=>{
            b.with({
                color: wood,
                pattern: PATTERN.planks,
                ink: 'seat'
            }, ()=>{
                b.lathe([
                    [
                        ro,
                        y
                    ],
                    [
                        ro,
                        y + t
                    ],
                    [
                        ri,
                        y + t
                    ],
                    [
                        ri,
                        y
                    ],
                    [
                        ro,
                        y
                    ]
                ], {
                    segments: 8,
                    smooth: false
                });
            });
        });
        b.with({
            color: mixColor(wood, PALETTE.trunk, 0.4),
            pattern: PATTERN.none,
            ink: 'legs'
        }, ()=>{
            for(let i = 0; i < 8; i++){
                const a = (i + 0.5) / 8 * Math.PI * 2 + Math.PI / 8, rad = (ri + ro) / 2;
                b.boxAt([
                    Math.cos(a) * rad,
                    0,
                    Math.sin(a) * rad
                ], [
                    0.03,
                    y,
                    0.03
                ], {
                    skip: [
                        'bottom',
                        'top'
                    ]
                });
            }
        });
        const seat = (k)=>{
            const a = k * Math.PI / 2;
            return compose(rotationY(-a), translation(0, y + t, (ri + ro) / 2));
        };
        return {
            mesh: b.build(),
            anchors: {
                'seat-0': seat(0),
                'seat-1': seat(1),
                'seat-2': seat(2),
                'seat-3': seat(3)
            }
        };
    }
});
export const villageSign = definePart({
    prop: 'village-sign',
    build (item, ctx) {
        const b = ctx.mesh();
        const look = item.params?.look ?? 0;
        const r = rngOf(ctx.seed ^ look * 563);
        const z = LINE + 0.12;
        b.rotateZ((r('lean') - 0.5) * 0.03);
        b.with({
            color: PALETTE.trunk,
            pattern: PATTERN.none,
            ink: 'post'
        }, ()=>b.boxAt([
                0,
                0,
                z
            ], [
                0.06,
                0.86,
                0.06
            ], {
                skip: [
                    'bottom'
                ]
            }));
        b.with({
            color: mixColor(PALETTE.trunk, PALETTE.wood, 0.4),
            pattern: PATTERN.none,
            ink: 'base'
        }, ()=>b.boxAt([
                0,
                0,
                z
            ], [
                0.12,
                0.08,
                0.12
            ], {
                skip: [
                    'bottom'
                ]
            }));
        const field = [
            PALETTE.glass,
            PALETTE.redDark,
            PALETTE.leafDark
        ][look % 3];
        b.with({
            color: field,
            pattern: PATTERN.none,
            ink: 'board'
        }, ()=>b.box([
                -0.17,
                0.5,
                z + 0.035
            ], [
                0.17,
                0.72,
                z + 0.06
            ]));
        b.with({
            color: PALETTE.yellow,
            pattern: PATTERN.none,
            ink: 'frame'
        }, ()=>{
            b.box([
                -0.19,
                0.48,
                z + 0.03
            ], [
                0.19,
                0.5,
                z + 0.065
            ]);
            b.box([
                -0.19,
                0.72,
                z + 0.03
            ], [
                0.19,
                0.74,
                z + 0.065
            ]);
        });
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'emblem'
        }, ()=>{
            const kind = Math.floor(look / 3) % 3;
            if (kind === 0) for(let i = -1; i <= 1; i++)b.box([
                i * 0.035 - 0.008,
                0.54,
                z + 0.06
            ], [
                i * 0.035 + 0.008,
                0.68,
                z + 0.068
            ]);
            else if (kind === 1) {
                b.box([
                    -0.08,
                    0.55,
                    z + 0.06
                ], [
                    0.08,
                    0.58,
                    z + 0.068
                ]);
                b.box([
                    -0.006,
                    0.58,
                    z + 0.06
                ], [
                    0.006,
                    0.69,
                    z + 0.068
                ]);
            } else b.box([
                -0.03,
                0.55,
                z + 0.06
            ], [
                0.03,
                0.68,
                z + 0.068
            ]);
        });
        return {
            mesh: b.build()
        };
    }
});
export const citrusPot = definePart({
    prop: 'citrus-pot',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 457);
        pot(b, 0.1, 0.16, PALETTE.brick, 'pot');
        b.with({
            color: PALETTE.trunk,
            pattern: PATTERN.bark,
            ink: 'tree'
        }, ()=>tube(b, [
                [
                    0,
                    0.15,
                    0
                ],
                [
                    0,
                    0.32,
                    0
                ]
            ], [
                0.018,
                0.014
            ], {
                seg: 5
            }));
        const leaf = vary(PALETTE.leafDark, r('leaf'));
        b.with({
            color: leaf,
            pattern: PATTERN.leaves,
            ink: 'tree',
            sway: 0.25
        }, ()=>lump(b, 0, 0.4, 0, 0.13, 0.12, 0.13, {
                seg: 8,
                rings: 5,
                normal: TONE.lit
            }));
        const fruit = r('kind') < 0.6 ? mixColor(PALETTE.yellow, PALETTE.red, 0.45) : PALETTE.yellow;
        b.with({
            color: fruit,
            pattern: PATTERN.none,
            ink: 'tree',
            sway: 0.25
        }, ()=>{
            for(let i = 0; i < 7; i++){
                const a = i / 7 * Math.PI * 2 + r('a') * 0.4, e = 0.1 + r('e', i) * 0.8;
                dab(b, Math.cos(a) * Math.cos(e) * 0.13, 0.4 + Math.sin(e) * 0.11, Math.sin(a) * Math.cos(e) * 0.13, 0.022, TONE.lit, 5, 0.015);
            }
        });
        return {
            mesh: b.build()
        };
    }
});
export const pergola = definePart({
    prop: 'pergola',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 211);
        const h = 0.62, s = 0.36;
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'columns'
        }, ()=>{
            for (const [x, z] of [
                [
                    -s,
                    -s
                ],
                [
                    s,
                    -s
                ],
                [
                    -s,
                    s
                ],
                [
                    s,
                    s
                ]
            ]){
                b.at(translation(x, 0, z), ()=>{
                    b.box([
                        -0.06,
                        0,
                        -0.06
                    ], [
                        0.06,
                        0.05,
                        0.06
                    ], {
                        skip: [
                            'bottom'
                        ]
                    });
                    b.lathe([
                        [
                            0.048,
                            0.05
                        ],
                        [
                            0.042,
                            h - 0.04
                        ]
                    ], {
                        segments: 8
                    });
                    b.box([
                        -0.06,
                        h - 0.04,
                        -0.06
                    ], [
                        0.06,
                        h,
                        0.06
                    ], {
                        skip: [
                            'bottom'
                        ]
                    });
                });
            }
        });
        b.with({
            color: PALETTE.wood,
            pattern: PATTERN.planks,
            ink: 'beams'
        }, ()=>{
            for (const z of [
                -s,
                s
            ])b.box([
                -s - 0.1,
                h,
                z - 0.035
            ], [
                s + 0.1,
                h + 0.07,
                z + 0.035
            ]);
            for(let i = 0; i < 5; i++){
                const x = -s + i * 2 * s / 4;
                b.box([
                    x - 0.025,
                    h + 0.07,
                    -s - 0.1
                ], [
                    x + 0.025,
                    h + 0.11,
                    s + 0.1
                ]);
            }
        });
        const leaf = vary(PALETTE.leaf, r('vine'));
        b.with({
            color: leaf,
            pattern: PATTERN.leaves,
            ink: 'vine',
            sway: 0.2
        }, ()=>{
            for(let i = 0; i < 7; i++)lump(b, -s + 0.08 + r('vx', i) * (2 * s - 0.16), h + 0.13, -s + 0.08 + r('vz', i) * (2 * s - 0.16), 0.16, 0.05, 0.13, {
                seg: 7,
                rings: 3,
                normal: TONE.lit,
                twist: i
            });
            for (const [x, z] of [
                [
                    s,
                    s
                ],
                [
                    -s,
                    -s
                ]
            ])lump(b, x, h * 0.55, z, 0.07, h * 0.45, 0.07, {
                seg: 6,
                rings: 4,
                normal: TONE.mid
            });
        });
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'table'
        }, ()=>b.lathe([
                [
                    0.03,
                    0
                ],
                [
                    0.025,
                    0.2
                ],
                [
                    0.13,
                    0.2
                ],
                [
                    0.13,
                    0.22
                ],
                [
                    0,
                    0.22
                ]
            ], {
                segments: 10
            }));
        return {
            mesh: b.build(),
            anchors: {
                'seat-0': translation(-0.2, 0.12, 0),
                'seat-1': compose(translation(0.2, 0.12, 0), rotationY(Math.PI))
            }
        };
    }
});
