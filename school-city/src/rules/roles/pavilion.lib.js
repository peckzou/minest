import { CELL_H, DIR4 } from '../../core/grid.js';
export const TAN8 = Math.tan(Math.PI / 8);
export function area(p) {
    let a = 0;
    for(let i = 0; i < p.length; i++){
        const q = p[i], r = p[(i + 1) % p.length];
        a += q[0] * r[1] - r[0] * q[1];
    }
    return a / 2;
}
export function normalOf(p, i) {
    const a = p[i], b = p[(i + 1) % p.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    return [
        dz / l,
        -dx / l
    ];
}
export function offset(p, d) {
    const n = p.length;
    return p.map((v, i)=>{
        const n1 = normalOf(p, (i + n - 1) % n), n2 = normalOf(p, i);
        const k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
        return [
            v[0] + (n1[0] + n2[0]) * k,
            v[1] + (n1[1] + n2[1]) * k
        ];
    });
}
function traceCells(cells) {
    const has = new Set(cells.map(([x, z])=>`${x},${z}`));
    const next = new Map();
    const k = (p)=>`${p[0]},${p[1]}`;
    for (const [x, z] of cells){
        if (!has.has(`${x},${z - 1}`)) next.set(k([
            x,
            z
        ]), [
            x + 1,
            z
        ]);
        if (!has.has(`${x + 1},${z}`)) next.set(k([
            x + 1,
            z
        ]), [
            x + 1,
            z + 1
        ]);
        if (!has.has(`${x},${z + 1}`)) next.set(k([
            x + 1,
            z + 1
        ]), [
            x,
            z + 1
        ]);
        if (!has.has(`${x - 1},${z}`)) next.set(k([
            x,
            z + 1
        ]), [
            x,
            z
        ]);
    }
    const start = [
        ...next.keys()
    ].sort()[0];
    const loop = [];
    let at = start;
    for(let guard = 0; guard < 64; guard++){
        const [x, z] = at.split(',').map(Number);
        loop.push([
            x,
            z
        ]);
        at = k(next.get(at));
        if (at === start) break;
    }
    return loop.filter((v, i)=>{
        const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length];
        return (v[0] - a[0]) * (b[1] - v[1]) - (v[1] - a[1]) * (b[0] - v[0]) !== 0;
    });
}
function chamfer(p, cut) {
    const out = [];
    const n = p.length;
    for(let i = 0; i < n; i++){
        const a = p[(i + n - 1) % n], v = p[i], b = p[(i + 1) % n];
        const d1 = [
            v[0] - a[0],
            v[1] - a[1]
        ], d2 = [
            b[0] - v[0],
            b[1] - v[1]
        ];
        const l1 = Math.hypot(d1[0], d1[1]), l2 = Math.hypot(d2[0], d2[1]);
        if (d1[0] * d2[1] - d1[1] * d2[0] > 0) {
            out.push([
                v[0] - d1[0] / l1 * cut,
                v[1] - d1[1] / l1 * cut
            ], [
                v[0] + d2[0] / l2 * cut,
                v[1] + d2[1] / l2 * cut
            ]);
        } else out.push(v);
    }
    return out;
}
export function pavilionLayout(input) {
    const cells = input.cells;
    const has = new Set(cells.map(([x, z])=>`${x},${z}`));
    const xs = cells.map((c)=>c[0]), zs = cells.map((c)=>c[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, z0 = Math.min(...zs), z1 = Math.max(...zs) + 1;
    const round = cells.length === 4 && x1 - x0 === 2 && z1 - z0 === 2;
    const r = round ? 1 : 0.5;
    const cellsOutline = traceCells(cells);
    if (area(cellsOutline) < 0) cellsOutline.reverse();
    const outline = chamfer(cellsOutline, r * (1 - TAN8));
    const hubs = round ? [
        {
            c: [
                x0 + 1,
                z0 + 1
            ],
            r: 1,
            joined: [
                false,
                false,
                false,
                false
            ]
        }
    ] : cells.map(([x, z])=>({
            c: [
                x + 0.5,
                z + 0.5
            ],
            r: 0.5,
            joined: [
                has.has(`${x},${z - 1}`),
                has.has(`${x + 1},${z}`),
                has.has(`${x},${z + 1}`),
                has.has(`${x - 1},${z}`)
            ]
        }));
    const storeys = Math.max(2, input.level - input.ground);
    const nSteps = storeys >= 3 ? 3 : 2;
    const rise = storeys >= 4 ? 0.1 : storeys === 3 ? 0.085 : 0.075;
    const foot = input.low * CELL_H;
    const g = input.ground * CELL_H;
    const topBack = round ? -0.06 : -0.07;
    const steps = Array.from({
        length: nSteps
    }, (_, i)=>({
            offset: -0.02 + (topBack + 0.02) * i / (nSteps - 1),
            top: g + rise * (i + 1)
        }));
    const floor = steps[steps.length - 1].top;
    const extra = Math.min(storeys - 2, 3);
    const architrave = floor + (round ? 1.1 : 1.0) + 0.3 * extra;
    const eave = architrave + 0.15;
    const tier = storeys >= 3 ? {
        inset: round ? 0.56 : 0.27,
        drum: (round ? 0.2 : 0.15) + 0.07 * (extra - 1),
        eave: round ? 0.1 : 0.07
    } : null;
    const ring = -0.15;
    const radius = (round ? 0.05 : 0.042) + 0.006 * Math.min(storeys - 2, 3);
    const ringPoly = offset(outline, ring);
    const columns = [];
    for(let i = 0; i < ringPoly.length; i++){
        const a = ringPoly[i], b = ringPoly[(i + 1) % ringPoly.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        columns.push(a);
        const alongX = Math.abs(b[1] - a[1]) < 1e-6, alongZ = Math.abs(b[0] - a[0]) < 1e-6;
        if (len < 0.75 || !(alongX || alongZ)) continue;
        const u0 = alongX ? a[0] : a[1], u1 = alongX ? b[0] : b[1];
        const lo = Math.min(u0, u1), hi = Math.max(u0, u1);
        const lines = [];
        for(let k = Math.ceil(lo + 0.25); k <= hi - 0.25; k++)lines.push(k);
        if (u1 < u0) lines.reverse();
        for (const k of lines)columns.push(alongX ? [
            k,
            a[1]
        ] : [
            a[0],
            k
        ]);
    }
    return {
        outline,
        cellsOutline,
        round,
        centre: [
            (x0 + x1) / 2,
            (z0 + z1) / 2
        ],
        hubs,
        foot,
        steps,
        floor,
        architrave,
        eave,
        ring,
        eaveOut: 0.1,
        columns,
        radius,
        pitch: round ? 0.82 : 1.05,
        storeys,
        tier
    };
}
export const cellOf = (p)=>[
        Math.floor(p[0] + 1e-6),
        Math.floor(p[1] + 1e-6)
    ];
export function pavilionEntries(cells, door) {
    const has = new Set(cells.map(([x, z])=>`${x},${z}`));
    const [dx, dz] = DIR4[door];
    const open = cells.filter(([x, z])=>!has.has(`${x + dx},${z + dz}`));
    const front = Math.max(...open.map(([x, z])=>x * dx + z * dz));
    const row = open.filter(([x, z])=>x * dx + z * dz === front).map(([x, z])=>[
            x,
            z
        ]);
    const xs = cells.map((c)=>c[0]), zs = cells.map((c)=>c[1]);
    const round = cells.length === 4 && Math.max(...xs) - Math.min(...xs) === 1 && Math.max(...zs) - Math.min(...zs) === 1;
    if (round) return row;
    const mx = cells.reduce((a, c)=>a + c[0], 0) / cells.length, mz = cells.reduce((a, c)=>a + c[1], 0) / cells.length;
    const across = ([x, z])=>Math.abs((x - mx) * dz - (z - mz) * dx);
    row.sort((a, b)=>across(a) - across(b) || a[1] - b[1] || a[0] - b[0]);
    return [
        row[0]
    ];
}
