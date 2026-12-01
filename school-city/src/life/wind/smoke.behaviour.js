import { positionOf } from '../../core/mat4.js';
import { WINDY } from '../../style/animation.js';
import { defineBehaviour } from '../api.js';
import { clamp01, easeIn, easeOut } from '../motion/ease.js';
import { place } from '../motion/pose.js';
import { Twos } from '../motion/twos.js';
import { seasonOf } from '../season.js';
const LOOKS = [
    0,
    1,
    2,
    3
].map((look)=>({
        actor: 'puff',
        variant: 'mist',
        params: {
            look
        }
    }));
export const dayPuff = (i, max, day)=>Math.floor((i + 1) * day / max) > Math.floor(i * day / max);
export const puffOpacity = (a)=>easeOut(clamp01(a / 0.08)) * (1 - easeIn(clamp01((a - 0.3) / 0.7)));
const scratch = new Array(16).fill(0);
export default defineBehaviour({
    actor: 'smoke',
    create (_item, ctx) {
        const max = Math.max(1, Math.round(Math.max(WINDY.smokePuffs, WINDY.smokePuffsBusy)));
        const start = ctx.rand('start');
        const puffs = [];
        for(let i = 0; i < max; i++){
            const handle = i === 0 ? ctx.instance : ctx.stage.spawn(LOOKS[Math.floor(ctx.rand('look', i) * LOOKS.length)], ctx.instance.base);
            handle.setVisible(false);
            puffs.push({
                handle,
                age: (start + i / max) % 1,
                on: dayPuff(i, max, Math.round(WINDY.smokePuffs)),
                shown: false,
                ox: 0,
                oz: 0,
                turn: ctx.rand('turn', i) * Math.PI * 2,
                curl: ctx.rand('curl', i) - 0.5,
                size: 0.85 + 0.3 * ctx.rand('size', i),
                seed: ctx.rand('grain', i)
            });
        }
        const [x, y, z] = positionOf(ctx.instance.base);
        return {
            puffs,
            twos: new Twos(ctx.rand('twos')),
            thick: WINDY.smokeOpacity,
            x,
            y,
            z
        };
    },
    update (state, dt, signals, ctx) {
        const step = state.twos.tick(dt);
        if (step === 0) return;
        if (ctx.instance.base[12] !== state.x || ctx.instance.base[13] !== state.y || ctx.instance.base[14] !== state.z) [state.x, state.y, state.z] = positionOf(ctx.instance.base);
        const busy = signals.time.isDusk || signals.time.isDawn || seasonOf(signals).cold > 0.5;
        const goal = busy ? WINDY.smokeOpacityBusy : signals.time.isNight ? WINDY.smokeOpacityNight : WINDY.smokeOpacity;
        state.thick += (goal - state.thick) * Math.min(1, step * 0.4);
        const max = state.puffs.length;
        const day = Math.round(WINDY.smokePuffs);
        const life = Math.max(0.5, WINDY.smokeLife);
        for(let i = 0; i < max; i++){
            const p = state.puffs[i];
            p.age += step / life;
            if (p.age >= 1) {
                p.age %= 1;
                p.ox = p.oz = 0;
                p.on = i < Math.round(WINDY.smokePuffsBusy) && (busy || dayPuff(i, max, day));
            }
            if (p.on !== p.shown) {
                p.shown = p.on;
                p.handle.setVisible(p.on);
            }
            if (!p.on) continue;
            const a = p.age;
            const wind = signals.wind(state.x + p.ox, state.z + p.oz);
            const carry = WINDY.smokeLean * wind.strength * step * (0.35 + 0.65 * easeOut(clamp01(a * 2.5)));
            const wander = Math.sin(a * 5 + p.turn) * 0.05 * step * (1 + p.curl);
            p.ox += wind.dirX * carry - wind.dirZ * wander;
            p.oz += wind.dirZ * carry + wind.dirX * wander;
            const s = WINDY.smokeSize * p.size * (1 + (WINDY.smokeGrow - 1) * easeOut(a));
            const rise = WINDY.smokeRise * easeOut(a) * (1 - 0.3 * Math.min(1, wind.strength));
            place(state.x + p.ox, state.y + s * 0.25 + rise, state.z + p.oz, p.turn + a * 0.8, s * 1.1, s * 0.85, s * 1.1, scratch);
            p.handle.setMatrix(scratch);
            p.handle.setParams(state.thick * puffOpacity(a), p.seed);
        }
    },
    dispose (state) {
        for(let i = 1; i < state.puffs.length; i++)state.puffs[i].handle.release();
    }
});
