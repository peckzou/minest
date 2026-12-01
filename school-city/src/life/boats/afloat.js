import { SEA_Y } from '../../core/grid.js';
import { BOATS } from '../../style/boats.js';
import { fxOf } from '../fx/fx.js';
import { easeOut } from '../motion/ease.js';
import { place } from '../motion/pose.js';
const TAU = Math.PI * 2;
export function swellAt(seconds, phase, length, wind, out = {
    heave: 0,
    roll: 0,
    pitch: 0
}) {
    const period = BOATS.bobPeriod * Math.sqrt(length / BOATS.rowLength);
    const lively = 0.55 + 0.9 * Math.min(1.2, wind);
    const small = Math.sqrt(BOATS.rowLength / length);
    out.heave = BOATS.bob * lively * Math.sin((seconds / period + phase) * TAU);
    out.roll = BOATS.roll * lively * small * Math.sin((seconds / (period * 1.37) + phase * 3.1) * TAU);
    out.pitch = BOATS.pitch * lively * small * Math.sin((seconds / (period * 0.81) + phase * 5.3) * TAU);
    return out;
}
export const RIDGE = 0.012;
export function ringPose(t, x, z, yaw, rx, rz, grow, out) {
    const k = 1 + (grow - 1) * easeOut(t);
    const shown = Math.min(1, t / 0.12) * (1 - t) ** 1.2;
    place(x, SEA_Y + RIDGE * (shown - 1) - 0.0004, z, yaw, rx * k, RIDGE, rz * k, out);
}
const HULL_RING = {
    actor: 'water-ring',
    variant: 'hull'
};
export function hullRing(stage, x, z, yaw, beam, length, grow = 1.45, life = BOATS.wakeLife) {
    fxOf(stage).play(HULL_RING, life, (t, m)=>ringPose(t, x, z, yaw, beam * 0.56, length * 0.52, grow, m));
}
export function wakeRing(stage, x, z, radius, grow, life) {
    fxOf(stage).play(HULL_RING, life, (t, m)=>ringPose(t, x, z, x * 7.3 + z * 3.1, radius, radius, grow, m));
}
const wavesOn = new WeakMap();
export function pushWave(stage, x, z, seconds, amp) {
    let w = wavesOn.get(stage);
    if (!w) wavesOn.set(stage, w = []);
    w.push({
        x,
        z,
        t: seconds,
        amp
    });
    if (w.length > 4) w.shift();
}
export function rockBy(stage, x, z, seconds, out) {
    const w = wavesOn.get(stage);
    if (!w) return out;
    for (const v of w){
        const age = seconds - v.t;
        if (age < 0 || age > 9) continue;
        const d = Math.hypot(x - v.x, z - v.z) - age * 1.6;
        if (Math.abs(d) > 1.4) continue;
        const k = Math.cos(d / 1.4 * (Math.PI / 2)) * v.amp * Math.exp(-age * 0.3) * Math.min(1, 3 / (1 + Math.hypot(x - v.x, z - v.z)));
        out.heave += 0.06 * k * Math.sin(age * 6.5);
        out.roll += 0.16 * k * Math.sin(age * 5.2 + 0.7);
        out.pitch += 0.07 * k * Math.cos(age * 5.8);
    }
    return out;
}
