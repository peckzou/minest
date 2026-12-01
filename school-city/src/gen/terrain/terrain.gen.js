import { CELL_H, columnIndex, inColumnBounds, key, SEA_Y, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { hashCombine, rand } from '../../core/rand.js';
import { styleVersion } from '../../core/style.js';
import { MAT } from '../../core/world.js';
import { PALETTE } from '../../style/palette.js';
import { terraceGrass, TERRAIN } from '../../style/terrain.js';
import { MAT_RIVER } from '../../terrain/terrain2.js';
import { defineLayer } from '../api.js';
import { EDGE_FAR, mergeMeshes, MeshBuilder, parseColor, PATTERN } from '../mesh.js';
const ARC = 6;
const SEA_GRID = 4;
const SEA_FAR = 4;
const MAX_LEVEL = 10;
const UNDER_SEA = 0.12;
const HARDNESS = {
    sand: 0,
    earth: 1,
    rock: 2
};
const blend = (a, b, t)=>({
        run: a.run + (b.run - a.run) * t,
        rock: a.rock + (b.rock - a.rock) * t,
        lip: a.lip + (b.lip - a.lip) * t,
        shelf: a.shelf + (b.shelf - a.shelf) * t
    });
const VERTS_X = SIZE_X + 1;
const BUILT_Q = 1 << 22;
function vnoise(seed, x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const a = rand(seed, ix, iz), b = rand(seed, ix + 1, iz), c = rand(seed, ix, iz + 1), d = rand(seed, ix + 1, iz + 1);
    return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
function mustSquare(t, w, x, z, level) {
    if (!inColumnBounds(x, z)) return false;
    const here = t.height[columnIndex(x, z)];
    if (here === level) return w.blocks.has(key(x, level, z)) || w.floors.has(key(x, level, z));
    if (here < level) {
        for(let y = here; y < level; y++)if (w.blocks.has(key(x, y, z))) return true;
    }
    return false;
}
function groundOf(plan, asked) {
    const t = plan.terrain;
    const w = plan.world;
    const seed = t.seed;
    const h = (x, z)=>inColumnBounds(x, z) ? t.height[columnIndex(x, z)] : 0;
    const river = (x, z)=>inColumnBounds(x, z) && t.material[columnIndex(x, z)] === MAT_RIVER;
    const straightAt = (vx, vz, level)=>{
        const inn = (x, z)=>h(x, z) >= level;
        const cells = [
            [
                vx - 1,
                vz - 1
            ],
            [
                vx,
                vz - 1
            ],
            [
                vx - 1,
                vz
            ],
            [
                vx,
                vz
            ]
        ];
        let count = 0, wet = false;
        for (const [x, z] of cells){
            if (inn(x, z)) count++;
            else if (river(x, z)) wet = true;
        }
        if (!wet || count !== 1 && count !== 3) return 0;
        const convex = count === 1;
        const [ox, oz] = cells.find(([x, z])=>inn(x, z) === convex);
        const sx = ox === vx - 1 ? 1 : -1, sz = oz === vz - 1 ? 1 : -1;
        const same = (x, z)=>inn(x, z) === convex;
        const a = same(ox, oz - sz) && same(ox + sx, oz - sz);
        const b = same(ox - sx, oz) && same(ox - sx, oz + sz);
        return a && b ? 1 : a || b ? 0.6 : 0;
    };
    const corners = new Uint8Array(VERTS_X * (SIZE_Z + 1) * (MAX_LEVEL + 1));
    const squaredAt = (q)=>{
        let a = corners[q];
        if (a === 0) {
            const vx = q % VERTS_X, vz = Math.floor(q / VERTS_X) % (SIZE_Z + 1), level = Math.floor(q / (VERTS_X * (SIZE_Z + 1)));
            const yes = mustSquare(t, w, vx - 1, vz - 1, level) || mustSquare(t, w, vx, vz - 1, level) || mustSquare(t, w, vx - 1, vz, level) || mustSquare(t, w, vx, vz, level);
            corners[q] = a = yes ? 2 : 1;
        }
        return a === 2;
    };
    const squared = (vx, vz, level)=>{
        const q = vx + VERTS_X * (vz + (SIZE_Z + 1) * level);
        const yes = squaredAt(q);
        asked?.list?.add(q * 2 + (yes ? 1 : 0));
        return yes;
    };
    const builtIn = (x, z, lo, hi)=>{
        if (w.floors.has(key(x, lo, z))) return true;
        for(let y = lo; y < hi; y++)if (w.blocks.has(key(x, y, z))) return true;
        return false;
    };
    return {
        seed,
        h,
        mat: (x, z)=>inColumnBounds(x, z) ? t.material[columnIndex(x, z)] : MAT.water,
        radius (vx, vz, level) {
            if (squared(vx, vz, level)) return Math.min(TERRAIN.radiusBuilt, TERRAIN.radius);
            const r = Math.max(0.05, TERRAIN.radius - TERRAIN.radiusVary * rand(seed, 'r', vx, vz));
            const st = straightAt(vx, vz, level);
            return st > 0 ? r + (0.5 - r) * st : r;
        },
        straight (vx, vz, level) {
            return squared(vx, vz, level) ? 0 : straightAt(vx, vz, level);
        },
        warp (x, z) {
            const a = TERRAIN.wobble * 2;
            return [
                x + (vnoise(seed ^ 0x51, x * 0.83, z * 0.83) - 0.5) * a,
                z + (vnoise(seed ^ 0xa7, x * 0.83, z * 0.83) - 0.5) * a
            ];
        },
        built (x, z, lo, hi) {
            if (!inColumnBounds(x, z)) return false;
            const yes = builtIn(x, z, lo, hi);
            asked?.list?.add(BUILT_Q + ((columnIndex(x, z) * 16 + lo) * 16 + hi) * 2 + (yes ? 1 : 0));
            return yes;
        },
        shelf (x, z, level) {
            const n = vnoise(seed ^ 0x1ed + level * 977, x * 0.5, z * 0.5);
            const t = Math.min(1, Math.max(0, (n - 0.5) / 0.2));
            return t * t * (3 - 2 * t);
        },
        holds (question) {
            const was = (question & 1) === 1;
            if (question < BUILT_Q) return squaredAt(question >> 1) === was;
            const q = question - BUILT_Q >> 1;
            const col = q >> 8;
            return builtIn(col % SIZE_X, col / SIZE_X | 0, q >> 4 & 15, q & 15) === was;
        }
    };
}
function edgeKind(g, hx, hz, lx, lz, level) {
    const hi = g.h(hx, hz), lo = g.h(lx, lz);
    const m = g.mat(hx, hz);
    const shore = hi - lo >= 2 || m === MAT.rock ? 'rock' : m === MAT.sand ? 'sand' : 'earth';
    const atWater = level === 1 && lo === 0;
    const grassBank = atWater && hi === 1 && m === MAT.grass;
    const run = shore === 'sand' ? TERRAIN.beachRun : grassBank ? TERRAIN.bankRun : atWater ? TERRAIN.shoreRun : shore === 'earth' ? TERRAIN.earthRun : TERRAIN.rockRun;
    const ledgeLevel = lo + Math.max(1, Math.floor((hi - lo) / 2));
    const shelf = hi > level && level === ledgeLevel && !atWater && !g.built(lx, lz, lo, hi) ? 1 : 0;
    return {
        shore,
        run,
        rock: shore === 'rock' ? 1 : 0,
        lip: shore !== 'sand' && m === MAT.grass && hi === level ? 1 : 0,
        shelf
    };
}
const harder = (a, b)=>HARDNESS[b.shore] > HARDNESS[a.shore] ? b.shore : a.shore;
function upTri(b, p0, p1, p2, e0, e1, e2) {
    const cross = (p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2]);
    if (cross >= 0) b.tri(p0, p1, p2, {
        edge: [
            e0,
            e1,
            e2
        ]
    });
    else b.tri(p0, p2, p1, {
        edge: [
            e0,
            e2,
            e1
        ]
    });
}
const mixRgb = (a, c, t)=>[
        Math.round(a[0] + (c[0] - a[0]) * t),
        Math.round(a[1] + (c[1] - a[1]) * t),
        Math.round(a[2] + (c[2] - a[2]) * t)
    ];
const lerpTop = (a, c, t)=>({
        p: [
            a.p[0] + (c.p[0] - a.p[0]) * t,
            a.p[1],
            a.p[2] + (c.p[2] - a.p[2]) * t
        ],
        e: a.e + (c.e - a.e) * t,
        r: a.r + (c.r - a.r) * t
    });
const ROCK_DEPTH = 3;
function rockiness(g, v) {
    const [x, , z] = v.p;
    const wander = vnoise(g.seed ^ 0x3c1, x * 1.6, z * 1.6) - 0.5 + (vnoise(g.seed ^ 0x77d, x * 4.3, z * 4.3) - 0.5) * 0.35;
    const t = vnoise(g.seed ^ 0x5a9, x * 2.9, z * 2.9);
    const tuft = t > 0.74 ? (t - 0.74) * 4 * TERRAIN.rockTufts * 4 : 0;
    return v.r + wander * TERRAIN.rockWander - tuft;
}
function splitTop(b, g, level, a, c, d, depth) {
    const ra = rockiness(g, a), rc = rockiness(g, c), rd = rockiness(g, d);
    const lo = Math.min(ra, rc, rd), hi = Math.max(ra, rc, rd);
    const margin = 1.1 * TERRAIN.rockWander * (0.5 / (1 << depth)) + 0.03;
    if (depth < ROCK_DEPTH && lo < 0.5 + margin && hi > 0.5 - margin) {
        const ac = lerpTop(a, c, 0.5), cd = lerpTop(c, d, 0.5), da = lerpTop(d, a, 0.5);
        splitTop(b, g, level, a, ac, da, depth + 1);
        splitTop(b, g, level, ac, c, cd, depth + 1);
        splitTop(b, g, level, da, cd, d, depth + 1);
        splitTop(b, g, level, ac, cd, da, depth + 1);
        return;
    }
    const vs = [
        a,
        c,
        d
    ], rs = [
        ra,
        rc,
        rd
    ];
    const rockPoly = [], grassPoly = [];
    for(let i = 0; i < 3; i++){
        const p = vs[i], q = vs[(i + 1) % 3], rp = rs[i], rq = rs[(i + 1) % 3];
        (rp >= 0.5 ? rockPoly : grassPoly).push([
            p,
            rp
        ]);
        if (rp >= 0.5 !== rq >= 0.5) {
            const cut = lerpTop(p, q, (0.5 - rp) / (rq - rp));
            rockPoly.push([
                cut,
                0.5
            ]);
            grassPoly.push([
                cut,
                0.5
            ]);
        }
    }
    const grass = terraceGrass(level), dry = parseColor(TERRAIN.grassDry), stone = parseColor(TERRAIN.rockTop), moss = parseColor(TERRAIN.rockMoss);
    const fan = (poly, rock)=>{
        if (poly.length < 3) return;
        if (rock) b.setPattern(PATTERN.rock).setInk(`ground${level}`);
        else b.setPattern(PATTERN.grass).setInk(`ground${level}`);
        const col = ([v, r])=>rock ? mixRgb(stone, moss, Math.min(1, Math.max(0, (0.78 - r) / 0.28)) * 0.55) : mixRgb(grass, dry, Math.min(1, Math.max(0, (r - 0.12) / 0.38)) * 0.8 * Math.min(1, v.e));
        for(let i = 1; i + 1 < poly.length; i++){
            const p0 = poly[0], p1 = poly[i], p2 = poly[i + 1];
            const e = rock ? [
                EDGE_FAR,
                EDGE_FAR,
                EDGE_FAR
            ] : [
                p0[0].e,
                p1[0].e,
                p2[0].e
            ];
            const cross = (p1[0].p[2] - p0[0].p[2]) * (p2[0].p[0] - p0[0].p[0]) - (p1[0].p[0] - p0[0].p[0]) * (p2[0].p[2] - p0[0].p[2]);
            if (cross >= 0) b.tri(p0[0].p, p1[0].p, p2[0].p, {
                edge: e,
                colors: [
                    col(p0),
                    col(p1),
                    col(p2)
                ]
            });
            else b.tri(p0[0].p, p2[0].p, p1[0].p, {
                edge: [
                    e[0],
                    e[2],
                    e[1]
                ],
                colors: [
                    col(p0),
                    col(p2),
                    col(p1)
                ]
            });
        }
    };
    fan(rockPoly, true);
    fan(grassPoly, false);
}
function convexOrFillet(inA, inB, inC, inD) {
    return inA && !inB && !inC || !inA && inB && inC && inD;
}
function wallQuad(b, lo0, lo1, hi1, hi0, n0lo, n1lo, n1hi, n0hi, e0 = EDGE_FAR, e1 = EDGE_FAR) {
    const ux = lo1[0] - lo0[0], uy = lo1[1] - lo0[1], uz = lo1[2] - lo0[2];
    const vx = hi0[0] - lo0[0], vy = hi0[1] - lo0[1], vz = hi0[2] - lo0[2];
    const facing = (uy * vz - uz * vy) * n0lo[0] + (uz * vx - ux * vz) * n0lo[1] + (ux * vy - uy * vx) * n0lo[2];
    if (facing >= 0) b.quad(lo0, lo1, hi1, hi0, {
        normals: [
            n0lo,
            n1lo,
            n1hi,
            n0hi
        ],
        edge: [
            e0,
            e1,
            e1,
            e0
        ]
    });
    else b.quad(lo1, lo0, hi0, hi1, {
        normals: [
            n1lo,
            n0lo,
            n0hi,
            n1hi
        ],
        edge: [
            e1,
            e0,
            e0,
            e1
        ]
    });
}
function emitBank(b, pts, shore, yb, yt, level) {
    if (pts.length < 2) return;
    const sand = shore === 'sand';
    const lipOf = (w)=>{
        if (sand) return 0;
        const ledge = Math.min(1, w.out / 0.05);
        return Math.min(TERRAIN.turf * (1 - 0.4 * w.rock), (yt - yb) * 0.4) * Math.max(w.lip, ledge);
    };
    if (sand) b.setColor(PALETTE.sand).setPattern(PATTERN.sand).setInk(`ground${level}`);
    else b.setColor(PALETTE.rock).setPattern(PATTERN.rock).setInk('bank');
    const top = (w, y, extra = 0)=>[
            w.x + w.nx * (w.out + extra),
            y,
            w.z + w.nz * (w.out + extra)
        ];
    for(let i = 0; i + 1 < pts.length; i++){
        const p = pts[i], q = pts[i + 1];
        const slope = (w)=>{
            const rise = yt - lipOf(w) - yb;
            const len = Math.hypot(rise, w.run) || 1;
            return [
                w.nx * rise / len,
                w.run / len,
                w.nz * rise / len
            ];
        };
        const crown = (w)=>sand ? norm([
                w.nx * 0.5,
                1,
                w.nz * 0.5
            ]) : slope(w);
        wallQuad(b, top(p, yb, p.run), top(q, yb, q.run), top(q, yt - lipOf(q)), top(p, yt - lipOf(p)), slope(p), slope(q), crown(q), crown(p), sand ? EDGE_FAR : p.rock, sand ? EDGE_FAR : q.rock);
    }
    if (sand) return;
    b.setColor(PALETTE.grassSide).setPattern(PATTERN.none).setInk('turf');
    for(let i = 0; i + 1 < pts.length; i++){
        const p = pts[i], q = pts[i + 1];
        const lp = lipOf(p), lq = lipOf(q);
        if (lp < 0.004 && lq < 0.004) continue;
        const np = [
            p.nx,
            0,
            p.nz
        ], nq = [
            q.nx,
            0,
            q.nz
        ];
        const over = (l)=>TERRAIN.turfOut * Math.min(1, l / 0.03);
        wallQuad(b, top(p, yt - lp, over(lp)), top(q, yt - lq, over(lq)), top(q, yt), top(p, yt), np, nq, nq, np);
    }
    b.setColor(terraceGrass(level)).setPattern(PATTERN.grass).setInk(`ground${level}`);
    for(let i = 0; i + 1 < pts.length; i++){
        const p = pts[i], q = pts[i + 1];
        if (p.out < 0.004 && q.out < 0.004) continue;
        const p0 = [
            p.x,
            yt,
            p.z
        ], q0 = [
            q.x,
            yt,
            q.z
        ];
        upTri(b, p0, q0, top(q, yt), EDGE_FAR, EDGE_FAR, EDGE_FAR);
        upTri(b, p0, top(q, yt), top(p, yt), EDGE_FAR, EDGE_FAR, EDGE_FAR);
    }
}
function norm(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [
        v[0] / len,
        v[1] / len,
        v[2] / len
    ];
}
function emitQuarter(b, g, x, z, sx, sz, level) {
    const hA = g.h(x, z), hB = g.h(x + sx, z), hC = g.h(x, z + sz), hD = g.h(x + sx, z + sz);
    const inA = hA >= level, inB = hB >= level, inC = hC >= level, inD = hD >= level;
    const fillet = !inA && inB && inC && inD;
    if (!inA && !fillet) return;
    if (hA > level && hB > level && hC > level && hD > level) return;
    const vx = x + (sx > 0 ? 1 : 0), vz = z + (sz > 0 ? 1 : 0);
    const r = Math.min(0.5, g.radius(vx, vz, level));
    const yt = level * CELL_H;
    const world = (u, v, onOutline)=>{
        const px = vx - sx * u, pz = vz - sz * v;
        return onOutline ? g.warp(px, pz) : [
            px,
            pz
        ];
    };
    const val = (hh, m)=>hh < level ? null : hh === level && m === MAT.sand ? 0 : 1;
    const vA = val(hA, g.mat(x, z)), vB = val(hB, g.mat(x + sx, z)), vC = val(hC, g.mat(x, z + sz)), vD = val(hD, g.mat(x + sx, z + sz));
    const avg = (...vs)=>{
        let sum = 0, n = 0;
        for (const v of vs)if (v !== null) {
            sum += v;
            n++;
        }
        return n ? sum / n : 1;
    };
    const f00 = avg(vA, vB, vC, vD);
    const f11 = vA ?? f00, f10 = vA === null ? f00 : avg(vA, vC), f01 = vA === null ? f00 : avg(vA, vB);
    const field = (u, v)=>{
        const s = u * 2, t = v * 2;
        return f00 * (1 - s) * (1 - t) + f10 * s * (1 - t) + f01 * (1 - s) * t + f11 * s * t;
    };
    const rk = (hh, m)=>hh === level ? m === MAT.rock ? 1 : 0 : null;
    const rA = rk(hA, g.mat(x, z)), rB = rk(hB, g.mat(x + sx, z)), rC = rk(hC, g.mat(x, z + sz)), rD = rk(hD, g.mat(x + sx, z + sz));
    const rocky = rA === 1 || rB === 1 || rC === 1 || rD === 1;
    const r00 = avg(rA, rB, rC, rD);
    const r11 = rA ?? r00, r10 = rA === null ? r00 : avg(rA, rC), r01 = rA === null ? r00 : avg(rA, rB);
    const rockField = (u, v)=>{
        const s = u * 2, t = v * 2;
        return r00 * (1 - s) * (1 - t) + r10 * s * (1 - t) + r01 * (1 - s) * t + r11 * s * t;
    };
    b.setColor(terraceGrass(level)).setPattern(PATTERN.grass).setInk(`ground${level}`);
    const st = convexOrFillet(inA, inB, inC, inD) ? g.straight(vx, vz, level) : 0;
    const arc = (i)=>{
        const phi = i / ARC * (Math.PI / 2);
        const t = i / ARC;
        return [
            r - r * Math.sin(phi) + (r * (1 - t) - (r - r * Math.sin(phi))) * st,
            r - r * Math.cos(phi) + (r * t - (r - r * Math.cos(phi))) * st
        ];
    };
    const bend = (i)=>{
        const phi = i / ARC * (Math.PI / 2);
        const nu = Math.sin(phi) + (Math.SQRT1_2 - Math.sin(phi)) * st, nv = Math.cos(phi) + (Math.SQRT1_2 - Math.cos(phi)) * st;
        const len = Math.hypot(nu, nv) || 1;
        return [
            nu / len,
            nv / len
        ];
    };
    let hub = [
        0.5,
        0.5
    ];
    const poly = [];
    const convex = inA && !inB && !inC;
    if (fillet) {
        hub = [
            0,
            0
        ];
        for(let i = 0; i <= ARC; i++)poly.push([
            ...arc(i),
            true
        ]);
    } else if (convex) {
        for(let i = 0; i <= ARC; i++)poly.push([
            ...arc(i),
            true
        ]);
        if (r < 0.5) poly.push([
            0,
            0.5,
            true
        ]);
        poly.push([
            0.5,
            0.5,
            false
        ]);
        if (r < 0.5) poly.push([
            0.5,
            0,
            true
        ]);
    } else {
        const filletInB = !inB && inC && inD, filletInC = inB && !inC && inD;
        poly.push([
            0,
            0,
            !(inB && inC) && !filletInB && !filletInC
        ]);
        if (filletInC) poly.push([
            r,
            0,
            true
        ]);
        poly.push([
            0.5,
            0,
            !inC
        ]);
        poly.push([
            0.5,
            0.5,
            false
        ]);
        poly.push([
            0,
            0.5,
            !inB
        ]);
        if (filletInB) poly.push([
            0,
            r,
            true
        ]);
    }
    const at = (p)=>{
        const [px, pz] = world(p[0], p[1], p[2]);
        return [
            px,
            yt,
            pz
        ];
    };
    const hubAt = [
        vx - sx * hub[0],
        yt,
        vz - sz * hub[1]
    ];
    const hubField = field(hub[0], hub[1]);
    const isHub = (p)=>p[0] === hub[0] && p[1] === hub[1];
    const topV = (p)=>{
        const onOutline = p.length === 3 && p[2];
        const [px, pz] = world(p[0], p[1], onOutline);
        return {
            p: [
                px,
                yt,
                pz
            ],
            e: field(p[0], p[1]),
            r: rockField(p[0], p[1])
        };
    };
    const hubV = {
        p: hubAt,
        e: hubField,
        r: rockField(hub[0], hub[1])
    };
    for(let i = 0; i < poly.length; i++){
        const p = poly[i], q = poly[(i + 1) % poly.length];
        if (isHub(p) || isHub(q)) continue;
        if (fillet && i === poly.length - 1) continue;
        if (rocky) splitTop(b, g, level, hubV, topV(p), topV(q), 0);
        else upTri(b, hubAt, at(p), at(q), hubField, field(p[0], p[1]), field(q[0], q[1]));
    }
    if (rocky) b.setColor(terraceGrass(level)).setPattern(PATTERN.grass).setInk(`ground${level}`);
    const yb = level === 1 ? SEA_Y - UNDER_SEA : (level - 1) * CELL_H;
    const point = (u, v, nu, nv, k, cap = Infinity)=>{
        const [px, pz] = world(u, v, true);
        const run = Math.min(cap, k.run);
        const out = Math.min(Math.max(0, cap - run), k.shelf * TERRAIN.ledge * g.shelf(px, pz, level));
        return {
            ...k,
            run,
            x: px,
            z: pz,
            nx: -sx * nu,
            nz: -sz * nv,
            out
        };
    };
    if (fillet) {
        const kB = edgeKind(g, x + sx, z, x, z, level), kC = edgeKind(g, x, z + sz, x, z, level);
        const pts = [];
        for(let i = 0; i <= ARC; i++){
            const [u, v] = arc(i);
            const [nu, nv] = bend(i);
            pts.push(point(u, v, nu, nv, blend(kC, kB, i / ARC), r * 0.8));
        }
        emitBank(b, pts, harder(kB, kC), yb, yt, level);
        return;
    }
    const kB = !inB ? edgeKind(g, x, z, x + sx, z, level) : null;
    const kC = !inC ? edgeKind(g, x, z, x, z + sz, level) : null;
    if (kB && kC) {
        const pts = [];
        for(let i = 0; i <= ARC; i++){
            const [u, v] = arc(i);
            const [nu, nv] = bend(i);
            pts.push(point(u, v, -nu, -nv, blend(kC, kB, i / ARC)));
        }
        emitBank(b, pts, harder(kB, kC), yb, yt, level);
    }
    if (kB) {
        const straightOn = inC && !inD;
        const t = straightOn ? 0 : r;
        if (t < 0.5) {
            const atCorner = straightOn ? blend(kB, edgeKind(g, x, z + sz, x + sx, z + sz, level), 0.5) : kB;
            emitBank(b, [
                point(0, t, -1, 0, atCorner),
                point(0, 0.5, -1, 0, kB)
            ], kB.shore, yb, yt, level);
        }
    }
    if (kC) {
        const straightOn = inB && !inD;
        const t = straightOn ? 0 : r;
        if (t < 0.5) {
            const atCorner = straightOn ? blend(kC, edgeKind(g, x + sx, z, x + sx, z + sz, level), 0.5) : kC;
            emitBank(b, [
                point(t, 0, 0, -1, atCorner),
                point(0.5, 0, 0, -1, kC)
            ], kC.shore, yb, yt, level);
        }
    }
}
function emitScree(b, g, x, z) {
    const lo = g.h(x, z);
    if (lo < 1 || g.built(x, z, lo, lo + 1)) return;
    const sides = [
        [
            1,
            0
        ],
        [
            -1,
            0
        ],
        [
            0,
            1
        ],
        [
            0,
            -1
        ]
    ];
    for(let d = 0; d < 4; d++){
        const [dx, dz] = sides[d];
        const hi = g.h(x + dx, z + dz);
        if (hi - lo < TERRAIN.screeDrop || g.mat(x + dx, z + dz) !== MAT.rock) continue;
        const n = 1 + Math.floor(rand(g.seed, 'scree', x, z, d) * Math.min(4, hi - lo));
        for(let k = 0; k < n; k++){
            const along = 0.12 + 0.76 * rand(g.seed, 'screeA', x, z, d, k);
            const out = 0.1 + 0.32 * rand(g.seed, 'screeO', x, z, d, k) ** 1.5;
            const cx = x + 0.5 + dx * (0.5 - out) + (dz !== 0 ? along - 0.5 : 0);
            const cz = z + 0.5 + dz * (0.5 - out) + (dx !== 0 ? along - 0.5 : 0);
            const r = 0.05 + 0.08 * rand(g.seed, 'screeR', x, z, d, k) * (1.2 - out);
            const tone = 0.9 + 0.14 * rand(g.seed, 'screeT', x, z, d, k);
            const base = parseColor(PALETTE.rock);
            b.setColor([
                Math.round(base[0] * tone),
                Math.round(base[1] * tone),
                Math.round(base[2] * tone)
            ]).setPattern(PATTERN.rock).setEdge(EDGE_FAR).setInk(`scree${x},${z},${d},${k}`);
            b.push();
            b.translate(cx, lo * CELL_H - 0.01, cz);
            b.rotateY(rand(g.seed, 'screeY', x, z, d, k) * Math.PI * 2);
            b.scale(1, 1, 0.7 + 0.5 * rand(g.seed, 'screeS', x, z, d, k));
            b.lathe([
                [
                    r,
                    0
                ],
                [
                    r * 0.85,
                    r * 0.55
                ],
                [
                    r * 0.4,
                    r * 0.95
                ],
                [
                    0,
                    r * 1.05
                ]
            ], {
                segments: 5,
                smooth: false
            });
            b.pop();
        }
    }
}
function intoSlab(x, z) {
    const R = TERRAIN.slabRadius;
    const cx = x < R ? R : x > SIZE_X - R ? SIZE_X - R : x;
    const cz = z < R ? R : z > SIZE_Z - R ? SIZE_Z - R : z;
    const dx = x - cx, dz = z - cz;
    const d = Math.hypot(dx, dz);
    return d <= R || d === 0 ? [
        x,
        z
    ] : [
        cx + dx / d * R,
        cz + dz / d * R
    ];
}
function shoreDistance(g, px, pz) {
    const bx = Math.floor(px), bz = Math.floor(pz);
    let best = SEA_FAR;
    const wet = (CELL_H - SEA_Y) / (CELL_H - SEA_Y + UNDER_SEA);
    for(let cz = bz - 2; cz <= bz + 2; cz++){
        for(let cx = bx - 2; cx <= bx + 2; cx++){
            if (g.h(cx, cz) < 1) continue;
            const qx = px - (cx + 0.5), qz = pz - (cz + 0.5);
            const ex = qx >= 0 ? 1 : -1, ez = qz >= 0 ? 1 : -1;
            const cvx = cx + (ex > 0 ? 1 : 0), cvz = cz + (ez > 0 ? 1 : 0);
            const convex = g.h(cx + ex, cz) < 1 && g.h(cx, cz + ez) < 1;
            const round = convex ? Math.min(0.5, g.radius(cvx, cvz, 1)) : 0;
            const ax = Math.abs(qx) - 0.5 + round, az = Math.abs(qz) - 0.5 + round;
            let d = Math.hypot(Math.max(ax, 0), Math.max(az, 0)) + Math.min(Math.max(ax, az), 0) - round;
            const st = convex ? g.straight(cvx, cvz, 1) : 0;
            if (st > 0) {
                const bx0 = Math.abs(qx) - 0.5, bz0 = Math.abs(qz) - 0.5;
                const box = Math.hypot(Math.max(bx0, 0), Math.max(bz0, 0)) + Math.min(Math.max(bx0, bz0), 0);
                d += (Math.max(box, (bx0 + bz0 + round) / Math.SQRT2) - d) * st;
            }
            const low = g.h(cx, cz) === 1;
            const run = (low && g.mat(cx, cz) === MAT.sand ? TERRAIN.beachRun : low && g.mat(cx, cz) === MAT.grass ? TERRAIN.bankRun : TERRAIN.shoreRun) * wet;
            if (d - run < best) best = d - run;
        }
    }
    for(let cz = bz - 1; cz <= bz + 1; cz++){
        for(let cx = bx - 1; cx <= bx + 1; cx++){
            if (g.h(cx, cz) !== 0 || g.mat(cx, cz) !== MAT_RIVER) continue;
            for (const [sx, sz] of [
                [
                    1,
                    1
                ],
                [
                    1,
                    -1
                ],
                [
                    -1,
                    1
                ],
                [
                    -1,
                    -1
                ]
            ]){
                if (g.h(cx + sx, cz) < 1 || g.h(cx, cz + sz) < 1 || g.h(cx + sx, cz + sz) < 1) continue;
                const vx = cx + (sx > 0 ? 1 : 0), vz = cz + (sz > 0 ? 1 : 0);
                const r = Math.min(0.5, g.radius(vx, vz, 1)), st = g.straight(vx, vz, 1);
                const u = (vx - px) * sx, v = (vz - pz) * sz;
                if (u < -0.05 || v < -0.05 || u > 1.5 || v > 1.5) continue;
                const arc = u < r && v < r ? r - Math.hypot(u - r, v - r) : Math.min(Math.hypot(u - r, v), Math.hypot(u, v - r));
                const chord = (u + v - r) / Math.SQRT2;
                const d = arc + (chord - arc) * st - TERRAIN.bankRun * wet * 0.8;
                if (d < best) best = d;
            }
        }
    }
    return Math.max(0, best);
}
export const PATTERN_RIVER = 40;
const riverFields = new WeakMap();
function riverField(t) {
    if (riverFields.has(t)) return riverFields.get(t);
    const n = SIZE_X * SIZE_Z;
    const isRiver = (i)=>t.material[i] === MAT_RIVER;
    let any = false;
    for(let i = 0; i < n && !any; i++)any = isRiver(i);
    if (!any) {
        riverFields.set(t, null);
        return null;
    }
    const water = (i)=>t.height[i] === 0;
    const bfs = (from, through)=>{
        const d = new Int32Array(n).fill(-1);
        const q = [];
        for(let i = 0; i < n; i++)if (from(i)) {
            d[i] = 0;
            q.push(i);
        }
        for(let k = 0; k < q.length; k++){
            const i = q[k], x = i % SIZE_X, z = i / SIZE_X | 0;
            for (const [dx, dz] of [
                [
                    1,
                    0
                ],
                [
                    -1,
                    0
                ],
                [
                    0,
                    1
                ],
                [
                    0,
                    -1
                ]
            ]){
                const nx = x + dx, nz = z + dz;
                if (!inColumnBounds(nx, nz)) continue;
                const j = columnIndex(nx, nz);
                if (d[j] === -1 && through(j)) {
                    d[j] = d[i] + 1;
                    q.push(j);
                }
            }
        }
        return d;
    };
    const up = bfs((i)=>water(i) && !isRiver(i), isRiver);
    const out = bfs(isRiver, (i)=>water(i) && !isRiver(i));
    const pot = new Float32Array(n);
    const riv = new Float32Array(n);
    for(let i = 0; i < n; i++){
        if (!water(i)) continue;
        if (isRiver(i)) {
            pot[i] = -Math.max(1, up[i] < 0 ? 1 : up[i]);
            riv[i] = 1;
        } else {
            pot[i] = out[i] < 0 ? 99 : out[i];
            riv[i] = out[i] < 0 ? 0 : Math.max(0, 1 - out[i] / 4);
        }
    }
    let fx = new Float32Array(n), fz = new Float32Array(n);
    for(let i = 0; i < n; i++){
        if (!water(i) || riv[i] === 0) continue;
        const x = i % SIZE_X, z = i / SIZE_X | 0;
        let gx = 0, gz = 0;
        for (const [dx, dz] of [
            [
                1,
                0
            ],
            [
                -1,
                0
            ],
            [
                0,
                1
            ],
            [
                0,
                -1
            ]
        ]){
            if (!inColumnBounds(x + dx, z + dz)) continue;
            const j = columnIndex(x + dx, z + dz);
            if (!water(j)) continue;
            const dp = Math.min(3, pot[j] - pot[i]);
            gx += dx * dp;
            gz += dz * dp;
        }
        fx[i] = gx;
        fz[i] = gz;
    }
    for(let pass = 0; pass < 3; pass++){
        const nx = fx.slice(), nz = fz.slice();
        for(let i = 0; i < n; i++){
            if (!water(i) || riv[i] === 0) continue;
            const x = i % SIZE_X, z = i / SIZE_X | 0;
            for (const [dx, dz] of [
                [
                    1,
                    0
                ],
                [
                    -1,
                    0
                ],
                [
                    0,
                    1
                ],
                [
                    0,
                    -1
                ]
            ]){
                if (!inColumnBounds(x + dx, z + dz)) continue;
                const j = columnIndex(x + dx, z + dz);
                if (!water(j) || riv[j] === 0) continue;
                nx[i] += fx[j] * 0.5;
                nz[i] += fz[j] * 0.5;
            }
        }
        fx = nx;
        fz = nz;
    }
    for(let i = 0; i < n; i++){
        const l = Math.hypot(fx[i], fz[i]);
        if (l > 1e-6) {
            fx[i] = fx[i] / l;
            fz[i] = fz[i] / l;
        }
    }
    const lr = riv.slice(), lx = fx.slice(), lz = fz.slice();
    for(let i = 0; i < n; i++){
        if (water(i)) continue;
        const x = i % SIZE_X, z = i / SIZE_X | 0;
        let sr = 0, sx = 0, sz = 0, k = 0;
        for (const [dx, dz] of [
            [
                1,
                0
            ],
            [
                -1,
                0
            ],
            [
                0,
                1
            ],
            [
                0,
                -1
            ]
        ]){
            if (!inColumnBounds(x + dx, z + dz)) continue;
            const j = columnIndex(x + dx, z + dz);
            if (!water(j)) continue;
            sr += riv[j];
            sx += fx[j];
            sz += fz[j];
            k++;
        }
        if (k) {
            lr[i] = sr / k;
            lx[i] = sx / k;
            lz[i] = sz / k;
        }
    }
    const f = {
        riv: lr,
        fx: lx,
        fz: lz
    };
    riverFields.set(t, f);
    return f;
}
function sampleField(a, px, pz) {
    const fx = px - 0.5, fz = pz - 0.5;
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const v = (x, z)=>a[columnIndex(Math.min(SIZE_X - 1, Math.max(0, x)), Math.min(SIZE_Z - 1, Math.max(0, z)))];
    return (v(ix, iz) * (1 - tx) + v(ix + 1, iz) * tx) * (1 - tz) + (v(ix, iz + 1) * (1 - tx) + v(ix + 1, iz + 1) * tx) * tz;
}
function emitSea(b, g, x, z, rf = null) {
    let open = false, near = false;
    for(let dz = -2; dz <= 2; dz++){
        for(let dx = -2; dx <= 2; dx++){
            const land = g.h(x + dx, z + dz) > 0;
            if (land) near = true;
            else if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) open = true;
        }
    }
    if (!open) return;
    const y = SEA_Y;
    const vert = (px, pz)=>{
        const [sx, sz] = intoSlab(px, pz);
        return {
            p: [
                sx,
                y,
                sz
            ],
            e: near ? shoreDistance(g, sx, sz) : SEA_FAR
        };
    };
    let rivered = false;
    if (rf) {
        for(let dz = -1; dz <= 1 && !rivered; dz++)for(let dx = -1; dx <= 1; dx++)if (inColumnBounds(x + dx, z + dz) && rf.riv[columnIndex(x + dx, z + dz)] > 0) rivered = true;
    }
    if (rf && rivered) {
        b.setPattern(PATTERN_RIVER);
        const n = SEA_GRID;
        const grid = [];
        for(let j = 0; j <= n; j++){
            for(let i = 0; i <= n; i++){
                const v = vert(x + i / n, z + j / n);
                const px = x + i / n, pz = z + j / n;
                const r = Math.min(1, Math.max(0, sampleField(rf.riv, px, pz)));
                let fx = sampleField(rf.fx, px, pz), fz = sampleField(rf.fz, px, pz);
                const l = Math.hypot(fx, fz) || 1;
                fx /= l;
                fz /= l;
                grid.push({
                    ...v,
                    c: [
                        Math.round(r * 255),
                        Math.round(127.5 + 127 * fx),
                        Math.round(127.5 + 127 * fz)
                    ]
                });
            }
        }
        for(let j = 0; j < n; j++){
            for(let i = 0; i < n; i++){
                const a = grid[j * (n + 1) + i], c = grid[j * (n + 1) + i + 1], d = grid[(j + 1) * (n + 1) + i + 1], e = grid[(j + 1) * (n + 1) + i];
                b.tri(a.p, d.p, c.p, {
                    edge: [
                        a.e,
                        d.e,
                        c.e
                    ],
                    colors: [
                        a.c,
                        d.c,
                        c.c
                    ]
                });
                b.tri(a.p, e.p, d.p, {
                    edge: [
                        a.e,
                        e.e,
                        d.e
                    ],
                    colors: [
                        a.c,
                        e.c,
                        d.c
                    ]
                });
            }
        }
        b.setPattern(PATTERN.water);
        return;
    }
    if (near) {
        const n = SEA_GRID;
        const grid = [];
        for(let j = 0; j <= n; j++)for(let i = 0; i <= n; i++)grid.push(vert(x + i / n, z + j / n));
        for(let j = 0; j < n; j++){
            for(let i = 0; i < n; i++){
                const a = grid[j * (n + 1) + i], c = grid[j * (n + 1) + i + 1], d = grid[(j + 1) * (n + 1) + i + 1], e = grid[(j + 1) * (n + 1) + i];
                upTri(b, a.p, c.p, d.p, a.e, c.e, d.e);
                upTri(b, a.p, d.p, e.p, a.e, d.e, e.e);
            }
        }
        return;
    }
    const n = SEA_GRID;
    const hub = vert(x + 0.5, z + 0.5);
    const rim = [];
    for(let i = 0; i < n; i++)rim.push(vert(x + i / n, z));
    for(let i = 0; i < n; i++)rim.push(vert(x + 1, z + i / n));
    for(let i = 0; i < n; i++)rim.push(vert(x + 1 - i / n, z + 1));
    for(let i = 0; i < n; i++)rim.push(vert(x, z + 1 - i / n));
    for(let i = 0; i < rim.length; i++){
        const a = rim[i], c = rim[(i + 1) % rim.length];
        upTri(b, hub.p, a.p, c.p, hub.e, a.e, c.e);
    }
}
function slabOutline() {
    const R = TERRAIN.slabRadius;
    const out = [];
    const side = (x0, z0, x1, z1, nx, nz)=>{
        const len = Math.round(Math.hypot(x1 - x0, z1 - z0));
        for(let i = 0; i < len; i++)out.push({
            x: x0 + (x1 - x0) * i / len,
            z: z0 + (z1 - z0) * i / len,
            nx,
            nz
        });
    };
    const corner = (cx, cz, from)=>{
        const steps = 10;
        for(let i = 0; i < steps; i++){
            const a = from + i / steps * (Math.PI / 2);
            out.push({
                x: cx + Math.cos(a) * R,
                z: cz + Math.sin(a) * R,
                nx: Math.cos(a),
                nz: Math.sin(a)
            });
        }
    };
    side(R, 0, SIZE_X - R, 0, 0, -1);
    corner(SIZE_X - R, R, -Math.PI / 2);
    side(SIZE_X, R, SIZE_X, SIZE_Z - R, 1, 0);
    corner(SIZE_X - R, SIZE_Z - R, 0);
    side(SIZE_X - R, SIZE_Z, R, SIZE_Z, 0, 1);
    corner(R, SIZE_Z - R, Math.PI / 2);
    side(0, SIZE_Z - R, 0, R, -1, 0);
    corner(R, R, Math.PI);
    return out;
}
function emitSlab(b, chunk) {
    const outline = slabOutline();
    const y0 = SEA_Y, y1 = SEA_Y - TERRAIN.seaDepth, y2 = y1 - TERRAIN.earthDepth * 0.72, y3 = y1 - TERRAIN.earthDepth;
    const bands = [
        [
            y1,
            y0,
            PALETTE.seaSide,
            PATTERN.none,
            'seaside'
        ],
        [
            y2,
            y1,
            PALETTE.dirt,
            PATTERN.earth,
            'slab'
        ],
        [
            y3,
            y2,
            PALETTE.dirtDark,
            PATTERN.earth,
            'slabfoot'
        ]
    ];
    for(let i = 0; i < outline.length; i++){
        const p = outline[i], q = outline[(i + 1) % outline.length];
        const mx = Math.min(SIZE_X - 1, Math.max(0, Math.floor((p.x + q.x) / 2)));
        const mz = Math.min(SIZE_Z - 1, Math.max(0, Math.floor((p.z + q.z) / 2)));
        if (mx < chunk.x0 || mx > chunk.x1 || mz < chunk.z0 || mz > chunk.z1) continue;
        const np = [
            p.nx,
            0,
            p.nz
        ], nq = [
            q.nx,
            0,
            q.nz
        ];
        for (const [lo, hi, color, pattern, ink] of bands){
            b.setColor(color).setPattern(pattern).setInk(ink);
            wallQuad(b, [
                p.x,
                lo,
                p.z
            ], [
                q.x,
                lo,
                q.z
            ], [
                q.x,
                hi,
                q.z
            ], [
                p.x,
                hi,
                p.z
            ], np, nq, nq, np);
        }
    }
}
function emitColumn(b, g, x, z, rivers) {
    let top = 0;
    for(let dz = -1; dz <= 1; dz++)for(let dx = -1; dx <= 1; dx++)top = Math.max(top, g.h(x + dx, z + dz));
    for(let level = 1; level <= Math.min(top, MAX_LEVEL); level++){
        emitQuarter(b, g, x, z, -1, -1, level);
        emitQuarter(b, g, x, z, 1, -1, level);
        emitQuarter(b, g, x, z, -1, 1, level);
        emitQuarter(b, g, x, z, 1, 1, level);
    }
    emitScree(b, g, x, z);
    b.setColor(PALETTE.sea).setPattern(PATTERN.water).setInk('sea');
    emitSea(b, g, x, z, rivers);
}
export function buildTerrainChunk(chunk, plan) {
    const g = groundOf(plan);
    const rivers = riverField(plan.terrain);
    const b = new MeshBuilder({
        ink: 'terrain'
    });
    for(let z = chunk.z0; z <= chunk.z1; z++)for(let x = chunk.x0; x <= chunk.x1; x++)emitColumn(b, g, x, z, rivers);
    emitSlab(b, chunk);
    return b;
}
const keptChunks = new Map();
const NOTHING_ASKED = new Int32Array(0);
const cut = (m, from, to)=>({
        position: m.position.subarray(from * 3, to * 3),
        normal: m.normal.subarray(from * 3, to * 3),
        color: m.color.subarray(from * 3, to * 3),
        pattern: m.pattern.subarray(from, to),
        inkId: m.inkId.subarray(from, to),
        edge: m.edge.subarray(from, to),
        sway: m.sway.subarray(from, to)
    });
