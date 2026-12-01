import { compose, rotationX, scaling, translation } from '../../core/mat4.js';
import { rand } from '../../core/rand.js';
import { PALETTE, RAMPS } from '../../style/palette.js';
import { PATTERN } from '../mesh.js';
export const capRoof = (seed)=>RAMPS.roof[rand(seed, 'cap') < 0.7 ? 0 : 4];
export function millCap(b, neck, roof) {
    b.with({
        color: roof,
        pattern: PATTERN.shingles,
        ink: 'cap'
    }, ()=>{
        b.at(compose(translation(0, 0.035, -0.03), scaling(1, 1, 1.22)), ()=>b.lathe([
                [
                    neck + 0.05,
                    0
                ],
                [
                    neck + 0.02,
                    0.13
                ],
                [
                    neck * 0.72,
                    0.25
                ],
                [
                    neck * 0.34,
                    0.33
                ],
                [
                    0,
                    0.36
                ]
            ], {
                segments: 14
            }));
    });
    b.with({
        color: PALETTE.white,
        ink: 'crown'
    }, ()=>b.at(translation(0, 0.4, -0.03), ()=>b.lathe([
                [
                    0,
                    -0.045
                ],
                [
                    0.032,
                    -0.032
                ],
                [
                    0.045,
                    0
                ],
                [
                    0.032,
                    0.032
                ],
                [
                    0,
                    0.045
                ]
            ], {
                segments: 8
            })));
    b.with({
        color: PALETTE.wood,
        ink: 'shaft'
    }, ()=>b.at(compose(translation(0, 0.17, neck + 0.02), rotationX(Math.PI / 2 - 0.1)), ()=>b.lathe([
                [
                    0.045,
                    0
                ],
                [
                    0.04,
                    0.16
                ]
            ], {
                segments: 8,
                capTop: true
            })));
}
export const hubInNeck = (neck)=>compose(translation(0, 0.17, 0), translation(0, 0, neck + 0.02), rotationX(-0.1), translation(0, 0, 0.17));
