const DEG = Math.PI / 180;
const CLEARANCE = 0.14;
export function clearPath(map, a, b, skip = 0) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(2, Math.ceil(len / 0.06));
    const c = CLEARANCE;
    for(let i = 0; i <= n; i++){
        const t = i / n;
        if (t * len < skip) continue;
        const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
        if (map.hidden(x, y, z)) return false;
        if (map.hidden(x + c, y, z) || map.hidden(x - c, y, z) || map.hidden(x, y, z + c) || map.hidden(x, y, z - c) || map.hidden(x, y - c, z) || map.hidden(x, y + c, z)) return false;
    }
    return true;
}
export function safeHeight(map) {
    return map.top + 1.4;
}
export function wayUp(map, at, yaw) {
    const top = Math.max(safeHeight(map), at[1]);
    const rise = top - at[1];
    if (rise <= 1e-6) return [];
    const headings = [
        0,
        45,
        -45,
        90,
        -90,
        135,
        -135,
        180
    ].map((d)=>yaw + d);
    const toward = (from, h, slope)=>{
        const along = (top - from[1]) / Math.tan(slope * DEG);
        return [
            from[0] - Math.sin(h * DEG) * along,
            top,
            from[2] - Math.cos(h * DEG) * along
        ];
    };
    if (clearPath(map, at, [
        at[0],
        top,
        at[2]
    ], 0.02)) return [
        [
            at[0],
            top,
            at[2]
        ]
    ];
    for (const h of headings){
        for (const slope of [
            70,
            55,
            42,
            30
        ]){
            const high = toward(at, h, slope);
            if (clearPath(map, at, high, 0.02)) return [
                high
            ];
        }
    }
    for (const d of [
        0.65,
        0.85,
        1.1,
        1.6,
        2.4,
        3.5
    ]){
        for (const h of headings){
            const mid = [
                at[0] - Math.sin(h * DEG) * d,
                at[1],
                at[2] - Math.cos(h * DEG) * d
            ];
            if (!clearPath(map, at, mid, 0.02)) continue;
            for (const slope of [
                85,
                70,
                55
            ]){
                const high = toward(mid, h, slope);
                if (clearPath(map, mid, high)) return [
                    mid,
                    high
                ];
            }
        }
    }
    return null;
}
export function planPath(map, from, to, fromYaw, toYaw) {
    if (clearPath(map, from, to, 0.02)) return [
        from,
        to
    ];
    const up = wayUp(map, from, fromYaw);
    if (!up) return [
        from,
        to
    ];
    const high = up.length > 0 ? up[up.length - 1] : from;
    if (clearPath(map, high, to)) return [
        from,
        ...up,
        to
    ];
    const down = wayUp(map, to, toYaw + 180);
    if (!down) return [
        from,
        ...up,
        to
    ];
    const high2 = down.length > 0 ? down[down.length - 1] : to;
    return [
        from,
        ...up,
        high2,
        ...down.slice(0, -1).reverse(),
        to
    ];
}
export function along(path, t) {
    if (path.length === 1) return path[0];
    const lens = [];
    let total = 0;
    for(let i = 1; i < path.length; i++){
        const a = path[i - 1], b = path[i];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        lens.push(l);
        total += l;
    }
    if (total <= 1e-9) return path[path.length - 1];
    let d = Math.min(1, Math.max(0, t)) * total;
    for(let i = 0; i < lens.length; i++){
        const l = lens[i];
        if (d <= l || i === lens.length - 1) {
            const a = path[i], b = path[i + 1];
            const k = l <= 1e-9 ? 1 : Math.min(1, d / l);
            return [
                a[0] + (b[0] - a[0]) * k,
                a[1] + (b[1] - a[1]) * k,
                a[2] + (b[2] - a[2]) * k
            ];
        }
        d -= l;
    }
    return path[path.length - 1];
}
