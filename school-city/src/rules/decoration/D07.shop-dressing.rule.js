import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
export default defineRule({
    id: 'D07.shop-dressing',
    part: 'decoration',
    tier: 1,
    priority: 930,
    about: 'Reads: awning-mount and sign-bracket sockets, shop:* tags. Claims: each socket.',
    find: ({ facts })=>[
            ...socketsOfType(facts, 'awning-mount').map((s)=>({
                    anchor: s.cell,
                    structure: s.structure,
                    key: s.id,
                    data: {
                        socket: s.id,
                        kind: 'awning'
                    }
                })),
            ...socketsOfType(facts, 'sign-bracket').map((s)=>({
                    anchor: s.cell,
                    structure: s.structure,
                    key: s.id,
                    data: {
                        socket: s.id,
                        kind: 'sign'
                    }
                }))
        ],
    claims: (c)=>[
            slot.socket(c.data.socket)
        ],
    apply (c, out, ctx) {
        const s = c.structure === undefined ? undefined : ctx.plan.structures.get(c.structure);
        const seed = s?.seed ?? 1;
        if (c.data.kind === 'awning') {
            out.prop({
                type: 'awning',
                variant: hash(seed, 'awning-kind') % 4 === 0 ? 'plain' : 'striped',
                at: {
                    socket: c.data.socket
                },
                params: {
                    color: hash(seed, 'awning') % 5
                }
            });
        } else {
            const tag = [
                ...ctx.plan.tags.get(c.structure ?? -1) ?? []
            ].find((t)=>t.startsWith('shop:'));
            out.prop({
                type: 'hanging-sign',
                at: {
                    socket: c.data.socket
                },
                params: {
                    shop: tag?.slice(5) ?? 'bakery'
                }
            });
        }
    }
});
