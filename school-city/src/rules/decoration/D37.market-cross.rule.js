import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { marketCrosses } from './market-cross.fact.js';
const RULE = 'D37.market-cross';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 630,
    about: 'Reads: marketCrosses (plinths with 2+ stalls within 3, no fountain within 2). Claims: the statue-base socket.',
    find ({ facts }) {
        const crosses = marketCrosses(facts);
        return socketsOfType(facts, 'statue-base').filter((s)=>crosses.has(s.id)).map((s)=>({
                anchor: s.cell,
                structure: s.structure,
                key: s.id,
                data: {
                    socket: s.id
                }
            }));
    },
    claims: (c)=>[
            slot.socket(c.data.socket)
        ],
    apply (c, out, ctx) {
        const cross = out.prop({
            type: 'market-cross',
            at: {
                socket: c.data.socket
            },
            params: {
                look: hash(ctx.seed, RULE, 'look', c.anchor) % 1000
            }
        });
        out.socket({
            type: 'activity',
            owner: cross,
            name: 'vend',
            cell: c.anchor,
            structure: c.structure
        });
        out.socket({
            type: 'perch',
            owner: cross,
            cell: c.anchor,
            structure: c.structure
        });
    }
});
