import { CELL_H, SEA_Y } from '../../core/grid.js';
import { compose, rotationX, rotationZ, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE } from '../../style/palette.js';
export const WHEEL = {
    r: 0.36,
    w: 0.2,
    out: 0.25
};
const HUB_Y = SEA_Y - CELL_H + WHEEL.r - 0.07;
export const millRace = definePart({
    feature: 'mill-race',
    build (_item, ctx) {
        const b = ctx.mesh();
        const z1 = WHEEL.out + WHEEL.w / 2 + 0.07;
        const low = SEA_Y - CELL_H - 0.12;
        b.with({
            color: PALETTE.trunk,
            pattern: PATTERN.planks,
            ink: 'posts'
        }, ()=>{
            for (const x of [
                -WHEEL.r - 0.06,
                WHEEL.r + 0.06
            ])b.box([
                x - 0.03,
                low,
                z1 - 0.03
            ], [
                x + 0.03,
                0.36,
                z1 + 0.03
            ], {
                skip: [
                    'bottom'
                ]
            });
            b.box([
                -WHEEL.r - 0.09,
                0.36,
                0.0
            ], [
                WHEEL.r + 0.09,
                0.41,
                z1 + 0.04
            ], {
                skip: [
                    'n'
                ]
            });
            b.box([
                -0.035,
                HUB_Y - 0.04,
                0.0
            ], [
                0.035,
                HUB_Y + 0.04,
                WHEEL.out - WHEEL.w / 2 - 0.01
            ], {
                skip: [
                    'n'
                ]
            });
        });
        b.with({
            color: PALETTE.wood,
            pattern: PATTERN.planks,
            ink: 'hood'
        }, ()=>{
            b.at(compose(translation(0, 0.5, 0), rotationX(0.3)), ()=>b.box([
                    -WHEEL.r - 0.12,
                    0,
                    0
                ], [
                    WHEEL.r + 0.12,
                    0.03,
                    z1 + 0.1
                ], {
                    skip: [
                        'n'
                    ]
                }));
        });
        return {
            mesh: b.build(),
            anchors: {
                'wheel-hub': translation(0, HUB_Y, WHEEL.out)
            }
        };
    }
});
function rim(b, r0, r1, z0, z1, n) {
    for(let i = 0; i < n; i++){
        const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
        const p = (r, a, z)=>[
                Math.cos(a) * r,
                Math.sin(a) * r,
                z
            ];
        b.quad(p(r1, a0, z1), p(r1, a0, z0), p(r1, a1, z0), p(r1, a1, z1));
        b.quad(p(r0, a1, z1), p(r0, a1, z0), p(r0, a0, z0), p(r0, a0, z1));
        b.quad(p(r0, a0, z1), p(r1, a0, z1), p(r1, a1, z1), p(r0, a1, z1));
        b.quad(p(r1, a0, z0), p(r0, a0, z0), p(r0, a1, z0), p(r1, a1, z0));
    }
}
export const waterWheel = definePart({
    actor: 'water-wheel',
    build (_item, ctx) {
        const b = ctx.mesh();
        const { r, w } = WHEEL;
        const h = w / 2;
        b.with({
            color: PALETTE.trunk,
            pattern: PATTERN.planks,
            ink: 'rims'
        }, ()=>{
            rim(b, r - 0.05, r, h - 0.03, h, 14);
            rim(b, r - 0.05, r, -h, -h + 0.03, 14);
        });
        b.with({
            color: PALETTE.wood,
            pattern: PATTERN.planks,
            ink: 'spokes'
        }, ()=>{
            for(let k = 0; k < 6; k++){
                for (const z of [
                    h - 0.015,
                    -h + 0.015
                ])b.at(compose(translation(0, 0, z), rotationZ(k * Math.PI / 3)), ()=>b.box([
                        -0.016,
                        0.04,
                        -0.012
                    ], [
                        0.016,
                        r - 0.04,
                        0.012
                    ]));
            }
            b.lathe([
                [
                    0.055,
                    -h - 0.02
                ],
                [
                    0.055,
                    h + 0.02
                ]
            ], {
                segments: 8,
                capTop: true,
                capBottom: true
            });
        });
        b.with({
            color: PALETTE.wood,
            pattern: PATTERN.planks,
            ink: 'paddles'
        }, ()=>{
            for(let k = 0; k < 12; k++){
                b.at(rotationZ(k * Math.PI / 6 + Math.PI / 12), ()=>b.box([
                        r - 0.08,
                        -0.012,
                        -h + 0.035
                    ], [
                        r + 0.06,
                        0.012,
                        h - 0.035
                    ]));
            }
        });
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
