import { rotationY } from '../../core/mat4.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { smoothBall, smoothLathe } from '../../gen/soft.js';
import { airborne, MIST } from '../../gen/airborne.js';
import { balloon, dot, stroke } from '../../parts/people/balloon.js';
import { PALETTE } from '../../style/palette.js';
export const SAUCER = {
    r: 1.05,
    under: 0.15,
    over: 0.2,
    dome: 0.34,
    lights: 12,
    beam: '#2fd3cf'
};
let saucer = null;
export function saucerMesh() {
    if (saucer) return saucer;
    const b = new MeshBuilder({
        ink: 'ufo'
    });
    const { r, under, over, dome } = SAUCER;
    const metal = airborne(PATTERN.metal);
    b.setInk('under').setColor('#8b90a3').setPattern(metal);
    smoothLathe(b, [
        [
            r * 0.3,
            0.012
        ],
        [
            r * 0.55,
            under * 0.3
        ],
        [
            r * 0.82,
            under * 0.72
        ],
        [
            r * 0.985,
            under * 0.97
        ]
    ], {
        segments: 16,
        crease: 0.9
    });
    b.setColor('#a8adbe');
    for (const k of [
        0.46,
        0.66
    ])b.lathe([
        [
            r * (k + 0.03),
            under * (k * 1.15 - 0.2) + 0.004
        ],
        [
            r * (k - 0.03),
            under * (k * 1.15 - 0.26) + 0.004
        ]
    ], {
        segments: 16
    });
    b.setInk('rim').setColor('#e2524a').setPattern(airborne(PATTERN.glow));
    b.lathe([
        [
            r * 0.985,
            under * 0.97
        ],
        [
            r * 1.0,
            under + 0.02
        ],
        [
            r * 0.985,
            under + 0.045
        ]
    ], {
        segments: 16
    });
    b.setInk('hull').setColor('#dfe2ea').setPattern(metal);
    smoothLathe(b, [
        [
            r * 0.985,
            under + 0.045
        ],
        [
            r * 0.9,
            under + over * 0.32
        ],
        [
            r * 0.66,
            under + over * 0.75
        ],
        [
            dome * 1.08,
            under + over
        ]
    ], {
        segments: 16,
        crease: 0.9
    });
    b.setInk('seat').setColor('#5d6275').setPattern(metal);
    b.lathe([
        [
            dome * 1.1,
            under + over - 0.004
        ],
        [
            dome * 1.1,
            under + over + 0.022
        ],
        [
            dome * 0.99,
            under + over + 0.026
        ]
    ], {
        segments: 18
    });
    b.setInk('hatch').setColor(SAUCER.beam).setPattern(airborne(PATTERN.glow));
    b.lathe([
        [
            r * 0.3,
            0.012
        ],
        [
            r * 0.22,
            0.008
        ],
        [
            0,
            0.006
        ]
    ], {
        segments: 18
    });
    b.setInk('antenna').setColor('#5d6275').setPattern(metal);
    b.lathe([
        [
            0.012,
            under + over + dome * 0.85
        ],
        [
            0.01,
            under + over + dome + 0.17
        ]
    ], {
        segments: 6
    });
    saucer = b.build();
    return saucer;
}
let domeM = null;
export function domeMesh() {
    if (domeM) return domeM;
    const b = new MeshBuilder({
        ink: 'ufo-dome'
    });
    const { under, over, dome } = SAUCER;
    b.setInk('dome').setColor('#cfefff').setPattern(MIST);
    smoothLathe(b, [
        [
            dome,
            under + over + 0.02
        ],
        [
            dome * 0.93,
            under + over + dome * 0.45
        ],
        [
            dome * 0.62,
            under + over + dome * 0.82
        ],
        [
            0,
            under + over + dome * 0.93
        ]
    ], {
        segments: 16,
        crease: 1.3
    });
    domeM = b.build();
    return domeM;
}
let alienM = null;
export function alienMesh() {
    if (alienM) return alienM;
    const b = new MeshBuilder({
        ink: 'ufo-alien'
    });
    b.setPattern(airborne(PATTERN.none));
    b.setInk('body').setColor('#4fae45');
    smoothBall(b, 0, 0.06, 0, 0.13, 0.09, 0.1, 10, 5);
    b.setInk('head').setColor('#78e05f');
    smoothBall(b, 0, 0.24, 0.01, 0.14, 0.15, 0.13, 10, 6);
    b.setInk('eyes').setColor(PALETTE.ink);
    for (const s of [
        -1,
        1
    ])smoothBall(b, s * 0.06, 0.25, 0.115, 0.04, 0.055, 0.02, 8, 4);
    alienM = b.build();
    return alienM;
}
const lights = [
    null,
    null
];
export function lightsMesh(half) {
    const had = lights[half];
    if (had) return had;
    const b = new MeshBuilder({
        ink: `ufo-lights-${half}`
    });
    const { r, under, over, dome, lights: n } = SAUCER;
    b.setPattern(airborne(PATTERN.glow));
    const colours = [
        '#ffe14d',
        '#ff5f6d',
        '#5fe6ff',
        '#9dff5a'
    ];
    for(let i = half; i < n; i += 2){
        const a = i / n * Math.PI * 2;
        b.setInk(`light${i}`).setColor(colours[i % 4]);
        smoothBall(b, Math.cos(a) * r * 1.005, under + 0.022, Math.sin(a) * r * 1.005, 0.075, 0.055, 0.075, 6, 3);
    }
    if (half === 0) {
        b.setInk('tip').setColor('#ff5f6d');
        smoothBall(b, 0, under + over + dome + 0.19, 0, 0.04, 0.04, 0.04, 6, 3);
    }
    const m = b.build();
    lights[half] = m;
    return m;
}
export const BEAM = {
    r0: SAUCER.r * 0.3,
    r1: SAUCER.r * 0.95
};
let cone = null;
export function coneMesh() {
    if (cone) return cone;
    const b = new MeshBuilder({
        ink: 'ufo-cone'
    });
    b.setPattern(PATTERN.beam).setInk('cone');
    const w0 = BEAM.r0 * 1.16, w1 = BEAM.r1 * 1.16;
    b.quad([
        -w0,
        0,
        0
    ], [
        -w1,
        -1,
        0
    ], [
        w1,
        -1,
        0
    ], [
        w0,
        0,
        0
    ], {
        colors: [
            [
                0,
                0,
                0
            ],
            [
                0,
                255,
                0
            ],
            [
                255,
                255,
                0
            ],
            [
                255,
                0,
                0
            ]
        ]
    });
    cone = b.build();
    return cone;
}
let pool = null;
export function poolMesh() {
    if (pool) return pool;
    const b = new MeshBuilder({
        ink: 'ufo-pool'
    });
    b.setPattern(PATTERN.beam).setInk('pool');
    const sides = 24;
    for(let i = 0; i < sides; i++){
        const a = i / sides * Math.PI * 2, c = (i + 1) / sides * Math.PI * 2;
        b.tri([
            0,
            0,
            0
        ], [
            Math.cos(c) * 1.6,
            0,
            Math.sin(c) * 1.6
        ], [
            Math.cos(a) * 1.6,
            0,
            Math.sin(a) * 1.6
        ], {
            colors: [
                [
                    0,
                    0,
                    0
                ],
                [
                    255,
                    0,
                    0
                ],
                [
                    255,
                    0,
                    0
                ]
            ]
        });
    }
    pool = b.build();
    return pool;
}
let shadow = null;
export function ufoShadowMesh() {
    if (shadow) return shadow;
    const b = new MeshBuilder({
        ink: 'ufo-shadow'
    });
    b.setPattern(airborne(PATTERN.none)).setInk('shadow').setColor('#aaa5b6');
    b.lathe([
        [
            1,
            0
        ],
        [
            1,
            0.004
        ],
        [
            0.62,
            0.004
        ],
        [
            0.62,
            0
        ]
    ], {
        segments: 14
    });
    shadow = b.build();
    return shadow;
}
const GLYPHS = {
    H: [
        [
            [
                0,
                0
            ],
            [
                0,
                1
            ]
        ],
        [
            [
                0.7,
                0
            ],
            [
                0.7,
                1
            ]
        ],
        [
            [
                0,
                0.52
            ],
            [
                0.7,
                0.52
            ]
        ]
    ],
    E: [
        [
            [
                0.7,
                1
            ],
            [
                0,
                1
            ],
            [
                0,
                0
            ],
            [
                0.7,
                0
            ]
        ],
        [
            [
                0,
                0.52
            ],
            [
                0.55,
                0.52
            ]
        ]
    ],
    L: [
        [
            [
                0,
                1
            ],
            [
                0,
                0
            ],
            [
                0.65,
                0
            ]
        ]
    ],
    P: [
        [
            [
                0,
                0
            ],
            [
                0,
                1
            ],
            [
                0.55,
                1
            ],
            [
                0.72,
                0.86
            ],
            [
                0.72,
                0.66
            ],
            [
                0.55,
                0.52
            ],
            [
                0,
                0.52
            ]
        ]
    ],
    '!': [
        [
            [
                0.2,
                1
            ],
            [
                0.2,
                0.32
            ]
        ]
    ]
};
let help = null;
export function helpMesh() {
    if (help) return help;
    const b = new MeshBuilder({
        ink: 'ufo-help'
    });
    const text = 'HELP!';
    const h = 0.085, w = 0.017, step = h * 0.86;
    const rx = text.length * step / 2 + 0.06, ry = 0.1, cy = 0.2, t = 0.01;
    b.setInk('balloon').setColor(PALETTE.white).setPattern(PATTERN.none);
    balloon(b, {
        rx,
        ry,
        cy,
        t,
        segments: 30,
        wobble: 0.08,
        seed: 11,
        tipX: -0.04,
        bow: 0.02
    });
    b.setInk('word').setColor(PALETTE.redDark);
    const x0 = -(text.length * step - h * 0.2) / 2;
    for (const side of [
        0,
        Math.PI
    ]){
        b.at(rotationY(side), ()=>{
            [
                ...text
            ].forEach((ch, i)=>{
                const g = GLYPHS[ch];
                if (!g) return;
                const ox = x0 + i * step;
                for (const line of g)stroke(b, line.map(([x, y])=>[
                        ox + x * h * 0.62,
                        cy - h / 2 + y * h
                    ]), w, t + 0.001);
                if (ch === '!') dot(b, ox + 0.2 * h * 0.62, cy - h / 2 + 0.08 * h, w * 0.75, t + 0.001, 8);
            });
        });
    }
    help = b.build();
    return help;
}
