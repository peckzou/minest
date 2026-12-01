import { rand } from '../../core/rand.js';
import { parseColor } from '../../gen/mesh.js';
export const rngOf = (seed)=>(...parts)=>rand(seed, ...parts);
const clamp255 = (v)=>Math.max(0, Math.min(255, Math.round(v)));
export function vary(c, r, amount = 1) {
    const [cr, cg, cb] = parseColor(c);
    const light = 1 + (r - 0.5) * 0.12 * amount;
    const warm = (r * 7.31 % 1 - 0.5) * 10 * amount;
    return [
        clamp255(cr * light + warm),
        clamp255(cg * light),
        clamp255(cb * light - warm)
    ];
}
export function mixColor(a, b, t) {
    const [ar, ag, ab] = parseColor(a);
    const [br, bg, bb] = parseColor(b);
    return [
        clamp255(ar + (br - ar) * t),
        clamp255(ag + (bg - ag) * t),
        clamp255(ab + (bb - ab) * t)
    ];
}
function unit(x, y, z) {
    const len = Math.hypot(x, y, z) || 1;
    return [
        x / len,
        y / len,
        z / len
    ];
}
const SUN_GROUND = Math.hypot(0.35, 0.6);
export const SUN = [
    0.35 / SUN_GROUND,
    0.6 / SUN_GROUND
];
const SUN_ELEVATION = Math.atan2(1, SUN_GROUND);
const tipped = (degrees)=>{
    const e = SUN_ELEVATION - degrees * Math.PI / 180;
    return [
        Math.cos(e) * SUN[0],
        Math.sin(e),
        Math.cos(e) * SUN[1]
    ];
};
export const SHADE_SIDE = [
    0.37,
    -0.93
];
export const TONE = {
    lit: tipped(38.5),
    mid: tipped(46),
    shade: tipped(71),
    up: [
        0,
        1,
        0
    ]
};
export function toneAt(t) {
    return tipped(38.5 + 32.5 * Math.max(0, Math.min(1, t)));
}
export function lump(b, cx, cy, cz, rx, ry = rx, rz = rx, opts = {}) {
    const seg = Math.max(3, opts.seg ?? 8);
    const rings = Math.max(2, opts.rings ?? 5);
    const twist = opts.twist ?? 0;
    const fixed = Array.isArray(opts.normal) ? opts.normal : null;
    const fn = typeof opts.normal === 'function' ? opts.normal : null;
    const dir = (i, j)=>{
        const a = i / rings * Math.PI;
        const t = twist + j / seg * Math.PI * 2;
        const s = i === 0 || i === rings ? 0 : Math.sin(a);
        return [
            s * Math.cos(t),
            -Math.cos(a),
            s * Math.sin(t)
        ];
    };
    const pos = (u)=>[
            cx + u[0] * rx,
            cy + u[1] * ry,
            cz + u[2] * rz
        ];
    const nor = (u)=>fixed ? fixed : fn ? fn(u[0], u[1], u[2]) : unit(u[0] / rx, u[1] / ry, u[2] / rz);
    const face = opts.facing;
    const cut = opts.cut ?? -0.25;
    for(let i = 0; i < rings; i++){
        for(let j = 0; j < seg; j++){
            const a = dir(i, j + 1), bb = dir(i, j), c = dir(i + 1, j), d = dir(i + 1, j + 1);
            if (face) {
                const m = unit(a[0] + bb[0] + c[0] + d[0], a[1] + bb[1] + c[1] + d[1], a[2] + bb[2] + c[2] + d[2]);
                if (m[0] * face[0] + m[1] * face[1] + m[2] * face[2] < cut) continue;
            }
            if (i === 0) b.tri(pos(a), pos(c), pos(d), {
                normals: [
                    nor(a),
                    nor(c),
                    nor(d)
                ]
            });
            else if (i === rings - 1) b.tri(pos(a), pos(bb), pos(c), {
                normals: [
                    nor(a),
                    nor(bb),
                    nor(c)
                ]
            });
            else b.quad(pos(a), pos(bb), pos(c), pos(d), {
                normals: [
                    nor(a),
                    nor(bb),
                    nor(c),
                    nor(d)
                ]
            });
        }
    }
}
export function mound(b, cx, cy, cz, rx, ry = rx, rz = rx, opts = {}) {
    const seg = Math.max(3, opts.seg ?? 8);
    const rings = Math.max(1, opts.rings ?? 3);
    const twist = opts.twist ?? 0;
    const fixed = Array.isArray(opts.normal) ? opts.normal : null;
    const fn = typeof opts.normal === 'function' ? opts.normal : null;
    const dir = (i, j)=>{
        const a = i / rings * Math.PI * 0.5;
        const t = twist + j / seg * Math.PI * 2;
        const s = i === rings ? 0 : Math.cos(a);
        return [
            s * Math.cos(t),
            Math.sin(a),
            s * Math.sin(t)
        ];
    };
    const pos = (u)=>[
            cx + u[0] * rx,
            cy + u[1] * ry,
            cz + u[2] * rz
        ];
    const nor = (u)=>fixed ? fixed : fn ? fn(u[0], u[1], u[2]) : unit(u[0] / rx, u[1] / ry + 0.001, u[2] / rz);
    for(let i = 0; i < rings; i++){
        for(let j = 0; j < seg; j++){
            const a = dir(i, j + 1), bb = dir(i, j), c = dir(i + 1, j), d = dir(i + 1, j + 1);
            if (i === rings - 1) b.tri(pos(a), pos(bb), pos(c), {
                normals: [
                    nor(a),
                    nor(bb),
                    nor(c)
                ]
            });
            else b.quad(pos(a), pos(bb), pos(c), pos(d), {
                normals: [
                    nor(a),
                    nor(bb),
                    nor(c),
                    nor(d)
                ]
            });
        }
    }
}
export function dab(b, x, y, z, r, normal = TONE.up, sides = 5, rise = r * 0.6) {
    const n = [
        normal,
        normal,
        normal
    ];
    for(let j = 0; j < sides; j++){
        const t0 = j / sides * Math.PI * 2, t1 = (j + 1) / sides * Math.PI * 2;
        b.tri([
            x,
            y + rise,
            z
        ], [
            x + r * Math.cos(t1),
            y,
            z + r * Math.sin(t1)
        ], [
            x + r * Math.cos(t0),
            y,
            z + r * Math.sin(t0)
        ], {
            normals: n
        });
    }
}
function basis(ax, ay, az) {
    const ref = Math.abs(ay) > 0.9 ? [
        1,
        0,
        0
    ] : [
        0,
        1,
        0
    ];
    const u = unit(ay * ref[2] - az * ref[1], az * ref[0] - ax * ref[2], ax * ref[1] - ay * ref[0]);
    const v = unit(ay * u[2] - az * u[1], az * u[0] - ax * u[2], ax * u[1] - ay * u[0]);
    return [
        u,
        v
    ];
}
export function tube(b, points, radii, opts = {}) {
    const seg = Math.max(3, opts.seg ?? 6);
    const n = points.length;
    if (n < 2) return;
    const radius = (i)=>typeof radii === 'number' ? radii : radii[Math.min(i, radii.length - 1)];
    const rings = [];
    const normals = [];
    const first = points[0], last = points[n - 1];
    const [u, v] = basis(...unit(last[0] - first[0], last[1] - first[1], last[2] - first[2]));
    for(let i = 0; i < n; i++){
        const p = points[i], r = radius(i);
        const ring = [], nor = [];
        for(let j = 0; j < seg; j++){
            const t = j / seg * Math.PI * 2;
            const dx = u[0] * Math.cos(t) + v[0] * Math.sin(t), dy = u[1] * Math.cos(t) + v[1] * Math.sin(t), dz = u[2] * Math.cos(t) + v[2] * Math.sin(t);
            ring.push([
                p[0] + dx * r,
                p[1] + dy * r,
                p[2] + dz * r
            ]);
            nor.push(opts.normal ?? [
                dx,
                dy,
                dz
            ]);
        }
        rings.push(ring);
        normals.push(nor);
    }
    const ax = unit(last[0] - first[0], last[1] - first[1], last[2] - first[2]);
    const hand = (u[1] * v[2] - u[2] * v[1]) * ax[0] + (u[2] * v[0] - u[0] * v[2]) * ax[1] + (u[0] * v[1] - u[1] * v[0]) * ax[2];
    for(let i = 0; i + 1 < n; i++){
        for(let j = 0; j < seg; j++){
            const k = (j + 1) % seg;
            const a = rings[i][j], bq = rings[i][k], c = rings[i + 1][k], d = rings[i + 1][j];
            const na = normals[i][j], nb = normals[i][k], nc = normals[i + 1][k], nd = normals[i + 1][j];
            if (hand > 0) b.quad(a, bq, c, d, {
                normals: [
                    na,
                    nb,
                    nc,
                    nd
                ]
            });
            else b.quad(bq, a, d, c, {
                normals: [
                    nb,
                    na,
                    nd,
                    nc
                ]
            });
        }
    }
    const cap = (i, outward)=>{
        const p = points[i];
        const nn = opts.normal ?? [
            ax[0] * outward,
            ax[1] * outward,
            ax[2] * outward
        ];
        for(let j = 0; j < seg; j++){
            const k = (j + 1) % seg;
            const a = rings[i][j], c = rings[i][k];
            if (hand * outward < 0) b.tri(p, a, c, {
                normals: [
                    nn,
                    nn,
                    nn
                ]
            });
            else b.tri(p, c, a, {
                normals: [
                    nn,
                    nn,
                    nn
                ]
            });
        }
    };
    if (opts.capEnd && radius(n - 1) > 0) cap(n - 1, 1);
    if (opts.capStart && radius(0) > 0) cap(0, -1);
}
export function blade(b, points, halfWidths, up = [
    0,
    1,
    0
], normal, underNormal = normal) {
    const n = points.length;
    if (n < 2) return;
    const left = [], right = [];
    for(let i = 0; i < n; i++){
        const p = points[i];
        const q = points[Math.min(i + 1, n - 1)], o = points[Math.max(i - 1, 0)];
        const t = unit(q[0] - o[0], q[1] - o[1], q[2] - o[2]);
        const s = unit(t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]);
        const w = halfWidths[Math.min(i, halfWidths.length - 1)];
        left.push([
            p[0] - s[0] * w,
            p[1] - s[1] * w,
            p[2] - s[2] * w
        ]);
        right.push([
            p[0] + s[0] * w,
            p[1] + s[1] * w,
            p[2] + s[2] * w
        ]);
    }
    const lift = 0.008;
    const under = (p)=>[
            p[0] - up[0] * lift,
            p[1] - up[1] * lift,
            p[2] - up[2] * lift
        ];
    for(let i = 0; i + 1 < n; i++){
        const a = left[i], c = right[i], d = right[i + 1], e = left[i + 1];
        const opts = normal ? {
            normals: [
                normal,
                normal,
                normal,
                normal
            ]
        } : undefined;
        const uopts = underNormal ? {
            normals: [
                underNormal,
                underNormal,
                underNormal,
                underNormal
            ]
        } : undefined;
        const facing = ((c[1] - a[1]) * (e[2] - a[2]) - (c[2] - a[2]) * (e[1] - a[1])) * up[0] + ((c[2] - a[2]) * (e[0] - a[0]) - (c[0] - a[0]) * (e[2] - a[2])) * up[1] + ((c[0] - a[0]) * (e[1] - a[1]) - (c[1] - a[1]) * (e[0] - a[0])) * up[2];
        if (facing >= 0) {
            b.quad(a, c, d, e, opts);
            b.quad(under(e), under(d), under(c), under(a), uopts);
        } else {
            b.quad(e, d, c, a, opts);
            b.quad(under(a), under(c), under(d), under(e), uopts);
        }
    }
}
export function post(b, x, y, z, w, h, cap = w * 0.7) {
    const s = w / 2;
    b.box([
        x - s,
        y,
        z - s
    ], [
        x + s,
        y + h,
        z + s
    ], {
        skip: cap > 0 ? [
            'bottom',
            'top'
        ] : [
            'bottom'
        ]
    });
    if (cap > 0) {
        const t = [
            x,
            y + h + cap,
            z
        ];
        const c = [
            [
                x - s,
                y + h,
                z + s
            ],
            [
                x + s,
                y + h,
                z + s
            ],
            [
                x + s,
                y + h,
                z - s
            ],
            [
                x - s,
                y + h,
                z - s
            ]
        ];
        for(let i = 0; i < 4; i++)b.tri(c[i], c[(i + 1) % 4], t);
    }
}
export function roundedRect(x0, z0, x1, z1, r, steps = 4) {
    const rr = typeof r === 'number' ? [
        r,
        r,
        r,
        r
    ] : r;
    const out = [];
    const corner = (cx, cz, rad, a0)=>{
        if (rad <= 0) {
            out.push([
                cx,
                cz
            ]);
            return;
        }
        for(let i = 0; i <= steps; i++){
            const a = a0 + i / steps * Math.PI * 0.5;
            out.push([
                cx + Math.cos(a) * rad,
                cz + Math.sin(a) * rad
            ]);
        }
    };
    corner(x0 + rr[0], z0 + rr[0], rr[0], Math.PI);
    corner(x1 - rr[1], z0 + rr[1], rr[1], Math.PI * 1.5);
    corner(x1 - rr[2], z1 - rr[2], rr[2], 0);
    corner(x0 + rr[3], z1 - rr[3], rr[3], Math.PI * 0.5);
    return out.filter((p, i)=>{
        const q = out[(i + out.length - 1) % out.length];
        return Math.abs(p[0] - q[0]) > 1e-6 || Math.abs(p[1] - q[1]) > 1e-6;
    });
}
export function sheet(b, outline, y) {
    b.extrude(outline, y, y, {
        cap: 'top'
    });
}
export function groundNoise(seed, x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const a = rand(seed, ix, iz), bb = rand(seed, ix + 1, iz), c = rand(seed, ix, iz + 1), d = rand(seed, ix + 1, iz + 1);
    return a + (bb - a) * sx + (c - a) * sz + (a - bb - c + d) * sx * sz;
}
export function tuft(b, x, y, z, height, r, blades = 3) {
    for(let i = 0; i < blades; i++){
        const a = r('ta', i) * Math.PI * 2;
        const out = height * (0.25 + r('to', i) * 0.35), h = height * (0.7 + r('th', i) * 0.5);
        const dx = Math.cos(a), dz = Math.sin(a);
        const sx = -dz * height * 0.14, sz = dx * height * 0.14;
        const tip = [
            x + dx * out,
            y + h,
            z + dz * out
        ];
        const n = [
            TONE.up,
            TONE.up,
            TONE.up
        ];
        b.tri([
            x - sx,
            y,
            z - sz
        ], [
            x + sx,
            y,
            z + sz
        ], tip, {
            normals: n
        });
        b.tri([
            x + sx + dx * 0.004,
            y,
            z + sz + dz * 0.004
        ], [
            x - sx + dx * 0.004,
            y,
            z - sz + dz * 0.004
        ], [
            tip[0] + dx * 0.004,
            tip[1],
            tip[2] + dz * 0.004
        ], {
            normals: n
        });
    }
}
