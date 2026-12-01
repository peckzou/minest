import { DIR4, keyX, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { leftOf, rightOf } from '../house/outline.js';
const OVER = {
    eave: (i)=>i.eave,
    eave0: ()=>0,
    gutter: (i)=>i.into,
    rake: (i)=>i.rake,
    cut: ()=>0,
    inset: ()=>0,
    wall: (i)=>i.into
};
const IS_EAVE = {
    eave: true,
    eave0: true,
    gutter: true,
    rake: false,
    cut: false,
    inset: false,
    wall: false
};
const HAS_FASCIA = {
    eave: true,
    eave0: false,
    gutter: false,
    rake: true,
    cut: false,
    inset: false,
    wall: false
};
export function roofField(input) {
    const cells = new Set(input.cells);
    const has = (c)=>c !== NO_CELL && cells.has(c);
    const modes = new Map();
    const segs = [];
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const c of input.cells){
        const x = keyX(c), z = keyZ(c);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z + 1);
        for(let d = 0; d < 4; d = d + 1){
            if (has(neighbor(c, d))) continue;
            const m = input.mode(c, d);
            modes.set(c * 4 + d, m);
            if (!IS_EAVE[m]) continue;
            if (d === 0) segs.push({
                alongX: true,
                at: z,
                lo: x,
                hi: x + 1
            });
            else if (d === 2) segs.push({
                alongX: true,
                at: z + 1,
                lo: x,
                hi: x + 1
            });
            else if (d === 1) segs.push({
                alongX: false,
                at: x + 1,
                lo: z,
                hi: z + 1
            });
            else segs.push({
                alongX: false,
                at: x,
                lo: z,
                hi: z + 1
            });
        }
    }
    const mode = (c, d)=>modes.get(c * 4 + d) ?? null;
    const dist = (x, z)=>{
        let best = Infinity;
        for (const s of segs){
            const along = s.alongX ? x : z;
            const across = Math.abs((s.alongX ? z : x) - s.at);
            const over = along < s.lo ? s.lo - along : along > s.hi ? along - s.hi : 0;
            const d = across > over ? across : over;
            if (d < best) best = d;
        }
        return best === Infinity ? 0 : best;
    };
    let span = 0;
    for (const c of input.cells){
        for(let j = 0; j <= 2; j++)for(let i = 0; i <= 2; i++)span = Math.max(span, dist(keyX(c) + i / 2, keyZ(c) + j / 2));
    }
    const [r1, r2, r3] = input.rise;
    const table = span <= 0.5 ? r1 : span <= 1 ? r1 + (r2 - r1) * (span - 0.5) * 2 : span <= 1.5 ? r2 + (r3 - r2) * (span - 1) * 2 : r3 + (span - 1.5) * 0.12;
    const rise = span === 0 ? 0 : input.pitch !== undefined ? input.pitch * span + input.lift : Math.max(0.2, table + input.lift);
    const pitch = span === 0 ? 0 : rise / span;
    const reach = (cell, x, z)=>{
        const cx = keyX(cell), cz = keyZ(cell);
        let ex = x, ez = z, drop = 0;
        const side = (d, over)=>{
            const m = mode(cell, d);
            if (m === 'wall') return;
            if (d === 1 || d === 3) ex = d === 1 ? cx + 1 : cx;
            else ez = d === 2 ? cz + 1 : cz;
            if (m === 'eave') drop = Math.max(drop, over);
        };
        if (x > cx + 1) side(1, x - cx - 1);
        else if (x < cx) side(3, cx - x);
        if (z > cz + 1) side(2, z - cz - 1);
        else if (z < cz) side(0, cz - z);
        return dist(ex, ez) - drop;
    };
    const longX = x1 - x0 >= z1 - z0;
    const length = Math.max(1, longX ? x1 - x0 : z1 - z0);
    const planeAt = (cell, x, z)=>input.base + pitch * reach(cell, x, z);
    const heightAt = (cell, x, z)=>{
        const r = reach(cell, x, z);
        if (span === 0) return input.base;
        const w = Math.max(0, Math.min(1, r / span));
        const u = Math.max(0, Math.min(1, ((longX ? x : z) - (longX ? x0 : z0)) / length));
        const hand = w * w * (input.sag * 4 * u * (1 - u) + input.tilt * (u - 0.5));
        return input.base + pitch * r - hand;
    };
    const crest = (cell)=>{
        let best = {
            x: keyX(cell) + 0.5,
            z: keyZ(cell) + 0.5,
            y: -Infinity
        };
        for (const [i, j] of [
            [
                1,
                1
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
                2,
                1
            ],
            [
                1,
                2
            ],
            [
                0,
                0
            ],
            [
                2,
                0
            ],
            [
                0,
                2
            ],
            [
                2,
                2
            ]
        ]){
            const x = keyX(cell) + i / 2, z = keyZ(cell) + j / 2;
            const y = heightAt(cell, x, z);
            if (y > best.y + 1e-6) best = {
                x,
                z,
                y
            };
        }
        return best;
    };
    return {
        input,
        pitch,
        span,
        rise,
        has,
        mode,
        heightAt,
        planeAt,
        crest
    };
}
export function emitRoof(b, f, look) {
    const input = f.input;
    const faces = [];
    const tri = (cell, p, q, r)=>{
        const A = [
            p[0],
            f.planeAt(cell, p[0], p[1]),
            p[1]
        ];
        const B = [
            q[0],
            f.planeAt(cell, q[0], q[1]),
            q[1]
        ];
        const C = [
            r[0],
            f.planeAt(cell, r[0], r[1]),
            r[1]
        ];
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
        const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
        const n = [
            uy * vz - uz * vy,
            uz * vx - ux * vz,
            ux * vy - uy * vx
        ];
        const len = Math.hypot(n[0], n[1], n[2]);
        if (len < 1e-9) return;
        const P = [
            p[0],
            f.heightAt(cell, p[0], p[1]),
            p[1]
        ];
        const Q = [
            q[0],
            f.heightAt(cell, q[0], q[1]),
            q[1]
        ];
        const R = [
            r[0],
            f.heightAt(cell, r[0], r[1]),
            r[1]
        ];
        const tone = look.tone?.((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3);
        b.tri(P, Q, R, tone === undefined ? {
            normals: [
                n,
                n,
                n
            ]
        } : {
            normals: [
                n,
                n,
                n
            ],
            colors: [
                tone,
                tone,
                tone
            ]
        });
        if (look.cap) faces.push({
            v: [
                P,
                Q,
                R
            ],
            flat: [
                A,
                B,
                C
            ],
            n: [
                n[0] / len,
                n[1] / len,
                n[2] / len
            ]
        });
    };
    const patch = (cell, a, p, c, d)=>{
        const h = (q)=>f.planeAt(cell, q[0], q[1]);
        const mid = [
            (a[0] + p[0] + c[0] + d[0]) / 4,
            (a[1] + p[1] + c[1] + d[1]) / 4
        ];
        const hm = h(mid), ac = (h(a) + h(c)) / 2, pd = (h(p) + h(d)) / 2;
        if (Math.abs(ac - hm) < 1e-6) {
            tri(cell, a, p, c);
            tri(cell, a, c, d);
        } else if (Math.abs(pd - hm) < 1e-6) {
            tri(cell, a, p, d);
            tri(cell, p, c, d);
        } else {
            tri(cell, a, p, mid);
            tri(cell, p, c, mid);
            tri(cell, c, d, mid);
            tri(cell, d, a, mid);
        }
    };
    const soffit = (cell, a, p, c, d)=>{
        if (look.thick <= 0) return;
        const at = (q)=>[
                q[0],
                f.heightAt(cell, q[0], q[1]) - look.thick,
                q[1]
            ];
        b.quad(at(d), at(c), at(p), at(a));
    };
    const fascia = (cell, p, q)=>{
        if (look.thick <= 0) return;
        const yp = f.heightAt(cell, p[0], p[1]), yq = f.heightAt(cell, q[0], q[1]);
        b.quad([
            p[0],
            yp - look.thick,
            p[1]
        ], [
            q[0],
            yq - look.thick,
            q[1]
        ], [
            q[0],
            yq,
            q[1]
        ], [
            p[0],
            yp,
            p[1]
        ]);
    };
    const trimOf = (cell, d)=>f.mode(cell, d) === 'inset' ? input.trim ?? 0 : 0;
    b.with({
        color: look.color,
        pattern: look.pattern,
        ink: look.ink
    }, ()=>{
        for (const cell of input.cells){
            const cx = keyX(cell), cz = keyZ(cell);
            const x0 = cx + trimOf(cell, 3), x1 = cx + 1 - trimOf(cell, 1), z0 = cz + trimOf(cell, 0), z1 = cz + 1 - trimOf(cell, 2);
            for(let j = 0; j < 2; j++){
                for(let i = 0; i < 2; i++){
                    const xa = Math.max(x0, cx + i / 2), xb = Math.min(x1, cx + (i + 1) / 2), za = Math.max(z0, cz + j / 2), zb = Math.min(z1, cz + (j + 1) / 2);
                    patch(cell, [
                        xa,
                        za
                    ], [
                        xa,
                        zb
                    ], [
                        xb,
                        zb
                    ], [
                        xb,
                        za
                    ]);
                }
            }
        }
    });
    for (const cell of input.cells){
        for(let d = 0; d < 4; d = d + 1){
            const m = f.mode(cell, d);
            if (!m) continue;
            const o = OVER[m](input);
            const [dx, dz] = DIR4[d];
            const ox = keyX(cell) + 0.5 + 0.5 * dx, oz = keyZ(cell) + 0.5 + 0.5 * dz;
            const P = (t, a)=>[
                    ox + dz * (t - 0.5) + dx * a,
                    oz - dx * (t - 0.5) + dz * a
                ];
            const L = leftOf(d), R = rightOf(d);
            const concave = (lateral)=>{
                const n = neighbor(cell, lateral);
                if (!f.has(n)) return 0;
                const diag = neighbor(n, d);
                if (!f.has(diag)) return 0;
                const other = f.mode(diag, lateral === L ? R : L);
                return Math.min(o, other ? OVER[other](input) : 0);
            };
            if (o > 0) {
                const cl = Math.max(concave(L), f.has(neighbor(cell, L)) ? 0 : trimOf(cell, L));
                const cr = Math.max(concave(R), f.has(neighbor(cell, R)) ? 0 : trimOf(cell, R));
                const il = f.has(neighbor(cell, L)) ? 0 : trimOf(cell, L), ir = f.has(neighbor(cell, R)) ? 0 : trimOf(cell, R);
                b.with({
                    color: look.color,
                    pattern: look.pattern,
                    ink: look.ink
                }, ()=>{
                    patch(cell, P(il, 0), P(cl, o), P(0.5, o), P(0.5, 0));
                    patch(cell, P(0.5, 0), P(0.5, o), P(1 - cr, o), P(1 - ir, 0));
                });
                if (HAS_FASCIA[m]) {
                    b.with({
                        color: look.fascia,
                        ink: look.fasciaInk
                    }, ()=>{
                        fascia(cell, P(cl, o), P(0.5, o));
                        fascia(cell, P(0.5, o), P(1 - cr, o));
                        soffit(cell, P(il, 0), P(cl, o), P(0.5, o), P(0.5, 0));
                        soffit(cell, P(0.5, 0), P(0.5, o), P(1 - cr, o), P(1 - ir, 0));
                    });
                }
            }
            if (f.has(neighbor(cell, R))) continue;
            const mr = f.mode(cell, R);
            const or = mr ? OVER[mr](input) : 0;
            if (o > 0 && or > 0 && m !== 'wall' && mr !== 'wall') {
                const c0 = P(1, 0), c1 = P(1, o), c2 = P(1 + or, o), c3 = P(1 + or, 0);
                b.with({
                    color: look.color,
                    pattern: look.pattern,
                    ink: look.ink
                }, ()=>{
                    tri(cell, c0, c1, c2);
                    tri(cell, c0, c2, c3);
                });
                b.with({
                    color: look.fascia,
                    ink: look.fasciaInk
                }, ()=>{
                    if (HAS_FASCIA[m]) fascia(cell, c1, c2);
                    if (mr && HAS_FASCIA[mr]) fascia(cell, c2, c3);
                    if (HAS_FASCIA[m] || mr && HAS_FASCIA[mr]) soffit(cell, c0, c1, c2, c3);
                });
            } else if (o > 0 && or === 0 && HAS_FASCIA[m] && (mr === 'cut' || mr === 'eave0')) {
                b.with({
                    color: look.fascia,
                    ink: look.fasciaInk
                }, ()=>fascia(cell, P(1, o), P(1, 0)));
            }
            const ml = f.has(neighbor(cell, L)) ? null : f.mode(cell, L);
            if (o > 0 && HAS_FASCIA[m] && (ml === 'cut' || ml === 'eave0')) {
                b.with({
                    color: look.fascia,
                    ink: look.fasciaInk
                }, ()=>fascia(cell, P(0, 0), P(0, o)));
            }
        }
    }
    if (look.cap) {
        const cellSet = new Set(input.cells.map((c)=>`${keyX(c)},${keyZ(c)}`));
        const inside = (x, z)=>cellSet.has(`${Math.floor(x)},${Math.floor(z)}`);
        const e = 1e-3;
        const overhang = (p)=>!inside(p[0] - e, p[2] - e) && !inside(p[0] + e, p[2] - e) && !inside(p[0] - e, p[2] + e) && !inside(p[0] + e, p[2] + e);
        ridgeCaps(b, faces, look.cap, overhang);
    }
}
const RIDGE_PROUD = 0.004;
function ridgeCaps(b, faces, cap, overhang) {
    const q = (p)=>`${Math.round(p[0] * 2000)},${Math.round(p[2] * 2000)}`;
    const edges = new Map();
    faces.forEach((face, i)=>{
        for(let k = 0; k < 3; k++){
            const a = k, c = (k + 1) % 3;
            const ka = q(face.v[a]), kc = q(face.v[c]);
            const id = ka < kc ? `${ka}|${kc}` : `${kc}|${ka}`;
            const list = edges.get(id);
            if (list) list.push({
                face: i,
                a,
                b: c
            });
            else edges.set(id, [
                {
                    face: i,
                    a,
                    b: c
                }
            ]);
        }
    });
    const sub = (u, v)=>[
            u[0] - v[0],
            u[1] - v[1],
            u[2] - v[2]
        ];
    const dot = (u, v)=>u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const cross = (u, v)=>[
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0]
        ];
    const unit = (u)=>{
        const l = Math.hypot(u[0], u[1], u[2]) || 1;
        return [
            u[0] / l,
            u[1] / l,
            u[2] / l
        ];
    };
    const along = (p, d, t)=>[
            p[0] + d[0] * t,
            p[1] + d[1] * t,
            p[2] + d[2] * t
        ];
    const folds = [];
    const ends = new Map();
    for (const pair of edges.values()){
        if (pair.length !== 2) continue;
        const f1 = faces[pair[0].face], f2 = faces[pair[1].face];
        if (dot(f1.n, f2.n) > 0.985) continue;
        const a = f1.v[pair[0].a], c = f1.v[pair[0].b];
        const far2 = f2.flat[3 - pair[1].a - pair[1].b], far1 = f1.flat[3 - pair[0].a - pair[0].b];
        const on = f1.flat[pair[0].a];
        if (dot(sub(far2, on), f1.n) > -1e-5) continue;
        const e = unit(sub(c, a));
        let d1 = unit(cross(f1.n, e)), d2 = unit(cross(f2.n, e));
        if (dot(d1, sub(far1, on)) < 0) d1 = [
            -d1[0],
            -d1[1],
            -d1[2]
        ];
        if (dot(d2, sub(far2, on)) < 0) d2 = [
            -d2[0],
            -d2[1],
            -d2[2]
        ];
        folds.push({
            a,
            c,
            n1: f1.n,
            n2: f2.n,
            d1,
            d2
        });
        for (const p of [
            a,
            c
        ])ends.set(q(p), (ends.get(q(p)) ?? 0) + 1);
    }
    if (folds.length === 0) return;
    const hw = cap.width / 2;
    b.with({
        color: cap.color,
        ink: cap.ink
    }, ()=>{
        for (const fold of folds){
            const { n1, n2, d1, d2 } = fold;
            const run = unit(sub(fold.c, fold.a));
            const proud = (p)=>ends.get(q(p)) === 1 && overhang(p);
            const a = proud(fold.a) ? along(fold.a, run, -RIDGE_PROUD) : fold.a;
            const c = proud(fold.c) ? along(fold.c, run, RIDGE_PROUD) : fold.c;
            const up = unit([
                n1[0] + n2[0],
                n1[1] + n2[1],
                n1[2] + n2[2]
            ]);
            const peakA = along(a, up, cap.proud), peakC = along(c, up, cap.proud);
            const side = (d, n)=>{
                const footA = along(along(a, d, hw), n, 0.003), footC = along(along(c, d, hw), n, 0.003);
                const normal = cross(sub(peakC, peakA), sub(footA, peakA));
                if (dot(normal, n) >= 0) b.quad(peakA, peakC, footC, footA);
                else b.quad(peakA, footA, footC, peakC);
            };
            side(d1, n1);
            side(d2, n2);
            for (const [p, peak, out, end] of [
                [
                    a,
                    peakA,
                    -1,
                    fold.a
                ],
                [
                    c,
                    peakC,
                    1,
                    fold.c
                ]
            ]){
                if (ends.get(q(end)) !== 1) continue;
                const f1 = along(along(p, d1, hw), n1, 0.003), f2 = along(along(p, d2, hw), n2, 0.003);
                const e = sub(c, a);
                const normal = cross(sub(f1, peak), sub(f2, peak));
                if (dot(normal, e) * out >= 0) b.tri(peak, f1, f2);
                else b.tri(peak, f2, f1);
            }
        }
    });
}
