import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { flat } from '../actors/boats/hull.js';
import { PALETTE } from '../../style/palette.js';
import { PORT } from '../../style/port.js';
import { containerColor } from './kit.js';
const GROOVES = 6;
function corrugatedSide(b, side, L, W, H) {
    const x = side * W / 2;
    const depth = 0.032 * side;
    const gw = 0.07;
    const n = [
        side,
        0,
        0
    ];
    const panel = (z0, z1)=>{
        const pts = [
            [
                x,
                0,
                z0
            ],
            [
                x,
                0,
                z1
            ],
            [
                x,
                H,
                z1
            ],
            [
                x,
                H,
                z0
            ]
        ];
        flat(b, side > 0 ? pts : [
            pts[1],
            pts[0],
            pts[3],
            pts[2]
        ], n);
    };
    const step = L / (GROOVES + 1);
    let z = -L / 2;
    for(let g = 1; g <= GROOVES; g++){
        const zc = -L / 2 + step * g;
        panel(z, zc - gw / 2);
        const a = [
            x,
            0,
            zc - gw / 2
        ], m = [
            x - depth,
            0,
            zc
        ], c = [
            x,
            0,
            zc + gw / 2
        ];
        const up = (p)=>[
                p[0],
                H,
                p[2]
            ];
        const n1 = [
            side * 0.6,
            0,
            0.8
        ], n2 = [
            side * 0.6,
            0,
            -0.8
        ];
        const q1 = [
            a,
            m,
            up(m),
            up(a)
        ], q2 = [
            m,
            c,
            up(c),
            up(m)
        ];
        flat(b, side > 0 ? q1 : [
            q1[1],
            q1[0],
            q1[3],
            q1[2]
        ], n1);
        flat(b, side > 0 ? q2 : [
            q2[1],
            q2[0],
            q2[3],
            q2[2]
        ], n2);
        z = zc + gw / 2;
    }
    panel(z, L / 2);
}
export function drawContainer(b, color, open) {
    const L = PORT.boxL, W = PORT.boxW, H = PORT.boxH;
    b.with({
        color,
        pattern: PATTERN.none,
        ink: 'box'
    }, ()=>{
        corrugatedSide(b, 1, L, W, H);
        corrugatedSide(b, -1, L, W, H);
        flat(b, [
            [
                -W / 2,
                H,
                -L / 2
            ],
            [
                W / 2,
                H,
                -L / 2
            ],
            [
                W / 2,
                H,
                L / 2
            ],
            [
                -W / 2,
                H,
                L / 2
            ]
        ], [
            0,
            1,
            0
        ]);
        flat(b, [
            [
                -W / 2,
                0,
                L / 2
            ],
            [
                W / 2,
                0,
                L / 2
            ],
            [
                W / 2,
                0,
                -L / 2
            ],
            [
                -W / 2,
                0,
                -L / 2
            ]
        ], [
            0,
            -1,
            0
        ]);
        flat(b, [
            [
                W / 2,
                0,
                L / 2
            ],
            [
                -W / 2,
                0,
                L / 2
            ],
            [
                -W / 2,
                H,
                L / 2
            ],
            [
                W / 2,
                H,
                L / 2
            ]
        ], [
            0,
            0,
            1
        ]);
        if (!open) flat(b, [
            [
                -W / 2,
                0,
                -L / 2
            ],
            [
                W / 2,
                0,
                -L / 2
            ],
            [
                W / 2,
                H,
                -L / 2
            ],
            [
                -W / 2,
                H,
                -L / 2
            ]
        ], [
            0,
            0,
            -1
        ]);
    });
    if (open) {
        b.with({
            color: PALETTE.metal,
            pattern: PATTERN.none,
            ink: 'inside'
        }, ()=>{
            const z = -L / 2 + 0.12, i = 0.03;
            flat(b, [
                [
                    -W / 2 + i,
                    i,
                    z
                ],
                [
                    W / 2 - i,
                    i,
                    z
                ],
                [
                    W / 2 - i,
                    H - i,
                    z
                ],
                [
                    -W / 2 + i,
                    H - i,
                    z
                ]
            ], [
                0,
                0,
                -1
            ]);
            flat(b, [
                [
                    -W / 2 + i,
                    i,
                    -L / 2
                ],
                [
                    W / 2 - i,
                    i,
                    -L / 2
                ],
                [
                    W / 2 - i,
                    i,
                    z
                ],
                [
                    -W / 2 + i,
                    i,
                    z
                ]
            ], [
                0,
                1,
                0
            ]);
            flat(b, [
                [
                    -W / 2 + i,
                    H - i,
                    z
                ],
                [
                    W / 2 - i,
                    H - i,
                    z
                ],
                [
                    W / 2 - i,
                    H - i,
                    -L / 2
                ],
                [
                    -W / 2 + i,
                    H - i,
                    -L / 2
                ]
            ], [
                0,
                -1,
                0
            ]);
            flat(b, [
                [
                    W / 2 - i,
                    i,
                    -L / 2
                ],
                [
                    W / 2 - i,
                    H - i,
                    -L / 2
                ],
                [
                    W / 2 - i,
                    H - i,
                    z
                ],
                [
                    W / 2 - i,
                    i,
                    z
                ]
            ], [
                -1,
                0,
                0
            ]);
            flat(b, [
                [
                    -W / 2 + i,
                    i,
                    z
                ],
                [
                    -W / 2 + i,
                    H - i,
                    z
                ],
                [
                    -W / 2 + i,
                    H - i,
                    -L / 2
                ],
                [
                    -W / 2 + i,
                    i,
                    -L / 2
                ]
            ], [
                1,
                0,
                0
            ]);
        });
        return;
    }
    for (const s of [
        1,
        -1
    ])drawDoorLeaf(b, color, s, [
        s * W / 2,
        0,
        -L / 2
    ]);
}
export function drawDoorLeaf(b, color, side, hinge) {
    const H = PORT.boxH;
    const leaf = PORT.boxW / 2 - 0.012;
    const t = 0.014;
    const x0 = hinge[0], x1 = hinge[0] - side * leaf, z = hinge[2] - t;
    b.with({
        color,
        pattern: PATTERN.none,
        ink: `door${side}`
    }, ()=>{
        const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
        b.box([
            lo,
            hinge[1] + 0.015,
            z - 0.012
        ], [
            hi,
            hinge[1] + H - 0.015,
            z + 0.012
        ], {
            skip: [
                's'
            ]
        });
    });
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: `bars${side}`
    }, ()=>{
        for (const u of [
            leaf * 0.3,
            leaf * 0.74
        ])b.boxAt([
            x0 - side * u,
            hinge[1] + 0.03,
            z - 0.02
        ], [
            0.024,
            H - 0.06,
            0.016
        ]);
    });
}
export default definePart({
    actor: 'container',
    build (item, ctx) {
        const b = ctx.mesh();
        drawContainer(b, containerColor(item.params?.look ?? 0), item.variant === 'open');
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
export const doorLeaf = definePart({
    actor: 'container-door',
    build (item, ctx) {
        const b = ctx.mesh();
        drawDoorLeaf(b, containerColor(item.params?.look ?? 0), (item.params?.side ?? 1) < 0 ? -1 : 1, [
            0,
            0,
            0
        ]);
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
