import { compose, multiply, scaling, translation } from '../../core/mat4.js';
import { arcPoint, upPoint } from '../../parts/actors/mechanisms/water-jet.part.js';
import { MECHANISMS } from '../../style/animation.js';
import { defineBehaviour } from '../api.js';
import { carryOf } from '../feedback/carry.js';
import { easeIn } from '../motion/ease.js';
import { onTwos } from '../motion/twos.js';
export function beadAlong(seconds, i, n, phase) {
    const t = (seconds / Math.max(0.1, MECHANISMS.jetFall) + i / n + phase) % 1;
    return easeIn(t) * 0.7 + t * 0.3;
}
export default defineBehaviour({
    actor: 'water-jet',
    create (_item, ctx) {
        const n = Math.max(0, Math.round(MECHANISMS.jetBeads));
        const beads = [];
        for(let i = 0; i < n; i++)beads.push(ctx.stage.spawn({
            actor: 'water-jet',
            variant: 'bead'
        }, ctx.instance.base));
        return {
            beads,
            phase: ctx.rand('phase'),
            twos: ctx.rand('twos')
        };
    },
    update (state, _dt, signals, ctx) {
        const s = signals.time.seconds;
        const carry = carryOf(ctx.stage, ctx.item.home);
        const base = carry ? multiply(carry, ctx.instance.base) : ctx.instance.base;
        const up = ctx.item.variant === 'up';
        const reach = ctx.item.params?.reach ?? 0.09;
        const drop = ctx.item.params?.drop ?? (up ? 0.15 : 0.3);
        const p = onTwos(s, state.twos);
        const breath = 1 + 0.06 * Math.sin(p * 4.1 + state.phase * 6) + 0.03 * Math.sin(p * 9.7);
        ctx.instance.setMatrix(up ? compose(base, scaling(1, breath, 1)) : compose(base, scaling(1, breath, 1 / breath)));
        const n = state.beads.length;
        for(let i = 0; i < n; i++){
            const t = beadAlong(s, i, n, state.phase);
            const at = up ? upPoint(0.15 + 0.85 * t, drop * breath, i % 2 === 0 ? 1 : -1) : arcPoint(t, reach * breath, drop / breath);
            const size = 0.7 + 0.5 * Math.sin(t * Math.PI);
            state.beads[i].setMatrix(compose(base, translation(at[0], at[1], at[2]), scaling(size)));
        }
    },
    dispose (state) {
        for (const b of state.beads)b.release();
    }
});
