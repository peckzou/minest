import { definePart } from '../../../gen/api.js';
import { face } from '../boats/hull.js';
import { ball } from '../kit.js';
import { shipPaint } from './paint.js';
import { rigOf, shipOfIndex } from './rig.js';
const GAP = 0.004;
export function lateenFrame(sail) {
    const f = sail.yardFore, a = sail.yardAft;
    const dz = f[2] - a[2], dy = f[1] - a[1];
    const len = Math.hypot(dz, dy) || 1;
    const zy = dy / len, zz = dz / len;
    return [
        1,
        0,
        0,
        0,
        0,
        zz,
        -zy,
        0,
        0,
        zy,
        zz,
        0,
        0,
        0,
        0,
        1
    ];
}
function intoLateen(sail, p) {
    const m = lateenFrame(sail);
    return [
        p[0],
        m[4] * p[0] + m[5] * p[1] + m[6] * p[2],
        m[8] * p[0] + m[9] * p[1] + m[10] * p[2]
    ];
}
function cloth(b, nu, nv, at, out, belly, colorOf) {
    for (const sheet of [
        1,
        -1
    ]){
        const n = [
            out[0] * sheet,
            out[1] * sheet,
            out[2] * sheet
        ];
        const p = (i, j)=>{
            const u = i / nu, v = j / nv;
            const q = at(u, v), d = belly(u, v) + sheet * GAP;
            return [
                q[0] + out[0] * d,
                q[1] + out[1] * d,
                q[2] + out[2] * d
            ];
        };
        for(let j = 0; j < nv; j++){
            for(let i = 0; i < nu; i++){
                b.setColor(colorOf(i, j));
                face(b, [
                    p(i, j),
                    p(i + 1, j),
                    p(i + 1, j + 1),
                    p(i, j + 1)
                ], [
                    n,
                    n,
                    n,
                    n
                ]);
            }
        }
    }
}
function panels(mark, big, nu, nv, plain, emblem) {
    return (i, j)=>{
        if (mark === 1 && big) return i === Math.floor(nu / 2) || j === Math.floor(nv / 2) - (nv > 3 ? 1 : 0) ? emblem : plain;
        if (mark === 2) return i % 2 === 1 ? emblem : plain;
        if (mark === 3) return j === 1 ? emblem : plain;
        return plain;
    };
}
export default definePart({
    actor: 'ship-sail',
    build (item, ctx) {
        const kind = shipOfIndex(item.params?.ship ?? 0);
        const look = Math.abs(Math.round(item.params?.look ?? 0));
        const rig = rigOf(kind, look);
        const sail = rig.sails[Math.max(0, Math.min(rig.sails.length - 1, Math.round(item.params?.sail ?? 0)))];
        const paint = shipPaint(look, kind);
        const b = ctx.mesh();
        const furled = item.variant === 'yard';
        if (sail.kind === 'square') {
            const yard = sail.head / 2 + 0.14;
            if (furled) {
                b.with({
                    color: paint.spar,
                    ink: 'yard'
                }, ()=>{
                    b.at([
                        0,
                        -1,
                        0,
                        0,
                        1,
                        0,
                        0,
                        0,
                        0,
                        0,
                        1,
                        0,
                        0,
                        0,
                        0,
                        1
                    ], ()=>{
                        b.lathe([
                            [
                                0,
                                -yard - 0.02
                            ],
                            [
                                0.022,
                                -yard
                            ],
                            [
                                0.042,
                                0
                            ],
                            [
                                0.022,
                                yard
                            ],
                            [
                                0,
                                yard + 0.02
                            ]
                        ], {
                            segments: 6
                        });
                    });
                });
                if (kind === 'barge') {
                    const m = rig.masts[sail.mast];
                    b.with({
                        color: paint.spar,
                        ink: 'mast'
                    }, ()=>b.lathe([
                            [
                                m.r0,
                                m.foot - sail.at[1] - 0.02
                            ],
                            [
                                m.r1,
                                m.head - sail.at[1]
                            ],
                            [
                                0,
                                m.head - sail.at[1] + 0.02
                            ]
                        ], {
                            segments: 7
                        }));
                }
                b.with({
                    color: paint.cloth,
                    ink: 'furl'
                }, ()=>ball(b, 0, -0.06, 0.012, sail.head / 2 - 0.02, 0.055, 0.065, 10, 4));
            } else {
                const nu = 6, nv = 4;
                const big = sail.drop > 1.1 || kind !== 'galleon';
                cloth(b, nu, nv, (u, v)=>{
                    const w = sail.head + (sail.foot - sail.head) * v;
                    const y = -0.05 - v * sail.drop + v * v * 0.1 * Math.sin(Math.PI * u);
                    return [
                        (u - 0.5) * w,
                        y,
                        0
                    ];
                }, [
                    0,
                    0,
                    1
                ], (u, v)=>sail.belly * Math.sin(Math.PI * u) ** 0.7 * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.8)) ** 0.6, panels(paint.mark, big, nu, nv, paint.cloth, paint.emblem));
            }
        } else {
            const f = intoLateen(sail, sail.yardFore), a = intoLateen(sail, sail.yardAft);
            const lenF = f[2], lenA = -a[2];
            if (furled) {
                b.with({
                    color: paint.spar,
                    ink: 'yard'
                }, ()=>{
                    b.at([
                        1,
                        0,
                        0,
                        0,
                        0,
                        0,
                        1,
                        0,
                        0,
                        -1,
                        0,
                        0,
                        0,
                        0,
                        0,
                        1
                    ], ()=>b.lathe([
                            [
                                0,
                                -lenF - 0.02
                            ],
                            [
                                0.024,
                                -lenF
                            ],
                            [
                                0.04,
                                0
                            ],
                            [
                                0.02,
                                lenA
                            ],
                            [
                                0,
                                lenA + 0.02
                            ]
                        ], {
                            segments: 6
                        }));
                });
                b.with({
                    color: paint.cloth,
                    ink: 'furl'
                }, ()=>ball(b, 0, -0.05, (lenF - lenA) / 2, 0.05, 0.05, (lenF + lenA) / 2 - 0.1, 5, 8));
            } else {
                const side = (item.params?.side ?? 1) < 0 ? -1 : 1;
                const clew = intoLateen(sail, [
                    0,
                    -sail.at[1] + rig.hull.rail(0.05) + 0.25,
                    sail.yardAft[2] * 0.55
                ]);
                cloth(b, 5, 4, (u, v)=>{
                    const top = [
                        0,
                        0,
                        lenF + (-lenA - lenF) * u
                    ];
                    const bot = [
                        0,
                        clew[1],
                        clew[2]
                    ];
                    return [
                        0,
                        top[1] + (bot[1] - top[1]) * v - 0.04,
                        top[2] + (bot[2] - top[2]) * v
                    ];
                }, [
                    side,
                    0,
                    0
                ], (u, v)=>sail.belly * Math.sin(Math.PI * u) ** 0.8 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.75)) ** 0.7, panels(paint.mark === 1 ? 0 : paint.mark, false, 5, 4, paint.cloth, paint.emblem));
            }
        }
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
