import { opposite } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DRESSING } from '../../style/dressing.js';
import { edgePos } from '../decoration/clearways.fact.js';
import { bankWalls } from './bank-walls.fact.js';
export default defineRule({
    id: 'U07.retaining-wall',
    part: 'urban',
    tier: 1,
    priority: 930,
    about: 'Reads: bankWalls (terrain steps beside paths and plazas, carved steps, corner radii). Claims: the edge slot at the foot of each piece.',
    find: ({ facts })=>bankWalls(facts).list.map((w)=>({
                anchor: w.low,
                key: w.dir,
                data: w
            })),
    claims: (c)=>[
            slot.floor(c.anchor, edgePos(c.data.dir))
        ],
    apply (c, out, { rand }) {
        const w = c.data;
        const face = opposite(w.dir);
        out.prop({
            type: 'retaining-wall',
            at: {
                cell: w.low,
                pos: edgePos(w.dir),
                face
            },
            params: {
                height: w.rise,
                from: w.from,
                to: w.to,
                r0: Math.round(w.r0 * 1000) / 1000,
                r1: Math.round(w.r1 * 1000) / 1000,
                creeper: rand('creeper') < DRESSING.wallCreeper ? 1 : 0,
                drain: rand('drain') < DRESSING.wallDrain ? 1 : 0,
                look: Math.floor(rand('look') * 1000),
                face
            }
        });
    }
});
