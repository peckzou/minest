import { CELL_H } from '../../core/grid.js';
import { compose, rotationY, rotationZ, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE, RAMPS } from '../../style/palette.js';
import { anchorsOf } from './movers.part.js';
const BLUE = RAMPS.roof[1], GREEN = RAMPS.roof[3], ORANGE = RAMPS.roof[2];
function board(b, ink, color, x0, y0, x1, y1, z = 0.01, t = 0.03, pattern = PATTERN.none) {
    b.with({
        color,
        pattern,
        ink
    }, ()=>b.box([
            x0,
            y0,
            z
        ], [
            x1,
            y1,
            z + t
        ], {
            skip: [
                'n'
            ]
        }));
}
function disc(b, ink, color, x, y, r, z, seg = 14, turn = 0) {
    b.with({
        color,
        pattern: PATTERN.none,
        ink
    }, ()=>{
        for(let i = 0; i < seg; i++){
            const a = turn + i / seg * Math.PI * 2, c = turn + (i + 1) / seg * Math.PI * 2;
            b.tri([
                x,
                y,
                z
            ], [
                x + Math.cos(a) * r,
                y + Math.sin(a) * r,
                z
            ], [
                x + Math.cos(c) * r,
                y + Math.sin(c) * r,
                z
            ]);
        }
    });
}
function awning(b, color, w, y, d) {
    const n = 6, step = w * 2 / n;
    for(let i = 0; i < n; i++){
        b.with({
            color: i % 2 ? PALETTE.white : color,
            pattern: PATTERN.cloth,
            ink: 'awning'
        }, ()=>{
            const x0 = -w + i * step, x1 = x0 + step;
            b.quad([
                x0,
                y - 0.14,
                d
            ], [
                x1,
                y - 0.14,
                d
            ], [
                x1,
                y,
                0.01
            ], [
                x0,
                y,
                0.01
            ]);
            b.quad([
                x0,
                y - 0.2,
                d
            ], [
                x1,
                y - 0.2,
                d
            ], [
                x1,
                y - 0.14,
                d
            ], [
                x0,
                y - 0.14,
                d
            ]);
            b.quad([
                x0,
                y - 0.01,
                0.01
            ], [
                x1,
                y - 0.01,
                0.01
            ], [
                x1,
                y - 0.15,
                d
            ], [
                x0,
                y - 0.15,
                d
            ]);
        });
    }
}
function column(b, x, y0, y1, r = 0.045) {
    b.with({
        color: PALETTE.marble,
        pattern: PATTERN.marble,
        ink: 'columns'
    }, ()=>{
        b.at(translation(x, y0, 0.09), ()=>b.lathe([
                [
                    r * 1.5,
                    0
                ],
                [
                    r * 1.5,
                    0.04
                ],
                [
                    r,
                    0.05
                ],
                [
                    r * 0.86,
                    y1 - y0 - 0.05
                ],
                [
                    r * 1.5,
                    y1 - y0 - 0.04
                ],
                [
                    r * 1.5,
                    y1 - y0
                ]
            ], {
                segments: 10,
                capBottom: true,
                capTop: true
            }));
    });
}
function gable(b, color, w, y, h) {
    const z = 0.17;
    b.with({
        color: PALETTE.marble,
        pattern: PATTERN.marble,
        ink: 'beam'
    }, ()=>b.box([
            -w,
            y,
            0
        ], [
            w,
            y + 0.06,
            z
        ], {
            skip: [
                'n'
            ]
        }));
    b.with({
        color,
        pattern: PATTERN.none,
        ink: 'gable'
    }, ()=>{
        b.tri([
            -w,
            y + 0.06,
            z
        ], [
            w,
            y + 0.06,
            z
        ], [
            0,
            y + h,
            z
        ]);
        b.quad([
            w,
            y + 0.06,
            z
        ], [
            w,
            y + 0.06,
            0
        ], [
            0,
            y + h,
            0
        ], [
            0,
            y + h,
            z
        ]);
        b.quad([
            -w,
            y + 0.06,
            0
        ], [
            -w,
            y + 0.06,
            z
        ], [
            0,
            y + h,
            z
        ], [
            0,
            y + h,
            0
        ]);
    });
}
const FRONTS = {
    museum (b) {
        for (const x of [
            -0.42,
            -0.28,
            0.28,
            0.42
        ])column(b, x, 0, 0.62);
        gable(b, PALETTE.stone, 0.5, 0.62, 0.3);
        disc(b, 'seal', PALETTE.yellow, 0, 0.75, 0.06, 0.175);
        for (const x of [
            -0.575,
            0.575
        ])board(b, 'rod', PALETTE.yellow, x - 0.07, 0.74, x + 0.07, 0.765, 0.01, 0.05);
    },
    bank (b) {
        for (const x of [
            -0.34,
            0.34
        ])column(b, x, 0, 0.62, 0.06);
        gable(b, PALETTE.stoneShade, 0.46, 0.62, 0.26);
        disc(b, 'coin-edge', ORANGE, 0, 0.73, 0.06, 0.174);
    },
    library (b) {
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'book'
        }, ()=>{
            b.quad([
                -0.24,
                0.66,
                0.03
            ], [
                0,
                0.62,
                0.1
            ], [
                0,
                0.84,
                0.1
            ], [
                -0.24,
                0.88,
                0.03
            ]);
            b.quad([
                0,
                0.62,
                0.1
            ], [
                0.24,
                0.66,
                0.03
            ], [
                0.24,
                0.88,
                0.03
            ], [
                0,
                0.84,
                0.1
            ]);
        });
        b.with({
            color: BLUE,
            pattern: PATTERN.none,
            ink: 'cover'
        }, ()=>b.box([
                -0.27,
                0.6,
                0
            ], [
                0.27,
                0.65,
                0.05
            ], {
                skip: [
                    'n'
                ]
            }));
        [
            PALETTE.redDark,
            GREEN,
            BLUE,
            ORANGE,
            PALETTE.trunk,
            GREEN
        ].forEach((c, i)=>{
            for (const s of [
                -1,
                1
            ])board(b, 'spines', c, s * 0.52 - 0.0 + (s < 0 ? i * 0.035 : -i * 0.035) - 0.016, 0.1, s * 0.52 + (s < 0 ? i * 0.035 : -i * 0.035) + 0.016, 0.34 + i * 7 % 3 * 0.03, 0.01, 0.05);
        });
    },
    cafe (b) {
        awning(b, PALETTE.brick, 0.46, 0.72, 0.3);
        board(b, 'board', PALETTE.trunk, 0.3, 0.76, 0.56, 1.0, 0.02, 0.03);
        board(b, 'cup', PALETTE.white, 0.36, 0.81, 0.48, 0.89, 0.05, 0.02);
        board(b, 'handle', PALETTE.white, 0.48, 0.83, 0.51, 0.87, 0.05, 0.02);
    },
    cinema (b) {
        b.with({
            color: PALETTE.redDark,
            pattern: PATTERN.none,
            ink: 'marquee'
        }, ()=>b.box([
                -0.5,
                0.62,
                0
            ], [
                0.5,
                0.8,
                0.3
            ], {
                skip: [
                    'n'
                ]
            }));
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.glow,
            ink: 'panel'
        }, ()=>b.quad([
                -0.44,
                0.65,
                0.305
            ], [
                0.44,
                0.65,
                0.305
            ], [
                0.44,
                0.77,
                0.305
            ], [
                -0.44,
                0.77,
                0.305
            ]));
        for(let i = 0; i < 4; i++)board(b, 'letters', PALETTE.metal, -0.36 + i * 0.2, 0.68, -0.26 + i * 0.2, 0.74, 0.306, 0.004);
        b.with({
            color: PALETTE.red,
            pattern: PATTERN.none,
            ink: 'sign'
        }, ()=>b.box([
                -0.06,
                0.8,
                0.02
            ], [
                0.06,
                1.35,
                0.14
            ], {
                skip: [
                    'n',
                    'bottom'
                ]
            }));
    },
    'fire-station' (b) {
        for (const s of [
            -1,
            1
        ]){
            const x0 = s < 0 ? -0.5 : 0.22, x1 = x0 + 0.28;
            board(b, 'doors', PALETTE.red, x0, 0, x1, 0.56, 0.01, 0.03, PATTERN.planks);
            for(let i = 0; i < 2; i++)board(b, 'panes', PALETTE.glass, x0 + 0.04 + i * 0.11, 0.36, x0 + 0.13 + i * 0.11, 0.5, 0.04, 0.006, PATTERN.glass);
        }
        board(b, 'sign', PALETTE.white, -0.3, 0.64, 0.3, 0.76, 0.01, 0.03);
        for(let i = 0; i < 4; i++)board(b, 'letters', PALETTE.redDark, -0.22 + i * 0.12, 0.67, -0.14 + i * 0.12, 0.73, 0.041, 0.004);
        board(b, 'bracket', PALETTE.metal, -0.1, 0.94, 0.1, 0.965, 0, 0.14);
    },
    factory (b) {
        for(let i = 0; i < 6; i++)board(b, 'roller', i % 2 ? PALETTE.stoneShade : PALETTE.stone, 0.22, i * 0.09, 0.54, (i + 1) * 0.09, 0.01, 0.025);
    },
    hospital (b) {
        board(b, 'canopy', PALETTE.white, -0.46, 0.64, 0.46, 0.7, 0, 0.26);
        board(b, 'plaque', PALETTE.white, -0.15, 0.74, 0.15, 1.04, 0.01, 0.03);
        for (const x of [
            -0.08,
            0.05
        ])board(b, 'letter', BLUE, x, 0.79, x + 0.035, 0.99, 0.041, 0.006);
        board(b, 'letter', BLUE, -0.05, 0.87, 0.05, 0.905, 0.041, 0.006);
    },
    hotel (b) {
        awning(b, RAMPS.roof[4], 0.36, 0.74, 0.34);
        b.with({
            color: RAMPS.roof[4],
            pattern: PATTERN.none,
            ink: 'sign'
        }, ()=>b.box([
                0.42,
                0.7,
                0.02
            ], [
                0.54,
                1.5,
                0.2
            ], {
                skip: [
                    'n'
                ]
            }));
        for(let i = 0; i < 4; i++)disc(b, 'stars', PALETTE.yellow, 0.48, 0.84 + i * 0.17, 0.04, 0.206, 5, Math.PI / 2);
        board(b, 'carpet', PALETTE.redDark, -0.14, 0, 0.14, 0.012, 0.02, 0.5);
    },
    'tea-house' (b) {
        board(b, 'rail', PALETTE.trunk, -0.32, 0.7, 0.32, 0.73, 0.02, 0.04);
        for (const x of [
            -0.42,
            0.42
        ])board(b, 'hook', PALETTE.trunk, x - 0.01, 0.7, x + 0.01, 0.74, 0.0, 0.14);
    },
    aquarium (b) {
        for (const x of [
            -0.42,
            0.42
        ]){
            disc(b, 'ring', PALETTE.metal, x, 0.4, 0.15, 0.02, 18);
            disc(b, 'water', PALETTE.shallow, x, 0.4, 0.12, 0.026, 18);
        }
        for(let i = 0; i < 5; i++)disc(b, 'wave', i % 2 ? PALETTE.sea : BLUE, -0.28 + i * 0.14, 0.72, 0.09, 0.02, 14);
    },
    station (b) {
        board(b, 'canopy', PALETTE.redDark, -0.5, 0.64, 0.5, 0.69, 0, 0.4);
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'valance'
        }, ()=>{
            for(let i = 0; i < 10; i++)b.tri([
                -0.5 + i * 0.1,
                0.64,
                0.402
            ], [
                -0.45 + i * 0.1,
                0.57,
                0.402
            ], [
                -0.4 + i * 0.1,
                0.64,
                0.402
            ]);
        });
        for (const x of [
            -0.46,
            0.46
        ])b.with({
            color: PALETTE.metal,
            pattern: PATTERN.metal,
            ink: 'posts'
        }, ()=>b.box([
                x - 0.015,
                0,
                0.35
            ], [
                x + 0.015,
                0.64,
                0.38
            ]));
        board(b, 'plate', BLUE, -0.22, 0.72, 0.22, 0.84, 0.01, 0.03);
        board(b, 'name', PALETTE.white, -0.16, 0.76, 0.16, 0.8, 0.041, 0.004);
    }
};
export const front = definePart({
    feature: 'mw-front',
    build (item, ctx) {
        const b = ctx.mesh();
        FRONTS[item.variant ?? '']?.(b);
        return {
            mesh: b.build(),
            anchors: anchorsOf('mw-front', item.variant)
        };
    }
});
const drum = (b, color, r, h)=>b.with({
        color,
        pattern: PATTERN.none,
        ink: 'drum'
    }, ()=>b.at(translation(0, -0.3, 0), ()=>b.lathe([
                [
                    r,
                    0
                ],
                [
                    r,
                    h + 0.3
                ]
            ], {
                segments: 18,
                capTop: true
            })));
