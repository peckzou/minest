import { keyX, keyZ } from '../../core/grid.js';
import { WINDY } from '../../style/animation.js';
import { DOCK } from '../../style/dock.js';
import { ringPose } from '../boats/afloat.js';
import { defineBehaviour } from '../api.js';
import { onTwos } from '../motion/twos.js';
const OFFSET = {
    c: [
        0,
        0
    ],
    n: [
        0,
        -1
    ],
    e: [
        1,
        0
    ],
    s: [
        0,
        1
    ],
    w: [
        -1,
        0
    ],
    ne: [
        1,
        -1
    ],
    se: [
        1,
        1
    ],
    sw: [
        -1,
        1
    ],
    nw: [
        -1,
        -1
    ]
};
function locate(state, at, variant, radius) {
    const stilt = variant === 'stilt';
    state.radius = radius ?? (stilt ? 0.085 : 0.3);
    if (!at) return;
    const [ox, oz] = OFFSET[at.pos];
    const out = stilt ? 0.5 - DOCK.stiltInset : at.pos === 'c' ? 0 : 0.5;
    state.x = keyX(at.cell) + 0.5 + ox * out;
    state.z = keyZ(at.cell) + 0.5 + oz * out;
}
export default defineBehaviour({
    actor: 'water-ring',
    create (item, ctx) {
        const state = {
            x: 0,
            z: 0,
            radius: 0.1,
            phase: ctx.rand('beat'),
            turn: ctx.rand('turn') * Math.PI * 2,
            drawn: NaN,
            shown: true,
            dressing: null,
            m: new Array(16).fill(0)
        };
        locate(state, item.at && 'cell' in item.at ? item.at : null, item.variant, item.params?.radius);
        return state;
    },
    changed (state, ctx) {
        const item = ctx.item;
        locate(state, item.at && 'cell' in item.at ? item.at : null, item.variant, item.params?.radius);
        state.drawn = NaN;
    },
    update (state, _dt, signals, ctx) {
        const every = Math.max(0.2, WINDY.ringEvery);
        const now = onTwos(signals.time.seconds, state.phase);
        if (now === state.drawn && ctx.dressing === state.dressing) return;
        if (ctx.dressing !== state.dressing) {
            state.dressing = ctx.dressing;
            state.shown = true;
        }
        state.drawn = now;
        const beat = now / every + state.phase;
        const age = (beat - Math.floor(beat)) * every;
        const life = Math.min(every, WINDY.ringLife);
        if (age >= life) {
            if (state.shown) {
                state.shown = false;
                ctx.instance.setVisible(false);
            }
            return;
        }
        ringPose(age / life, state.x, state.z, state.turn + Math.floor(beat) * 2.4, state.radius, state.radius, WINDY.ringGrow, state.m);
        ctx.instance.setMatrix(state.m);
        if (!state.shown) {
            state.shown = true;
            ctx.instance.setVisible(true);
        }
    }
});
