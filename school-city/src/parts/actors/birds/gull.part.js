import { compose, rotationX, scaling, translation } from '../../../core/mat4.js';
import { airborne } from '../../../gen/airborne.js';
import { definePart } from '../../../gen/api.js';
import { PATTERN } from '../../../gen/mesh.js';
import { PALETTE } from '../../../style/palette.js';
import { ball } from '../kit.js';
import { birdColors, bodyScale } from './kit.js';
const TILT = 0.26;
export default definePart({
    actor: 'gull',
    build (_item, ctx) {
        const b = ctx.mesh().setPattern(airborne(PATTERN.none));
        const c = birdColors();
        b.setInk('body');
        b.at(scaling(bodyScale('gull')), ()=>{
            b.setColor(PALETTE.white);
            b.at(compose(translation(0, 0.06, -0.005), rotationX(Math.PI / 2 - TILT)), ()=>b.lathe([
                    [
                        0,
                        -0.118
                    ],
                    [
                        0.03,
                        -0.1
                    ],
                    [
                        0.049,
                        -0.055
                    ],
                    [
                        0.054,
                        -0.005
                    ],
                    [
                        0.047,
                        0.04
                    ],
                    [
                        0.034,
                        0.07
                    ],
                    [
                        0.037,
                        0.094
                    ],
                    [
                        0.035,
                        0.114
                    ],
                    [
                        0.02,
                        0.13
                    ],
                    [
                        0,
                        0.136
                    ]
                ], {
                    segments: 10
                }));
            b.setColor(c.gullGrey);
            ball(b, 0, 0.074, -0.04, 0.047, 0.036, 0.075, 8, 5);
            b.setColor(c.gullTip);
            ball(b, 0, 0.052, -0.125, 0.024, 0.016, 0.05, 6, 4);
            b.setColor(PALETTE.yellow);
            b.at(compose(translation(0, 0.06 + 0.118 * Math.sin(TILT), -0.005 + 0.118 * Math.cos(TILT)), rotationX(Math.PI / 2 + 0.2)), ()=>b.lathe([
                    [
                        0.017,
                        0
                    ],
                    [
                        0,
                        0.06
                    ]
                ], {
                    segments: 6
                }));
        });
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
