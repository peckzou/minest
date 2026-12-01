import { allChunks } from '../../core/grid.js';
import { createLayout } from '../../gen/layout.js';
import { transformMesh } from '../../gen/mesh.js';
import { registriesFor } from '../registries.js';
function overlap(a, b, eps) {
    for (const tri of [
        a,
        b
    ]){
        for(let i = 0; i < 3; i++){
            const p = tri[i], q = tri[(i + 1) % 3];
            const ax = -(q[1] - p[1]), ay = q[0] - p[0];
            const len = Math.hypot(ax, ay) || 1;
            let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
            for (const v of a){
                const s = (v[0] * ax + v[1] * ay) / len;
                a0 = Math.min(a0, s);
                a1 = Math.max(a1, s);
            }
            for (const v of b){
                const s = (v[0] * ax + v[1] * ay) / len;
                b0 = Math.min(b0, s);
                b1 = Math.max(b1, s);
            }
            if (Math.min(a1, b1) - Math.max(a0, b0) < eps) return false;
        }
    }
    return true;
}
function sharedArea(a, b) {
    const signed = (t)=>(t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]);
    const clip = signed(b) >= 0 ? b : [
        b[0],
        b[2],
        b[1]
    ];
    let poly = a;
    for(let i = 0; i < 3 && poly.length; i++){
        const p = clip[i], q = clip[(i + 1) % 3];
        const side = (v)=>(q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]);
        const next = [];
        for(let k = 0; k < poly.length; k++){
            const u = poly[k], w = poly[(k + 1) % poly.length];
            const su = side(u), sw = side(w);
            if (su >= 0) next.push(u);
            if (su >= 0 !== sw >= 0) {
                const t = su / (su - sw);
                next.push([
                    u[0] + (w[0] - u[0]) * t,
                    u[1] + (w[1] - u[1]) * t
                ]);
            }
        }
        poly = next;
    }
    let area = 0;
    for(let k = 0; k < poly.length; k++){
        const u = poly[k], w = poly[(k + 1) % poly.length];
        area += u[0] * w[1] - w[0] * u[1];
    }
    return Math.abs(area) / 2;
}
export function coplanarPairs(shape, dressing = null, opts = {}) {
    const { generators, parts } = registriesFor(shape);
    const names = [];
    const buckets = new Map();
    const add = (label, mesh)=>{
        const who = names.push(label) - 1;
        const P = mesh.position;
        for(let t = 0; t < P.length / 9; t++){
            const k = [
                t * 3,
                t * 3 + 1,
                t * 3 + 2
            ];
            const v = k.map((i)=>[
                    P[i * 3],
                    P[i * 3 + 1],
                    P[i * 3 + 2]
                ]);
            const e1 = [
                v[1][0] - v[0][0],
                v[1][1] - v[0][1],
                v[1][2] - v[0][2]
            ];
            const e2 = [
                v[2][0] - v[0][0],
                v[2][1] - v[0][1],
                v[2][2] - v[0][2]
            ];
            const c = [
                e1[1] * e2[2] - e1[2] * e2[1],
                e1[2] * e2[0] - e1[0] * e2[2],
                e1[0] * e2[1] - e1[1] * e2[0]
            ];
            const len = Math.hypot(c[0], c[1], c[2]);
            if (len < 1e-6) continue;
            const n = [
                c[0] / len,
                c[1] / len,
                c[2] / len
            ];
            const d = n[0] * v[0][0] + n[1] * v[0][1] + n[2] * v[0][2];
            const big = Math.abs(n[0]) > Math.abs(n[1]) ? Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2 : Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2;
            const [u, w] = big === 0 ? [
                1,
                2
            ] : big === 1 ? [
                0,
                2
            ] : [
                0,
                1
            ];
            const tri = {
                who,
                ink: mesh.inkId[k[0]],
                n,
                d,
                p: v.map((x)=>[
                        x[u],
                        x[w]
                    ]),
                v,
                area: len / 2
            };
            const key = `${Math.round(n[0] * 200)},${Math.round(n[1] * 200)},${Math.round(n[2] * 200)},${Math.round(d * 500)}`;
            let list = buckets.get(key);
            if (!list) buckets.set(key, list = []);
            list.push(tri);
        }
    };
    const anchors = new Map();
    const keep = (out)=>{
        for(const id in out.anchors)anchors.set(id, out.anchors[id]);
        return out.mesh;
    };
    for (const s of shape.structures.values())add(`${s.kind}#${s.id}`, keep(generators.build(s, shape, parts)));
    for (const layer of generators.layers())for (const c of allChunks())add(`layer ${layer.layer}`, keep(layer.build(c, shape, parts)));
    if (dressing) {
        const layout = createLayout({
            shape,
            dressing,
            anchors,
            propOutput: (p, span)=>parts.prop(p, {
                    plan: shape,
                    span
                })
        });
        for (const p of dressing.props){
            const at = layout.item(p.id);
            if (at) add(`prop ${p.type}#${p.id}`, transformMesh(parts.prop(p, {
                plan: shape,
                span: at.span
            }).mesh, at.frame));
        }
        for (const a of opts.actors ? dressing.actors : []){
            const at = a.at === null ? null : layout.item(a.id);
            if (at) add(`actor ${a.type}#${a.id}`, transformMesh(parts.actor(a, {
                plan: shape,
                span: at.span
            }).mesh, at.frame));
        }
    }
    const out = [];
    const seen = new Set();
    for (const [key, list] of buckets){
        const [a, b, c, dk] = key.split(',').map(Number);
        const near = [
            dk - 1,
            dk,
            dk + 1
        ].flatMap((k)=>buckets.get(`${a},${b},${c},${k}`) ?? []);
        const index = near.length > 64 ? planeGrid(near) : null;
        for (const t of list){
            for (const o of index ? index.around(t) : near){
                if (o === t || o.ink === t.ink || Math.abs(o.d - t.d) > 2e-4) continue;
                if (o.n[0] * t.n[0] + o.n[1] * t.n[1] + o.n[2] * t.n[2] < 0.99995) continue;
                if (!overlap(t.p, o.p, 1e-3)) continue;
                const [x, y] = t.ink < o.ink ? [
                    t,
                    o
                ] : [
                    o,
                    t
                ];
                const pairKey = `${x.ink}:${y.ink}:${x.v[0]}`;
                if (seen.has(pairKey)) continue;
                seen.add(pairKey);
                out.push({
                    a: names[x.who],
                    b: names[y.who],
                    inkA: x.ink,
                    inkB: y.ink,
                    area: Math.min(t.area, o.area),
                    shared: sharedArea(t.p, o.p),
                    at: x.v[0],
                    normal: t.n,
                    triA: x.v,
                    triB: y.v
                });
            }
        }
    }
    return out;
}
const GRID = 0.5;
function planeGrid(near) {
    const axes = (t)=>Math.abs(t.n[0]) > Math.abs(t.n[1]) ? Math.abs(t.n[0]) > Math.abs(t.n[2]) ? 0 : 2 : Math.abs(t.n[1]) > Math.abs(t.n[2]) ? 1 : 2;
    const box = (t)=>{
        let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity;
        for (const [u, w] of t.p){
            u0 = Math.min(u0, u);
            u1 = Math.max(u1, u);
            w0 = Math.min(w0, w);
            w1 = Math.max(w1, w);
        }
        return [
            Math.floor(u0 / GRID),
            Math.floor(u1 / GRID),
            Math.floor(w0 / GRID),
            Math.floor(w1 / GRID)
        ];
    };
    const cells = new Map();
    const odd = new Map();
    const axisOf = near.map(axes);
    near.forEach((o, i)=>{
        const [u0, u1, w0, w1] = box(o);
        for(let u = u0; u <= u1; u++){
            for(let w = w0; w <= w1; w++){
                const k = `${axisOf[i]}:${u}:${w}`;
                let l = cells.get(k);
                if (!l) cells.set(k, l = []);
                l.push(i);
            }
        }
        let l = odd.get(axisOf[i]);
        if (!l) odd.set(axisOf[i], l = []);
        l.push(i);
    });
    return {
        around (t) {
            const ax = axes(t);
            const found = new Set();
            const [u0, u1, w0, w1] = box(t);
            for(let u = u0; u <= u1; u++)for(let w = w0; w <= w1; w++)for (const i of cells.get(`${ax}:${u}:${w}`) ?? [])found.add(i);
            for (const [other, l] of odd)if (other !== ax) for (const i of l)found.add(i);
            return [
                ...found
            ].sort((x, y)=>x - y).map((i)=>near[i]);
        }
    };
}
export const kindOf = (label)=>label.replace(/#.*$/, '');
export function summarise(pairs, minArea = 0) {
    const found = new Map();
    for (const p of pairs){
        if (p.area < minArea) continue;
        const label = [
            kindOf(p.a),
            kindOf(p.b)
        ].sort().join(' / ');
        const f = found.get(label) ?? {
            pairs: 0,
            area: 0,
            at: p.at
        };
        f.pairs++;
        f.area += p.area;
        found.set(label, f);
    }
    return new Map([
        ...found
    ].sort((x, y)=>y[1].area - x[1].area));
}
