export const HERO_KEY = 'lc:school:hero';
export const clamp = (v, lo, hi)=>Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t)=>a + (b - a) * t;
export const easeOut = (t)=>1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeIn = (t)=>Math.pow(clamp(t, 0, 1), 3);
export const easeInOut = (t)=>{
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const pop = (t)=>{
    const x = clamp(t, 0, 1) - 1;
    const c = 1.70158;
    return 1 + (c + 1) * x * x * x + c * x * x;
};
export const settle = (t)=>{
    const x = clamp(t, 0, 1);
    return Math.sin(x * Math.PI * 3) * Math.pow(1 - x, 2);
};
export const glideFactor = (rate, dt)=>1 - Math.exp(-rate * Math.max(0, dt));
export function turnBetween(a, b) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
}
export const widthFor = (tall)=>1 + (1 - tall) * 0.55;
export const JUMP_SECONDS = 1.05;
export function jumpAt(t, out, height = 0.9) {
    const u = clamp(t / JUMP_SECONDS, 0, 1);
    if (u < 0.2) {
        const k = easeInOut(u / 0.2);
        out.lift = 0;
        out.tall = 1 - 0.3 * k;
        out.air = 0;
    } else if (u < 0.32) {
        const k = easeOut((u - 0.2) / 0.12);
        out.lift = 0.1 * k * height;
        out.tall = 0.7 + 0.58 * k;
        out.air = k * 0.4;
    } else if (u < 0.78) {
        const k = (u - 0.32) / 0.46;
        out.lift = (0.1 + 4 * k * (1 - k) * 0.9) * height;
        out.tall = lerp(1.28, 1.0, easeOut(Math.min(1, k * 2))) + (k > 0.7 ? (k - 0.7) * 0.25 : 0);
        out.air = 0.4 + 0.6 * Math.sin(k * Math.PI);
    } else if (u < 0.9) {
        const k = easeOut((u - 0.78) / 0.12);
        out.lift = 0;
        out.tall = 1.06 - 0.36 * k;
        out.air = 0.3 * (1 - k);
    } else {
        const k = (u - 0.9) / 0.1;
        out.lift = 0;
        out.tall = 0.7 + 0.3 * pop(k);
        out.air = 0;
    }
    return out;
}
export function effectBudget(reducedMotion, low, phone) {
    if (reducedMotion) return {
        particles: 0,
        aura: false,
        trail: false,
        motion: false,
        pace: 0.5
    };
    if (low) return {
        particles: 16,
        aura: false,
        trail: false,
        motion: true,
        pace: 0.8
    };
    if (phone) return {
        particles: 32,
        aura: true,
        trail: false,
        motion: true,
        pace: 1
    };
    return {
        particles: 64,
        aura: true,
        trail: true,
        motion: true,
        pace: 1
    };
}
export function timelineOf(levelUp, setDone, pace = 1) {
    const p = pace;
    const fly = 0.75 * p;
    const jump = Math.max(0, fly - JUMP_SECONDS * 0.2 * p);
    const level = fly + 0.55 * p;
    const set = level + (levelUp ? 1.0 * p : 0);
    const end = Math.max(jump + JUMP_SECONDS * p, level + (levelUp ? 1.5 * p : 0), set + (setDone ? 1.7 * p : 0)) + 0.4 * p;
    return {
        fly,
        flash: fly,
        splash: fly + 0.02 * p,
        jump,
        numbers: fly + 0.15 * p,
        level,
        set,
        end
    };
}
export function makePath(points, smooth = true) {
    const n = Math.floor(points.length / 3);
    const src = [];
    for(let i = 0; i < n; i++){
        if (smooth && i > 0 && i < n - 1) {
            const ax = points[(i - 1) * 3], ay = points[(i - 1) * 3 + 1], az = points[(i - 1) * 3 + 2];
            const bx = points[i * 3], by = points[i * 3 + 1], bz = points[i * 3 + 2];
            const cx = points[(i + 1) * 3], cy = points[(i + 1) * 3 + 1], cz = points[(i + 1) * 3 + 2];
            const straight = Math.abs((bx - ax) * (cz - bz) - (bz - az) * (cx - bx)) < 1e-6;
            if (!straight) {
                src.push(lerp(bx, ax, 0.3), lerp(by, ay, 0.3), lerp(bz, az, 0.3));
                src.push(lerp(bx, cx, 0.3), lerp(by, cy, 0.3), lerp(bz, cz, 0.3));
                continue;
            }
        }
        src.push(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);
    }
    const count = src.length / 3;
    const p = new Float32Array(src);
    const at = new Float32Array(count);
    for(let i = 1; i < count; i++)at[i] = at[i - 1] + Math.hypot(p[i * 3] - p[(i - 1) * 3], p[i * 3 + 2] - p[(i - 1) * 3 + 2]);
    return {
        p,
        at,
        count,
        length: count ? at[count - 1] : 0
    };
}
export function sampleAt(path, s, out) {
    if (path.count === 0) return out;
    if (path.count === 1) {
        out.x = path.p[0];
        out.y = path.p[1];
        out.z = path.p[2];
        return out;
    }
    const d = clamp(s, 0, path.length);
    let i = 1;
    while(i < path.count - 1 && path.at[i] < d)i++;
    const a = i - 1;
    const span = path.at[i] - path.at[a];
    const k = span > 1e-6 ? (d - path.at[a]) / span : 1;
    const ax = path.p[a * 3], ay = path.p[a * 3 + 1], az = path.p[a * 3 + 2];
    const bx = path.p[i * 3], by = path.p[i * 3 + 1], bz = path.p[i * 3 + 2];
    out.x = lerp(ax, bx, k);
    out.y = lerp(ay, by, k);
    out.z = lerp(az, bz, k);
    if (span > 1e-6) out.heading = Math.atan2(bx - ax, bz - az);
    return out;
}
export function walkSpeed(current, remaining, top, accel, dt) {
    const brake = Math.sqrt(Math.max(0, 2 * accel * 0.6 * remaining)) + 0.25;
    const want = Math.min(top, brake);
    return current < want ? Math.min(want, current + accel * dt) : Math.max(want, current - accel * 2.2 * dt);
}
export const WALK_SPEED = 2.1;
export const RUN_SPEED = 4.4;
export const RUN_FROM = 10;
export function pickNode(ox, oy, oz, dx, dy, dz, xs, ys, zs, count, reach = 0.75) {
    let best = -1;
    let bestScore = Infinity;
    for(let i = 0; i < count; i++){
        const px = xs[i] - ox, py = ys[i] - oy, pz = zs[i] - oz;
        const t = px * dx + py * dy + pz * dz;
        const qx = px - dx * t, qy = py - dy * t, qz = pz - dz * t;
        const dist = Math.sqrt(qx * qx + qy * qy + qz * qz);
        if (dist > reach) continue;
        const score = dist + t * 0.0005;
        if (score < bestScore) {
            bestScore = score;
            best = i;
        }
    }
    return best;
}
export function nearestNode(x, z, xs, zs, count, ok) {
    let best = -1;
    let bestD = Infinity;
    for(let i = 0; i < count; i++){
        if (ok && !ok(i)) continue;
        const d = (xs[i] - x) * (xs[i] - x) + (zs[i] - z) * (zs[i] - z);
        if (d < bestD) {
            bestD = d;
            best = i;
        }
    }
    return best;
}
export function followStep(cam, goal, dt, rate = 3.2) {
    const k = glideFactor(rate, dt);
    cam.x += (goal.x - cam.x) * k;
    cam.y += (goal.y - cam.y) * k;
    cam.z += (goal.z - cam.z) * k;
    return Math.abs(goal.x - cam.x) + Math.abs(goal.z - cam.z) > 0.004;
}
export function readHero(storage) {
    try {
        const v = JSON.parse(storage?.getItem(HERO_KEY) ?? 'null');
        if (!v || typeof v !== 'object') return null;
        if (typeof v.x !== 'number' || typeof v.z !== 'number' || !Number.isFinite(v.x) || !Number.isFinite(v.z)) return null;
        if (v.x < 0 || v.z < 0 || v.x > 4096 || v.z > 4096) return null;
        return {
            x: v.x,
            z: v.z,
            follow: v.follow === true
        };
    } catch  {
        return null;
    }
}
export function writeHero(storage, save) {
    try {
        storage?.setItem(HERO_KEY, JSON.stringify({
            x: Math.round(save.x * 100) / 100,
            z: Math.round(save.z * 100) / 100,
            follow: save.follow
        }));
    } catch  {}
}
export function radarPoints(values, max, cx, cy, r) {
    const n = values.length;
    const pts = [];
    for(let i = 0; i < n; i++){
        const a = i / n * Math.PI * 2 - Math.PI / 2;
        const k = clamp(values[i] / Math.max(1, max), 0, 1) * 0.9 + 0.1;
        pts.push(`${(cx + Math.cos(a) * r * k).toFixed(1)},${(cy + Math.sin(a) * r * k).toFixed(1)}`);
    }
    return pts.join(' ');
}
export function radarAxis(i, n, cx, cy, r) {
    const a = i / n * Math.PI * 2 - Math.PI / 2;
    return [
        cx + Math.cos(a) * r,
        cy + Math.sin(a) * r
    ];
}
