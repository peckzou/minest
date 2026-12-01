import { compose, rotationY, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE } from '../../style/palette.js';
import { bead } from './lib.js';
export default definePart({
    feature: 'finial',
    build (item, ctx) {
        const b = ctx.mesh();
        b.setColor(PALETTE.yellow).setInk('finial');
        const across = item.dir === 1 || item.dir === 3;
        if (item.variant === 'vane') {
            b.with({
                color: PALETTE.metal,
                pattern: PATTERN.metal
            }, ()=>{
                b.boxAt([
                    0,
                    -0.04,
                    0
                ], [
                    0.022,
                    0.4,
                    0.022
                ], {
                    skip: [
                        'bottom'
                    ]
                });
                bead(b, 0, 0.2, 0, 0.035);
                const figure = item.params?.figure ?? 0;
                if (figure > 0) {
                    b.at(compose(translation(0, 0.33, 0), rotationY((across ? 0 : Math.PI / 2) + 0.3 + ctx.rand('swing'))), ()=>{
                        const shape = figure === 1 ? [
                            [
                                -0.1,
                                0.02
                            ],
                            [
                                0.05,
                                0.0
                            ],
                            [
                                0.08,
                                0.06
                            ],
                            [
                                0.11,
                                0.08
                            ],
                            [
                                0.085,
                                0.11
                            ],
                            [
                                0.06,
                                0.15
                            ],
                            [
                                0.04,
                                0.11
                            ],
                            [
                                0.03,
                                0.07
                            ],
                            [
                                -0.04,
                                0.07
                            ],
                            [
                                -0.09,
                                0.15
                            ],
                            [
                                -0.12,
                                0.1
                            ]
                        ] : [
                            [
                                -0.1,
                                0.03
                            ],
                            [
                                0.1,
                                0.03
                            ],
                            [
                                0.13,
                                0.065
                            ],
                            [
                                0.02,
                                0.065
                            ],
                            [
                                0.02,
                                0.2
                            ],
                            [
                                0.08,
                                0.075
                            ],
                            [
                                -0.07,
                                0.075
                            ],
                            [
                                -0.01,
                                0.2
                            ],
                            [
                                -0.01,
                                0.065
                            ],
                            [
                                -0.12,
                                0.065
                            ]
                        ];
                        for (const z of [
                            0.007,
                            -0.007
                        ]){
                            const pts = shape.map(([x, y])=>[
                                    x,
                                    y,
                                    z
                                ]);
                            b.polygon(z > 0 ? pts : pts.reverse());
                        }
                    });
                }
                b.at(compose(translation(0, 0.3, 0), rotationY((across ? 0 : Math.PI / 2) + 0.5 + ctx.rand('swing'))), ()=>{
                    b.box([
                        -0.14,
                        -0.01,
                        -0.008
                    ], [
                        0.12,
                        0.012,
                        0.008
                    ]);
                    for (const z of [
                        0.009,
                        -0.009
                    ]){
                        const s = z > 0 ? 1 : -1;
                        const head = [
                            [
                                0.12,
                                -0.045,
                                z
                            ],
                            [
                                0.2,
                                0.001,
                                z
                            ],
                            [
                                0.12,
                                0.047,
                                z
                            ]
                        ];
                        const tail = [
                            [
                                -0.2,
                                -0.05,
                                z
                            ],
                            [
                                -0.1,
                                0.001,
                                z
                            ],
                            [
                                -0.2,
                                0.052,
                                z
                            ]
                        ];
                        b.polygon(s > 0 ? head : [
                            ...head
                        ].reverse());
                        b.polygon(s > 0 ? tail : [
                            ...tail
                        ].reverse());
                    }
                });
            });
        } else if (item.variant === 'ball') {
            b.boxAt([
                0,
                -0.04,
                0
            ], [
                0.03,
                0.14,
                0.03
            ], {
                skip: [
                    'bottom',
                    'top'
                ]
            });
            bead(b, 0, 0.13, 0, 0.045);
        } else {
            const t = 0.042;
            b.with({
                color: PALETTE.stoneShade
            }, ()=>{
                b.boxAt([
                    0,
                    -0.06,
                    0
                ], [
                    0.1,
                    0.1,
                    0.1
                ], {
                    skip: [
                        'bottom'
                    ]
                });
                b.boxAt([
                    0,
                    0.04,
                    0
                ], [
                    t,
                    0.3,
                    t
                ], {
                    skip: [
                        'bottom'
                    ]
                });
                if (across) b.box([
                    -t / 2,
                    0.2,
                    -0.1
                ], [
                    t / 2,
                    0.2 + t,
                    0.1
                ]);
                else b.box([
                    -0.1,
                    0.2,
                    -t / 2
                ], [
                    0.1,
                    0.2 + t,
                    t / 2
                ]);
            });
        }
        return {
            mesh: b.build()
        };
    }
});
