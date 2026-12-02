import { hash } from '../core/rand.js';
import { identity, multiply, rotationX, rotationY, rotationZ, scaling, translation } from '../core/mat4.js';
export const EDGE_FAR = 9;
export const PATTERN = {
    none: 0,
    grass: 1,
    shingles: 2,
    earth: 3,
    stone: 4,
    paving: 5,
    planks: 6,
    glass: 7,
    marble: 8,
    sand: 9,
    rock: 10,
    water: 11,
    plaster: 12,
    brick: 13,
    cobbles: 14,
    thatch: 15,
    timber: 16,
    leaves: 17,
    bark: 18,
    stripes: 19,
    crops: 20,
    cloth: 21,
    metal: 22,
    dirt: 23,
    foam: 24,
    glow: 25,
    planksAcross: 26,
    beam: 27
};
export function parseColor(c) {
    if (typeof c === 'number') return [
        c >> 16 & 255,
        c >> 8 & 255,
        c & 255
    ];
    if (typeof c === 'string') {
        const hex = c.startsWith('#') ? c.slice(1) : c;
        const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
        const n = Number.parseInt(full, 16);
        if (full.length !== 6 || Number.isNaN(n)) throw new Error(`parseColor: '${c}' is not #rrggbb`);
        return [
            n >> 16 & 255,
            n >> 8 & 255,
            n & 255
        ];
    }
    return [
        c[0],
        c[1],
        c[2]
    ];
}
export class MeshBuilder {
    pos = [];
    nor = [];
    col = [];
    pat = [];
    ink = [];
    edg = [];
    swy = [];
    inkBase;
    state;
    matrix = identity();
    stack = [];
    isIdentity = true;
    flip = false;
    normalMat = [
        1,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        1
    ];
    constructor(opts = {}){
        this.inkBase = hash(0x1c5e, opts.ink ?? 0);
        this.state = {
            r: 255,
            g: 255,
            b: 255,
            pattern: 0,
            ink: this.inkOf(0),
            edge: EDGE_FAR,
            sway: 0
        };
    }
    setColor(c) {
        const [r, g, b] = parseColor(c);
        this.state.r = r;
        this.state.g = g;
        this.state.b = b;
        return this;
    }
    setPattern(id) {
        this.state.pattern = id & 255;
        return this;
    }
    setInk(group) {
        this.state.ink = this.inkOf(group);
        return this;
    }
    setInkId(id) {
        this.state.ink = id & 0xffff;
        return this;
    }
    inkOf(group) {
        return hash(this.inkBase, group) % 65535 + 1;
    }
    setEdge(distance) {
        this.state.edge = distance;
        return this;
    }
    setSway(sway) {
        this.state.sway = sway;
        return this;
    }
    with(change, fn) {
        const saved = {
            ...this.state
        };
        if (change.color !== undefined) this.setColor(change.color);
        if (change.pattern !== undefined) this.setPattern(change.pattern);
        if (change.ink !== undefined) this.setInk(change.ink);
        if (change.inkId !== undefined) this.setInkId(change.inkId);
        if (change.edge !== undefined) this.setEdge(change.edge);
        if (change.sway !== undefined) this.setSway(change.sway);
        try {
            fn();
        } finally{
            this.state = saved;
        }
        return this;
    }
    push(m) {
        this.stack.push(this.matrix);
        if (m) this.transform(m);
        return this;
    }
    pop() {
        const m = this.stack.pop();
        if (!m) throw new Error('MeshBuilder.pop: nothing to pop');
        this.setMatrix(m);
        return this;
    }
    at(m, fn) {
        this.push(m);
        try {
            fn();
        } finally{
            this.pop();
        }
        return this;
    }
    transform(m) {
        this.setMatrix(multiply(this.matrix, m));
        return this;
    }
    translate(x, y, z) {
        return this.transform(translation(x, y, z));
    }
    rotateX(rad) {
        return this.transform(rotationX(rad));
    }
    rotateY(rad) {
        return this.transform(rotationY(rad));
    }
    rotateZ(rad) {
        return this.transform(rotationZ(rad));
    }
    scale(x, y = x, z = x) {
        return this.transform(scaling(x, y, z));
    }
    resetTransform() {
        this.setMatrix(identity());
        return this;
    }
    setMatrix(m) {
        this.matrix = m;
        const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
        this.isIdentity = a === 1 && e === 1 && i === 1 && b === 0 && c === 0 && d === 0 && f === 0 && g === 0 && h === 0 && m[12] === 0 && m[13] === 0 && m[14] === 0;
        const det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
        this.flip = det < 0;
        const s = det < 0 ? -1 : 1;
        this.normalMat = [
            s * (e * i - f * h),
            s * (c * h - b * i),
            s * (b * f - c * e),
            s * (f * g - d * i),
            s * (a * i - c * g),
            s * (c * d - a * f),
            s * (d * h - e * g),
            s * (b * g - a * h),
            s * (a * e - b * d)
        ];
    }
    tri(a, b, c, opts) {
        this.emit([
            a,
            b,
            c
        ], opts);
        return this;
    }
    quad(a, b, c, d, opts) {
        if (opts && (opts.colors || opts.edge || opts.normals)) {
            const sub = (i, j, k)=>({
                    colors: opts.colors && [
                        opts.colors[i],
                        opts.colors[j],
                        opts.colors[k]
                    ],
                    edge: opts.edge && [
                        opts.edge[i],
                        opts.edge[j],
                        opts.edge[k]
                    ],
                    normals: opts.normals && [
                        opts.normals[i],
                        opts.normals[j],
                        opts.normals[k]
                    ]
                });
            const flat = opts.normals ? undefined : faceNormal(a, b, c, d);
            this.emit([
                a,
                b,
                c
            ], sub(0, 1, 2), flat);
            this.emit([
                a,
                c,
                d
            ], sub(0, 2, 3), flat);
        } else {
            const flat = faceNormal(a, b, c, d);
            this.emit([
                a,
                b,
                c
            ], undefined, flat);
            this.emit([
                a,
                c,
                d
            ], undefined, flat);
        }
        return this;
    }
    polygon(points, opts) {
        if (points.length < 3) return this;
        const n = newell(points);
        const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
        const flat2 = points.map((p)=>ay >= ax && ay >= az ? [
                p[2],
                p[0]
            ] : ax >= az ? [
                p[1],
                p[2]
            ] : [
                p[0],
                p[1]
            ]);
        const sign = ay >= ax && ay >= az ? n[1] : ax >= az ? n[0] : n[2];
        const tris = triangulate(flat2);
        for (const [i, j, k] of tris){
            const order = sign >= 0 ? [
                i,
                j,
                k
            ] : [
                i,
                k,
                j
            ];
            this.emit([
                points[order[0]],
                points[order[1]],
                points[order[2]]
            ], opts?.normals && {
                normals: [
                    opts.normals[order[0]],
                    opts.normals[order[1]],
                    opts.normals[order[2]]
                ]
            }, opts?.normals ? undefined : n);
        }
        return this;
    }
    box(min, max, opts = {}) {
        const [x0, y0, z0] = min;
        const [x1, y1, z1] = max;
        const want = (f)=>opts.only ? opts.only.includes(f) : !opts.skip?.includes(f);
        const h = y1 - y0;
        const bottomFirst = opts.bevelTop ? {
            edge: [
                h,
                h,
                0,
                0
            ]
        } : undefined;
        const upFirst = opts.bevelTop ? {
            edge: [
                h,
                0,
                0,
                h
            ]
        } : undefined;
        if (want('top')) this.quad([
            x0,
            y1,
            z1
        ], [
            x1,
            y1,
            z1
        ], [
            x1,
            y1,
            z0
        ], [
            x0,
            y1,
            z0
        ]);
        if (want('bottom')) this.quad([
            x1,
            y0,
            z0
        ], [
            x1,
            y0,
            z1
        ], [
            x0,
            y0,
            z1
        ], [
            x0,
            y0,
            z0
        ]);
        if (want('s')) this.quad([
            x0,
            y0,
            z1
        ], [
            x1,
            y0,
            z1
        ], [
            x1,
            y1,
            z1
        ], [
            x0,
            y1,
            z1
        ], bottomFirst);
        if (want('n')) this.quad([
            x0,
            y0,
            z0
        ], [
            x0,
            y1,
            z0
        ], [
            x1,
            y1,
            z0
        ], [
            x1,
            y0,
            z0
        ], upFirst);
        if (want('e')) this.quad([
            x1,
            y0,
            z1
        ], [
            x1,
            y0,
            z0
        ], [
            x1,
            y1,
            z0
        ], [
            x1,
            y1,
            z1
        ], bottomFirst);
        if (want('w')) this.quad([
            x0,
            y0,
            z1
        ], [
            x0,
            y1,
            z1
        ], [
            x0,
            y1,
            z0
        ], [
            x0,
            y0,
            z0
        ], upFirst);
        return this;
    }
    boxAt(bottomCenter, size, opts) {
        const [cx, y, cz] = bottomCenter;
        const [w, h, d] = size;
        return this.box([
            cx - w / 2,
            y,
            cz - d / 2
        ], [
            cx + w / 2,
            y + h,
            cz + d / 2
        ], opts);
    }
    extrude(outline, y0, y1, opts = {}) {
        const n = outline.length;
        if (n < 3) return this;
        let area = 0;
        for(let i = 0; i < n; i++){
            const p = outline[i], q = outline[(i + 1) % n];
            area += p[0] * q[1] - q[0] * p[1];
        }
        const pts = area >= 0 ? outline : [
            ...outline
        ].reverse();
        const sideNormal = (i)=>{
            const p = pts[i], q = pts[(i + 1) % n];
            const dx = q[0] - p[0], dz = q[1] - p[1];
            const len = Math.hypot(dx, dz) || 1;
            return [
                dz / len,
                0,
                -dx / len
            ];
        };
        for(let i = 0; i < n; i++){
            const p = pts[i], q = pts[(i + 1) % n];
            const a = [
                q[0],
                y0,
                q[1]
            ], b = [
                p[0],
                y0,
                p[1]
            ], c = [
                p[0],
                y1,
                p[1]
            ], d = [
                q[0],
                y1,
                q[1]
            ];
            if (opts.smooth) {
                const here = sideNormal(i), prev = sideNormal((i + n - 1) % n), next = sideNormal((i + 1) % n);
                const np = norm3([
                    here[0] + prev[0],
                    0,
                    here[2] + prev[2]
                ]);
                const nq = norm3([
                    here[0] + next[0],
                    0,
                    here[2] + next[2]
                ]);
                this.quad(a, b, c, d, {
                    normals: [
                        nq,
                        np,
                        np,
                        nq
                    ]
                });
            } else {
                this.quad(a, b, c, d);
            }
        }
        const cap = opts.cap ?? 'both';
        if (cap !== 'none') {
            const tris = triangulate(pts);
            for (const [i, j, k] of tris){
                const P = (idx, y)=>[
                        pts[idx][0],
                        y,
                        pts[idx][1]
                    ];
                if (cap === 'both' || cap === 'top') this.emit([
                    P(i, y1),
                    P(k, y1),
                    P(j, y1)
                ], undefined, [
                    0,
                    1,
                    0
                ]);
                if (cap === 'both' || cap === 'bottom') this.emit([
                    P(i, y0),
                    P(j, y0),
                    P(k, y0)
                ], undefined, [
                    0,
                    -1,
                    0
                ]);
            }
        }
        return this;
    }
    lathe(profile, opts = {}) {
        const segs = Math.max(3, Math.floor(opts.segments ?? 12));
        const smooth = opts.smooth ?? true;
        const start = opts.start ?? 0;
        const sweep = opts.sweep ?? Math.PI * 2;
        const ring = (r, y, t)=>[
                r * Math.cos(t),
                y,
                r * Math.sin(t)
            ];
        for(let i = 0; i + 1 < profile.length; i++){
            const [r0, y0] = profile[i];
            const [r1, y1] = profile[i + 1];
            if (r0 === 0 && r1 === 0) continue;
            const dr = r1 - r0, dy = y1 - y0;
            const len = Math.hypot(dr, dy) || 1;
            const nr = dy / len, ny = -dr / len;
            for(let j = 0; j < segs; j++){
                const t0 = start + sweep * j / segs;
                const t1 = start + sweep * (j + 1) / segs;
                const a = ring(r0, y0, t1), b = ring(r0, y0, t0), c = ring(r1, y1, t0), d = ring(r1, y1, t1);
                if (smooth) {
                    const n0 = [
                        nr * Math.cos(t0),
                        ny,
                        nr * Math.sin(t0)
                    ];
                    const n1 = [
                        nr * Math.cos(t1),
                        ny,
                        nr * Math.sin(t1)
                    ];
                    if (r0 === 0) this.emit([
                        a,
                        c,
                        d
                    ], {
                        normals: [
                            n1,
                            n0,
                            n1
                        ]
                    });
                    else if (r1 === 0) this.emit([
                        a,
                        b,
                        c
                    ], {
                        normals: [
                            n1,
                            n0,
                            n0
                        ]
                    });
                    else this.quad(a, b, c, d, {
                        normals: [
                            n1,
                            n0,
                            n0,
                            n1
                        ]
                    });
                } else {
                    if (r0 === 0) this.emit([
                        a,
                        c,
                        d
                    ]);
                    else if (r1 === 0) this.emit([
                        a,
                        b,
                        c
                    ]);
                    else this.quad(a, b, c, d);
                }
            }
        }
        const disc = (r, y, up)=>{
            for(let j = 0; j < segs; j++){
                const t0 = start + sweep * j / segs;
                const t1 = start + sweep * (j + 1) / segs;
                if (up) this.emit([
                    [
                        0,
                        y,
                        0
                    ],
                    ring(r, y, t1),
                    ring(r, y, t0)
                ], undefined, [
                    0,
                    1,
                    0
                ]);
                else this.emit([
                    [
                        0,
                        y,
                        0
                    ],
                    ring(r, y, t0),
                    ring(r, y, t1)
                ], undefined, [
                    0,
                    -1,
                    0
                ]);
            }
        };
        const first = profile[0], last = profile[profile.length - 1];
        if (opts.capBottom && first && first[0] > 0) disc(first[0], first[1], false);
        if (opts.capTop && last && last[0] > 0) disc(last[0], last[1], true);
        return this;
    }
    add(mesh, m) {
        const data = mesh instanceof MeshBuilder ? mesh.build() : mesh;
        if (m) this.push(m);
        const n = data.position.length / 3;
        const p = data.position, nn = data.normal;
        for(let v = 0; v < n; v += 3){
            const order = this.flip ? [
                v + 2,
                v + 1,
                v
            ] : [
                v,
                v + 1,
                v + 2
            ];
            for (const i of order){
                this.pushVertex(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]);
                this.col.push(data.color[i * 3], data.color[i * 3 + 1], data.color[i * 3 + 2]);
                this.pat.push(data.pattern[i]);
                this.ink.push(data.inkId[i]);
                this.edg.push(data.edge[i]);
                this.swy.push(data.sway[i]);
            }
        }
        if (m) this.pop();
        return this;
    }
    get vertexCount() {
        return this.pos.length / 3;
    }
    get triangleCount() {
        return this.pos.length / 9;
    }
    build() {
        return {
            position: new Float32Array(this.pos),
            normal: new Float32Array(this.nor),
            color: new Uint8Array(this.col),
            pattern: new Uint8Array(this.pat),
            inkId: new Uint16Array(this.ink),
            edge: new Float32Array(this.edg),
            sway: new Float32Array(this.swy)
        };
    }
    pushVertex(x, y, z, nx, ny, nz) {
        if (this.isIdentity) {
            this.pos.push(x, y, z);
            this.nor.push(nx, ny, nz);
            return;
        }
        const m = this.matrix, k = this.normalMat;
        this.pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
        const tx = k[0] * nx + k[1] * ny + k[2] * nz;
        const ty = k[3] * nx + k[4] * ny + k[5] * nz;
        const tz = k[6] * nx + k[7] * ny + k[8] * nz;
        const len = Math.hypot(tx, ty, tz) || 1;
        this.nor.push(tx / len, ty / len, tz / len);
    }
    emit(v, opts, flat) {
        const o = opts || undefined;
        const n = o?.normals ? undefined : flat ?? faceNormal(v[0], v[1], v[2]);
        if (n && n[0] === 0 && n[1] === 0 && n[2] === 0) return;
        const s = this.state;
        const order = this.flip ? [
            2,
            1,
            0
        ] : [
            0,
            1,
            2
        ];
        for (const i of order){
            const p = v[i];
            const vn = o?.normals ? norm3(o.normals[i]) : n;
            this.pushVertex(p[0], p[1], p[2], vn[0], vn[1], vn[2]);
            if (o?.colors) {
                const [r, g, b] = parseColor(o.colors[i]);
                this.col.push(r, g, b);
            } else {
                this.col.push(s.r, s.g, s.b);
            }
            this.pat.push(s.pattern);
            this.ink.push(s.ink);
            this.edg.push(o?.edge ? o.edge[i] : s.edge);
            const sway = typeof s.sway === 'function' ? s.sway(p[0], p[1], p[2]) : s.sway;
            this.swy.push(sway < 0 ? 0 : sway > 1 ? 1 : sway);
        }
    }
}
function norm3(v) {
    const len = Math.hypot(v[0], v[1], v[2]);
    return len === 0 ? [
        0,
        0,
        0
    ] : [
        v[0] / len,
        v[1] / len,
        v[2] / len
    ];
}
function faceNormal(a, b, c, d) {
    if (d) return newell([
        a,
        b,
        c,
        d
    ]);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    return norm3([
        uy * vz - uz * vy,
        uz * vx - ux * vz,
        ux * vy - uy * vx
    ]);
}
function newell(points) {
    let nx = 0, ny = 0, nz = 0;
    for(let i = 0; i < points.length; i++){
        const p = points[i], q = points[(i + 1) % points.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]);
        ny += (p[2] - q[2]) * (p[0] + q[0]);
        nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    return norm3([
        nx,
        ny,
        nz
    ]);
}
export function triangulate(points) {
    const n = points.length;
    if (n < 3) return [];
    let area = 0;
    for(let i = 0; i < n; i++){
        const p = points[i], q = points[(i + 1) % n];
        area += p[0] * q[1] - q[0] * p[1];
    }
    const idx = [];
    for(let i = 0; i < n; i++)idx.push(area >= 0 ? i : n - 1 - i);
    const cross = (a, b, c)=>{
        const A = points[a], B = points[b], C = points[c];
        return (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    };
    const inside = (a, b, c, p)=>cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
    const out = [];
    let guard = n * n + 8;
    while(idx.length > 3 && guard-- > 0){
        let clipped = false;
        for(let i = 0; i < idx.length; i++){
            const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
            if (cross(a, b, c) <= 0) continue;
            let ear = true;
            for (const p of idx){
                if (p === a || p === b || p === c) continue;
                if (inside(a, b, c, p)) {
                    ear = false;
                    break;
                }
            }
            if (!ear) continue;
            out.push([
                a,
                b,
                c
            ]);
            idx.splice(i, 1);
            clipped = true;
            break;
        }
        if (!clipped) idx.splice(0, 1);
    }
    if (idx.length === 3) out.push([
        idx[0],
        idx[1],
        idx[2]
    ]);
    return out;
}
export function emptyMesh() {
    return {
        position: new Float32Array(0),
        normal: new Float32Array(0),
        color: new Uint8Array(0),
        pattern: new Uint8Array(0),
        inkId: new Uint16Array(0),
        edge: new Float32Array(0),
        sway: new Float32Array(0)
    };
}
export function mergeMeshes(meshes) {
    let verts = 0;
    for (const m of meshes)verts += m.position.length / 3;
    const out = {
        position: new Float32Array(verts * 3),
        normal: new Float32Array(verts * 3),
        color: new Uint8Array(verts * 3),
        pattern: new Uint8Array(verts),
        inkId: new Uint16Array(verts),
        edge: new Float32Array(verts),
        sway: new Float32Array(verts)
    };
    let v = 0;
    for (const m of meshes){
        out.position.set(m.position, v * 3);
        out.normal.set(m.normal, v * 3);
        out.color.set(m.color, v * 3);
        out.pattern.set(m.pattern, v);
        out.inkId.set(m.inkId, v);
        out.edge.set(m.edge, v);
        out.sway.set(m.sway, v);
        v += m.position.length / 3;
    }
    return out;
}
export function transformMesh(mesh, m) {
    return new MeshBuilder().add(mesh, m).build();
}
export function vertexCount(mesh) {
    return mesh.position.length / 3;
}
export function triangleCount(mesh) {
    return mesh.position.length / 9;
}
export function meshBounds(mesh) {
    const min = [
        Infinity,
        Infinity,
        Infinity
    ];
    const max = [
        -Infinity,
        -Infinity,
        -Infinity
    ];
    const p = mesh.position;
    for(let i = 0; i < p.length; i += 3){
        for(let k = 0; k < 3; k++){
            if (p[i + k] < min[k]) min[k] = p[i + k];
            if (p[i + k] > max[k]) max[k] = p[i + k];
        }
    }
    return {
        min,
        max
    };
}
