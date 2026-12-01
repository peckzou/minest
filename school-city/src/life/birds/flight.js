import { shoulderOf } from '../../parts/actors/birds/kit.js';
import { SIZE_X, SIZE_Z } from '../../core/grid.js';
import { fxOf } from '../fx/fx.js';
import { angleDelta, easeOut, glide } from '../motion/ease.js';
import { fly } from '../motion/pose.js';
const SPECS = {
    gull: [
        {
            actor: 'bird-wing',
            variant: 'gull',
            params: {
                side: 1
            }
        },
        {
            actor: 'bird-wing',
            variant: 'gull',
            params: {
                side: -1
            }
        }
    ],
    pigeon: [
        {
            actor: 'bird-wing',
            variant: 'pigeon',
            params: {
                side: 1
            }
        },
        {
            actor: 'bird-wing',
            variant: 'pigeon',
            params: {
                side: -1
            }
        }
    ],
    swift: [
        {
            actor: 'bird-wing',
            variant: 'swift',
            params: {
                side: 1
            }
        },
        {
            actor: 'bird-wing',
            variant: 'swift',
            params: {
                side: -1
            }
        }
    ]
};
const HIDDEN = [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1
];
const scratch = new Array(16).fill(0);
export class Wings {
    left;
    right;
    shown = false;
    shoulder;
    constructor(stage, species){
        const [l, r] = SPECS[species];
        this.left = stage.spawn(l, HIDDEN);
        this.right = stage.spawn(r, HIDDEN);
        this.left.setVisible(false);
        this.right.setVisible(false);
        this.shoulder = shoulderOf(species);
    }
    cutAtEdge() {
        this.left.setParams(1, 0, 0, -1);
        this.right.setParams(1, 0, 0, -1);
    }
    show(visible) {
        if (visible === this.shown) return;
        this.shown = visible;
        this.left.setVisible(visible);
        this.right.setVisible(visible);
    }
    get visible() {
        return this.shown;
    }
    pose(body, angle) {
        if (!this.shown) return;
        const [sx, sy, sz] = this.shoulder;
        const c = Math.cos(angle);
        for(let k = 0; k < 2; k++){
            const side = k === 0 ? 1 : -1;
            const s = Math.sin(angle) * side;
            const m = scratch;
            for(let r = 0; r < 3; r++){
                const X = body[r], Y = body[4 + r], Z = body[8 + r];
                m[r] = c * X + s * Y;
                m[4 + r] = -s * X + c * Y;
                m[8 + r] = Z;
                m[12 + r] = body[12 + r] + side * sx * X + sy * Y + sz * Z;
            }
            m[3] = m[7] = m[11] = 0;
            m[15] = 1;
            (k === 0 ? this.left : this.right).setMatrix(m);
        }
    }
    release() {
        this.left.release();
        this.right.release();
    }
}
export function attitude(yaw = 0) {
    return {
        x: 0,
        y: 0,
        z: 0,
        yaw,
        pitch: 0,
        roll: 0,
        moving: false
    };
}
export function steer(a, x, y, z, dt, bank = 0.7, maxBank = 0.6) {
    if (a.moving && dt > 0) {
        const vx = (x - a.x) / dt, vy = (y - a.y) / dt, vz = (z - a.z) / dt;
        const ground = Math.hypot(vx, vz);
        let turn = 0;
        if (ground > 0.15) {
            const d = angleDelta(a.yaw, Math.atan2(vx, vz));
            const step = d * glide(9, dt);
            a.yaw += step;
            turn = step / dt;
        }
        const wantRoll = Math.max(-maxBank, Math.min(maxBank, -turn * bank));
        a.roll += (wantRoll - a.roll) * glide(5, dt);
        const wantPitch = ground > 0.15 ? Math.max(-0.6, Math.min(0.6, Math.atan2(vy, ground) * 0.8)) : 0;
        a.pitch += (wantPitch - a.pitch) * glide(5, dt);
    }
    a.x = x;
    a.y = y;
    a.z = z;
    a.moving = true;
}
const LEAVE_SPEED = 3.4;
const LEAVE_PAST = 6;
export const ARRIVE = {
    time: 2.6,
    far: 7,
    up: 3
};
const ISLAND_MIDDLE = SIZE_X / 2;
function toEdge(x, z, dx, dz) {
    let t = Infinity;
    if (dx > 1e-6) t = Math.min(t, (SIZE_X - x) / dx);
    if (dx < -1e-6) t = Math.min(t, -x / dx);
    if (dz > 1e-6) t = Math.min(t, (SIZE_Z - z) / dz);
    if (dz < -1e-6) t = Math.min(t, -z / dz);
    return Number.isFinite(t) ? Math.max(0, t) : 0;
}
function cruise(t) {
    return (t < 0.2 ? t * t / 0.4 : t - 0.1) / 0.9;
}
export function flyOff(stage, spec, from, seed, away, beat = true) {
    const x0 = from[12], y0 = from[13], z0 = from[14];
    const out0 = Math.hypot(x0 - ISLAND_MIDDLE, z0 - ISLAND_MIDDLE) || 1;
    let dx = (x0 - ISLAND_MIDDLE) / out0, dz = (z0 - ISLAND_MIDDLE) / out0;
    if (away) {
        const ax = x0 - away.x, az = z0 - away.z, d = Math.hypot(ax, az);
        if (d > 1e-3) {
            dx += 2 * ax / d;
            dz += 2 * az / d;
        }
    }
    const turn = ((seed >>> 0) % 1000 / 1000 - 0.5) * 0.8;
    let len = Math.hypot(dx, dz);
    if (len < 1e-3) {
        dx = Math.cos(seed);
        dz = Math.sin(seed);
        len = 1;
    }
    const c = Math.cos(turn), s = Math.sin(turn);
    const ux = dx / len * c - dz / len * s, uz = dx / len * s + dz / len * c;
    const dist = toEdge(x0, z0, ux, uz) + LEAVE_PAST;
    const yaw = Math.atan2(ux, uz);
    const climb = Math.min(5, 1.5 + dist * 0.2);
    fxOf(stage).play(spec, dist / LEAVE_SPEED, (t, out)=>{
        const along = dist * cruise(t);
        const up = climb * Math.min(1, t * 3) * (2 - Math.min(1, t * 3));
        fly(x0 + ux * along, y0 + up, z0 + uz * along, yaw, t < 0.2 ? 0.35 : 0.05, 0, 1, out);
        if (beat && Math.floor(t * dist * 3) % 2 === 1) {
            out[0] *= 0.45;
            out[1] *= 0.45;
            out[2] *= 0.45;
        }
    }, {
        smooth: true
    });
}
export function arriving(u, x, y, z, from, out) {
    const k = 1 - easeOut(Math.max(0, Math.min(1, u)));
    out.x = x + Math.cos(from) * ARRIVE.far * k;
    out.z = z + Math.sin(from) * ARRIVE.far * k;
    out.y = y + ARRIVE.up * k * k;
    return Math.atan2(-Math.cos(from), -Math.sin(from));
}
