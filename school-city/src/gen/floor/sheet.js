import { CELL_H, columnIndex, inColumnBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL, SIZE_Y } from '../../core/grid.js';
export const DIRS = [
    0,
    1,
    2,
    3
];
export const SIDE = [
    [
        0,
        -1
    ],
    [
        1,
        0
    ],
    [
        0,
        1
    ],
    [
        -1,
        0
    ]
];
export function linksOf(s, plan) {
    const out = new Map();
    for (const f of plan.featuresByStructure.get(s.id) ?? []){
        if (f.type !== 'floor-link' || f.cell === undefined || f.dir === undefined) continue;
        let m = out.get(f.cell);
        if (!m) out.set(f.cell, m = new Map());
        m.set(f.dir, f.variant ?? 'path');
    }
    return out;
}
export function groundAt(plan, x, z) {
    return inColumnBounds(x, z) ? plan.terrain.height[columnIndex(x, z)] : 0;
}
export function onTerrain(plan, cell) {
    return keyY(cell) === groundAt(plan, keyX(cell), keyZ(cell));
}
export function stepNeighbour(plan, cells, cell, d, dy) {
    if (!onTerrain(plan, cell)) return NO_CELL;
    const n = neighbor(cell, d);
    if (n === NO_CELL) return NO_CELL;
    const y = keyY(n) + dy;
    if (y < 0 || y >= SIZE_Y) return NO_CELL;
    const m = key(keyX(n), y, keyZ(n));
    return cells.has(m) && onTerrain(plan, m) ? m : NO_CELL;
}
export function upTri(b, p0, p1, p2) {
    const cross = (p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2]);
    if (cross >= 0) b.tri(p0, p1, p2, {
        normals: [
            UP,
            UP,
            UP
        ]
    });
    else b.tri(p0, p2, p1, {
        normals: [
            UP,
            UP,
            UP
        ]
    });
}
const UP = [
    0,
    1,
    0
];
export function fan(b, centre, pts, y, closed = false) {
    const c = [
        centre[0],
        y,
        centre[1]
    ];
    const n = closed ? pts.length : pts.length - 1;
    for(let i = 0; i < n; i++){
        const p = pts[i], q = pts[(i + 1) % pts.length];
        upTri(b, c, [
            p[0],
            y,
            p[1]
        ], [
            q[0],
            y,
            q[1]
        ]);
    }
}
export function skirt(b, p, q, y0, y1, inside) {
    if (y1 - y0 < 1e-6) return;
    const dx = q[0] - p[0], dz = q[1] - p[1];
    const mx = (p[0] + q[0]) / 2 - inside[0], mz = (p[1] + q[1]) / 2 - inside[1];
    if (dz * mx - dx * mz >= 0) b.quad([
        q[0],
        y0,
        q[1]
    ], [
        p[0],
        y0,
        p[1]
    ], [
        p[0],
        y1,
        p[1]
    ], [
        q[0],
        y1,
        q[1]
    ]);
    else b.quad([
        p[0],
        y0,
        p[1]
    ], [
        q[0],
        y0,
        q[1]
    ], [
        q[0],
        y1,
        q[1]
    ], [
        p[0],
        y1,
        p[1]
    ]);
}
export function cellSlab(b, cell, inRegion, o) {
    const x = keyX(cell), z = keyZ(cell);
    const open = DIRS.map(inRegion);
    const inset = o.inset ?? 0;
    const x0 = x + (open[3] ? 0 : inset), x1 = x + 1 - (open[1] ? 0 : inset);
    const z0 = z + (open[0] ? 0 : inset), z1 = z + 1 - (open[2] ? 0 : inset);
    const warp = o.warp ?? ((px, pz)=>[
            px,
            pz
        ]);
    const cornerAt = [
        [
            x0,
            z0
        ],
        [
            x1,
            z0
        ],
        [
            x1,
            z1
        ],
        [
            x0,
            z1
        ]
    ];
    const inward = [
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
    const startAngle = [
        Math.PI,
        Math.PI * 1.5,
        0,
        Math.PI * 0.5
    ];
    const steps = 4;
    const outline = [];
    const first = [];
    for(let k = 0; k < 4; k++){
        const convex = !open[(k + 3) % 4] && !open[k];
        const [cx, cz] = cornerAt[k];
        first.push(outline.length);
        if (convex && o.round > 0) {
            const ox = cx + inward[k][0] * o.round, oz = cz + inward[k][1] * o.round;
            for(let i = 0; i <= steps; i++){
                const a = startAngle[k] + i / steps * Math.PI * 0.5;
                outline.push({
                    p: warp(ox + Math.cos(a) * o.round, oz + Math.sin(a) * o.round),
                    arc: i > 0
                });
            }
        } else {
            outline.push({
                p: open[(k + 3) % 4] || open[k] ? [
                    cx,
                    cz
                ] : warp(cx, cz),
                arc: false
            });
        }
    }
    const centre = [
        x + 0.5,
        z + 0.5
    ];
    const pts = outline.map((e)=>e.p);
    if (o.top ?? true) fan(b, centre, pts, o.y1, true);
    if (o.sides ?? true) {
        for(let i = 0; i < outline.length; i++){
            const j = (i + 1) % outline.length;
            let closed = outline[j].arc;
            if (!closed) {
                const side = first.findIndex((f)=>f === j);
                const k = (side + 3) % 4;
                closed = !open[k];
            }
            if (closed) skirt(b, pts[i], pts[j], o.y0, o.y1, centre);
        }
    }
}
export function floorY(cell) {
    return keyY(cell) * CELL_H;
}
