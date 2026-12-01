import { CELL_H } from '../../core/grid.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { FLOOR } from '../../style/ground.js';
import { PALETTE } from '../../style/palette.js';
const STEPS = 4;
const RUN = 0.6;
const LAP = 0.09;
export default definePart({
    feature: 'terrain-steps',
    build (item, ctx) {
        const b = ctx.mesh();
        const dir = item.dir ?? 0;
        const k = 0.004 * dir;
        const half = 0.5 - FLOOR.pathMargin - 0.01 + (dir >= 2 ? 0.004 : 0);
        const tread = RUN / STEPS, rise = CELL_H / STEPS;
        b.with({
            color: PALETTE.stone,
            pattern: PATTERN.stone,
            ink: 'steps'
        }, ()=>{
            for(let i = 0; i < STEPS; i++){
                const z0 = -RUN + i * tread, z1 = i === STEPS - 1 ? LAP : z0 + tread;
                const top = (i + 1) * rise + (i === STEPS - 1 ? FLOOR.pathLift + 0.004 : (ctx.rand('wear', i) - 0.5) * 0.012);
                b.box([
                    -half,
                    0,
                    z0
                ], [
                    half,
                    top,
                    z1
                ], {
                    skip: i === STEPS - 1 ? [
                        'bottom'
                    ] : [
                        'bottom',
                        's'
                    ]
                });
            }
        });
        b.with({
            color: PALETTE.stoneShade,
            pattern: PATTERN.none,
            ink: 'nosing'
        }, ()=>{
            for(let i = 0; i < STEPS - 1; i++){
                const z0 = -RUN + i * tread;
                b.box([
                    -half - 0.015,
                    (i + 1) * rise - 0.02 + k,
                    z0 - 0.02
                ], [
                    half + 0.015,
                    (i + 1) * rise + 0.008 + k,
                    z0 + 0.035
                ]);
            }
        });
        b.with({
            color: PALETTE.stoneShade,
            pattern: PATTERN.stone,
            ink: 'cheeks'
        }, ()=>{
            for (const side of [
                -1,
                1
            ]){
                const x0 = side < 0 ? -half - 0.1 : half, x1 = side < 0 ? -half : half + 0.1;
                b.box([
                    x0,
                    0,
                    -RUN * 0.5
                ], [
                    x1,
                    CELL_H + 0.054 + k,
                    LAP
                ], {
                    skip: [
                        'bottom'
                    ]
                });
                b.box([
                    x0,
                    0,
                    -RUN - 0.03
                ], [
                    x1,
                    CELL_H * 0.5 + 0.04 + k,
                    -RUN * 0.5
                ], {
                    skip: [
                        'bottom',
                        's'
                    ]
                });
            }
        });
        return {
            mesh: b.build()
        };
    }
});
