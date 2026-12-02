import { CELL_H, SEA_Y } from '../../core/grid.js';
import { definePart } from '../../gen/api.js';
import { dockColors } from '../../gen/dock/wood.js';
import { PATTERN } from '../../gen/mesh.js';
import { SHIPYARD } from '../../style/shipyard.js';
import { tube } from './kit.js';
export const WAY_DEPTH = 0.065;
const DECK = CELL_H + 0.004;
export function slipTop(u, n) {
    const head = DECK + SHIPYARD.wayHead, foot = DECK + SHIPYARD.wayFoot;
    if (u <= n) return head + (foot - head) * u / n;
    const run = SHIPYARD.wayRun;
    return foot + (SEA_Y - SHIPYARD.wayDeep - foot) * Math.min(u - n, run) / run;
}
function sloped(b, k, min, max) {
    const shear = [
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        k,
        1,
        0,
        0,
        0,
        0,
        1
    ];
    b.at(shear, ()=>b.box([
            min[0],
            min[1],
            min[2]
        ], [
            max[0],
            max[1],
            max[2]
        ]));
}
export default definePart({
    feature: 'slipway',
    build (item, ctx) {
        const b = ctx.mesh();
        if (item.variant !== 'way') return {
            mesh: b.build()
        };
        const wood = dockColors(ctx.structure?.color ?? 0);
        const i = item.params?.i ?? 0, n = Math.max(1, item.params?.n ?? 1);
        const k = (SHIPYARD.wayFoot - SHIPYARD.wayHead) / n;
        const top0 = slipTop(i + 1, n);
        const half = SHIPYARD.wayWidth / 2;
        const xs = [
            -SHIPYARD.wayApart,
            SHIPYARD.wayApart
        ];
        for (const x of xs){
            b.with({
                color: wood.frame,
                pattern: PATTERN.timber,
                ink: 'ways'
            }, ()=>sloped(b, k, [
                    x - half,
                    top0 - WAY_DEPTH,
                    -1
                ], [
                    x + half,
                    top0,
                    0
                ]));
            b.with({
                color: wood.pale,
                pattern: PATTERN.none,
                ink: 'tallow'
            }, ()=>sloped(b, k, [
                    x - half + 0.015,
                    top0,
                    -1
                ], [
                    x + half - 0.015,
                    top0 + 0.008,
                    0
                ]));
        }
        b.with({
            color: wood.pile,
            pattern: PATTERN.timber,
            ink: 'blocking'
        }, ()=>{
            for (const z of [
                -0.76,
                -0.26
            ]){
                const under = slipTop(i + 1 + z, n) - WAY_DEPTH;
                if (under - DECK < 0.025) continue;
                for (const x of xs){
                    const mid = DECK + (under - DECK) * 0.5;
                    b.box([
                        x - half - 0.03,
                        DECK,
                        z - 0.07
                    ], [
                        x + half + 0.03,
                        mid,
                        z + 0.07
                    ]);
                    b.box([
                        x - half + 0.005,
                        mid,
                        z - 0.1
                    ], [
                        x + half - 0.005,
                        under,
                        z + 0.1
                    ]);
                }
            }
        });
        if (i === 0) {
            b.with({
                color: wood.frame,
                pattern: PATTERN.timber,
                ink: 'head'
            }, ()=>b.box([
                    -0.44,
                    DECK,
                    -0.98
                ], [
                    0.44,
                    slipTop(0, n) + 0.05,
                    -0.86
                ]));
        }
        if (i === n - 1) {
            const run = SHIPYARD.wayRun;
            const k2 = (slipTop(n + run, n) - slipTop(n, n)) / run;
            for (const x of xs){
                b.with({
                    color: wood.frame,
                    pattern: PATTERN.timber,
                    ink: 'ways-end'
                }, ()=>sloped(b, k2, [
                        x - half,
                        top0 - WAY_DEPTH,
                        0
                    ], [
                        x + half,
                        top0,
                        run
                    ]));
                b.with({
                    color: wood.pale,
                    pattern: PATTERN.none,
                    ink: 'tallow-end'
                }, ()=>sloped(b, k2, [
                        x - half + 0.015,
                        top0,
                        0
                    ], [
                        x + half - 0.015,
                        top0 + 0.008,
                        run
                    ]));
            }
            b.with({
                color: wood.pile,
                pattern: PATTERN.bark,
                ink: 'end-piles'
            }, ()=>{
                for (const x of xs){
                    const z = run * 0.55;
                    tube(b, [
                        [
                            x * 1.15,
                            SEA_Y - 0.45,
                            z
                        ],
                        [
                            x,
                            slipTop(n + z, n) - WAY_DEPTH,
                            z
                        ]
                    ], 0.05, {
                        seg: 7
                    });
                }
            });
            b.with({
                color: wood.frame,
                pattern: PATTERN.none,
                ink: 'end-brace'
            }, ()=>{
                const z = run * 0.55;
                b.box([
                    -SHIPYARD.wayApart * 1.12,
                    SEA_Y - 0.06,
                    z - 0.03
                ], [
                    SHIPYARD.wayApart * 1.12,
                    SEA_Y + 0.04,
                    z + 0.03
                ]);
            });
        }
        return {
            mesh: b.build()
        };
    }
});
