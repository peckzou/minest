import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { marketCrosses } from './market-cross.fact.js';
const RULE = 'D19.statue';
const KINDS = [
    'figure',
    'figure',
    'sundial',
    'urn'
];
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 810,
    about: 'Reads: statue-base sockets (R-M06 plinths), marketCrosses. Claims: the socket. Emits: a statue (figure, sundial or urn).',
    find: ({ facts })=>{
        const crosses = marketCrosses(facts);
        return socketsOfType(facts, 'statue-base').filter((s)=>!crosses.has(s.id)).map((s)=>({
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
        const variant = KINDS[hash(ctx.seed, RULE, c.anchor) % KINDS.length];
        const statue = out.prop({
            type: 'statue',
            variant,
            at: {
                socket: c.data.socket
            },
            params: {
                look: hash(ctx.seed, RULE, 'look', c.anchor) % 1000
            }
        });
        out.socket({
            type: 'perch',
            owner: statue,
            cell: c.anchor,
            structure: c.structure
        });
    }
});
