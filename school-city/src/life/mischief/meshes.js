import { compose, rotationY, rotationZ, scaling, translation } from '../../core/mat4.js';
import { rand } from '../../core/rand.js';
import { airborne, MIST } from '../../gen/airborne.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { ball } from '../../parts/actors/kit.js';
import { DAMAGE_COLORS } from '../../style/damage.js';
import { PALETTE } from '../../style/palette.js';
const GLOW = airborne(PATTERN.glow);
function sheet(b, pts, z, rot) {
    const p3 = pts.map(([x, y])=>[
            x * Math.cos(rot) + z * Math.sin(rot),
            y,
            -x * Math.sin(rot) + z * Math.cos(rot)
        ]);
    b.polygon(p3);
    b.polygon([
        ...p3
    ].reverse());
}
function cluster(look, w, h) {
    const sets = [
        [
            [
                -0.3,
                0.55,
                -0.08
            ],
            [
                -0.04,
                1,
                0.06
            ],
            [
                0.27,
                0.7,
                0.1
            ]
        ],
        [
            [
                -0.28,
                0.72,
                -0.1
            ],
            [
                0.02,
                0.92,
                -0.05
            ],
            [
                0.3,
                0.5,
                0.08
            ]
        ],
        [
            [
                -0.32,
                0.48,
                -0.04
            ],
            [
                -0.1,
                0.8,
                0.02
            ],
            [
                0.14,
                1,
                0.08
            ],
            [
                0.33,
                0.58,
                0.12
            ]
        ]
    ];
    const tips = sets[look % sets.length];
    const out = [];
    const base = -0.08;
    for(let i = 0; i <= 6; i++){
        const a = i / 6 * Math.PI;
        out.push([
            Math.cos(a) * 0.42 * w,
            base - Math.sin(a) * 0.04
        ]);
    }
    const left = -0.42 * w;
    let x = left;
    let y = 0.05;
    for(let t = 0; t < tips.length; t++){
        const [tx0, th, lean] = tips[t];
        const tx = tx0 * w;
        const ty = th * h;
        const cx = (x + tx) / 2 - 0.08 * w, cy = y + (ty - y) * 0.45;
        for(let k = 1; k <= 5; k++){
            const u = k / 5;
            const px = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * cx + u * u * (tx + lean * w * 0.3);
            const py = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * cy + u * u * ty;
            out.push([
                px,
                py
            ]);
        }
        const nx = t + 1 < tips.length ? (tx + tips[t + 1][0] * w) / 2 : 0.42 * w;
        const ny = t + 1 < tips.length ? Math.min(ty, tips[t + 1][1] * h) * 0.42 : 0.05;
        const dx = (tx + nx) / 2 + 0.06 * w, dy = ny + (ty - ny) * 0.55;
        for(let k = 1; k <= 4; k++){
            const u = k / 4;
            out.push([
                (1 - u) * (1 - u) * (tx + lean * w * 0.3) + 2 * (1 - u) * u * dx + u * u * nx,
                (1 - u) * (1 - u) * ty + 2 * (1 - u) * u * dy + u * u * ny
            ]);
        }
        x = nx;
        y = ny;
    }
    let area = 0;
    for(let i = 0; i < out.length; i++){
        const p = out[i], q = out[(i + 1) % out.length];
        area += p[0] * q[1] - q[0] * p[1];
    }
    return area < 0 ? out.reverse() : out;
}
const FLAME_INK = 0x7f1e;
const flames = new Map();
export function flameMesh(look) {
    let m = flames.get(look);
    if (m) return m;
    const b = new MeshBuilder();
    b.setPattern(GLOW).setInkId(FLAME_INK);
    const layer = (color, w, h, z, l)=>{
        b.setColor(color);
        b.polygon(cluster(l, w, h).map(([x, y])=>[
                x,
                y,
                z
            ]));
    };
    layer(DAMAGE_COLORS.flameDeep, 1, 1, 0, look);
    layer(DAMAGE_COLORS.flameRoot, 0.82, 0.8, 0.012, look + 1);
    layer(DAMAGE_COLORS.flameMid, 0.62, 0.58, 0.024, look + 2);
    layer(DAMAGE_COLORS.flameTip, 0.4, 0.34, 0.036, look);
    flames.set(look, m = b.build());
    return m;
}
let windowGlow = null;
export function windowGlowMesh() {
    if (windowGlow) return windowGlow;
    const b = new MeshBuilder({
        ink: 'window-glow'
    });
    b.setPattern(PATTERN.glow).setInk('glow').setColor(DAMAGE_COLORS.flameRoot);
    b.polygon([
        [
            -0.5,
            -0.5,
            0
        ],
        [
            0.5,
            -0.5,
            0
        ],
        [
            0.5,
            0.5,
            0
        ],
        [
            -0.5,
            0.5,
            0
        ]
    ]);
    b.setColor(DAMAGE_COLORS.flameMid);
    b.polygon([
        [
            -0.3,
            -0.5,
            0.004
        ],
        [
            0.32,
            -0.5,
            0.004
        ],
        [
            0.2,
            0.15,
            0.004
        ],
        [
            0.02,
            0.38,
            0.004
        ],
        [
            -0.18,
            0.1,
            0.004
        ]
    ]);
    return windowGlow = b.build();
}
let spark = null;
export function sparkMesh() {
    if (spark) return spark;
    const b = new MeshBuilder({
        ink: 'spark'
    });
    b.setColor(DAMAGE_COLORS.flameTip).setPattern(GLOW).setInk('spark');
    const d = [
        [
            0,
            -0.5
        ],
        [
            0.35,
            0
        ],
        [
            0,
            0.5
        ],
        [
            -0.35,
            0
        ]
    ];
    sheet(b, d, 0, 0);
    sheet(b, d, 0, Math.PI / 2);
    return spark = b.build();
}
let ember = null;
export function emberMesh() {
    if (ember) return ember;
    const b = new MeshBuilder({
        ink: 'embers'
    });
    b.setColor(DAMAGE_COLORS.ember).setPattern(PATTERN.glow).setInk('embers');
    const specks = [
        [
            -0.22,
            -0.1,
            0.09
        ],
        [
            0.12,
            -0.2,
            0.07
        ],
        [
            0.2,
            0.15,
            0.1
        ],
        [
            -0.05,
            0.22,
            0.06
        ],
        [
            -0.25,
            0.2,
            0.05
        ],
        [
            0.02,
            0.0,
            0.08
        ]
    ];
    for (const [x, z, r] of specks){
        const pts = [];
        for(let i = 0; i < 6; i++){
            const a = i / 6 * Math.PI * 2;
            pts.push([
                x + Math.cos(a) * r,
                0,
                z - Math.sin(a) * r
            ]);
        }
        b.polygon(pts);
    }
    return ember = b.build();
}
export const SMOKE_INK = 0x5a0e;
export const DUST_INK = 0x5a0f;
function cloudNormals(m, tilt = 0.18) {
    const n = m.normal;
    for(let i = 0; i < n.length; i += 3){
        const px = m.position[i], py = m.position[i + 1], pz = m.position[i + 2];
        const l = Math.hypot(px, py, pz) || 1;
        const x = px / l * tilt, y = 1 + py / l * tilt * 0.5, z = pz / l * tilt;
        const k = Math.hypot(x, y, z);
        n[i] = x / k;
        n[i + 1] = y / k;
        n[i + 2] = z / k;
    }
    return m;
}
function cloudPuff(b, look) {
    const a = look % 3 * 2.1 + 0.3;
    ball(b, 0, 0, 0, 0.42, 0.38, 0.42, 12, 6);
    ball(b, Math.cos(a) * 0.24, 0.07, Math.sin(a) * 0.24, 0.3, 0.28, 0.3, 10, 5);
    ball(b, -Math.cos(a) * 0.2, 0.11, -Math.sin(a) * 0.22, 0.26, 0.24, 0.26, 10, 5);
}
const smokes = new Map();
export function smokeMesh(mist, look, shade = 0) {
    const k = `${mist}${look % 3}${shade}`;
    let m = smokes.get(k);
    if (m) return m;
    const b = new MeshBuilder();
    if (mist) b.setColor(DAMAGE_COLORS.smokePale).setPattern(MIST).setInk('mist');
    else b.setColor([
        DAMAGE_COLORS.smokeDark,
        DAMAGE_COLORS.smokeMid,
        DAMAGE_COLORS.smokeLight
    ][shade] ?? DAMAGE_COLORS.smokeDark).setPattern(airborne(PATTERN.none)).setInkId(SMOKE_INK);
    cloudPuff(b, look);
    smokes.set(k, m = cloudNormals(b.build()));
    return m;
}
const dusts = new Map();
export function dustMesh(look) {
    let m = dusts.get(look % 3);
    if (m) return m;
    const b = new MeshBuilder();
    b.setColor(DAMAGE_COLORS.dust).setPattern(airborne(PATTERN.none)).setInkId(DUST_INK);
    cloudPuff(b, look);
    dusts.set(look % 3, m = cloudNormals(b.build(), 0.22));
    return m;
}
let bomb = null;
export function bombMesh() {
    if (bomb) return bomb;
    const b = new MeshBuilder({
        ink: 'bomb'
    });
    b.setColor(PALETTE.metal).setPattern(PATTERN.metal).setInk('ball');
    ball(b, 0, 0.2, 0, 0.2, 0.2, 0.2, 14, 8);
    b.setColor(PALETTE.metal).setPattern(PATTERN.none).setInk('cap');
    b.at(translation(0, 0.37, 0), ()=>b.lathe([
            [
                0.06,
                0
            ],
            [
                0.065,
                0.06
            ],
            [
                0,
                0.065
            ]
        ], {
            segments: 8
        }));
    b.setColor(PALETTE.white).setPattern(PATTERN.none).setInk('shine');
    ball(b, -0.08, 0.3, 0.12, 0.035, 0.05, 0.02, 6, 3);
    b.setColor(DAMAGE_COLORS.rope).setInk('fuse');
    const pts = [];
    for(let i = 0; i <= 6; i++){
        const t = i / 6;
        pts.push([
            Math.sin(t * 2.6) * 0.07,
            0.43 + t * 0.14,
            Math.cos(t * 2.6) * 0.03 - 0.03
        ]);
    }
    for(let i = 0; i + 1 < pts.length; i++){
        const p = pts[i], q = pts[i + 1];
        b.boxAt([
            (p[0] + q[0]) / 2,
            Math.min(p[1], q[1]),
            (p[2] + q[2]) / 2
        ], [
            0.022,
            Math.abs(q[1] - p[1]) + 0.01,
            0.022
        ]);
    }
    return bomb = b.build();
}
export const FUSE_TIP = [
    Math.sin(2.6) * 0.07,
    0.58,
    Math.cos(2.6) * 0.03 - 0.03
];
let spout = null;
export function spoutMesh() {
    if (spout) return spout;
    const b = new MeshBuilder({
        ink: 'spout'
    });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInk('column');
    b.lathe([
        [
            0.32,
            0
        ],
        [
            0.2,
            0.3
        ],
        [
            0.14,
            0.8
        ],
        [
            0.22,
            0.95
        ],
        [
            0,
            1
        ]
    ], {
        segments: 12
    });
    b.setInk('crown');
    for(let i = 0; i < 6; i++){
        const a = i / 6 * Math.PI * 2;
        b.at(compose(rotationY(a), translation(0.22, 0.9, 0), scaling(0.08, 0.16, 0.08)), ()=>b.lathe([
                [
                    0.6,
                    0
                ],
                [
                    0.9,
                    0.5
                ],
                [
                    0,
                    1
                ]
            ], {
                segments: 6
            }));
    }
    return spout = b.build();
}
let warm = null;
export function firelightMesh() {
    if (warm) return warm;
    const b = new MeshBuilder({
        ink: 'firelight'
    });
    b.setColor(DAMAGE_COLORS.flameMid).setPattern(MIST).setInk('firelight');
    for (const r of [
        1,
        0.8,
        0.62,
        0.45,
        0.3
    ])ball(b, 0, 0, 0, r, r * 0.75, r, 14, 7);
    return warm = b.build();
}
const sails = new Map();
export function fallenSailsMesh(burnt) {
    let m = sails.get(burnt);
    if (m) return m;
    const b = new MeshBuilder({
        ink: `fallen-sails${burnt}`
    });
    const wood = burnt ? DAMAGE_COLORS.char : PALETTE.wood;
    b.setColor(wood).setPattern(PATTERN.planks).setInk('arms');
    for(let k = 0; k < 4; k++){
        const a = k / 4 * Math.PI * 2 + 0.3;
        const c = Math.cos(a), s = Math.sin(a);
        const arm = (x0, y0, x1, y1, w)=>{
            const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
            const nx = -dy / l * w, ny = dx / l * w;
            b.polygon([
                [
                    x0 + nx,
                    y0 + ny,
                    0.02
                ],
                [
                    x0 - nx,
                    y0 - ny,
                    0.02
                ],
                [
                    x1 - nx,
                    y1 - ny,
                    0.02
                ],
                [
                    x1 + nx,
                    y1 + ny,
                    0.02
                ]
            ]);
            b.polygon([
                [
                    x1 + nx,
                    y1 + ny,
                    -0.02
                ],
                [
                    x1 - nx,
                    y1 - ny,
                    -0.02
                ],
                [
                    x0 - nx,
                    y0 - ny,
                    -0.02
                ],
                [
                    x0 + nx,
                    y0 + ny,
                    -0.02
                ]
            ]);
        };
        arm(0, 0, c * 0.72, s * 0.72, 0.022);
        for(let i = 1; i <= 4; i++){
            const r = 0.18 + i * 0.12;
            const len = burnt && i % 2 === 0 ? 0.06 : 0.14;
            arm(c * r, s * r, c * r - s * len, s * r + c * len, 0.01);
        }
        if (!burnt) {
            b.setColor(PALETTE.white).setPattern(PATTERN.cloth).setInk(`cloth${k}`);
            const p0 = [
                c * 0.2,
                s * 0.2,
                0.025
            ], p1 = [
                c * 0.68,
                s * 0.68,
                0.025
            ];
            const p2 = [
                c * 0.68 - s * 0.13,
                s * 0.68 + c * 0.13,
                0.025
            ], p3 = [
                c * 0.2 - s * 0.13,
                s * 0.2 + c * 0.13,
                0.025
            ];
            b.polygon([
                p0,
                p1,
                p2,
                p3
            ]);
            b.polygon([
                [
                    p3[0],
                    p3[1],
                    -0.025
                ],
                [
                    p2[0],
                    p2[1],
                    -0.025
                ],
                [
                    p1[0],
                    p1[1],
                    -0.025
                ],
                [
                    p0[0],
                    p0[1],
                    -0.025
                ]
            ]);
            b.setColor(wood).setPattern(PATTERN.planks).setInk('arms');
        }
    }
    b.setColor(PALETTE.metal).setPattern(PATTERN.none).setInk('hub');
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
        -0.05,
        1
    ], ()=>b.lathe([
            [
                0.07,
                0
            ],
            [
                0.07,
                0.1
            ]
        ], {
            segments: 8,
            capTop: true,
            capBottom: true
        }));
    sails.set(burnt, m = b.build());
    return m;
}
let fireball = null;
export function fireballMesh() {
    if (fireball) return fireball;
    const b = new MeshBuilder();
    b.setColor(DAMAGE_COLORS.flameRoot).setPattern(GLOW).setInkId(0x5a10);
    ball(b, 0, 0, 0, 1, 0.92, 1, 14, 8);
    b.setColor(DAMAGE_COLORS.flameTip).setInkId(0x5a10);
    ball(b, 0.15, 0.1, 0.35, 0.68, 0.62, 0.68, 12, 6);
    return fireball = b.build();
}
let casing = null;
export function nukeCasingMesh() {
    if (casing) return casing;
    const b = new MeshBuilder({
        ink: 'nuke'
    });
    const drab = '#7b8063';
    b.setColor(drab).setPattern(PATTERN.metal).setInk('body');
    b.lathe([
        [
            0,
            0
        ],
        [
            0.12,
            0.03
        ],
        [
            0.2,
            0.11
        ],
        [
            0.25,
            0.24
        ],
        [
            0.26,
            0.62
        ],
        [
            0.24,
            0.78
        ],
        [
            0.15,
            0.98
        ],
        [
            0.08,
            1.04
        ]
    ], {
        segments: 16
    });
    b.setColor(PALETTE.yellow).setPattern(PATTERN.none).setInk('band');
    b.at(translation(0, 0.13, 0), ()=>b.lathe([
            [
                0.215,
                0
            ],
            [
                0.235,
                0.09
            ]
        ], {
            segments: 16
        }));
    for(let i = 0; i < 3; i++){
        b.setColor(i % 2 ? PALETTE.ink : PALETTE.yellow).setInk(`stripe${i}`);
        b.at(translation(0, 0.42 + i * 0.05, 0), ()=>b.lathe([
                [
                    0.263,
                    0
                ],
                [
                    0.263,
                    0.05
                ]
            ], {
                segments: 16
            }));
    }
    b.setColor(drab).setPattern(PATTERN.metal).setInk('fins');
    for(let k = 0; k < 4; k++){
        b.at(rotationY(k * Math.PI / 2), ()=>{
            b.polygon([
                [
                    0.06,
                    0.82,
                    0.012
                ],
                [
                    0.36,
                    0.98,
                    0.012
                ],
                [
                    0.36,
                    1.3,
                    0.012
                ],
                [
                    0.06,
                    1.2,
                    0.012
                ]
            ]);
            b.polygon([
                [
                    0.06,
                    1.2,
                    -0.012
                ],
                [
                    0.36,
                    1.3,
                    -0.012
                ],
                [
                    0.36,
                    0.98,
                    -0.012
                ],
                [
                    0.06,
                    0.82,
                    -0.012
                ]
            ]);
        });
    }
    b.setColor(PALETTE.metal).setPattern(PATTERN.none).setInk('ring');
    b.at(translation(0, 1.16, 0), ()=>{
        b.lathe([
            [
                0.36,
                0
            ],
            [
                0.36,
                0.1
            ]
        ], {
            segments: 16
        });
        b.lathe([
            [
                0.33,
                0.1
            ],
            [
                0.33,
                0
            ]
        ], {
            segments: 16
        });
    });
    return casing = b.build();
}
export const FIRE_INK = 0x5a11;
const FIRE_TONES = [
    '#b8352b',
    '#f06a32',
    '#ffb648',
    '#fff1b8'
];
const fireLobes = new Map();
export function fireLobeMesh(look, tone) {
    const k = `${look % 3}${tone}`;
    let m = fireLobes.get(k);
    if (m) return m;
    const b = new MeshBuilder();
    b.setColor(FIRE_TONES[tone] ?? FIRE_TONES[1]).setPattern(airborne(PATTERN.glow)).setInkId(FIRE_INK);
    cloudPuff(b, look);
    fireLobes.set(k, m = cloudNormals(b.build()));
    return m;
}
let shockRing = null;
export const ARCS = 24;
export function shockRingMesh() {
    if (shockRing) return shockRing;
    const b = new MeshBuilder({
        ink: 'shock'
    });
    b.setColor('#fffbe6').setPattern(airborne(PATTERN.glow)).setInk('ring');
    const n = 4;
    for(let i = 0; i < n; i++){
        const a0 = i / n / ARCS * Math.PI * 2, a1 = (i + 1) / n / ARCS * Math.PI * 2;
        b.quad([
            Math.cos(a0) * 0.94,
            0,
            Math.sin(a0) * 0.94
        ], [
            Math.cos(a1) * 0.94,
            0,
            Math.sin(a1) * 0.94
        ], [
            Math.cos(a1),
            0,
            Math.sin(a1)
        ], [
            Math.cos(a0),
            0,
            Math.sin(a0)
        ]);
    }
    return shockRing = b.build();
}
const walls = new Map();
export function dustWallMesh(kind, look) {
    const k = `${kind}${look % 3}`;
    let m = walls.get(k);
    if (m) return m;
    const b = new MeshBuilder();
    if (kind === 'mist') b.setColor(DAMAGE_COLORS.smokePale).setPattern(MIST).setInk('mist');
    else if (kind === 'spray') b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInkId(DUST_INK);
    else b.setColor(DAMAGE_COLORS.dust).setPattern(airborne(PATTERN.none)).setInkId(DUST_INK);
    const n = 5;
    for(let i = 0; i < n; i++){
        const j = i + look % 3 * n;
        const a = (i + 0.5) / n / ARCS * Math.PI * 2;
        const k2 = (Math.sin(j * 2.3) + Math.sin(j * 0.7 + 1)) * 0.25;
        const h = 0.38 + 0.18 * k2;
        const rr = 0.985 + 0.012 * Math.sin(j * 1.7);
        ball(b, Math.cos(a) * rr, h * 0.4, Math.sin(a) * rr, 0.07 + 0.015 * Math.sin(j), h, 0.07, 8, 4);
    }
    walls.set(k, m = kind === 'mist' ? b.build() : cloudNormals(b.build(), 0.22));
    return m;
}
let shockBand = null;
export function shockBandMesh() {
    if (shockBand) return shockBand;
    const b = new MeshBuilder({
        ink: 'shock-band'
    });
    b.setColor(PALETTE.white).setPattern(MIST).setInk('band');
    b.lathe([
        [
            1,
            0
        ],
        [
            1,
            0.5
        ],
        [
            0.97,
            1
        ]
    ], {
        segments: 48
    });
    b.lathe([
        [
            0.97,
            1
        ],
        [
            1,
            0.5
        ],
        [
            1,
            0
        ]
    ], {
        segments: 48
    });
    return shockBand = b.build();
}
let core = null;
export function nukeCoreMesh() {
    if (core) return core;
    const b = new MeshBuilder({
        ink: 'nuke-core'
    });
    b.setColor('#fffdf2').setPattern(airborne(PATTERN.glow)).setInk('core');
    ball(b, 0, 0, 0, 1, 1, 1, 14, 8);
    return core = b.build();
}
let spray = null;
export function sprayMesh() {
    if (spray) return spray;
    const b = new MeshBuilder();
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.foam)).setInkId(DUST_INK);
    cloudPuff(b, 1);
    return spray = cloudNormals(b.build(), 0.22);
}
let ash = null;
export function ashMesh() {
    if (ash) return ash;
    const b = new MeshBuilder({
        ink: 'ash'
    });
    b.setColor('#6f6964').setPattern(airborne(PATTERN.none)).setInk('ash');
    const d = [
        [
            0,
            -0.5
        ],
        [
            0.4,
            0
        ],
        [
            0,
            0.5
        ],
        [
            -0.4,
            0
        ]
    ];
    sheet(b, d, 0, 0);
    sheet(b, d, 0, Math.PI / 2);
    return ash = b.build();
}
export const STORM_INK = 0x5a12;
const STORM_SHADES = [
    '#9a9fb0',
    '#6c7287',
    '#474c61'
];
const storms = new Map();
export function stormPuffMesh(look, shade, mist = false) {
    const k = `${look % 3}${shade}${mist}`;
    let m = storms.get(k);
    if (m) return m;
    const b = new MeshBuilder();
    if (mist) b.setColor('#8d92a3').setPattern(MIST).setInk('storm-mist');
    else b.setColor(STORM_SHADES[shade] ?? STORM_SHADES[2]).setPattern(airborne(PATTERN.none)).setInkId(STORM_INK);
    cloudPuff(b, look);
    storms.set(k, m = mist ? b.build() : cloudNormals(b.build(), 0.3));
    return m;
}
const bolts = new Map();
export function boltMesh(look) {
    const l = look % 3;
    let m = bolts.get(l);
    if (m) return m;
    const b = new MeshBuilder({
        ink: `bolt${l}`
    });
    b.setColor('#fffbe0').setPattern(GLOW).setInk('bolt');
    const seed = 0xb017 + l * 31;
    const n = 7;
    const pts = [
        [
            0,
            1
        ]
    ];
    for(let i = 1; i < n; i++){
        const y = 1 - i / n + (rand(seed, 'y', i) - 0.5) * 0.05;
        pts.push([
            (i % 2 ? 1 : -1) * (0.08 + rand(seed, 'x', i) * 0.12),
            y
        ]);
    }
    pts.push([
        0,
        0
    ]);
    const ribbon = (line, w0, w1)=>{
        for(let i = 0; i + 1 < line.length; i++){
            const [x0, y0] = line[i], [x1, y1] = line[i + 1];
            const t0 = i / (line.length - 1), t1 = (i + 1) / (line.length - 1);
            const a = w0 + (w1 - w0) * t0, c = w0 + (w1 - w0) * t1;
            sheet(b, [
                [
                    x0 - a,
                    y0
                ],
                [
                    x1 - c,
                    y1
                ],
                [
                    x1 + c,
                    y1
                ],
                [
                    x0 + a,
                    y0
                ]
            ], 0, 0);
        }
    };
    ribbon(pts, 0.07, 0.025);
    const [fx, fy] = pts[3];
    const s = fx > 0 ? 1 : -1;
    ribbon([
        [
            fx,
            fy
        ],
        [
            fx + s * 0.16,
            fy - 0.1
        ],
        [
            fx + s * 0.12,
            fy - 0.2
        ]
    ], 0.035, 0.012);
    m = b.build();
    bolts.set(l, m);
    return m;
}
let strikeFlash = null;
export function strikeFlashMesh() {
    if (strikeFlash) return strikeFlash;
    const b = new MeshBuilder({
        ink: 'strike-flash'
    });
    b.setColor('#ffffff').setPattern(GLOW).setInk('flash');
    ball(b, 0, 0, 0, 0.45, 0.45, 0.45, 10, 6);
    for(let i = 0; i < 6; i++)sheet(b, [
        [
            -0.08,
            0
        ],
        [
            0,
            1
        ],
        [
            0.08,
            0
        ]
    ], 0, i / 6 * Math.PI * 2);
    for(let i = 0; i < 6; i++)sheet(b, [
        [
            -0.08,
            0
        ],
        [
            0,
            -0.8
        ],
        [
            0.08,
            0
        ]
    ], 0, i / 6 * Math.PI * 2 + 0.5);
    return strikeFlash = b.build();
}
let boltLight = null;
export function boltLightMesh() {
    if (boltLight) return boltLight;
    const b = new MeshBuilder({
        ink: 'bolt-light'
    });
    b.setColor('#e8eeff').setPattern(MIST).setInk('bolt-light');
    for (const r of [
        1,
        0.86,
        0.72,
        0.58,
        0.44,
        0.3
    ])ball(b, 0, 0, 0, r, r * 0.7, r, 14, 7);
    return boltLight = b.build();
}
const wrecks = new Map();
export function wreckPieceMesh(kind) {
    const k = kind % 5;
    let m = wrecks.get(k);
    if (m) return m;
    const b = new MeshBuilder({
        ink: `wreck${k}`
    });
    const wood = PALETTE.wood, dark = DAMAGE_COLORS.char;
    if (k === 0) b.setColor(wood).setPattern(PATTERN.planks).setInk('plank').box([
        -0.32,
        -0.02,
        -0.06
    ], [
        0.32,
        0.04,
        0.06
    ]);
    else if (k === 1) {
        b.setColor(wood).setPattern(PATTERN.planks).setInk('timbers');
        b.box([
            -0.26,
            -0.03,
            -0.14
        ], [
            0.26,
            0.03,
            -0.04
        ]);
        b.box([
            -0.22,
            -0.03,
            0.02
        ], [
            0.3,
            0.03,
            0.12
        ]);
        b.setColor(dark).setInk('cross').box([
            -0.05,
            0.03,
            -0.18
        ], [
            0.05,
            0.07,
            0.16
        ]);
    } else if (k === 2) {
        b.setColor('#9a6a3e').setPattern(PATTERN.planks).setInk('barrel');
        b.at(rotationZ(Math.PI / 2), ()=>b.lathe([
                [
                    0.09,
                    -0.15
                ],
                [
                    0.11,
                    0
                ],
                [
                    0.09,
                    0.15
                ]
            ], {
                segments: 10,
                capTop: true,
                capBottom: true
            }));
        b.setColor(PALETTE.metal).setPattern(PATTERN.none).setInk('hoops');
        for (const x of [
            -0.09,
            0.09
        ])b.at(compose(translation(x, 0, 0), rotationZ(Math.PI / 2)), ()=>b.lathe([
                [
                    0.112,
                    -0.012
                ],
                [
                    0.112,
                    0.012
                ]
            ], {
                segments: 10
            }));
    } else if (k === 3) {
        b.setColor(wood).setPattern(PATTERN.none).setInk('spar');
        b.at(rotationZ(Math.PI / 2), ()=>b.lathe([
                [
                    0.04,
                    -0.7
                ],
                [
                    0.035,
                    0.7
                ]
            ], {
                segments: 7,
                capTop: true,
                capBottom: true
            }));
        b.setColor('#efe6d2').setInk('rag');
        sheet(b, [
            [
                -0.3,
                0.02
            ],
            [
                0.25,
                0.02
            ],
            [
                0.1,
                0.32
            ],
            [
                -0.2,
                0.22
            ]
        ], 0, Math.PI / 2 - 0.2);
    } else {
        b.setColor(RAMPS_WOOD_DARK).setPattern(PATTERN.planks).setInk('hatch').box([
            -0.2,
            -0.02,
            -0.15
        ], [
            0.2,
            0.04,
            0.15
        ]);
    }
    m = b.build();
    wrecks.set(k, m);
    return m;
}
const RAMPS_WOOD_DARK = '#7a5434';
const SWIM_SKIN = [
    '#f6d2b4',
    '#eebd97',
    '#d9a078',
    '#b97f58',
    '#8f5f44'
];
const SWIM_SHIRT = [
    '#e8e2d4',
    '#4f6fa8',
    '#b5473c',
    '#e3b04b',
    '#5f8a5a',
    '#7d5a8c'
];
const SWIM_HAIR = [
    '#3b2a20',
    '#6b4a2e',
    '#d9b56a',
    '#1f1b18',
    '#8a3b22'
];
const swimmers = new Map();
export function swimmerMesh(look, stroke) {
    const k = `${look}:${stroke & 1}`;
    let m = swimmers.get(k);
    if (m) return m;
    const b = new MeshBuilder({
        ink: `swimmer${look}`
    });
    const skin = SWIM_SKIN[look % SWIM_SKIN.length], shirt = SWIM_SHIRT[(look >> 1) % SWIM_SHIRT.length], hair = SWIM_HAIR[(look >> 2) % SWIM_HAIR.length];
    b.setColor(shirt).setPattern(PATTERN.none).setInk('shoulders');
    ball(b, 0, 0.0, 0, 0.085, 0.05, 0.06, 10, 5);
    b.setColor(skin).setInk('head');
    ball(b, 0, 0.1, 0.01, 0.052, 0.058, 0.052, 10, 6);
    b.setColor(hair).setInk('hair');
    ball(b, 0, 0.13, -0.004, 0.054, 0.04, 0.052, 10, 4);
    b.setColor(shirt).setInk('arm');
    const side = stroke & 1 ? 1 : -1;
    b.at(compose(translation(side * 0.075, 0.02, 0.03), rotationY(0)), ()=>b.box([
            -0.02,
            -0.02,
            0
        ], [
            0.02,
            0.02,
            0.13
        ]));
    b.setColor(skin).setInk('hand');
    ball(b, side * 0.075, 0.02, 0.17, 0.022, 0.018, 0.026, 6, 3);
    m = b.build();
    swimmers.set(k, m);
    return m;
}
