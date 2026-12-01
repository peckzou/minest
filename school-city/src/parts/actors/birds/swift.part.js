import { scaling } from '../../../core/mat4.js';
import { airborne } from '../../../gen/airborne.js';
import { definePart } from '../../../gen/api.js';
import { PATTERN } from '../../../gen/mesh.js';
import { ball } from '../kit.js';
import { birdColors, bodyScale, sheet } from './kit.js';
export default definePart({
    actor: 'swift',
    build (_item, ctx) {
        const b = ctx.mesh().setPattern(airborne(PATTERN.none));
        const c = birdColors();
        b.setInk('body');
        b.at(scaling(bodyScale('swift')), ()=>{
            b.setColor(c.swift);
            ball(b, 0, 0.026, 0.006, 0.024, 0.022, 0.066, 8, 5);
            b.setColor(c.swiftPale);
            ball(b, 0, 0.018, 0.05, 0.013, 0.011, 0.016, 6, 4);
            b.setColor(c.swift);
            for (const side of [
                -1,
                1
            ]){
                sheet(b, [
                    0,
                    0.028,
                    -0.04
                ], [
                    side * 0.014,
                    0.028,
                    -0.04
                ], [
                    side * 0.034,
                    0.03,
                    -0.098
                ], [
                    side * 0.02,
                    0.03,
                    -0.092
                ]);
            }
        });
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
