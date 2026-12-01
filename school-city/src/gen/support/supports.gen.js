import { CELL_H, chunkOf, columnIndex, DIR4, E, inColumnBounds, key, keyX, keyY, keyZ, S, SEA_Y } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { compose, rotationY, translation } from '../../core/mat4.js';
import { hashCombine, hashString, rand } from '../../core/rand.js';
import { defineLayer } from '../api.js';
import { MeshBuilder, PATTERN } from '../mesh.js';
import { MONUMENTS } from '../../style/monuments.js';
import { PALETTE, RAMPS } from '../../style/palette.js';
import { dockColors } from '../dock/wood.js';
import { drawColumn } from '../pillar/column.js';
import { tube } from '../../parts/ground/kit.js';
import { DOCK } from '../../style/dock.js';
import { profileSlab } from '../../parts/monuments/slab.js';
const byChunk = new WeakMap();
function supportsIn(chunk, plan) {
    let index = byChunk.get(plan);
    if (!index) {
        index = new Map();
        for (const s of plan.supports){
            const c = chunkOf(keyX(s.carries), keyZ(s.carries));
            const k = c.cx * 64 + c.cz;
            const list = index.get(k);
            if (list) list.push(s);
            else index.set(k, [
                s
            ]);
        }
        byChunk.set(plan, index);
    }
    return index.get(chunk.cx * 64 + chunk.cz) ?? [];
}
function timbered(kind) {
    return kind === 'house' || kind === 'windmill' || kind === 'stall' || kind === 'tree' || kind === 'fence' || kind === 'dock';
}
function consoleBracket(b, x, wall, reach, drop, thick) {
    const pts = [
        [
            wall,
            0
        ],
        [
            wall - reach,
            0
        ],
        [
            wall - reach,
            -0.06
        ]
    ];
    const n = 6;
    for(let i = 1; i <= n; i++){
        const a = i / n * (Math.PI / 2);
        pts.push([
            wall - 0.1 - (reach - 0.1) * Math.cos(a),
            -0.06 - (drop - 0.12) * Math.sin(a)
        ]);
    }
    pts.push([
        wall - 0.1,
        -drop
    ], [
        wall,
        -drop
    ]);
    const x0 = x - thick / 2, x1 = x + thick / 2;
    b.polygon([
        ...pts
    ].reverse().map(([z, y])=>[
            x1,
            y,
            z
        ]));
    b.polygon(pts.map(([z, y])=>[
            x0,
            y,
            z
        ]));
    for(let i = 1; i + 1 < pts.length; i++){
        const p = pts[i], q = pts[i + 1];
        b.quad([
            x1,
            p[1],
            p[0]
        ], [
            x1,
            q[1],
            q[0]
        ], [
            x0,
            q[1],
            q[0]
        ], [
            x0,
            p[1],
            p[0]
        ]);
    }
}
function strut(b, x, z0, y0, z1, y1, w, t) {
    const len = Math.hypot(z1 - z0, y1 - y0);
    const nz = -(y1 - y0) / len * (w / 2), ny = (z1 - z0) / len * (w / 2);
    const a = [
        x,
        y0 - ny,
        z0 - nz
    ], c = [
        x,
        y1 - ny,
        z1 - nz
    ], d = [
        x,
        y1 + ny,
        z1 + nz
    ], e = [
        x,
        y0 + ny,
        z0 + nz
    ];
    const at = (p, dx)=>[
            p[0] + dx,
            p[1],
            p[2]
        ];
    const h = t / 2;
    b.quad(at(e, h), at(d, h), at(c, h), at(a, h));
    b.quad(at(a, -h), at(c, -h), at(d, -h), at(e, -h));
    b.quad(at(a, -h), at(a, h), at(c, h), at(c, -h));
    b.quad(at(e, h), at(e, -h), at(d, -h), at(d, h));
}
function timberJetty(b, wall, drop) {
    const w = 0.09, side = 0.37, front = -0.4;
    for (const x of [
        -side,
        side
    ]){
        b.box([
            x - w / 2,
            -w,
            front
        ], [
            x + w / 2,
            0,
            wall
        ], {
            skip: [
                'top'
            ]
        });
        b.box([
            x - w / 2,
            -drop,
            wall - w
        ], [
            x + w / 2,
            -w,
            wall
        ], {
            skip: [
                'top'
            ]
        });
        strut(b, x, wall - w, -drop + 0.05, front + 0.12, -w, w * 0.85, w * 0.8);
    }
    b.box([
        -side - w / 2,
        -w - 0.02,
        front - w / 2
    ], [
        side + w / 2,
        0,
        front + w / 2
    ], {
        skip: [
            'top'
        ]
    });
}
function timberLegs(s, plan) {
    if (s.type !== 'pillar' || plan.kinds.get(s.carries) !== 'house') return -1;
    const x = keyX(s.carries), z = keyZ(s.carries);
    let stain = -1;
    for (const [dx, dz] of [
        [
            0,
            0
        ],
        ...DIR4
    ]){
        if (!inColumnBounds(x + dx, z + dz)) continue;
        const dock = key(x + dx, 0, z + dz);
        if (plan.kinds.get(dock) === 'dock') {
            stain = plan.world.blocks.get(dock)?.color ?? 0;
            break;
        }
    }
    if (stain >= 0) return stain;
    const id = plan.structureAt.get(s.carries);
    return id !== undefined && plan.tags.get(id)?.has('plank-walls') ? 0 : -1;
}
export const supportsLayer = defineLayer({
    layer: 'supports',
    hash (chunk, plan) {
        let h = hashCombine(0x5e, chunk.cx, chunk.cz);
        for (const s of supportsIn(chunk, plan)){
            const block = plan.world.blocks.get(s.carries);
            h = hashCombine(h, hashString(s.type), s.carries, s.bottomY, s.against ?? -1);
            for (const d of s.arcadeTo ?? [])h = hashCombine(h, d);
            h = hashCombine(h, hashString(plan.kinds.get(s.carries) ?? ''), block?.color ?? 0, plan.terrain.height[columnIndex(keyX(s.carries), keyZ(s.carries))], timberLegs(s, plan));
        }
        return h;
    },
    build (chunk, plan) {
        const b = new MeshBuilder({
            ink: 'supports'
        });
        const stone = RAMPS.stone[1];
        for (const s of supportsIn(chunk, plan)){
            const x = keyX(s.carries), y = keyY(s.carries), z = keyZ(s.carries);
            const kind = plan.kinds.get(s.carries);
            const wood = timbered(kind);
            const id = s.carries;
            const top = y * CELL_H;
            const inWater = s.bottomY === 0 && plan.terrain.height[columnIndex(x, z)] === 0;
            const length = (y - s.bottomY) * CELL_H;
            if (s.type === 'bracket') {
                const [dx, dz] = DIR4[s.against ?? 0];
                const needsShelf = kind !== undefined && !KINDS[kind].solid;
                b.at(compose(translation(x + 0.5, top, z + 0.5), rotationY(Math.atan2(dx, dz))), ()=>{
                    const wall = 0.58;
                    if (wood) {
                        b.with({
                            color: PALETTE.wood,
                            pattern: PATTERN.none,
                            ink: `br${id}`
                        }, ()=>{
                            timberJetty(b, wall, 0.62);
                            if (needsShelf) b.box([
                                -0.44,
                                -0.05,
                                -0.44
                            ], [
                                0.44,
                                0,
                                0.5
                            ], {
                                skip: [
                                    'bottom'
                                ]
                            });
                        });
                    } else {
                        b.with({
                            color: PALETTE.stoneShade,
                            pattern: PATTERN.none,
                            ink: `br${id}`
                        }, ()=>{
                            for (const bx of [
                                -0.3,
                                0.3
                            ])consoleBracket(b, bx, wall, 0.98, 0.62, 0.2);
                            b.box([
                                -0.52,
                                -0.07,
                                -0.52
                            ], [
                                0.52,
                                0,
                                wall
                            ], {
                                skip: needsShelf ? [
                                    'bottom'
                                ] : [
                                    'bottom',
                                    'top'
                                ]
                            });
                        });
                    }
                });
                continue;
            }
            if (length <= 0) continue;
            const stain = timberLegs(s, plan);
            if (stain >= 0) {
                const o = 0.36, r0 = DOCK.stiltRadius * 1.15;
                const foot = inWater ? SEA_Y - 0.3 - s.bottomY * CELL_H : 0, low = inWater ? SEA_Y + 0.07 - s.bottomY * CELL_H : 0.1;
                const corners = [
                    [
                        -o,
                        -o
                    ],
                    [
                        o,
                        -o
                    ],
                    [
                        o,
                        o
                    ],
                    [
                        -o,
                        o
                    ]
                ];
                b.at(translation(x + 0.5, s.bottomY * CELL_H, z + 0.5), ()=>b.with({
                        color: dockColors(stain).pile,
                        pattern: PATTERN.bark,
                        ink: `tl${id}`
                    }, ()=>{
                        const feet = corners.map(([cx, cz], i)=>[
                                cx + (rand(plan.world.seed, 'leg', id, i, 'x') - 0.5) * 2 * DOCK.stiltLean,
                                cz + (rand(plan.world.seed, 'leg', id, i, 'z') - 0.5) * 2 * DOCK.stiltLean
                            ]);
                        corners.forEach(([cx, cz], i)=>tube(b, [
                                [
                                    feet[i][0],
                                    foot,
                                    feet[i][1]
                                ],
                                [
                                    cx,
                                    length,
                                    cz
                                ]
                            ], r0 * (0.94 + rand(plan.world.seed, 'leg', id, i, 'r') * 0.14), {
                                seg: 7
                            }));
                        for(let i = 0; i < 4; i++){
                            const a = corners[i], c = corners[(i + 1) % 4];
                            tube(b, [
                                [
                                    a[0],
                                    length - 0.06,
                                    a[1]
                                ],
                                [
                                    c[0],
                                    low,
                                    c[1]
                                ]
                            ], Math.max(DOCK.brace, 0.03), {
                                seg: 4
                            });
                        }
                    }));
                continue;
            }
            if (s.type === 'stilts') {
                const w = MONUMENTS.stiltWidth, o = 0.37;
                b.at(translation(x + 0.5, top, z + 0.5), ()=>b.with({
                        color: PALETTE.wood,
                        pattern: PATTERN.none,
                        ink: `st${id}`
                    }, ()=>{
                        for (const [sx, sz] of [
                            [
                                -o,
                                -o
                            ],
                            [
                                o,
                                -o
                            ],
                            [
                                o,
                                o
                            ],
                            [
                                -o,
                                o
                            ]
                        ])b.boxAt([
                            sx,
                            -length,
                            sz
                        ], [
                            w,
                            length,
                            w
                        ], {
                            skip: [
                                'bottom',
                                'top'
                            ]
                        });
                        const ties = length > 1.3 ? [
                            0,
                            -length * 0.5
                        ] : [
                            0
                        ];
                        for (const ty of ties){
                            const h = ty === 0 ? w : w * 0.75;
                            b.box([
                                -o,
                                ty - h,
                                o - w / 2
                            ], [
                                o,
                                ty,
                                o + w / 2
                            ], {
                                skip: [
                                    'top'
                                ]
                            });
                            b.box([
                                -o,
                                ty - h,
                                -o - w / 2
                            ], [
                                o,
                                ty,
                                -o + w / 2
                            ], {
                                skip: [
                                    'top'
                                ]
                            });
                            b.box([
                                o - w / 2,
                                ty - h,
                                -o
                            ], [
                                o + w / 2,
                                ty,
                                o
                            ], {
                                skip: [
                                    'top'
                                ]
                            });
                            b.box([
                                -o - w / 2,
                                ty - h,
                                -o
                            ], [
                                -o + w / 2,
                                ty,
                                o
                            ], {
                                skip: [
                                    'top'
                                ]
                            });
                        }
                    }));
                continue;
            }
            const arcade = s.type === 'pillar' && (s.arcadeTo?.length ?? 0) > 0;
            const springDrop = Math.min(0.86, length - 0.7);
            b.at(translation(x + 0.5, s.bottomY * CELL_H, z + 0.5), ()=>{
                drawColumn(b, {
                    height: arcade ? length - springDrop : length,
                    radius: MONUMENTS.supportRadius,
                    swell: 0.012 + 0.008 * Math.min(y - s.bottomY, 4),
                    base: 0.52,
                    capital: arcade ? 'impost' : s.type === 'platform' ? 'platform' : 'flared',
                    flare: 0.72,
                    footing: inWater ? SEA_Y + MONUMENTS.footingRise : 0,
                    color: stone,
                    shade: PALETTE.stoneShade,
                    pattern: PATTERN.stone,
                    ink: `p${id}-`,
                    segments: 14
                });
                if (!arcade) return;
                const half = 0.17, thick = 0.16;
                b.with({
                    color: stone,
                    pattern: PATTERN.stone,
                    ink: 'arcade'
                }, ()=>{
                    b.box([
                        -half,
                        length - springDrop,
                        -half
                    ], [
                        half,
                        length,
                        half
                    ], {
                        skip: [
                            'top',
                            'bottom'
                        ]
                    });
                    for (const d of s.arcadeTo ?? []){
                        if (d !== E && d !== S) continue;
                        b.at(d === E ? translation(0, 0, 0) : rotationY(-Math.PI / 2), ()=>profileSlab(b, {
                                u0: half,
                                u1: 1 - half,
                                v0: length - springDrop,
                                v1: length,
                                z0: -thick,
                                z1: thick,
                                openings: [
                                    {
                                        lo: half,
                                        hi: 1 - half,
                                        spring: springDrop - 0.33 - 0.33,
                                        rise: 0.33
                                    }
                                ],
                                segments: 12
                            }));
                    }
                });
            });
        }
        return {
            mesh: b.build(),
            anchors: {}
        };
    }
});
