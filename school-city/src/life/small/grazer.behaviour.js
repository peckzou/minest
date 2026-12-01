import { multiply, rotationY } from '../../core/mat4.js';
import { defineBehaviour } from '../api.js';
import { easeInOut } from '../motion/ease.js';
import { critterPoseOf } from '../mischief/critters.js';
export default defineBehaviour({
    prop: 'grazer',
    create (_item, ctx) {
        return {
            turn: 0,
            from: 0,
            to: 0,
            t: 1,
            wait: 5 + 15 * ctx.rand('wait'),
            n: 0
        };
    },
    update (state, dt, signals, ctx) {
        const held = critterPoseOf(ctx.stage, ctx.item.id, 'grazer', multiply(ctx.instance.base, rotationY(state.turn)), 0.3);
        if (held) {
            ctx.instance.setMatrix(held);
            state.t = Math.max(state.t, 0.999);
            return;
        }
        if (state.t >= 1) {
            if (signals.time.isNight) return;
            state.wait -= dt;
            if (state.wait > 0) return;
            const k = state.n++;
            state.from = state.turn;
            state.to = Math.max(-1, Math.min(1, state.turn + (ctx.rand('turn', k) - 0.5) * 1.4));
            state.t = 0;
            state.wait = 10 + 20 * ctx.rand('wait', k);
        }
        state.t = Math.min(1, state.t + dt / 1.1);
        state.turn = state.from + (state.to - state.from) * easeInOut(state.t);
        ctx.instance.setMatrix(multiply(ctx.instance.base, rotationY(state.turn)));
    }
});
