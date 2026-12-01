import { DIR4 } from '../../core/grid.js';
import { compose, rotationY, scaling, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { wallInSocket } from '../openings/door-leaf.js';
import { pine } from '../../gen/tree/species.js';
import { FOLIAGE } from '../../gen/foliage.js';
import { PALETTE } from '../../style/palette.js';
import { lump, mixColor, rngOf, tube } from './kit.js';
export function bulbColors() {
    return [
        PALETTE.red,
        PALETTE.yellow,
        PALETTE.glass,
        PALETTE.white,
        PALETTE.leaf,
        PALETTE.pink
    ].map((c)=>mixColor(c, PALETTE.white, 0.3));
}
const WALL = 0.43;
function string(b, a, c, sag, gap, first) {
    const at = (t)=>[
            a[0] + (c[0] - a[0]) * t,
            a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t),
            a[2] + (c[2] - a[2]) * t
        ];
    b.with({
        color: PALETTE.ink,
        pattern: PATTERN.none,
        ink: 'wire'
    }, ()=>{
        const pts = [];
        for(let i = 0; i <= 6; i++)pts.push(at(i / 6));
        tube(b, pts, 0.005, {
            seg: 3
        });
    });
    const len = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const n = Math.max(2, Math.round(len / gap));
    const colors = bulbColors();
    b.setPattern(PATTERN.glow).setInk('bulbs');
    for(let i = 0; i < n; i++){
        const [x, y, z] = at((i + 0.5) / n);
        b.with({
            color: colors[(first + i) % colors.length],
            edge: FOLIAGE.bulb
        }, ()=>lump(b, x, y - 0.034, z, 0.038, 0.044, 0.038, {
                seg: 6,
                rings: 3
            }));
    }
}
export const festivalLights = definePart({
    prop: 'festival-lights',
    build (item, ctx) {
        const b = ctx.mesh();
        const look = item.params?.look ?? 0;
        const r = rngOf(ctx.seed ^ look * 131);
        if (item.variant === 'eave') {
            const faces = item.params?.faces ?? 4;
            const y = 0.66 - 0.8;
            for(let d = 0; d < 4; d++){
                if (!(faces & 1 << d)) continue;
                const [dx, dz] = DIR4[d];
                const ox = -dz, oz = dx;
                const out = WALL + 0.12;
                const a = [
                    dx * out - ox * 0.47,
                    y,
                    dz * out - oz * 0.47
                ];
                const c = [
                    dx * out + ox * 0.47,
                    y,
                    dz * out + oz * 0.47
                ];
                string(b, a, c, 0.035, 0.24, Math.floor(r('first', d) * 6));
            }
            return {
                mesh: b.build()
            };
        }
        const span = Math.max(0.4, ctx.span);
        const y0 = -(item.params?.drop ?? 0);
        string(b, [
            0,
            y0,
            0
        ], [
            span,
            y0,
            0
        ], 0.04 * span + 0.03, 0.22, Math.floor(r('first') * 6));
        return {
            mesh: b.build()
        };
    }
});
export const wreath = definePart({
    prop: 'wreath',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 17);
        b.at(compose(wallInSocket('plain', item.params?.steps ?? 0), translation(0, 0.36, 0.05)), ()=>{
            const n = 9, R = 0.06;
            b.with({
                color: mixColor(PALETTE.leafDark, PALETTE.metal, 0.15),
                pattern: PATTERN.leaves,
                ink: 'wreath'
            }, ()=>{
                for(let i = 0; i < n; i++){
                    const a = i / n * Math.PI * 2;
                    lump(b, Math.cos(a) * R, Math.sin(a) * R, 0, 0.026, 0.026, 0.018, {
                        seg: 5,
                        rings: 3
                    });
                }
            });
            b.with({
                color: PALETTE.red,
                pattern: PATTERN.none,
                ink: 'berries'
            }, ()=>{
                for(let i = 0; i < 4; i++){
                    const a = r('berry', i) * Math.PI * 2;
                    lump(b, Math.cos(a) * R, Math.sin(a) * R, 0.02, 0.011, 0.011, 0.011, {
                        seg: 4,
                        rings: 2
                    });
                }
                lump(b, -0.018, -R - 0.012, 0.02, 0.016, 0.011, 0.008, {
                    seg: 4,
                    rings: 2
                });
                lump(b, 0.018, -R - 0.012, 0.02, 0.016, 0.011, 0.008, {
                    seg: 4,
                    rings: 2
                });
            });
        });
        return {
            mesh: b.build()
        };
    }
});
function star(b, R) {
    const pts = [];
    for(let i = 0; i < 10; i++){
        const a = Math.PI / 2 + i / 10 * Math.PI * 2;
        const rr = i % 2 === 0 ? R : R * 0.45;
        pts.push([
            Math.cos(a) * rr,
            Math.sin(a) * rr,
            0
        ]);
    }
    const front = [
        0,
        0,
        1
    ], back = [
        0,
        0,
        -1
    ];
    for(let i = 0; i < 10; i++){
        const p = pts[i], q = pts[(i + 1) % 10];
        b.tri([
            0,
            0,
            0.012
        ], p, q, {
            normals: [
                front,
                front,
                front
            ]
        });
        b.tri([
            0,
            0,
            -0.012
        ], q, p, {
            normals: [
                back,
                back,
                back
            ]
        });
    }
}
export const festivalTree = definePart({
    prop: 'festival-tree',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 7);
        const S = 1.45;
        b.push(translation(-0.5, -0.8, -0.5));
        b.with({
            color: PALETTE.wood,
            pattern: PATTERN.planks,
            ink: 'tub'
        }, ()=>b.lathe([
                [
                    0.17,
                    0
                ],
                [
                    0.2,
                    0.16
                ],
                [
                    0.21,
                    0.16
                ]
            ], {
                segments: 10,
                capTop: true
            }));
        let top = 0;
        b.at(compose(translation(0, 0.12, 0), scaling(S)), ()=>{
            top = pine(b, (...p)=>r('fir', ...p)) * S + 0.12;
        });
        const y0 = 0.5, y1 = top - 0.18;
        const colors = bulbColors();
        b.setPattern(PATTERN.glow).setInk('lights');
        const n = 46;
        for(let i = 0; i < n; i++){
            const t = i / (n - 1);
            const y = y0 + (y1 - y0) * t;
            const rad = 0.6 * (1 - t) + 0.1;
            const a = t * Math.PI * 2 * 4.3 + r('turn') * 6;
            b.with({
                color: colors[i % colors.length],
                edge: FOLIAGE.bulb
            }, ()=>lump(b, Math.cos(a) * rad, y, Math.sin(a) * rad, 0.045, 0.045, 0.045, {
                    seg: 6,
                    rings: 3
                }));
        }
        for(let i = 0; i < 9; i++){
            const t = 0.1 + 0.75 * r('bt', i);
            const y = y0 + (y1 - y0) * t;
            const rad = 0.5 * (1 - t) + 0.1;
            const a = r('ba', i) * Math.PI * 2;
            b.with({
                color: [
                    PALETTE.red,
                    PALETTE.magic,
                    PALETTE.yellow
                ][i % 3],
                pattern: PATTERN.metal,
                ink: `bauble${i % 3}`
            }, ()=>lump(b, Math.cos(a) * rad, y, Math.sin(a) * rad, 0.04, 0.04, 0.04, {
                    seg: 6,
                    rings: 3
                }));
        }
        b.with({
            color: PALETTE.yellow,
            pattern: PATTERN.glow,
            ink: 'star'
        }, ()=>{
            for (const a of [
                0,
                Math.PI / 2
            ])b.at(compose(translation(0, top + 0.06, 0), rotationY(a)), ()=>star(b, 0.12));
        });
        b.pop();
        return {
            mesh: b.build()
        };
    }
});
export const snowman = definePart({
    prop: 'snowman',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 13);
        b.push(compose(translation(0, -0.8, 0), rotationY(r('turn') * 6.28)));
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'snow'
        }, ()=>{
            lump(b, 0, 0.1, 0, 0.13, 0.11, 0.13, {
                seg: 12,
                rings: 6
            });
            lump(b, 0, 0.27, 0, 0.095, 0.085, 0.095, {
                seg: 10,
                rings: 5
            });
        });
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            ink: 'head'
        }, ()=>lump(b, 0, 0.4, 0, 0.068, 0.064, 0.068, {
                seg: 10,
                rings: 5
            }));
        b.with({
            color: PALETTE.ink,
            pattern: PATTERN.none,
            ink: 'coal'
        }, ()=>{
            for (const x of [
                -0.024,
                0.024
            ])lump(b, x, 0.415, 0.06, 0.009, 0.009, 0.009, {
                seg: 4,
                rings: 2
            });
            for (const y of [
                0.24,
                0.29
            ])lump(b, 0, y, 0.09, 0.01, 0.01, 0.01, {
                seg: 4,
                rings: 2
            });
        });
        b.with({
            color: PALETTE.yellow,
            pattern: PATTERN.none,
            ink: 'carrot'
        }, ()=>tube(b, [
                [
                    0,
                    0.4,
                    0.06
                ],
                [
                    0,
                    0.395,
                    0.13
                ]
            ], [
                0.012,
                0.002
            ], {
                seg: 4
            }));
        b.with({
            color: PALETTE.red,
            pattern: PATTERN.cloth,
            ink: 'scarf'
        }, ()=>{
            b.lathe([
                [
                    0.075,
                    0.335
                ],
                [
                    0.08,
                    0.35
                ],
                [
                    0.072,
                    0.365
                ]
            ], {
                segments: 10
            });
            tube(b, [
                [
                    0.05,
                    0.345,
                    0.05
                ],
                [
                    0.07,
                    0.28,
                    0.09
                ]
            ], 0.014, {
                seg: 4
            });
        });
        b.with({
            color: PALETTE.trunk,
            pattern: PATTERN.none,
            ink: 'arms'
        }, ()=>{
            tube(b, [
                [
                    0.085,
                    0.29,
                    0
                ],
                [
                    0.2,
                    0.36,
                    0.02
                ],
                [
                    0.24,
                    0.4,
                    0.03
                ]
            ], 0.006, {
                seg: 3
            });
            tube(b, [
                [
                    -0.085,
                    0.29,
                    0
                ],
                [
                    -0.19,
                    0.33,
                    -0.02
                ],
                [
                    -0.23,
                    0.38,
                    -0.03
                ]
            ], 0.006, {
                seg: 3
            });
        });
        b.pop();
        return {
            mesh: b.build()
        };
    }
});
