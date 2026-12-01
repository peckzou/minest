import { boatPose } from '../mischief/boatwreck.js';
import { SEA_Y } from '../../core/grid.js';
import { positionOf } from '../../core/mat4.js';
import { BOATS } from '../../style/boats.js';
import { fly, yawOf } from '../motion/pose.js';
import { onTwos } from '../motion/twos.js';
import { hullRing, swellAt } from './afloat.js';
export function floatingAt(base, phase, length, beam) {
    const [x, , z] = positionOf(base);
    return {
        x,
        z,
        yaw: yawOf(base),
        length,
        beam,
        phase,
        drawn: NaN,
        ring: NaN,
        dressing: null,
        swell: {
            heave: 0,
            roll: 0,
            pitch: 0
        },
        m: new Array(16).fill(0)
    };
}
export function refloat(f, base) {
    const [x, , z] = positionOf(base);
    f.x = x;
    f.z = z;
    f.yaw = yawOf(base);
    f.drawn = NaN;
}
export function poseFloating(f, signals, instance, stage, dressing, heel = 0, boat) {
    const now = onTwos(signals.time.seconds, f.phase);
    if (now === f.drawn && dressing === f.dressing) return false;
    f.drawn = now;
    f.dressing = dressing;
    const wind = signals.wind(f.x, f.z).strength;
    const sw = swellAt(now, f.phase, f.length, wind, f.swell);
    fly(f.x, SEA_Y + sw.heave, f.z, f.yaw, sw.pitch, sw.roll + heel, 1, f.m);
    if (boat) boatPose(stage, boat.id, boat.type, f.m, signals.time.seconds);
    instance.setMatrix(f.m);
    const beat = Math.floor(now / BOATS.wakeEvery + f.phase);
    if (beat !== f.ring) {
        if (!Number.isNaN(f.ring)) hullRing(stage, f.x, f.z, f.yaw, f.beam, f.length);
        f.ring = beat;
    }
    return true;
}
