import { multiply, rotationZ } from '../../core/mat4.js';
import { MECHANISMS } from '../../style/animation.js';
import { defineBehaviour } from '../api.js';
import { Twos } from '../motion/twos.js';
export function signPush(dirX, dirZ, strength, nx, nz) {
    return MECHANISMS.signSwing * strength * (dirX * nx + dirZ * nz);
}
export default defineBehaviour({
    prop: 'hanging-sign',
    create (_item, ctx) {
        return {
            angle: 0,
            speed: 0,
            twos: new Twos(ctx.rand('twos')),
            shown: 0
        };
    },
    update (state, dt, signals, ctx) {
        const step = state.twos.tick(dt);
        if (step === 0) return;
        const base = ctx.instance.base;
        const wind = signals.wind(base[12], base[14]);
        const len = Math.hypot(base[0], base[2]) || 1;
        const push = signPush(wind.dirX, wind.dirZ, wind.strength, base[0] / len, base[2] / len);
        for(let k = 0; k < 4; k++){
            const h = step / 4;
            state.speed += ((push - state.angle) * MECHANISMS.signSpring - state.speed * MECHANISMS.signDamp) * h;
            state.angle += state.speed * h;
        }
        state.angle = Math.max(-0.9, Math.min(0.9, state.angle));
        if (Math.abs(state.angle - state.shown) < 0.004) return;
        state.shown = state.angle;
        ctx.instance.setMatrix(Math.abs(state.angle) < 0.004 ? base : multiply(base, rotationZ(state.angle)));
    }
});
