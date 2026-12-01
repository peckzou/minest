import { MOTION } from '../../style/animation.js';
export const clamp01 = (t)=>t < 0 ? 0 : t > 1 ? 1 : t;
export const lerp = (a, b, t)=>a + (b - a) * t;
export function easeIn(t) {
    const x = clamp01(t);
    return x * x * x;
}
export function easeOut(t) {
    const x = 1 - clamp01(t);
    return 1 - x * x * x;
}
export function easeInOut(t) {
    const x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}
export function pop(t, overshoot = MOTION.overshoot) {
    const x = clamp01(t) - 1;
    return 1 + (overshoot + 1) * x * x * x + overshoot * x * x;
}
export function settle(t, cycles = 1.5) {
    const x = clamp01(t);
    return Math.sin(x * cycles * Math.PI * 2) * (1 - x) * (1 - x);
}
export function arc(t) {
    const x = clamp01(t);
    return 4 * x * (1 - x);
}
export function span(t, a, b) {
    return b === a ? t >= b ? 1 : 0 : clamp01((t - a) / (b - a));
}
export function approach(from, to, step) {
    return from < to ? Math.min(to, from + step) : Math.max(to, from - step);
}
export function glide(rate, dt) {
    return 1 - Math.exp(-rate * dt);
}
export function angleDelta(a, b) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
}
