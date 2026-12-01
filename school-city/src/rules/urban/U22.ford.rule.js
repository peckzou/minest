import { opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { fords } from './fords.fact.js';
const RULE = 'U22.ford';
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 780,
    about: 'Reads: fords (path dead ends facing across 1–2 cells of water, no bridge near). Claims: the centre slot of each water cell crossed.',
    find: ({ facts })=>fords(facts).list.map((f)=>({
                anchor: f.from,
                data: f
            })),
    claims: (c)=>c.data.water.map(([x, z])=>slot.floor(x | z << 7, 'c')),
    apply (c, out, ctx) {
        const face = c.data.dir === 1 ? 2 : 3;
        let first = '';
        for (const [x, z] of c.data.water){
            const id = out.prop({
                type: 'stepping-stones',
                at: {
                    cell: x | z << 7,
                    pos: 'c',
                    face
                },
                params: {
                    look: hash(ctx.seed, RULE, x, z) % 1000
                }
            });
            if (!first) first = id;
        }
        out.socket({
            type: 'activity',
            owner: first,
            name: 'ford',
            cell: c.data.from,
            dir: c.data.dir
        });
        out.socket({
            type: 'activity',
            owner: first,
            name: 'ford-far',
            cell: c.data.to,
            dir: opposite(c.data.dir)
        });
    }
});
