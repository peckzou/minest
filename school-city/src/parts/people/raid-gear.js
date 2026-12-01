import { compose, rotationX, translation } from '../../core/mat4.js';
import { PATTERN } from '../../gen/mesh.js';
import { tube } from '../ground/kit.js';
import { PALETTE } from '../../style/palette.js';
export const RAID_TOOLS = [
    'brand',
    'axe',
    'club',
    'horn',
    'standard',
    'pan'
];
export const RAID_SHAFTS = {
    brand: [
        [
            0.09,
            0.24,
            0.08
        ],
        [
            0.1,
            0.5,
            0.1
        ]
    ],
    axe: [
        [
            0.09,
            0.22,
            0.08
        ],
        [
            0.11,
            0.52,
            0.11
        ]
    ],
    club: [
        [
            0.09,
            0.22,
            0.08
        ],
        [
            0.1,
            0.48,
            0.11
        ]
    ],
    horn: [
        [
            0.085,
            0.27,
            0.09
        ],
        [
            0.075,
            0.4,
            0.14
        ]
    ],
    standard: [
        [
            0.09,
            0.12,
            0.05
        ],
        [
            0.1,
            1.1,
            0.07
        ]
    ],
    pan: [
        [
            0.09,
            0.24,
            0.08
        ],
        [
            0.1,
            0.42,
            0.1
        ]
    ]
};
export function drawRaidTool(b, tool) {
    const [a, c] = RAID_SHAFTS[tool];
    b.setInk('tool').setColor(PALETTE.trunk).setPattern(PATTERN.none);
    if (tool !== 'horn') tube(b, [
        a,
        c
    ], tool === 'standard' ? [
        0.009,
        0.008
    ] : [
        0.009,
        0.011
    ], {
        seg: 5
    });
    const [x, y, z] = c;
    switch(tool){
        case 'brand':
            b.setInk('rags').setColor('#6b4a34');
            b.at(translation(x, y - 0.02, z), ()=>b.lathe([
                    [
                        0.016,
                        -0.02
                    ],
                    [
                        0.022,
                        0.0
                    ],
                    [
                        0.016,
                        0.022
                    ]
                ], {
                    segments: 6
                }));
            b.setInk('flame').setColor(PALETTE.yellow).setPattern(PATTERN.glow);
            b.at(translation(x, y, z), ()=>b.lathe([
                    [
                        0,
                        0
                    ],
                    [
                        0.036,
                        0.03
                    ],
                    [
                        0.028,
                        0.075
                    ],
                    [
                        0.012,
                        0.11
                    ],
                    [
                        0,
                        0.14
                    ]
                ], {
                    segments: 7
                }));
            break;
        case 'axe':
            {
                b.setInk('axe-head').setColor('#b9bac4').setPattern(PATTERN.metal);
                const by = y - 0.02;
                const blade = [
                    [
                        x,
                        by + 0.035,
                        z + 0.012
                    ],
                    [
                        x,
                        by + 0.065,
                        z + 0.085
                    ],
                    [
                        x,
                        by - 0.04,
                        z + 0.09
                    ],
                    [
                        x,
                        by - 0.02,
                        z + 0.012
                    ]
                ];
                for (const d of [
                    -0.006,
                    0.006
                ]){
                    const pts = blade.map(([px, py, pz])=>[
                            px + d,
                            py,
                            pz
                        ]);
                    b.polygon(d < 0 ? pts : [
                        ...pts
                    ].reverse());
                }
                b.quad([
                    x + 0.006,
                    by + 0.065,
                    z + 0.085
                ], [
                    x - 0.006,
                    by + 0.065,
                    z + 0.085
                ], [
                    x - 0.006,
                    by - 0.04,
                    z + 0.09
                ], [
                    x + 0.006,
                    by - 0.04,
                    z + 0.09
                ]);
                b.box([
                    x - 0.013,
                    by - 0.022,
                    z - 0.02
                ], [
                    x + 0.013,
                    by + 0.036,
                    z + 0.014
                ]);
                break;
            }
        case 'club':
            b.setInk('club-head').setColor('#8a5a32');
            b.at(translation(x, y, z), ()=>b.lathe([
                    [
                        0.012,
                        -0.05
                    ],
                    [
                        0.034,
                        -0.01
                    ],
                    [
                        0.038,
                        0.03
                    ],
                    [
                        0.022,
                        0.06
                    ],
                    [
                        0,
                        0.068
                    ]
                ], {
                    segments: 7
                }));
            b.setInk('studs').setColor('#9a9ba4');
            for(let i = 0; i < 5; i++){
                const t = i / 5 * Math.PI * 2;
                b.at(translation(x + Math.cos(t) * 0.036, y + 0.012, z + Math.sin(t) * 0.036), ()=>b.lathe([
                        [
                            0.009,
                            -0.006
                        ],
                        [
                            0,
                            0.01
                        ]
                    ], {
                        segments: 4,
                        capBottom: true
                    }));
            }
            break;
        case 'pan':
            b.setInk('pan').setColor('#3a3a40').setPattern(PATTERN.metal);
            b.at(compose(translation(x, y + 0.06, z + 0.01), rotationX(Math.PI / 2 - 0.25)), ()=>b.lathe([
                    [
                        0,
                        0
                    ],
                    [
                        0.065,
                        0
                    ],
                    [
                        0.072,
                        0.02
                    ]
                ], {
                    segments: 10,
                    capBottom: true
                }));
            break;
        case 'standard':
            {
                const top = y;
                b.setInk('crossbar').setColor(PALETTE.trunk);
                tube(b, [
                    [
                        x - 0.01,
                        top - 0.03,
                        z - 0.11
                    ],
                    [
                        x - 0.01,
                        top - 0.03,
                        z + 0.13
                    ]
                ], 0.007, {
                    seg: 4
                });
                b.setInk('finial').setColor(PALETTE.yellow).setPattern(PATTERN.metal);
                b.at(translation(x, top, z), ()=>b.lathe([
                        [
                            0.014,
                            0
                        ],
                        [
                            0.024,
                            0.02
                        ],
                        [
                            0,
                            0.06
                        ]
                    ], {
                        segments: 6
                    }));
                b.setInk('banner').setColor('#c8362f').setPattern(PATTERN.cloth).setSway((px, py)=>Math.max(0, Math.min(1, (top - 0.03 - py) * 2.5)));
                const w0 = z - 0.11, w1 = z + 0.13, h0 = top - 0.03, h1 = top - 0.36;
                const pts = [
                    [
                        x,
                        h0,
                        w0
                    ],
                    [
                        x,
                        h0,
                        w1
                    ],
                    [
                        x,
                        h1,
                        w1
                    ],
                    [
                        x,
                        h1 + 0.07,
                        (w0 + w1) / 2
                    ],
                    [
                        x,
                        h1,
                        w0
                    ]
                ];
                b.polygon(pts);
                b.polygon([
                    ...pts
                ].reverse());
                b.setInk('border').setColor(PALETTE.yellow).setPattern(PATTERN.none);
                for (const side of [
                    0.004,
                    -0.004
                ]){
                    const band = [
                        [
                            x + side,
                            h0 - 0.005,
                            w0 + 0.02
                        ],
                        [
                            x + side,
                            h0 - 0.005,
                            w1 - 0.02
                        ],
                        [
                            x + side,
                            h0 - 0.04,
                            w1 - 0.02
                        ],
                        [
                            x + side,
                            h0 - 0.04,
                            w0 + 0.02
                        ]
                    ];
                    b.polygon(side > 0 ? band : [
                        ...band
                    ].reverse());
                }
                b.setInk('raven').setColor(PALETTE.ink);
                for (const side of [
                    0.006,
                    -0.006
                ]){
                    const cy = (h0 + h1) / 2 - 0.01, cz = (w0 + w1) / 2;
                    const bird = [
                        [
                            x + side,
                            cy + 0.06,
                            cz - 0.07
                        ],
                        [
                            x + side,
                            cy + 0.01,
                            cz - 0.01
                        ],
                        [
                            x + side,
                            cy + 0.04,
                            cz + 0.02
                        ],
                        [
                            x + side,
                            cy + 0.07,
                            cz + 0.07
                        ],
                        [
                            x + side,
                            cy - 0.01,
                            cz + 0.04
                        ],
                        [
                            x + side,
                            cy - 0.06,
                            cz
                        ]
                    ];
                    b.polygon(side > 0 ? bird : [
                        ...bird
                    ].reverse());
                }
                b.setSway(0);
                break;
            }
        case 'horn':
            b.setInk('horn').setColor('#efe3c4');
            tube(b, [
                a,
                [
                    a[0] + 0.012,
                    a[1] + 0.05,
                    a[2] + 0.035
                ],
                c,
                [
                    x - 0.012,
                    y + 0.04,
                    z + 0.05
                ]
            ], [
                0.007,
                0.015,
                0.025,
                0.036
            ], {
                seg: 7
            });
            b.setInk('horn-rim').setColor(PALETTE.yellow).setPattern(PATTERN.metal);
            b.at(compose(translation(x - 0.012, y + 0.04, z + 0.05), rotationX(0.8)), ()=>b.lathe([
                    [
                        0.034,
                        -0.006
                    ],
                    [
                        0.04,
                        0.006
                    ]
                ], {
                    segments: 8
                }));
            break;
    }
}
