import { SEA_Y, SIZE_X, SIZE_Z } from '../core/grid.js';
export const FLIGHT = {
    speed: 6,
    minScale: 0.25,
    maxScale: 4,
    accel: 7,
    radius: 0.16,
    margin: 8,
    headroom: 10,
    step: 1 / 120,
    maxFrame: 0.1
};
export function flightBox(map) {
    const m = FLIGHT.margin;
    return {
        lo: [
            -m,
            SEA_Y + FLIGHT.radius,
            -m
        ],
        hi: [
            SIZE_X + m,
            map.top + FLIGHT.headroom,
            SIZE_Z + m
        ]
    };
}
export function startFlight(map, eye, yaw, pitch, scale = 1) {
    const box = flightBox(map);
    for(let a = 0; a < 3; a++){
        box.lo[a] = Math.min(box.lo[a], eye[a]);
        box.hi[a] = Math.max(box.hi[a], eye[a]);
    }
    return {
        eye: [
            eye[0],
            eye[1],
            eye[2]
        ],
        vel: [
            0,
            0,
            0
        ],
        yaw,
        pitch,
        scale,
        box
    };
}
export function changeSpeed(f, notches) {
    f.scale = Math.min(FLIGHT.maxScale, Math.max(FLIGHT.minScale, f.scale * Math.pow(1.25, notches)));
}
export function clearAt(map, p) {
    const r = FLIGHT.radius;
    for (const dx of [
        -r,
        r
    ])for (const dy of [
        -r,
        r
    ])for (const dz of [
        -r,
        r
    ])if (map.hidden(p[0] + dx, p[1] + dy, p[2] + dz)) return false;
    return !(map.hidden(p[0], p[1], p[2]) || map.hidden(p[0] + r, p[1], p[2]) || map.hidden(p[0] - r, p[1], p[2]) || map.hidden(p[0], p[1], p[2] + r) || map.hidden(p[0], p[1], p[2] - r) || map.hidden(p[0], p[1] + r, p[2]) || map.hidden(p[0], p[1] - r, p[2]));
}
export function axesOf(yaw, pitch) {
    const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
    return {
        forward: [
            -Math.sin(y) * Math.cos(p),
            Math.sin(p),
            -Math.cos(y) * Math.cos(p)
        ],
        right: [
            Math.cos(y),
            0,
            -Math.sin(y)
        ]
    };
}
export function stepFlight(map, f, input, dt) {
    const t = Math.min(FLIGHT.maxFrame, Math.max(0, dt));
    if (t <= 0) return;
    const n = Math.ceil(t / FLIGHT.step - 1e-9);
    for(let i = 0; i < n; i++)tick(map, f, input, t / n);
}
function tick(map, f, input, dt) {
    const { forward, right } = axesOf(f.yaw, f.pitch);
    const want = [
        0,
        1,
        2
    ].map((a)=>forward[a] * input.forward + right[a] * input.strafe + (a === 1 ? input.rise : 0));
    const len = Math.hypot(want[0], want[1], want[2]);
    const top = FLIGHT.speed * f.scale;
    const k = 1 - Math.exp(-FLIGHT.accel * dt);
    for(let a = 0; a < 3; a++){
        const goal = len > 1e-9 ? want[a] / Math.max(1, len) * top : 0;
        f.vel[a] = f.vel[a] + (goal - f.vel[a]) * k;
        if (len <= 1e-9 && Math.abs(f.vel[a]) < 0.01) f.vel[a] = 0;
    }
    const free = !clearAt(map, f.eye);
    for (const a of [
        1,
        0,
        2
    ]){
        const v = f.vel[a];
        if (v === 0) continue;
        const was = f.eye[a];
        let next = was + v * dt;
        const lo = f.box.lo[a], hi = f.box.hi[a];
        if (next < lo && next < was) next = Math.max(next, Math.min(was, lo));
        if (next > hi && next > was) next = Math.min(next, Math.max(was, hi));
        f.eye[a] = next;
        if (!free && !clearAt(map, f.eye)) {
            let ok = was, bad = next;
            for(let i = 0; i < 8; i++){
                const mid = (ok + bad) / 2;
                f.eye[a] = mid;
                if (clearAt(map, f.eye)) ok = mid;
                else bad = mid;
            }
            f.eye[a] = ok;
            f.vel[a] = 0;
        } else if (f.eye[a] !== was + v * dt) f.vel[a] = 0;
    }
    const home = flightBox(map);
    for(let a = 0; a < 3; a++){
        f.box.lo[a] = Math.min(Math.max(f.box.lo[a], Math.min(home.lo[a], f.eye[a])), home.lo[a]);
        f.box.hi[a] = Math.max(Math.min(f.box.hi[a], Math.max(home.hi[a], f.eye[a])), home.hi[a]);
    }
}
