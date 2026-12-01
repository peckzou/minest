import { multiply, positionOf, rotationZ } from '../../core/mat4.js';
import { WINDY } from '../../style/animation.js';
import { defineBehaviour } from '../api.js';
import { carryOf } from '../feedback/carry.js';
import { glide } from '../motion/ease.js';
import { Twos } from '../motion/twos.js';
import { capTurnOf } from '../mechanisms/turn.js';
export function sailSpeed(strength, facing) {
    const bite = 0.35 + 0.65 * Math.abs(facing);
    return WINDY.sailIdle + WINDY.sailSpeed * strength * bite;
}
export default defineBehaviour({
    actor: 'windmill-sails',
    create (_item, ctx) {
        return {
            angle: ctx.rand('angle') * Math.PI * 2,
            speed: WINDY.sailIdle,
            twos: new Twos(ctx.rand('twos')),
            carried: false,
            turn: null
        };
    },
    update (state, dt, signals, ctx) {
        const step = state.twos.tick(dt);
        const carry = carryOf(ctx.stage, ctx.item.home);
        const turn = capTurnOf(ctx.stage, ctx.item.home);
        if (step === 0 && !carry && !state.carried && turn === state.turn) return;
        state.turn = turn;
        const base = turn ? multiply(turn, ctx.instance.base) : ctx.instance.base;
        if (step > 0) {
            const [x, , z] = positionOf(base);
            const wind = signals.wind(x, z);
            const len = Math.hypot(base[8], base[10]) || 1;
            const facing = (wind.dirX * base[8] + wind.dirZ * base[10]) / len;
            state.speed += (sailSpeed(wind.strength, facing) - state.speed) * glide(WINDY.sailInertia, step);
            state.angle = (state.angle - state.speed * step) % (Math.PI * 2);
        }
        const pose = multiply(base, rotationZ(state.angle));
        ctx.instance.setMatrix(carry ? multiply(carry, pose) : pose);
        state.carried = carry !== null;
    }
});
