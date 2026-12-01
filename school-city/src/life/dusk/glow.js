import { gradeAt } from '../../render/grade.js';
let lastPhase = NaN;
let lastGlow = 0;
export function glowOf(time) {
    if (time.phase !== lastPhase) {
        lastPhase = time.phase;
        lastGlow = gradeAt(time).glow;
    }
    return lastGlow;
}
export const GLOW_MIN = 0.02;
export function canGlow(glow) {
    return glow >= GLOW_MIN;
}
export function litParam(on, glow) {
    if (on <= 0 || glow < GLOW_MIN) return 0;
    return Math.min(on / glow, 1 / GLOW_MIN);
}
