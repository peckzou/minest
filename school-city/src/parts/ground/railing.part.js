import { below, keyX, keyZ, NO_CELL } from '../../core/grid.js';
import { translation } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { MeshBuilder } from '../../gen/mesh.js';
import { FENCE } from '../../style/edges.js';
import { rampColor } from '../../style/palette.js';
import { drawSpan } from './edge-draw.js';
const STYLE = {
    picket: 'picket-fence',
    rope: 'rope-fence',
    iron: 'iron-railing',
    balustrade: 'stone-balustrade'
};
const shared = new MeshBuilder({
    ink: 'edge-railing'
});
export default definePart({
    feature: 'railing',
    build (item, ctx) {
        const b = ctx.mesh();
        const variant = item.variant ?? 'picket';
        const style = STYLE[variant] ?? 'picket-fence';
        b.setInkId(shared.inkOf(variant));
        const from = item.params?.from ?? 1, to = item.params?.to ?? 1;
        const inset = FENCE.railInset;
        const reach = (code)=>code === 2 || code === 3 ? -inset : code === 4 || code === 5 ? inset : 0;
        const x0 = -0.5 - reach(from), x1 = 0.5 + reach(to);
        const length = x1 - x0;
        const posts = [];
        const clear = [];
        const hasPost = (code)=>code === 1 || code === 2 || code === 4 || code === 6 && variant !== 'picket';
        const bare = (code)=>(code === 0 || code === 6) && variant === 'picket';
        if (hasPost(from)) posts.push(0);
        else if (!bare(from)) clear.push(0);
        if (hasPost(to)) posts.push(length);
        else if (!bare(to)) clear.push(length);
        const cell = item.cell ?? 0;
        const lineStart = (item.dir ?? 0) % 2 === 0 ? keyX(cell) : keyZ(cell);
        const under = below(cell);
        const stone = rampColor('marble', (under === NO_CELL ? undefined : ctx.plan.world.blocks.get(under)?.color) ?? 0);
        b.at(translation(x0, 0, -inset), ()=>drawSpan(b, style, {
                length,
                posts,
                clear,
                phase: lineStart + (x0 + 0.5),
                stone,
                r: ctx.rand
            }));
        return {
            mesh: b.build()
        };
    }
});
