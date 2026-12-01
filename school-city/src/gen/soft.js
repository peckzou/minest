import { compose, invertAffine, multiply, scaling, translation } from '../core/mat4.js';
import { MeshBuilder } from './mesh.js';
function unitBall(b, segments, rings) {
    const at = (i, j)=>{
        const th = Math.PI * (1 - i / rings);
        const r = i === 0 || i === rings ? 0 : Math.sin(th);
        const t = Math.PI * 2 * j / segments;
        return [
            r * Math.cos(t),
            -Math.cos(Math.PI * (i / rings)),
            r * Math.sin(t)
        ];
    };
    for(let i = 0; i < rings; i++){
        for(let j = 0; j < segments; j++){
            const a = at(i, j + 1), bb = at(i, j), c = at(i + 1, j), d = at(i + 1, j + 1);
            if (i === 0) b.tri(a, c, d, {
                normals: [
                    a,
                    c,
                    d
                ]
            });
            else if (i === rings - 1) b.tri(a, bb, c, {
                normals: [
                    a,
                    bb,
                    c
                ]
            });
            else b.quad(a, bb, c, d, {
                normals: [
                    a,
                    bb,
                    c,
                    d
                ]
            });
        }
    }
}
export function smoothBall(b, x, y, z, rx, ry = rx, rz = rx, segments = 10, rings = 6) {
    b.at(compose(translation(x, y, z), scaling(rx, ry, rz)), ()=>unitBall(b, segments, Math.max(2, rings)));
}
export function smoothLathe(b, profile, opts = {}) {
    const segs = Math.max(3, Math.floor(opts.segments ?? 12));
    const crease = opts.crease ?? 1.0;
    const start = opts.start ?? 0, sweep = opts.sweep ?? Math.PI * 2;
    const segN = [];
    for(let i = 0; i + 1 < profile.length; i++){
        const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
        const len = Math.hypot(r1 - r0, y1 - y0) || 1;
        segN.push([
            (y1 - y0) / len,
            -(r1 - r0) / len
        ]);
    }
    const ends = (i)=>{
        const n = segN[i];
        const blend = (m)=>{
            if (!m || Math.acos(Math.max(-1, Math.min(1, n[0] * m[0] + n[1] * m[1]))) > crease) return n;
            const x = n[0] + m[0], y = n[1] + m[1], l = Math.hypot(x, y) || 1;
            return [
                x / l,
                y / l
            ];
        };
        let lo = blend(segN[i - 1]), hi = blend(segN[i + 1]);
        if (profile[i][0] === 0) lo = [
            0,
            -1
        ];
        if (profile[i + 1][0] === 0) hi = [
            0,
            1
        ];
        return [
            lo,
            hi
        ];
    };
    const ring = (r, y, t)=>[
            r * Math.cos(t),
            y,
            r * Math.sin(t)
        ];
    const nrm = (n, t)=>[
            n[0] * Math.cos(t),
            n[1],
            n[0] * Math.sin(t)
        ];
    for(let i = 0; i + 1 < profile.length; i++){
        const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
        if (r0 === 0 && r1 === 0) continue;
        const [lo, hi] = ends(i);
        for(let j = 0; j < segs; j++){
            const t0 = start + sweep * j / segs, t1 = start + sweep * (j + 1) / segs;
            const a = ring(r0, y0, t1), bb = ring(r0, y0, t0), c = ring(r1, y1, t0), d = ring(r1, y1, t1);
            if (r0 === 0) b.tri(a, c, d, {
                normals: [
                    nrm(lo, t1),
                    nrm(hi, t0),
                    nrm(hi, t1)
                ]
            });
            else if (r1 === 0) b.tri(a, bb, c, {
                normals: [
                    nrm(lo, t1),
                    nrm(lo, t0),
                    nrm(hi, t0)
                ]
            });
            else b.quad(a, bb, c, d, {
                normals: [
                    nrm(lo, t1),
                    nrm(lo, t0),
                    nrm(hi, t0),
                    nrm(hi, t1)
                ]
            });
        }
    }
}
export class SoftBody {
    b;
    lumps = [];
    m = [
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
        0,
        0,
        0,
        1
    ];
    stack = [];
    constructor(inkId){
        this.b = new MeshBuilder();
        this.b.setInkId(inkId);
    }
    at(m, fn) {
        this.stack.push(this.m);
        this.m = multiply(this.m, m);
        try {
            this.b.at(m, fn);
        } finally{
            this.m = this.stack.pop();
        }
        return this;
    }
    ball(x, y, z, rx, ry = rx, rz = rx, segments = 10, rings = 6) {
        this.hold(x, y, z, rx, ry, rz);
        smoothBall(this.b, x, y, z, rx, ry, rz, segments, rings);
        return this;
    }
    hold(x, y, z, rx, ry = rx, rz = rx) {
        const place = multiply(this.m, compose(translation(x, y, z), scaling(rx, ry, rz)));
        const inv = invertAffine(place);
        this.lumps.push({
            inv,
            invT: [
                inv[0],
                inv[1],
                inv[2],
                inv[4],
                inv[5],
                inv[6],
                inv[8],
                inv[9],
                inv[10]
            ]
        });
        return this;
    }
}
function fieldNormal(lumps, p, k, out) {
    let best = Infinity;
    const ds = [];
    const gs = [];
    for (const L of lumps){
        const m = L.inv;
        const qx = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
        const qy = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
        const qz = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14];
        const d = Math.hypot(qx, qy, qz) || 1e-6;
        const t = L.invT;
        let gx = t[0] * qx + t[1] * qy + t[2] * qz;
        let gy = t[3] * qx + t[4] * qy + t[5] * qz;
        let gz = t[6] * qx + t[7] * qy + t[8] * qz;
        const gl = Math.hypot(gx, gy, gz) || 1;
        gx /= gl;
        gy /= gl;
        gz /= gl;
        ds.push(d);
        gs.push(gx, gy, gz);
        best = Math.min(best, d);
    }
    let x = 0, y = 0, z = 0;
    for(let i = 0; i < ds.length; i++){
        const w = Math.exp(-k * (ds[i] - best));
        x += w * gs[i * 3];
        y += w * gs[i * 3 + 1];
        z += w * gs[i * 3 + 2];
    }
    out[0] = x;
    out[1] = y;
    out[2] = z;
}
export function softenMesh(m, lumps, opts = {}) {
    const k = opts.sharpness ?? 7;
    const round = Math.max(0, Math.min(1, opts.round ?? 1));
    const pos = m.position, nor = m.normal;
    let use = lumps;
    if (use.length === 0 && pos.length > 0) {
        const lo = [
            Infinity,
            Infinity,
            Infinity
        ], hi = [
            -Infinity,
            -Infinity,
            -Infinity
        ];
        for(let i = 0; i < pos.length; i += 3)for(let a = 0; a < 3; a++){
            lo[a] = Math.min(lo[a], pos[i + a]);
            hi[a] = Math.max(hi[a], pos[i + a]);
        }
        const place = compose(translation((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), scaling(Math.max(1e-4, (hi[0] - lo[0]) / 2), Math.max(1e-4, (hi[1] - lo[1]) / 2), Math.max(1e-4, (hi[2] - lo[2]) / 2)));
        const inv = invertAffine(place);
        use = [
            {
                inv,
                invT: [
                    inv[0],
                    inv[1],
                    inv[2],
                    inv[4],
                    inv[5],
                    inv[6],
                    inv[8],
                    inv[9],
                    inv[10]
                ]
            }
        ];
    }
    const n = [
        0,
        0,
        0
    ];
    for(let i = 0; i < pos.length; i += 3){
        fieldNormal(use, [
            pos[i],
            pos[i + 1],
            pos[i + 2]
        ], k, n);
        let l = Math.hypot(n[0], n[1], n[2]) || 1;
        let x = n[0] / l, y = n[1] / l, z = n[2] / l;
        if (round < 1) {
            x *= round;
            z *= round;
            y = y * round + (1 - round);
            l = Math.hypot(x, y, z) || 1;
            x /= l;
            y /= l;
            z /= l;
        }
        nor[i] = x;
        nor[i + 1] = y;
        nor[i + 2] = z;
    }
    return m;
}
export function soft(b, opts, draw) {
    const id = opts.inkId ?? b.inkOf(opts.ink ?? 'soft');
    const s = new SoftBody(id);
    draw(s);
    b.add(softenMesh(s.b.build(), s.lumps, opts));
}
