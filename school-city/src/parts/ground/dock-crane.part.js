import { CELL_H } from '../../core/grid.js';
import { compose, rotationY, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { dockColors } from '../../gen/dock/wood.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE, RAMPS } from '../../style/palette.js';
import { crate } from './dock-goods.part.js';
import { tube, vary } from './kit.js';
export default definePart({
    feature: 'dock-crane',
    build (_item, ctx) {
        const b = ctx.mesh();
        const wood = dockColors(ctx.structure?.color ?? 0);
        const y = CELL_H;
        const hz = -0.34;
        const w = 0.52, wall = 0.44;
        const roofY = y + 0.05 + wall;
        const rise = 0.3;
        b.with({
            color: PALETTE.stoneShade,
            pattern: PATTERN.stone,
            ink: 'footing'
        }, ()=>b.boxAt([
                0,
                y,
                hz
            ], [
                w + 0.07,
                0.05,
                w + 0.03
            ], {
                skip: [
                    'bottom'
                ]
            }));
        b.with({
            color: wood.frame,
            pattern: PATTERN.planks,
            ink: 'house'
        }, ()=>b.boxAt([
                0,
                y + 0.05,
                hz
            ], [
                w,
                wall,
                w - 0.06
            ], {
                skip: [
                    'bottom',
                    'top'
                ]
            }));
        b.with({
            color: PALETTE.metal,
            pattern: PATTERN.none,
            ink: 'door'
        }, ()=>b.boxAt([
                w / 2 + 0.006,
                y + 0.05,
                hz - 0.03
            ], [
                0.02,
                0.3,
                0.17
            ], {
                skip: [
                    'bottom'
                ]
            }));
        const roof = RAMPS.roof[Math.floor(ctx.rand('roof') * RAMPS.roof.length)];
        b.with({
            color: roof,
            pattern: PATTERN.shingles,
            ink: 'roof'
        }, ()=>b.at(compose(translation(0, roofY, hz), rotationY(Math.PI / 4)), ()=>b.lathe([
                    [
                        (w + 0.14) * Math.SQRT1_2,
                        0
                    ],
                    [
                        0,
                        rise
                    ]
                ], {
                    segments: 4,
                    smooth: false,
                    capBottom: true
                })));
        const reach = 0.56 + ctx.rand('reach') * 0.08;
        const tip = [
            0,
            roofY + 0.84 + ctx.rand('tip') * 0.08,
            reach
        ];
        const heel = [
            0,
            roofY + 0.02,
            hz + 0.04
        ];
        const king = [
            0,
            roofY + rise + 0.5,
            hz
        ];
        b.with({
            color: wood.pile,
            pattern: PATTERN.bark,
            ink: 'boom'
        }, ()=>{
            tube(b, [
                heel,
                tip
            ], [
                0.058,
                0.042
            ], {
                seg: 4,
                capEnd: true
            });
            tube(b, [
                [
                    0,
                    roofY + rise - 0.06,
                    hz
                ],
                king
            ], 0.042, {
                seg: 4,
                capEnd: true
            });
        });
        b.with({
            color: wood.rope,
            pattern: PATTERN.none,
            ink: 'stay'
        }, ()=>tube(b, [
                king,
                [
                    tip[0],
                    tip[1] - 0.02,
                    tip[2] - 0.03
                ]
            ], 0.014, {
                seg: 4
            }));
        const drop = 0.6 + ctx.rand('drop') * 0.1;
        const loadTop = tip[1] - drop;
        const swing = (_x, yy)=>Math.max(0, Math.min(0.4, (tip[1] - yy) / drop * 0.4));
        b.with({
            color: wood.rope,
            pattern: PATTERN.none,
            ink: 'rope',
            sway: swing
        }, ()=>{
            tube(b, [
                [
                    0,
                    loadTop,
                    reach
                ],
                [
                    0,
                    tip[1],
                    reach
                ]
            ], 0.014, {
                seg: 4
            });
            tube(b, [
                [
                    -0.09,
                    loadTop - 0.1,
                    reach
                ],
                [
                    0,
                    loadTop,
                    reach
                ]
            ], 0.012, {
                seg: 4
            });
            tube(b, [
                [
                    0.09,
                    loadTop - 0.1,
                    reach
                ],
                [
                    0,
                    loadTop,
                    reach
                ]
            ], 0.012, {
                seg: 4
            });
        });
        b.with({
            sway: 0.4
        }, ()=>b.at(compose(translation(0, loadTop - 0.1 - 0.22 * 0.86, reach), rotationY(0.35 + ctx.rand('turn') * 0.5)), ()=>crate(b, 0.22, vary(wood.pale, ctx.rand('tone')), 'load')));
        return {
            mesh: b.build(),
            anchors: {
                perch: translation(tip[0], tip[1] + 0.04, tip[2])
            }
        };
    }
});
