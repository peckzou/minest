import { scaling } from '../../../core/mat4.js';
import { definePart } from '../../../gen/api.js';
import { airborne } from '../../../gen/airborne.js';
import { PATTERN } from '../../../gen/mesh.js';
import { PALETTE } from '../../../style/palette.js';
import { ball, twoSided } from '../kit.js';
const BUTTERFLIES = [
    PALETTE.yellow,
    PALETTE.white,
    PALETTE.pink,
    '#f2a65a'
];
const LEAVES = [
    PALETTE.leafDark,
    PALETTE.leaf,
    '#c9b458',
    '#d98a4e'
];
function blade(b, w, l) {
    twoSided(b, [
        [
            0,
            0.004,
            -l
        ],
        [
            w,
            0,
            -l * 0.2
        ],
        [
            w * 0.6,
            0.006,
            l * 0.5
        ],
        [
            0,
            0.012,
            l
        ],
        [
            -w * 0.6,
            0.006,
            l * 0.5
        ],
        [
            -w,
            0,
            -l * 0.2
        ]
    ]);
}
export const leafPart = definePart({
    actor: 'leaf',
    build (item, ctx) {
        const b = ctx.mesh().setPattern(airborne(PATTERN.none)).setInk('leaf');
        const look = Math.abs(Math.round(item.params?.look ?? 0));
        if (item.variant === 'petal') {
            b.setColor(look % 2 ? PALETTE.pink : PALETTE.white);
            blade(b, 0.028, 0.026);
        } else {
            b.setColor(LEAVES[look % LEAVES.length]);
            blade(b, 0.03, 0.05);
        }
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
export default definePart({
    actor: 'insect',
    build (item, ctx) {
        const b = ctx.mesh().setPattern(airborne(PATTERN.none));
        const look = Math.abs(Math.round(item.params?.look ?? 0));
        if (item.variant === 'bee') {
            b.setColor(PALETTE.yellow).setInk('body');
            ball(b, 0, 0, 0, 0.022, 0.02, 0.03, 6, 3);
            b.setColor(PALETTE.white).setInk('wings');
            twoSided(b, [
                [
                    0,
                    0.016,
                    0
                ],
                [
                    0.03,
                    0.03,
                    -0.012
                ],
                [
                    0.028,
                    0.034,
                    0.01
                ]
            ]);
            twoSided(b, [
                [
                    0,
                    0.016,
                    0
                ],
                [
                    -0.028,
                    0.034,
                    0.01
                ],
                [
                    -0.03,
                    0.03,
                    -0.012
                ]
            ]);
            return {
                mesh: b.build(),
                animated: true
            };
        }
        b.setColor(BUTTERFLIES[look % BUTTERFLIES.length]);
        b.push(scaling(1.6));
        for (const side of [
            1,
            -1
        ]){
            b.setInk(side > 0 ? 'right' : 'left');
            twoSided(b, [
                [
                    0,
                    0,
                    0.012
                ],
                [
                    side * 0.03,
                    0,
                    0.045
                ],
                [
                    side * 0.058,
                    0,
                    0.022
                ],
                [
                    side * 0.05,
                    0,
                    -0.008
                ],
                [
                    side * 0.03,
                    0,
                    -0.04
                ],
                [
                    side * 0.008,
                    0,
                    -0.03
                ]
            ]);
        }
        b.setColor(PALETTE.ink).setInk('body');
        ball(b, 0, 0, 0, 0.006, 0.006, 0.03, 4, 2);
        b.pop();
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
