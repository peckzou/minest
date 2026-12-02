import { multiply, rotationZ } from '../../core/mat4.js';
import { defineBehaviour } from '../api.js';
import { partPhases } from '../signals.js';
import { carryOf } from '../feedback/carry.js';
export function gameHour(time) {
    const p = partPhases();
    const along = (part)=>(time.phase - p[part].start) / (p[part].end - p[part].start);
    if (time.phase < p.day.end) return 6 + 12 * along('day');
    if (time.phase < p.dusk.end) return 18 + 3 * along('dusk');
    if (time.phase < p.night.end) return (21 + 8 * along('night')) % 24;
    return 5 + along('dawn');
}
const hand = (base, turns)=>multiply(base, rotationZ(-turns * Math.PI * 2));
export default defineBehaviour({
    actor: 'clock-hands',
    create (item, ctx) {
        return {
            minute: ctx.stage.spawn({
                actor: 'clock-hands',
                variant: 'minute',
                params: {
                    radius: item.params?.radius ?? 0.25
                }
            }, ctx.instance.base)
        };
    },
    update (state, _dt, signals, ctx) {
        const hours = gameHour(signals.time);
        const carry = carryOf(ctx.stage, ctx.item.home);
        const base = carry ? multiply(carry, ctx.instance.base) : ctx.instance.base;
        ctx.instance.setMatrix(hand(base, hours % 12 / 12));
        state.minute.setMatrix(hand(base, hours % 1));
    },
    dispose (state) {
        state.minute.release();
    }
});
