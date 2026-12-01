import { CELL_H, SEA_Y } from '../../core/grid.js';
import { translation } from '../../core/mat4.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE } from '../../style/palette.js';
import { ball, TAU } from './kit.js';
const H = CELL_H;
export function pedestal(b, stone) {
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.none,
        ink: 'base'
    }, ()=>{
        b.boxAt([
            0,
            0,
            0
        ], [
            0.92,
            0.09,
            0.92
        ], {
            skip: [
                'bottom'
            ]
        });
        b.boxAt([
            0,
            0.09,
            0
        ], [
            0.8,
            0.06,
            0.8
        ], {
            skip: [
                'bottom'
            ]
        });
    });
    b.with({
        color: stone,
        pattern: PATTERN.marble,
        ink: 'mass'
    }, ()=>b.boxAt([
            0,
            0.15,
            0
        ], [
            0.66,
            H - 0.15 - 0.16,
            0.66
        ], {
            skip: [
                'bottom',
                'top'
            ]
        }));
    b.with({
        color: stone,
        pattern: PATTERN.none,
        ink: 'cornice'
    }, ()=>{
        b.boxAt([
            0,
            H - 0.16,
            0
        ], [
            0.74,
            0.05,
            0.74
        ], {
            skip: [
                'top'
            ]
        });
        b.boxAt([
            0,
            H - 0.11,
            0
        ], [
            0.84,
            0.11,
            0.84
        ]);
    });
}
export function pediment(b, stone, roof, width, offset, depth) {
    const cx = offset, hw = width / 2 + 0.06;
    const rise = Math.min(0.66, 0.16 + 0.2 * width);
    const zf = 0.07, zb = -depth, t = 0.055;
    b.with({
        color: stone,
        pattern: PATTERN.marble,
        ink: 'pediment'
    }, ()=>{
        b.tri([
            cx - hw + 0.04,
            0,
            0
        ], [
            cx + hw - 0.04,
            0,
            0
        ], [
            cx,
            rise - 0.03,
            0
        ]);
        b.setPattern(PATTERN.none);
        b.quad([
            cx - hw,
            -t,
            zf
        ], [
            cx,
            rise - t,
            zf
        ], [
            cx,
            rise,
            zf
        ], [
            cx - hw,
            0,
            zf
        ]);
        b.quad([
            cx,
            rise - t,
            zf
        ], [
            cx + hw,
            -t,
            zf
        ], [
            cx + hw,
            0,
            zf
        ], [
            cx,
            rise,
            zf
        ]);
        b.quad([
            cx - hw,
            -t,
            zb
        ], [
            cx - hw,
            -t,
            zf
        ], [
            cx - hw,
            0,
            zf
        ], [
            cx - hw,
            0,
            zb
        ]);
        b.quad([
            cx + hw,
            -t,
            zf
        ], [
            cx + hw,
            -t,
            zb
        ], [
            cx + hw,
            0,
            zb
        ], [
            cx + hw,
            0,
            zf
        ]);
    });
    b.with({
        color: roof,
        pattern: PATTERN.shingles,
        ink: 'temple-roof'
    }, ()=>{
        b.quad([
            cx - hw,
            0,
            zf
        ], [
            cx,
            rise,
            zf
        ], [
            cx,
            rise,
            zb
        ], [
            cx - hw,
            0,
            zb
        ]);
        b.quad([
            cx + hw,
            0,
            zb
        ], [
            cx,
            rise,
            zb
        ], [
            cx,
            rise,
            zf
        ], [
            cx + hw,
            0,
            zf
        ]);
    });
    b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.none,
        ink: 'acroterion'
    }, ()=>ball(b, cx, rise + 0.045, zf - 0.04, 0.05, 0.06, 8));
}
export function bollard(b) {
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.metal,
        ink: 'bollard'
    }, ()=>b.at(translation(0, 0, -0.16), ()=>b.lathe([
                [
                    0.075,
                    0
                ],
                [
                    0.075,
                    0.03
                ],
                [
                    0.05,
                    0.06
                ],
                [
                    0.05,
                    0.15
                ],
                [
                    0.09,
                    0.18
                ],
                [
                    0.09,
                    0.22
                ],
                [
                    0.04,
                    0.26
                ],
                [
                    0,
                    0.26
                ]
            ], {
                segments: 10
            })));
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: 'ring'
    }, ()=>{
        const n = 8, r0 = 0.04, r1 = 0.072, y = -0.3, z = 0.012;
        for(let i = 0; i < n; i++){
            const a0 = i / n * TAU, a1 = (i + 1) / n * TAU;
            const p = (r, a)=>[
                    r * Math.cos(a),
                    y + r * Math.sin(a),
                    z
                ];
            b.quad(p(r0, a0), p(r1, a0), p(r1, a1), p(r0, a1));
        }
    });
    return {
        mooring: translation(0, -0.32, 0.06)
    };
}
export function quayStair(b, cellY) {
    const top = H, foot = SEA_Y + 0.07 - cellY * H, under = SEA_Y - 0.25 - cellY * H;
    const drop = top - foot;
    const n = Math.max(2, Math.ceil(drop / 0.15));
    const out = 0.3, run = 0.76 / n;
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.stone,
        ink: 'stair'
    }, ()=>{
        for(let i = 0; i < n - 1; i++){
            const x1 = 0.5 - i * run, x0 = x1 - run;
            b.box([
                x0,
                under,
                0
            ], [
                x1,
                top - (i + 1) * drop / n,
                out
            ], {
                skip: [
                    'bottom',
                    'n'
                ]
            });
        }
        b.box([
            -0.5,
            under,
            0
        ], [
            0.5 - (n - 1) * run,
            foot,
            out
        ], {
            skip: [
                'bottom',
                'n'
            ]
        });
    });
}
