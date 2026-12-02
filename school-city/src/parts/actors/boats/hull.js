const clamp01 = (v)=>v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = (v)=>{
    const x = clamp01(v);
    return x * x * (3 - 2 * x);
};
const sub = (a, b)=>[
        a[0] - b[0],
        a[1] - b[1],
        a[2] - b[2]
    ];
const cross = (a, b)=>[
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
const dot = (a, b)=>a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function unit(v, fallback = [
    0,
    1,
    0
]) {
    const len = Math.hypot(v[0], v[1], v[2]);
    return len < 1e-9 ? fallback : [
        v[0] / len,
        v[1] / len,
        v[2] / len
    ];
}
const UP = [
    0,
    1,
    0
];
export function face(b, pts, normals) {
    const tri = (i, j, k)=>{
        const g = cross(sub(pts[j], pts[i]), sub(pts[k], pts[i]));
        if (Math.hypot(g[0], g[1], g[2]) < 1e-8) return;
        const want = [
            normals[i][0] + normals[j][0] + normals[k][0],
            normals[i][1] + normals[j][1] + normals[k][1],
            normals[i][2] + normals[j][2] + normals[k][2]
        ];
        if (dot(g, want) >= 0) b.tri(pts[i], pts[j], pts[k], {
            normals: [
                normals[i],
                normals[j],
                normals[k]
            ]
        });
        else b.tri(pts[i], pts[k], pts[j], {
            normals: [
                normals[i],
                normals[k],
                normals[j]
            ]
        });
    };
    tri(0, 1, 2);
    if (pts.length === 4) tri(0, 2, 3);
}
export function faceMirror(b, pts, normals) {
    const m = (v)=>[
            -v[0],
            v[1],
            v[2]
        ];
    const tris = pts.length === 4 ? [
        [
            0,
            1,
            2
        ],
        [
            0,
            2,
            3
        ]
    ] : [
        [
            0,
            1,
            2
        ]
    ];
    for (const t of tris){
        if (t.every((i)=>Math.abs(pts[i][0]) < 1e-6)) continue;
        face(b, t.map((i)=>m(pts[i])), t.map((i)=>m(normals[i])));
    }
}
export function flat(b, pts, toward) {
    let nx = 0, ny = 0, nz = 0;
    for(let i = 0; i < pts.length; i++){
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]);
        ny += (p[2] - q[2]) * (p[0] + q[0]);
        nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    if (Math.hypot(nx, ny, nz) < 1e-9) return;
    b.polygon(nx * toward[0] + ny * toward[1] + nz * toward[2] >= 0 ? pts : [
        ...pts
    ].reverse());
}
export function hullShape(spec) {
    const half = spec.beam / 2;
    const sheer = (t)=>{
        const f = Math.max(0, (t - 0.4) / 0.6), a = Math.max(0, (0.4 - t) / 0.4);
        return spec.freeboard + spec.bowRise * f * f + spec.sternRise * a * a;
    };
    const keel = (t)=>{
        const f = clamp01((t - 0.55) / 0.45), a = clamp01((0.3 - t) / 0.3);
        return spec.draft * (1 - 0.78 * f * f) * (1 - 0.35 * a * a);
    };
    const plan = (t)=>{
        if (t <= spec.widest) {
            const a = (spec.widest - t) / spec.widest;
            return half * (spec.transom + (1 - spec.transom) * (1 - a * a));
        }
        const u = clamp01((t - spec.widest) / (1 - spec.widest));
        return half * Math.max(0, 1 - u * u) ** spec.bowPoint;
    };
    const outer = (t, y)=>{
        const s = sheer(t), k = keel(t);
        const h = clamp01((y + k) / (s + k));
        const p = spec.round + (spec.vee - spec.round) * smooth((t - 0.45) / 0.55);
        return plan(t) * h ** p;
    };
    const l0 = spec.length - spec.stemRake * sheer(1) - spec.transomRake * sheer(0);
    const z = (t, y)=>(t - 0.5) * l0 + spec.stemRake * y * t * t * t - spec.transomRake * y * (1 - t) ** 3;
    return {
        spec,
        z,
        t: (zz)=>zz / l0 + 0.5,
        sheer,
        keel,
        outer,
        inner: (t, y)=>Math.max(0, outer(t, y) - spec.skin),
        stemHead: [
            0,
            sheer(1),
            z(1, sheer(1))
        ],
        sternHead: [
            0,
            sheer(0),
            z(0, sheer(0))
        ]
    };
}
export function drawHull(b, spec, colors, ink = {
    hull: 'hull',
    inside: 'inside'
}) {
    const hull = hullShape(spec);
    const n = Math.max(4, Math.round(spec.stations ?? 10));
    const ts = [];
    for(let i = 0; i <= n; i++)ts.push(1 - (1 - i / n) ** 1.2);
    const rowsOf = (t)=>{
        const s = hull.sheer(t), k = -hull.keel(t);
        const strakeFoot = Math.max(spec.boot + 0.012, s - spec.strake);
        return [
            k,
            k * 0.5,
            0,
            spec.boot,
            (spec.boot + strakeFoot) / 2,
            strakeFoot,
            s
        ];
    };
    const ROWS = 7;
    const grid = ts.map((t)=>rowsOf(t).map((y)=>[
                hull.outer(t, y),
                y,
                hull.z(t, y)
            ]));
    const normalAt = (g, i, j, rows, inward)=>{
        const along = sub(g[Math.min(n, i + 1)][j], g[Math.max(0, i - 1)][j]);
        const up = sub(g[i][Math.min(rows - 1, j + 1)], g[i][Math.max(0, j - 1)]);
        const c = unit(cross(up, along), [
            1,
            0,
            0
        ]);
        return inward ? [
            -c[0],
            -c[1],
            -c[2]
        ] : c;
    };
    const outerN = grid.map((row, i)=>row.map((_, j)=>{
            const nn = normalAt(grid, i, j, ROWS, false);
            return j === ROWS - 1 ? unit([
                nn[0],
                nn[1] + 0.9,
                nn[2]
            ]) : nn;
        }));
    const mirror = (p)=>[
            -p[0],
            p[1],
            p[2]
        ];
    const bandColor = [
        colors.bottom,
        colors.bottom,
        colors.bottom,
        colors.topsides,
        colors.topsides,
        colors.strake
    ];
    b.with({
        ink: ink.hull
    }, ()=>{
        for(let j = 0; j + 1 < ROWS; j++){
            b.setColor(bandColor[j]);
            for(let i = 0; i < n; i++){
                const p = [
                    grid[i][j],
                    grid[i + 1][j],
                    grid[i + 1][j + 1],
                    grid[i][j + 1]
                ];
                const q = [
                    outerN[i][j],
                    outerN[i + 1][j],
                    outerN[i + 1][j + 1],
                    outerN[i][j + 1]
                ];
                face(b, p, q);
                faceMirror(b, p, q);
            }
        }
        b.setColor(colors.rail);
        for(let i = 0; i < n; i++){
            const a = grid[i][ROWS - 1], c = grid[i + 1][ROWS - 1];
            const ai = [
                Math.max(0, a[0] - spec.skin),
                a[1],
                a[2]
            ], ci = [
                Math.max(0, c[0] - spec.skin),
                c[1],
                c[2]
            ];
            const p = [
                a,
                c,
                ci,
                ai
            ];
            const q = [
                outerN[i][ROWS - 1],
                outerN[i + 1][ROWS - 1],
                UP,
                UP
            ];
            face(b, p, q);
            faceMirror(b, p, q);
        }
        const stern = grid[0];
        const outline = [
            ...stern.slice(1).map(mirror),
            ...stern.slice(1).reverse()
        ];
        const keelPoint = stern[0];
        b.setColor(colors.topsides);
        flat(b, [
            keelPoint,
            ...outline
        ], [
            0,
            0,
            -1
        ]);
        const top = stern[ROWS - 1];
        const tx = Math.max(0, top[0] - spec.skin);
        b.setColor(colors.rail);
        flat(b, [
            [
                -tx,
                top[1],
                top[2]
            ],
            [
                tx,
                top[1],
                top[2]
            ],
            [
                tx,
                top[1],
                top[2] + spec.skin
            ],
            [
                -tx,
                top[1],
                top[2] + spec.skin
            ]
        ], UP);
    });
    const insideRows = (t)=>{
        const s = hull.sheer(t);
        const lo = Math.min(spec.sole, s - 0.01);
        return [
            lo,
            (lo + s) / 2,
            s
        ];
    };
    const inner = ts.map((t)=>insideRows(t).map((y)=>[
                hull.inner(t, y),
                y,
                hull.z(t, y)
            ]));
    const innerN = inner.map((row, i)=>row.map((_, j)=>normalAt(inner, i, j, 3, true)));
    b.with({
        ink: ink.inside,
        color: colors.inside
    }, ()=>{
        for(let j = 0; j < 2; j++){
            for(let i = 0; i < n; i++){
                const p = [
                    inner[i][j],
                    inner[i + 1][j],
                    inner[i + 1][j + 1],
                    inner[i][j + 1]
                ];
                const q = [
                    innerN[i][j],
                    innerN[i + 1][j],
                    innerN[i + 1][j + 1],
                    innerN[i][j + 1]
                ];
                face(b, p, q);
                faceMirror(b, p, q);
            }
        }
        const back = inner[0];
        const dz = spec.skin;
        flat(b, [
            mirror(back[0]),
            back[0],
            back[1],
            back[2],
            mirror(back[2]),
            mirror(back[1])
        ].map((p)=>[
                p[0],
                p[1],
                p[2] + dz
            ]), [
            0,
            0,
            1
        ]);
        b.setColor(colors.sole);
        for(let i = 0; i < n; i++){
            const a = inner[i][0], c = inner[i + 1][0];
            face(b, [
                mirror(a),
                a,
                c,
                mirror(c)
            ], [
                UP,
                UP,
                UP,
                UP
            ]);
        }
    });
    return hull;
}
export function thwart(b, hull, t, width, top, thick = 0.02) {
    const zc = hull.z(t, top);
    const x = Math.min(hull.inner(hull.t(zc - width / 2), top), hull.inner(hull.t(zc + width / 2), top)) + hull.spec.skin * 0.4;
    if (x <= 0.01) return;
    b.box([
        -x,
        top - thick,
        zc - width / 2
    ], [
        x,
        top,
        zc + width / 2
    ], {
        skip: [
            'w',
            'e'
        ]
    });
}
export function deck(b, hull, t0, t1, drop = 0.012, camber = 0.012, steps = 5) {
    const pts = [];
    for(let i = 0; i <= steps; i++){
        const t = t0 + (t1 - t0) * i / steps;
        const y = hull.sheer(t) - drop;
        const x = hull.inner(t, y) + hull.spec.skin * 0.5;
        const z = hull.z(t, y);
        pts.push({
            l: [
                -x,
                y,
                z
            ],
            m: [
                0,
                y + camber * Math.min(1, x / 0.08),
                z
            ],
            r: [
                x,
                y,
                z
            ]
        });
    }
    const tilt = (side)=>unit([
            side * 0.18,
            1,
            0
        ]);
    for(let i = 0; i < steps; i++){
        const a = pts[i], c = pts[i + 1];
        face(b, [
            a.m,
            a.r,
            c.r,
            c.m
        ], [
            UP,
            tilt(1),
            tilt(1),
            UP
        ]);
        face(b, [
            a.l,
            a.m,
            c.m,
            c.l
        ], [
            tilt(-1),
            UP,
            UP,
            tilt(-1)
        ]);
    }
    const bulkhead = (t, toward)=>{
        const y = hull.sheer(t) - drop, lo = Math.min(hull.spec.sole, y - 0.005);
        const x1 = hull.inner(t, y) + hull.spec.skin * 0.5, x0 = hull.inner(t, lo) + hull.spec.skin * 0.5;
        if (x1 < 0.012) return;
        const zt = hull.z(t, y), zb = hull.z(t, lo);
        flat(b, [
            [
                -x0,
                lo,
                zb
            ],
            [
                x0,
                lo,
                zb
            ],
            [
                x1,
                y,
                zt
            ],
            [
                0,
                y + camber * Math.min(1, x1 / 0.08),
                zt
            ],
            [
                -x1,
                y,
                zt
            ]
        ], [
            0,
            0,
            toward
        ]);
    };
    if (t0 > 0.02) bulkhead(t0, -1);
    if (t1 < 0.98) bulkhead(t1, 1);
}
export function spar(b, x, z, y0, y1, r0, r1 = r0, segments = 6) {
    b.at([
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        x,
        0,
        z,
        1
    ], ()=>b.lathe([
            [
                r0,
                y0
            ],
            [
                r1,
                y1
            ]
        ], {
            segments,
            capTop: true
        }));
}
export function stick(b, a, c, w, h = w) {
    const d = unit(sub(c, a), [
        0,
        0,
        1
    ]);
    const side = unit(cross(UP, d), [
        1,
        0,
        0
    ]);
    const up = unit(cross(d, side));
    const corner = (p, sx, sy)=>[
            p[0] + side[0] * sx * w * 0.5 + up[0] * sy * h * 0.5,
            p[1] + side[1] * sx * w * 0.5 + up[1] * sy * h * 0.5,
            p[2] + side[2] * sx * w * 0.5 + up[2] * sy * h * 0.5
        ];
    const ring = [
        [
            1,
            1
        ],
        [
            -1,
            1
        ],
        [
            -1,
            -1
        ],
        [
            1,
            -1
        ]
    ];
    for(let i = 0; i < 4; i++){
        const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % 4];
        const nn = unit([
            side[0] * (x0 + x1) + up[0] * (y0 + y1),
            side[1] * (x0 + x1) + up[1] * (y0 + y1),
            side[2] * (x0 + x1) + up[2] * (y0 + y1)
        ]);
        face(b, [
            corner(a, x0, y0),
            corner(a, x1, y1),
            corner(c, x1, y1),
            corner(c, x0, y0)
        ], [
            nn,
            nn,
            nn,
            nn
        ]);
    }
    flat(b, ring.map(([x, y])=>corner(a, x, y)), [
        -d[0],
        -d[1],
        -d[2]
    ]);
    flat(b, ring.map(([x, y])=>corner(c, x, y)), d);
}
