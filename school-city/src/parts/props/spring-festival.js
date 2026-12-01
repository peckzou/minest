import { DIR4 } from '../../core/grid.js';
import { compose, rotationY, rotationZ, translation } from '../../core/mat4.js';
import { hash, rand } from '../../core/rand.js';
import { FOLIAGE } from '../../gen/foliage.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { wallInSocket } from '../openings/door-leaf.js';
import { festivalStyle } from '../../style/festival-style.js';
import { PALETTE } from '../../style/palette.js';
import { lump, rngOf, tube } from './kit.js';
export const SPRING = {
    red: '#e2453a',
    redDark: '#b8322c',
    gold: '#ffcf4d'
};
const WALL = 0.43;
export function redLantern(b, x, top, z, r, cord = r * 0.5) {
    const h = r * 0.82;
    const cy = top - cord - r * 0.14 - h;
    b.with({
        color: PALETTE.ink,
        pattern: PATTERN.none,
        ink: 'cord'
    }, ()=>tube(b, [
            [
                x,
                top,
                z
            ],
            [
                x,
                cy + h,
                z
            ]
        ], Math.max(0.004, r * 0.06), {
            seg: 3
        }));
    b.with({
        color: SPRING.gold,
        pattern: PATTERN.metal,
        ink: 'lantern-cap'
    }, ()=>{
        b.at(translation(x, cy + h * 0.86, z), ()=>b.lathe([
                [
                    r * 0.5,
                    0
                ],
                [
                    r * 0.46,
                    r * 0.16
                ]
            ], {
                segments: 6,
                capTop: true
            }));
        b.at(translation(x, cy - h * 0.86 - r * 0.14, z), ()=>b.lathe([
                [
                    r * 0.42,
                    0
                ],
                [
                    r * 0.46,
                    r * 0.14
                ]
            ], {
                segments: 6,
                capBottom: true
            }));
    });
    b.with({
        color: SPRING.red,
        pattern: PATTERN.glow,
        edge: FOLIAGE.bulb,
        ink: 'lantern'
    }, ()=>lump(b, x, cy, z, r, h, r, {
            seg: 7,
            rings: 4
        }));
    const end = cy - h - r * 0.14 - r * 0.75;
    b.with({
        color: SPRING.gold,
        pattern: PATTERN.none,
        ink: 'tassel'
    }, ()=>tube(b, [
            [
                x,
                cy - h - r * 0.12,
                z
            ],
            [
                x,
                end,
                z
            ]
        ], [
            r * 0.1,
            r * 0.22
        ], {
            seg: 3,
            capEnd: true
        }));
    return end;
}
function lanternString(b, a, c, sag, gap, r) {
    const at = (t)=>[
            a[0] + (c[0] - a[0]) * t,
            a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t),
            a[2] + (c[2] - a[2]) * t
        ];
    b.with({
        color: SPRING.redDark,
        pattern: PATTERN.none,
        ink: 'wire'
    }, ()=>{
        const pts = [];
        for(let i = 0; i <= 8; i++)pts.push(at(i / 8));
        tube(b, pts, 0.006, {
            seg: 3
        });
    });
    const len = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const n = Math.max(1, Math.round(len / gap));
    for(let i = 0; i < n; i++){
        const [x, y, z] = at((i + 0.5) / n);
        redLantern(b, x, y, z, r, r * 0.35);
    }
}
function springLights(item, ctx) {
    const b = ctx.mesh();
    if (item.variant === 'eave') {
        const faces = item.params?.faces ?? 4;
        const y = 0.66 - 0.8;
        for(let d = 0; d < 4; d++){
            if (!(faces & 1 << d)) continue;
            const [dx, dz] = DIR4[d];
            const ox = -dz, oz = dx;
            const out = WALL + 0.1;
            b.with({
                color: SPRING.red,
                pattern: PATTERN.cloth,
                ink: 'valance'
            }, ()=>tube(b, [
                    [
                        dx * out - ox * 0.46,
                        y + 0.005,
                        dz * out - oz * 0.46
                    ],
                    [
                        dx * out + ox * 0.46,
                        y + 0.005,
                        dz * out + oz * 0.46
                    ]
                ], 0.016, {
                    seg: 4
                }));
            for (const s of [
                -0.25,
                0.25
            ])redLantern(b, dx * out + ox * s, y, dz * out + oz * s, 0.085, 0.025);
        }
        return {
            mesh: b.build()
        };
    }
    const span = Math.max(0.4, ctx.span);
    const y0 = -(item.params?.drop ?? 0);
    lanternString(b, [
        0,
        y0,
        0
    ], [
        span,
        y0,
        0
    ], 0.04 * span + 0.03, 0.34, 0.068);
    return {
        mesh: b.build()
    };
}
function slab(b, x0, y0, x1, y1, z, t = 0.008) {
    b.box([
        x0,
        y0,
        z
    ], [
        x1,
        y1,
        z + t
    ]);
}
function mark(b, x, y, z, half) {
    b.quad([
        x - half,
        y - half,
        z
    ], [
        x + half,
        y - half,
        z
    ], [
        x + half,
        y + half,
        z
    ], [
        x - half,
        y + half,
        z
    ]);
}
function springDoor(item, ctx) {
    const b = ctx.mesh();
    const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 17);
    b.at(wallInSocket('plain', item.params?.steps ?? 0), ()=>{
        const z = 0.05;
        b.with({
            color: SPRING.red,
            pattern: PATTERN.none,
            ink: 'couplets'
        }, ()=>{
            for (const x of [
                -0.2,
                0.2
            ])slab(b, x - 0.032, 0.08, x + 0.032, 0.47, z);
            slab(b, -0.17, 0.53, 0.17, 0.585, z);
        });
        b.with({
            color: SPRING.gold,
            pattern: PATTERN.none,
            ink: 'characters'
        }, ()=>{
            for (const x of [
                -0.2,
                0.2
            ])for(let i = 0; i < 5; i++)mark(b, x, 0.12 + i * 0.075, z + 0.0085, 0.013);
            for(let i = 0; i < 4; i++)mark(b, -0.105 + i * 0.07, 0.5575, z + 0.0085, 0.013);
        });
        b.at(compose(translation(0, 0.34, 0.058), rotationZ(Math.PI / 4)), ()=>{
            b.with({
                color: SPRING.red,
                pattern: PATTERN.none,
                ink: 'fu'
            }, ()=>slab(b, -0.05, -0.05, 0.05, 0.05, 0, 0.006));
            b.with({
                color: SPRING.gold,
                pattern: PATTERN.none,
                ink: 'fu-mark'
            }, ()=>{
                mark(b, 0, 0, 0.0065, 0.026);
            });
        });
        const fx = 0.29, fz = 0.1, top = 0.56, bottom = 0.17;
        b.with({
            color: SPRING.redDark,
            pattern: PATTERN.none,
            ink: 'fuse'
        }, ()=>tube(b, [
                [
                    fx,
                    top,
                    fz
                ],
                [
                    fx,
                    bottom,
                    fz
                ]
            ], 0.005, {
                seg: 3
            }));
        b.with({
            color: SPRING.gold,
            pattern: PATTERN.none,
            ink: 'knot'
        }, ()=>lump(b, fx, top + 0.005, fz, 0.022, 0.018, 0.022, {
                seg: 6,
                rings: 3
            }));
        b.with({
            color: SPRING.red,
            pattern: PATTERN.none,
            ink: 'crackers'
        }, ()=>{
            const n = 12;
            for(let i = 0; i < n; i++){
                const y = top - 0.03 - (top - 0.03 - bottom) * i / (n - 1);
                const turn = i % 2 * (Math.PI / 2) + r('twist') * 0.4;
                for (const s of [
                    -1,
                    1
                ]){
                    const ex = Math.cos(turn) * s, ez = Math.sin(turn) * s;
                    tube(b, [
                        [
                            fx + ex * 0.008,
                            y,
                            fz + ez * 0.008
                        ],
                        [
                            fx + ex * 0.042,
                            y - 0.022,
                            fz + ez * 0.042
                        ]
                    ], 0.0095, {
                        seg: 3,
                        capEnd: true
                    });
                }
            }
        });
    });
    return {
        mesh: b.build()
    };
}
function lanternTree(item, ctx) {
    const b = ctx.mesh();
    const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 7);
    b.push(compose(translation(-0.5, -0.8, -0.5), rotationY(r('turn') * Math.PI)));
    b.with({
        color: PALETTE.stone,
        pattern: PATTERN.none,
        ink: 'foot'
    }, ()=>b.lathe([
            [
                0.3,
                0
            ],
            [
                0.3,
                0.1
            ],
            [
                0.22,
                0.14
            ],
            [
                0.14,
                0.16
            ],
            [
                0.1,
                0.24
            ]
        ], {
            segments: 8,
            smooth: false,
            capTop: true
        }));
    const H = 2.4;
    b.with({
        color: SPRING.redDark,
        pattern: PATTERN.planks,
        ink: 'pole'
    }, ()=>tube(b, [
            [
                0,
                0.2,
                0
            ],
            [
                0,
                H,
                0
            ]
        ], [
            0.06,
            0.045
        ], {
            seg: 7
        }));
    const tiers = [
        {
            y: 0.78,
            reach: 0.6,
            n: 10,
            size: 0.115
        },
        {
            y: 1.12,
            reach: 0.52,
            n: 9,
            size: 0.11
        },
        {
            y: 1.44,
            reach: 0.43,
            n: 8,
            size: 0.1
        },
        {
            y: 1.74,
            reach: 0.34,
            n: 7,
            size: 0.092
        },
        {
            y: 2.02,
            reach: 0.25,
            n: 5,
            size: 0.085
        }
    ];
    for (const [k, t] of tiers.entries()){
        const a0 = k * 0.37;
        for(let i = 0; i < t.n; i++){
            const a = a0 + i / t.n * Math.PI * 2;
            const ex = Math.cos(a) * t.reach, ez = Math.sin(a) * t.reach;
            b.with({
                color: SPRING.redDark,
                pattern: PATTERN.none,
                ink: `arm${k}`
            }, ()=>tube(b, [
                    [
                        0,
                        t.y - 0.03,
                        0
                    ],
                    [
                        ex * 0.6,
                        t.y,
                        ez * 0.6
                    ],
                    [
                        ex,
                        t.y + 0.04,
                        ez
                    ]
                ], 0.014, {
                    seg: 4
                }));
            b.with({
                color: SPRING.gold,
                pattern: PATTERN.metal,
                ink: `tip${k}`
            }, ()=>lump(b, ex, t.y + 0.05, ez, 0.018, 0.018, 0.018, {
                    seg: 5,
                    rings: 3
                }));
            redLantern(b, ex, t.y + 0.04, ez, t.size, 0.02);
        }
    }
    b.with({
        color: SPRING.gold,
        pattern: PATTERN.metal,
        ink: 'crown'
    }, ()=>b.at(translation(0, H - 0.02, 0), ()=>b.lathe([
                [
                    0.12,
                    0
                ],
                [
                    0.08,
                    0.05
                ]
            ], {
                segments: 8,
                capTop: true,
                capBottom: true
            })));
    b.with({
        color: SPRING.red,
        pattern: PATTERN.glow,
        edge: FOLIAGE.bulb,
        ink: 'crown-lantern'
    }, ()=>lump(b, 0, H + 0.19, 0, 0.17, 0.145, 0.17, {
            seg: 10,
            rings: 6
        }));
    b.with({
        color: SPRING.gold,
        pattern: PATTERN.glow,
        ink: 'finial'
    }, ()=>{
        b.at(translation(0, H + 0.33, 0), ()=>b.lathe([
                [
                    0.09,
                    0
                ],
                [
                    0.08,
                    0.03
                ]
            ], {
                segments: 8,
                capTop: true,
                capBottom: true
            }));
        lump(b, 0, H + 0.44, 0, 0.05, 0.07, 0.05, {
            seg: 6,
            rings: 4
        });
    });
    b.pop();
    return {
        mesh: b.build()
    };
}
export function springPart(item, ctx) {
    if (item.type === 'festival-lights') return springLights(item, ctx);
    if (item.type === 'wreath') return springDoor(item, ctx);
    if (item.type === 'festival-tree') return lanternTree(item, ctx);
    return null;
}
export function withFestivalStyle(reg) {
    const wrapped = {
        ...reg,
        prop (item, env) {
            if (festivalStyle() === 'spring' && SPRING_TYPES.has(item.type)) {
                const ctx = contextFor(item, env, wrapped);
                const out = springPart(item, ctx);
                if (out) return out;
            }
            return reg.prop(item, env);
        }
    };
    return wrapped;
}
const SPRING_TYPES = new Set([
    'festival-lights',
    'wreath',
    'festival-tree'
]);
function contextFor(item, env, parts) {
    const seed = hash(env.structure ? env.structure.seed : env.plan.world.seed, item.id);
    return {
        plan: env.plan,
        structure: env.structure,
        seed,
        rand: (...p)=>rand(seed, ...p),
        span: env.span ?? 0,
        mesh: ()=>new MeshBuilder({
                ink: item.id
            }),
        parts
    };
}
