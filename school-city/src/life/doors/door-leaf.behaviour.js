import { invertAffine, multiply } from '../../core/mat4.js';
import { HATCH, hatchLift, hingesOf, leafSwing, wallInSocket } from '../../parts/openings/door-leaf.js';
import { defineBehaviour } from '../api.js';
import { carryOf } from '../feedback/carry.js';
import { houseGlowOf } from '../dusk/occupancy.js';
import { easeInOut } from '../motion/ease.js';
import { Twos } from '../motion/twos.js';
import { doorTableOf } from './table.js';
export function doorKeyOf(at) {
    if (at && 'socket' in at) {
        const i = at.socket.lastIndexOf('/');
        return i < 0 ? at.socket : at.socket.slice(0, i);
    }
    if (at && 'cell' in at) return `hatch@${at.cell}`;
    return '';
}
function swingOf(s, i, f) {
    const local = s.kind === 'hatch' ? hatchLift(f * HATCH.lift) : leafSwing(hingesOf(s.kind)[i], f * hingesOf(s.kind)[i].swing);
    return multiply(multiply(s.wall, local), s.unwall);
}
export default defineBehaviour({
    actor: 'door-leaf',
    create (item, ctx) {
        const variant = item.variant ?? 'plain';
        const kind = variant === 'double-right' ? 'double' : variant;
        const derived = item.params?.derived === 1;
        const wall = kind === 'hatch' && derived ? [
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            1
        ] : wallInSocket(kind, Math.max(0, Math.round(item.params?.steps ?? 0)));
        let extra = null;
        if (variant === 'double') extra = ctx.stage.spawn({
            actor: 'door-leaf',
            variant: 'double-right'
        }, ctx.instance.base);
        else if (kind === 'hatch' && derived) extra = ctx.stage.spawn({
            actor: 'door-leaf',
            variant: 'hatch',
            params: {
                frame: 1
            }
        }, ctx.instance.base);
        return {
            key: doorKeyOf(item.at),
            kind,
            wall,
            unwall: invertAffine(wall),
            extra,
            twos: new Twos(ctx.rand('twos')),
            shown: 0,
            base: null,
            carried: false,
            glow: 1
        };
    },
    update (state, dt, _signals, ctx) {
        const glow = houseGlowOf(ctx.stage, ctx.item.home);
        if (glow !== state.glow) {
            state.glow = glow;
            ctx.instance.setParams(glow);
            if (state.kind === 'double') state.extra?.setParams(glow);
        }
        const open = doorTableOf(ctx.stage)?.open(state.key) ?? 0;
        const carry = carryOf(ctx.stage, ctx.item.home);
        const base = ctx.instance.base;
        const tick = state.twos.tick(dt) > 0;
        const f = easeInOut(open);
        const moved = base !== state.base || carry !== null || state.carried;
        if (!moved && (f === state.shown || !tick && f !== 0)) return;
        state.shown = f;
        state.base = base;
        state.carried = carry !== null;
        const place = (h, i)=>{
            const m = multiply(base, swingOf(state, i, f));
            h.setMatrix(carry ? multiply(carry, m) : m);
        };
        place(ctx.instance, 0);
        if (state.extra) {
            if (state.kind === 'double') place(state.extra, 1);
            else if (moved) state.extra.setMatrix(carry ? multiply(carry, base) : base);
        }
    },
    dispose (state) {
        state.extra?.release();
    }
});
