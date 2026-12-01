import { TIME } from '../../style/time.js';
import { partPhases } from '../signals.js';
import { GLOW_MIN, glowOf } from './glow.js';
let duskStartFor = '';
let duskStart = 0;
function glowStartInDusk() {
    const key = `${TIME.day}:${TIME.dusk}:${TIME.night}:${TIME.dawn}`;
    if (key === duskStartFor) return duskStart;
    const p = partPhases().dusk;
    let lo = 0, hi = 1;
    for(let i = 0; i < 24; i++){
        const mid = (lo + hi) / 2;
        const phase = p.start + (p.end - p.start) * mid;
        const within = mid * mid * (3 - 2 * mid);
        const glow = glowOf({
            phase,
            part: 'dusk',
            isDay: false,
            isDusk: true,
            isNight: false,
            isDawn: false,
            light: 1 - within,
            seconds: 0
        });
        if (glow >= GLOW_MIN) hi = mid;
        else lo = mid;
    }
    duskStartFor = key;
    duskStart = hi * TIME.dusk;
    return duskStart;
}
export function eveningSeconds(time) {
    const phases = partPhases();
    const loop = TIME.day + TIME.dusk + TIME.night + TIME.dawn;
    if (time.isDusk) return Math.max(0, (time.phase - phases.dusk.start) * loop - glowStartInDusk());
    if (time.isNight) return TIME.dusk - glowStartInDusk() + (time.phase - phases.night.start) * loop;
    return 0;
}
export function nightProgress(time) {
    if (time.isDawn) return 1;
    if (!time.isNight) return 0;
    const p = partPhases().night;
    return (time.phase - p.start) / (p.end - p.start);
}
export function dawnProgress(time) {
    if (!time.isDawn) return 0;
    const p = partPhases().dawn;
    return (time.phase - p.start) / (p.end - p.start);
}
