import { compose, rotationX, translation } from '../../../core/mat4.js';
import { airborne } from '../../../gen/airborne.js';
import { definePart } from '../../../gen/api.js';
import { PATTERN } from '../../../gen/mesh.js';
import { soft } from '../../../gen/soft.js';
import { PALETTE } from '../../../style/palette.js';
import { ball } from '../kit.js';
const COATS = [
    '#3a3330',
    '#e0a060',
    '#f4efe6',
    '#8a8580',
    '#b0703a'
];
export default definePart({
    actor: 'cat',
    build (item, ctx) {
        const b = ctx.mesh().setPattern(airborne(PATTERN.none)).setInk('cat');
        const coat = COATS[Math.abs(Math.round(item.params?.look ?? 0)) % COATS.length];
        soft(b, {
            ink: 'cat'
        }, (s)=>{
            s.b.setColor(coat).setPattern(airborne(PATTERN.none));
            s.ball(0, 0.055, -0.01, 0.045, 0.055, 0.05, 10, 6);
            s.ball(0, 0.125, 0.012, 0.034, 0.031, 0.031, 10, 6);
            for (const side of [
                -1,
                1
            ])s.at(compose(translation(side * 0.018, 0.15, 0.012), rotationX(-0.1)), ()=>s.b.lathe([
                    [
                        0.011,
                        0
                    ],
                    [
                        0,
                        0.026
                    ]
                ], {
                    segments: 4
                }));
            s.ball(0.035, 0.012, 0.03, 0.012, 0.01, 0.04, 7, 4);
        });
        b.setColor(PALETTE.yellow).setInk('eyes');
        for (const side of [
            -1,
            1
        ])ball(b, side * 0.012, 0.13, 0.04, 0.006, 0.005, 0.004, 4, 2);
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
