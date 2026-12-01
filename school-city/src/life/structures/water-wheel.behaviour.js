import { multiply, rotationZ } from '../../core/mat4.js';
import { defineBehaviour } from '../api.js';
import { carryOf } from '../feedback/carry.js';
import { Twos } from '../motion/twos.js';
export const WHEEL_SPEED = 0.55;
export default defineBehaviour({
    actor: 'water-wheel',
    create (_item, ctx) {
        return {
            angle: ctx.rand('angle') * Math.PI * 2,
            twos: new Twos(ctx.rand('twos')),
            carried: false
        };
    },
    update (state, dt, _signals, ctx) {
        const step = state.twos.tick(dt);
        const carry = carryOf(ctx.stage, ctx.item.home);
        if (step === 0 && !carry && !state.carried) return;
        state.angle = (state.angle - WHEEL_SPEED * step) % (Math.PI * 2);
        const pose = multiply(ctx.instance.base, rotationZ(state.angle));
        ctx.instance.setMatrix(carry ? multiply(carry, pose) : pose);
        state.carried = carry !== null;
    }
});
