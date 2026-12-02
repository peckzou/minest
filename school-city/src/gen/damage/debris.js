import { CELL_H, DIR4, SEA_Y } from '../../core/grid.js';
import { ruinFall } from '../../world/damage.js';
import { hash, rand } from '../../core/rand.js';
import { RUIN } from '../../style/damage.js';
import { STONE_KINDS, TOPPLE_KINDS } from './field.js';
import { area, backOf, bounds, centroid, clip, normalOf } from './poly.js';
export function restRotation(ax, az, a, yaw) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const t = 1 - c;
    const r = [
        t * ax * ax + c,
        s * az,
        t * ax * az,
        -s * az,
        c,
        s * ax,
        t * ax * az,
        -s * ax,
        t * az * az + c
    ];
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const y = [
        cy,
        0,
        -sy,
        0,
        1,
        0,
        sy,
        0,
        cy
    ];
    const m = new Array(16).fill(0);
    for(let col = 0; col < 3; col++){
        for(let row = 0; row < 3; row++){
            let v = 0;
            for(let k = 0; k < 3; k++)v += y[k * 3 + row] * r[col * 3 + k];
            m[col * 4 + row] = v;
        }
    }
    m[15] = 1;
    return m;
}
export function chunkMatrix(ch, tip, yaw, at) {
    const m = restRotation(ch.axisX, ch.axisZ, tip, yaw);
    const [fx, fy, fz] = ch.from;
    if (ch.topple) {
        const [px, py, pz] = ch.topple.pivot;
        m[12] = px - (m[0] * px + m[4] * py + m[8] * pz);
        m[13] = py - (m[1] * px + m[5] * py + m[9] * pz);
        m[14] = pz - (m[2] * px + m[6] * py + m[10] * pz);
        if (ch.topple.drop && ch.tip !== 0) m[13] -= ch.topple.drop * Math.max(0, Math.min(1.2, tip / ch.tip));
        return m;
    }
    m[12] = at[0] - (m[0] * fx + m[4] * fy + m[8] * fz);
    m[13] = at[1] - (m[1] * fx + m[5] * fy + m[9] * fz);
    m[14] = at[2] - (m[2] * fx + m[6] * fy + m[10] * fz);
    return m;
}
export const restMatrix = (ch)=>chunkMatrix(ch, ch.tip, ch.yaw, ch.to);
function partsOf(polys, prof) {
    const out = new Map();
    const seed = prof.s.seed;
    const add = (k, p)=>{
        let l = out.get(k);
        if (!l) out.set(k, l = []);
        l.push(p);
    };
    for (const p of polys){
        const c = centroid(p);
        const col = prof.columnNear(c[0], c[2]);
        if (!col) continue;
        const ck = `${col.x},${col.z}`;
        const [nx, ny, nz] = normalOf(p);
        const ox = c[0] - (col.x + 0.5), oz = c[2] - (col.z + 0.5);
        if (c[1] > col.top - 0.02) {
            if (ny > 0.25 && Math.abs(nx) + Math.abs(nz) > 0.15) {
                const side = Math.abs(nx) > Math.abs(nz) ? nx > 0 ? 'e' : 'w' : nz > 0 ? 's' : 'n';
                add(`roof:${ck}:${side}`, p);
            } else add(`top:${ck}`, p);
            continue;
        }
        const face = Math.abs(ox) > Math.abs(oz) ? ox > 0 ? 1 : 3 : oz > 0 ? 2 : 0;
        const storey = Math.max(0, Math.floor((c[1] - col.base) / 0.8));
        const corner = rand(seed, 'corner', ck, storey, face) < 0.3 ? face - face % 2 : face;
        add(`wall:${ck}:${storey}:${corner}`, p);
    }
    return out;
}
const STRIPS = true;
const ROUND = new Set([
    'windmill',
    'lighthouse',
    'tower',
    'pillar',
    'fountain'
]);
function thicken(polys, t, dark, strips = true) {
    const out = [
        ...polys
    ];
    let dx = 0, dy = 0, dz = 0;
    for (const p of polys){
        const a = area(p);
        const [nx, ny, nz] = normalOf(p);
        dx += nx * a;
        dy += ny * a;
        dz += nz * a;
    }
    const dl = Math.hypot(dx, dy, dz) || 1;
    const main = polys.filter((p)=>{
        const [nx, ny, nz] = normalOf(p);
        return (nx * dx + ny * dy + nz * dz) / dl > 0.95;
    });
    const backed = polys.some((p)=>{
        const [nx, ny, nz] = normalOf(p);
        return (nx * dx + ny * dy + nz * dz) / dl < -0.9;
    });
    if (backed || main.length === 0) return out;
    const inkArea = new Map();
    for (const p of main)inkArea.set(p.ink, (inkArea.get(p.ink) ?? 0) + area(p));
    const ink = [
        ...inkArea
    ].sort((a, b)=>b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? polys[0]?.ink ?? 1;
    const edges = new Map();
    const k = (v)=>`${Math.round(v[0] * 500)},${Math.round(v[1] * 500)},${Math.round(v[2] * 500)}`;
    for (const p of main){
        out.push(backOf(p, t, dark, ink));
        for(let i = 0; i < p.v.length; i++){
            const a = p.v[i], b = p.v[(i + 1) % p.v.length];
            const ka = k(a), kb = k(b);
            const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
            const e = edges.get(key);
            if (e) e.n++;
            else edges.set(key, {
                a,
                b,
                p,
                n: 1
            });
        }
    }
    for (const { a, b, p, n } of edges.values()){
        if (n !== 1 || !STRIPS || !strips) continue;
        const [nx, ny, nz] = normalOf(p);
        const a2 = new Float64Array(a), b2 = new Float64Array(b);
        a2[0] = a[0] - nx * t;
        a2[1] = a[1] - ny * t;
        a2[2] = a[2] - nz * t;
        b2[0] = b[0] - nx * t;
        b2[1] = b[1] - ny * t;
        b2[2] = b[2] - nz * t;
        const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2];
        let sx = ey * nz - ez * ny, sy = ez * nx - ex * nz, sz = ex * ny - ey * nx;
        const l = Math.hypot(sx, sy, sz);
        if (l < 1e-6) continue;
        sx /= l;
        sy /= l;
        sz /= l;
        const quad = [
            b,
            a,
            a2,
            b2
        ];
        const verts = quad.map((v)=>{
            const q = new Float64Array(v);
            q[0] = v[0] - sx * 0.006;
            q[1] = v[1] - sy * 0.006;
            q[2] = v[2] - sz * 0.006;
            q[3] = sx;
            q[4] = sy;
            q[5] = sz;
            if (dark) {
                q[6] = dark[0];
                q[7] = dark[1];
                q[8] = dark[2];
            }
            return q;
        });
        const u = [
            verts[1][0] - verts[0][0],
            verts[1][1] - verts[0][1],
            verts[1][2] - verts[0][2]
        ];
        const w = [
            verts[2][0] - verts[0][0],
            verts[2][1] - verts[0][1],
            verts[2][2] - verts[0][2]
        ];
        const cx = u[1] * w[2] - u[2] * w[1], cy = u[2] * w[0] - u[0] * w[2], cz = u[0] * w[1] - u[1] * w[0];
        if (cx * sx + cy * sy + cz * sz < 0) verts.reverse();
        out.push({
            v: verts,
            pattern: p.pattern,
            ink
        });
    }
    return out;
}
function dice(polys, size, seed) {
    const ox = rand(seed, 'dice-x') * size;
    const oy = rand(seed, 'dice-y') * size;
    const oz = rand(seed, 'dice-z') * size;
    const out = new Map();
    const cutAxis = (list, axis, off)=>{
        const res = [];
        for (const p of list){
            const b = bounds(p);
            const lo = b[axis];
            const hi = b[axis + 3];
            let i0 = Math.floor((lo - off + 1e-6) / size);
            const i1 = Math.max(i0, Math.floor((hi - off - 1e-6) / size));
            if (i1 < i0) i0 = i1;
            for(let i = i0; i <= i1; i++){
                const a = [
                    0,
                    0,
                    0
                ];
                a[axis] = 1;
                let q = p;
                if (i1 > i0) {
                    q = clip(q, -a[0], -a[1], -a[2], off + i * size);
                    if (q) q = clip(q, a[0], a[1], a[2], -(off + (i + 1) * size));
                }
                if (q) res.push({
                    piece: q,
                    i
                });
            }
        }
        return res;
    };
    for (const p of polys){
        for (const { piece: px, i: ix } of cutAxis([
            p
        ], 0, ox)){
            for (const { piece: pz, i: iz } of cutAxis([
                px
            ], 2, oz)){
                for (const { piece, i: iy } of cutAxis([
                    pz
                ], 1, oy)){
                    const k = `${ix},${iy},${iz}`;
                    let list = out.get(k);
                    if (!list) out.set(k, list = []);
                    list.push(piece);
                }
            }
        }
    }
    return out;
}
function lowestAfter(polys, ch) {
    const m = restRotation(ch.axisX, ch.axisZ, ch.tip, ch.yaw);
    const [fx, fy, fz] = ch.from;
    let lo = Infinity;
    for (const p of polys){
        for (const v of p.v){
            const x = v[0] - fx, y = v[1] - fy, z = v[2] - fz;
            const yy = m[1] * x + m[5] * y + m[9] * z;
            if (yy < lo) lo = yy;
        }
    }
    return lo;
}
export function heapHeight(col, x, z) {
    const r = Math.hypot(x - (col.x + 0.5), z - (col.z + 0.5)) / 0.62;
    return r >= 1 ? 0 : RUIN.heap * CELL_H * (1 - r * r);
}
export function debrisOf(removed, prof) {
    const seed = prof.s.seed;
    const out = [];
    const stone = STONE_KINDS.has(prof.s.kind);
    if (TOPPLE_KINDS.has(prof.s.kind) && removed.length > 0) {
        const col = [
            ...prof.columns.values()
        ][0];
        if (col.stage === 3) return [
            toppleOf(removed, col, prof)
        ];
    }
    const size = RUIN.chunk * (stone ? 1.15 : 1);
    const groups = prof.s.kind === 'dock' ? dice(removed, size, seed) : partsOf(removed, prof);
    for (const [k, polys] of groups){
        const from = centroid({
            v: polys.flatMap((p)=>p.v),
            pattern: 0,
            ink: 0
        });
        const col = prof.columnNear(from[0], from[2]);
        if (!col) continue;
        const key = hash(seed, 'chunk', k);
        const r = (n)=>rand(key, n);
        const ch = {
            polys: [],
            from,
            to: from,
            axisX: 1,
            axisZ: 0,
            tip: 0,
            yaw: 0,
            key
        };
        const phi = r('axis') * Math.PI * 2;
        ch.axisX = Math.cos(phi);
        ch.axisZ = Math.sin(phi);
        ch.yaw = (r('yaw') - 0.5) * Math.PI * 1.6;
        ch.tip = (0.55 + 0.45 * r('tip')) * (Math.PI / 2) * (r('side') < 0.5 ? -1 : 1);
        let tx, tz, ground;
        if (prof.s.kind === 'dock') {
            tx = col.x + 0.5 + (r('tx') - 0.5) * 1.5;
            tz = col.z + 0.5 + (r('tz') - 0.5) * 1.5;
            ground = SEA_Y - 0.03;
            ch.tip = (r('tip') - 0.5) * 0.4;
        } else if (col.stage >= 3) {
            const spill = (dx, dz)=>prof.openGround(col.x + dx, col.z + dz, col.wreckBase) === null ? -0.02 : RUIN.spill;
            const x0 = col.x - spill(-1, 0);
            const x1 = col.x + 1 + spill(1, 0);
            const z0 = col.z - spill(0, -1);
            const z1 = col.z + 1 + spill(0, 1);
            const tri = (a, b)=>(r(a) + r(b)) / 2;
            tx = x0 + (x1 - x0) * tri('tx', 'tx2');
            tz = z0 + (z1 - z0) * tri('tz', 'tz2');
            ground = col.wreckBase + heapHeight(col, tx, tz);
        } else {
            let dx = from[0] - (col.x + 0.5);
            let dz = from[2] - (col.z + 0.5);
            const l = Math.hypot(dx, dz) || 1;
            dx /= l;
            dz /= l;
            const side = Math.abs(dx) > Math.abs(dz) ? [
                Math.sign(dx),
                0
            ] : [
                0,
                Math.sign(dz)
            ];
            const g = prof.openGround(col.x + side[0], col.z + side[1], col.base);
            if (g !== null) {
                const out1 = 0.62 + r('far') * 0.32;
                tx = col.x + 0.5 + side[0] * out1 + (side[0] === 0 ? (r('tx') - 0.5) * 0.9 : 0);
                tz = col.z + 0.5 + side[1] * out1 + (side[1] === 0 ? (r('tz') - 0.5) * 0.9 : 0);
                ground = g;
            } else {
                tx = col.x + 0.2 + r('tx') * 0.6;
                tz = col.z + 0.2 + r('tz') * 0.6;
                ground = Math.max(col.base, col.top - CELL_H);
            }
        }
        const dark = polys.length ? [
            polys[0].v[0][6] * 0.8,
            polys[0].v[0][7] * 0.8,
            polys[0].v[0][8] * 0.8
        ] : null;
        ch.polys = prof.s.kind === 'dock' ? [
            ...polys,
            ...polys.map((p)=>backOf(p, 0.018, dark))
        ] : thicken(polys, k.startsWith('roof') ? 0.05 : 0.08, dark, !ROUND.has(prof.s.kind));
        const lo = lowestAfter(ch.polys, ch);
        ch.to = [
            tx,
            ground - lo - 0.025 + rand(key, 'lift') * 0.02,
            tz
        ];
        out.push(ch);
    }
    out.sort((a, b)=>a.key - b.key);
    return out;
}
function toppleOf(removed, col, prof) {
    const seed = prof.s.seed;
    const sides = [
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
        ],
        [
            0,
            -1
        ]
    ];
    const start = Math.floor(rand(seed, 'topple') * 4);
    let dir = sides[start];
    const fell = ruinFall(prof.plan.world.blocks.get(prof.s.cells[0])?.ruin);
    if (fell >= 0) dir = DIR4[fell];
    else {
        for(let i = 0; i < 4; i++){
            const d = sides[(start + i) % 4];
            if (prof.openGround(col.x + d[0], col.z + d[1], col.wreckBase) !== null) {
                dir = d;
                break;
            }
        }
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of removed)for (const v of p.v){
        lo = Math.min(lo, v[1]);
        hi = Math.max(hi, v[1]);
    }
    const pivot = [
        col.x + 0.5 + dir[0] * 0.12,
        lo,
        col.z + 0.5 + dir[1] * 0.12
    ];
    const ax = -dir[1];
    const az = dir[0];
    const height = Math.max(0.2, hi - lo);
    const above = Math.max(0, lo - col.wreckBase);
    const tip = -(Math.PI / 2 - Math.atan2(above, height * 0.7)) * 0.97;
    const dark = removed.length ? [
        removed[0].v[0][6] * 0.8,
        removed[0].v[0][7] * 0.8,
        removed[0].v[0][8] * 0.8
    ] : null;
    return {
        polys: [
            ...removed,
            ...removed.map((p)=>backOf(p, 0.012, dark))
        ],
        from: pivot,
        to: pivot,
        axisX: ax,
        axisZ: az,
        tip,
        yaw: 0,
        key: hash(seed, 'topple'),
        topple: {
            pivot
        }
    };
}
export function afloatTopple(polys, prof, tip, drop) {
    const seed = prof.s.seed;
    const fell = ruinFall(prof.plan.world.blocks.get(prof.s.cells[0])?.ruin);
    const dir = DIR4[fell >= 0 ? fell : Math.floor(rand(seed, 'afloat-fall') * 4)];
    let lo = Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of polys)for (const v of p.v){
        lo = Math.min(lo, v[1]);
        x0 = Math.min(x0, v[0]);
        x1 = Math.max(x1, v[0]);
        z0 = Math.min(z0, v[2]);
        z1 = Math.max(z1, v[2]);
    }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const pivot = [
        dir[0] > 0 ? x1 : dir[0] < 0 ? x0 : cx,
        lo,
        dir[1] > 0 ? z1 : dir[1] < 0 ? z0 : cz
    ];
    const dark = polys.length ? [
        polys[0].v[0][6] * 0.8,
        polys[0].v[0][7] * 0.8,
        polys[0].v[0][8] * 0.8
    ] : null;
    return {
        polys: [
            ...polys,
            ...polys.map((p)=>backOf(p, 0.012, dark))
        ],
        from: pivot,
        to: pivot,
        axisX: -dir[1],
        axisZ: dir[0],
        tip: -tip,
        yaw: 0,
        key: hash(seed, 'afloat-topple'),
        topple: {
            pivot,
            drop
        }
    };
}
export const WATER_Y = SEA_Y;