export function terrainChunkMesh(chunk, plan) {
    const id = `${chunk.cx}:${chunk.cz}`;
    const style = styleVersion();
    const last = keptChunks.get(id);
    const old = last && last.terrain === plan.terrain && last.style === style ? last : null;
    const asking = {
        list: null
    };
    const g = groundOf(plan, asking);
    const rivers = riverField(plan.terrain);
    const b = new MeshBuilder({
        ink: 'terrain'
    });
    const cells = (chunk.x1 - chunk.x0 + 1) * (chunk.z1 - chunk.z0 + 1);
    const starts = new Uint32Array(cells + 2);
    const asked = [];
    const runs = [];
    let at = 0;
    const add = (copy, from, to)=>{
        at += to - from;
        const run = runs[runs.length - 1];
        if (run && run.copy === copy && run.to === from) run.to = to;
        else if (to > from) runs.push({
            copy,
            from,
            to
        });
    };
    for(let i = 0, z = chunk.z0; z <= chunk.z1; z++){
        for(let x = chunk.x0; x <= chunk.x1; x++, i++){
            starts[i] = at;
            if (old && old.asked[i].every(g.holds)) {
                add(true, old.starts[i], old.starts[i + 1]);
                asked.push(old.asked[i]);
                continue;
            }
            const from = b.vertexCount;
            const list = asking.list = new Set();
            emitColumn(b, g, x, z, rivers);
            asking.list = null;
            add(false, from, b.vertexCount);
            asked.push(list.size > 0 ? Int32Array.from(list) : NOTHING_ASKED);
        }
    }
    starts[cells] = at;
    if (old) add(true, old.starts[cells], old.starts[cells + 1]);
    else {
        const from = b.vertexCount;
        emitSlab(b, chunk);
        add(false, from, b.vertexCount);
    }
    starts[cells + 1] = at;
    const drawn = b.build();
    const mesh = old ? mergeMeshes(runs.map((r)=>cut(r.copy ? old.mesh : drawn, r.from, r.to))) : drawn;
    keptChunks.set(id, {
        terrain: plan.terrain,
        style,
        mesh,
        starts,
        asked
    });
    return mesh;
}
export function buildTerrainColumns(cols, plan, ink = 'terrain') {
    const g = groundOf(plan);
    const b = new MeshBuilder({
        ink
    });
    for (const i of cols){
        const x = i % SIZE_X, z = i / SIZE_X | 0;
        const top = Math.min(g.h(x, z), MAX_LEVEL);
        for(let level = 1; level <= top; level++){
            emitQuarter(b, g, x, z, -1, -1, level);
            emitQuarter(b, g, x, z, 1, -1, level);
            emitQuarter(b, g, x, z, -1, 1, level);
            emitQuarter(b, g, x, z, 1, 1, level);
        }
    }
    return b;
}
export function terraceTops(cols, plan) {
    const g = groundOf(plan);
    const out = [];
    const done = new Set();
    const take = (col, x, z, level)=>{
        const id = `${x},${z},${level}`;
        if (done.has(id)) return;
        done.add(id);
        const b = new MeshBuilder({
            ink: 'top'
        });
        emitQuarter(b, g, x, z, -1, -1, level);
        emitQuarter(b, g, x, z, 1, -1, level);
        emitQuarter(b, g, x, z, -1, 1, level);
        emitQuarter(b, g, x, z, 1, 1, level);
        const m = b.build();
        const yt = level * CELL_H;
        const P = m.position, N = m.normal;
        for(let i = 0; i + 8 < P.length; i += 9){
            if (Math.abs(P[i + 1] - yt) > 1e-4 || Math.abs(P[i + 4] - yt) > 1e-4 || Math.abs(P[i + 7] - yt) > 1e-4) continue;
            if (N[i + 1] < 0.9) continue;
            out.push({
                col,
                tri: [
                    [
                        P[i],
                        yt,
                        P[i + 2]
                    ],
                    [
                        P[i + 3],
                        yt,
                        P[i + 5]
                    ],
                    [
                        P[i + 6],
                        yt,
                        P[i + 8]
                    ]
                ]
            });
        }
    };
    for (const i of cols){
        const x = i % SIZE_X, z = i / SIZE_X | 0;
        const level = Math.min(g.h(x, z), MAX_LEVEL);
        if (level < 1) continue;
        take(i, x, z, level);
        for(let dz = -1; dz <= 1; dz++){
            for(let dx = -1; dx <= 1; dx++){
                if ((dx || dz) && g.h(x + dx, z + dz) < level) take(i, x + dx, z + dz, level);
            }
        }
    }
    return out;
}
const landHashes = new Map();
function landHash(chunk, t) {
    const id = `${chunk.cx}:${chunk.cz}`;
    const last = landHashes.get(id);
    if (last?.terrain === t) return last;
    let hsh = hashCombine(t.seed, chunk.cx, chunk.cz);
    for(let z = chunk.z0 - 3; z <= chunk.z1 + 3; z++){
        for(let x = chunk.x0 - 3; x <= chunk.x1 + 3; x++){
            if (!inColumnBounds(x, z)) continue;
            const i = columnIndex(x, z);
            hsh = hashCombine(hsh, t.height[i], t.material[i]);
        }
    }
    const rf = riverField(t);
    if (rf) {
        for(let z = chunk.z0 - 1; z <= chunk.z1 + 1; z++){
            for(let x = chunk.x0 - 1; x <= chunk.x1 + 1; x++){
                if (!inColumnBounds(x, z)) continue;
                const i = columnIndex(x, z);
                if (rf.riv[i] === 0) continue;
                hsh = hashCombine(hsh, i, Math.round(rf.riv[i] * 64), Math.round(rf.fx[i] * 64), Math.round(rf.fz[i] * 64));
            }
        }
    }
    const steps = [];
    const h = (x, z)=>inColumnBounds(x, z) ? t.height[columnIndex(x, z)] : 0;
    for(let z = chunk.z0 - 2; z <= chunk.z1 + 2; z++){
        for(let x = chunk.x0 - 2; x <= chunk.x1 + 2; x++){
            if (!inColumnBounds(x, z)) continue;
            const here = h(x, z);
            let step = 0;
            for(let dz = -1; dz <= 1; dz++)for(let dx = -1; dx <= 1; dx++)step = Math.max(step, Math.abs(h(x + dx, z + dz) - here), h(x + dx, z + dz) - here);
            if (step === 0) continue;
            let top = here;
            for(let dz = -1; dz <= 1; dz++)for(let dx = -1; dx <= 1; dx++)top = Math.max(top, h(x + dx, z + dz));
            steps.push(x, z, here, top);
        }
    }
    const out = {
        terrain: t,
        land: hsh,
        steps: Int16Array.from(steps)
    };
    landHashes.set(id, out);
    return out;
}
export const terrainLayer = defineLayer({
    layer: 'terrain',
    build (chunk, plan) {
        return {
            mesh: terrainChunkMesh(chunk, plan),
            anchors: {}
        };
    },
    hash (chunk, plan) {
        const w = plan.world;
        const { land, steps } = landHash(chunk, plan.terrain);
        let hsh = land;
        for(let i = 0; i < steps.length; i += 4){
            const x = steps[i], z = steps[i + 1], here = steps[i + 2], top = steps[i + 3];
            let mask = w.floors.has(key(x, here, z)) ? 1 : 0;
            for(let y = here; y <= top; y++)if (w.blocks.has(key(x, y, z))) mask |= 2 << y - here;
            if (mask) hsh = hashCombine(hsh, x, z, mask);
        }
        return hsh;
    }
});
