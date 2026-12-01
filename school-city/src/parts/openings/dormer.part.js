import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE, rampColor } from '../../style/palette.js';
import { bar, face, personaOf, plate, rectPts } from './lib.js';
export default definePart({
    feature: 'dormer',
    build (item, ctx) {
        const b = ctx.mesh();
        const p = personaOf(ctx);
        if (item.variant === 'skylight') {
            b.with({
                color: p.trim,
                ink: 'window'
            }, ()=>{
                b.box([
                    -0.15,
                    -0.01,
                    -0.19
                ], [
                    0.15,
                    0.035,
                    0.19
                ], {
                    skip: [
                        'bottom'
                    ]
                });
                b.with({
                    color: PALETTE.glass,
                    pattern: PATTERN.glass
                }, ()=>b.quad([
                        -0.11,
                        0.038,
                        0.15
                    ], [
                        0.11,
                        0.038,
                        0.15
                    ], [
                        0.11,
                        0.038,
                        -0.15
                    ], [
                        -0.11,
                        0.038,
                        -0.15
                    ]));
                b.quad([
                    -0.011,
                    0.04,
                    0.15
                ], [
                    0.011,
                    0.04,
                    0.15
                ], [
                    0.011,
                    0.04,
                    -0.15
                ], [
                    -0.011,
                    0.04,
                    -0.15
                ]);
            });
            return {
                mesh: b.build()
            };
        }
        const s = ctx.structure;
        const wall = s && !ctx.plan.tags.get(s.id)?.has('white-walls') ? rampColor('house', s.color) : PALETTE.white;
        const hw = 0.185, top = 0.26, peak = 0.41, foot = -0.16, back = -0.69, over = 0.04;
        b.with({
            color: wall,
            pattern: PATTERN.plaster,
            ink: 'dormer'
        }, ()=>{
            b.polygon([
                [
                    -hw,
                    foot,
                    0
                ],
                [
                    hw,
                    foot,
                    0
                ],
                [
                    hw,
                    top,
                    0
                ],
                [
                    0,
                    peak,
                    0
                ],
                [
                    -hw,
                    top,
                    0
                ]
            ]);
            b.quad([
                hw,
                foot,
                0
            ], [
                hw,
                foot,
                back
            ], [
                hw,
                top,
                back
            ], [
                hw,
                top,
                0
            ]);
            b.quad([
                -hw,
                foot,
                back
            ], [
                -hw,
                foot,
                0
            ], [
                -hw,
                top,
                0
            ], [
                -hw,
                top,
                back
            ]);
        });
        const e = hw + over, drop = over * (peak - top) / hw;
        const ridge = [
            [
                0,
                peak,
                over
            ],
            [
                0,
                peak,
                back
            ]
        ];
        b.with({
            color: p.roofColor,
            pattern: p.cover === 'thatch' ? PATTERN.thatch : PATTERN.shingles,
            ink: 'dormer-roof'
        }, ()=>{
            b.quad([
                e,
                top - drop,
                over
            ], [
                e,
                top - drop,
                back
            ], ridge[1], ridge[0]);
            b.quad([
                -e,
                top - drop,
                back
            ], [
                -e,
                top - drop,
                over
            ], ridge[0], ridge[1]);
        });
        b.with({
            color: p.trim,
            ink: 'dormer-roof'
        }, ()=>{
            const t = 0.035;
            b.quad([
                0,
                peak - t,
                over
            ], [
                e,
                top - drop - t,
                over
            ], [
                e,
                top - drop,
                over
            ], [
                0,
                peak,
                over
            ]);
            b.quad([
                -e,
                top - drop - t,
                over
            ], [
                0,
                peak - t,
                over
            ], [
                0,
                peak,
                over
            ], [
                -e,
                top - drop,
                over
            ]);
        });
        b.with({
            color: p.trim,
            ink: 'window'
        }, ()=>{
            const frame = rectPts(0.25, 0.22, 0.025);
            plate(b, frame, 0, 0.028);
            b.with({
                color: PALETTE.glass,
                pattern: PATTERN.glass
            }, ()=>face(b, rectPts(0.18, 0.155, 0.058), 0.031));
            bar(b, 0, 0.058, 0, 0.213, 0.02, 0.034);
        });
        return {
            mesh: b.build()
        };
    }
});
