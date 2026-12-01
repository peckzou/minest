import { rand } from '../../core/rand.js';
import { FEEDBACK } from '../../style/animation.js';
import { fxOf } from '../fx/fx.js';
import { easeIn, easeOut, lerp } from '../motion/ease.js';
import { place } from '../motion/pose.js';
const POPS = [
    0,
    1,
    2,
    3
].map((look)=>({
        actor: 'puff',
        variant: 'pop',
        params: {
            look
        }
    }));
const TAU = Math.PI * 2;
export function removalPuff(stage, seed, x, y, z, size, k) {
    const fx = fxOf(stage);
    const count = Math.max(5, Math.round(4 + size * 3));
    for(let i = 0; i < count; i++){
        const r = (what)=>rand(seed, 'ship-puff', k, i, what);
        const a = (i + r('a')) / count * TAU;
        const up = 0.15 + 0.5 * r('u');
        const far = size * (0.35 + 0.3 * r('r'));
        const big = size * (0.2 + 0.14 * r('s'));
        const cos = Math.cos(a), sin = Math.sin(a);
        fx.play(POPS[i % POPS.length], FEEDBACK.removeTime * (1.2 + 0.8 * r('t')), (t, m)=>{
            const d = far * easeOut(t);
            const s = big * (t < 0.25 ? lerp(0.4, 1, easeOut(t / 0.25)) : 1 - easeIn((t - 0.25) / 0.75));
            place(x + cos * d, y + up * size * easeOut(t), z + sin * d, a, s, s, s, m);
        }, {
            smooth: true
        });
    }
}
