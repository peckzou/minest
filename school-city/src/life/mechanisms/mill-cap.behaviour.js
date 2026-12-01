import { compose, invertAffine, multiply, rotationY, translation } from '../../core/mat4.js';
import { hubInNeck } from '../../gen/windmill/cap.js';
import { MECHANISMS } from '../../style/animation.js';
import { WINDMILL } from '../../style/houses.js';
import { defineBehaviour } from '../api.js';
import { carryOf } from '../feedback/carry.js';
import { angleDelta, glide } from '../motion/ease.js';
import { capTurnTable } from './turn.js';
export function capTarget(built, dirX, dirZ) {
    return angleDelta(built, Math.atan2(-dirX, -dirZ));
}
export default defineBehaviour({
    actor: 'mill-cap',
    create () {
        return {
            turn: 0,
            started: false,
            ax: 0,
            az: 0,
            built: 0,
            base: null
        };
    },
    update (state, dt, signals, ctx) {
        const base = ctx.instance.base;
        if (state.base === null || state.base[12] !== base[12] || state.base[14] !== base[14] || state.base[8] !== base[8]) {
            const neck = multiply(base, invertAffine(hubInNeck(WINDMILL.neckR)));
            state.ax = neck[12];
            state.az = neck[14];
            state.built = Math.atan2(neck[8], neck[10]);
            state.base = Array.from(base);
        }
        const wind = signals.wind(state.ax, state.az);
        const want = capTarget(state.built, wind.dirX, wind.dirZ);
        if (!state.started) {
            state.turn = want;
            state.started = true;
        } else {
            const d = angleDelta(state.turn, want) * glide(MECHANISMS.capTurn, dt);
            const most = MECHANISMS.capMaxSpeed * dt;
            state.turn += Math.max(-most, Math.min(most, d));
        }
        const turn = compose(translation(state.ax, 0, state.az), rotationY(state.turn), translation(-state.ax, 0, -state.az));
        if (ctx.item.home !== undefined) capTurnTable(ctx.stage).set(ctx.item.home, turn);
        const pose = multiply(turn, base);
        const carry = carryOf(ctx.stage, ctx.item.home);
        ctx.instance.setMatrix(carry ? multiply(carry, pose) : pose);
    },
    dispose (_state, ctx) {
        if (ctx.item.home !== undefined) capTurnTable(ctx.stage).delete(ctx.item.home);
    }
});