const dome = (b, color, r, y, h = 0.8)=>b.with({
        color,
        pattern: PATTERN.none,
        ink: 'dome'
    }, ()=>b.at(translation(0, y, 0), ()=>b.lathe(Array.from({
                length: 7
            }, (_, i)=>[
                    Math.cos(i / 6 * (Math.PI / 2)) * r,
                    Math.sin(i / 6 * (Math.PI / 2)) * r * h
                ]), {
                segments: 18
            })));
const ROOFS = {
    dome (b) {
        drum(b, PALETTE.marble, 0.36, 0.14);
        dome(b, GREEN, 0.34, 0.14);
        b.with({
            color: PALETTE.yellow,
            pattern: PATTERN.metal,
            ink: 'finial'
        }, ()=>b.boxAt([
                0,
                0.4,
                0
            ], [
                0.03,
                0.3,
                0.03
            ]));
    },
    'blue-dome' (b) {
        drum(b, PALETTE.white, 0.4, 0.06);
        dome(b, '#4f7fd6', 0.38, 0.06, 0.95);
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'finial'
        }, ()=>{
            b.boxAt([
                0,
                0.42,
                0
            ], [
                0.025,
                0.3,
                0.025
            ]);
            b.boxAt([
                0,
                0.5,
                0
            ], [
                0.1,
                0.025,
                0.025
            ]);
        });
    },
    lantern (b) {
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.planks,
            ink: 'base'
        }, ()=>b.boxAt([
                0,
                -0.1,
                0
            ], [
                0.4,
                0.2,
                0.4
            ]));
        b.with({
            color: PALETTE.yellow,
            pattern: PATTERN.glow,
            ink: 'glass'
        }, ()=>b.boxAt([
                0,
                0.1,
                0
            ], [
                0.3,
                0.18,
                0.3
            ], {
                skip: [
                    'top',
                    'bottom'
                ]
            }));
        b.with({
            color: BLUE,
            pattern: PATTERN.shingles,
            ink: 'cap'
        }, ()=>b.at(compose(translation(0, 0.28, 0), rotationY(Math.PI / 4)), ()=>b.lathe([
                    [
                        0.3,
                        0
                    ],
                    [
                        0,
                        0.22
                    ]
                ], {
                    segments: 4,
                    smooth: false,
                    capBottom: true
                })));
    },
    antenna (b) {
        b.with({
            color: PALETTE.stoneShade,
            pattern: PATTERN.none,
            ink: 'base'
        }, ()=>b.boxAt([
                0,
                -0.2,
                0
            ], [
                0.5,
                0.4,
                0.5
            ]));
        b.with({
            color: PALETTE.metal,
            pattern: PATTERN.metal,
            ink: 'mast'
        }, ()=>b.lathe([
                [
                    0.05,
                    0.2
                ],
                [
                    0.035,
                    0.6
                ],
                [
                    0.015,
                    1.3
                ],
                [
                    0,
                    1.5
                ]
            ], {
                segments: 8
            }));
        b.with({
            color: PALETTE.metal,
            pattern: PATTERN.metal,
            ink: 'arms'
        }, ()=>{
            b.boxAt([
                0,
                0.7,
                0
            ], [
                0.22,
                0.02,
                0.02
            ]);
            b.boxAt([
                0,
                0.95,
                0
            ], [
                0.02,
                0.02,
                0.16
            ]);
        });
    },
    clock (b) {
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.planks,
            ink: 'turret'
        }, ()=>b.boxAt([
                0,
                -0.2,
                0
            ], [
                0.34,
                0.6,
                0.34
            ]));
        for(let i = 0; i < 4; i++){
            b.at(rotationY(i * Math.PI / 2), ()=>{
                disc(b, 'rim', PALETTE.metal, 0, 0.22, 0.12, 0.172, 16);
                disc(b, 'face', PALETTE.white, 0, 0.22, 0.1, 0.176, 16);
            });
        }
        b.with({
            color: PALETTE.redDark,
            pattern: PATTERN.shingles,
            ink: 'cap'
        }, ()=>b.at(compose(translation(0, 0.4, 0), rotationY(Math.PI / 4)), ()=>b.lathe([
                    [
                        0.28,
                        0
                    ],
                    [
                        0,
                        0.26
                    ]
                ], {
                    segments: 4,
                    smooth: false,
                    capBottom: true
                })));
    },
    star (b) {
        b.with({
            color: PALETTE.metal,
            pattern: PATTERN.metal,
            ink: 'post'
        }, ()=>b.boxAt([
                0,
                -0.1,
                0
            ], [
                0.03,
                0.4,
                0.03
            ]));
    },
    fish (b) {
        b.with({
            color: PALETTE.metal,
            pattern: PATTERN.metal,
            ink: 'post'
        }, ()=>b.boxAt([
                0,
                -0.1,
                0
            ], [
                0.03,
                0.34,
                0.03
            ]));
    },
    cross (b) {
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'base'
        }, ()=>b.boxAt([
                0,
                -0.2,
                0
            ], [
                0.4,
                0.3,
                0.4
            ]));
    }
};
export const roofTop = definePart({
    feature: 'mw-roof',
    build (item, ctx) {
        const b = ctx.mesh();
        ROOFS[item.variant ?? '']?.(b);
        return {
            mesh: b.build(),
            anchors: anchorsOf('mw-roof', item.variant)
        };
    }
});
export const tier = definePart({
    feature: 'mw-tier',
    build (_item, ctx) {
        const b = ctx.mesh();
        const y = 0.02, r = 0.62, rise = 0.17, tip = 0.06;
        for(let i = 0; i < 4; i++){
            b.at(rotationY(i * Math.PI / 2), ()=>{
                b.with({
                    color: GREEN,
                    pattern: PATTERN.shingles,
                    ink: 'eaves'
                }, ()=>{
                    b.quad([
                        -r,
                        y + tip,
                        r
                    ], [
                        0,
                        y,
                        r * 0.97
                    ], [
                        0,
                        y + rise,
                        0.36
                    ], [
                        -0.36,
                        y + rise,
                        0.36
                    ]);
                    b.quad([
                        0,
                        y,
                        r * 0.97
                    ], [
                        r,
                        y + tip,
                        r
                    ], [
                        0.36,
                        y + rise,
                        0.36
                    ], [
                        0,
                        y + rise,
                        0.36
                    ]);
                });
                b.with({
                    color: PALETTE.redDark,
                    pattern: PATTERN.none,
                    ink: 'under'
                }, ()=>{
                    b.quad([
                        0,
                        y - 0.01,
                        r * 0.97
                    ], [
                        -r,
                        y + tip - 0.01,
                        r
                    ], [
                        -0.34,
                        y - 0.02,
                        0.34
                    ], [
                        0,
                        y - 0.02,
                        0.34
                    ]);
                    b.quad([
                        r,
                        y + tip - 0.01,
                        r
                    ], [
                        0,
                        y - 0.01,
                        r * 0.97
                    ], [
                        0,
                        y - 0.02,
                        0.34
                    ], [
                        0.34,
                        y - 0.02,
                        0.34
                    ]);
                });
            });
        }
        return {
            mesh: b.build(),
            anchors: anchorsOf('mw-tier')
        };
    }
});
export const capstone = definePart({
    feature: 'mw-capstone',
    build (_item, ctx) {
        const b = ctx.mesh();
        b.with({
            color: PALETTE.yellow,
            pattern: PATTERN.metal,
            ink: 'cap'
        }, ()=>b.at(compose(translation(0, CELL_H, 0), rotationY(Math.PI / 4)), ()=>b.lathe([
                    [
                        0.68,
                        0
                    ],
                    [
                        0,
                        0.7
                    ]
                ], {
                    segments: 4,
                    smooth: false,
                    capBottom: true
                })));
        return {
            mesh: b.build(),
            anchors: anchorsOf('mw-capstone')
        };
    }
});
