import { compose, rotationZ, scaling, translation } from '../../core/mat4.js';
import { defineBehaviour } from '../api.js';
import { easeInOut } from '../motion/ease.js';
import { onTwos } from '../motion/twos.js';
export const BALLOON_EVERY = 210;
export const BALLOON_CROSSING = 95;
const FROM = [
    -16,
    14
];
const TO = [
    14,
    -16
];
export function balloonAt(t) {
    const u = t / BALLOON_CROSSING;
    const rise = easeInOut(Math.min(1, u / 0.15)) * (1 - easeInOut(Math.max(0, (u - 0.85) / 0.15)));
    return {
        along: u,
        up: rise
    };
}
export default defineBehaviour({
    actor: 'balloon',
    create (_item, ctx) {
        ctx.instance.setVisible(false);
        return {
            wait: BALLOON_EVERY * (0.15 + 0.5 * ctx.rand('first')),
            t: 0,
            n: 0,
            shown: false,
            phase: ctx.rand('phase')
        };
    },
    update (state, dt, signals, ctx) {
        if (!state.shown) {
            state.wait -= dt;
            if (state.wait > 0 || !signals.time.isDay) return;
            state.shown = true;
            state.t = 0;
            ctx.instance.setVisible(true);
        }
        state.t += dt;
        if (state.t >= BALLOON_CROSSING) {
            state.shown = false;
            state.wait = BALLOON_EVERY * (0.7 + 0.6 * ctx.rand('wait', state.n++));
            ctx.instance.setVisible(false);
            return;
        }
        const { along, up } = balloonAt(state.t);
        const x = FROM[0] + (TO[0] - FROM[0]) * along, z = FROM[1] + (TO[1] - FROM[1]) * along;
        const y = 3 + 7 * up + 0.25 * Math.sin(state.t * 0.31 + state.phase * 6);
        const sway = 0.05 * Math.sin(onTwos(signals.time.seconds, state.phase) * 0.9 + state.phase * 4);
        ctx.instance.setMatrix(compose(translation(x, y, z), rotationZ(sway), scaling(1.6)));
    }
});
