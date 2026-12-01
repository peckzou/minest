import { SEA_Y } from '../../core/grid.js';
import { fly } from '../motion/pose.js';
import { critterPose } from './critters.js';
const AFLOAT = 30, UNDER = 6;
const byStage = new WeakMap();
function registry(stage) {
    let r = byStage.get(stage);
    if (!r) byStage.set(stage, r = {
        seen: new Map(),
        wrecks: new Map(),
        capsized: []
    });
    return r;
}
const SIZE = {
    rowboat: [
        0.33,
        0.15
    ],
    rower: [
        0.33,
        0.15
    ],
    sailboat: [
        0.52,
        0.19
    ],
    'fishing-boat': [
        0.6,
        0.24
    ]
};
export function boatPose(stage, id, type, m, now) {
    const r = registry(stage);
    const w = r.wrecks.get(id);
    if (!w || w.stage === 1) {
        const held = critterPose(stage, `boat:${id}`, type, m[12], SEA_Y, m[14], Math.atan2(m[8], m[10]), 0.22, 1);
        if (held) {
            for(let i = 0; i < 16; i++)m[i] = held[i];
            return true;
        }
    }
    if (!w) {
        r.seen.set(id, {
            type,
            x: m[12],
            z: m[14],
            yaw: Math.atan2(m[8], m[10]),
            now
        });
        return false;
    }
    if (w.stage === 1) return true;
    const t = Math.max(0, now - w.at);
    const drift = Math.min(1.2, t * 0.04);
    const x = w.x + Math.sin(w.yaw + 1.2) * drift, z = w.z + Math.cos(w.yaw + 1.2) * drift;
    const bob = Math.sin(now * 1.7 + w.x) * 0.012;
    if (w.stage === 2) {
        fly(x, SEA_Y - 0.1 + bob, z, w.yaw + drift * 0.3, 0.04, w.side * 0.28, 1, m);
        return true;
    }
    const over = Math.min(1, t / 0.9);
    const under = t < AFLOAT ? 0 : Math.min(1, (t - AFLOAT) / UNDER);
    fly(x, SEA_Y + 0.06 * over - 0.04 + bob - 1.6 * under * under, z, w.yaw + drift * 0.3, 0.05, w.side * Math.PI * (over * over * (3 - 2 * over)), 1, m);
    return true;
}
export function strikeBoats(stage, x, z, now, r3, r2, r1) {
    const r = registry(stage);
    const out = [];
    for (const [id, s] of r.seen){
        if (now - s.now > 1) continue;
        const [half, beam] = SIZE[s.type] ?? SIZE.rowboat;
        const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
        const along = Math.max(-half, Math.min(half, (x - s.x) * sin + (z - s.z) * cos));
        const d = Math.max(0, Math.hypot(x - (s.x + sin * along), z - (s.z + cos * along)) - beam);
        const stage3 = d <= r3 ? 3 : d <= r2 ? 2 : d <= r1 ? 1 : 0;
        const was = r.wrecks.get(id);
        if (stage3 === 0 || was && was.stage >= stage3) continue;
        const side = (x - s.x) * cos - (z - s.z) * sin > 0 ? -1 : 1;
        r.wrecks.set(id, {
            stage: stage3,
            at: now,
            x: was?.x ?? s.x,
            z: was?.z ?? s.z,
            yaw: was?.yaw ?? s.yaw,
            side
        });
        out.push({
            id,
            type: s.type,
            stage: stage3,
            x: s.x,
            z: s.z,
            yaw: s.yaw
        });
    }
    return out;
}
export function boatNear(stage, x, z, reach, now) {
    const r = registry(stage);
    let best = null;
    for (const [id, s] of r.seen){
        if (now - s.now > 1 || (r.wrecks.get(id)?.stage ?? 0) > 1) continue;
        const d = Math.hypot(s.x - x, s.z - z);
        if (d <= reach && (!best || d < best.d)) best = {
            x: s.x,
            z: s.z,
            d
        };
    }
    return best;
}
export function boatAt(stage, id) {
    const r = registry(stage);
    const w = r.wrecks.get(id);
    if (w && w.stage > 1) return {
        x: w.x,
        z: w.z,
        y: SEA_Y
    };
    const s = r.seen.get(id);
    return s ? {
        x: s.x,
        z: s.z,
        y: SEA_Y
    } : null;
}
export function capsizeBoat(stage, id, x, z, yaw, now) {
    const r = registry(stage);
    r.wrecks.set(id, {
        stage: 3,
        at: now,
        x,
        z,
        yaw,
        side: 1
    });
    r.capsized.push({
        id,
        type: r.seen.get(id)?.type ?? 'rowboat',
        x,
        z,
        yaw
    });
}
export function takeCapsized(stage) {
    const r = registry(stage);
    const out = r.capsized;
    r.capsized = [];
    return out;
}
export function forgetBoatWrecks(stage) {
    registry(stage).wrecks.clear();
}
export function boatWrecksOf(stage) {
    return registry(stage).wrecks;
}
