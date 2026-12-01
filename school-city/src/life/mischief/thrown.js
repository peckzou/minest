import { SEA_Y, SIZE_X } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
export const THROWN = {
    gravity: 7,
    bounceAt: 2.2,
    bounces: 2,
    bounceUp: 0.36,
    bounceAlong: 0.55,
    rollDrag: 5,
    rollStop: 0.25,
    slide: 1.4,
    swim: 0.55,
    walk: 0.65,
    wade: 0.24,
    climb: 0.45,
    margin: 1.2,
    substep: 1 / 90
};
export function makeBody(seed, x, y, z, heading, pivot, radius) {
    const q = new Float64Array(4);
    q[1] = Math.sin(heading / 2);
    q[3] = Math.cos(heading / 2);
    return {
        seed,
        x,
        y,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        q,
        wx: 0,
        wy: 0,
        wz: 0,
        pivot,
        radius,
        phase: 'held',
        t: 0,
        age: 0,
        upright: true,
        heading,
        dizzy: 3,
        rise: 3,
        bounces: 0,
        goal: null,
        wet: false,
        splat: 0,
        from: null,
        pace: THROWN.walk,
        rest: 'back'
    };
}
export function launch(b, vx, vy, vz, spin) {
    if (b.upright) {
        b.y += b.pivot;
        b.upright = false;
        setQuatYaw(b.q, b.heading);
    }
    b.vx = vx;
    b.vy = vy;
    b.vz = vz;
    const h = Math.hypot(vx, vz);
    const ax = h > 1e-3 ? vz / h : 1, az = h > 1e-3 ? -vx / h : 0;
    const twist = (rand(b.seed, 'twist', b.age) - 0.5) * 4;
    b.wx = ax * -spin + (h > 1e-3 ? vx / h * twist * 0.5 : 0);
    b.wy = (rand(b.seed, 'yaw-spin', b.age) - 0.5) * 3;
    b.wz = az * -spin + (h > 1e-3 ? vz / h * twist * 0.5 : 0);
    b.phase = 'fly';
    b.t = 0;
    b.bounces = 0;
    b.splat = 0;
    b.goal = null;
}
export function hold(b) {
    if (b.upright) {
        b.y += b.pivot;
        b.upright = false;
    }
    setQuatYaw(b.q, b.heading);
    b.vx = b.vy = b.vz = 0;
    b.wx = b.wy = b.wz = 0;
    b.phase = 'held';
    b.t = 0;
    b.goal = null;
    b.wet = false;
}
const surf = {
    h: 0,
    water: false,
    roof: false
};
export function stepBody(b, dt, ground) {
    b.t += dt;
    b.age += dt;
    switch(b.phase){
        case 'held':
            return null;
        case 'fly':
            {
                let ev = null;
                const n = Math.max(1, Math.ceil(dt / THROWN.substep));
                const h = dt / n;
                for(let i = 0; i < n && b.phase === 'fly'; i++)ev = flyStep(b, h, ground) ?? ev;
                return ev;
            }
        case 'roll':
            return roll(b, dt, ground);
        case 'lie':
            if (popOut(b, ground)) return null;
            if (b.t >= b.dizzy) next(b, 'up');
            return null;
        case 'roof':
            if (b.t >= b.dizzy) next(b, 'slide');
            return null;
        case 'slide':
            return slide(b, dt, ground);
        case 'swim':
            return swim(b, dt, ground);
        case 'climb':
            {
                const f = b.from, g = b.goal;
                const u = Math.min(1, b.t / THROWN.climb);
                b.x = f.x + (g.x - f.x) * u;
                b.z = f.z + (g.z - f.z) * u;
                b.y = f.y + (g.y - f.y) * u + Math.sin(u * Math.PI) * 0.25;
                if (u < 1) return null;
                b.wet = false;
                b.goal = null;
                b.from = null;
                next(b, 'up');
                return 'ashore';
            }
        case 'up':
            if (popOut(b, ground)) return null;
            if (b.t >= b.rise) next(b, 'walk');
            return null;
        case 'walk':
            popOut(b, ground);
            return walk(b, dt, ground);
        case 'done':
            return null;
    }
}
function next(b, phase) {
    b.phase = phase;
    b.t = 0;
}
function flyStep(b, h, ground) {
    let ev = null;
    b.vy -= THROWN.gravity * h;
    integrateSpin(b, h);
    if (b.splat > 0) b.splat -= h;
    const foot = b.y - b.radius;
    let nx = b.x + b.vx * h, nz = b.z + b.vz * h;
    const probe = foot + 0.04;
    if (ground.blocked(nx, probe, b.z) && !ground.blocked(b.x, probe, b.z)) {
        b.vx *= -0.15;
        nx = b.x;
        b.splat = 0.35;
        b.wx *= 0.3;
        b.wy *= 0.3;
        b.wz *= 0.3;
        ev = 'wall';
    }
    if (ground.blocked(nx, probe, nz) && !ground.blocked(nx, probe, b.z)) {
        b.vz *= -0.15;
        nz = b.z;
        b.splat = 0.35;
        b.wx *= 0.3;
        b.wy *= 0.3;
        b.wz *= 0.3;
        ev = 'wall';
    }
    const lo = -THROWN.margin, hi = SIZE_X + THROWN.margin;
    if (nx < lo || nx > hi) {
        nx = Math.max(lo, Math.min(hi, nx));
        b.vx = 0;
    }
    if (nz < lo || nz > hi) {
        nz = Math.max(lo, Math.min(hi, nz));
        b.vz = 0;
    }
    b.x = nx;
    b.z = nz;
    ground.surface(b.x, b.z, foot + 0.06, surf);
    if (ground.blocked(b.x, foot + 0.02, b.z)) {
        const up = ground.freeAbove(b.x, foot + 0.02, b.z);
        if (up - foot < 0.9) b.y = up + b.radius;
    }
    b.y += b.vy * h;
    if (b.y - b.radius > surf.h || b.vy > 0) return ev;
    if (surf.water) {
        b.y = SEA_Y - THROWN.wade;
        b.upright = true;
        b.heading = Math.atan2(b.vx, b.vz);
        b.vx = b.vy = b.vz = 0;
        b.wet = true;
        next(b, 'swim');
        return 'splash';
    }
    b.y = surf.h + b.radius;
    if (-b.vy > THROWN.bounceAt && b.bounces < THROWN.bounces) {
        b.bounces++;
        b.vy = -b.vy * THROWN.bounceUp;
        b.vx *= THROWN.bounceAlong;
        b.vz *= THROWN.bounceAlong;
        b.wx *= 0.6;
        b.wy *= 0.6;
        b.wz *= 0.6;
        return 'bounce';
    }
    b.vy = 0;
    b.vx *= 0.8;
    b.vz *= 0.8;
    const sp = Math.hypot(b.vx, b.vz);
    b.heading = sp > 0.05 ? Math.atan2(b.vx, b.vz) : yawOfQuat(b.q);
    next(b, 'roll');
    return surf.roof ? 'roof' : 'land';
}
function roll(b, dt, ground) {
    const k = Math.exp(-THROWN.rollDrag * dt);
    b.vx *= k;
    b.vz *= k;
    const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt;
    const foot = b.y - b.radius;
    if (!ground.blocked(nx, foot + 0.04, b.z)) b.x = nx;
    else b.vx = 0;
    if (!ground.blocked(b.x, foot + 0.04, nz)) b.z = nz;
    else b.vz = 0;
    ground.surface(b.x, b.z, foot + 0.3, surf);
    if (surf.h < foot - 0.25 || surf.water && surf.h < foot - 0.05) {
        b.vy = 0;
        b.phase = 'fly';
        b.t = 0;
        b.bounces = THROWN.bounces - 1;
        return 'offRoof';
    }
    b.y = surf.h + b.radius;
    if (surf.roof) b.rest = 'back';
    const target = lyingQuat(b.heading, b.rest);
    slerpTo(b.q, target, Math.min(1, dt * 7));
    b.wx = b.wy = b.wz = 0;
    if (Math.hypot(b.vx, b.vz) > THROWN.rollStop || b.t < 0.3) return null;
    copyQuat(b.q, target);
    b.y = surf.h;
    b.upright = true;
    b.vx = b.vz = 0;
    next(b, surf.roof ? 'roof' : 'lie');
    return null;
}
function slide(b, dt, ground) {
    if (!b.goal) {
        let best = -1, bestD = Infinity;
        const here = b.y;
        for(let a = 0; a < 8; a++){
            const ang = a / 8 * Math.PI * 2;
            const dx = Math.sin(ang), dz = Math.cos(ang);
            for(let d = 0.3; d <= 3; d += 0.3){
                ground.surface(b.x + dx * d, b.z + dz * d, here + 0.1, surf);
                if (surf.h < here - 0.45 || surf.water) {
                    if (d < bestD) {
                        bestD = d;
                        best = ang;
                    }
                    break;
                }
            }
        }
        const ang = best >= 0 ? best : Math.atan2(b.x - Math.floor(b.x) - 0.5, b.z - Math.floor(b.z) - 0.5);
        b.goal = {
            x: Math.sin(ang),
            y: 0,
            z: Math.cos(ang)
        };
        b.heading = ang + Math.PI;
    }
    const g = b.goal;
    const v = Math.min(THROWN.slide, b.t * 3);
    const nx = b.x + g.x * v * dt, nz = b.z + g.z * v * dt;
    ground.surface(nx, nz, b.y + 0.3, surf);
    if (surf.h < b.y - 0.15 || ground.blocked(nx, b.y + 0.05, nz)) {
        b.goal = null;
        b.x = nx;
        b.z = nz;
        b.y += b.pivot;
        b.upright = false;
        setQuatYaw(b.q, b.heading);
        const lie = lyingQuat(b.heading);
        copyQuat(b.q, lie);
        b.vx = g.x * Math.max(0.8, v);
        b.vz = g.z * Math.max(0.8, v);
        b.vy = 0.4;
        b.wx = g.z * 3;
        b.wz = -g.x * 3;
        b.wy = 0;
        b.dizzy = 0.6;
        b.bounces = THROWN.bounces - 1;
        next(b, 'fly');
        return 'offRoof';
    }
    b.x = nx;
    b.z = nz;
    b.y = surf.h;
    return null;
}
function swim(b, dt, ground) {
    b.y = SEA_Y - THROWN.wade;
    const g = b.goal;
    if (!g || b.t < 0.6) return null;
    const dx = g.x - b.x, dz = g.z - b.z, d = Math.hypot(dx, dz);
    b.heading = Math.atan2(dx, dz);
    const step = Math.min(d, Math.max(THROWN.swim, b.pace * 0.85) * dt);
    const nx = b.x + dx / (d || 1) * step, nz = b.z + dz / (d || 1) * step;
    const dry = !ground.wet(nx, nz);
    if (dry || d < 0.05) {
        b.from = {
            x: b.x,
            y: b.y,
            z: b.z
        };
        ground.surface(g.x, g.z, g.y + 0.3, surf);
        b.goal = {
            x: g.x,
            y: surf.water ? g.y : surf.h,
            z: g.z
        };
        next(b, 'climb');
        return null;
    }
    b.x = nx;
    b.z = nz;
    return null;
}
function walk(b, dt, ground) {
    const g = b.goal;
    if (!g) return null;
    const dx = g.x - b.x, dz = g.z - b.z, d = Math.hypot(dx, dz);
    if (d < 0.02 && (Math.abs(g.y - b.y) < 0.05 || b.t > 6) || b.t > 15) {
        b.x = g.x;
        b.z = g.z;
        b.y = g.y;
        next(b, 'done');
        return 'arrived';
    }
    if (d >= 0.02) {
        b.heading = Math.atan2(dx, dz);
        const step = Math.min(d, b.pace * dt);
        const nx = b.x + dx / d * step, nz = b.z + dz / d * step;
        const y = b.y + 0.08;
        if (!ground.blocked(nx, y, nz)) {
            b.x = nx;
            b.z = nz;
        } else if (!ground.blocked(nx, y, b.z)) b.x = nx;
        else if (!ground.blocked(b.x, y, nz)) b.z = nz;
    }
    ground.surface(b.x, b.z, b.y + 0.4, surf);
    const left = Math.hypot(g.x - b.x, g.z - b.z);
    let to = surf.water ? g.y : surf.h;
    if (left < 0.3) to = Math.max(to, g.y);
    if (to < b.y - 0.3 && left >= 0.3) {
        drop(b, dx / (d || 1), dz / (d || 1));
        return null;
    }
    const most = 2.5 * dt;
    b.y += Math.max(-most, Math.min(most, to - b.y));
    return null;
}
function drop(b, dx, dz) {
    b.y += b.pivot;
    b.upright = false;
    setQuatYaw(b.q, b.heading);
    b.vx = dx * b.pace;
    b.vz = dz * b.pace;
    b.vy = 0.6;
    b.wx = dz * 2;
    b.wz = -dx * 2;
    b.wy = 0;
    b.dizzy = 0.4;
    b.rise = Math.min(b.rise, 1.2);
    b.bounces = THROWN.bounces;
    b.goal = null;
    next(b, 'fly');
}
function popOut(b, ground) {
    if (!ground.blocked(b.x, b.y + 0.06, b.z)) return false;
    ground.surface(b.x, b.z, Infinity, surf);
    b.y = surf.h;
    if (surf.roof) next(b, 'slide');
    return true;
}
function integrateSpin(b, h) {
    const q = b.q;
    const wx = b.wx, wy = b.wy, wz = b.wz;
    if (wx === 0 && wy === 0 && wz === 0) return;
    const x = q[0], y = q[1], z = q[2], w = q[3];
    const k = h * 0.5;
    q[0] = x + k * (wx * w + wy * z - wz * y);
    q[1] = y + k * (wy * w + wz * x - wx * z);
    q[2] = z + k * (wz * w + wx * y - wy * x);
    q[3] = w + k * (-wx * x - wy * y - wz * z);
    normalize(q);
}
function normalize(q) {
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    q[0] /= l;
    q[1] /= l;
    q[2] /= l;
    q[3] /= l;
}
export function setQuatYaw(q, yaw) {
    q[0] = 0;
    q[1] = Math.sin(yaw / 2);
    q[2] = 0;
    q[3] = Math.cos(yaw / 2);
}
function copyQuat(q, from) {
    q[0] = from[0];
    q[1] = from[1];
    q[2] = from[2];
    q[3] = from[3];
}
const lieQ = new Float64Array(4);
export function lyingQuat(heading, rest = 'back') {
    const cy = Math.cos(heading / 2), sy = Math.sin(heading / 2);
    const half = rest === 'back' ? -Math.PI / 4 : rest === 'front' ? Math.PI / 4 : 0;
    const cx = Math.cos(half), sx = Math.sin(half);
    lieQ[0] = cy * sx;
    lieQ[1] = sy * cx;
    lieQ[2] = -sy * sx;
    lieQ[3] = cy * cx;
    return lieQ;
}
function slerpTo(q, to, u) {
    const dot = q[0] * to[0] + q[1] * to[1] + q[2] * to[2] + q[3] * to[3];
    const s = dot < 0 ? -1 : 1;
    for(let i = 0; i < 4; i++)q[i] = q[i] + (to[i] * s - q[i]) * u;
    normalize(q);
}
export function yawOfQuat(q) {
    const x = q[0], y = q[1], z = q[2], w = q[3];
    const fx = 2 * (x * z + w * y), fz = 1 - 2 * (x * x + y * y);
    return Math.atan2(fx, fz);
}
export function quatToMat3(q, out) {
    const x = q[0], y = q[1], z = q[2], w = q[3];
    out[0] = 1 - 2 * (y * y + z * z);
    out[1] = 2 * (x * y + w * z);
    out[2] = 2 * (x * z - w * y);
    out[3] = 2 * (x * y - w * z);
    out[4] = 1 - 2 * (x * x + z * z);
    out[5] = 2 * (y * z + w * x);
    out[6] = 2 * (x * z + w * y);
    out[7] = 2 * (y * z - w * x);
    out[8] = 1 - 2 * (x * x + y * y);
    return out;
}
