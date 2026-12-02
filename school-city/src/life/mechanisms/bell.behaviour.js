import { multiply, rotationX } from '../../core/mat4.js';
import { MECHANISMS } from '../../style/animation.js';
import { defineBehaviour } from '../api.js';
import { eveningSeconds } from '../dusk/evening.js';
import { carryOf } from '../feedback/carry.js';
import { easeIn, easeOut } from '../motion/ease.js';
import { onTwos } from '../motion/twos.js';
import { pealAt } from './peal.js';
export function bellAngle(time, delay, seconds, extra = null) {
    const ext = extra !== null ? time.seconds - extra - delay : -1;
    if (!time.isDusk && !time.isNight && !(ext > 0 && ext < MECHANISMS.pealTime)) return 0;
    const t = ext > 0 && ext < MECHANISMS.pealTime ? ext : eveningSeconds(time) - delay;
    const len = MECHANISMS.pealTime;
    if (t <= 0 || t >= len) return 0;
    const up = easeOut(Math.min(1, t / (MECHANISMS.bellPeriod * 2)));
    const down = t > len * 0.66 ? 1 - easeIn((t - len * 0.66) / (len * 0.34)) : 1;
    return MECHANISMS.bellSwing * up * down * Math.sin(seconds * Math.PI * 2 / MECHANISMS.bellPeriod);
}
export default defineBehaviour({
    actor: 'bell',
    create (_item, ctx) {
        return {
            delay: ctx.rand('delay') * 2.5,
            phase: ctx.rand('twos'),
            still: false
        };
    },
    update (state, _dt, signals, ctx) {
        const angle = bellAngle(signals.time, state.delay, onTwos(signals.time.seconds, state.phase), pealAt(ctx.stage));
        const carry = carryOf(ctx.stage, ctx.item.home);
        if (angle === 0 && !carry) {
            if (!state.still) ctx.instance.setMatrix(ctx.instance.base);
            state.still = true;
            return;
        }
        state.still = false;
        const pose = multiply(ctx.instance.base, rotationX(angle));
        ctx.instance.setMatrix(carry ? multiply(carry, pose) : pose);
    }
});
