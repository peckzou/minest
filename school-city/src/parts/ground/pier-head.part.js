import { CELL_H } from '../../core/grid.js';
import { translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { dockColors } from '../../gen/dock/wood.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE } from '../../style/palette.js';
const SEAT_X = -0.19, SEAT_Z = -0.2, SEAT_H = 0.15;
export default definePart({
    feature: 'pier-head',
    build (_item, ctx) {
        const b = ctx.mesh();
        const wood = dockColors(ctx.structure?.color ?? 0);
        const y = CELL_H;
        b.at(translation(SEAT_X, y, SEAT_Z), ()=>{
            b.rotateY((ctx.rand('seat') - 0.5) * 0.16);
            b.with({
                color: wood.pale,
                pattern: PATTERN.none,
                ink: 'seat'
            }, ()=>{
                b.boxAt([
                    0,
                    SEAT_H - 0.04,
                    0
                ], [
                    0.34,
                    0.04,
                    0.17
                ]);
                b.boxAt([
                    -0.11,
                    0,
                    0
                ], [
                    0.045,
                    SEAT_H - 0.04,
                    0.13
                ], {
                    skip: [
                        'bottom',
                        'top'
                    ]
                });
                b.boxAt([
                    0.11,
                    0,
                    0
                ], [
                    0.045,
                    SEAT_H - 0.04,
                    0.13
                ], {
                    skip: [
                        'bottom',
                        'top'
                    ]
                });
            });
        });
        const bx = 0.07 + ctx.rand('bx') * 0.04, bz = -0.16 - ctx.rand('bz') * 0.06;
        b.at(translation(bx, y, bz), ()=>{
            b.with({
                color: PALETTE.red,
                pattern: PATTERN.none,
                ink: 'bucket'
            }, ()=>b.lathe([
                    [
                        0.045,
                        0
                    ],
                    [
                        0.06,
                        0.1
                    ]
                ], {
                    segments: 8
                }));
            b.with({
                color: PALETTE.shallow,
                pattern: PATTERN.none,
                ink: 'bucket'
            }, ()=>b.lathe([
                    [
                        0.06,
                        0.1
                    ],
                    [
                        0.05,
                        0.085
                    ],
                    [
                        0,
                        0.085
                    ]
                ], {
                    segments: 8
                }));
        });
        return {
            mesh: b.build(),
            anchors: {
                'pier-end': translation(0.31, y, -0.2),
                'fishing-spot': translation(SEAT_X, y + SEAT_H, SEAT_Z)
            }
        };
    }
});
