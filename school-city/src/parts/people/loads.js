import { compose, multiply, rotationX, translation } from '../../core/mat4.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { smoothBall, smoothLathe, soft } from '../../gen/soft.js';
import { tube } from '../ground/kit.js';
import { PALETTE } from '../../style/palette.js';
import { drawLanternPole, drawTrestle } from './supper.js';
import { drawRolledBlanket } from './picnic.js';
import { drawCone, drawIceCart } from './beach.js';
import { drawCarriedBall, drawCarriedHamper, drawCarriedPail, drawFoldedChair, drawFurledParasol, drawOpenParasolHeld } from './beach.js';
import { drawLoot } from './loot.js';
export const BEACH_LOADS = [
    ...[
        0,
        1,
        2,
        3,
        4,
        5
    ].flatMap((i)=>[
            `parasol-${i}`,
            `parasol-open-${i}`,
            `deckchair-${i}`
        ]),
    'hamper',
    ...[
        0,
        1,
        2,
        3
    ].map((i)=>`pail-${i}`),
    'beachball'
];
const colourOf = (kind)=>Number(kind.slice(kind.lastIndexOf('-') + 1)) || 0;
function ball(b, rx, ry, segments = 7) {
    smoothBall(b, 0, 0, 0, rx, ry, rx, segments, 5);
}
function basket(b, r, h, colour = '#b07a3e') {
    b.setInk('basket').setColor(colour).setPattern(PATTERN.thatch);
    b.lathe([
        [
            0,
            0
        ],
        [
            r * 0.8,
            0
        ],
        [
            r,
            h
        ],
        [
            r * 0.88,
            h
        ]
    ], {
        segments: 9
    });
}
const BIG = 1.65;
const BIG_REST = 1.45;
function drawLoad(b, kind, big = BIG) {
    b.at([
        big,
        0,
        0,
        0,
        0,
        big,
        0,
        0,
        0,
        0,
        big,
        0,
        0,
        0,
        0,
        1
    ], ()=>drawLoadAt(b, kind));
}
function drawLoadAt(b, kind) {
    b.setPattern(PATTERN.none);
    if (drawBeachLoad(b, kind)) return;
    if (drawLoot(b, kind)) return;
    switch(kind){
        case 'sack':
            b.setInk('sack').setColor('#e3b866').setPattern(PATTERN.cloth);
            smoothLathe(b, [
                [
                    0,
                    0
                ],
                [
                    0.06,
                    0.006
                ],
                [
                    0.068,
                    0.06
                ],
                [
                    0.055,
                    0.12
                ],
                [
                    0.022,
                    0.15
                ],
                [
                    0.03,
                    0.17
                ],
                [
                    0,
                    0.17
                ]
            ], {
                segments: 8,
                crease: 1.1
            });
            b.setInk('band').setColor('#2f5fc0').setPattern(PATTERN.none);
            b.lathe([
                [
                    0.069,
                    0.065
                ],
                [
                    0.066,
                    0.095
                ]
            ], {
                segments: 8
            });
            break;
        case 'tray':
            b.setInk('tray').setColor(PALETTE.wood).setPattern(PATTERN.planks);
            b.box([
                -0.11,
                0,
                -0.06
            ], [
                0.11,
                0.012,
                0.06
            ]);
            b.setInk('loaves').setColor('#e8892a').setPattern(PATTERN.none);
            for (const [x, z] of [
                [
                    -0.06,
                    -0.025
                ],
                [
                    0.0,
                    -0.025
                ],
                [
                    0.06,
                    -0.025
                ],
                [
                    -0.03,
                    0.028
                ],
                [
                    0.03,
                    0.028
                ]
            ])b.at(translation(x, 0.012, z), ()=>ball(b, 0.03, 0.026));
            break;
        case 'loaf':
            soft(b, {
                ink: 'loaf'
            }, (s)=>{
                s.b.setColor('#e8892a');
                s.hold(0, 0.03, 0, 0.12, 0.03, 0.03);
                s.at(translation(0, 0.03, 0), ()=>{
                    tube(s.b, [
                        [
                            -0.09,
                            0,
                            0
                        ],
                        [
                            0.09,
                            0,
                            0
                        ]
                    ], 0.03, {
                        seg: 6
                    });
                    smoothBall(s.b, -0.09, 0, 0, 0.03, 0.03, 0.03, 6, 4);
                    smoothBall(s.b, 0.09, 0, 0, 0.03, 0.03, 0.03, 6, 4);
                });
            });
            b.setInk('score').setColor('#f0c27a');
            for (const x of [
                -0.04,
                0.0,
                0.04
            ])b.box([
                x - 0.006,
                0.055,
                -0.012
            ], [
                x + 0.006,
                0.062,
                0.012
            ]);
            break;
        case 'bucket':
            b.setInk('bucket').setColor('#6f8fb0').setPattern(PATTERN.metal);
            b.lathe([
                [
                    0,
                    0
                ],
                [
                    0.038,
                    0
                ],
                [
                    0.048,
                    0.075
                ],
                [
                    0.044,
                    0.075
                ]
            ], {
                segments: 9
            });
            b.setInk('water').setColor('#3fa0ea').setPattern(PATTERN.none);
            b.lathe([
                [
                    0,
                    0.068
                ],
                [
                    0.044,
                    0.068
                ]
            ], {
                segments: 9
            });
            b.setInk('handle').setColor(PALETTE.metal);
            tube(b, [
                [
                    -0.046,
                    0.075,
                    0
                ],
                [
                    -0.03,
                    0.12,
                    0
                ],
                [
                    0.03,
                    0.12,
                    0
                ],
                [
                    0.046,
                    0.075,
                    0
                ]
            ], 0.004, {
                seg: 3
            });
            break;
        case 'fish':
            basket(b, 0.075, 0.07);
            b.setInk('catch').setColor('#bfe0f5');
            for (const [x, z, yaw] of [
                [
                    -0.03,
                    0,
                    0.3
                ],
                [
                    0.02,
                    0.02,
                    -0.5
                ],
                [
                    0.0,
                    -0.025,
                    1.2
                ]
            ])b.at(translation(x, 0.07, z), ()=>b.at([
                    Math.cos(yaw),
                    0,
                    -Math.sin(yaw),
                    0,
                    0,
                    1,
                    0,
                    0,
                    Math.sin(yaw),
                    0,
                    Math.cos(yaw),
                    0,
                    0,
                    0,
                    0,
                    1
                ], ()=>ball(b, 0.018, 0.016)));
            b.setInk('tails').setColor('#7fa3bd');
            b.box([
                0.035,
                0.07,
                -0.01
            ], [
                0.06,
                0.09,
                0.01
            ]);
            break;
        case 'fishes':
            b.setInk('fish').setColor('#bfe0f5');
            b.at(translation(0, 0.05, 0), ()=>ball(b, 0.018, 0.05));
            b.setInk('tail').setColor('#7fa3bd');
            b.box([
                -0.022,
                0.0,
                -0.004
            ], [
                0.022,
                0.012,
                0.004
            ]);
            b.setInk('string').setColor(PALETTE.ink);
            b.box([
                -0.002,
                0.1,
                -0.002
            ], [
                0.002,
                0.13,
                0.002
            ]);
            break;
        case 'ladder':
            b.setInk('ladder').setColor('#d1a466').setPattern(PATTERN.planks);
            b.box([
                -0.045,
                0,
                -0.3
            ], [
                -0.03,
                0.016,
                0.3
            ]);
            b.box([
                0.03,
                0,
                -0.3
            ], [
                0.045,
                0.016,
                0.3
            ]);
            for(let i = 0; i < 6; i++){
                const z = -0.25 + i * 0.1;
                b.box([
                    -0.03,
                    0.004,
                    z - 0.006
                ], [
                    0.03,
                    0.012,
                    z + 0.006
                ]);
            }
            break;
        case 'plank':
            b.setInk('plank').setColor('#d9ad78').setPattern(PATTERN.planks);
            b.box([
                -0.032,
                0,
                -0.34
            ], [
                0.032,
                0.014,
                0.34
            ]);
            break;
        case 'beam':
            b.setInk('beam').setColor('#b98656').setPattern(PATTERN.planks);
            b.box([
                -0.03,
                0,
                -0.12
            ], [
                0.03,
                0.055,
                0.12
            ]);
            break;
        case 'hod':
            b.setInk('hod').setColor(PALETTE.wood).setPattern(PATTERN.planks);
            b.box([
                -0.04,
                0,
                -0.07
            ], [
                0.04,
                0.012,
                0.07
            ]);
            b.box([
                -0.04,
                0,
                -0.07
            ], [
                -0.03,
                0.05,
                0.07
            ]);
            b.box([
                0.03,
                0,
                -0.07
            ], [
                0.04,
                0.05,
                0.07
            ]);
            b.setInk('bricks').setColor('#c4583f').setPattern(PATTERN.brick);
            b.box([
                -0.03,
                0.012,
                -0.06
            ], [
                0.03,
                0.05,
                0.06
            ]);
            break;
        case 'crate':
            b.setInk('crate').setColor('#cf8a43').setPattern(PATTERN.planks);
            b.box([
                -0.06,
                0,
                -0.05
            ], [
                0.06,
                0.09,
                0.05
            ]);
            b.setInk('slats').setColor('#8c5f31').setPattern(PATTERN.none);
            b.box([
                -0.062,
                0.035,
                -0.052
            ], [
                0.062,
                0.05,
                0.052
            ]);
            break;
        case 'lantern':
            b.setInk('frame').setColor(PALETTE.metal);
            b.box([
                -0.04,
                0,
                -0.04
            ], [
                0.04,
                0.012,
                0.04
            ]);
            b.lathe([
                [
                    0.034,
                    0.1
                ],
                [
                    0.012,
                    0.125
                ],
                [
                    0,
                    0.13
                ]
            ], {
                segments: 6
            });
            b.setInk('light').setColor(PALETTE.yellow).setPattern(PATTERN.glow);
            b.box([
                -0.032,
                0.012,
                -0.032
            ], [
                0.032,
                0.1,
                0.032
            ]);
            break;
        case 'basket':
            basket(b, 0.07, 0.065);
            soft(b, {
                ink: 'veg'
            }, (s)=>{
                s.b.setColor('#e07b2c');
                s.ball(-0.025, 0.065, 0, 0.025, 0.02, 0.025, 7, 5);
                s.b.setColor('#6aa84f');
                s.ball(0.025, 0.065, 0.01, 0.028, 0.024, 0.028, 7, 5);
                s.b.setColor('#b33d5a');
                s.ball(0, 0.07, -0.025, 0.02, 0.018, 0.02, 7, 5);
            });
            break;
        case 'washing':
            basket(b, 0.08, 0.06, '#c9a46c');
            soft(b, {
                ink: 'cloth'
            }, (s)=>{
                s.b.setColor(PALETTE.white).setPattern(PATTERN.cloth);
                s.ball(-0.02, 0.06, 0, 0.045, 0.025, 0.045, 7, 5);
                s.b.setColor('#8fb6e0');
                s.ball(0.03, 0.062, 0.01, 0.035, 0.022, 0.035, 7, 5);
            });
            break;
        case 'sheaf':
            b.setInk('sheaf').setColor('#d69a32').setPattern(PATTERN.thatch);
            b.lathe([
                [
                    0,
                    0
                ],
                [
                    0.035,
                    0
                ],
                [
                    0.022,
                    0.07
                ],
                [
                    0.045,
                    0.16
                ],
                [
                    0,
                    0.17
                ]
            ], {
                segments: 7
            });
            b.setInk('tie').setColor('#9b6a2f').setPattern(PATTERN.none);
            b.lathe([
                [
                    0.026,
                    0.06
                ],
                [
                    0.025,
                    0.075
                ]
            ], {
                segments: 7
            });
            break;
        case 'petals':
            basket(b, 0.05, 0.045, '#d8b07a');
            b.setInk('petals').setColor('#f4a6c1');
            b.at(translation(0, 0.045, 0), ()=>ball(b, 0.042, 0.018));
            break;
        case 'barrel':
            b.setInk('barrel').setColor('#a8672f').setPattern(PATTERN.planks);
            smoothLathe(b, [
                [
                    0,
                    0
                ],
                [
                    0.045,
                    0
                ],
                [
                    0.056,
                    0.05
                ],
                [
                    0.045,
                    0.1
                ],
                [
                    0,
                    0.1
                ]
            ], {
                segments: 10,
                crease: 0.7
            });
            b.setInk('hoops').setColor(PALETTE.metal).setPattern(PATTERN.none);
            for (const y of [
                0.022,
                0.078
            ])b.lathe([
                [
                    0.051,
                    y - 0.005
                ],
                [
                    0.053,
                    y + 0.005
                ]
            ], {
                segments: 10
            });
            break;
        case 'cart':
        case 'cart-1':
        case 'cart-2':
        case 'cart-3':
            {
                b.setInk('cart').setColor('#9a6a3a').setPattern(PATTERN.planks);
                b.box([
                    -0.11,
                    0.08,
                    -0.12
                ], [
                    0.11,
                    0.1,
                    0.14
                ]);
                b.box([
                    -0.11,
                    0.1,
                    -0.12
                ], [
                    -0.1,
                    0.14,
                    0.14
                ]);
                b.box([
                    0.1,
                    0.1,
                    -0.12
                ], [
                    0.11,
                    0.14,
                    0.14
                ]);
                b.box([
                    -0.11,
                    0.1,
                    0.13
                ], [
                    0.11,
                    0.14,
                    0.14
                ]);
                b.setInk('handles').setColor(PALETTE.trunk).setPattern(PATTERN.none);
                for (const x of [
                    -0.09,
                    0.09
                ])tube(b, [
                    [
                        x,
                        0.1,
                        -0.12
                    ],
                    [
                        x,
                        0.16,
                        -0.24
                    ]
                ], 0.007, {
                    seg: 4
                });
                b.setInk('wheels').setColor('#5a3b22');
                for (const x of [
                    -0.13,
                    0.13
                ])b.at(translation(x, 0.065, 0.02), ()=>b.at([
                        0,
                        1,
                        0,
                        0,
                        -1,
                        0,
                        0,
                        0,
                        0,
                        0,
                        1,
                        0,
                        0,
                        0,
                        0,
                        1
                    ], ()=>b.lathe([
                            [
                                0,
                                -0.012
                            ],
                            [
                                0.065,
                                -0.012
                            ],
                            [
                                0.065,
                                0.012
                            ],
                            [
                                0,
                                0.012
                            ]
                        ], {
                            segments: 10
                        })));
                const n = kind === 'cart' ? 0 : Number(kind.slice(5));
                const goods = [
                    'crate',
                    'barrel',
                    'sack'
                ];
                for(let i = 0; i < n; i++)b.at(translation((i - 1) * 0.07, 0.1, 0.02 + i % 2 * 0.03), ()=>b.at([
                        0.75,
                        0,
                        0,
                        0,
                        0,
                        0.75,
                        0,
                        0,
                        0,
                        0,
                        0.75,
                        0,
                        0,
                        0,
                        0,
                        1
                    ], ()=>drawLoadAt(b, goods[i % 3])));
                break;
            }
        case 'scythe':
            b.setInk('snath').setColor(PALETTE.trunk);
            tube(b, [
                [
                    0,
                    0,
                    0
                ],
                [
                    0,
                    0.32,
                    0.02
                ]
            ], 0.006, {
                seg: 4
            });
            b.setInk('blade').setColor('#c9ccd6').setPattern(PATTERN.metal);
            b.polygon([
                [
                    0,
                    0.3,
                    0.02
                ],
                [
                    0.02,
                    0.32,
                    0.02
                ],
                [
                    0.16,
                    0.24,
                    0.02
                ],
                [
                    0.12,
                    0.23,
                    0.02
                ]
            ]);
            b.polygon([
                [
                    0.12,
                    0.23,
                    0.02
                ],
                [
                    0.16,
                    0.24,
                    0.02
                ],
                [
                    0.02,
                    0.32,
                    0.02
                ],
                [
                    0,
                    0.3,
                    0.02
                ]
            ]);
            break;
        case 'apples':
            basket(b, 0.075, 0.065);
            soft(b, {
                ink: 'apples'
            }, (s)=>{
                s.b.setColor(APPLE_RED);
                for (const [x, y, z] of [
                    [
                        -0.035,
                        0.07,
                        -0.02
                    ],
                    [
                        0.03,
                        0.07,
                        -0.025
                    ],
                    [
                        0.0,
                        0.07,
                        0.03
                    ],
                    [
                        -0.03,
                        0.075,
                        0.03
                    ],
                    [
                        0.035,
                        0.072,
                        0.025
                    ],
                    [
                        0.0,
                        0.1,
                        0.0
                    ]
                ])s.ball(x, y, z, 0.026, 0.024, 0.026, 7, 5);
            });
            break;
        case 'apple':
            appleAt(b, 0, 0.032, 0, 0.034);
            break;
        case 'jug':
            b.setInk('jug').setColor('#c9744a');
            smoothLathe(b, [
                [
                    0,
                    0
                ],
                [
                    0.032,
                    0
                ],
                [
                    0.042,
                    0.035
                ],
                [
                    0.03,
                    0.075
                ],
                [
                    0.022,
                    0.085
                ],
                [
                    0.026,
                    0.095
                ],
                [
                    0,
                    0.095
                ]
            ], {
                segments: 10,
                crease: 0.9
            });
            b.setInk('handle').setColor('#a95a36');
            tube(b, [
                [
                    0.03,
                    0.075,
                    0
                ],
                [
                    0.058,
                    0.07,
                    0
                ],
                [
                    0.058,
                    0.035,
                    0
                ],
                [
                    0.04,
                    0.025,
                    0
                ]
            ], 0.006, {
                seg: 4
            });
            break;
        case 'bouquet':
            b.setInk('stems').setColor('#5d8f3a');
            b.lathe([
                [
                    0,
                    0
                ],
                [
                    0.012,
                    0
                ],
                [
                    0.025,
                    0.06
                ],
                [
                    0,
                    0.06
                ]
            ], {
                segments: 6
            });
            soft(b, {
                ink: 'flowers'
            }, (s)=>{
                s.b.setColor(PALETTE.white);
                s.ball(0, 0.065, 0, 0.038, 0.026, 0.038, 8, 5);
                s.b.setColor('#f4a6c1');
                s.ball(0.02, 0.08, 0.01, 0.016, 0.014, 0.016, 6, 4);
            });
            break;
    }
}
const APPLE_RED = '#e0453a';
function appleAt(b, x, y, z, r) {
    b.setInk('apple').setColor(APPLE_RED);
    smoothBall(b, x, y, z, r, r * 0.92, r, 8, 5);
    b.setInk('stalk').setColor(PALETTE.trunk);
    b.box([
        x - 0.004,
        y + r * 0.8,
        z - 0.004
    ], [
        x + 0.004,
        y + r * 1.3,
        z + 0.004
    ]);
    b.setInk('leaf').setColor(PALETTE.leafDark);
    b.box([
        x + 0.004,
        y + r * 1.05,
        z - 0.003
    ], [
        x + r * 0.75,
        y + r * 1.25,
        z + 0.003
    ]);
}
function drawBeachLoad(b, kind) {
    if (kind.startsWith('parasol-open-')) drawOpenParasolHeld(b, colourOf(kind));
    else if (kind.startsWith('parasol-')) drawFurledParasol(b, colourOf(kind));
    else if (kind.startsWith('deckchair-')) drawFoldedChair(b, colourOf(kind));
    else if (kind.startsWith('pail-')) drawCarriedPail(b, colourOf(kind));
    else if (kind === 'hamper') drawCarriedHamper(b);
    else if (kind === 'beachball') drawCarriedBall(b);
    else if (kind === 'trestle') drawTrestle(b);
    else if (kind === 'lantern-pole') drawLanternPole(b);
    else if (kind === 'icecart') drawIceCart(b);
    else if (kind === 'cone') drawCone(b);
    else if (kind.startsWith('blanket-')) drawRolledBlanket(b, colourOf(kind));
    else return false;
    return true;
}
const isBeach = (kind)=>BEACH_LOADS.includes(kind) || kind === 'trestle' || kind === 'lantern-pole' || kind === 'icecart' || kind === 'cone' || kind.startsWith('blanket-');
const BEACH_HOLD = (kind)=>kind.startsWith('parasol-open-') ? 'high' : kind.startsWith('parasol-') ? 'shoulder' : kind.startsWith('deckchair-') ? 'shoulderL' : kind === 'beachball' ? 'chest' : 'side';
export const HOLD_OF = {
    ...Object.fromEntries(BEACH_LOADS.map((k)=>[
            k,
            BEACH_HOLD(k)
        ])),
    sack: 'shoulder',
    crate: 'shoulder',
    sheaf: 'shoulder',
    ladder: 'shoulder',
    plank: 'shoulder',
    beam: 'shoulder',
    hod: 'shoulderL',
    fish: 'head',
    basket: 'head',
    washing: 'head',
    petals: 'head',
    tray: 'high',
    bucket: 'yoke',
    fishes: 'side',
    loaf: 'chest',
    bouquet: 'chest',
    lantern: 'pole',
    barrel: 'shoulder',
    cart: 'push',
    'cart-1': 'push',
    'cart-2': 'push',
    'cart-3': 'push',
    scythe: 'shoulder',
    trestle: 'shoulder',
    'lantern-pole': 'pole',
    icecart: 'push',
    cone: 'high',
    'blanket-0': 'shoulder',
    'blanket-1': 'shoulder',
    'blanket-2': 'shoulder',
    'blanket-3': 'shoulder',
    chest: 'shoulder',
    ham: 'shoulder',
    cloth: 'shoulder',
    pig: 'chest',
    cheese: 'chest',
    hen: 'high',
    candlestick: 'high',
    apples: 'head',
    apple: 'chest',
    jug: 'chest'
};
export const NOT_GROWN = new Set([
    'beam',
    'icecart',
    'cart',
    'cart-1',
    'cart-2',
    'cart-3',
    ...BEACH_LOADS.filter((k)=>k.startsWith('parasol-open-'))
]);
export const HEAVY = new Set([
    'trestle',
    'sack',
    'crate',
    'sheaf',
    'hod',
    'fish',
    'bucket',
    'washing',
    'ladder',
    'barrel',
    'cart-2',
    'cart-3',
    'chest',
    'plank',
    'beam'
]);
const rotX = (a)=>rotationX(a);
const rotZ = (a)=>[
        Math.cos(a),
        Math.sin(a),
        0,
        0,
        -Math.sin(a),
        Math.cos(a),
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1
    ];
