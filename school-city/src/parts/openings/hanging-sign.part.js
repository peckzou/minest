import { definePart } from '../../gen/api.js';
import { PALETTE } from '../../style/palette.js';
const MARKS = {
    bakery: {
        color: PALETTE.yellow,
        outline: [
            [
                -0.05,
                -0.02
            ],
            [
                0.05,
                -0.02
            ],
            [
                0.055,
                0.01
            ],
            [
                0.03,
                0.035
            ],
            [
                -0.03,
                0.035
            ],
            [
                -0.055,
                0.01
            ]
        ]
    },
    cafe: {
        color: PALETTE.white,
        outline: [
            [
                -0.035,
                -0.035
            ],
            [
                0.03,
                -0.035
            ],
            [
                0.04,
                0.03
            ],
            [
                -0.045,
                0.03
            ]
        ]
    },
    books: {
        color: PALETTE.red,
        outline: [
            [
                -0.045,
                -0.035
            ],
            [
                0.045,
                -0.035
            ],
            [
                0.045,
                0.035
            ],
            [
                -0.045,
                0.035
            ]
        ]
    },
    flowers: {
        color: PALETTE.pink,
        outline: [
            [
                0,
                -0.045
            ],
            [
                0.03,
                -0.02
            ],
            [
                0.05,
                0.01
            ],
            [
                0.02,
                0.04
            ],
            [
                0,
                0.025
            ],
            [
                -0.02,
                0.04
            ],
            [
                -0.05,
                0.01
            ],
            [
                -0.03,
                -0.02
            ]
        ]
    },
    fish: {
        color: PALETTE.glass,
        outline: [
            [
                -0.055,
                0
            ],
            [
                -0.02,
                -0.03
            ],
            [
                0.025,
                -0.012
            ],
            [
                0.055,
                -0.035
            ],
            [
                0.055,
                0.035
            ],
            [
                0.025,
                0.012
            ],
            [
                -0.02,
                0.03
            ]
        ]
    },
    tailor: {
        color: PALETTE.magic,
        outline: [
            [
                -0.04,
                -0.04
            ],
            [
                0.04,
                -0.04
            ],
            [
                0.025,
                -0.02
            ],
            [
                0.025,
                0.02
            ],
            [
                0.04,
                0.04
            ],
            [
                -0.04,
                0.04
            ],
            [
                -0.025,
                0.02
            ],
            [
                -0.025,
                -0.02
            ]
        ]
    },
    cheese: {
        color: PALETTE.yellow,
        outline: [
            [
                -0.055,
                -0.03
            ],
            [
                0.055,
                -0.03
            ],
            [
                0.055,
                0.0
            ],
            [
                -0.03,
                0.04
            ]
        ]
    },
    toys: {
        color: PALETTE.red,
        outline: [
            [
                -0.04,
                0
            ],
            [
                -0.028,
                -0.028
            ],
            [
                0,
                -0.04
            ],
            [
                0.028,
                -0.028
            ],
            [
                0.04,
                0
            ],
            [
                0.028,
                0.028
            ],
            [
                0,
                0.04
            ],
            [
                -0.028,
                0.028
            ]
        ]
    }
};
function mark(b, outline, x, cy, cz, flip) {
    const pts = outline.map(([z, y])=>[
            x,
            cy + y,
            cz + (flip ? z : -z)
        ]);
    b.polygon(flip ? [
        ...pts
    ].reverse() : pts);
}
export default definePart({
    prop: 'hanging-sign',
    build (item, ctx) {
        const b = ctx.mesh();
        const shop = item.params?.shop ?? 'bakery';
        const arm = 0.25, drop = 0.045;
        const bw = 0.19, bh = 0.15, cz = 0.14, top = -drop, cy = top - bh / 2;
        b.with({
            color: PALETTE.metal,
            ink: 'bracket'
        }, ()=>{
            b.box([
                -0.012,
                -0.012,
                0
            ], [
                0.012,
                0.012,
                arm
            ]);
            b.quad([
                -0.01,
                -0.1,
                0
            ], [
                0.01,
                -0.1,
                0
            ], [
                0.01,
                -0.012,
                0.1
            ], [
                -0.01,
                -0.012,
                0.1
            ]);
            b.box([
                -0.006,
                top,
                cz - 0.06
            ], [
                0.006,
                0,
                cz - 0.05
            ]);
            b.box([
                -0.006,
                top,
                cz + 0.05
            ], [
                0.006,
                0,
                cz + 0.06
            ]);
        });
        b.with({
            color: PALETTE.wood,
            ink: 'board'
        }, ()=>b.box([
                -0.014,
                top - bh,
                cz - bw / 2
            ], [
                0.014,
                top,
                cz + bw / 2
            ]));
        b.with({
            color: PALETTE.white,
            ink: 'board'
        }, ()=>{
            const m = 0.018;
            b.quad([
                0.0145,
                top - bh + m,
                cz + bw / 2 - m
            ], [
                0.0145,
                top - bh + m,
                cz - bw / 2 + m
            ], [
                0.0145,
                top - m,
                cz - bw / 2 + m
            ], [
                0.0145,
                top - m,
                cz + bw / 2 - m
            ]);
            b.quad([
                -0.0145,
                top - bh + m,
                cz - bw / 2 + m
            ], [
                -0.0145,
                top - bh + m,
                cz + bw / 2 - m
            ], [
                -0.0145,
                top - m,
                cz + bw / 2 - m
            ], [
                -0.0145,
                top - m,
                cz - bw / 2 + m
            ]);
        });
        const { color, outline } = MARKS[shop];
        const tint = shop === 'cafe' ? PALETTE.redDark : color;
        b.with({
            color: tint,
            ink: 'board'
        }, ()=>{
            mark(b, outline, 0.0165, cy, cz, false);
            mark(b, outline, -0.0165, cy, cz, true);
        });
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
