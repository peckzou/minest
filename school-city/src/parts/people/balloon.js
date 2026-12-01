import '../../core/mat4.js';
import '../../gen/mesh.js';
export function balloonOutline(s) {
    const left = s.left ?? -Math.PI / 2 - 0.32, right = s.right ?? -Math.PI / 2 + 0.06;
    const n = s.segments ?? 32;
    const tipX = s.tipX ?? -0.25 * s.rx, bow = s.bow ?? 0.12 * s.rx;
    const wob = s.wobble ?? 0, seed = s.seed ?? 0;
    const at = (a)=>{
        const k = 1 + wob * Math.sin(a * 3 + seed * 1.7) * Math.sin(a * 2 - seed);
        return [
            Math.cos(a) * s.rx * k,
            s.cy + Math.sin(a) * s.ry * k
        ];
    };
    const out = [];
    const span = left + Math.PI * 2 - right;
    const steps = Math.max(8, Math.round(n * span / (Math.PI * 2)));
    for(let i = 0; i <= steps; i++)out.push(at(right + span * i / steps));
    const L = at(left), R = at(right), tip = [
        tipX,
        0
    ];
    const curve = (p, q, c, k)=>{
        const pts = [];
        for(let i = 1; i < k; i++){
            const t = i / k, u = 1 - t;
            pts.push([
                u * u * p[0] + 2 * u * t * c[0] + t * t * q[0],
                u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]
            ]);
        }
        return pts;
    };
    const midL = [
        (L[0] + tip[0]) / 2 + bow,
        (L[1] + tip[1]) / 2
    ];
    const midR = [
        (R[0] + tip[0]) / 2 + bow * 1.4,
        (R[1] + tip[1]) / 2
    ];
    out.push(...curve(L, tip, midL, 4), tip, ...curve(tip, R, midR, 4));
    return out;
}
export function balloon(b, s) {
    const pts = balloonOutline(s);
    const t = s.t, n = pts.length;
    b.polygon(pts.map(([x, y])=>[
            x,
            y,
            t
        ]));
    b.polygon(pts.map(([x, y])=>[
            x,
            y,
            -t
        ]).reverse());
    const edgeN = (i)=>{
        const p = pts[i], q = pts[(i + 1) % n];
        const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
        return [
            dy / l,
            -dx / l
        ];
    };
    const blend = (own, other)=>{
        if (own[0] * other[0] + own[1] * other[1] < 0.6) return [
            own[0],
            own[1],
            0
        ];
        const x = own[0] + other[0], y = own[1] + other[1], l = Math.hypot(x, y) || 1;
        return [
            x / l,
            y / l,
            0
        ];
    };
    for(let i = 0; i < n; i++){
        const j = (i + 1) % n, p = pts[i], q = pts[j];
        const own = edgeN(i);
        const np = blend(own, edgeN((i + n - 1) % n)), nq = blend(own, edgeN(j));
        b.quad([
            p[0],
            p[1],
            -t
        ], [
            q[0],
            q[1],
            -t
        ], [
            q[0],
            q[1],
            t
        ], [
            p[0],
            p[1],
            t
        ], {
            normals: [
                np,
                nq,
                nq,
                np
            ]
        });
    }
}
export function stroke(b, pts, w, z) {
    const n = pts.length;
    const side = (i)=>{
        const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)];
        const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
        return [
            -dy / l * (w / 2),
            dx / l * (w / 2)
        ];
    };
    const up = [
        0,
        0,
        1
    ];
    for(let i = 0; i + 1 < n; i++){
        const p = pts[i], q = pts[i + 1], sp = side(i), sq = side(i + 1);
        b.quad([
            p[0] - sp[0],
            p[1] - sp[1],
            z
        ], [
            q[0] - sq[0],
            q[1] - sq[1],
            z
        ], [
            q[0] + sq[0],
            q[1] + sq[1],
            z
        ], [
            p[0] + sp[0],
            p[1] + sp[1],
            z
        ], {
            normals: [
                up,
                up,
                up,
                up
            ]
        });
    }
}
export function dot(b, x, y, r, z, segments = 12) {
    const pts = [];
    for(let i = 0; i < segments; i++){
        const a = i / segments * Math.PI * 2;
        pts.push([
            x + Math.cos(a) * r,
            y + Math.sin(a) * r,
            z
        ]);
    }
    b.polygon(pts);
}
