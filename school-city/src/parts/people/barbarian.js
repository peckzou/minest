import { rand } from '../../core/rand.js';
import { compose, rotationY, scaling, translation } from '../../core/mat4.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { soft } from '../../gen/soft.js';
import { tube } from '../ground/kit.js';
import { drawShield, SHIELD_PAIRS } from '../raid/longship.js';
import { PALETTE } from '../../style/palette.js';
import { DESIGN_HEIGHT } from './person.js';
import { PERSON } from '../../style/people.js';
export const BARBARIANS = [
    'raider-0',
    'raider-1',
    'raider-2',
    'raider-3',
    'raider-4',
    'raider-5',
    'raider-6',
    'raider-7',
    'chief'
];
export function isBarbarian(c) {
    return typeof c === 'string' && (c === 'chief' || /^raider-[0-7]$/.test(c));
}
export function raiderGear(c) {
    if (c === 'chief') return 'standard';
    const v = Number(c.slice(7));
    return v % 3 === 0 ? 'brand' : v % 3 === 1 ? 'axe' : 'club';
}
const FUR = [
    '#8b7a66',
    '#6e5b48',
    '#a39480',
    '#5a4a3c'
];
const TUNIC = [
    '#7a4b2a',
    '#8a3b2e',
    '#5b6b3a',
    '#4a5a7a',
    '#8a6a3a',
    '#6b4a5a'
];
const BREECHES = [
    '#4a3a30',
    '#5a5048',
    '#3f3a44'
];
const BEARD = [
    '#c4612f',
    '#d8a64a',
    '#6b4a34',
    '#3a2e2a',
    '#e0c070',
    '#a8452a'
];
const IRON = '#8d8f99';
const HORN = '#efe3c4';
const pick = (xs, r)=>xs[Math.min(xs.length - 1, Math.floor(r * xs.length))];
const r = (c, k)=>rand(0x7a1d, c, k);
export function barbarianLook(base, c) {
    const chief = c === 'chief';
    return {
        ...base,
        child: false,
        top: chief ? '#6e2a24' : pick(TUNIC, r(c, 'tunic')),
        bottom: pick(BREECHES, r(c, 'breeches')),
        hair: pick(BEARD, r(c, 'beard')),
        hairStyle: r(c, 'hair') < 0.6 ? 'long' : 'short',
        hat: 'none',
        dress: false,
        girth: chief ? 1.16 : 1.02 + r(c, 'girth') * 0.12,
        scale: PERSON.height / DESIGN_HEIGHT * (chief ? 1.05 : 0.95 + r(c, 'size') * 0.1)
    };
}
function helmet(b, rig, c) {
    const rr = rig.head, cy = rig.headY;
    const chief = c === 'chief';
    b.setInk('helmet').setColor(IRON).setPattern(PATTERN.metal);
    b.lathe([
        [
            rr * 1.12,
            cy + rr * 0.12
        ],
        [
            rr * 1.1,
            cy + rr * 0.55
        ],
        [
            rr * 0.8,
            cy + rr * 0.95
        ],
        [
            rr * 0.3,
            cy + rr * 1.12
        ],
        [
            0,
            cy + rr * 1.16
        ]
    ], {
        segments: 12
    });
    b.setInk('helmet-rim').setColor('#6f6f78');
    b.lathe([
        [
            rr * 1.16,
            cy + rr * 0.08
        ],
        [
            rr * 1.17,
            cy + rr * 0.3
        ],
        [
            rr * 1.12,
            cy + rr * 0.32
        ]
    ], {
        segments: 12
    });
    b.box([
        -rr * 0.12,
        cy - rr * 0.35,
        rr * 1.0
    ], [
        rr * 0.12,
        cy + rr * 0.2,
        rr * 1.12
    ]);
    b.setPattern(PATTERN.none);
    const wings = !chief && r(c, 'wings') < 0.25;
    if (wings) {
        b.setInk('wings').setColor(PALETTE.white);
        for (const s of [
            1,
            -1
        ]){
            const x0 = s * rr * 1.05;
            const pts = [
                [
                    x0,
                    cy + rr * 0.35,
                    rr * 0.2
                ],
                [
                    x0 + s * rr * 0.55,
                    cy + rr * 1.5,
                    -rr * 0.5
                ],
                [
                    x0 + s * rr * 0.25,
                    cy + rr * 1.15,
                    -rr * 0.75
                ],
                [
                    x0 + s * rr * 0.4,
                    cy + rr * 0.95,
                    -rr * 0.95
                ],
                [
                    x0,
                    cy + rr * 0.3,
                    -rr * 0.4
                ]
            ];
            b.polygon(pts);
            b.polygon([
                ...pts
            ].reverse());
        }
        return;
    }
    const k = chief ? 1.35 : 1 + r(c, 'horns') * 0.2;
    b.setInk('horns').setColor(HORN);
    for (const s of [
        1,
        -1
    ]){
        tube(b, [
            [
                s * rr * 0.92,
                cy + rr * 0.55,
                0
            ],
            [
                s * rr * (1.45 * k),
                cy + rr * (0.75 * k),
                rr * 0.05
            ],
            [
                s * rr * (1.85 * k),
                cy + rr * (1.25 * k),
                rr * 0.15
            ],
            [
                s * rr * (1.8 * k),
                cy + rr * (1.85 * k),
                rr * 0.2
            ]
        ], [
            rr * 0.32,
            rr * 0.25 * k,
            rr * 0.15 * k,
            rr * 0.02
        ], {
            seg: 6
        });
    }
}
function beard(b, look, rig, c) {
    const rr = rig.head, cy = rig.headY;
    const big = c === 'chief' ? 1.2 : 1;
    soft(b, {
        ink: 'beard'
    }, (s)=>{
        s.b.setColor(look.hair).setPattern(PATTERN.none);
        s.ball(0, cy - rr * 0.45, rr * 0.55, rr * 0.82 * big, rr * 0.62 * big, rr * 0.5);
        s.ball(0, cy - rr * 1.02, rr * 0.62, rr * 0.62 * big, rr * 0.55 * big, rr * 0.36);
    });
    b.setInk('moustache').setColor(look.hair);
    for (const sd of [
        1,
        -1
    ])tube(b, [
        [
            0,
            cy - rr * 0.1,
            rr * 1.02
        ],
        [
            sd * rr * 0.4,
            cy - rr * 0.22,
            rr * 0.98
        ],
        [
            sd * rr * 0.62,
            cy - rr * 0.52,
            rr * 0.82
        ]
    ], [
        rr * 0.13,
        rr * 0.11,
        rr * 0.05
    ], {
        seg: 5
    });
    if (r(c, 'plaits') < 0.4) {
        b.setInk('plaits');
        for (const sd of [
            1,
            -1
        ])tube(b, [
            [
                sd * rr * 0.3,
                cy - rr * 1.2,
                rr * 0.7
            ],
            [
                sd * rr * 0.34,
                cy - rr * 1.7,
                rr * 0.72
            ],
            [
                sd * rr * 0.3,
                cy - rr * 2.0,
                rr * 0.7
            ]
        ], [
            rr * 0.13,
            rr * 0.11,
            rr * 0.07
        ], {
            seg: 5
        });
    }
}
function cape(b, look, rig, c) {
    const g = look.girth;
    const chief = c === 'chief';
    const cloth = chief ? PALETTE.red : pick(FUR, r(c, 'fur'));
    b.setInk('cape').setColor(cloth).setPattern(chief ? PATTERN.cloth : PATTERN.none);
    b.at(scaling(g, 1, 0.86), ()=>{
        b.lathe([
            [
                0.086,
                0.085
            ],
            [
                0.082,
                0.16
            ],
            [
                0.074,
                0.23
            ],
            [
                0.064,
                rig.shoulderY + 0.012
            ],
            [
                0.03,
                rig.shoulderY + 0.035
            ]
        ], {
            segments: 10,
            start: Math.PI * 0.5,
            sweep: Math.PI
        });
        b.lathe([
            [
                0.03,
                rig.shoulderY + 0.035
            ],
            [
                0.062,
                rig.shoulderY + 0.012
            ],
            [
                0.072,
                0.23
            ],
            [
                0.08,
                0.16
            ],
            [
                0.084,
                0.085
            ]
        ], {
            segments: 10,
            start: Math.PI * 0.5,
            sweep: Math.PI
        });
    });
    soft(b, {
        ink: 'ruff'
    }, (s)=>{
        s.b.setColor(chief ? '#f2eee6' : pick(FUR, r(c, 'ruff') * 0.999)).setPattern(PATTERN.none);
        for(let i = 0; i < 7; i++){
            const a = i / 7 * Math.PI * 2;
            s.ball(Math.sin(a) * 0.055 * g, rig.shoulderY + 0.01, Math.cos(a) * 0.045 * g - 0.004, 0.028, 0.022, 0.028, 7, 4);
        }
    });
    b.setInk('belt').setColor('#3d2a1e');
    b.at(scaling(g, 1, 0.8), ()=>b.lathe([
            [
                0.061,
                0.13
            ],
            [
                0.06,
                0.158
            ]
        ], {
            segments: 10
        }));
    b.setInk('buckle').setColor(PALETTE.yellow);
    b.box([
        -0.012,
        0.132,
        0.047 * g
    ], [
        0.012,
        0.156,
        0.054 * g
    ]);
    if (chief) {
        b.setInk('torc').setColor(PALETTE.yellow).setPattern(PATTERN.metal);
        b.at(translation(0, rig.shoulderY + 0.03, 0.02), ()=>b.lathe([
                [
                    0.04,
                    -0.006
                ],
                [
                    0.044,
                    0
                ],
                [
                    0.04,
                    0.006
                ]
            ], {
                segments: 10
            }));
    }
}
export function barbarianMesh(look, rig, c, ink) {
    const b = new MeshBuilder({
        ink: `${ink}:barbarian`
    });
    b.setPattern(PATTERN.none);
    helmet(b, rig, c);
    beard(b, look, rig, c);
    cape(b, look, rig, c);
    const shields = SHIELD_PAIRS;
    const pair = shields[Math.floor(r(c, 'shield') * shields.length) % shields.length];
    b.at(compose(translation(-0.1 * look.girth, 0.19, 0.035), rotationY(-Math.PI / 2 + 0.55)), ()=>drawShield(b, c === 'chief' ? 0.11 : 0.1, pair, 'shield'));
    if (c === 'chief') {
        b.setInk('hip-horn').setColor('#efe3c4');
        tube(b, [
            [
                0.07 * look.girth,
                0.15,
                0.03
            ],
            [
                0.09 * look.girth,
                0.11,
                0.06
            ],
            [
                0.1 * look.girth,
                0.07,
                0.04
            ]
        ], [
            0.008,
            0.014,
            0.022
        ], {
            seg: 6
        });
    }
    return b.build();
}
