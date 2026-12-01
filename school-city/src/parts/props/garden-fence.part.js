import { frame, translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { SLOT_INSET } from '../../gen/frames.js';
import { drawPost, drawSpan } from '../ground/edge-draw.js';
import { PROP } from '../../style/dressing.js';
import { FENCE } from '../../style/edges.js';
import { rngOf } from './kit.js';
const STYLE = 'picket-fence';
export default definePart({
    prop: 'garden-fence',
    build (item, ctx) {
        const b = ctx.mesh();
        const r = rngOf(ctx.seed ^ (item.params?.look ?? 0) * 3571);
        const scale = PROP.fenceHeight / FENCE.height;
        const from = item.params?.from ?? 1, to = item.params?.to ?? 1;
        const x0 = -0.5 - (from === 2 ? 0.1 : 0), x1 = 0.5 + (to === 2 ? 0.1 : 0);
        const line = -(0.5 - SLOT_INSET);
        b.setInk('fence');
        const span = (a, c, posts, clear, k)=>{
            b.at(translation(a, 0, line), ()=>drawSpan(b, STYLE, {
                    length: c - a,
                    scale,
                    posts: posts.map((p)=>p - a),
                    clear: clear.map((p)=>p - a),
                    phase: a + 0.5,
                    r: (...p)=>r(k, ...p)
                }));
        };
        const ends = [];
        if (from === 1) ends.push(x0);
        if (to === 1) ends.push(x1);
        if (item.variant === 'gate') {
            const half = PROP.gateHalf;
            span(x0, -half, ends.filter((e)=>e < 0), [
                -half
            ], 'l');
            span(half, x1, ends.filter((e)=>e > 0), [
                half
            ], 'r');
            for (const side of [
                -1,
                1
            ]){
                b.at(translation(side * half, 0, line), ()=>drawPost(b, STYLE, 0, 0, {
                        r: (...p)=>r('gp', side, ...p),
                        scale,
                        tall: 0.07
                    }));
            }
            const left = r('hinge') < 0.5;
            const open = 0.45 + r('open') * 0.5;
            const dx = (left ? 1 : -1) * Math.cos(open), dz = Math.sin(open);
            const hx = (left ? -1 : 1) * (half - FENCE.post / 2 - 0.005);
            const leaf = 2 * half - FENCE.post - 0.04;
            b.at(frame([
                hx,
                0.025,
                line
            ], [
                dx,
                0,
                dz
            ], [
                0,
                1,
                0
            ], [
                -dz,
                0,
                dx
            ]), ()=>drawSpan(b, STYLE, {
                    length: leaf,
                    scale: scale * 0.92,
                    phase: 0.03,
                    r: (...p)=>r('leaf', ...p)
                }));
        } else {
            span(x0, x1, ends, [], 's');
        }
        return {
            mesh: b.build()
        };
    }
});
