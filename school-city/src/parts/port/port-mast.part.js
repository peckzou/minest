import { CELL_H } from '../../core/grid.js';
import { compose, rotationY, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE } from '../../style/palette.js';
import { lamp, member } from './kit.js';
export const MAST_H = 3.4;
export default definePart({
    feature: 'port-mast',
    build (item, ctx) {
        const b = ctx.mesh();
        const x = (item.params?.cx ?? 1) * 0.43, z = (item.params?.cz ?? 1) * 0.43;
        const y = CELL_H + 0.02;
        const top = y + MAST_H;
        b.with({
            color: PALETTE.stoneShade,
            pattern: PATTERN.stone,
            ink: 'foot'
        }, ()=>b.box([
                x - 0.065,
                y - 0.02,
                z - 0.065
            ], [
                x + 0.065,
                y + 0.08,
                z + 0.065
            ], {
                skip: [
                    'bottom'
                ]
            }));
        b.with({
            color: PALETTE.stoneShade,
            pattern: PATTERN.metal,
            ink: 'pole'
        }, ()=>b.at(translation(x, 0, z), ()=>b.lathe([
                    [
                        0.055,
                        y + 0.08
                    ],
                    [
                        0.03,
                        top
                    ]
                ], {
                    segments: 8
                })));
        b.with({
            color: PALETTE.metal,
            pattern: PATTERN.none,
            ink: 'ladder'
        }, ()=>{
            for (const s of [
                1,
                -1
            ])member(b, [
                x + s * 0.035,
                y + 0.4,
                z - 0.07
            ], [
                x + s * 0.025,
                top - 0.1,
                z - 0.05
            ], 0.014);
        });
        b.with({
            color: PALETTE.metal,
            pattern: PATTERN.metal,
            ink: 'gallery'
        }, ()=>{
            b.at(translation(x, 0, z), ()=>b.lathe([
                    [
                        0.03,
                        top - 0.02
                    ],
                    [
                        0.2,
                        top
                    ],
                    [
                        0.2,
                        top + 0.04
                    ],
                    [
                        0,
                        top + 0.04
                    ]
                ], {
                    segments: 10
                }));
            b.at(translation(x, 0, z), ()=>b.lathe([
                    [
                        0.19,
                        top + 0.04
                    ],
                    [
                        0.19,
                        top + 0.12
                    ],
                    [
                        0.17,
                        top + 0.12
                    ],
                    [
                        0.17,
                        top + 0.05
                    ]
                ], {
                    segments: 10
                }));
        });
        for(let k = 0; k < 4; k++)b.at(compose(translation(x, top + 0.17, z), rotationY(k * Math.PI / 2 + Math.PI / 4)), ()=>lamp(b, [
                0,
                0,
                0.13
            ], 0.075, PALETTE.yellow, `lamp${k}`));
        return {
            mesh: b.build(),
            anchors: {
                perch: translation(x + 0.18, top + 0.12, z)
            }
        };
    }
});
