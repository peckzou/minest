import { compose, rotationZ, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { WINDMILL } from '../../style/houses.js';
import { PALETTE } from '../../style/palette.js';
export default definePart({
    actor: 'windmill-sails',
    build (item, ctx) {
        const b = ctx.mesh();
        const L = item.params?.size ?? WINDMILL.sail;
        const rest = Math.PI / 4 + (ctx.rand('rest') - 0.5) * 0.5;
        const w = Math.min(0.26, 0.27 * L), y0 = 0.2 * L, t = 0.014;
        for(let k = 0; k < 4; k++){
            b.at(compose(rotationZ(rest + k * Math.PI / 2), translation(0, 0, 0.02)), ()=>{
                b.setInk(`sail${k}`);
                b.with({
                    color: PALETTE.white,
                    pattern: PATTERN.cloth
                }, ()=>{
                    b.quad([
                        0.02,
                        y0,
                        0.004
                    ], [
                        0.02 + w,
                        y0,
                        0.004
                    ], [
                        0.02 + w,
                        L - 0.02,
                        0.004
                    ], [
                        0.02,
                        L - 0.02,
                        0.004
                    ]);
                    b.quad([
                        0.02 + w,
                        y0,
                        -0.004
                    ], [
                        0.02,
                        y0,
                        -0.004
                    ], [
                        0.02,
                        L - 0.02,
                        -0.004
                    ], [
                        0.02 + w,
                        L - 0.02,
                        -0.004
                    ]);
                });
                b.with({
                    color: PALETTE.wood
                }, ()=>{
                    b.box([
                        -0.02,
                        0,
                        -t
                    ], [
                        0.02,
                        L,
                        t
                    ]);
                    b.box([
                        0.02 + w - 0.016,
                        y0,
                        -t
                    ], [
                        0.02 + w,
                        L - 0.02,
                        t
                    ]);
                    const bars = 5;
                    for(let i = 0; i < bars; i++){
                        const y = y0 + (L - 0.02 - y0) * i / (bars - 1);
                        b.box([
                            0.02,
                            y - 0.009,
                            -t * 0.8
                        ], [
                            0.02 + w - 0.016,
                            y + 0.009,
                            t * 0.8
                        ], {
                            skip: [
                                'e',
                                'w'
                            ]
                        });
                    }
                });
            });
        }
        b.with({
            color: PALETTE.metal,
            ink: 'hub'
        }, ()=>b.box([
                -0.05,
                -0.05,
                -0.02
            ], [
                0.05,
                0.05,
                0.05
            ]));
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
