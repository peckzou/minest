import { compose, multiply, scaling, translation } from '../../core/mat4.js';
import { rand } from '../../core/rand.js';
import { MOTION } from '../../style/animation.js';
import { festivalStyle } from '../../style/festival-style.js';
import { defineSystem } from '../api.js';
import { canGlow, glowOf, litParam } from '../dusk/glow.js';
import { clamp01, easeIn, pop } from '../motion/ease.js';
import { seasonOf, weatherOf } from '../season.js';
import { burst, nextBurst } from './firecrackers.js';
export const FESTIVAL_TYPES = new Set([
    'festival-lights',
    'wreath',
    'festival-tree',
    'snowman'
]);
const RISE = 0.6;
const EAVE_Y = -0.14;
export function festivalOrder(seed, p, house) {
    if (p.type === 'festival-tree') return 0.02;
    const k = house ?? p.id;
    return 0.06 + 0.9 * rand(seed, 'festival', k);
}
export default defineSystem({
    id: 'seasons.festival',
    order: 21,
    create () {
        return {
            items: [],
            dressing: null,
            m: new Array(16).fill(0),
            stage: null,
            seed: 0,
            wait: 0,
            bursts: 0
        };
    },
    sync (state, next, _prev, ctx) {
        const dressing = next.dressing;
        if (!dressing || dressing === state.dressing) return;
        state.dressing = dressing;
        state.stage = ctx.stage;
        state.seed = ctx.seed;
        const was = new Map(state.items.map((i)=>[
                i.id,
                i
            ]));
        const owner = new Map();
        for (const sk of [
            ...next.shape.sockets,
            ...dressing.sockets
        ])if (sk.structure !== undefined) owner.set(sk.id, String(sk.structure));
        state.items = [];
        for (const p of dressing.props){
            if (!FESTIVAL_TYPES.has(p.type)) continue;
            const old = was.get(p.id);
            const how = p.type === 'festival-lights' ? p.variant === 'eave' ? 'eave' : 'line' : 'point';
            const item = {
                id: p.id,
                handle: ctx.stage.instance(p.id),
                at: festivalOrder(ctx.seed, p, 'socket' in p.at ? owner.get(p.at.socket) : undefined),
                how,
                snow: p.type === 'snowman',
                shown: old?.shown ?? NaN,
                want: old?.want ?? 0,
                param: NaN,
                scale: NaN,
                phase: rand(ctx.seed, 'festival', p.id, 'phase'),
                bright: p.type === 'festival-lights' ? 0.9 : 1,
                door: p.type === 'wreath' ? {
                    steps: Number(p.params?.steps ?? 0)
                } : null
            };
            state.items.push(item);
        }
        const f = seasonOf(ctx.signals).festival, cover = weatherOf(ctx.signals).cover;
        for (const it of state.items){
            if (Number.isNaN(it.shown)) it.shown = it.want = (it.snow ? cover > 0.65 : f > it.at) ? 1 : 0;
            it.scale = NaN;
            place(it, state.m);
        }
    },
    update (state, dt, signals) {
        if (state.items.length === 0) return;
        const f = seasonOf(signals).festival;
        const cover = weatherOf(signals).cover;
        const glow = glowOf(signals.time);
        const lit = canGlow(glow);
        const seconds = signals.time.seconds;
        const spring = festivalStyle() === 'spring';
        if (spring && f > 0.95) firecrackers(state, dt, lit);
        for (const it of state.items){
            it.want = (it.snow ? cover > 0.65 : f > it.at) ? 1 : 0;
            if (it.shown !== it.want) {
                it.shown = it.want > it.shown ? Math.min(1, it.shown + dt / RISE) : Math.max(0, it.shown - dt / RISE);
                place(it, state.m);
            }
            if (!it.handle) continue;
            if (it.shown <= 0) {
                it.handle.setVisible(false);
                continue;
            }
            let a = 0;
            if (lit) {
                const tick = Math.floor(seconds * MOTION.poseFps * 0.5 + it.phase * 7);
                const twinkle = spring ? 0.94 + 0.06 * rand(0, 'twinkle', it.id, tick) : 0.82 + 0.18 * rand(0, 'twinkle', it.id, tick);
                a = litParam(it.bright * twinkle * Math.min(1, it.shown * 1.5), glow);
            }
            if (a !== it.param) {
                it.param = a;
                it.handle.setParams(a);
            }
        }
    }
});
function firecrackers(state, dt, dark) {
    state.wait -= dt;
    if (state.wait > 0 || !state.stage) return;
    state.wait = nextBurst(state.seed, state.bursts, dark);
    const doors = state.items.filter((it)=>it.door && it.handle && it.shown >= 1);
    if (doors.length === 0) return;
    const n = state.bursts++;
    const it = doors[Math.floor(rand(state.seed, 'firecracker-door', n) * doors.length)];
    burst(state.stage, it.handle.base, it.door.steps, rand(state.seed, 'firecracker', n) * 1e9);
}
function place(it, m) {
    const h = it.handle;
    if (!h) return;
    const s = it.shown > it.want || it.want === 0 ? 1 - easeIn(clamp01(1 - it.shown)) : pop(clamp01(it.shown));
    if (s === it.scale) return;
    it.scale = s;
    if (it.shown <= 0) {
        h.setVisible(false);
        return;
    }
    h.setVisible(true);
    if (it.shown >= 1) {
        h.setMatrix(h.base);
        return;
    }
    const k = Math.max(0.001, s);
    const local = it.how === 'line' ? scaling(k, 1, 1) : it.how === 'eave' ? compose(translation(0, EAVE_Y, 0), scaling(k), translation(0, -EAVE_Y, 0)) : scaling(k);
    const out = multiply(h.base, local);
    for(let i = 0; i < 16; i++)m[i] = out[i];
    h.setMatrix(m);
}
