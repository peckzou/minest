export function openingHeight(openings, u) {
    for (const o of openings){
        if (u <= o.lo || u >= o.hi) continue;
        const c = (o.lo + o.hi) / 2, a = (o.hi - o.lo) / 2;
        const t = (u - c) / a;
        return o.spring + o.rise * Math.sqrt(Math.max(0, 1 - t * t));
    }
    return 0;
}
function lowerEdge(s) {
    const runs = [];
    const seg = s.segments ?? 14;
    let cursor = s.u0;
    const foot = (a, b)=>{
        if (b - a > 1e-6) {
            runs.push([
                {
                    u: a,
                    v: 0,
                    nu: 0,
                    nv: -1,
                    kind: 'foot'
                },
                {
                    u: b,
                    v: 0,
                    nu: 0,
                    nv: -1,
                    kind: 'foot'
                }
            ]);
        }
    };
    const openings = [
        ...s.openings
    ].filter((o)=>o.hi > s.u0 + 1e-6 && o.lo < s.u1 - 1e-6 && o.hi - o.lo > 1e-6).sort((a, b)=>a.lo - b.lo);
    for (const o of openings){
        const lo = Math.max(o.lo, s.u0), hi = Math.min(o.hi, s.u1);
        foot(cursor, lo);
        const c = (o.lo + o.hi) / 2, a = (o.hi - o.lo) / 2;
        if (o.lo >= s.u0 - 1e-6 && o.spring > 1e-6) {
            runs.push([
                {
                    u: lo,
                    v: 0,
                    nu: 1,
                    nv: 0,
                    kind: 'jamb'
                },
                {
                    u: lo,
                    v: o.spring,
                    nu: 1,
                    nv: 0,
                    kind: 'jamb'
                }
            ]);
        }
        const t0 = Math.acos(Math.max(-1, Math.min(1, (lo - c) / a)));
        const t1 = Math.acos(Math.max(-1, Math.min(1, (hi - c) / a)));
        const n = Math.max(2, Math.round(seg * (t0 - t1) / Math.PI));
        const curve = [];
        for(let i = 0; i <= n; i++){
            const t = t0 + (t1 - t0) * i / n;
            const cu = Math.cos(t), sv = Math.sin(t);
            let nu = -cu / a, nv = -sv / Math.max(o.rise, 1e-6);
            const len = Math.hypot(nu, nv) || 1;
            nu /= len;
            nv /= len;
            curve.push({
                u: i === 0 ? lo : i === n ? hi : c + a * cu,
                v: o.spring + o.rise * sv,
                nu,
                nv,
                kind: 'curve'
            });
        }
        runs.push(curve);
        if (o.hi <= s.u1 + 1e-6 && o.spring > 1e-6) {
            runs.push([
                {
                    u: hi,
                    v: o.spring,
                    nu: -1,
                    nv: 0,
                    kind: 'jamb'
                },
                {
                    u: hi,
                    v: 0,
                    nu: -1,
                    nv: 0,
                    kind: 'jamb'
                }
            ]);
        }
        cursor = hi;
    }
    foot(cursor, s.u1);
    return runs;
}
export function profileSlab(b, s) {
    const runs = lowerEdge(s);
    const h = s.v1 - s.v0;
    const outline = [];
    const push = (u, v)=>{
        const last = outline[outline.length - 1];
        if (last && Math.abs(last[0] - u) < 1e-6 && Math.abs(last[1] - v) < 1e-6) return;
        outline.push([
            u,
            v
        ]);
    };
    for (const run of runs)for (const p of run)push(p.u, Math.min(p.v, h - 1e-4));
    push(s.u1, h);
    push(s.u0, h);
    const first = outline[0], last = outline[outline.length - 1];
    if (Math.abs(first[0] - last[0]) < 1e-6 && Math.abs(first[1] - last[1]) < 1e-6) outline.pop();
    if (outline.length >= 3) {
        if (s.front ?? true) b.polygon(outline.map(([u, v])=>[
                u,
                s.v0 + v,
                s.z1
            ]));
        if (s.back ?? true) b.polygon([
            ...outline
        ].reverse().map(([u, v])=>[
                u,
                s.v0 + v,
                s.z0
            ]));
    }
    for (const run of runs){
        const isFoot = run[0].kind === 'foot';
        if (isFoot ? !s.foot : !(s.soffit ?? true)) continue;
        for(let i = 0; i + 1 < run.length; i++){
            const p = run[i], q = run[i + 1];
            const pn = [
                p.nu,
                p.nv,
                0
            ], qn = [
                q.nu,
                q.nv,
                0
            ];
            b.quad([
                p.u,
                s.v0 + p.v,
                s.z0
            ], [
                q.u,
                s.v0 + q.v,
                s.z0
            ], [
                q.u,
                s.v0 + q.v,
                s.z1
            ], [
                p.u,
                s.v0 + p.v,
                s.z1
            ], {
                normals: [
                    pn,
                    qn,
                    qn,
                    pn
                ]
            });
        }
    }
    const hLo = openingHeight(s.openings, s.u0 + 1e-6), hHi = openingHeight(s.openings, s.u1 - 1e-6);
    if (s.endLo) b.quad([
        s.u0,
        s.v0 + hLo,
        s.z0
    ], [
        s.u0,
        s.v0 + hLo,
        s.z1
    ], [
        s.u0,
        s.v1,
        s.z1
    ], [
        s.u0,
        s.v1,
        s.z0
    ]);
    if (s.endHi) b.quad([
        s.u1,
        s.v0 + hHi,
        s.z1
    ], [
        s.u1,
        s.v0 + hHi,
        s.z0
    ], [
        s.u1,
        s.v1,
        s.z0
    ], [
        s.u1,
        s.v1,
        s.z1
    ]);
    if (s.top) b.quad([
        s.u0,
        s.v1,
        s.z1
    ], [
        s.u1,
        s.v1,
        s.z1
    ], [
        s.u1,
        s.v1,
        s.z0
    ], [
        s.u0,
        s.v1,
        s.z0
    ]);
}
export function openingRing(b, s, depth, proud, face) {
    const z = face === 'front' ? s.z1 + proud : s.z0 - proud;
    for (const run of lowerEdge(s)){
        if (run[0].kind === 'foot') continue;
        for(let i = 0; i + 1 < run.length; i++){
            const p = run[i], q = run[i + 1];
            const a = [
                p.u,
                s.v0 + p.v,
                z
            ], c = [
                q.u,
                s.v0 + q.v,
                z
            ];
            const a2 = [
                p.u - p.nu * depth,
                s.v0 + p.v - p.nv * depth,
                z
            ], c2 = [
                q.u - q.nu * depth,
                s.v0 + q.v - q.nv * depth,
                z
            ];
            if (face === 'front') b.quad(a, c, c2, a2);
            else b.quad(c, a, a2, c2);
        }
    }
}
