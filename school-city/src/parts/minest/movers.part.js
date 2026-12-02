import { compose, rotationY, rotationZ, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE, RAMPS } from '../../style/palette.js';
const BLUE = RAMPS.roof[1], GREEN = RAMPS.roof[3], ORANGE = RAMPS.roof[2];
function flat(b, ink, color, r, z, seg = 14, turn = 0, x = 0, y = 0, pattern = PATTERN.none) {
    b.with({
        color,
        pattern,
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
function star(b, r) {
    b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.glow,
        ink: 'star'
    }, ()=>{
        for (const s of [
            1,
            -1
        ]){
            for(let i = 0; i < 10; i++){
                const R = (k)=>k % 2 ? r * 0.45 : r;
                const A = (k)=>Math.PI / 2 + k * Math.PI / 5;
                const p = (k)=>[
                        Math.cos(A(k)) * R(k),
                        Math.sin(A(k)) * R(k),
                        0.012 * s
                    ];
                if (s > 0) b.tri([
                    0,
                    0,
                    0.03
                ], p(i), p(i + 1));
                else b.tri([
                    0,
                    0,
                    -0.03
                ], p(i + 1), p(i));
            }
        }
    });
}
const cloth = (b, color, x0, x1, drop)=>b.with({
        color,
        pattern: PATTERN.cloth,
        ink: 'cloth'
    }, ()=>b.box([
            x0,
            -drop,
            -0.006
        ], [
            x1,
            0,
            0.006
        ]));
const bell = (b, k)=>b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.metal,
        ink: 'bell'
    }, ()=>b.at(translation(0, -0.13 * k, 0), ()=>b.lathe([
                [
                    0.07 * k,
                    0
                ],
                [
                    0.06 * k,
                    0.06 * k
                ],
                [
                    0.025 * k,
                    0.12 * k
                ],
                [
                    0,
                    0.13 * k
                ]
            ], {
                segments: 10,
                capBottom: true
            })));
const bulbs = (b, odd)=>b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.glow,
        ink: 'bulbs'
    }, ()=>{
        for(let i = odd; i < 8; i += 2)b.boxAt([
            -0.45 + i * 0.128,
            0,
            0
        ], [
            0.04,
            0.04,
            0.04
        ]);
    });