const BEACH_AT = (kind)=>kind.startsWith('parasol-open-') ? translation(0.088, 0.325, 0.055) : kind.startsWith('parasol-') ? compose(translation(0.078, 0.305, 0), rotationX(-0.38), translation(0, 0, -0.24)) : kind.startsWith('deckchair-') ? compose(translation(-0.085, 0.31, -0.02), rotationX(-0.12)) : kind === 'beachball' ? translation(0, 0.2, 0.085) : kind === 'hamper' ? translation(0.115, 0.04, 0.03) : translation(0.115, 0.055, 0.03);
const HOLD = {
    ...Object.fromEntries(BEACH_LOADS.map((k)=>[
            k,
            BEACH_AT(k)
        ])),
    sack: multiply(translation(0.075, 0.3, -0.14), rotX(Math.PI / 2)),
    crate: translation(0.07, 0.26, 0),
    sheaf: multiply(translation(0.07, 0.27, -0.12), rotX(Math.PI / 2 - 0.4)),
    ladder: translation(0.1, 0.3, 0.02),
    plank: translation(0.1, 0.3, 0.02),
    beam: translation(0.1, 0.3, 0),
    hod: translation(-0.085, 0.28, -0.01),
    fish: translation(0, 0.41, 0),
    basket: translation(0, 0.41, 0),
    washing: translation(0, 0.41, 0),
    petals: translation(0, 0.41, 0),
    tray: translation(0.085, 0.335, 0.05),
    bucket: translation(0, 0, 0),
    fishes: translation(0.115, -0.03, 0.03),
    loaf: multiply(translation(0.0, 0.2, 0.08), rotZ(0.9)),
    bouquet: translation(0, 0.19, 0.08),
    lantern: translation(0.09, 0.36, 0.06),
    barrel: multiply(translation(0.075, 0.27, -0.1), rotX(Math.PI / 2)),
    cart: translation(0, 0, 0.33),
    'cart-1': translation(0, 0, 0.33),
    'cart-2': translation(0, 0, 0.33),
    'cart-3': translation(0, 0, 0.33),
    scythe: multiply(translation(0.08, 0.2, -0.04), rotX(-0.5)),
    trestle: translation(0.1, 0.3, 0.02),
    'lantern-pole': translation(0.09, 0.36, 0.06),
    icecart: translation(0, 0, 0),
    cone: translation(0.085, 0.33, 0.06),
    'blanket-0': translation(0.085, 0.3, -0.02),
    'blanket-1': translation(0.085, 0.3, -0.02),
    'blanket-2': translation(0.085, 0.3, -0.02),
    'blanket-3': translation(0.085, 0.3, -0.02),
    chest: translation(0.07, 0.26, -0.02),
    ham: multiply(translation(0.075, 0.3, -0.04), rotX(Math.PI / 2 - 0.3)),
    cloth: translation(0.075, 0.3, -0.03),
    pig: translation(0, 0.18, 0.09),
    cheese: translation(0, 0.18, 0.09),
    hen: translation(0.085, 0.335, 0.05),
    candlestick: translation(0.085, 0.335, 0.05),
    apples: translation(0, 0.41, 0),
    apple: translation(0, 0.19, 0.09),
    jug: translation(0, 0.17, 0.09)
};
const cache = new Map();
export function holdAnchor(kind) {
    if (kind === 'bucket') return [
        0,
        0.26,
        0
    ];
    const m = HOLD[kind];
    return [
        m[12],
        m[13],
        m[14]
    ];
}
export function carriedMesh(kind) {
    const k = `carried:${kind}`;
    let m = cache.get(k);
    if (!m) {
        const b = new MeshBuilder({
            ink: `load-${kind}`
        });
        const [ax, ay, az] = holdAnchor(kind);
        b.at(multiply(translation(-ax, -ay, -az), HOLD[kind]), ()=>{
            if (kind === 'bucket') {
                b.setInk('yoke').setColor(PALETTE.wood).setPattern(PATTERN.planks);
                b.box([
                    -0.2,
                    0.255,
                    -0.015
                ], [
                    0.2,
                    0.275,
                    0.015
                ]);
                b.setInk('ropes').setColor(PALETTE.ink).setPattern(PATTERN.none);
                for (const x of [
                    -0.19,
                    0.19
                ])b.box([
                    x - 0.003,
                    0.11,
                    -0.003
                ], [
                    x + 0.003,
                    0.26,
                    0.003
                ]);
                for (const x of [
                    -0.19,
                    0.19
                ])b.at(translation(x, 0.02, 0), ()=>drawLoad(b, kind, 1.3));
            } else if (isBeach(kind)) drawLoadAt(b, kind);
            else if (kind === 'ladder') drawLoad(b, kind, 1.25);
            else if (HOLD_OF[kind] === 'push') drawLoad(b, kind, 1.15);
            else if (kind === 'lantern') {
                b.setInk('pole').setColor(PALETTE.trunk);
                tube(b, [
                    [
                        0,
                        -0.19,
                        0
                    ],
                    [
                        0,
                        0.02,
                        0
                    ]
                ], 0.005, {
                    seg: 4
                });
                b.at(translation(0, 0.02, 0), ()=>drawLoad(b, kind));
            } else drawLoad(b, kind);
        });
        cache.set(k, m = b.build());
    }
    return m;
}
export function restingMesh(kind) {
    const k = `rest:${kind}`;
    let m = cache.get(k);
    if (!m) {
        const b = new MeshBuilder({
            ink: `rest-${kind}`
        });
        b.at([
            1.1,
            0,
            0,
            0,
            0,
            1.1,
            0,
            0,
            0,
            0,
            1.1,
            0,
            0,
            0,
            0,
            1
        ], ()=>{
            if (kind === 'ladder') {
                const a = 1.2, h = 0.3 * 1.25;
                b.at(multiply(translation(0, h * Math.sin(a), h * Math.cos(a)), rotationX(-a)), ()=>drawLoad(b, kind, 1.25));
            } else if (kind === 'sheaf') {
                b.at(rotZ(0.3), ()=>drawLoad(b, kind, 1.7));
            } else if (kind === 'apple') {
                const k = BIG_REST;
                for (const [x, y, z] of [
                    [
                        -0.03,
                        0,
                        -0.012
                    ],
                    [
                        0.03,
                        0,
                        -0.012
                    ],
                    [
                        0,
                        0,
                        0.028
                    ],
                    [
                        0,
                        0.045,
                        0.002
                    ]
                ])appleAt(b, x * k, (y + 0.03) * k, z * k, 0.03 * k);
            } else if (kind === 'sack') {
                b.at(multiply(translation(0, 0.068 * BIG_REST, -0.085 * BIG_REST), rotationX(Math.PI / 2)), ()=>drawLoad(b, kind, BIG_REST));
            } else drawLoad(b, kind, BIG_REST);
        });
        cache.set(k, m = b.build());
    }
    return m;
}
