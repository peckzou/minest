import { airborne } from '../../gen/airborne.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE } from '../../style/palette.js';
import { twoSided } from './kit.js';
export default definePart({
    actor: 'sparkle',
    build (item, ctx) {
        const b = ctx.mesh();
        const look = Math.abs(Math.round(item.params?.look ?? 0)) % 2;
        b.setColor(look === 0 ? PALETTE.yellow : PALETTE.magic).setPattern(airborne(PATTERN.glow)).setInk('star');
        const w = 0.13;
        const s = 0.34;
        for (const turn of [
            0,
            1
        ]){
            b.at(turn === 0 ? [
                1,
                0,
                0,
                0,
                0,
                1,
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
            ] : [
                0,
                0,
                -1,
                0,
                0,
                1,
                0,
                0,
                1,
                0,
                0,
                0,
                0,
                0,
                0,
                1
            ], ()=>{
                twoSided(b, [
                    [
                        0,
                        -0.5,
                        0
                    ],
                    [
                        w,
                        -w,
                        0
                    ],
                    [
                        s,
                        0,
                        0
                    ],
                    [
                        w,
                        w,
                        0
                    ],
                    [
                        0,
                        0.5,
                        0
                    ],
                    [
                        -w,
                        w,
                        0
                    ],
                    [
                        -s,
                        0,
                        0
                    ],
                    [
                        -w,
                        -w,
                        0
                    ]
                ]);
            });
        }
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