const lantern = (b)=>{
    b.with({
        color: PALETTE.trunk,
        pattern: PATTERN.none,
        ink: 'cord'
    }, ()=>b.box([
            -0.006,
            -0.06,
            -0.006
        ], [
            0.006,
            0,
            0.006
        ]));
    b.with({
        color: PALETTE.red,
        pattern: PATTERN.glow,
        ink: 'lantern'
    }, ()=>b.at(translation(0, -0.25, 0), ()=>b.lathe([
                [
                    0.03,
                    0
                ],
                [
                    0.075,
                    0.05
                ],
                [
                    0.075,
                    0.14
                ],
                [
                    0.03,
                    0.19
                ]
            ], {
                segments: 10,
                capBottom: true,
                capTop: true
            })));
};
const fish = (b, k)=>{
    flat(b, 'fish', ORANGE, 0.045 * k, 0.004, 8);
    flat(b, 'tail', PALETTE.red, 0.032 * k, 0.004, 3, Math.PI, 0.055 * k, 0);
    flat(b, 'eye', PALETTE.metal, 0.009 * k, 0.008, 6, 0, -0.022 * k, 0.012 * k);
};
export const MOVERS = {
    'banner-l': {
        at: translation(-0.575, 0.74, 0.04),
        draw: (b)=>cloth(b, PALETTE.redDark, -0.05, 0.05, 0.52)
    },
    'banner-r': {
        at: translation(0.575, 0.74, 0.04),
        draw: (b)=>cloth(b, PALETTE.redDark, -0.05, 0.05, 0.52)
    },
    coin: {
        at: translation(0, 1.06, 0.12),
        draw (b) {
            b.with({
                color: PALETTE.yellow,
                pattern: PATTERN.metal,
                ink: 'coin'
            }, ()=>b.at(rotationZ(0), ()=>b.at(compose(translation(0, 0, 0)), ()=>{
                        for (const s of [
                            1,
                            -1
                        ])for(let i = 0; i < 18; i++){
                            const a = i / 18 * Math.PI * 2, c = (i + 1) / 18 * Math.PI * 2, r = 0.12, z = 0.016 * s;
                            const p = [
                                Math.cos(a) * r,
                                Math.sin(a) * r,
                                z
                            ], q = [
                                Math.cos(c) * r,
                                Math.sin(c) * r,
                                z
                            ];
                            if (s > 0) {
                                b.tri([
                                    0,
                                    0,
                                    z
                                ], p, q);
                                b.quad([
                                    p[0],
                                    p[1],
                                    -0.016
                                ], [
                                    q[0],
                                    q[1],
                                    -0.016
                                ], q, p);
                            } else b.tri([
                                0,
                                0,
                                z
                            ], q, p);
                        }
                    })));
            for (const s of [
                1,
                -1
            ])b.at(rotationY(s > 0 ? 0 : Math.PI), ()=>b.with({
                    color: ORANGE,
                    pattern: PATTERN.none,
                    ink: 'mark'
                }, ()=>b.box([
                        -0.035,
                        -0.035,
                        0.016
                    ], [
                        0.035,
                        0.035,
                        0.022
                    ])));
        }
    },
    page: {
        at: translation(0, 0.62, 0.105),
        draw: (b)=>b.with({
                color: PALETTE.white,
                pattern: PATTERN.none,
                ink: 'page'
            }, ()=>{
                b.quad([
                    0,
                    0,
                    0.002
                ], [
                    0.22,
                    0.03,
                    0.002
                ], [
                    0.22,
                    0.24,
                    0.002
                ], [
                    0,
                    0.22,
                    0.002
                ]);
                b.quad([
                    0,
                    0,
                    -0.002
                ], [
                    0,
                    0.22,
                    -0.002
                ], [
                    0.22,
                    0.24,
                    -0.002
                ], [
                    0.22,
                    0.03,
                    -0.002
                ]);
            })
    },
    'steam-l': {
        at: translation(0.39, 0.92, 0.07),
        draw: (b)=>flat(b, 'steam', PALETTE.white, 0.035, 0, 9)
    },
    'steam-r': {
        at: translation(0.45, 0.92, 0.07),
        draw: (b)=>flat(b, 'steam', PALETTE.white, 0.028, 0, 9)
    },
    'bulbs-a': {
        at: translation(0, 0.8, 0.29),
        draw: (b)=>bulbs(b, 0)
    },
    'bulbs-b': {
        at: translation(0, 0.8, 0.29),
        draw: (b)=>bulbs(b, 1)
    },
    'star-sign': {
        at: translation(0, 1.46, 0.08),
        draw: (b)=>star(b, 0.12)
    },
    'bell-front': {
        at: translation(0, 0.94, 0.1),
        draw: (b)=>bell(b, 1)
    },
    beacon: {
        at: translation(-0.36, 0.82, 0.06),
        draw: (b)=>{
            b.with({
                color: PALETTE.red,
                pattern: PATTERN.glow,
                ink: 'lamp'
            }, ()=>b.lathe([
                    [
                        0.05,
                        0
                    ],
                    [
                        0.045,
                        0.08
                    ],
                    [
                        0,
                        0.11
                    ]
                ], {
                    segments: 8,
                    capBottom: true
                }));
            b.with({
                color: PALETTE.white,
                pattern: PATTERN.glow,
                ink: 'ray'
            }, ()=>b.box([
                    -0.012,
                    0.03,
                    0.04
                ], [
                    0.012,
                    0.06,
                    0.075
                ]));
        }
    },
    gear: {
        at: translation(-0.34, 0.78, 0.02),
        draw (b) {
            flat(b, 'gear', PALETTE.metal, 0.13, 0.012, 16);
            for(let i = 0; i < 8; i++)b.with({
                color: PALETTE.metal,
                pattern: PATTERN.none,
                ink: 'teeth'
            }, ()=>b.at(rotationZ(i * Math.PI / 4), ()=>b.box([
                        -0.025,
                        0.11,
                        0
                    ], [
                        0.025,
                        0.17,
                        0.02
                    ])));
            for(let i = 0; i < 4; i++)b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.none,
                ink: 'spokes'
            }, ()=>b.at(rotationZ(i * Math.PI / 2), ()=>b.box([
                        -0.012,
                        0.03,
                        0.013
                    ], [
                        0.012,
                        0.11,
                        0.018
                    ])));
            flat(b, 'hub', PALETTE.yellow, 0.05, 0.02, 10);
        }
    },
    'gear-small': {
        at: translation(-0.1, 0.9, 0.02),
        draw (b) {
            flat(b, 'gear', ORANGE, 0.075, 0.012, 14);
            for(let i = 0; i < 8; i++)b.with({
                color: ORANGE,
                pattern: PATTERN.none,
                ink: 'teeth'
            }, ()=>b.at(rotationZ(i * Math.PI / 4 + 0.39), ()=>b.box([
                        -0.017,
                        0.06,
                        0
                    ], [
                        0.017,
                        0.105,
                        0.02
                    ])));
            flat(b, 'hub', PALETTE.metal, 0.025, 0.02, 8);
        }
    },
    noren: {
        at: translation(0, 0.7, 0.04),
        draw: (b)=>{
            for(let i = 0; i < 4; i++)cloth(b, i % 2 ? BLUE : '#5f7cc0', -0.27 + i * 0.14, -0.145 + i * 0.14, 0.24);
        }
    },
    'lantern-l': {
        at: translation(-0.42, 0.72, 0.12),
        draw: lantern
    },
    'lantern-r': {
        at: translation(0.42, 0.72, 0.12),
        draw: lantern
    },
    'fish-l': {
        at: translation(-0.42, 0.4, 0.032),
        draw: (b)=>fish(b, 1)
    },
    'fish-r': {
        at: translation(0.42, 0.4, 0.032),
        draw: (b)=>fish(b, 1)
    },
    star: {
        at: translation(0, 0.42, 0),
        draw: (b)=>star(b, 0.18)
    },
    light: {
        at: translation(0, 1.46, 0),
        draw: (b)=>b.with({
                color: PALETTE.red,
                pattern: PATTERN.glow,
                ink: 'light'
            }, ()=>b.lathe([
                    [
                        0,
                        0
                    ],
                    [
                        0.04,
                        0.03
                    ],
                    [
                        0.04,
                        0.06
                    ],
                    [
                        0,
                        0.09
                    ]
                ], {
                    segments: 8
                }))
    },
    cross: {
        at: translation(0, 0.31, 0),
        draw: (b)=>b.with({
                color: GREEN,
                pattern: PATTERN.glow,
                ink: 'cross'
            }, ()=>{
                b.box([
                    -0.045,
                    -0.15,
                    -0.045
                ], [
                    0.045,
                    0.15,
                    0.045
                ]);
                b.box([
                    -0.15,
                    -0.045,
                    -0.045
                ], [
                    0.15,
                    0.045,
                    0.045
                ]);
            })
    },
    vane: {
        at: translation(0, 0.38, 0),
        draw (b) {
            b.with({
                color: ORANGE,
                pattern: PATTERN.none,
                ink: 'fish'
            }, ()=>b.at(compose(translation(0.18, 0, 0), rotationZ(Math.PI / 2)), ()=>b.lathe([
                        [
                            0,
                            0
                        ],
                        [
                            0.07,
                            0.06
                        ],
                        [
                            0.12,
                            0.16
                        ],
                        [
                            0.1,
                            0.26
                        ],
                        [
                            0.03,
                            0.36
                        ],
                        [
                            0.02,
                            0.4
                        ]
                    ], {
                        segments: 10,
                        capTop: true
                    })));
            b.with({
                color: PALETTE.red,
                pattern: PATTERN.none,
                ink: 'tail'
            }, ()=>{
                b.tri([
                    -0.2,
                    0,
                    0.005
                ], [
                    -0.34,
                    -0.1,
                    0.005
                ], [
                    -0.34,
                    0.1,
                    0.005
                ]);
                b.tri([
                    -0.2,
                    0,
                    -0.005
                ], [
                    -0.34,
                    0.1,
                    -0.005
                ], [
                    -0.34,
                    -0.1,
                    -0.005
                ]);
            });
        }
    },
    ...Object.fromEntries([
        0,
        1,
        2,
        3
    ].flatMap((i)=>[
            [
                `minute-${i}`,
                {
                    at: compose(rotationY(i * Math.PI / 2), translation(0, 0.22, 0.178)),
                    draw: (b)=>b.with({
                            color: PALETTE.metal,
                            pattern: PATTERN.none,
                            ink: 'hand'
                        }, ()=>b.box([
                                -0.008,
                                -0.015,
                                0
                            ], [
                                0.008,
                                0.088,
                                0.005
                            ]))
                }
            ],
            [
                `hour-${i}`,
                {
                    at: compose(rotationY(i * Math.PI / 2), translation(0, 0.22, 0.184)),
                    draw: (b)=>b.with({
                            color: PALETTE.redDark,
                            pattern: PATTERN.none,
                            ink: 'hand'
                        }, ()=>b.box([
                                -0.01,
                                -0.012,
                                0
                            ], [
                                0.01,
                                0.058,
                                0.005
                            ]))
                }
            ]
        ])),
    pennant: {
        at: translation(0, 0.58, 0),
        draw: (b)=>b.with({
                color: '#4f7fd6',
                pattern: PATTERN.cloth,
                ink: 'flag'
            }, ()=>{
                b.tri([
                    0,
                    0.12,
                    0.002
                ], [
                    0,
                    0,
                    0.002
                ], [
                    0.24,
                    0.06,
                    0.002
                ]);
                b.tri([
                    0,
                    0.12,
                    -0.002
                ], [
                    0.24,
                    0.06,
                    -0.002
                ], [
                    0,
                    0,
                    -0.002
                ]);
            })
    },
    'dome-flag': {
        at: translation(0, 0.54, 0),
        draw: (b)=>b.with({
                color: PALETTE.redDark,
                pattern: PATTERN.cloth,
                ink: 'flag'
            }, ()=>{
                b.quad([
                    0,
                    0,
                    0.002
                ], [
                    0.24,
                    0,
                    0.002
                ], [
                    0.24,
                    0.14,
                    0.002
                ], [
                    0,
                    0.14,
                    0.002
                ]);
                b.quad([
                    0,
                    0,
                    -0.002
                ], [
                    0,
                    0.14,
                    -0.002
                ], [
                    0.24,
                    0.14,
                    -0.002
                ], [
                    0.24,
                    0,
                    -0.002
                ]);
            })
    },
    ...Object.fromEntries([
        0,
        1,
        2,
        3
    ].map((i)=>[
            `chime-${i}`,
            {
                at: compose(rotationY(i * Math.PI / 2 + Math.PI / 4), translation(0, 0.07, 0.86)),
                draw: (b)=>bell(b, 0.6)
            }
        ])),
    glint: {
        at: translation(0, 1.36, 0),
        draw: (b)=>{
            star(b, 0.3);
            b.at(rotationY(Math.PI / 2), ()=>star(b, 0.3));
        }
    }
};
export const CARRIES = {
    'mw-front/museum': [
        'banner-l',
        'banner-r'
    ],
    'mw-front/bank': [
        'coin'
    ],
    'mw-front/library': [
        'page'
    ],
    'mw-front/cafe': [
        'steam-l',
        'steam-r'
    ],
    'mw-front/cinema': [
        'bulbs-a',
        'bulbs-b',
        'star-sign'
    ],
    'mw-front/fire-station': [
        'bell-front',
        'beacon'
    ],
    'mw-front/factory': [
        'gear',
        'gear-small'
    ],
    'mw-front/tea-house': [
        'noren',
        'lantern-l',
        'lantern-r'
    ],
    'mw-front/aquarium': [
        'fish-l',
        'fish-r'
    ],
    'mw-roof/dome': [
        'dome-flag'
    ],
    'mw-roof/blue-dome': [
        'pennant'
    ],
    'mw-roof/antenna': [
        'light'
    ],
    'mw-roof/clock': [
        0,
        1,
        2,
        3
    ].flatMap((i)=>[
            `minute-${i}`,
            `hour-${i}`
        ]),
    'mw-roof/star': [
        'star'
    ],
    'mw-roof/fish': [
        'vane'
    ],
    'mw-roof/cross': [
        'cross'
    ],
    'mw-tier': [
        0,
        1,
        2,
        3
    ].map((i)=>`chime-${i}`),
    'mw-capstone': [
        'glint'
    ]
};
export const anchorsOf = (feature, variant)=>Object.fromEntries((CARRIES[variant ? `${feature}/${variant}` : feature] ?? []).map((n)=>[
            n,
            MOVERS[n].at
        ]));
export default definePart({
    actor: 'mw-mover',
    build (item, ctx) {
        const b = ctx.mesh();
        MOVERS[String(item.params?.piece ?? '')]?.draw(b);
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
