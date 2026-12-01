import { SIZE_X as SIZE } from '../../core/grid.js';
export const SMALL_HULLS = {
    rowboat: {
        stern: -0.33,
        bow: 0.33,
        halfBeam: 0.15
    },
    rower: {
        stern: -0.33,
        bow: 0.33,
        halfBeam: 0.15
    },
    sailboat: {
        stern: -0.5,
        bow: 0.52,
        halfBeam: 0.19
    },
    'fishing-boat': {
        stern: -0.6,
        bow: 0.6,
        halfBeam: 0.24
    }
};
const all = new WeakMap();
export function newsOf(stage) {
    let n = all.get(stage);
    if (!n) all.set(stage, n = {
        ships: [],
        floats: new Map(),
        tick: 0,
        zones: [],
        small: [],
        inPort: new Set(),
        sounds: []
    });
    return n;
}
export function bigShipsOf(stage) {
    return all.get(stage)?.ships ?? [];
}
export function shipInFor(stage, callId) {
    return all.get(stage)?.inPort.has(callId) ?? false;
}
export function shipSoundsOf(stage) {
    const n = all.get(stage);
    if (!n || !n.sounds.length) return [];
    const out = n.sounds;
    n.sounds = [];
    return out;
}
export function fromHull(s, x, z) {
    const hx = Math.sin(s.yaw), hz = Math.cos(s.yaw);
    const dx = x - s.x, dz = z - s.z;
    const along = dx * hx + dz * hz;
    const across = Math.abs(-dx * hz + dz * hx);
    const a = Math.max(s.stern, Math.min(s.bow, along));
    return {
        gap: Math.hypot(along - a, across) - s.halfBeam,
        ahead: along - s.bow
    };
}
export function noteFloat(stage, id, type, x, z, yaw, speed = 0) {
    const size = SMALL_HULLS[type] ?? SMALL_HULLS.rowboat;
    const n = newsOf(stage);
    n.floats.set(id, {
        x,
        z,
        yaw,
        stern: size.stern,
        bow: size.bow,
        halfBeam: size.halfBeam,
        speed,
        seen: n.tick
    });
}
export function floatsOf(stage) {
    const n = all.get(stage);
    if (!n) return [];
    const out = [];
    for (const [id, f] of n.floats){
        if (f.seen >= n.tick - 1) out.push([
            id,
            f
        ]);
        else if (f.seen < n.tick - 120) n.floats.delete(id);
    }
    return out;
}
export function floatPoints(stage) {
    const out = [];
    for (const [, f] of floatsOf(stage)){
        const sx = Math.sin(f.yaw), cz = Math.cos(f.yaw);
        for (const a of [
            f.stern,
            0,
            f.bow
        ])out.push({
            x: f.x + sx * a,
            z: f.z + cz * a
        });
    }
    return out;
}
export function giveWay(stage, x, z, yaw, reach = 2.8, self = '') {
    const n = newsOf(stage);
    const out = {
        slow: 1,
        px: 0,
        pz: 0
    };
    const hx = Math.sin(yaw), hz = Math.cos(yaw);
    const me = n.floats.get(self);
    const own = me ? Math.max(me.bow, -me.stern) : 0.35;
    for (const [id, f] of floatsOf(stage)){
        if (id === self) continue;
        const near = fromHull(f, x, z);
        near.gap -= own - 0.35;
        if (near.gap > 1.4) continue;
        const sx = Math.sin(f.yaw), cz = Math.cos(f.yaw);
        const along = Math.max(f.stern, Math.min(f.bow, (x - f.x) * sx + (z - f.z) * cz));
        const nx = f.x + sx * along - x, nz = f.z + cz * along - z;
        const d = Math.hypot(nx, nz) || 1e-6;
        if ((nx * hx + nz * hz) / d > 0.2) out.slow = Math.min(out.slow, Math.max(0, Math.min(1, (near.gap - 0.45) / 0.9)));
        if (near.gap < 1.2) {
            const k = (1 - Math.max(0, near.gap) / 1.2) * 0.5;
            out.px -= nx / d * k;
            out.pz -= nz / d * k;
        }
    }
    const ships = n.ships;
    if (!ships.length) return out;
    for (const s of ships){
        const near = fromHull(s, x, z);
        if (near.gap > reach + 1.5) continue;
        const sx = Math.sin(s.yaw), sz = Math.cos(s.yaw);
        const along = Math.max(s.stern, Math.min(s.bow, (x - s.x) * sx + (z - s.z) * sz));
        const nx = s.x + sx * along - x, nz = s.z + sz * along - z;
        const d = Math.hypot(nx, nz) || 1e-6;
        const ahead = (nx * hx + nz * hz) / d;
        if (ahead > -0.2) out.slow = Math.min(out.slow, Math.max(0, Math.min(1, (near.gap - 0.55 - own) / reach)));
        if (near.gap < reach) {
            const k = (1 - Math.max(0, near.gap) / reach) * (0.45 + 0.6 * Math.min(1, s.speed));
            out.px -= nx / d * k;
            out.pz -= nz / d * k;
        }
    }
    return out;
}
export function clearAhead(s, boats) {
    const hx = Math.sin(s.yaw), hz = Math.cos(s.yaw);
    let k = 1;
    for (const b of boats){
        const dx = b.x - s.x, dz = b.z - s.z;
        const along = dx * hx + dz * hz - s.bow;
        const across = Math.abs(-dx * hz + dz * hx);
        if (along < -0.5 || along > 4 || across > s.halfBeam + 0.9) continue;
        k = Math.min(k, Math.max(0, Math.min(1, (along - 0.4) / 2.5)));
    }
    return k;
}
export function berthZoneAt(stage, x, z) {
    for (const s of all.get(stage)?.zones ?? [])if (fromHull(s, x, z).gap < 0) return s;
    return null;
}
const offsets = new WeakMap();
export function standAside(stage, owner, x, z, yaw, dt, self = '') {
    let off = offsets.get(owner);
    if (!off) offsets.set(owner, off = {
        x: 0,
        z: 0
    });
    const g = giveWay(stage, x + off.x, z + off.z, yaw, 2.8, self);
    if (g.px !== 0 || g.pz !== 0) {
        off.x += g.px * dt;
        off.z += g.pz * dt;
        const lo = 0.8, hi = SIZE - 0.8;
        off.x = Math.min(hi - x, Math.max(lo - x, off.x));
        off.z = Math.min(hi - z, Math.max(lo - z, off.z));
    } else {
        const k = Math.min(1, dt * 0.6);
        off.x -= off.x * k;
        off.z -= off.z * k;
    }
    return {
        x: x + off.x,
        z: z + off.z,
        slow: g.slow
    };
}
