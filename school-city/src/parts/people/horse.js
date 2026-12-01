import { rotationX, rotationY, translation } from '../../core/mat4.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { tube } from '../ground/kit.js';
import { PALETTE } from '../../style/palette.js';
export const HORSE_PIECES = [
    'body',
    'legFL',
    'legFR',
    'legBL',
    'legBR',
    'tail'
];
const COATS = [
    [
        '#8e5c3d',
        '#3d2a22'
    ],
    [
        '#ad6a40',
        '#6b3a22'
    ],
    [
        '#cfc8bc',
        '#8a847c'
    ],
    [
        '#4f4038',
        '#2c231f'
    ]
];
const HIP = {
    x: 0.04,
    y: 0.22,
    front: 0.11,
    back: -0.13
};
const TAIL = [
    0,
    0.31,
    -0.185
];
const LEG = 0.205;
export const SADDLE = {
    y: 0.345,
    z: -0.02
};
export function buildHorse(look, cloth) {
    const [coat, mane] = COATS[(look % COATS.length + COATS.length) % COATS.length];
    const piece = (draw)=>{
        const b = new MeshBuilder({
            ink: `horse${look}`
        });
        draw(b);
        return b.build();
    };
    const leg = (b)=>{
        b.setInk('horse').setPattern(PATTERN.none).setColor(coat);
        tube(b, [
            [
                0,
                0.02,
                0
            ],
            [
                0,
                -LEG * 0.55,
                0.004
            ],
            [
                0,
                -LEG + 0.022,
                0
            ]
        ], [
            0.019,
            0.014,
            0.012
        ], {
            seg: 5
        });
        b.setColor(PALETTE.ink);
        b.box([
            -0.014,
            -LEG,
            -0.012
        ], [
            0.014,
            -LEG + 0.024,
            0.016
        ]);
    };
    return {
        body: piece((b)=>{
            b.setInk('horse').setPattern(PATTERN.none).setColor(coat);
            b.at(translation(0, 0.27, -0.015), ()=>b.at(rotationX(Math.PI / 2), ()=>b.lathe([
                        [
                            0,
                            -0.19
                        ],
                        [
                            0.05,
                            -0.18
                        ],
                        [
                            0.075,
                            -0.1
                        ],
                        [
                            0.078,
                            0.02
                        ],
                        [
                            0.07,
                            0.13
                        ],
                        [
                            0.045,
                            0.17
                        ],
                        [
                            0,
                            0.18
                        ]
                    ], {
                        segments: 9
                    })));
            tube(b, [
                [
                    0,
                    0.28,
                    0.12
                ],
                [
                    0,
                    0.37,
                    0.19
                ],
                [
                    0,
                    0.44,
                    0.23
                ]
            ], [
                0.055,
                0.042,
                0.032
            ], {
                seg: 7
            });
            tube(b, [
                [
                    0,
                    0.455,
                    0.225
                ],
                [
                    0,
                    0.42,
                    0.29
                ],
                [
                    0,
                    0.375,
                    0.33
                ]
            ], [
                0.033,
                0.03,
                0.022
            ], {
                seg: 6,
                capEnd: true
            });
            for (const x of [
                -0.015,
                0.015
            ])b.quad([
                x - 0.008,
                0.46,
                0.215
            ], [
                x + 0.008,
                0.46,
                0.215
            ], [
                x + 0.002,
                0.495,
                0.205
            ], [
                x - 0.002,
                0.495,
                0.205
            ]);
            b.setInk('saddle').setColor(cloth).setPattern(PATTERN.cloth);
            b.box([
                -0.083,
                0.215,
                SADDLE.z - 0.075
            ], [
                0.083,
                0.336,
                SADDLE.z + 0.065
            ], {
                skip: [
                    'bottom'
                ]
            });
            b.setColor(PALETTE.trunk).setPattern(PATTERN.none);
            b.box([
                -0.045,
                0.33,
                SADDLE.z - 0.055
            ], [
                0.045,
                SADDLE.y,
                SADDLE.z + 0.05
            ]);
            b.setInk('mane').setColor(mane);
            tube(b, [
                [
                    0,
                    0.33,
                    0.13
                ],
                [
                    0,
                    0.415,
                    0.18
                ],
                [
                    0,
                    0.48,
                    0.215
                ]
            ], [
                0.012,
                0.014,
                0.01
            ], {
                seg: 4
            });
        }),
        legFL: piece(leg),
        legFR: piece(leg),
        legBL: piece(leg),
        legBR: piece(leg),
        tail: piece((b)=>{
            b.setInk('mane').setPattern(PATTERN.none).setColor(mane);
            tube(b, [
                [
                    0,
                    0,
                    0
                ],
                [
                    0,
                    -0.05,
                    -0.045
                ],
                [
                    0,
                    -0.17,
                    -0.06
                ]
            ], [
                0.016,
                0.022,
                0.012
            ], {
                seg: 5,
                capEnd: true
            });
        })
    };
}
const DRAWINGS = 4;
export function horsePose(gait, phase, seed = 0) {
    const p = {
        legs: [
            0,
            0,
            0,
            0
        ],
        tail: 0,
        tailLift: 0,
        lift: 0
    };
    if (gait === 'stand') {
        const k = Math.floor(phase * 3 + seed * 11) % 17;
        if (k === 5) p.tail = 0.45;
        if (k === 6) p.tail = -0.35;
        if (k === 12) p.legs[3] = 0.12;
        return p;
    }
    const q = Math.floor((phase % 1 + 1) % 1 * DRAWINGS + 0.5) / DRAWINGS;
    const wave = (off, amp)=>Math.sin((q - off) * Math.PI * 2) * amp;
    if (gait === 'walk') {
        p.legs = [
            wave(0.25, 0.32),
            wave(0.75, 0.32),
            wave(0, 0.3),
            wave(0.5, 0.3)
        ];
        p.tail = wave(0.1, 0.12);
    } else {
        p.legs = [
            wave(0, 0.5),
            wave(0.5, 0.5),
            wave(0.5, 0.45),
            wave(0, 0.45)
        ];
        p.lift = Math.abs(Math.sin(q * Math.PI * 2)) * 0.022;
        p.tailLift = 0.35;
        p.tail = wave(0.25, 0.1);
    }
    return p;
}
export function horseMatrices(pose, out = new Float32Array(96)) {
    const put = (i, m)=>{
        for(let k = 0; k < 16; k++)out[i * 16 + k] = m[k];
    };
    const up = pose.lift;
    put(0, translation(0, up, 0));
    const legs = [
        [
            -HIP.x,
            HIP.front
        ],
        [
            HIP.x,
            HIP.front
        ],
        [
            -HIP.x,
            HIP.back
        ],
        [
            HIP.x,
            HIP.back
        ]
    ];
    legs.forEach(([x, z], i)=>{
        const m = rotationX(-pose.legs[i]);
        m[12] = x;
        m[13] = HIP.y + up;
        m[14] = z;
        put(i + 1, m);
    });
    const t = rotationY(pose.tail);
    const lift = rotationX(-pose.tailLift);
    const m = new Array(16).fill(0);
    for(let c = 0; c < 4; c++)for(let r = 0; r < 4; r++)for(let k = 0; k < 4; k++)m[c * 4 + r] += t[k * 4 + r] * lift[c * 4 + k];
    m[12] = TAIL[0];
    m[13] = TAIL[1] + up;
    m[14] = TAIL[2];
    put(5, m);
    return out;
}
